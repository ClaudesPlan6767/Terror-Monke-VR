import * as THREE from 'three';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x91b6c8);
scene.fog = new THREE.Fog(0x91b6c8, 55, 180);
const camera = new THREE.PerspectiveCamera(75, innerWidth/innerHeight, .05, 260);
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(innerWidth,innerHeight);
renderer.xr.enabled = true;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xd9efff,0x52613c,2.0));
const sun = new THREE.DirectionalLight(0xfff0d2,2.2);
sun.position.set(25,45,20); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); scene.add(sun);

const mat=(color,roughness=.9)=>new THREE.MeshStandardMaterial({color,roughness});
const grass=mat(0x536f43), concrete=mat(0x777f7d), wallmat=mat(0x59645c), dark=mat(0x222a29), wood=mat(0x76513a), yellow=mat(0xd9d34b), red=mat(0x9e3932), blue=mat(0x387aa0);
const floor=new THREE.Mesh(new THREE.BoxGeometry(150,.5,150),grass); floor.position.y=-.25; floor.receiveShadow=true; scene.add(floor);
const solids=[];
function box(w,h,d,x,y,z,m=concrete,collide=true){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);if(collide)solids.push({min:new THREE.Vector3(x-w/2,y-h/2,z-d/2),max:new THREE.Vector3(x+w/2,y+h/2,z+d/2)});return o}
function cylinder(r1,r2,h,x,y,z,m){const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,12),m);o.position.set(x,y,z);o.castShadow=true;scene.add(o);return o}

// Compound perimeter, buildings, towers, obstacles and paths.
box(150,5,2,0,2.5,-74,wallmat); box(150,5,2,0,2.5,74,wallmat);
box(2,5,150,-74,2.5,0,wallmat); box(2,5,150,74,2.5,0,wallmat);
for(let i=-3;i<=3;i++){box(13,5,12,i*19,2.5,-25,concrete);box(12,4,13,i*19,2,-48,wood);box(10,3,10,i*19,1.5,23,wallmat)}
// central courtyard structures
box(22,1,22,0,.5,0,concrete); box(18,1,18,0,1.5,0,wood);
for(let i=0;i<8;i++){let a=i*Math.PI/4;box(2,5,2,Math.cos(a)*27,2.5,Math.sin(a)*27,wallmat)}
// ramps / platforms
for(let i=0;i<5;i++){const b=box(8,.8,5,-38+i*18,2+i*.65,42,wood);b.rotation.z=-.12}
for(let i=0;i<6;i++)box(5,1,5,-48+i*18,1.3,-5,concrete);
for(let i=0;i<10;i++){cylinder(1.1,1.4,7,Math.sin(i*2.4)*58,3,Math.cos(i*2.4)*58,wood)}
// Spawn hut
box(12,5,1,0,2.5,62,wood);box(1,5,12,-6,2.5,56,wood);box(1,5,12,6,2.5,56,wood);box(12,1,12,0,5,56,red);
const spawnMark=new THREE.Mesh(new THREE.CylinderGeometry(3,3,.12,32),yellow);spawnMark.position.set(0,.07,50);scene.add(spawnMark);

const rig=new THREE.Group();scene.add(rig);rig.position.set(0,0,48);rig.add(camera);camera.position.set(0,1.62,0);
const player={vel:new THREE.Vector3(),speed:1,monster:false};
let inVR=false, desktopStarted=false, yaw=0, pitch=0, lastTime=performance.now();
const clock=new THREE.Clock();
const controllers=[renderer.xr.getController(0),renderer.xr.getController(1)];
const grips=[renderer.xr.getControllerGrip(0),renderer.xr.getControllerGrip(1)];
controllers.forEach((c,i)=>{rig.add(c);c.userData.handIndex=i;c.addEventListener('squeezestart',()=>grabStart(i));c.addEventListener('squeezeend',()=>grabEnd(i));c.addEventListener('selectstart',()=>{});});
grips.forEach(g=>rig.add(g));

