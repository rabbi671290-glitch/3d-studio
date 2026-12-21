import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { OBJExporter } from 'three/addons/exporters/OBJExporter.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL as string,
  import.meta.env.VITE_SUPABASE_ANON_KEY as string
);

const root = document.querySelector<HTMLDivElement>('#root')!;
root.innerHTML = `
<div class="app">
 <header><div class="brand"><span class="logo">◇</span><div><b>3D STUDIO</b><small>OFFLINE CREATION SPACE</small></div></div><div class="head-actions"><span id="offline" class="status">● READY</span><button id="save">Save Project</button></div></header>
 <main>
  <aside class="left"><div class="panel-title">CREATE</div><button data-add="box">＋ Cube</button><button data-add="sphere">＋ Sphere</button><button data-add="plane">＋ Plane</button><div class="panel-title">SCENE</div><div id="objects" class="objects"></div><div class="panel-title">FILES</div><button id="import">⇧ Import 3D</button><button id="obj">⇩ Export OBJ</button><button id="fbx">⇩ Export FBX</button><button id="glb">⇩ Export GLB</button><input id="file" type="file" accept=".obj,.fbx,.glb,.gltf" hidden /></aside>
  <section class="workspace"><div class="toolbar"><span>VIEWPORT</span><span id="engineLabel">REALTIME · WEBGL</span><button id="home">Reset View</button></div><div id="viewport"></div><div class="bottom"><span id="hint">Drag to orbit · Scroll to zoom · Click an object to select</span><span id="count">0 OBJECTS</span></div></section>
  <aside class="right"><div class="panel-title">RENDER ENGINE</div><label>Engine<select id="engine"><option value="realtime">Real-time (WebGL)</option><option value="path">Path tracing (preview)</option></select></label><label>Resolution<select id="resolution"><option>720p</option><option selected>1080p</option><option>2K</option></select></label><label>Quality <input id="quality" type="range" min="1" max="4" value="2"></label><button class="primary" id="render">Render Preview</button><div class="panel-title">TRANSFORM</div><div class="mode-row"><button class="mode active" data-mode="translate">Move</button><button class="mode" data-mode="rotate">Rotate</button><button class="mode" data-mode="scale">Scale</button></div><label>Name<input id="selected" readonly value="None"></label><div class="xyz"><label>X<input id="px" type="number" step="0.1"></label><label>Y<input id="py" type="number" step="0.1"></label><label>Z<input id="pz" type="number" step="0.1"></label></div><div class="xyz"><label>Rot X<input id="rx" type="number" step="5"></label><label>Rot Y<input id="ry" type="number" step="5"></label><label>Rot Z<input id="rz" type="number" step="5"></label></div><div class="xyz"><label>Scale X<input id="sx" type="number" step="0.1"></label><label>Scale Y<input id="sy" type="number" step="0.1"></label><label>Scale Z<input id="sz" type="number" step="0.1"></label></div><button id="delete" class="danger">Delete Selected</button><div class="panel-title">PROJECT</div><label>Project name<input id="pname" type="text" value="Untitled Project"></label><button id="cloud" class="primary">Save to Cloud</button><p class="note">Your scene is stored in the cloud and reloads automatically when you return.</p></aside>
 </main><div id="toast" class="toast"></div>
</div>`;

const viewport = document.querySelector<HTMLDivElement>('#viewport')!;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#171d29');
const camera = new THREE.PerspectiveCamera(50, 1, .1, 1000);
camera.position.set(5, 4, 7);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
viewport.appendChild(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
scene.add(new THREE.HemisphereLight(0xffffff, 0x39445a, 2));
const key = new THREE.DirectionalLight(0xffffff, 3);
key.position.set(4, 8, 5);
key.castShadow = true;
scene.add(key);
const grid = new THREE.GridHelper(20, 20, 0x53617b, 0x30394b);
scene.add(grid);

const objects: THREE.Object3D[] = [];
let selected: THREE.Object3D | null = null;
const mat = () => new THREE.MeshStandardMaterial({ color: 0x6d91d7, roughness: .48, metalness: .05 });

const gizmo = new TransformControls(camera, renderer.domElement);
gizmo.setSize(0.8);
scene.add(gizmo.getHelper());
gizmo.addEventListener('dragging-changed', e => { controls.enabled = !(e as unknown as { value: boolean }).value; });
gizmo.addEventListener('objectChange', () => syncFields());

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };
renderer.domElement.addEventListener('pointerdown', e => { downPos = { x: e.clientX, y: e.clientY }; });
renderer.domElement.addEventListener('pointerup', e => {
  if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 5) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(objects, true);
  if (hits.length) {
    let o: THREE.Object3D | null = hits[0].object;
    while (o && !objects.includes(o)) o = o.parent;
    if (o) select(o);
  } else if (selected) {
    deselect();
  }
});

