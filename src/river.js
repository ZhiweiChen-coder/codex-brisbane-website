import {
  Scene, OrthographicCamera, WebGLRenderer, CatmullRomCurve3, Vector3, Group,
  BufferGeometry, Float32BufferAttribute, Mesh, ShaderMaterial, DoubleSide,
  LineSegments, LineBasicMaterial, Points, PointsMaterial, Color,
} from 'three'
import { landmarks } from './landmarks.js'

// A loft along a spine. The second vector at each station controls both
// the width and the roll, so the band can turn edge-on like folded silk.
const stations = [
  [1280,-15,-320, 30,180,75],
  [1030,125,-300, 72,96,92],
  [818,254,-292, 32,91,105],
  [590,280,-260, -12,66,104],
  [381,248,-188, -16,53,66],
  [283,302,-58, -47,27,73],
  [282,403,39, -28,15,78],
  [417,465,122, 10,45,86],
  [597,462,169, 6,40,94],
  [779,448,222, -8,38,86],
  [903,453,392, 24,45,98],
  [904,523,477, 41,87,56],
  [754,586,419, 62,81,16],
  [548,603,359, 26,77,-53],
  [346,618,270, -14,38,-80],
  [185,695,193, -33,30,-63],
  [16,766,145, -50,-9,-24],
  [-136,843,124, -30,-65,40],
]
const path = new CatmullRomCurve3(stations.map(([x,y,z])=>new Vector3(x-500,400-y,z)),false,'catmullrom',.52)
const widths = new CatmullRomCurve3(stations.map(([,,,x,y,z])=>new Vector3(x,-y,z)),false,'catmullrom',.5)
function riverPosition(t,v){
  const pos=path.getPoint(t), span=widths.getPoint(t)
  pos.addScaledVector(span,v)
  const ripple=(1-v*v)*Math.sin(18*t+v*.6)
  pos.y+=ripple*19
  pos.z+=ripple*36
  return pos
}

function ribbon(time, dye, night){
  const geometry=new BufferGeometry()
  const coords=[], uvs=[], indices=[]
  const n=230, m=30
  for(let i=0;i<=n;i++){
    const t=i/n
    for(let j=0;j<=m;j++){
      const v=2*j/m-1
      const p=riverPosition(t,v)
      coords.push(p.x,p.y,p.z)
      uvs.push(t,v)
      const a=i*(m+1)+j, b=a+m+1
      if(i<n&&j<m)indices.push(a,b,b+1,b+1,a+1,a)
    }
  }
  geometry.setAttribute('position',new Float32BufferAttribute(coords,3))
  geometry.setAttribute('uv',new Float32BufferAttribute(uvs,2))
  geometry.setIndex(indices)
  const material=new ShaderMaterial({
    uniforms:{time, dye, night}, side:DoubleSide, transparent:true, forceSinglePass:true,
    vertexShader:`
      uniform float time;
      varying vec2 v;
      varying vec3 p;
      void main(){
        v=uv;
        p=position;
        float a=uv.x*32.-time*.62;
        float wave=sin(a+uv.y*2.5)+.42*sin(a*1.7-uv.y*6.);
        p.y+=wave*5.;
        p.z+=wave*9.;
        p.x+=3.5*sin(uv.x*27.+time*.43+uv.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 v;
      varying vec3 p;
      uniform float time;
      uniform float night;
      uniform vec3 dye;
      float hash(float x){ return fract(sin(x*45.3)*43758.5453); }
      float stripe(float x,float frequency){
        float k=x*frequency;
        float f=abs(fract(k)-.5);
        float w=fwidth(k);
        return (1.-smoothstep(.014,.04+w*.45,f))*clamp(.7/(w+.1),0.,1.);
      }
      void main(){
        float t=v.x;
        float s=v.y;
        vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
        float g=t*29.-time*.34;
        float a=s+.062*sin(g+s*3.)+.025*sin(2.*g-s*4.);
        float facing=abs(dot(normal,normalize(vec3(-.25,.9,.4))));
        float sheen=pow(.5+.5*sin(a*4.6+t*17.+1.8+.65*sin(t*22.-time*.31)),2.);
        float k=.05+.36*facing+.37*sheen+.12*sin(a*8.+t*49.)+.095*cos(a*13.+g*.68);
        k+=.03*sin(37.*s+3.*sin(t*16.+s))+.035*sin(19.*s+t*32.);
        float rim=pow(abs(s),6.);
        k+=.19*rim;
        vec3 deep=vec3(.013,.051,.52);
        vec3 cobalt=vec3(.028,.26,1.);
        vec3 sky=vec3(.19,.62,1.);
        vec3 ice=vec3(.82,.961,1.);
        vec3 color=mix(deep,cobalt,smoothstep(.08,.47,k));
        color=mix(color,sky,smoothstep(.39,.72,k));
        color=mix(color,ice,smoothstep(.65,1.04,k));
        float detail=hash(floor((a*.33+s)*110.))-.5;
        float fine=stripe(s+.04*sin(2.*s+g),43.);
        float striation=stripe(s+.045*sin(g*.5+s),17.);
        float glint=pow(max(0.,cos(s*25.+t*104.-time*1.12)),14.);
        color+=vec3(.42,.55,.7)*(.23*fine+.18*striation+.095*detail+.21*glint*fine);
        color=mix(color,vec3(.98,1.,1.),.63*pow(abs(s),44.));
        color=mix(color, dye*(.18+k*1.22)+vec3(.08,.23,.5)*sheen+fine*.14,night*.74);
        float opacity=.99-.22*rim-.15*smoothstep(.72,1.,k);
        opacity*=smoothstep(.005,.146,t)*(1.-smoothstep(.78,.966,t));
        gl_FragColor=vec4(color,opacity);
      }`,
  })
  return new Mesh(geometry,material)
}

