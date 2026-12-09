import * as THREE from '../vendor/three.module.min.js';

// Minimalist, crisp CS-style tactical knife viewmodel attached to the FPS camera
export function createKnifeViewmodel() {
  const root = new THREE.Group();
  root.position.set(10.5, -9.5, -17);
  root.rotation.set(0.22, -0.78, 0.25);

  const knife = new THREE.Group();
  root.add(knife);

  const handleMat = new THREE.MeshStandardMaterial({
    color: 0x1e242c,
    roughness: 0.72,
    metalness: 0.25
  });
  const guardMat = new THREE.MeshStandardMaterial({
    color: 0x3b424c,
    roughness: 0.45,
    metalness: 0.75
  });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xdbe4ee,
    roughness: 0.22,
    metalness: 0.88
  });
  const edgeMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.35,
    metalness: 0.55,
    emissive: 0xc2410c,
    emissiveIntensity: 0.18
  });

  // Handle
  const handle = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.8, 5.2), handleMat);
  handle.position.set(0, -0.4, 3.2);
  knife.add(handle);

  // Guard
  const guard = new THREE.Mesh(new THREE.BoxGeometry(1.9, 3.0, 0.8), guardMat);
  guard.position.set(0, 0.0, 0.4);
  knife.add(guard);

  // Main blade (tapered clip-point silhouette)
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, -0.9);
  bladeShape.lineTo(7.4, -0.75);
  bladeShape.lineTo(9.8, 0.35);
  bladeShape.lineTo(7.2, 1.05);
  bladeShape.lineTo(0, 0.95);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.36,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.08,
    bevelSegments: 2
  });
  bladeGeo.center();

  const blade = new THREE.Mesh(bladeGeo, bladeMat);
  blade.rotation.y = Math.PI / 2;
  blade.position.set(0, 0.25, -4.6);
  knife.add(blade);

  // Subtle orange stripe accent along spine (matches CS dev map vibe)
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.35, 6.2), edgeMat);
  stripe.position.set(0, 0.9, -3.2);
  knife.add(stripe);

  // State for smooth sway, jump dip, and F-key inspect animation
  let bobPhase = 0;
  let swayX = 0;
  let swayY = 0;
  let inspectTimer = 0;

  return {
    group: root,
    triggerInspect() {
      inspectTimer = 0.85;
    },
    update(dt, state) {
      const targetSwayX = Math.max(-1.6, Math.min(1.6, -state.yawDelta * 140 - state.sideMove * 0.7));
      const targetSwayY = Math.max(-1.5, Math.min(1.5, -state.vy * 0.0028));
      const lerp = Math.min(1, dt * 12);
      swayX += (targetSwayX - swayX) * lerp;
      swayY += (targetSwayY - swayY) * lerp;

      if (state.grounded && state.horizSpeed > 30) {
        bobPhase += dt * Math.min(14, 7 + state.horizSpeed * 0.01);
      } else {
        bobPhase += dt * 1.4;
      }

      const bobAmp = state.grounded ? Math.min(0.65, state.horizSpeed / 450) : 0.08;
      const bx = Math.cos(bobPhase) * bobAmp * 0.7;
      const by = Math.abs(Math.sin(bobPhase)) * bobAmp * 0.65;

      root.position.set(10.5 + swayX + bx, -9.5 + swayY - by, -17);

      if (inspectTimer > 0) {
        inspectTimer = Math.max(0, inspectTimer - dt);
        const p = 1 - inspectTimer / 0.85;
        const spin = Math.sin(p * Math.PI);
        knife.rotation.z = p * Math.PI * 2;
        knife.rotation.y = spin * 0.7;
        knife.position.y = spin * 1.6;
      } else {
        knife.rotation.z *= 0.85;
        knife.rotation.y *= 0.85;
        knife.position.y *= 0.85;
      }
    }
  };
}