function add(kind: string) {
  let geo: THREE.BufferGeometry;
  if (kind === 'sphere') geo = new THREE.SphereGeometry(1, 32, 20);
  else if (kind === 'plane') geo = new THREE.PlaneGeometry(4, 4);
  else geo = new THREE.BoxGeometry(1.7, 1.7, 1.7);
  const mesh = new THREE.Mesh(geo, mat());
  mesh.name = kind[0].toUpperCase() + kind.slice(1) + '_' + (objects.length + 1);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (kind === 'plane') { mesh.rotation.x = -Math.PI / 2; mesh.position.y = -.9; (mesh.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; }
  else mesh.position.y = .1;
  scene.add(mesh);
  objects.push(mesh);
  select(mesh);
  refresh();
}

function select(o: THREE.Object3D) {
  selected = o;
  gizmo.attach(o);
  (document.querySelector('#selected') as HTMLInputElement).value = o.name;
  syncFields();
  refresh();
}
function deselect() {
  selected = null;
  gizmo.detach();
  (document.querySelector('#selected') as HTMLInputElement).value = 'None';
  ['px','py','pz','rx','ry','rz','sx','sy','sz'].forEach(id => { (document.querySelector('#' + id) as HTMLInputElement).value = ''; });
  refresh();
}
function syncFields() {
  if (!selected) return;
  const deg = (r: number) => Math.round(THREE.MathUtils.radToDeg(r) * 10) / 10;
  (document.querySelector('#px') as HTMLInputElement).value = selected.position.x.toFixed(2);
  (document.querySelector('#py') as HTMLInputElement).value = selected.position.y.toFixed(2);
  (document.querySelector('#pz') as HTMLInputElement).value = selected.position.z.toFixed(2);
  (document.querySelector('#rx') as HTMLInputElement).value = String(deg(selected.rotation.x));
  (document.querySelector('#ry') as HTMLInputElement).value = String(deg(selected.rotation.y));
  (document.querySelector('#rz') as HTMLInputElement).value = String(deg(selected.rotation.z));
  (document.querySelector('#sx') as HTMLInputElement).value = selected.scale.x.toFixed(2);
  (document.querySelector('#sy') as HTMLInputElement).value = selected.scale.y.toFixed(2);
  (document.querySelector('#sz') as HTMLInputElement).value = selected.scale.z.toFixed(2);
}
const fieldMap: Record<string, 'position' | 'rotation' | 'scale'> = { p: 'position', r: 'rotation', s: 'scale' };
['px','py','pz','rx','ry','rz','sx','sy','sz'].forEach(id => {
  (document.querySelector('#' + id) as HTMLInputElement).addEventListener('input', () => {
    if (!selected) return;
    const v = parseFloat((document.querySelector('#' + id) as HTMLInputElement).value);
    if (isNaN(v)) return;
    const kind = fieldMap[id[0]];
    const axis = id[1].toLowerCase() as 'x' | 'y' | 'z';
    if (kind === 'rotation') selected.rotation[axis] = THREE.MathUtils.degToRad(v);
    else selected[kind][axis] = v;
  });
});
document.querySelectorAll<HTMLButtonElement>('.mode').forEach(b => b.onclick = () => {
  document.querySelectorAll('.mode').forEach(m => m.classList.remove('active'));
  b.classList.add('active');
  gizmo.setMode(b.dataset.mode as 'translate' | 'rotate' | 'scale');
});
document.querySelector('#delete')!.addEventListener('click', () => {
  if (!selected) return toast('Select an object first');
  const i = objects.indexOf(selected);
  if (i >= 0) objects.splice(i, 1);
  gizmo.detach();
  scene.remove(selected);
  selected = null;
  deselect();
  refresh();
  toast('Object deleted');
});

function refresh() {
  const list = document.querySelector<HTMLDivElement>('#objects')!;
  list.innerHTML = '';
  objects.forEach(o => {
    const b = document.createElement('button');
    b.className = 'object ' + (o === selected ? 'active' : '');
    b.textContent = '◇  ' + o.name;
    b.onclick = () => select(o);
    list.appendChild(b);
  });
  document.querySelector('#count')!.textContent = objects.length + ' OBJECTS';
}
function toast(s: string) {
  const t = document.querySelector<HTMLDivElement>('#toast')!;
  t.textContent = s;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2600);
}
function download(name: string, data: Blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(data);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}
document.querySelectorAll<HTMLButtonElement>('[data-add]').forEach(b => b.onclick = () => add(b.dataset.add!));
document.querySelector('#home')!.addEventListener('click', () => { camera.position.set(5, 4, 7); controls.target.set(0, 0, 0); });
document.querySelector('#import')!.addEventListener('click', () => (document.querySelector('#file') as HTMLInputElement).click());
document.querySelector('#file')!.addEventListener('change', async (e) => {
  const f = (e.target as HTMLInputElement).files?.[0];
  if (!f) return;
  try {
    const ext = f.name.split('.').pop()?.toLowerCase();
    let obj: THREE.Object3D;
    if (ext === 'obj') obj = new OBJLoader().parse(await f.text());
    else if (ext === 'fbx') obj = new FBXLoader().parse(await f.arrayBuffer(), '');
    else {
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      const gltf = await new GLTFLoader().parseAsync(await f.arrayBuffer(), '');
      obj = gltf.scene;
    }
    obj.name = f.name;
    scene.add(obj);
    objects.push(obj);
    select(obj);
    toast('Imported ' + f.name);
  } catch (err) { console.error(err); toast('Import failed: unsupported or invalid file'); }
  (e.target as HTMLInputElement).value = '';
});
document.querySelector('#obj')!.addEventListener('click', () => {
  if (!objects.length) return toast('Add or import an object first');
  const text = new OBJExporter().parse(scene);
  download('3d-studio-scene.obj', new Blob([text], { type: 'text/plain' }));
  toast('OBJ exported');
});
document.querySelector('#fbx')!.addEventListener('click', () => {
  if (!objects.length) return toast('Add or import an object first');
  try {
    const data = makeAsciiFBX(objects);
    download('3d-studio-mesh.fbx', new Blob([data], { type: 'application/octet-stream' }));
    toast('Basic mesh FBX exported');
  } catch (e) { console.error(e); toast('FBX export failed'); }
});
document.querySelector('#glb')!.addEventListener('click', async () => {
  try {
    const data = await new GLTFExporter().parseAsync(scene, { binary: true });
    download('3d-studio-scene.glb', new Blob([data as ArrayBuffer], { type: 'model/gltf-binary' }));
    toast('GLB exported');
  } catch (e) { console.error(e); toast('GLB export failed'); }
});

