import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { VRButton } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/webxr/VRButton.js';

const statusEl=document.querySelector('#status');
const overlay=document.querySelector('#overlay');
const cheatsEl=document.querySelector('#cheats');
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x829a86);
scene.fog=new THREE.Fog(0x829a86,35,115);
const camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.05,180);
const rig=new THREE.Group(); scene.add(rig); rig.add(camera);
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setSize(innerWidth,innerHeight);
renderer.xr.enabled=true;
renderer.xr.setReferenceSpaceType('local-floor');
document.body.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xdff5ff,0x39412b,2.0));
const sun=new THREE.DirectionalLight(0xffffff,2.2);sun.position.set(-15,30,12);scene.add(sun);

const mat=(c,r=.8)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
const groundMat=mat(0x647b42), wallMat=mat(0x737d70), darkMat=mat(0x29352d), woodMat=mat(0x68452d);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(150,150),groundMat);floor.rotation.x=-Math.PI/2;floor.position.y=0;scene.add(floor);
function box(x,y,z,sx,sy,sz,m){const o=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),m);o.position.set(x,y,z);scene.add(o);return o;}
function tree(x,z){const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.22,.32,2.4,7),woodMat);trunk.position.set(x,1.2,z);scene.add(trunk);const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.4,1),mat(0x315d36));crown.position.set(x,3,z);scene.add(crown);}
for(let i=0;i<34;i++){let a=i/34*Math.PI*2;tree(Math.cos(a)*34,Math.sin(a)*34);}
for(let i=0;i<8;i++){let x=(i%4)*7-10,z=Math.floor(i/4)*8-8;box(x,1.7,z,6,3.4,6,wallMat);box(x,3.5,z,6.4,.25,6.4,darkMat);}
box(0,1.5,-18,24,3,1,wallMat);box(-12,1.5,-6,1,3,24,wallMat);box(12,1.5,-6,1,3,24,wallMat);box(0,1.5,6,24,3,1,wallMat);
const spawnPad=new THREE.Mesh(new THREE.CylinderGeometry(2.4,2.4,.12,32),mat(0xe4c52d));spawnPad.position.set(0,.06,0);scene.add(spawnPad);
const spawnRing=new THREE.Mesh(new THREE.TorusGeometry(2.5,.08,8,40),mat(0xfff078));spawnRing.rotation.x=Math.PI/2;spawnRing.position.y=.13;scene.add(spawnRing);

// Monkey hands: palm, three fingers, and thumb. Each model is parented to its tracked controller.
const controllers=[renderer.xr.getController(0),renderer.xr.getController(1)];
const handMats=mat(0x8a5836), nailMat=mat(0xdeb18a);
function makeHand(parent){
 const g=new THREE.Group();parent.add(g);
 const palm=new THREE.Mesh(new THREE.SphereGeometry(.105,14,10),handMats);palm.scale.set(1.05,.65,1.3);g.add(palm);
 for(let i=0;i<3;i++){const f=new THREE.Mesh(new THREE.CapsuleGeometry(.027,.105,4,8),handMats);f.position.set((i-1)*.073,-.01,-.145);f.rotation.x=-.18;g.add(f);}
 const thumb=new THREE.Mesh(new THREE.CapsuleGeometry(.03,.105,4,8),handMats);thumb.position.set(-.13,-.015,-.015);thumb.rotation.z=-.85;g.add(thumb);
 const pad=new THREE.Mesh(new THREE.SphereGeometry(.028,8,6),nailMat);pad.position.set(0,-.035,-.205);pad.scale.set(1,.35,1);g.add(pad);
 return g;
}
controllers.forEach(c=>{rig.add(c);makeHand(c);});

const npcMat=mat(0x9a704a), eyeMat=mat(0x101010);
const npcs=[];
function makeMonke(x,z){
 const g=new THREE.Group();scene.add(g);g.position.set(x,0,z);
 const body=new THREE.Mesh(new THREE.SphereGeometry(.48,12,10),npcMat);body.position.y=.75;body.scale.set(.8,1.1,.7);g.add(body);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.38,12,10),npcMat);head.position.set(0,1.55,0);g.add(head);
 for(const s of [-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.045,8,6),eyeMat);e.position.set(s*.13,1.58,-.32);g.add(e);}
 for(let i=0;i<2;i++){const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.11,.5,4,8),npcMat);arm.position.set(i?-.55:.55,.82,0);arm.rotation.z=i?-.5:.5;g.add(arm);}
 npcs.push({group:g,phase:Math.random()*6,tagged:false});
}
for(let i=0;i<19;i++){let a=i/19*Math.PI*2;makeMonke(Math.cos(a)* (8+Math.random()*9),Math.sin(a)*(8+Math.random()*9));}
const monster=new THREE.Group();scene.add(monster);monster.position.set(5,0,-12);
const monsterMat=mat(0x343b48);
const mb=new THREE.Mesh(new THREE.SphereGeometry(.75,14,12),monsterMat);mb.position.y=1;mb.scale.set(.9,1.3,.8);monster.add(mb);
const mh=new THREE.Mesh(new THREE.SphereGeometry(.55,14,12),monsterMat);mh.position.y=2.05;monster.add(mh);
for(let s of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),mat(0xff322e));eye.position.set(s*.2,2.1,-.48);monster.add(eye);}