function sphere(radius,color){const o=new THREE.Mesh(new THREE.SphereGeometry(radius,16,12),mat(color));o.castShadow=true;return o}
const hands=[sphere(.16,0xe5b98b),sphere(.16,0xe5b98b)];
const arms=[];
for(let i=0;i<2;i++){const arm=new THREE.Mesh(new THREE.CylinderGeometry(.105,.14,1,12),mat(0x9c7958));arm.castShadow=true;scene.add(arm);scene.add(hands[i]);arms.push(arm)}
function controllerWorld(i){const c=controllers[i];const p=new THREE.Vector3();c.getWorldPosition(p);return p}
function setSegment(mesh,a,b){const d=new THREE.Vector3().subVectors(b,a);mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.scale.set(1,d.length(),1);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize())}

// Monkes
const monkes=[];
function makeMonke(x,z,index){
 const g=new THREE.Group();const body=sphere(.48,index%3===0?0x8c603e:index%3===1?0x6b4937:0x9a754c);body.scale.set(.78,1.05,.65);body.position.y=.9;g.add(body);
 const head=sphere(.39,0x8c603e);head.position.set(0,1.72,0);g.add(head);
 const face=sphere(.24,0xe4c49a);face.scale.set(1,.7,.35);face.position.set(0,1.68,.31);g.add(face);
 for(let s of [-1,1]){let eye=sphere(.055,0x101010);eye.position.set(s*.13,1.8,.52);g.add(eye)}
 for(let s of [-1,1]){let arm=new THREE.Mesh(new THREE.CylinderGeometry(.11,.13,.8,10),mat(0x8c603e));arm.position.set(s*.53,1.05,0);arm.rotation.z=s*.45;g.add(arm)}
 g.position.set(x,0,z);scene.add(g);
 const m={group:g,home:new THREE.Vector3(x,0,z),phase:Math.random()*6.28,held:[false,false],parts:[],alive:true,index};
 monkes.push(m);return m;
}
for(let i=0;i<19;i++){let a=i*2.399;let r=13+(i%4)*5;makeMonke(Math.cos(a)*r,Math.sin(a)*r-7,i)}
const monster=makeMonke(0,-37,99);monster.group.scale.setScalar(1.65);monster.group.traverse(o=>{if(o.material)o.material=mat(0x26323a)});

const grabbed=[null,null], grabOffsets=[new THREE.Vector3(),new THREE.Vector3()];
function handNearMonke(i){const p=controllerWorld(i);let best=null,dist=1.35;for(const m of monkes){if(!m.alive||m===monster)continue;const q=m.group.position.clone().add(new THREE.Vector3(0,1.1,0));const d=p.distanceTo(q);if(d<dist){dist=d;best=m}}return best}
function grabStart(i){if(!inVR)return;const m=handNearMonke(i);if(m&&!grabbed[i]){grabbed[i]=m;m.held[i]=true;grabOffsets[i].copy(m.group.position).sub(controllerWorld(i))}}
function grabEnd(i){if(grabbed[i]){grabbed[i].held[i]=false;grabbed[i]=null}}
function popMonke(m){if(!m.alive)return;m.alive=false;const p=m.group.position.clone();scene.remove(m.group);for(let i=0;i<7;i++){const bit=sphere(.13,[0xb68b5b,0x8d6546,0xe4c49a][i%3]);bit.position.copy(p).add(new THREE.Vector3((Math.random()-.5)*.8,.7+Math.random(),(Math.random()-.5)*.8));scene.add(bit);m.parts.push({mesh:bit,vel:new THREE.Vector3((Math.random()-.5)*3,2+Math.random()*2,(Math.random()-.5)*3),life:1.3})}setTimeout(()=>{m.group.position.copy(m.home);scene.add(m.group);m.alive=true},3500)}
function updateGrabbed(){for(let i=0;i<2;i++){const m=grabbed[i];if(m&&m.alive){const p=controllerWorld(i);m.group.position.copy(p).add(grabOffsets[i]);m.group.position.y=Math.max(0,m.group.position.y);}}
 const a=grabbed[0],b=grabbed[1];if(a&&a===b){const p0=controllerWorld(0),p1=controllerWorld(1);if(p0.distanceTo(p1)>1.05)popMonke(a)}
}

