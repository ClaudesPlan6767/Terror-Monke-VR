import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $=id=>document.getElementById(id);
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x91b8c8);
scene.fog=new THREE.Fog(0x91b8c8,40,125);
const camera=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.05,180);
camera.position.set(0,1.62,0);
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);
renderer.xr.enabled=true;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xd9efff,0x55533c,2));
const sun=new THREE.DirectionalLight(0xffffff,2.1);sun.position.set(-15,24,12);sun.castShadow=true;scene.add(sun);
const mat=(c,r=.85)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(160,160),mat(0x777b43));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const wall=mat(0x777d78),dark=mat(0x343b3d),yellow=mat(0xe0c52f);
function box(x,y,z,w,h,d,m=wall){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);return o;}
function building(x,z,w,d,h=5){box(x,h/2,z,w,h,d);box(x,h+.12,z,w+.25,.25,d+.25,dark);}
building(0,-20,34,1);building(-17,-5,1,30);building(17,-5,1,30);building(0,10,34,1);
building(-9,-10,9,8,4);building(9,-10,9,8,4);building(-8,3,7,7,3.6);building(9,3,8,7,3.6);
box(0,1.1,18,36,2.2,.35,dark);box(-9,1.1,18,18,2.2,.35,dark);box(9,1.1,18,18,2.2,.35,dark);
box(0,.06,5,5,.12,5,yellow);
for(const [x,z,w,d,h] of [[-12,-3,3,3,1.2],[12,-3,3,3,1.2],[-4,-15,4,2,1.6],[5,-15,3,3,1.3],[-12,8,3,3,1.4],[13,8,3,3,1.4],[0,22,5,2,1.5]])box(x,h/2,z,w,h,d,dark);

const rig=new THREE.Group();scene.add(rig);rig.position.set(0,0,5);rig.add(camera);
const controllers=[renderer.xr.getController(0),renderer.xr.getController(1)];
const grips=[renderer.xr.getControllerGrip(0),renderer.xr.getControllerGrip(1)];
controllers.forEach((c,i)=>{rig.add(c);rig.add(grips[i]);});

// One tracked three-finger monkey hand per controller. No tube arms or duplicate markers.
const handGroups=[];
const furHand=mat(0x8b5738);
function addFinger(group,a,b,r=.043){
 const d=b.clone().sub(a);
 const mesh=new THREE.Mesh(new THREE.CapsuleGeometry(r,Math.max(.025,d.length()-2*r),4,8),furHand);
 mesh.position.copy(a).add(b).multiplyScalar(.5);
 mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
 mesh.castShadow=true;group.add(mesh);
 const tip=new THREE.Mesh(new THREE.SphereGeometry(r,10,8),furHand);tip.position.copy(b);group.add(tip);
}
for(let i=0;i<2;i++){
 const g=new THREE.Group();
 const palm=new THREE.Mesh(new THREE.SphereGeometry(.15,16,12),furHand);
 palm.scale.set(1,.78,.52);palm.castShadow=true;g.add(palm);
 for(let f=0;f<3;f++){
  const x=(f-1)*.105;
  addFinger(g,new THREE.Vector3(x,.025,-.015),new THREE.Vector3(x+(f-1)*.02,.22+(f===1?.035:0),-.04));
 }
 addFinger(g,new THREE.Vector3(i===0?-.105:.105,-.02,0),new THREE.Vector3(i===0?-.22:.22,.075,-.055),.048);
 scene.add(g);handGroups.push(g);
}
const v3=()=>new THREE.Vector3();

