import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import './world.css'

export default function World3D() {
  const mount = useRef<HTMLDivElement>(null)
  const [started,setStarted] = useState(false)
  const [hint,setHint] = useState('WASD to move · Drag to look · Shift to sprint')
  useEffect(()=>{
    const host=mount.current
    if(!host) return
    const scene=new THREE.Scene()
    scene.background=new THREE.Color('#101a20')
    scene.fog=new THREE.Fog('#101a20',34,105)
    const camera=new THREE.PerspectiveCamera(68,1,.1,180)
    const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.8))
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=THREE.PCFSoftShadowMap
    renderer.outputColorSpace=THREE.SRGBColorSpace
    host.appendChild(renderer.domElement)
    scene.add(new THREE.HemisphereLight('#b9d6e8','#182019',2))
    const moon=new THREE.DirectionalLight('#d8e7ff',2.2); moon.position.set(-18,28,10); moon.castShadow=true; moon.shadow.mapSize.set(2048,2048); scene.add(moon)
    const ground=new THREE.Mesh(new THREE.PlaneGeometry(180,180),new THREE.MeshStandardMaterial({color:'#26352d',roughness:1})); ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground)
    const mat=(color:string,roughness=.72,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
    const lime=mat('#c9f36b',.3), dark=mat('#101619'), steel=mat('#27343a',.45,.5), warm=mat('#ff8659',.35), skin=mat('#bd8767'), shirt=mat('#e8eee3')
    const box=(w:number,h:number,d:number,m:THREE.Material,x:number,y:number,z:number)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);return o}
    // Main stage, truss, screens and animated light beams
    box(22,1.1,8,dark,0,1,-29); box(24,.45,1,lime,0,4.2,-32)
    box(18,7,.8,steel,0,4.2,-33); box(12,4,.35,mat('#203d37',.25),0,4.4,-32.45)
    const sign=box(7,.9,.18,lime,0,6.6,-32.1)
    const letters=new THREE.Mesh(new THREE.BoxGeometry(4,.24,.08),dark); letters.position.set(0,6.6,-31.98);scene.add(letters)
    for(let x=-11;x<=11;x+=22){box(.5,9,.5,steel,x,4.5,-32);box(1,.3,1,lime,x,9,-32)}
    const beams:THREE.Mesh[]=[]
    for(let i=0;i<8;i++){const b=new THREE.Mesh(new THREE.CylinderGeometry(.08,1.8,19,12,1,true),new THREE.MeshBasicMaterial({color:i%2?'#ff8659':'#c9f36b',transparent:true,opacity:.12,side:THREE.DoubleSide,depthWrite:false}));b.position.set((i-3.5)*2.5,9,-28);b.rotation.z=(i-3.5)*.075;scene.add(b);beams.push(b)}
    // Festival paths, food stalls, rides and perimeter lights
    const path=box(8,.08,65,mat('#59604a'),0,.04,4); path.receiveShadow=true
    for(let i=0;i<6;i++){const x=-25+i*10;box(5,3,4,mat(i%2?'#a54f38':'#3b6b59'),x,1.5,7);box(5,.25,4,lime,x,3.1,7);box(2,.3,.12,dark,x,2.3,4.94)}
    const wheel=new THREE.Group(); wheel.position.set(25,9,0); scene.add(wheel)
    const ring=new THREE.Mesh(new THREE.TorusGeometry(7,.22,10,48),lime);wheel.add(ring)
    for(let i=0;i<12;i++){const a=i*Math.PI/6;const spoke=box(.13,14,.13,steel,0,0,0);spoke.position.set(Math.cos(a)*3.5,Math.sin(a)*3.5,0);spoke.rotation.z=a;wheel.add(spoke);const pod=new THREE.Mesh(new THREE.BoxGeometry(1.3,1.1,1.1),warm);pod.position.set(Math.cos(a)*7,Math.sin(a)*7,0);wheel.add(pod)}
    // Crowd with varied silhouettes and subtle dancing motion
    const crowd:THREE.Group[]=[]
    for(let i=0;i<105;i++){const g=new THREE.Group();const x=(Math.random()-.5)*38,z=-17+Math.random()*18;const shirtMat=mat(['#d3e2cb','#e78b64','#688d9b','#c9f36b','#8d7fa9'][i%5]);const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.28,.72,3,6),shirtMat);torso.position.y=.85;g.add(torso);const head=new THREE.Mesh(new THREE.SphereGeometry(.22,10,8),skin);head.position.y=1.55;g.add(head);g.position.set(x,0,z);scene.add(g);crowd.push(g)}
    // Playable avatar
    const player=new THREE.Group();player.position.set(0,0,17);scene.add(player)
    const body=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.85,5,10),shirt);body.position.y=1.15;body.castShadow=true;player.add(body)
    const head=new THREE.Mesh(new THREE.SphereGeometry(.29,18,14),skin);head.position.y=2.05;head.castShadow=true;player.add(head)
    const hair=new THREE.Mesh(new THREE.SphereGeometry(.3,14,8,0,Math.PI*2,0,Math.PI*.55),dark);hair.position.y=2.15;player.add(hair)
    for(const s of [-1,1]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.14,.62,3,7),steel);leg.position.set(s*.2,.38,0);player.add(leg)}
    const keys=new Set<string>();let yaw=0,drag=false,lastX=0,velocityY=0,onGround=true
    const down=(e:KeyboardEvent)=>{keys.add(e.key.toLowerCase());if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase()))e.preventDefault()}
    const up=(e:KeyboardEvent)=>keys.delete(e.key.toLowerCase())
    const pointer=(e:PointerEvent)=>{if(drag){yaw-=(e.clientX-lastX)*.006;lastX=e.clientX}}
    const start=(e:PointerEvent)=>{drag=true;lastX=e.clientX;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)}
    const end=()=>drag=false
    renderer.domElement.addEventListener('pointerdown',start);renderer.domElement.addEventListener('pointermove',pointer);renderer.domElement.addEventListener('pointerup',end);renderer.domElement.addEventListener('pointercancel',end)
    window.addEventListener('keydown',down);window.addEventListener('keyup',up)
    const resize=()=>{const w=host.clientWidth,h=host.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h)}
    const ro=new ResizeObserver(resize);ro.observe(host);resize()
    const clock=new THREE.Clock();let frame=0
    const animate=()=>{frame=requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04)
      const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));const move=new THREE.Vector3()
      if(keys.has('w'))move.add(forward);if(keys.has('s'))move.sub(forward);if(keys.has('d'))move.add(right);if(keys.has('a'))move.sub(right)
      if(move.lengthSq()){move.normalize().multiplyScalar((keys.has('shift')?13:7)*dt);player.position.add(move);player.rotation.y=Math.atan2(move.x,move.z)}
      player.position.x=THREE.MathUtils.clamp(player.position.x,-42,42);player.position.z=THREE.MathUtils.clamp(player.position.z,-42,35)
      if(keys.has(' ')&&onGround){velocityY=8;onGround=false}velocityY-=22*dt;player.position.y+=velocityY*dt;if(player.position.y<=0){player.position.y=0;velocityY=0;onGround=true}
      const target=new THREE.Vector3(player.position.x,player.position.y+2.1,player.position.z);const offset=new THREE.Vector3(Math.sin(yaw)*10,6,Math.cos(yaw)*10);camera.position.lerp(target.clone().add(offset),1-Math.pow(.001,dt));camera.lookAt(target)
      crowd.forEach((g,i)=>{g.rotation.z=Math.sin(clock.elapsedTime*2+i)*.08;g.position.y=Math.abs(Math.sin(clock.elapsedTime*2.4+i))*0.12})
      wheel.rotation.z=clock.elapsedTime*.16;beams.forEach((b,i)=>{b.rotation.y=Math.sin(clock.elapsedTime*.7+i)*.45;b.material.opacity=.07+Math.abs(Math.sin(clock.elapsedTime*2+i))*.1})
      renderer.render(scene,camera)
    };animate()
    return()=>{cancelAnimationFrame(frame);ro.disconnect();window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);renderer.domElement.removeEventListener('pointerdown',start);renderer.domElement.removeEventListener('pointermove',pointer);renderer.domElement.removeEventListener('pointerup',end);renderer.dispose();host.removeChild(renderer.domElement);scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const m=o.material;if(Array.isArray(m))m.forEach(x=>x.dispose());else m.dispose()}})}
  },[])
  return <div className="festos-world">
    <div className="world-canvas" ref={mount}/>
    <div className="world-hud"><div className="world-brand"><b>FESTOS</b><span>FESTIVAL GROUNDS · LIVE</span></div><div className="world-objective"><small>YOUR OBJECTIVE</small><strong>Explore the grounds</strong><span>Find the stage. Feel the crowd.</span></div><div className="world-controls"><kbd>W A S D</kbd> MOVE <kbd>SHIFT</kbd> SPRINT <kbd>SPACE</kbd> JUMP <kbd>DRAG</kbd> LOOK</div></div>
    {!started&&<div className="world-start"><span>SEASON 01 · AHMEDABAD</span><h1>THE NIGHT<br/><em>IS YOURS.</em></h1><p>Step into your festival. The crowd is waiting.</p><button onClick={()=>setStarted(true)}>ENTER FESTIVAL <b>→</b></button></div>}
    <div className="world-bottom"><span><i/> LIVE WORLD</span><span>WHEEL · FOOD COURT · MAIN STAGE</span><button onClick={()=>setHint('Explore the venue and come back to manage your next show.')}>MISSION LOG</button></div>
  </div>
}