function makeAsciiFBX(items: THREE.Object3D[]) {
  let id = 100000, geometries = '', models = '', connections = '';
  const geomIds: number[] = [], modelIds: number[] = [];
  for (const item of items) {
    item.updateMatrixWorld(true);
    item.traverse(child => {
      if (!(child instanceof THREE.Mesh)) return;
      const g = child.geometry.toNonIndexed();
      const p = g.getAttribute('position');
      if (!p) return;
      const gid = id++, mid = id++;
      geomIds.push(gid); modelIds.push(mid);
      const verts: number[] = [];
      for (let i = 0; i < p.count; i++) {
        const v = new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(child.matrixWorld);
        verts.push(v.x, v.y, v.z);
      }
      const faces: number[] = [];
      for (let i = 0; i < p.count; i += 3) faces.push(i, i + 1, -(i + 3));
      geometries += `\n Geometry: ${gid}, "Geometry::${child.name}", "Mesh" { Vertices: *${verts.length} { a: ${verts.join(',')} } PolygonVertexIndex: *${faces.length} { a: ${faces.join(',')} } }\n`;
      models += `\n Model: ${mid}, "Model::${child.name}", "Mesh" { Version: 232 Properties70: { P: "Lcl Translation", "Lcl Translation", "", "A",0,0,0 } }\n`;
      connections += `\n C: "OO",${gid},${mid}\n C: "OO",${mid},0\n`;
    });
  }
  return `; FBX 7.4.0 project file\nFBXHeaderExtension: { FBXHeaderVersion: 1003 FBXVersion: 7400}\nGlobalSettings: { Version: 1000 }\nDefinitions: { Version: 100 Count: ${geomIds.length + modelIds.length + 1} ObjectType: "Geometry" { Count: ${geomIds.length} } ObjectType: "Model" { Count: ${modelIds.length} } }\nObjects: {\n${geometries}${models}}\nConnections: {\n${connections}}`;
}

