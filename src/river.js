import {
  Scene, OrthographicCamera, WebGLRenderer, CatmullRomCurve3, Vector2, Vector3,
  BufferGeometry, Float32BufferAttribute, Mesh, ShaderMaterial, DoubleSide, Points,
} from 'three'
import { landmarks } from './landmarks.js'

// Artwork coordinates. Each station places the centre of the current in 3D,
// then gives the cross-section vector that sets the bank angle and width.
const width = 1586, height = 992
const stations = [
  [-130,820,150, -18,120,66],
  [15,775,195, 0,91,87],
  [202,775,274, 8,69,105],
  [370,813,303, 23,61,133],
  [616,891,431, -10,85,128],
  [855,951,458, -20,91,60],
  [1090,965,398, -26,62,-60],
  [1332,932,306, 16,50,-86],
  [1505,863,253, 25,31,-89],
  [1580,801,182, 24,7,-56],
  [1514,763,145, 14,6,-32],
]
const spine = new CatmullRomCurve3(stations.map(([x,y,z])=> new Vector3(x,-y,z)))
const spans = new CatmullRomCurve3(stations.map(([,,,x,y,z])=> new Vector3(x,-y,z)),false,'catmullrom',.5)

function current(uniforms) {
  const geometry = new BufferGeometry()
  const coords=[], uvs=[], indices=[]
  const n=180, m=28
  for (let i=0;i<=n;i++) {
    const t=i/n
    const p=spine.getPoint(t), span=spans.getPoint(t)
    for(let j=0;j<=m;j++) {
      const v=2*j/m-1
      const crest=(1-v*v)*Math.sin(18*t+v*.6)
      const pt=p.clone().addScaledVector(span,v)
      coords.push(pt.x,pt.y+crest*14,pt.z+crest*36)
      uvs.push(t,v)
      const a=i*(m+1)+j, b=a+m+1
      if(i<n && j<m)indices.push(a,b,b+1,b+1,a+1,a)
    }
  }
  geometry.setAttribute('position',new Float32BufferAttribute(coords,3))
  geometry.setAttribute('uv',new Float32BufferAttribute(uvs,2))
  geometry.setIndex(indices)
  const material=new ShaderMaterial({
    uniforms, side:DoubleSide, transparent:true, forceSinglePass:true, depthWrite:false,
    vertexShader:`
      uniform float time, energy;
      uniform vec2 pointer;
      varying vec2 v;
      varying vec3 p;
      varying float lift;
      void main() {
        v=uv;
        p=position;
        float phase=uv.x*26.-time*.72;
        lift=energy*exp(-pow(length(p.xy-pointer)*.004,2.));
        float wave=sin(phase+uv.y*2.)+.5*sin(phase*1.6-uv.y*5.);
        p.y+=wave*(7.+lift*15.)+lift*26.;
        p.z+=wave*19.+lift*90.;
        p.x+=lift*(pointer.x-p.x)*.08;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 v;
      varying vec3 p;
      varying float lift;
      uniform float time;
      float thread(float x) {
        float d=abs(fract(x)-.5);
        return (1.-smoothstep(.015,.075+fwidth(x)*.42,d))*(1.-smoothstep(.36,1.1,fwidth(x)));
      }
      void main() {
        vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
        float facing=abs(dot(normal,normalize(vec3(-.25,.9,.4))));
        float phase=v.x*21.-time*.63;
        float s=v.y+.067*sin(phase+v.y*4.)+.022*cos(phase*2.-v.y*5.);
        float glint=pow(.5+.5*cos(phase*1.4+s*7.-time*.8),4.);
        float lines=thread(s*18.)+.52*thread(s*39.+.21*sin(phase));
        float pulse=pow(.5+.5*cos(v.x*25.13-time*.9+s*.8),8.);
        float sheen=.18+.46*facing+.44*glint+.27*lift;
        vec3 blue=mix(vec3(.06,.23,.88),vec3(.45,.77,1.),smoothstep(.24,.82,sheen));
        vec3 rgb=mix(blue,vec3(.98,1.,1.),clamp(lines*.75+pulse*.36,0.,1.));
        float alpha=(.13+lines*.26+glint*.17+pulse*.14+lift*.44)
          *(1.-smoothstep(.68,1.,abs(v.y)))*(1.-smoothstep(.79,.96,v.x));
        gl_FragColor=vec4(rgb,alpha);
      }`,
  })
  return new Mesh(geometry,material)
}

