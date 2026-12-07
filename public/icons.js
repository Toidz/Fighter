// Ảnh biểu tượng vũ khí: chụp từ chính mô hình 3D nên ô HUD luôn đúng với vũ khí đang cầm.
import * as THREE from 'three';
import { buildWeapon } from './character.js';
import { GFX } from './gfx.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const S = window.SHARED, SIZE = 128;
const cache = new Map();
let rd = null, scene = null, cam = null;

function setup() {
  rd = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  rd.setSize(SIZE, SIZE, false);
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#8a7aa8', 0.85 * Math.PI));
  const d = new THREE.DirectionalLight('#ffffff', 0.9 * Math.PI); d.position.set(2, 3, 5); scene.add(d);
  cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 50);
  if (GFX.real) { const pm = new THREE.PMREMGenerator(rd); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); }
}

function render(key) {
  if (!rd) setup();
  const w = S.WEAPONS[key], model = buildWeapon(key), inner = model.userData.inner;
  inner.rotation.set(0, 0, 0);
  const holder = new THREE.Group(); holder.add(model);
  const isStaff = /staff$/.test(key);
  if (w.anim === 'shoot' && !isStaff && key !== 'crossbow') { // súng: nhìn ngang, nòng sang phải, mặt trên hướng lên
    inner.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)));
    holder.rotation.set(0.15, -0.3, 0.4);
  } else { // vũ khí dài: đặt chéo
    if (key === 'bow' || key === 'firestaff' || key === 'icestaff') inner.rotation.y = Math.PI / 2;
    holder.rotation.z = key === 'goldgauntlet' || key === 'infinityfist' || (S.WEAPONS[key] && S.WEAPONS[key].glove) ? 0 : -Math.PI / 4;
  }
  scene.add(holder);
  holder.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(holder), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
  const h = Math.max(sz.x, sz.y, 0.2) * 0.53;
  cam.left = -h; cam.right = h; cam.top = h; cam.bottom = -h; cam.updateProjectionMatrix();
  cam.position.set(c.x, c.y, c.z + 10); cam.lookAt(c);
  rd.render(scene, cam);
  const url = rd.domElement.toDataURL('image/png');
  scene.remove(holder);
  return url;
}

// HTML biểu tượng vũ khí (tay không và trường hợp lỗi thì dùng emoji)
export function weaponIcon(key) {
  const w = S.WEAPONS[key];
  if (!w) return '';
  if (key === 'fist' || w.glove) return w.icon; // tay không: dùng emoji
  if (!cache.has(key)) { try { cache.set(key, render(key)); } catch (e) { console.warn(e); cache.set(key, ''); } }
  const url = cache.get(key);
  return url ? `<img class="wic" src="${url}" alt="">` : w.icon;
}