// Important: locomotion deltas are measured in RIG-LOCAL space. This prevents
// moving the rig from cancelling or corrupting the controller's own movement.
let floorOffset=[0,0],previous=[v3(),v3()],prevReady=[false,false];
const player={velocity:v3(),speed:1,monster:false};
function localHand(i){const p=controllers[i].position.clone();p.y+=floorOffset[i];return p;}
function worldHand(i){return rig.localToWorld(localHand(i).clone());}
function calibrate(){
 for(let i=0;i<2;i++){floorOffset[i]=.10-controllers[i].position.y;previous[i].copy(localHand(i));prevReady[i]=true;}
 $('status').textContent='HANDS CALIBRATED — push down or backward against the virtual floor';
}
function locomotion(dt){
 for(let i=0;i<2;i++){
  const p=localHand(i);
  if(prevReady[i]){
   const delta=p.clone().sub(previous[i]);
   // Software floor-contact zone: controller models do not collide with Three.js
   // geometry automatically, so this virtual zone supplies the push-off contact.
   if(p.y<.72 || previous[i].y<.72){
    const push=delta.multiplyScalar(-1);
    player.velocity.x+=push.x*player.speed*dt*95;
    player.velocity.z+=push.z*player.speed*dt*95;
    if(push.y>0)player.velocity.y+=push.y*player.speed*dt*78;
   }
  }
  previous[i].copy(p);prevReady[i]=true;
 }
 player.velocity.y-=9.8*dt;
 player.velocity.multiplyScalar(Math.pow(.994,dt*60));
 rig.position.addScaledVector(player.velocity,dt);
 if(rig.position.y<0){rig.position.y=0;if(player.velocity.y<0)player.velocity.y=0;}
 rig.position.x=THREE.MathUtils.clamp(rig.position.x,-15.3,15.3);
 rig.position.z=THREE.MathUtils.clamp(rig.position.z,-18,25);
}
function updateArms(){
 for(let i=0;i<2;i++){
  handGroups[i].position.copy(worldHand(i));
  controllers[i].getWorldQuaternion(handGroups[i].quaternion);
 }
}
function makeMonke(x,z,color=0x8a5738){
 const root=new THREE.Group();root.position.set(x,0,z);scene.add(root);
 const fur=mat(color),face=mat(0x30231d),eye=mat(0x101010),belly=mat(0xb28a65);
 const torso=new THREE.Mesh(new THREE.SphereGeometry(.43,20,16),fur);torso.position.y=.77;torso.scale.set(.85,1.1,.7);torso.castShadow=true;root.add(torso);
 const chest=new THREE.Mesh(new THREE.SphereGeometry(.28,16,12),belly);chest.position.set(0,.75,-.25);chest.scale.set(1,.9,.3);root.add(chest);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.33,20,16),fur);head.position.set(0,1.36,-.06);head.castShadow=true;root.add(head);
 const muzzle=new THREE.Mesh(new THREE.SphereGeometry(.19,16,12),face);muzzle.position.set(0,1.27,-.34);muzzle.scale.set(1,.65,.7);root.add(muzzle);
 for(const s of [-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.045,12,10),eye);e.position.set(s*.125,1.4,-.355);root.add(e);}
 for(const s of [-1,1]){
  const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.52,5,10),fur);arm.position.set(s*.43,.83,-.02);arm.rotation.z=s*.65;arm.castShadow=true;root.add(arm);
  const hand=new THREE.Mesh(new THREE.SphereGeometry(.14,12,10),fur);hand.position.set(s*.62,.48,-.03);root.add(hand);
  const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.14,.35,4,8),fur);leg.position.set(s*.2,.25,.04);root.add(leg);
 }
 return {root,alive:true,home:new THREE.Vector3(x,0,z),grabbed:[false,false]};
}
const npcs=[];
for(let i=0;i<19;i++){const a=i*2.399,r=7+(i%4)*2.2;npcs.push(makeMonke(Math.cos(a)*r,Math.sin(a)*r-4,[0x8a5738,0x6e8050,0x9a7652,0x655c88][i%4]));}
const monster=makeMonke(0,-16,0x4a2525);monster.root.scale.setScalar(1.35);
function respawn(n){n.root.visible=true;n.root.position.copy(n.home);n.alive=true;n.grabbed=[false,false];}
function tagNearby(){for(const n of npcs){if(n.alive&&n.root.position.distanceTo(rig.position)<3.3){n.root.visible=false;n.alive=false;setTimeout(()=>respawn(n),1700);}}}
function updateNPCs(dt){
 const target=rig.position;
 for(const n of npcs){if(!n.alive)continue;const d=n.root.position.distanceTo(target);if(d<9){const dir=target.clone().sub(n.root.position);dir.y=0;if(dir.lengthSq()>.01)n.root.position.addScaledVector(dir.normalize(),dt*.65);}}
 const d=monster.root.position.distanceTo(target);
 if(!player.monster&&d>1.25){const dir=target.clone().sub(monster.root.position);dir.y=0;monster.root.position.addScaledVector(dir.normalize(),dt*1.65);}
 else if(!player.monster&&d<=1.25){$('status').textContent='The hunter caught you!';rig.position.set(0,0,5);player.velocity.set(0,0,0);}
}
function grabClosest(i){const p=worldHand(i);let best=null,bd=1.3;for(const n of npcs){if(!n.alive||n.grabbed.some(Boolean))continue;const q=n.root.position.clone().add(new THREE.Vector3(0,.95,0));const d=q.distanceTo(p);if(d<bd){best=n;bd=d;}}if(best)best.grabbed[i]=true;return best;}
let held=[null,null];
controllers.forEach((c,i)=>{c.addEventListener('squeezestart',()=>held[i]=grabClosest(i));c.addEventListener('squeezeend',()=>{const n=held[i];if(n){n.grabbed[i]=false;if(held[1-i]===n){n.root.visible=false;n.alive=false;held[1-i]=null;setTimeout(()=>respawn(n),1500);}}held[i]=null;});});