function wisps(random){
  const coords=[], colors=[], flecks=[]
  const tint=[0x2562fe,0x89caff,0x1346fa,0x3f9eff,0xffffff,0xfaffff,0xffffff]
  for(let i=0;i<95;i++){
    const v=(i%2?-1:1)*(i<41?random():1+Math.pow(random(),2)*.58)
    const c=new Color(tint[i<41?4+i%3:i%4])
    let last
    for(let j=0;j<=136;j++){
      const t=j/136
      const p=riverPosition(t,v)
      p.y+=Math.sin(22*t+i*31)*10*v
      p.z+=i<41?30:14
      if(last && t<.982){
        coords.push(...last.toArray(),...p.toArray())
        colors.push(c.r,c.g,c.b,c.r,c.g,c.b)
      }
      last=p
      if(random()<.058)flecks.push(p.x+random()*35,p.y+random()*48,p.z+random()*80)
    }
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(coords,3))
  g.setAttribute('color',new Float32BufferAttribute(colors,3))
  const group=new Group()
  group.add(new LineSegments(g,new LineBasicMaterial({vertexColors:true, transparent:true, opacity:.255, depthWrite:false})))
  const dots=new BufferGeometry()
  dots.setAttribute('position',new Float32BufferAttribute(flecks,3))
  group.add(new Points(dots,new PointsMaterial({color:0x498cff,size:1.8,sizeAttenuation:false,opacity:.65,transparent:true})))
  return group
}

