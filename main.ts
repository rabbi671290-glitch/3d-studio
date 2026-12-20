import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { OBJExporter } from 'three/addons/exporters/OBJExporter.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

const root=document.querySelector<HTMLDivElement>('#root')!;
root.innerHTML=`
<div class="app">
 <header><div class="brand"><span class="logo">◇</span><div><b>3D STUDIO</b><small>OFFLINE CREATION SPACE</small></div></div><div class="head-actions"><span id="offline" class="status">● READY</span><button id="save">Save Project</button></div></header>
 <main>
  <aside class="left"><div class="panel-title">CREATE</div><button data-add="box">＋ Cube</button><button data-add="sphere">＋ Sphere</button><button data-add="plane">＋ Plane</button><div class="panel-title">SCENE</div><div id="objects" class="objects"></div><div class="panel-title">FILES</div><button id="import">⇧ Import 3D</button><button id="obj">⇩ Export OBJ</button><button id="fbx">⇩ Export FBX</button><button id="glb">⇩ Export GLB</button><input id="file" type="file" accept=".obj,.fbx,.glb,.gltf" hidden /></aside>
  <section class="workspace"><div class="toolbar"><span>VIEWPORT</span><span id="engineLabel">REALTIME · WEBGL</span><button id="home">Reset View</button></div><div id="viewport"></div><div class="bottom"><span id="hint">Drag to orbit · Pinch/scroll to zoom</span><span id="count">0 OBJECTS</span></div></section>
  <aside class="right"><div class="panel-title">RENDER ENGINE</div><label>Engine<select id="engine"><option value="realtime">Real-time (WebGL)</option><option value="path">Path tracing (preview)</option></select></label><label>Resolution<select id="resolution"><option>720p</option><option selected>1080p</option><option>2K</option></select></label><label>Quality <input id="quality" type="range" min="1" max="4" value="2"></label><button class="primary" id="render">Render Preview</button><div class="panel-title">TRANSFORM</div><label>Selected object<input id="selected" readonly value="None"></label><p class="note">Select an object in the Scene list. Full transform tools are coming in the next build.</p><div class="panel-title">PROJECT</div><p class="note">Your scene stays on this device. Internet is not required after the app has been installed and cached.</p></aside>
 </main><div id="toast" class="toast"></div>
</div>`;
const viewport=document.querySelector<HTMLDivElement>('#viewport')!;
const scene=new THREE.Scene(); scene.background=new THREE.Color('#171d29');
const camera=new THREE.PerspectiveCamera(50,1,.1,1000); camera.position.set(5,4,7);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.outputColorSpace=THREE.SRGBColorSpace;
viewport.appendChild(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement); controls.enableDamping=true;
scene.add(new THREE.HemisphereLight(0xffffff,0x39445a,2));
const key=new THREE.DirectionalLight(0xffffff,3); key.position.set(4,8,5); key.castShadow=true; scene.add(key);
const grid=new THREE.GridHelper(20,20,0x53617b,0x30394b); scene.add(grid);
const objects:THREE.Object3D[]=[]; let selected:THREE.Object3D|null=null;
const mat=()=>new THREE.MeshStandardMaterial({color:0x6d91d7,roughness:.48,metalness:.05});
function add(kind:string){
 let geo:THREE.BufferGeometry;
 if(kind==='sphere') geo=new THREE.SphereGeometry(1,32,20);
 else if(kind==='plane') geo=new THREE.PlaneGeometry(4,4);
 else geo=new THREE.BoxGeometry(1.7,1.7,1.7);
 const mesh=new THREE.Mesh(geo,mat()); mesh.name=kind[0].toUpperCase()+kind.slice(1)+'_'+(objects.length+1); mesh.castShadow=true; mesh.receiveShadow=true;
 if(kind==='plane'){mesh.rotation.x=-Math.PI/2;mesh.position.y=-.9;mesh.material.side=THREE.DoubleSide;}
 else mesh.position.y=.1;
 scene.add(mesh); objects.push(mesh); select(mesh); refresh();
}
function select(o:THREE.Object3D){selected=o;document.querySelector('#selected')!.textContent=o.name;refresh();}
function refresh(){
 const list=document.querySelector<HTMLDivElement>('#objects')!; list.innerHTML='';
 objects.forEach(o=>{const b=document.createElement('button');b.className='object '+(o===selected?'active':'');b.textContent='◇  '+o.name;b.onclick=()=>select(o);list.appendChild(b);});
 document.querySelector('#count')!.textContent=objects.length+' OBJECTS';
}
function toast(s:string){const t=document.querySelector<HTMLDivElement>('#toast')!;t.textContent=s;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2600);}
function download(name:string,data:Blob){const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=name;a.click();URL.revokeObjectURL(a.href);}
document.querySelectorAll<HTMLButtonElement>('[data-add]').forEach(b=>b.onclick=()=>add(b.dataset.add!));
document.querySelector('#home')!.addEventListener('click',()=>{camera.position.set(5,4,7);controls.target.set(0,0,0);});
document.querySelector('#import')!.addEventListener('click',()=> (document.querySelector('#file') as HTMLInputElement).click());
document.querySelector('#file')!.addEventListener('change',async(e)=>{
 const f=(e.target as HTMLInputElement).files?.[0];if(!f)return;
 try{const ext=f.name.split('.').pop()?.toLowerCase();let obj:THREE.Object3D;
 if(ext==='obj') obj=new OBJLoader().parse(await f.text());
 else if(ext==='fbx') obj=new FBXLoader().parse(await f.arrayBuffer(),'');
 else {const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');const gltf=await new GLTFLoader().parseAsync(await f.arrayBuffer(),'');obj=gltf.scene;}
 obj.name=f.name;scene.add(obj);objects.push(obj);select(obj);toast('Imported '+f.name);
 }catch(err){console.error(err);toast('Import failed: unsupported or invalid file');}
 (e.target as HTMLInputElement).value='';
});
document.querySelector('#obj')!.addEventListener('click',()=>{if(!objects.length)return toast('Add or import an object first');const text=new OBJExporter().parse(scene);download('3d-studio-scene.obj',new Blob([text],{type:'text/plain'}));toast('OBJ exported');});
document.querySelector('#fbx')!.addEventListener('click',()=>{if(!objects.length)return toast('Add or import an object first');try{const data=makeAsciiFBX(objects);download('3d-studio-mesh.fbx',new Blob([data],{type:'application/octet-stream'}));toast('Basic mesh FBX exported');}catch(e){console.error(e);toast('FBX export failed');}});
document.querySelector('#glb')!.addEventListener('click',async()=>{try{const data=await new GLTFExporter().parseAsync(scene,{binary:true});download('3d-studio-scene.glb',new Blob([data as ArrayBuffer],{type:'model/gltf-binary'}));toast('GLB exported');}catch(e){console.error(e);toast('GLB export failed');}});
function makeAsciiFBX(items:THREE.Object3D[]){
 let id=100000, geometries='',models='',connections='';const geomIds:number[]=[],modelIds:number[]=[];
 for(const item of items){item.updateMatrixWorld(true);item.traverse(child=>{if(!(child instanceof THREE.Mesh))return;const g=child.geometry.toNonIndexed();const p=g.getAttribute('position');if(!p)return;const gid=id++,mid=id++;geomIds.push(gid);modelIds.push(mid);
 const verts:number[]=[];for(let i=0;i<p.count;i++){const v=new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(child.matrixWorld);verts.push(v.x,v.y,v.z);}
 const faces:number[]=[];for(let i=0;i<p.count;i+=3)faces.push(i,i+1,-(i+3));
 geometries+=` Geometry: ${gid}, "Geometry::${child.name}", "Mesh" { Vertices: *${verts.length} { a: ${verts.join(',')} } PolygonVertexIndex: *${faces.length} { a: ${faces.join(',')} } }\\n`;
 models+=` Model: ${mid}, "Model::${child.name}", "Mesh" { Version: 232 Properties70: { P: "Lcl Translation", "Lcl Translation", "", "A",0,0,0 } }\\n`;
 connections+=` C: "OO",${gid},${mid}\\n C: "OO",${mid},0\\n`;
 });}
 return `; FBX 7.4.0 project file\\nFBXHeaderExtension: { FBXHeaderVersion: 1003 FBXVersion: 7400}\\nGlobalSettings: { Version: 1000 }\\nDefinitions: { Version: 100 Count: ${geomIds.length+modelIds.length+1} ObjectType: "Geometry" { Count: ${geomIds.length} } ObjectType: "Model" { Count: ${modelIds.length} } }\\nObjects: {\\n${geometries}${models}}\\nConnections: {\\n${connections}}`;
}
document.querySelector('#save')!.addEventListener('click',()=>{const data={version:1,objects:objects.map(o=>({name:o.name,type:o.type,position:o.position.toArray(),rotation:o.rotation.toArray(),scale:o.scale.toArray()}))};localStorage.setItem('3d-studio-project',JSON.stringify(data));toast('Project saved on this device');});
document.querySelector('#render')!.addEventListener('click',()=>{renderer.render(scene,camera);renderer.domElement.toBlob(b=>{if(b)download('3d-studio-render.png',b);});toast('Preview image exported');});
document.querySelector('#engine')!.addEventListener('change',(e)=>{const v=(e.target as HTMLSelectElement).value;document.querySelector('#engineLabel')!.textContent=v==='path'?'PATH TRACING · PREVIEW':'REALTIME · WEBGL';toast(v==='path'?'Path tracing is planned for a future engine module':'Real-time engine active');});
function resize(){const w=viewport.clientWidth,h=viewport.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);}
new ResizeObserver(resize).observe(viewport);resize();
function animate(){requestAnimationFrame(animate);controls.update();renderer.render(scene,camera);}animate();
if('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
if(!navigator.onLine)document.querySelector('#offline')!.textContent='● OFFLINE READY';
window.addEventListener('offline',()=>document.querySelector('#offline')!.textContent='● OFFLINE');
window.addEventListener('online',()=>document.querySelector('#offline')!.textContent='● ONLINE');