// Small flecks of light follow the upper and lower threads. On the water
// they lie flat and flicker between the bridge's columns of reflected light.
function flecks(uniforms) {
  const coords=[], phases=[]
  let seed=123
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  for(let i=0;i<3200;i++) {
    const t=random(),v=random()*2-1
    if(i<1100) {
      const p=spine.getPoint(t*.91).addScaledVector(spans.getPoint(t*.91),v)
      coords.push(p.x,p.y,p.z+25)
      phases.push(random(),1)
    }else if(i<2050){
      const x=t*width
      const y=612-218*t+Math.sin(t*12)*18+v*39
      coords.push(x,-y,random()*60-48)
      phases.push(random(),0)
    }else{
      const x=1000+v*480
      const y=742+random()*(126-Math.abs(v)*91)+Math.max(v,0)*50
      coords.push(x,-y,0)
      phases.push(random(),2)
    }
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(coords,3))
  g.setAttribute('phase',new Float32BufferAttribute(phases,2))
  return new Points(g,new ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec2 phase;
      uniform vec2 pointer;
      uniform float time, energy, density;
      varying vec4 shade;
      varying float water;
      void main() {
        vec3 p=position;
        float rand=phase.x;
        water=step(1.5,phase.y);
        float t=time*(.54+rand)+rand*137.;
        vec2 delta=p.xy-pointer;
        float nearCursor=energy*exp(-dot(delta,delta)/26000.);
        float spark=pow(.5+.5*cos(t*2.3),4.);
        p.xy+=vec2(sin(t)*22.,cos(t)*5.)*(1.-water);
        p.xy+=delta*nearCursor*.47;
        p.z+=nearCursor*90.;
        vec3 ink=phase.y<.5?vec3(.098,.294,1.):vec3(1.);
        shade=vec4(ink,(.12+.76*spark+nearCursor*.5)*(1.-water*.48));
        gl_PointSize=max(1.,density*(1.+rand*1.9+nearCursor*2.+water*4.));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec4 shade;
      varying float water;
      void main() {
        if(water>.5 && abs(gl_PointCoord.y-.5)>.10) discard;
        gl_FragColor=shade;
      }`,
  }))
}

export function mount(el,context,ferry,stopCount,onStop) {
  const canvas = context.canvas
  canvas.setAttribute('aria-hidden','true')
  const renderer=new WebGLRenderer({canvas,context,alpha:true})
  const scene=new Scene()
  const camera=new OrthographicCamera(0,width,-height*.28,-height,1,4000)
  camera.position.z=2000
  const time={value:0}, density={value:1}, pointer={value:new Vector2()}, energy={value:0}
  const uniforms={time,density,pointer,energy}
  scene.add(current(uniforms),flecks(uniforms))
  const advance=landmarks(scene,time)
  const target=new Vector2()
  let playing=false, visible=false, lost=false, frame=0, last=0
  let quality=1, samples=0, late=0, activeStop=-1, hovering=false
  el.append(canvas)

  function resize() {
    if(!canvas.clientWidth || !canvas.clientHeight)return
    renderer.setPixelRatio(Math.min(devicePixelRatio,2,1800/canvas.clientWidth)*quality)
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
    density.value=canvas.width/width
    refresh()
  }
  function draw(now) {
    frame=0
    if(lost || !visible || document.hidden)return
    const dt=last?Math.min((now-last)/1000,.08):0
    last=now
    if(playing)time.value+=dt
    if(playing && dt && quality===1) {
      if(dt>.035)late++
      if(++samples===40) {
        if(late>=25) {
          quality=.72
          resize()
          return
        }
        samples=late=0
      }
    }
    const ease=1-Math.exp(-dt*7)
    pointer.value.lerp(target,ease)
    energy.value+=((hovering?1:0)-energy.value)*ease
    const held=ferry.matches(':hover,:focus')
    const {position,progress}=advance(playing?dt:0,held)
    if(stopCount) {
      ferry.style.setProperty('--x',position.x/width)
      ferry.style.top=(-position.y-10)/height*100+'%'
      const stop=Math.floor(progress*stopCount)
      if(stop!==activeStop) {
        activeStop=stop
        onStop(stop)
      }
    }
    renderer.render(scene,camera)
    if(!el.classList.contains('live'))el.classList.add('live')
    if(playing)frame=requestAnimationFrame(draw)
  }
  function refresh() {
    cancelAnimationFrame(frame)
    last=0
    draw(performance.now())
  }
  el.addEventListener('pointermove',e=>{
    if(!playing || e.pointerType==='touch')return
    const box=el.getBoundingClientRect()
    target.set((e.clientX-box.left)*width/box.width,(box.top-e.clientY)*height/box.height)
    if(!hovering)pointer.value.copy(target)
    hovering=true
  })
  el.addEventListener('pointerleave',()=>{ hovering=false })
  canvas.addEventListener('webglcontextlost',()=>{
    lost=true
    el.classList.remove('live')
  })
  canvas.addEventListener('webglcontextrestored',()=>{
    lost=false
    refresh()
  })
  new ResizeObserver(resize).observe(el)
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()}).observe(el)
  document.addEventListener('visibilitychange',refresh)
  resize()
  return {
    get playing(){ return playing },
    animate(on){ playing=on; refresh() },
  }
}