export function mount(el,context,initialChapter=-1){
  let seed=123
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const renderer=new WebGLRenderer({canvas:context.canvas,context,alpha:true})
  const scene=new Scene()
  const camera=new OrthographicCamera(-500,500,400,-400,1,4000)
  camera.position.z=2000
  const time={value:0}
  const world=new Group()
  const night={value:0}, dye={value:new Vector3(0,.35,1)}
  const art=ribbon(time,dye,night), threads=wisps(random), city=landmarks(random,night)
  const {skyline, material}=city.userData
  city.position.set(4,0,0)
  art.renderOrder=1
  threads.children.forEach(child=>child.renderOrder=2)
  world.add(city,art,threads)
  scene.add(world)
  let playing=false, visible=false, frame=0, last=0
  let toX=0, toY=0, x=0,y=0
  // Framing, skyline height and light progress with the four gatherings.
  const home = [1,0,0,0,1,0,new Vector3(0,.35,1)]
  const chapters = [
    [1.23,23,20,.22,.35,.38,new Vector3(.12,.65,1.)],
    [1.37,-48,-37,-.23,.56,.64,new Vector3(.05,.94,.75)],
    [1.38,85,-14,-.07,.79,.89,new Vector3(.6,.27,1.)],
    [1.14,54,-72,.12,1,1,new Vector3(.1,.5,1.)],
  ]
  let zoom=1, panX=0, panY=0, view=home, lost=false
  if (chapters[initialChapter]) {
    view = chapters[initialChapter]
    zoom = view[0]
    panX = view[1]
    panY = view[2]
    world.rotation.y = view[3]
    skyline.scale.y = view[4]
    night.value = view[5]
    dye.value.copy(view[6])
  }
  let quality=1, samples=0, late=0
  const daylight=new Color(0xffffff), evening=new Color(0x84aeff)
  function resolution(){
    const width=el.clientWidth
    renderer.setPixelRatio(Math.min(devicePixelRatio,2,1600/width)*quality)
  }
  function draw(now){
    frame=0
    if(lost)return
    const dt=last?Math.min((now-last)/1000,.07):0
    last=now
    if(playing)time.value+=dt
    if(playing && dt && quality===1 && view===home){
      if(dt>.035)late++
      if(++samples===36){
        if(late>=23){
          quality=.8
          resolution()
        }
        samples=late=0
      }
    }
    const ease=playing?1-Math.exp(-5.2*dt):1
    x+=((playing?toX:0)-x)*ease
    y+=((playing?toY:0)-y)*ease
    zoom+=(view[0]-zoom)*ease
    panX+=(view[1]-panX)*ease
    panY+=(view[2]-panY)*ease
    skyline.scale.y+=(view[4]-skyline.scale.y)*ease
    night.value+=(view[5]-night.value)*ease
    dye.value.lerp(view[6],ease)
    material.color.lerpColors(daylight,evening,night.value)
    world.rotation.y+=(view[3]+x*.085-world.rotation.y)*ease
    world.rotation.x=y*.04
    world.position.set(-panX,panY+Math.sin(time.value*.43)*3,0)
    threads.position.y=Math.sin(time.value*.57)*3
    camera.zoom=zoom
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
    if(!el.classList.contains('live'))el.classList.add('live')
    if(playing && visible && !document.hidden)frame=requestAnimationFrame(draw)
  }
  function refresh(){
    cancelAnimationFrame(frame)
    last=0
    if(visible&&!document.hidden)draw(performance.now())
  }
  function resize(){
    const {clientWidth:w,clientHeight:h}=el
    if(!w||!h)return
    resolution()
    renderer.setSize(w,h,false)
    refresh()
  }
  el.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch')return
    const box=el.getBoundingClientRect()
    toX=((e.clientX-box.left)/box.width-.5)*2
    toY=((e.clientY-box.top)/box.height-.5)*2
  })
  el.addEventListener('pointerleave',()=>{ toX=toY=0 })
  renderer.domElement.addEventListener('webglcontextlost',()=>{
    lost=true
    el.classList.remove('live')
  })
  renderer.domElement.addEventListener('webglcontextrestored',()=>{
    lost=false
    refresh()
  })
  new ResizeObserver(resize).observe(el)
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()}).observe(el)
  document.addEventListener('visibilitychange',refresh)
  el.append(renderer.domElement)
  resize()
  return {
    get playing(){ return playing },
    animate(on){ playing=on; refresh() },
    view(index){
      const next=chapters[index]||home
      if(view===home || next===home) {
        // Don't leak the night scene into the hero when the dialog closes.
        night.value=next[5]
        skyline.scale.y=next[4]
        dye.value.copy(next[6])
        zoom=next[0]
        panX=next[1]
        panY=next[2]
        world.rotation.y=next[3]
      }
      view=next
      toX=toY=0
      refresh()
    }
  }
}