type SavedObject = {
  name: string;
  kind: string;
  position: number[];
  rotation: number[];
  scale: number[];
  color: string;
};

function serialize(): SavedObject[] {
  return objects.filter(o => o instanceof THREE.Mesh).map(o => {
    const m = o as THREE.Mesh;
    const mat = m.material as THREE.MeshStandardMaterial;
    return {
      name: o.name,
      kind: o.userData.kind ?? 'imported',
      position: o.position.toArray(),
      rotation: [o.rotation.x, o.rotation.y, o.rotation.z],
      scale: o.scale.toArray(),
      color: '#' + (mat?.color?.getHexString?.() ?? '6d91d7'),
    };
  });
}

async function restore(rows: SavedObject[]) {
  for (const o of objects) scene.remove(o);
  objects.length = 0;
  deselect();
  for (const row of rows) {
    let obj: THREE.Object3D | null = null;
    if (row.kind === 'box' || row.kind === 'sphere' || row.kind === 'plane') {
      let geo: THREE.BufferGeometry;
      if (row.kind === 'sphere') geo = new THREE.SphereGeometry(1, 32, 20);
      else if (row.kind === 'plane') geo = new THREE.PlaneGeometry(4, 4);
      else geo = new THREE.BoxGeometry(1.7, 1.7, 1.7);
      const mesh = new THREE.Mesh(geo, mat());
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      if (row.kind === 'plane') (mesh.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
      obj = mesh;
    }
    if (!obj) continue;
    obj.name = row.name;
    obj.position.fromArray(row.position);
    obj.rotation.set(row.rotation[0], row.rotation[1], row.rotation[2]);
    obj.scale.fromArray(row.scale);
    if (row.color) (obj as THREE.Mesh).material = new THREE.MeshStandardMaterial({ color: new THREE.Color(row.color), roughness: .48, metalness: .05 });
    scene.add(obj);
    objects.push(obj);
  }
  refresh();
}

// Cloud save via Supabase
const PROJECT_KEY = '3d-studio-project-id';

document.querySelector('#save')!.addEventListener('click', () => (document.querySelector('#cloud') as HTMLButtonElement).click());
document.querySelector('#cloud')!.addEventListener('click', async () => {
  const name = (document.querySelector('#pname') as HTMLInputElement).value.trim() || 'Untitled Project';
  const payload = { name, data: { version: 2, objects: serialize() } };
  const existingId = localStorage.getItem(PROJECT_KEY);
  try {
    if (existingId) {
      const { error } = await supabase.from('projects').update(payload).eq('id', existingId);
      if (error) throw error;
    } else {
      const { data, error } = await supabase.from('projects').insert(payload).select('id').maybeSingle();
      if (error) throw error;
      if (data?.id) localStorage.setItem(PROJECT_KEY, data.id);
    }
    toast('Saved to cloud');
  } catch (err) {
    console.error(err);
    toast('Cloud save failed — check your connection');
  }
});

(async function loadLast() {
  const existingId = localStorage.getItem(PROJECT_KEY);
  if (!existingId) return;
  const { data, error } = await supabase.from('projects').select('name, data').eq('id', existingId).maybeSingle();
  if (error || !data) return;
  (document.querySelector('#pname') as HTMLInputElement).value = data.name;
  const rows = (data.data as { objects?: SavedObject[] })?.objects;
  if (Array.isArray(rows) && rows.length) {
    await restore(rows);
    toast('Project loaded from cloud');
  }
})();

document.querySelector('#render')!.addEventListener('click', () => {
  renderer.render(scene, camera);
  renderer.domElement.toBlob(b => { if (b) download('3d-studio-render.png', b); });
  toast('Preview image exported');
});
document.querySelector('#engine')!.addEventListener('change', (e) => {
  const v = (e.target as HTMLSelectElement).value;
  document.querySelector('#engineLabel')!.textContent = v === 'path' ? 'PATH TRACING · PREVIEW' : 'REALTIME · WEBGL';
  toast(v === 'path' ? 'Path tracing is planned for a future engine module' : 'Real-time engine active');
});

function resize() {
  const w = viewport.clientWidth, h = viewport.clientHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
new ResizeObserver(resize).observe(viewport);
resize();

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();

if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
if (!navigator.onLine) document.querySelector('#offline')!.textContent = '● OFFLINE READY';
window.addEventListener('offline', () => document.querySelector('#offline')!.textContent = '● OFFLINE');
window.addEventListener('online', () => document.querySelector('#offline')!.textContent = '● ONLINE');
