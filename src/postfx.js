import * as THREE from '../vendor/three.module.min.js';

// Self-contained Ultra PC Post-Processing Pipeline (zero external addons):
// 1. 4x MSAA HDR HalfFloat scene render target
// 2. Bright-pass HDR threshold extraction
// 3. Separable 9-tap Gaussian Bloom blur (H + V)
// 4. Final composite: HDR Bloom + CAS contrast sharpening + speed-reactive chromatic aberration + ACES Filmic tone mapping

const FULLSCREEN_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const THRESHOLD_FRAG = `
  uniform sampler2D tDiffuse;
  uniform float uThreshold;
  uniform float uKnee;
  varying vec2 vUv;

  void main() {
    vec3 col = texture2D(tDiffuse, vUv).rgb;
    float br = max(col.r, max(col.g, col.b));
    float soft = clamp(br - uThreshold + uKnee, 0.0, 2.0 * uKnee);
    soft = (soft * soft) / (4.0 * uKnee + 0.0001);
    float contrib = max(soft, br - uThreshold) / max(br, 0.0001);
    gl_FragColor = vec4(col * max(0.0, contrib), 1.0);
  }
`;

const BLUR_FRAG = `
  uniform sampler2D tDiffuse;
  uniform vec2 uDirection;
  uniform vec2 uTexelSize;
  varying vec2 vUv;

  void main() {
    vec2 stepUv = uDirection * uTexelSize;
    vec3 acc = texture2D(tDiffuse, vUv).rgb * 0.227027;
    acc += texture2D(tDiffuse, vUv + stepUv * 1.384615).rgb * 0.316216;
    acc += texture2D(tDiffuse, vUv - stepUv * 1.384615).rgb * 0.316216;
    acc += texture2D(tDiffuse, vUv + stepUv * 3.230769).rgb * 0.070270;
    acc += texture2D(tDiffuse, vUv - stepUv * 3.230769).rgb * 0.070270;
    gl_FragColor = vec4(acc, 1.0);
  }
`;

const COMPOSITE_FRAG = `
  uniform sampler2D tScene;
  uniform sampler2D tBloom;
  uniform vec2 uTexelSize;
  uniform float uBloomStrength;
  uniform float uExposure;
  uniform float uSharpen;
  uniform float uSpeedRatio;
  varying vec2 vUv;

  vec3 acesFilm(vec3 x) {
    float a = 2.51;
    float b = 0.03;
    float c = 2.43;
    float d = 0.59;
    float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  vec3 linearToSrgb(vec3 c) {
    return pow(max(c, vec3(0.0)), vec3(1.0 / 2.2));
  }

  void main() {
    vec2 centerVec = vUv - vec2(0.5);
    float dist = length(centerVec);

    // Subtle speed-reactive peripheral chromatic dispersion above 450 u/s
    float chroma = uSpeedRatio * 0.0032 * smoothstep(0.18, 0.72, dist);
    vec2 dir = centerVec * chroma;

    vec3 cCenter;
    if (chroma > 0.00005) {
      cCenter.r = texture2D(tScene, vUv + dir).r;
      cCenter.g = texture2D(tScene, vUv).g;
      cCenter.b = texture2D(tScene, vUv - dir).b;
    } else {
      cCenter = texture2D(tScene, vUv).rgb;
    }

    // Lightweight CAS-style unsharp mask for razor-sharp 4K-feel Dev textures
    if (uSharpen > 0.001) {
      vec3 cN = texture2D(tScene, vUv + vec2(0.0,  uTexelSize.y)).rgb;
      vec3 cS = texture2D(tScene, vUv + vec2(0.0, -uTexelSize.y)).rgb;
      vec3 cE = texture2D(tScene, vUv + vec2( uTexelSize.x, 0.0)).rgb;
      vec3 cW = texture2D(tScene, vUv + vec2(-uTexelSize.x, 0.0)).rgb;
      vec3 blur = (cN + cS + cE + cW) * 0.25;
      cCenter += (cCenter - blur) * uSharpen;
    }

    vec3 bloom = texture2D(tBloom, vUv).rgb;
    vec3 hdr = cCenter + bloom * uBloomStrength;

    // Gentle cinematic vignette (slightly stronger at high speed)
    float vig = 1.0 - smoothstep(0.52, 1.08, dist) * (0.16 + uSpeedRatio * 0.14);
    hdr *= vig;

    // ACES Filmic tone mapping + crisp sRGB output
    vec3 mapped = acesFilm(hdr * uExposure);
    // Tiny subtle vibrance lift for crisp CS2 daylight feel
    float luma = dot(mapped, vec3(0.2126, 0.7152, 0.0722));
    mapped = mix(vec3(luma), mapped, 1.07);

    gl_FragColor = vec4(linearToSrgb(clamp(mapped, 0.0, 1.0)), 1.0);
  }
`;

