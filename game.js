import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { VRButton } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/webxr/VRButton.js';

const scene=new THREE.Scene(); scene.background=new THREE.Color(0x91a7a4); scene.fog=new THREE.Fog(0x91a7a4,38,145);
const camera=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.1,220);
const renderer=new THREE.WebGLRenderer({antialias:true}); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setSize(innerWidth,innerHeight); renderer.xr.enabled=true; renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; document.body.appendChild(renderer.domElement);
document.body.appendChild(VRButton.createButton(renderer));
scene.add(new THREE.HemisphereLight(0xdcefff,0x34402d,2.0));
const sun=new THREE.DirectionalLight(0xffe4bd,2.4);sun.position.set(-28,45,22);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);scene.add(sun);
const mat=(c,r=.85)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
const grass=mat(0x526b4b), concrete=mat(0x697675), wallmat=mat(0x53615d), dark=mat(0x202a2b), yellow=mat(0xd4ad54), red=mat(0x9c332b), monkMat=mat(0x9bb7aa), white=mat(0xe4e0cb);
function box(x,y,z,sx,sy,sz,m){let o=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);return o}
function cylinder(x,y,z,r,h,m){let o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,10),m);o.position.set(x,y,z);o.castShadow=true;scene.add(o);return o}
box(0,-.55,0,150,1,150,grass);
// Enclosed compound perimeter and themed zones
for(let i=-70;i<=70;i+=10){box(i,3,-70,9,6,1,wallmat);box(i,3,70,9,6,1,wallmat);box(-70,3,i,1,6,9,wallmat);box(70,3,i,1,6,9,wallmat)}
// Central courtyard paths
box(0,-.02,0,12,.08,112,concrete);box(0,-.01,0,112,.08,12,concrete);
for(let x of [-34,34])for(let z of [-34,34]){
  box(x,.1,z,19,.2,19,concrete);
  box(x,2,z-9,19,4,.8,wallmat);box(x,2,z+9,19,4,.8,wallmat);
  box(x-9,2,z,.8,4,18,wallmat);box(x+9,2,z,.8,4,18,wallmat);
  // openings
  box(x,4.5,z,4,.5,2,dark);
}
// Buildings, towers, tunnels, ramps and cover
for(let [x,z] of [[-48,-42],[48,-42],[-48,42],[48,42]]){
  box(x,4,z,12,8,12,wallmat);box(x,8.2,z,14,.5,14,dark);
  box(x,1.3,z,5,2.6,5,dark);
  cylinder(x,10,z,2,4,yellow);
}
for(let i=0;i<8;i++){let a=i*Math.PI/4;let x=Math.cos(a)*24,z=Math.sin(a)*24;box(x,1.2,z,5,2.4,5,i%2?yellow:wallmat)}
// Maze block
for(let i=0;i<6;i++){box(-25+i*8,1.5,-48,1,3,13,wallmat);box(-25+i*8,1.5,-35,8,3,1,wallmat)}
// Elevated bridges and platforms
box(0,5,-25,30,.7,4,wallmat);box(0,5,25,30,.7,4,wallmat);
for(let x of [-13,13]){box(x,2,0,3,4,3,dark);box(x,4,0,5,.5,5,yellow)}
// Trees
for(let i=0;i<42;i++){let x=(Math.sin(i*91.7)*57),z=(Math.cos(i*43.1)*57);if(Math.abs(x)<12||Math.abs(z)<12)continue;cylinder(x,1.5,z,.55,3,mat(0x594b35));let crown=new THREE.Mesh(new THREE.IcosahedronGeometry(2.2,1),mat(0x294c37));crown.position.set(x,4,z);scene.add(crown)}
// crates, barrels, lamps
for(let i=0;i<26;i++){let x=Math.sin(i*13.2)*53,z=Math.cos(i*7.8)*53;box(x,.8,z,2,1.6,2,i%2?yellow:dark)}
for(let x of [-55,-35,-15,15,35,55])for(let z of [-55,55]){cylinder(x,2,z,.18,4,yellow);let l=new THREE.PointLight(0xffcf87,1.2,13);l.position.set(x,4,z);scene.add(l)}
// Spawn zone
box(0,.1,58,22,.2,14,concrete);box(-11,2,58,.5,4,14,yellow);box(11,2,58,.5,4,14,yellow);box(0,4,51,22,.5,.5,yellow);
const player={pos:new THREE.Vector3(0,1.7,58),vel:new THREE.Vector3(),speed:1,monster:false};let speedCheat=false,roundOver=false;
const playerRig=new THREE.Group();scene.add(playerRig);playerRig.position.set(0,0,58);playerRig.add(camera);camera.position.set(0,1.65,0);
function makeMonke(color,scale=1){
 const g=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.65,4,8),mat(color));body.position.y=.95;body.castShadow=true;g.add(body);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.38,12,10),mat(color));head.position.y=1.72;head.castShadow=true;g.add(head);
 const face=new THREE.Mesh(new THREE.SphereGeometry(.22,12,8),mat(0x292322));face.position.set(0,1.7,.31);g.add(face);
 for(let s of [-1,1]){let arm=new THREE.Mesh(new THREE.CapsuleGeometry(.14,.65,3,7),mat(color));arm.position.set(s*.52,1.05,0);arm.rotation.z=s*.55;g.add(arm)}
 g.scale.setScalar(scale);return g;
}
const bots=[];const spawnPoints=[];for(let i=0;i<19;i++){let a=i*2.399,r=23+(i%4)*7;spawnPoints.push(new THREE.Vector3(Math.cos(a)*r,0,Math.sin(a)*r))}
let monster=makeMonke(0x8e2524,1.25);monster.position.set(0,0,-4);scene.add(monster);
for(let i=0;i<19;i++){let b=makeMonke([0x8bb8a0,0xb5a66e,0x819cb9,0xb8b8a7][i%4]);b.position.copy(spawnPoints[i]);scene.add(b);bots.push({mesh:b,alive:true,dir:new THREE.Vector3(Math.random()-.5,0,Math.random()-.5).normalize(),panic:0})}
function updateCount(){document.getElementById('left').textContent=bots.filter(b=>b.alive).length}
updateCount();
const keys={};addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Escape')document.exitPointerLock?.()});addEventListener('keyup',e=>keys[e.code]=false);
let yaw=0,pitch=0,locked=false;renderer.domElement.addEventListener('click',()=>{if(!renderer.xr.isPresenting)renderer.domElement.requestPointerLock()});
document.addEventListener('pointerlockchange',()=>locked=document.pointerLockElement===renderer.domElement);
document.addEventListener('mousemove',e=>{if(locked){yaw-=e.movementX*.002;pitch=Math.max(-1.2,Math.min(1.2,pitch-e.movementY*.002));camera.rotation.set(pitch,yaw,0,'YXZ')}});
const controllers=[renderer.xr.getController(0),renderer.xr.getController(1)];
const vrArms=[];
controllers.forEach((controller,i)=>{
 const arm=new THREE.Group();
 const sleeve=new THREE.Mesh(new THREE.CapsuleGeometry(.13,.58,4,8),mat(i===0?0x557b71:0x7d6750));
 sleeve.rotation.x=Math.PI/2;sleeve.position.z=-.28;arm.add(sleeve);
 const hand=new THREE.Mesh(new THREE.SphereGeometry(.17,10,8),mat(0xd5a985));
 hand.position.z=-.62;arm.add(hand);
 controller.add(arm);vrArms.push(arm);
});
controllers.forEach(c=>scene.add(c));
let handPrev=[new THREE.Vector3(),new THREE.Vector3()],handVel=[new THREE.Vector3(),new THREE.Vector3()],handInit=[false,false];
controllers.forEach((c,i)=>{c.addEventListener('selectstart',()=>{tagAction()});c.addEventListener('squeezestart',()=>{handInit[i]=false})});
function tagAction(){let p=playerRig.position;let target=null,best=3.3;for(let b of bots)if(b.alive){let d=Math.hypot(b.mesh.position.x-p.x,b.mesh.position.z-p.z);if(d<best){best=d;target=b}}if(target){target.alive=false;scene.remove(target.mesh);updateCount();}}
function tagPulse(){for(let b of bots)if(b.alive&&Math.hypot(b.mesh.position.x-playerRig.position.x,b.mesh.position.z-playerRig.position.z)<8){b.dir.copy(b.mesh.position).sub(playerRig.position).normalize();b.panic=4}}
function setMonster(){player.monster=!player.monster;playerRig.userData.monster=player.monster;document.getElementById('status').textContent=player.monster?'YOU ARE THE MONSTER — HUNT THE MONKES':'SURVIVE THE MONSTER';}
document.getElementById('cheatToggle').onclick=()=>document.getElementById('cheatPanel').classList.toggle('hidden');
document.getElementById('closeCheats').onclick=()=>document.getElementById('cheatPanel').classList.add('hidden');
document.querySelectorAll('[data-cheat]').forEach(btn=>btn.onclick=()=>{
 let c=btn.dataset.cheat;
 if(c==='speed'){speedCheat=!speedCheat;btn.textContent='SUPER SPEED: '+(speedCheat?'ON':'OFF')}
 if(c==='monster')setMonster();
 if(c==='tag')tagPulse();
 if(c==='reset')location.reload();
});
document.getElementById('play').onclick=()=>{document.getElementById('start').classList.add('hidden');document.getElementById('status').textContent='THE MONSTER IS LOOSE';};
function clampArena(v){v.x=Math.max(-66,Math.min(66,v.x));v.z=Math.max(-66,Math.min(66,v.z))}
function moveDesktop(dt){camera.position.y=1.65;let f=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),r=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw)),d=new THREE.Vector3();if(keys.KeyW)d.add(f);if(keys.KeyS)d.sub(f);if(keys.KeyD)d.add(r);if(keys.KeyA)d.sub(r);if(d.lengthSq())d.normalize();let sp=(speedCheat?17:7)*player.speed;playerRig.position.addScaledVector(d,sp*dt);if(keys.Space)playerRig.position.y=Math.min(4,playerRig.position.y+dt*5);else playerRig.position.y+=(1.7-playerRig.position.y)*Math.min(1,dt*4)}
function moveVR(dt){playerRig.position.y=0;let impulse=new THREE.Vector3();controllers.forEach((c,i)=>{if(!renderer.xr.isPresenting)return;let p=new THREE.Vector3();c.getWorldPosition(p);if(handInit[i]){let delta=p.clone().sub(handPrev[i]);let down=Math.max(0,-delta.y);if(down>.004)impulse.addScaledVector(delta,-Math.min(down*11,.23))}handPrev[i].copy(p);handInit[i]=true});let boost=speedCheat?2.8:1;playerRig.position.addScaledVector(impulse,boost*5);playerRig.position.y+=(1.7-playerRig.position.y)*Math.min(1,dt*4)}
let last=performance.now();
function tick(now){let dt=Math.min((now-last)/1000,.04);last=now;
 if(renderer.xr.isPresenting)moveVR(dt);else moveDesktop(dt);
 let p=playerRig.position;clampArena(p);
 const hunter=player.monster?playerRig.position:monster.position;
 if(player.monster){monster.position.copy(p);monster.visible=false}else monster.visible=true;
 for(let b of bots){if(!b.alive)continue;let m=b.mesh;let threat=player.monster?p:monster.position;m.position.y=0;let dist=Math.hypot(m.position.x-threat.x,m.position.z-threat.z);
  if(b.panic>0){b.panic-=dt}else if(dist<24){b.dir.copy(m.position).sub(threat).normalize()}else if(Math.random()<.012){b.dir.set(Math.random()-.5,0,Math.random()-.5).normalize()}
  let pace=b.panic>0?8:dist<24?5.4:1.7;m.position.addScaledVector(b.dir,pace*dt);m.position.y=0;if(Math.abs(m.position.x)>64||Math.abs(m.position.z)>64)b.dir.multiplyScalar(-1);m.position.x=Math.max(-65,Math.min(65,m.position.x));m.position.z=Math.max(-65,Math.min(65,m.position.z));m.rotation.y=Math.atan2(b.dir.x,b.dir.z);
  if(!player.monster&&dist<1.5){b.alive=false;scene.remove(m);updateCount()}
  if(player.monster&&dist<2.3){b.alive=false;scene.remove(m);updateCount()}
 }
 if(!player.monster){
  let d=new THREE.Vector3(p.x-monster.position.x,0,p.z-monster.position.z);
  let md=d.length();
  if(md>.001){d.normalize();monster.position.addScaledVector(d,4.8*dt);monster.position.y=0;monster.rotation.y=Math.atan2(d.x,d.z)}
  if(Math.hypot(monster.position.x-p.x,monster.position.z-p.z)<1.55){
   document.getElementById('status').textContent='CAUGHT! — HIT RESET TO PLAY AGAIN';roundOver=true;
  }
 }
 if(bots.every(b=>!b.alive)&&!roundOver){document.getElementById('status').textContent='ALL MONKES FOUND! YOU WIN';roundOver=true}
 renderer.render(scene,camera)}
renderer.setAnimationLoop(tick);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