// Physical arm swing: hand contact is buttonless; hand displacement against nearby surfaces moves the rig oppositely.
const prevHands=[new THREE.Vector3(),new THREE.Vector3()], havePrev=[false,false];
const handFloorOffset=[0,0];
function calibratedHandWorld(i){const p=controllerWorld(i);p.y+=handFloorOffset[i];return p;}
function calibrateArms(){\n for(let i=0;i<2;i++){const raw=controllerWorld(i);handFloorOffset[i]=.12-raw.y;prevHands[i].copy(calibratedHandWorld(i));havePrev[i]=true;}\n document.getElementById('status').textContent='ARMS CALIBRATED';setTimeout(()=>{if(document.getElementById('status').textContent==='ARMS CALIBRATED')document.getElementById('status').textContent='MONKE COMPOUND'},1800);\n}\nfunction handContact(p){if(p.y<.34)return true;for(const s of solids){if(p.x>s.min.x-.28&&p.x<s.max.x+.28&&p.y>s.min.y-.25&&p.y<s.max.y+.25&&p.z>s.min.z-.28&&p.z<s.max.z+.28)return true}return false}
function moveVR(dt){
 const worldHands=[calibratedHandWorld(0),calibratedHandWorld(1)];
 for(let i=0;i<2;i++){
  const p=worldHands[i];if(havePrev[i]&&handContact(p)){const delta=p.clone().sub(prevHands[i]);const push=new THREE.Vector3(-delta.x,-delta.y,-delta.z);push.y*=1.0;player.vel.addScaledVector(push,Math.min(1.0,dt*18)*player.speed)}
  prevHands[i].copy(p);havePrev[i]=true;
 }
 player.vel.y-=9.8*dt;
 player.vel.multiplyScalar(Math.pow(.985,dt*60));
 rig.position.addScaledVector(player.vel,dt);
 if(rig.position.y<0){rig.position.y=0;if(player.vel.y<0)player.vel.y=0}
 // Keep the player out of the compound's perimeter walls.
 rig.position.x=THREE.MathUtils.clamp(rig.position.x,-70,70);rig.position.z=THREE.MathUtils.clamp(rig.position.z,-70,70);
}
function updateArms(){
 for(let i=0;i<2;i++){let hand=inVR?calibratedHandWorld(i):new THREE.Vector3((i?1:-1)*.42,1.25,-.55).applyMatrix4(camera.matrixWorld);hands[i].position.copy(hand);const shoulder=camera.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(i? .22:-.22,-.28,0).applyQuaternion(camera.getWorldQuaternion(new THREE.Quaternion())));setSegment(arms[i],shoulder,hand)}
}
function moveDesktop(dt){
 const dir=new THREE.Vector3();if(keys.KeyW)dir.z-=1;if(keys.KeyS)dir.z+=1;if(keys.KeyA)dir.x-=1;if(keys.KeyD)dir.x+=1;dir.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),yaw);
 rig.position.addScaledVector(dir,dt*8*player.speed);rig.position.x=THREE.MathUtils.clamp(rig.position.x,-70,70);rig.position.z=THREE.MathUtils.clamp(rig.position.z,-70,70);
}
const keys={};
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyQ')toggleCheats();if(e.code==='KeyE')desktopGrab()});
addEventListener('keyup',e=>keys[e.code]=false);
renderer.domElement.addEventListener('click',()=>{if(!inVR&&desktopStarted)renderer.domElement.requestPointerLock()});
addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement){yaw-=e.movementX*.002;pitch=THREE.MathUtils.clamp(pitch-e.movementY*.002,-1.35,1.35);camera.rotation.set(pitch,yaw,0,'YXZ')}});
let desktopHeld=null;
function desktopGrab(){if(desktopHeld){desktopHeld=null;return}let best=null,d=2.5;for(const m of monkes){if(!m.alive||m===monster)continue;let q=m.group.position.clone().add(new THREE.Vector3(0,1,0));let n=q.distanceTo(camera.getWorldPosition(new THREE.Vector3()));if(n<d){d=n;best=m}}desktopHeld=best}
function toggleCheats(){document.getElementById('cheats').classList.toggle('hidden')}
document.getElementById('menuBtn').onclick=toggleCheats;document.getElementById('closeCheats').onclick=toggleCheats;\ndocument.getElementById('calibrateArms').onclick=calibrateArms;
document.querySelectorAll('[data-cheat]').forEach(b=>b.onclick=()=>{const c=b.dataset.cheat;if(c==='speed'){player.speed=player.speed===1?2.7:1;b.textContent='SUPER SPEED: '+(player.speed>1?'ON':'OFF')}if(c==='monster'){player.monster=!player.monster;b.textContent='BECOME MONSTER: '+(player.monster?'ON':'OFF')}if(c==='tag'){for(const m of monkes){if(m!==monster&&m.alive&&m.group.position.distanceTo(rig.position)<12)popMonke(m)}}if(c==='reset'){rig.position.set(0,0,48);player.vel.set(0,0,0)}});