export class UltraPostFX {
  constructor(renderer) {
    this.renderer = renderer;
    this.enabled = false;
    this.supported = renderer.capabilities.isWebGL2;

    this.orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quadGeo = new THREE.PlaneGeometry(2, 2);

    this.threshMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: THRESHOLD_FRAG,
      uniforms: {
        tDiffuse: { value: null },
        uThreshold: { value: 0.92 },
        uKnee: { value: 0.35 }
      },
      depthTest: false,
      depthWrite: false
    });

    this.blurMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: BLUR_FRAG,
      uniforms: {
        tDiffuse: { value: null },
        uDirection: { value: new THREE.Vector2(1, 0) },
        uTexelSize: { value: new THREE.Vector2(1 / 512, 1 / 512) }
      },
      depthTest: false,
      depthWrite: false
    });

    this.compMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: COMPOSITE_FRAG,
      uniforms: {
        tScene: { value: null },
        tBloom: { value: null },
        uTexelSize: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
        uBloomStrength: { value: 0.42 },
        uExposure: { value: 1.08 },
        uSharpen: { value: 0.24 },
        uSpeedRatio: { value: 0.0 }
      },
      depthTest: false,
      depthWrite: false
    });

    this.quadMesh = new THREE.Mesh(this.quadGeo, this.compMat);
    this.postScene = new THREE.Scene();
    this.postScene.add(this.quadMesh);

    this.sceneRT = null;
    this.bloomRT1 = null;
    this.bloomRT2 = null;
    this.width = 0;
    this.height = 0;
  }

  ensureTargets() {
    if (!this.supported) return false;
    const size = new THREE.Vector2();
    this.renderer.getDrawingBufferSize(size);
    const w = Math.max(1, Math.floor(size.x));
    const h = Math.max(1, Math.floor(size.y));
    if (this.sceneRT && this.width === w && this.height === h) return true;

    this.disposeTargets();
    this.width = w;
    this.height = h;

    const hasFloatRT =
      this.renderer.extensions.has('EXT_color_buffer_float') ||
      this.renderer.extensions.has('EXT_color_buffer_half_float');
    const rtType = hasFloatRT ? THREE.HalfFloatType : THREE.UnsignedByteType;
    const maxSamples = Math.min(4, this.renderer.capabilities.maxSamples || 0);
    this.sceneRT = new THREE.WebGLRenderTarget(w, h, {
      type: rtType,
      samples: maxSamples,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter
    });

    const bw = Math.max(1, Math.floor(w / 2));
    const bh = Math.max(1, Math.floor(h / 2));
    const bloomOpts = {
      type: rtType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false
    };
    this.bloomRT1 = new THREE.WebGLRenderTarget(bw, bh, bloomOpts);
    this.bloomRT2 = new THREE.WebGLRenderTarget(bw, bh, bloomOpts);

    this.blurMat.uniforms.uTexelSize.value.set(1 / bw, 1 / bh);
    this.compMat.uniforms.uTexelSize.value.set(1 / w, 1 / h);
    return true;
  }

  disposeTargets() {
    if (this.sceneRT) { this.sceneRT.dispose(); this.sceneRT = null; }
    if (this.bloomRT1) { this.bloomRT1.dispose(); this.bloomRT1 = null; }
    if (this.bloomRT2) { this.bloomRT2.dispose(); this.bloomRT2 = null; }
  }

  render(scene, camera, speedRatio = 0) {
    if (!this.enabled || !this.ensureTargets()) {
      this.renderer.setRenderTarget(null);
      this.renderer.render(scene, camera);
      return;
    }

    // 1. Render main 3D scene in linear HDR into 4x MSAA target
    const prevTone = this.renderer.toneMapping;
    this.renderer.toneMapping = THREE.NoToneMapping;

    this.renderer.setRenderTarget(this.sceneRT);
    this.renderer.render(scene, camera);

    // 2. Extract HDR bright areas for Bloom
    this.quadMesh.material = this.threshMat;
    this.threshMat.uniforms.tDiffuse.value = this.sceneRT.texture;
    this.renderer.setRenderTarget(this.bloomRT1);
    this.renderer.render(this.postScene, this.orthoCam);

    // 3. Two-iteration separable Gaussian blur (wide, silky bloom halo)
    this.quadMesh.material = this.blurMat;
    for (let pass = 0; pass < 2; pass++) {
      const radius = pass === 0 ? 1.0 : 2.1;
      this.blurMat.uniforms.tDiffuse.value = this.bloomRT1.texture;
      this.blurMat.uniforms.uDirection.value.set(radius, 0);
      this.renderer.setRenderTarget(this.bloomRT2);
      this.renderer.render(this.postScene, this.orthoCam);

      this.blurMat.uniforms.tDiffuse.value = this.bloomRT2.texture;
      this.blurMat.uniforms.uDirection.value.set(0, radius);
      this.renderer.setRenderTarget(this.bloomRT1);
      this.renderer.render(this.postScene, this.orthoCam);
    }

    // 4. Final HDR Bloom + CAS Sharpen + ACES Filmic Composite to screen
    this.quadMesh.material = this.compMat;
    this.compMat.uniforms.tScene.value = this.sceneRT.texture;
    this.compMat.uniforms.tBloom.value = this.bloomRT1.texture;
    this.compMat.uniforms.uSpeedRatio.value = speedRatio;
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.postScene, this.orthoCam);

    this.renderer.toneMapping = prevTone;
  }
}