function cheats(show){$('cheatPanel').style.display=show?'block':'none';}
$('cheatToggle').onclick=()=>cheats($('cheatPanel').style.display!=='block');
$('closeCheats').onclick=()=>cheats(false);
$('speedCheat').onclick=()=>{player.speed=player.speed===1?2.2:1;$('speedCheat').textContent='SUPER SPEED: '+(player.speed>1?'ON':'OFF');};
$('monsterCheat').onclick=()=>{player.monster=!player.monster;$('monsterCheat').textContent='BECOME MONSTER: '+(player.monster?'ON':'OFF');};
$('tagCheat').onclick=tagNearby;$('calibrate').onclick=calibrate;
let xWas=false,yWas=false,stickWas=false;
function pollCheats(){
 const s=renderer.xr.getSession();if(!s)return;
 for(const src of s.inputSources){if(src.handedness!=='left'||!src.gamepad)continue;const b=src.gamepad.buttons;
  const x=!!b[4]?.pressed, y=!!b[5]?.pressed, stick=!!b[3]?.pressed;
  if((x&&!xWas)||(y&&!yWas)||(stick&&!stickWas))cheats($('cheatPanel').style.display!=='block');
  xWas=x;yWas=y;stickWas=stick;
 }
}
let keys={},desktop=false,yaw=0,pitch=0;
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==='c')cheats($('cheatPanel').style.display!=='block');if(e.key.toLowerCase()==='e')desktopGrab();});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
renderer.domElement.addEventListener('click',()=>{if(desktop)renderer.domElement.requestPointerLock();});
addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement){yaw-=e.movementX*.002;pitch=THREE.MathUtils.clamp(pitch-e.movementY*.002,-1.2,1.2);camera.rotation.set(pitch,yaw,0);}});
function desktopGrab(){let best=null,bd=2.5;for(const n of npcs){const d=n.root.position.distanceTo(rig.position);if(n.alive&&d<bd){best=n;bd=d;}}if(best){best.root.visible=false;best.alive=false;setTimeout(()=>respawn(best),1500);}}
function moveDesktop(dt){const f=new THREE.Vector3(Math.sin(yaw),0,-Math.cos(yaw)),r=new THREE.Vector3(f.z,0,-f.x);if(keys.w)rig.position.addScaledVector(f,dt*5);if(keys.s)rig.position.addScaledVector(f,-dt*5);if(keys.a)rig.position.addScaledVector(r,-dt*5);if(keys.d)rig.position.addScaledVector(r,dt*5);}
$('playDesktop').onclick=()=>{desktop=true;$('overlay').style.display='none';$('cheatToggle').style.display='inline-block';};
$('enterVR').onclick=async()=>{try{if(!navigator.xr)throw new Error('WebXR is not available in this browser');const s=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor','bounded-floor']});await renderer.xr.setSession(s);$('overlay').style.display='none';$('status').textContent='VR ready. Press X or Y on the LEFT controller for cheats.';setTimeout(()=>{if(renderer.xr.isPresenting)calibrate();},1300);}catch(e){$('status').textContent='VR start failed: '+e.message;}};
const clock=new THREE.Clock();
renderer.setAnimationLoop(()=>{const dt=Math.min(clock.getDelta(),.035);if(renderer.xr.isPresenting){locomotion(dt);pollCheats();}else if(desktop)moveDesktop(dt);updateNPCs(dt);updateArms();renderer.render(scene,camera);});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