let speedCheat=false,monsterMode=false,cheatsOpen=false;
function toggleCheats(){cheatsOpen=!cheatsOpen;cheatsEl.classList.toggle('hidden',!cheatsOpen);}
document.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='x')toggleCheats();});
document.querySelectorAll('[data-cheat]').forEach(b=>b.addEventListener('click',()=>{
 const c=b.dataset.cheat;
 if(c==='speed'){speedCheat=!speedCheat;b.textContent=`SUPER SPEED: ${speedCheat?'ON':'OFF'}`;}
 if(c==='monster'){monsterMode=!monsterMode;b.textContent=`BECOME MONSTER: ${monsterMode?'ON':'OFF'}`;}
 if(c==='tag'){for(const n of npcs){if(n.group.position.distanceTo(rig.position)<9)n.tagged=true;}}
}));

// WebXR local-floor places y=0 at the detected floor. The hand contact zone is
// deliberately virtual: tracked controllers do not physically collide with meshes.
const prev=[new THREE.Vector3(),new THREE.Vector3()], handNow=[new THREE.Vector3(),new THREE.Vector3()];
const handValid=[false,false], velocity=new THREE.Vector3();
const clock=new THREE.Clock();
let sessionStarted=false, lastCheat=[false,false];
function resetPlayer(){rig.position.set(0,0,0);velocity.set(0,0,0);handValid.fill(false);}
function pollControllers(dt){
 for(let i=0;i<2;i++){
  const c=controllers[i],gp=c.userData.gamepad;
  c.getWorldPosition(handNow[i]);
  if(!handValid[i]){prev[i].copy(handNow[i]);handValid[i]=true;}
  const p=handNow[i], nearFloor=p.y<.42;
  if(nearFloor){
   const dx=p.x-prev[i].x,dz=p.z-prev[i].z,dy=p.y-prev[i].y;
   const power=speedCheat?1.9:1.0;
   // A backward/downward hand stroke pushes the player's body the opposite way.
   velocity.x+=(-dx)*power*22;
   velocity.z+=(-dz)*power*22;
   if(dy<-.018)velocity.y+=Math.min(.8,-dy*7)*power;
  }
  prev[i].copy(p);
  if(gp&&gp.buttons){
   const pressed=!!gp.buttons[4]?.pressed;
   if(i===0&&pressed&&!lastCheat[i])toggleCheats();
   lastCheat[i]=pressed;
  }
 }
}
function keepInCompound(){
 const p=rig.position;
 p.x=THREE.MathUtils.clamp(p.x,-55,55);p.z=THREE.MathUtils.clamp(p.z,-55,55);
 if(p.y<0){p.y=0;velocity.y=Math.max(0,velocity.y);}
 if(p.y>12){p.y=12;velocity.y=0;}
}
function animate(){
 const dt=Math.min(clock.getDelta(),.035);
 if(renderer.xr.isPresenting){
  pollControllers(dt);
  const drag=Math.pow(.08,dt);
  velocity.multiplyScalar(drag);
  rig.position.addScaledVector(velocity,dt);
  velocity.y-=9.8*dt;
  keepInCompound();
  if(rig.position.y===0&&velocity.y<0)velocity.y=0;
 }else{
  // Desktop preview controls.
  const keys=window.__keys||{};
  const d=dt*(speedCheat?12:5);
  if(keys.w)rig.translateZ(-d);if(keys.s)rig.translateZ(d);if(keys.a)rig.translateX(-d);if(keys.d)rig.translateX(d);
 }
 npcs.forEach((n,i)=>{
  n.phase+=dt*.8;
  if(n.tagged){n.group.position.y=-30;return;}
  n.group.position.x+=Math.sin(n.phase)*dt*.25;
  n.group.position.z+=Math.cos(n.phase*.8)*dt*.25;
 });
 const target=monsterMode?new THREE.Vector3(rig.position.x,0,rig.position.z):npcs.reduce((best,n)=>n.group.position.distanceTo(monster.position)<best.d?{d:n.group.position.distanceTo(monster.position),p:n.group.position}:best,{d:1e9,p:rig.position}).p;
 const dir=target.clone().sub(monster.position);dir.y=0;
 if(dir.length()>.1){dir.normalize();monster.position.addScaledVector(dir,dt*(monsterMode?0:1.5));monster.rotation.y=Math.atan2(dir.x,dir.z);}
 if(monster.position.distanceTo(rig.position)<1.2&&!monsterMode){resetPlayer();}
 renderer.render(scene,camera);
}
renderer.setAnimationLoop(animate);
window.__keys={};
addEventListener('keydown',e=>window.__keys[e.key.toLowerCase()]=true);
addEventListener('keyup',e=>window.__keys[e.key.toLowerCase()]=false);
document.querySelector('#enter').addEventListener('click',async()=>{
 try{
  if(!navigator.xr){statusEl.textContent='WebXR is not available in this browser.';return;}
  const supported=await navigator.xr.isSessionSupported('immersive-vr');
  if(!supported){statusEl.textContent='Immersive VR is not supported here.';return;}
  const session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor','bounded-floor','hand-tracking']});
  await renderer.xr.setSession(session);
  overlay.style.display='none';statusEl.textContent='VR connected';
  session.addEventListener('end',()=>{overlay.style.display='flex';resetPlayer();});
  sessionStarted=true;
 }catch(err){statusEl.textContent='Could not enter VR: '+err.message;}
});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
