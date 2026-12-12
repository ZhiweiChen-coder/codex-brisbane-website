import {
  BoxGeometry, CylinderGeometry, InstancedMesh, Matrix4, Vector3, Quaternion, Color,
  MeshBasicMaterial, Group, ShaderMaterial,
} from 'three'

// Keep the miniature in a single coordinate system, in units of the illustrator's
// 1000 x 800 frame. Repeating members are packed into a few instanced draws.
export function landmarks(random, night) {
  const city = new Group()
  city.rotation.x = .215
  const blocks = [], rods = [], buildings = []
  const up = new Vector3(0, 1, 0)
  const scale = (x,y,z) => new Vector3(x,y,z)
  function block(x,y,z,w,h,d,c,angle=0) {
    blocks.push([new Matrix4().makeRotationY(angle).scale(scale(w,h,d)).setPosition(x,y,z),c])
  }
  function rod(p,q,r,c) {
    const a = new Vector3(...p), b = new Vector3(...q), axis = b.clone().sub(a)
    const rot = new Quaternion().setFromUnitVectors(up,axis.clone().normalize())
    rods.push([new Matrix4().compose(a.lerp(b,.5),rot,scale(r,axis.length(),r)),c])
  }

  const white=0xfaffff, frost=0xdbedff, light=0x99c1ff, blue=0x3066dc, steel=0x234894
  function tower(x,z,w,h,d,style=0,angle=.52) {
    const ca=Math.cos(angle),sa=Math.sin(angle)
    const at=(dx,dz) => [x+dx*ca+dz*sa,z-dx*sa+dz*ca]
    const tint = random()
    const matrix = new Matrix4().makeRotationY(angle).scale(scale(w,h,d)).setPosition(x,h/2,z)
    buildings.push([matrix,new Color(tint,style/4,(z+200)/360)])
    if (h<52) return
    block(x,h+.8,z,w+1,1.6,d+1,white,angle)
    block(x,h+2,z,w*.71,3,d*.65,frost,angle)
    for (const dx of [-w/2, w/2]) for (const dz of [-d/2,d/2]) {
      const [a,b]=at(dx,dz)
      block(a,h*.5,b,1,h,1,dx<0?white:light,angle)
    }
    if (style===1 || style===3){
      for(let i=-2;i<3;i++){
        const [a,b]=at(w*i/5,d/2+.6)
        const crown=h+7+Math.cos(i*1.05)*6
        block(a,crown/2,b,1.1,crown,1.4,white,angle)
      }
    }
    if (style===2 || style===3){
      block(x,h+6,z,w*.5,9,d*.48,white,angle)
      rod([x,h,z],[x,h+28,z],.77,blue)
      rod([x,h+23,z],[x,h+45,z],.4,steel)
    }
    if(style===4){
      for(let i=1;i<5;i++)block(x,h+i*3,z,w-i*2,3,d-i*2,i%2?light:frost,angle)
    }
  }

  // The riverbank
  for(let i=0;i<72;i++){
    const a = i*.165, x=38+224*Math.cos(a), z=-45+94*Math.sin(a)
    block(x,0,z,40,7+random()*11,32,i%5===0?light:frost,.2+random())
  }
  for(let i=0;i<68;i++){
    const x=random()*372-134
    tower(x,-160+random()*83,9+random()*18,16+random()*80,16,0,.26+random()*.52)
  }
  const towers=[
    [-141,-39,22,65,22,0],[-109,-38,25,118,30,1],[-76,-63,33,179,24,4],
    [-46,-110,27,133,34,0],[-19,-53,37,202,34,3],[23,-59,23,148,28,0],
    [61,-86,32,246,38,1],[102,-97,28,160,27,4],[134,-70,28,191,25,2],
    [166,-93,23,118,24,0],[197,-62,35,136,25,1],[223,-40,24,70,25,0],
    [-75,0,23,89,24,0],[-44,-4,18,108,33,1],[-6,3,37,71,24,0],
    [42,-8,31,126,38,0],[80,-21,32,84,29,0],[121,-9,25,109,26,1],
    [159,-8,28,69,31,0],[186,-6,22,90,27,0]
  ]
  towers.forEach(t=>tower(...t))
  for (let i=0;i<37;i++) tower(random()*350-145,15+random()*30,12+random()*16,13+random()*43,16)
  for(let i=0;i<95;i++){
    const x=random()*440-180, z=49+random()*24
    block(x,5+random()*4,z,3+random()*4,5+random()*8,5,random()<.5?light:white,.6)
  }

  // The skyline grows independently of the bridge in the four chapter views.
  const skyline = new Group()
  city.add(skyline)
  const crowns = blocks.splice(0), spires = rods.splice(0)

  // A small observation wheel on the opposite bank
  const wheel = (i,z=0,r=47) => {
    const a=i*Math.PI/18
    return [-145+Math.cos(a)*r*.89+z*.45,75+Math.sin(a)*r,107-Math.cos(a)*r*.45+z*.89]
  }
  for(let i=0;i<36;i++){
    for(const d of [-4,4]){
      rod(wheel(i,d),wheel(i+1,d),1.05,d>0?white:blue)
      rod(wheel(i,d),wheel(0,d,0),.44,d>0?white:blue)
    }
    block(...wheel(i),4.75,4.5,6.5,i%3?steel:blue,.46)
  }
  for(const d of [-8,8])for(const side of [-1,1]) {
    const [x,y,z]=wheel(0,d,0)
    rod([x,y,z],[x+side*27,3,z],1.8,d>0?white:blue)
  }
  rod(wheel(0,-10,0),wheel(0,10,0),5,light)

  // Steel cantilever trusses, with two independent sides and cross bracing.
  function storyBridge(){
    const c=.872, s=.49, length=610, step=length/32
    const pt=(t,h=0,d=0)=>[126+(t-16)*step*c-d*s,21+h,200+(t-16)*step*s+d*c]
    const bar=(a,b,r,color)=>rod(pt(...a),pt(...b),r,color)
    const heights=[0,0,3,10,20,32,47,65,89,70,54,41,31,24,22,22,22]
    const top=i=>heights[Math.min(i,32-i)]
    const beam=0x224890
    for(const z of [-17,17]){
      const front=z>0
      const edge=front?beam:0x789cea
      bar([0,-3,z],[32,-3,z],3.4,edge)
      bar([0,0,z],[32,0,z],1.6,white)
      bar([0,4,z],[32,4,z],.75,white)
      for(let i=2;i<30;i++){
        const a=top(i), b=top(i+1)
        bar([i,a,z],[i+1,b,z],2.3,edge)
        bar([i,a+1.4,z+.8],[i+1,b+1.4,z+.8],.9,white)
        bar([i,a,z],[i,0,z],i===8||i===24?2:1,edge)
        const dir=(i<8 || (i>=16 && i<24))
        bar([i,dir?a:1,z],[i+1,dir?1:b,z],1.1,edge)
        if(a>40){
          bar([i,dir?1:a,z],[i+1,dir?b:1,z],.78,front?blue:frost)
          bar([i,a*.5,z],[i+1,b*.5,z],.8,edge)
        }
        if(front){
          bar([i,a,z],[i,a,-z],1,beam)
          bar([i,a,z],[i+1,b,-z],.86,light)
          bar([i,a,-z],[i+1,b,z],.6,white)
        }
      }
      for(const t of [1,4,8,24,28]){
        const peak=t===8||t===24
        const [x,y,depth]=pt(t,-35,z)
        block(x,y,depth,peak?12:7,62,7,front?0x5384d3:steel,-.52)
        block(x-2,y,depth+3,peak?7:3,61,3,frost,-.52)
        bar([t,-8,z],[t,-8,-z],4,light)
        if(peak)bar([t,-7,z],[t,96,z],1.4,white)
      }
      for(let j=0;j<65;j++) bar([j/2,0,z],[j/2,5,z],.5,light)
    }
    block(...pt(16,-2),length,4,34,0x87a6dc,-.512)
    for(let i=0;i<32;i++){
      bar([i,0,0],[i+.48,0,0],.9,white)
      if(i%3===0)block(...pt(i,1.6,i%2?9:-9),6,3,3,i%2?white:blue,-.512)
    }
  }
  storyBridge()

  const solid = new MeshBasicMaterial()
  const facade = new ShaderMaterial({
    uniforms:{night},
    vertexShader:`
      varying vec3 local;
      varying vec3 tint;
      varying vec3 face;
      void main(){
        tint=instanceColor;
        local=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        face=normal;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float night;
      varying vec3 local;
      varying vec3 tint;
      varying vec3 face;
      void main(){
        float x=dot(abs(face.xz),local.zx);
        float y=local.y;
        float side=step(.4,abs(face.x));
        float sun=.16+.47*(1.-side)+.19*tint.x;
        float u=sin(x*.28+tint.x*32.+y*.024)*.14+sin(y*.07+x*.11)*.06;
        vec3 glass=mix(vec3(.04,.21,.59),vec3(.93,.99,1.),clamp(sun+u+.002*y,0.,1.));
        vec2 tile=vec2(x*.32,y*.28);
        vec2 grid=abs(fract(tile)-.5);
        vec2 aa=clamp(fwidth(tile)*.65,.02,.35);
        vec2 frame=smoothstep(vec2(.38)-aa,vec2(.45)+aa,grid);
        float glint=fract(sin(dot(floor(tile),vec2(12.9898,78.233)))*43758.5);
        glass+=vec3(.09)*(glint-.5);
        glass=mix(glass,vec3(.92,.98,1.),max(.43*frame.x,.54*frame.y));
        if(tint.y==0.)glass=mix(glass,vec3(.13,.28,.64),.25*frame.y);
        if(face.y>0.)glass=vec3(.96,.99,1.);
        vec3 dusk = vec3(.022,.07,.23) + glass*vec3(.09,.22,.38);
        float lit=step(.72,glint)*step(.6,fract(tint.x*17.)+.47);
        vec3 lamp=mix(vec3(.58,.96,1.),vec3(1.,.79,.4),step(.55,tint.x));
        dusk=mix(dusk,lamp,lit*(1.-max(frame.x,frame.y)*.86));
        gl_FragColor=vec4(mix(glass,dusk,night),1.);
      }`
  })
  const box=new BoxGeometry(), cylinder=new CylinderGeometry(1,1,1,4)
  for(const [data,geometry,material,parent] of [
    [buildings,box,facade,skyline], [crowns,box,solid,skyline], [spires,cylinder,solid,skyline],
    [blocks,box,solid,city], [rods,cylinder,solid,city],
  ]){
    const mesh = new InstancedMesh(geometry,material,data.length)
    data.forEach(([matrix,color],i)=>{
      mesh.setMatrixAt(i,matrix)
      mesh.setColorAt(i,color.isColor?color:new Color(color))
    })
    parent.add(mesh)
  }
  city.userData.skyline=skyline
  city.userData.material=solid
  return city
}
