import * as THREE from 'three';
import './style.css';
import { INITIAL_STATE, movePlayer, serializeState, type Direction, type GameState } from './game/state';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const boot = $('boot');
const app = $('app');
let state: GameState = { ...INITIAL_STATE };
declare global { interface Window { __gameDebug?: () => Readonly<GameState> } }
window.__gameDebug = () => ({ ...state });
let renderer: THREE.WebGLRenderer;

try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (error) {
  boot.textContent = `3D表示を開始できませんでした。SafariのWebGL設定を確認してください。\n${String(error)}`;
  throw error;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.outputColorSpace = THREE.SRGBColorSpace;
app.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#91b9c8');
scene.fog = new THREE.Fog('#91b9c8', 22, 65);
const camera = new THREE.PerspectiveCamera(56, innerWidth / innerHeight, .1, 120);
scene.add(new THREE.HemisphereLight(0xdff5ff, 0x45533c, 2));
const sun = new THREE.DirectionalLight(0xffd9a5, 2.5);
sun.position.set(-12, 20, 10); sun.castShadow = true; scene.add(sun);
const material = (color: string, roughness = .85) => new THREE.MeshStandardMaterial({ color, roughness });
const floor = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), material('#668b62'));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

function addBox(x:number,y:number,z:number,sx:number,sy:number,sz:number,color:string) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz), material(color));
  mesh.position.set(x,y,z); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh); return mesh;
}
function addTree(x:number,z:number) {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.18,.24,1.8,8),material('#65442d'));
  trunk.position.set(x,.9,z); trunk.castShadow=true; scene.add(trunk);
  for(let i=0;i<3;i++){const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1-i*.12,1),material(['#315f4a','#3e7652','#56875b'][i]));crown.position.set(x,1.8+i*.4,z);crown.castShadow=true;scene.add(crown);}
}
for(let x=-24;x<=24;x+=6){addTree(x,-22);addTree(x,22);}
for(let z=-16;z<=16;z+=6){addTree(-25,z);addTree(25,z);}
for(const [x,z,c] of [[-10,-8,'#b68b67'],[10,-8,'#9e9b78'],[-10,9,'#b78b74']] as const){
  addBox(x,1.1,z,4.2,2.2,3.5,c);
  const roof=new THREE.Mesh(new THREE.ConeGeometry(3.2,1.8,4),material('#704a42'));roof.rotation.y=Math.PI/4;roof.position.set(x,3,z);scene.add(roof);
}
const fountain=new THREE.Mesh(new THREE.CylinderGeometry(2,2.2,.6,16),material('#899a9b'));fountain.position.set(0,.3,-2);scene.add(fountain);
const water=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,.12,20),new THREE.MeshStandardMaterial({color:'#62c4d5',metalness:.2,roughness:.2}));water.position.set(0,.68,-2);scene.add(water);
for(let i=0;i<8;i++){const a=i*Math.PI/4;addBox(Math.cos(a)*5,2.1,-27+Math.sin(a)*3,.9,4.2,.9,'#777f80');}
const portal=new THREE.Mesh(new THREE.TorusGeometry(3,.2,12,48),new THREE.MeshStandardMaterial({color:'#63d8ef',emissive:'#1b6c8b',emissiveIntensity:1.2,metalness:.4}));portal.position.set(0,3,-28);scene.add(portal);

function makeHero(color:string,accent:string){
  const group=new THREE.Group();
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.36,.8,5,10),material(color));body.position.y=1.2;body.castShadow=true;group.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.31,16,12),material('#f0c9a5'));head.position.y=2.08;group.add(head);
  const hair=new THREE.Mesh(new THREE.SphereGeometry(.35,16,10,0,Math.PI*2,0,Math.PI*.62),material(accent));hair.position.y=2.22;group.add(hair);
  const cape=new THREE.Mesh(new THREE.ConeGeometry(.6,1.25,7),material(accent));cape.position.set(0,.83,-.32);cape.rotation.x=-.18;group.add(cape);
  const sword=new THREE.Mesh(new THREE.BoxGeometry(.07,.9,.12),new THREE.MeshStandardMaterial({color:'#c5dce8',metalness:.8,roughness:.2}));sword.position.set(.5,1.2,.15);sword.rotation.z=-.2;group.add(sword);
  return group;
}
const hero=makeHero('#315c8c','#263348');scene.add(hero);hero.position.set(state.x,0,state.z);
const elder=makeHero('#9a805c','#ddd0a8');elder.position.set(4,0,-1);scene.add(elder);
const ringTarget=new THREE.Vector3(0,0,-27);
let keys = new Set<string>();
const held = new Set<Direction>();
document.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach(button=>{
  const dir=button.dataset.dir as Direction;
  const down=(event:Event)=>{event.preventDefault();held.add(dir);button.classList.add('pressed');};
  const up=(event:Event)=>{event.preventDefault();held.delete(dir);button.classList.remove('pressed');};
  button.addEventListener('pointerdown',down);
  button.addEventListener('pointerup',up);
  button.addEventListener('pointercancel',up);
  button.addEventListener('lostpointercapture',up);
  button.addEventListener('contextmenu',e=>e.preventDefault());
});
window.addEventListener('keydown',e=>{keys.add(e.key.toLowerCase());});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>{held.clear();keys.clear();});
function updateHud(){
  $('hp').textContent=String(state.hp);$('mp').textContent=String(state.mp);$('memory').textContent=String(state.memory);
  $('objective').textContent=['村長に話しかける','森の入口を調べる','遺跡の結晶を調べる','時環の少女を探す','時環に触れる','第1章クリア'][state.chapterStage];
}
function showMessage(text:string){$('message').textContent=text;$('message').classList.add('visible');}
$('save').addEventListener('click',()=>{localStorage.setItem('refrain-ch1',serializeState(state));showMessage('冒険を記録しました');});
$('interact').addEventListener('click',()=>{
  if(state.chapterStage===0 && hero.position.distanceTo(elder.position)<3.5){state={...state,chapterStage:1};showMessage('村長「森の奥で青い光が見えた。調べてきてくれないか」');updateHud();return;}
  if(hero.position.distanceTo(ringTarget)<5){state={...state,chapterStage:5};showMessage('時環が目覚めた。第1章の導入デモをクリア！');updateHud();return;}
  showMessage('近くに調べられるものはありません');
});
$('continue').addEventListener('click',()=>{state={...state,dialogueOpen:false};$('dialogue').hidden=true;});
const clock=new THREE.Clock();
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.05);
  let direction:Direction|undefined;
  if(held.has('up')||keys.has('w')||keys.has('arrowup'))direction='up';
  else if(held.has('down')||keys.has('s')||keys.has('arrowdown'))direction='down';
  else if(held.has('left')||keys.has('a')||keys.has('arrowleft'))direction='left';
  else if(held.has('right')||keys.has('d')||keys.has('arrowright'))direction='right';
  if(direction){state=movePlayer(state,direction,dt);hero.position.set(state.x,Math.abs(Math.sin(clock.elapsedTime*12))*.035,state.z);hero.rotation.y=({up:Math.PI,down:0,left:-Math.PI/2,right:Math.PI/2})[direction];}
  const desired=new THREE.Vector3(hero.position.x,hero.position.y+6.5,hero.position.z+9);
  camera.position.lerp(desired,.08);camera.lookAt(hero.position.x,hero.position.y+1,hero.position.z-1.5);
  portal.rotation.z+=dt*.2;
  renderer.render(scene,camera);
}
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));});
$('boot').remove();$('hud').hidden=false;updateHud();animate();
