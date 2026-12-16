// three.js scene for the elephant mascot: load GLB, frame camera, play reactions, pause when not visible.
// Only imported lazily by elephant-mascot-dock.js (bare 'three' specifiers come from the import map in index.html).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { CLIP } from './elephant-mascot-reactions.js';

const FADE = 0.25; // seconds of crossfade between clips

/** Resolves to { play(reaction), renderStill(), setActive(bool), dispose() }. Rejects when WebGL / glb fails. */
export async function createElephantRenderer(canvas, glbUrl) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8a9a, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(3, 5, 4);
  scene.add(sun);

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(glbUrl);
  const model = gltf.scene;
  model.traverse((o) => {
    o.frustumCulled = false; // skinned bounds are unreliable
    // Source material is alphaMode BLEND + doubleSided: unsorted back faces of ears/trunk draw over front faces.
    // Render opaque with depth write; alphaTest keeps any cut-out texels.
    if (o.isMesh && o.material) {
      o.material.transparent = false;
      o.material.depthWrite = true;
      o.material.alphaTest = 0.5;
    }
  });
  scene.add(model);

  const mixer = new THREE.AnimationMixer(model);
  const actions = new Map(gltf.animations.map((c) => [c.name, mixer.clipAction(c)]));

  // Frame the model: 3/4 view, distance from the bounding sphere so it fits both axes.
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 1000);
  const sphere = new THREE.Box3().setFromObject(model).getBoundingSphere(new THREE.Sphere());
  const frame = () => {
    const vHalf = THREE.MathUtils.degToRad(camera.fov / 2);
    const hHalf = Math.atan(Math.tan(vHalf) * camera.aspect);
    const dist = (sphere.radius / Math.sin(Math.min(vHalf, hHalf))) * 0.85; // < 1 crops empty sphere space; 0.72 clipped head/trunk
    camera.position.copy(sphere.center).add(new THREE.Vector3(0.6, 0.25, 1).normalize().multiplyScalar(dist));
    camera.lookAt(sphere.center);
  };

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    frame();
    renderer.render(scene, camera);
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);

  // --- playback ---
  let current = null;
  let pending = null; // LoopOnce action whose 'finished' continues the chain
  let token = 0; // bumps on each play(): stale chains stop
  let queue = [];
  let loopName = CLIP.idle;

  function fadeTo(action) {
    action.reset().fadeIn(FADE).play();
    if (current && current !== action) current.fadeOut(FADE);
    current = action;
  }

  function next(myToken) {
    if (myToken !== token) return;
    while (queue.length) {
      const action = actions.get(queue.shift());
      if (!action) continue; // unknown clip name: skip it
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
      pending = action;
      fadeTo(action);
      return;
    }
    const action = actions.get(loopName) || actions.get(CLIP.idle);
    if (!action) return;
    action.setLoop(THREE.LoopRepeat, Infinity);
    action.clampWhenFinished = false;
    pending = null;
    fadeTo(action);
  }

  mixer.addEventListener('finished', (e) => { if (e.action === pending) next(token); });

  function play(reaction) {
    token += 1;
    queue = [...reaction.steps];
    loopName = reaction.loop;
    next(token);
    wake();
  }

  // --- render loop: runs only while tab visible, mascot shown and canvas on screen ---
  const clock = new THREE.Clock();
  let active = true; // set by dock (hidden / reduced-motion)
  let onscreen = true;
  let rafId = 0;

  const shouldRun = () => active && onscreen && !document.hidden;
  function tick() {
    rafId = 0;
    if (!shouldRun()) return;
    mixer.update(clock.getDelta());
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(tick);
  }
  function wake() {
    if (rafId || !shouldRun()) return;
    clock.getDelta(); // drop the paused gap
    rafId = requestAnimationFrame(tick);
  }
  const io = new IntersectionObserver(([entry]) => { onscreen = entry.isIntersecting; wake(); });
  io.observe(canvas);
  document.addEventListener('visibilitychange', wake);

  next(token); // start idle
  resize();
  wake();

  return {
    play,
    /** One static Idle frame (reduced motion). */
    renderStill() {
      mixer.update(0.05);
      renderer.render(scene, camera);
    },
    setActive(value) { active = value; wake(); },
    dispose() {
      active = false;
      resizeObserver.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', wake);
      renderer.dispose();
    },
  };
}
