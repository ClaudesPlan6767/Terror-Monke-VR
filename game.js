import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { VRButton } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/webxr/VRButton.js';

const $ = id => document.getElementById(id);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x91b8c8);
scene.fog = new THREE.Fog(0x91b8c8, 35, 115);
const camera = new THREE.PerspectiveCamera(75, innerWidth/innerHeight, .05, 180);
camera.position.set(0,1.62,5);
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(innerWidth,innerHeight);
renderer.xr.enabled = true;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const hemi = new THREE.HemisphereLight(0xd9efff,0x4d563d,2.0); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff,2.0); sun.position.set(-15,25,10); sun.castShadow=true; scene.add(sun);
scene.add(new THREE.AmbientLight(0xffffff,.25));

const mat=(color,roughness=.85)=>new THREE.MeshStandardMaterial({color,roughness});
const groundMat=mat(0x777b43), wallMat=mat(0x777d78), trimMat=mat(0x343b3d), padMat=mat(0xe0c52f);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(150,150),groundMat); ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
function box(x,y,z,sx,sy,sz,m=wallMat){const o=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);return o;}
function building(x,z,w,d,h=5){
 box(x,h/2,z,w,h,d,wallMat);
 box(x,h+.12,z,w+.25,.25,d+.25,trimMat);
 // doorway opening is represented by two side pillars and a lintel on the front.
}
function fence(x,z,w,d){box(x,1.1,z,w,2.2,d,trimMat);}
building(0,-20,34,1,5); building(-17,-5,1,30,5); building(17,-5,1,30,5);
building(0,10,34,1,5);
building(-9,-10,9,8,4); building(9,-10,9,8,4);
building(-8,3,7,7,3.6); building(9,3,8,7,3.6);
fence(-9,18,18,.35); fence(9,18,18,.35); fence(0,27,36,.35);
box(0,.06,5,5,.12,5,padMat); // yellow spawn pad
// low obstacles and scattered cover
for(const [x,z,w,d,h] of [[-12,-3,3,3,1.2],[12,-3,3,3,1.2],[-4,-15,4,2,1.6],[5,-15,3,3,1.3],[-12,8,3,3,1.4],[13,8,3,3,1.4],[0,22,5,2,1.5]]) box(x,h/2,z,w,h,d,trimMat);

