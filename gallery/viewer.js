import {
  AmbientLight, Box3, DirectionalLight, Group, PerspectiveCamera, Scene, Sphere,
  Vector3, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PMREMGenerator } from 'three';

export function createViewer(host) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  host.append(renderer.domElement);
  const scene = new Scene();
  const generator = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = generator.fromScene(room, 0.04).texture;
  room.dispose();
  generator.dispose();

  const camera = new PerspectiveCamera(35, 1, 0.01, 100);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  const model = new Group();
  scene.add(model, new AmbientLight(0xffffff, 0.9));
  const key = new DirectionalLight(0xffe6d3, 2.2);
  key.position.set(4, 6, 3);
  scene.add(key);
  const fill = new DirectionalLight(0xbbceff, 1.4);
  fill.position.set(-4, 2, -3);
  scene.add(fill);

  const draw = () => renderer.render(scene, camera);
  const reset = () => {
    const vertical = camera.fov * Math.PI / 360;
    const horizontal = Math.atan(Math.tan(vertical) * camera.aspect);
    const distance = 1.13 / Math.sin(Math.min(vertical, horizontal));
    controls.minDistance = 1.3;
    controls.maxDistance = Math.max(12, distance * 2);
    camera.position.copy(new Vector3(1, 0.8, 1.35).setLength(distance));
    controls.update();
    draw();
  };

  function resize() {
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    draw();
  }
  new ResizeObserver(resize).observe(host);
  controls.addEventListener('change', draw);
  resize();
  reset();

  function dispose(object) {
    const materials = new Set();
    const geometries = new Set();
    object.traverse(node => {
      if (node.geometry) geometries.add(node.geometry);
      if (node.material) {
        for (const material of [node.material].flat()) materials.add(material);
      }
    });
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
  }

  let attempt = 0;
  return {
    async load(url) {
      const current = ++attempt;
      for (const object of [...model.children]) {
        model.remove(object);
        dispose(object);
      }
      draw();
      const { scene: object } = await new GLTFLoader().loadAsync(url);
      if (current !== attempt) {
        dispose(object);
        return;
      }
      const bounds = new Box3().setFromObject(object).getBoundingSphere(new Sphere());
      if (!Number.isFinite(bounds.radius) || bounds.radius <= 0) {
        dispose(object);
        throw new Error('Empty model');
      }
      object.scale.multiplyScalar(1 / bounds.radius);
      object.position.sub(bounds.center.divideScalar(bounds.radius));
      model.add(object);
      reset();
    },
    act(action) {
      if (action === 'reset') {
        reset();
        return;
      }
      if (action === 'in' || action === 'out') {
        const factor = action === 'in' ? 0.8 : 1.25;
        const distance = camera.position.length() * factor;
        camera.position.setLength(Math.max(controls.minDistance, Math.min(controls.maxDistance, distance)));
      } else {
        const axis = new Vector3(0, 1, 0);
        camera.position.applyAxisAngle(axis, action === 'left' ? -Math.PI / 8 : Math.PI / 8);
      }
      controls.update();
      draw();
    },
  };
}
