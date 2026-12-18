import {
  BoxGeometry, Color, Group, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Vector3,
  BufferGeometry, Float32BufferAttribute, Mesh, DoubleSide, ShaderMaterial,
} from 'three'

// The hull follows a level ellipse viewed from the elevated riverbank.
// The same course is sampled backwards to keep the wake on the water in turns.
const tau = Math.PI * 2
const sweep = 272, depth = 142, tilt = .196
const course = (angle, point) => point.set(
  971 + sweep * Math.cos(angle),
  -798 - depth * Math.sin(angle) * Math.sin(tilt),
  depth * Math.sin(angle) * Math.cos(tilt),
)

// A CityCat-inspired twin-hull ferry. Batch windows, rails and decks into one draw.
function catamaran() {
  const parts = []
  const white = 0xffffff, cobalt = 0x194bff, navy = 0x0c2561, shade = 0xa6cbff
  function box(x,y,z,w,h,d,colour,roll=0) {
    const transform = new Matrix4().makeRotationZ(roll)
      .scale(new Vector3(w,h,d)).setPosition(x,y,z)
    parts.push([transform, new Color(colour)])
  }

  for (const side of [-1,1]) {
    const z = side * 8
    box(-3,1.3,z,78,4.7,4,navy)
    box(40,2.8,z,10,3.5,4,navy,.29)
    box(-2,4,z,84,1.8,4.4,cobalt)
    box(12,10,z,51,8,1.4,white)
    for (let i=-4;i<=4;i++) box(i*6+7,10,z*1.04,4.8,6,1.3,navy)
    // Sloped windscreen and the open stern railing.
    box(36,10,z,2,9,1.7,white,.5)
    for (let x=-41;x<-16;x+=5) box(x,8,z*1.15,.7,5,.7,white)
    box(-30,10,z*1.15,27,.65,.65,white)
  }
  box(0,5,0,92,2,20,white)
  box(7,10,0,52,8,15,navy)
  box(36,10,0,1.4,8,15,navy,.49)
  box(-2,14.6,0,76,1.9,19,white)
  box(-2,16,0,68,1.2,16,shade)
  box(12,18,0,19,5,11,navy)
  for (let x=2;x<=22;x+=5) box(x,18,0,1,5,11.4,white)
  box(12,21,0,23,1.3,13,white)
  box(-3,21,0,.94,13,1,white)
  box(-3,25,0,7,.8,1,navy)
  box(-6,27,0,1,4,1,navy)

  const hull = new InstancedMesh(new BoxGeometry(),new MeshBasicMaterial(),parts.length)
  for (const [i,[transform,colour]] of parts.entries()) {
    hull.setMatrixAt(i,transform)
    hull.setColorAt(i,colour)
  }
  return hull
}

function wake(angle, time) {
  const geom = new BufferGeometry(), coords = [], uv = [], indices = []
  for (let i=0;i<=64;i++) {
    coords.push(0,0,0, 0,0,0)
    uv.push(i/64,-1, i/64,1)
    const k=i*2
    if (i<64) indices.push(k,k+1,k+2, k+2,k+1,k+3)
  }
  geom.setAttribute('position',new Float32BufferAttribute(coords,3))
  geom.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geom.setIndex(indices)
  const material = new ShaderMaterial({
    uniforms: {angle,time,sweep:{value:sweep},depth:{value:depth},tilt:{value:tilt}},
    side:DoubleSide, transparent:true, forceSinglePass:true, depthWrite:false,
    vertexShader:`
      uniform float angle, sweep, depth, tilt;
      varying vec2 v;
      void main() {
        v=uv;
        float a=angle-.9*uv.x;
        vec2 p=vec2(sweep*cos(a),depth*sin(a));
        vec2 perpendicular=normalize(vec2(depth*cos(a),sweep*sin(a)));
        p+=perpendicular*(10.+44.*uv.x)*uv.y;
        vec3 pos=vec3(971.+p.x,-798.-p.y*sin(tilt),p.y*cos(tilt));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:`
      varying vec2 v;
      uniform float time;
      void main() {
        float noise=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00583))+floor(time*10.)*.032));
        float x=v.x;
        float d=abs(v.y+.035*sin(x*100.-time*3.));
        float foam=1.-smoothstep(.02,.22,abs(d-.72));
        foam+=.52*(1.-smoothstep(.13,.85,d));
        gl_FragColor=vec4(1.,1.,1.,foam*(.78+noise)*smoothstep(0.,.11,x)*(1.-x));
      }`,
  })
  const trail=new Mesh(geom,material)
  trail.frustumCulled=false
  return trail
}

// A moving ring of cabins above the printed spokes of the Brisbane wheel.
function wheel() {
  const count=32
  const ring=new InstancedMesh(new BoxGeometry(4.8,4.8,5),new MeshBasicMaterial(),count)
  const matrix=new Matrix4()
  for(let i=0;i<count;i++) {
    const a=tau*i/count
    ring.setMatrixAt(i,matrix.makeTranslation(59*Math.sin(a),59*Math.cos(a),0))
    ring.setColorAt(i,new Color(i%4 ? 0xffffff : 0x194bff))
  }
  const support=new Group()
  support.position.set(646,-633,0)
  support.rotation.y=.34
  support.add(ring)
  return {support,ring}
}

export function landmarks(scene,time) {
  const angle={value:5.067}
  const hull=catamaran()
  const shadow=new InstancedMesh(hull.geometry,new MeshBasicMaterial({
    color:0x0c1427,transparent:true,opacity:.24,depthWrite:false,
  }),hull.count)
  shadow.instanceMatrix=hull.instanceMatrix
  const {support,ring}=wheel()
  const tiltRotation=new Quaternion().setFromAxisAngle(new Vector3(1,0,0),tilt)
  const ferry=new Group()
  ferry.add(hull,shadow)
  scene.add(ferry,support,wake(angle,time))

  return function advance(dt,held) {
    if(!held) angle.value+=dt*tau/54
    const a=angle.value
    course(a,ferry.position)
    ferry.quaternion.copy(tiltRotation)
    ferry.rotateY(-Math.atan2(depth*Math.cos(a),-sweep*Math.sin(a)))
    hull.position.y=.65*Math.sin(time.value*2.2)
    hull.rotation.z=.017*Math.sin(time.value*1.54)
    hull.rotation.x=.033*Math.cos(time.value*1.75)
    shadow.scale.set(1,-.45,1)
    shadow.position.y=-2
    ring.rotation.z=-time.value*.06
    return {position:ferry.position,progress:a/tau%1}
  }
}