const rig=new THREE.Group(); scene.add(rig); rig.position.set(0,0,5); rig.add(camera);
const controllers=[renderer.xr.getController(0),renderer.xr.getController(1)];
const grips=[renderer.xr.getControllerGrip(0),renderer.xr.getControllerGrip(1)];
controllers.forEach((c,i)=>{rig.add(c); const g=new THREE.Mesh(new THREE.SphereGeometry(.105,16,12),mat(i===0?0x52b7ff:0xff9b52)); c.add(g);rig.add(grips[i]);});
const armMat=[mat(0x4b3427),mat(0x4b3427)];
const handMeshes=[], armMeshes=[];
for(let i=0;i<2;i++){
 const hand=new THREE.Mesh(new THREE.SphereGeometry(.14,18,14),mat(i===0?0x63bfff:0xffaa62)); hand.castShadow=true;scene.add(hand);handMeshes.push(hand);
 const arm=new THREE.Mesh(new THREE.CylinderGeometry(.075,.12,1,12),armMat[i]);arm.castShadow=true;scene.add(arm);armMeshes.push(arm);
}
function worldPos(obj){const v=new THREE.Vector3();obj.getWorldPosition(v);return v;}
function setSegment(mesh,a,b){const mid=a.clone().add(b).multiplyScalar(.5);mesh.position.copy(mid);const dir=b.clone().sub(a);mesh.scale.set(1,dir.length(),1);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());}
const player={vel:new THREE.Vector3(),speed:1,monster:false};
let handOffset=[0,0],prev=[new THREE.Vector3(),new THREE.Vector3()],hasPrev=[false,false],handDown=[false,false];
const clock=new THREE.Clock();
const solidBoxes=[];
function addSolidFromMesh(mesh){const b=new THREE.Box3().setFromObject(mesh);solidBoxes.push(b);}
scene.updateMatrixWorld(true);
scene.traverse(o=>{if(o.isMesh&&o.geometry.type==='BoxGeometry'&&o!==ground)addSolidFromMesh(o);});
function rawHand(i){return worldPos(controllers[i]);}
function handPoint(i){const p=rawHand(i);p.y+=handOffset[i];return p;}
function calibrate(){scene.updateMatrixWorld(true);for(let i=0;i<2;i++){const p=rawHand(i);handOffset[i]=.13-p.y;prev[i].copy(handPoint(i));hasPrev[i]=true;}$('status').textContent='Arms calibrated. Push against the floor to move.';}
function touchingSurface(p){
 if(p.y<.32)return true;
 for(const b of solidBoxes){if(p.x>=b.min.x-.17&&p.x<=b.max.x+.17&&p.y>=b.min.y-.17&&p.y<=b.max.y+.17&&p.z>=b.min.z-.17&&p.z<=b.max.z+.17)return true;}
 return false;
}
function moveVR(dt){
 scene.updateMatrixWorld(true);
 for(let i=0;i<2;i++){
  const p=handPoint(i);
  if(hasPrev[i]){
   const delta=p.clone().sub(prev[i]);
   const contact=touchingSurface(p)||touchingSurface(prev[i]);
   if(contact){
    // The hand's motion against a surface propels the body in the opposite direction.
    const push=delta.clone().multiplyScalar(-1);
    push.y*=.72;
    const strength=Math.min(1,dt*24)*player.speed;
    player.vel.addScaledVector(push, strength*15);
   }
  }
  prev[i].copy(p);hasPrev[i]=true;
 }
 player.vel.y-=9.8*dt;
 player.vel.multiplyScalar(Math.pow(.986,dt*60));
 rig.position.addScaledVector(player.vel,dt);
 if(rig.position.y<0){rig.position.y=0;if(player.vel.y<0)player.vel.y=0;}
 rig.position.x=THREE.MathUtils.clamp(rig.position.x,-15.5,15.5);
 rig.position.z=THREE.MathUtils.clamp(rig.position.z,-18,25);
}
function updateArms(){
 scene.updateMatrixWorld(true);
 const head=worldPos(camera);
 for(let i=0;i<2;i++){
  const hand=handPoint(i);handMeshes[i].position.copy(hand);
  const shoulder=head.clone().add(new THREE.Vector3(i===0?-.23:.23,-.28,-.04));
  setSegment(armMeshes[i],shoulder,hand);
 }
}
function makeMonke(x,z,color=0x8a5738){
 const root=new THREE.Group();root.position.set(x,0,z);scene.add(root);
 const body=new THREE.Mesh(new THREE.SphereGeometry(.42,18,14),mat(color));body.position.y=.72;body.scale.set(.85,1.1,.75);body.castShadow=true;root.add(body);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.32,18,14),mat(color));head.position.set(0,1.28,-.05);head.castShadow=true;root.add(head);
 const eyeMat=mat(0x111111);
 for(const s of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.045,10,8),eyeMat);eye.position.set(s*.12,1.32,-.33);root.add(eye);}
 for(const s of [-1,1]){const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.5,4,8),mat(color));arm.position.set(s*.42,.78,-.05);arm.rotation.z=s*.8;root.add(arm);}
 return {root,alive:true,home:new THREE.Vector3(x,0,z),grabbed:[false,false],parts:[]};
}
const npcs=[];
for(let i=0;i<19;i++){const a=i*2.399;const r=7+(i%4)*2.2;npcs.push(makeMonke(Math.cos(a)*r,Math.sin(a)*r-4,[0x8a5738,0x6e8050,0x9a7652,0x655c88][i%4]));}
const monster=makeMonke(0,-16,0x4a2525);monster.root.scale.setScalar(1.35);
function respawn(n){n.root.visible=true;n.root.position.copy(n.home);n.alive=true;n.grabbed=[false,false];}
function tagNearby(){const p=rig.position;for(const n of npcs){if(n.alive&&n.root.position.distanceTo(p)<3.2){n.root.visible=false;n.alive=false;setTimeout(()=>respawn(n),1800);}}}
function updateNPCs(dt){
 const target=rig.position;
 for(const n of npcs){if(!n.alive)continue;const d=n.root.position.distanceTo(target);if(d<9){const dir=target.clone().sub(n.root.position);dir.y=0;if(dir.lengthSq()>.01)n.root.position.addScaledVector(dir.normalize(),dt*.85);} }
 if(!player.monster){const d=monster.root.position.distanceTo(target);if(d>1.15){const dir=target.clone().sub(monster.root.position);dir.y=0;monster.root.position.addScaledVector(dir.normalize(),dt*1.8);}else{$('status').textContent='The hunter caught you!';rig.position.set(0,0,5);player.vel.set(0,0,0);}}
 else {const d=monster.root.position.distanceTo(target);if(d>1.3){const dir=target.clone().sub(monster.root.position);dir.y=0;monster.root.position.addScaledVector(dir.normalize(),dt*2.5);}}
}
function grabClosest(i){
 const p=handPoint(i);let best=null,bd=1.25;
 for(const n of npcs){if(!n.alive||n.grabbed.some(Boolean))continue;const hp=n.root.position.clone().add(new THREE.Vector3(0,.9,0));const d=hp.distanceTo(p);if(d<bd){best=n;bd=d;}}
 if(best){best.grabbed[i]=true;best.root.userData.grabbedBy=i;return best;}return null;
}
let held=[null,null];
controllers.forEach((c,i)=>{
 c.addEventListener('squeezestart',()=>{held[i]=grabClosest(i);});
 c.addEventListener('squeezeend',()=>{const n=held[i];if(n){n.grabbed[i]=false;if(held[1-i]===n){n.root.visible=false;n.alive=false;held[1-i]=null;held[i]=null;setTimeout(()=>respawn(n),1600);} }held[i]=null;});
});
function setCheats(v){$('cheatPanel').style.display=v?'block':'none';}
$('cheatToggle').onclick=()=>setCheats($('cheatPanel').style.display!=='block');
$('closeCheats').onclick=()=>setCheats(false);
$('speedCheat').onclick=()=>{player.speed=player.speed===1?2.3:1;$('speedCheat').textContent='SUPER SPEED: '+(player.speed>1?'ON':'OFF');};
$('monsterCheat').onclick=()=>{player.monster=!player.monster;$('monsterCheat').textContent='BECOME MONSTER: '+(player.monster?'ON':'OFF');};
$('tagCheat').onclick=tagNearby;
$('calibrate').onclick=calibrate;
function checkXButton(){
 const session=renderer.xr.getSession();if(!session)return;
 for(const source of session.inputSources){if(!source.gamepad)continue;const b=source.gamepad.buttons;
  // Quest left X is commonly button index 4; edge-detect it.
  const pressed=!!(b[4]&&b[4].pressed);
  const key=source.handedness||'none';
  if(key==='left'){if(pressed&&!source._xWasDown)setCheats($('cheatPanel').style.display!=='block');source._xWasDown=pressed;}
 }
}
let keys={};addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==='c')setCheats($('cheatPanel').style.display!=='block');if(e.key.toLowerCase()==='e')desktopGrab();});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
let yaw=0,pitch=0,desktop=false;
renderer.domElement.addEventListener('click',()=>{if(desktop)renderer.domElement.requestPointerLock();});
addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement){yaw-=e.movementX*.002;pitch=THREE.MathUtils.clamp(pitch-e.movementY*.002,-1.2,1.2);camera.rotation.set(pitch,yaw,0);}});
function desktopGrab(){let best=null,bd=2.5;for(const n of npcs){if(!n.alive)continue;const d=n.root.position.distanceTo(rig.position);if(d<bd){best=n;bd=d;}}if(best){best.root.visible=false;best.alive=false;setTimeout(()=>respawn(best),1500);}}
function moveDesktop(dt){const f=new THREE.Vector3(Math.sin(yaw),0,-Math.cos(yaw));const r=new THREE.Vector3(f.z,0,-f.x);if(keys.w)rig.position.addScaledVector(f,dt*5);if(keys.s)rig.position.addScaledVector(f,-dt*5);if(keys.a)rig.position.addScaledVector(r,-dt*5);if(keys.d)rig.position.addScaledVector(r,dt*5);}
$('playDesktop').onclick=()=>{desktop=true;$('overlay').style.display='none';$('cheatToggle').style.display='inline-block';camera.position.set(0,1.62,0);};
$('enterVR').onclick=async()=>{try{const session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor','bounded-floor']});await renderer.xr.setSession(session);$('overlay').style.display='none';$('status').textContent='VR connected. Hold controllers low and press CALIBRATE ARMS in cheats.';setTimeout(()=>{if(renderer.xr.isPresenting)calibrate();},1100);}catch(e){$('status').textContent='Could not start VR: '+e.message;}};
renderer.setAnimationLoop(()=>{
 const dt=Math.min(clock.getDelta(),.04);
 if(renderer.xr.isPresenting){moveVR(dt);checkXButton();}else if(desktop){moveDesktop(dt);}
 updateNPCs(dt);updateArms();renderer.render(scene,camera);
});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