function updateMonster(dt){
 if(player.monster){monster.group.position.copy(rig.position).add(new THREE.Vector3(0,0,-2));return}
 const target=rig.position.clone();target.y=0;const p=monster.group.position;const d=p.distanceTo(target);
 if(d>1.6){const v=target.sub(p).normalize();p.addScaledVector(v,dt*2.7);monster.group.rotation.y=Math.atan2(v.x,v.z)}
 if(d<1.5){document.getElementById('status').textContent='THE HUNTER GOT YOU!';rig.position.set(0,0,48);player.vel.set(0,0,0);monster.group.position.set(0,0,-37);setTimeout(()=>document.getElementById('status').textContent='MONKE COMPOUND',1500)}
}
function updateMonkes(dt,t){for(const m of monkes){if(m===monster||!m.alive||grabbed.includes(m))continue;m.phase+=dt;const dx=Math.sin(m.phase*.7+m.index)*.22,dz=Math.cos(m.phase*.6+m.index)*.22;m.group.position.x=THREE.MathUtils.clamp(m.group.position.x+dx*dt,-68,68);m.group.position.z=THREE.MathUtils.clamp(m.group.position.z+dz*dt,-68,68);m.group.position.y=Math.abs(Math.sin(m.phase*2))*.04}}
function updateBits(dt){for(const m of monkes){m.parts=m.parts.filter(o=>{o.life-=dt;o.vel.y-=9*dt;o.mesh.position.addScaledVector(o.vel,dt);if(o.life<=0){scene.remove(o.mesh);return false}return true})}}
function animate(){
 const dt=Math.min(clock.getDelta(),.04),t=clock.elapsedTime;
 inVR=renderer.xr.isPresenting;
 if(inVR)moveVR(dt);else if(desktopStarted)moveDesktop(dt);
 camera.updateMatrixWorld();updateGrabbed();updateArms();updateMonster(dt);updateMonkes(dt,t);updateBits(dt);
 renderer.render(scene,camera);
}
renderer.setAnimationLoop(animate);
document.getElementById('play').onclick=()=>{desktopStarted=true;document.getElementById('splash').classList.add('hidden');camera.position.set(0,1.62,0);};
const vrButton=document.getElementById('vr');
if(navigator.xr){navigator.xr.isSessionSupported('immersive-vr').then(ok=>{vrButton.disabled=!ok});}
vrButton.onclick=async()=>{try{const session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor','bounded-floor','hand-tracking']});await renderer.xr.setSession(session);desktopStarted=true;document.getElementById('splash').classList.add('hidden')}catch(e){alert('Could not start VR: '+e.message)}};
renderer.xr.addEventListener('sessionstart',()=>{inVR=true;havePrev.fill(false);setTimeout(()=>{if(renderer.xr.isPresenting)calibrateArms()},900)});
renderer.xr.addEventListener('sessionend',()=>{inVR=false;havePrev.fill(false)});
function checkVRButtons(){if(!renderer.xr.isPresenting)return;for(let i=0;i<2;i++){const gp=controllers[i].userData.gamepad;if(!gp)continue;const xButton=gp.buttons[4];if(i===0&&xButton&&xButton.pressed&&!checkVRButtons.down){toggleCheats();checkVRButtons.down=true}if(i===0&&xButton&&!xButton.pressed)checkVRButtons.down=false}}
const oldAnimate=animate;
renderer.setAnimationLoop(()=>{checkVRButtons();oldAnimate()});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
