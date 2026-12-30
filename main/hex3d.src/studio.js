import {
  Scene, Mesh, ShaderMaterial, Points, PlaneGeometry, Vector2, Vector4, WebGLRenderTarget,
  HalfFloatType, UnsignedByteType, CustomBlending, OneFactor, NoBlending
} from 'three'
import { orbits } from './orbits.js'
import { figures } from './figures.js'
import { vertexShader, fragmentShader } from './core.js'

const quad = `varying vec2 at;
void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}`

// PC에서는 해상도를 가로·세로 각각 1/4로 낮춰 밝은 점 주변의 빛만 모은다.
const collect = `
varying vec2 at;
uniform sampler2D sky;
uniform vec2 pixel;
void main(){
  vec2 d=pixel*1.1;
  vec3 s=texture2D(sky,at+d).rgb+texture2D(sky,at-d).rgb+
    texture2D(sky,at+vec2(-d.x,d.y)).rgb+texture2D(sky,at+vec2(d.x,-d.y)).rgb;
  gl_FragColor=vec4(s*smoothstep(.18,.72,s.x+s.y),1.);
}
`
const resolve = `
varying vec2 at;
uniform sampler2D sky, mist;
uniform vec2 pixel, origin, button, buttonSize;
uniform float ratio, call, css, finale, mobile;
uniform vec4 titleBox,middle,last,hint,tabs,photo,masks[10];
uniform float maskCount,maskFade,veil;
float inside(vec2 p,vec4 box){
  vec2 d=min(p-box.xy,box.zw-p);
  return min(d.x*ratio,d.y);
}
float safe(vec2 p,vec4 box){
  vec2 d=max(box.xy-p,p-box.zw);
  return smoothstep(.0,mix(.024,8.*css,finale*mobile),max(d.x*ratio,d.y));
}
uniform float hero, quiet, day, height, title, dusk, recall, dawn;
uniform float road;
vec2 halo(vec2 p) { return texture2D(mist,p).rg; }
void main(){
  vec4 sampleLight=texture2D(sky,at)*4.;
  vec3 sum=sampleLight.rgb;
  vec2 light=sum.rg;
  if(mobile<.5){
    vec2 h=vec2(5.2*pixel.x,0.),v=vec2(0.,5.2*pixel.y);
    light+=.036*(halo(at)*2.+halo(at-h)+halo(at+h)+halo(at-v)+halo(at+v)+
      halo(at-h-v)+halo(at+h-v)+halo(at-h+v)+halo(at+h+v));
  }
  vec2 p=(at-origin)*vec2(ratio,1.)/max(.001,height*.5);
  // 저녁빛의 여섯 모서리는 은하에 남은 빛의 결을 따른다.
  float duskLight=0., ember=0.;
  if(dusk>0.){
    float span=mix(.91,.148,smoothstep(.04,.48,recall));
    float hexD=max(abs(p.x),.5*abs(p.x)+.8660254*abs(p.y))/span;
    float axis=min(abs(p.y),abs(.8660254*abs(p.x)-.5*abs(p.y)))/span;
    ember=exp(-hexD*hexD*11.);
    float ray=exp(-axis*39.-2.45*hexD);
    duskLight=dusk*min(.98,.64*exp(-hexD*hexD*1.94)+.30*ember+.33*ray+.16*exp(-.14*hexD*hexD));
  }
  float energy=light.r+light.g;
  if(energy+duskLight<.001)discard;
  float ai=light.g/max(.0001,energy);
  float hue=clamp(sum.b/max(.001,sum.r+sum.g),0.,1.);
  float hot=energy/(1.+.55*energy);
  vec3 color=mix(vec3(.835,.573,.14),vec3(.966,.817,.431),clamp(hot*.66+hue*.48,0.,1.));
  color=mix(color,vec3(.992,.938,.755),smoothstep(.42,1.49,hot));
  color=mix(color,mix(vec3(.25,.72,.57),vec3(.645,.98,.846),smoothstep(.07,1.42,hot)),ai);
  // 투명 캔버스의 마지막 단계에서 낮과 밤을 따로 현상한다. 크림 위에는 진한 금색으로 찍힌다.
  vec3 bronze=mix(vec3(.557,.396,.086),vec3(.76,.545,.13),smoothstep(.24,1.42,hot));
  // 밝은 바탕에서는 중심과 가장자리의 색 차이가 점마다 작은 갈색 고리를 만든다.
  // 새벽의 바깥 가루만 같은 금빛으로 현상하고 중심 여섯 갈래의 흰 빛은 남긴다.
  float edgeGold=dawn*smoothstep(.18,.49,length(p));
  color=mix(color,vec3(.986,.797,.404),edgeGold);
  color=mix(color,bronze,day);
  // 빈 꼭짓점만 별도 채널에 담아 금빛 사이에 코랄색 잔불을 남긴다.
  if(sampleLight.a>0.){
    vec3 coal=mix(vec3(.851,.467,.341),vec3(1.,.85,.69),smoothstep(.73,1.55,hot));
    color=mix(color,coal,clamp(1.35*sampleLight.a/max(.001,energy),0.,1.));
  }
  float alpha=1.-exp(-energy*(1.14+.45*day));
  // 호박빛 하늘 앞의 금빛은 희미한 가장자리에서 샴페인색을 거쳐 흰 심지로 번진다.
  if(road>0.){
    vec3 tint=mix(vec3(.79,.455,.083),vec3(1.,.843,.394),smoothstep(.025,.42,hot));
    tint=mix(tint,vec3(1.,.995,.93),smoothstep(.38,1.19,hot));
    color=mix(color,tint,road);
    alpha=mix(alpha,1.-exp(-energy*2.28),road);
    alpha*=1.-road*mobile*smoothstep(1.08,1.34,length(p));
  }
  if(duskLight>0.){
    float glow=duskLight*(1.-alpha);
    vec3 gold=mix(vec3(1.,.675,.145),vec3(1.,.942,.721),ember);
    color=(color*alpha+gold*glow)/max(.0001,glow+alpha);
    alpha+=glow;
  }
  float x=at.x,y=1.-at.y;
  vec2 coord=vec2(x,y);
  float inner=max(inside(coord,titleBox),max(inside(coord,middle),inside(coord,last)));
  // 마지막 글자의 가장자리까지 같은 밝기를 지키고, 상자 바깥 12px에서만 부드럽게 푼다.
  float cover=smoothstep(-12.*css,0.,inner)*hero*title;
  color*=1.-.59*cover;
  alpha*=1.-.23*cover;
  alpha*=mix(1.,safe(coord,hint)*safe(coord,tabs),hero);
  float over=0.;
  for(int i=0;i<10;i++){
    if(float(i)>=maskCount)break;
    over=max(over,1.-safe(coord,masks[i]));
  }
  alpha*=1.-.83*over*maskFade;
  alpha*=(1.-.70*veil)*mix(.12,1.,safe(coord,photo));
  alpha*=1.-mix(.76,.09,mobile)*finale*(1.-dusk)*(1.-smoothstep(.61,.775,length(p)));
  if(call>0.){
    vec2 d=(at-button)*vec2(ratio,1.);
    d.x=max(0.,abs(d.x)-max(0.,buttonSize.x-buttonSize.y));
    float edge=(length(d)-buttonSize.y)/css;
    float halo=call*smoothstep(.0,3.,edge)*(1.-smoothstep(14.,25.,edge));
    alpha+=.32*(1.-alpha)*halo*(1.-exp(-energy));
    alpha*=mix(1.,smoothstep(-2.,.0,edge),call);
  }
  gl_FragColor=vec4(color*alpha,alpha);
}
`

export function galaxy(renderer,mobile) {
  const scene=new Scene(), down=new Scene(), final=new Scene()
  const type=renderer.extensions.has('EXT_color_buffer_float')?HalfFloatType:UnsignedByteType
  const sky=new WebGLRenderTarget(1,1,{type,depthBuffer:false,stencilBuffer:false})
  const mist=new WebGLRenderTarget(1,1,{depthBuffer:false,stencilBuffer:false})
  const u={}
  u.sweep5={value:0}
  for(const name of ['titleBox','middle','last','hint','tabs','photo'])u[name]={value:new Vector4(-2,-2,-1,-1)}
  for(const name of ['clock','intro','breath','selected','age','hero','pointScale','cloudScale','energy',
    'gap','spread','quiet','finale','road','inflow','gold','lap','gain','missing','day','mobile','ratio','height','title','restore','attract','call','row','form','passage','settle','travel','css','sunrise','dawn','dusk','recall','dpr','maskCount','maskFade','veil','automatic','course','leakFlow'])u[name]={value:0}
  for(const name of ['cursor','origin','pixel','button','pointer','buttonSize','focusArc'])u[name]={value:new Vector2()}
  u.masks={value:Array.from({length:10},()=>new Vector4(-2,-2,-1,-1))}
  u.leakFlow.value=1
  let pending=figures()
  u.figures={value:null}
  function prepare(all=false){
    while(pending){
      const result=pending.next()
      if(result.done){
        u.figures.value=result.value
        pending=null
      }
      if(!all)break
    }
  }
  const stars=new ShaderMaterial({vertexShader,fragmentShader,uniforms:u,transparent:true,
    depthWrite:false,depthTest:false,blending:CustomBlending,blendSrc:OneFactor,blendDst:OneFactor})
  const rig=new Points(orbits(mobile),stars)
  rig.frustumCulled=false
  scene.add(rig)
  const plane=new PlaneGeometry(2,2)
  function pass(world,shader,maps) {
    const material=new ShaderMaterial({vertexShader:quad,fragmentShader:shader,
      uniforms:{...u,...maps},depthTest:false,depthWrite:false,blending:NoBlending})
    const mesh=new Mesh(plane,material)
    mesh.frustumCulled=false
    world.add(mesh)
    return material
  }
  const blur=pass(down,collect,{sky:{value:sky.texture}})
  const compose=pass(final,resolve,{sky:{value:sky.texture},mist:{value:mist.texture}})
  // 첫 두 장면의 성능 조절에서는 궤도를 다시 뽑지 않는다. 중심과 여섯 별은 남기고
  // 같은 점군에서 순서를 섞은 표본만 0.8초에 걸쳐 조금씩 덜 그린다.
  let level=0, thinning
  function thin(small,quality) {
    const geo=rig.geometry
    if(!geo.index) {
      const kinds=geo.attributes.look, fixed=[], rest=[]
      let shuffle=137
      for(let i=0;i<kinds.count;i++){
        const kind=kinds.getZ(i)
        if(kind>=4 && kind<=6) fixed.push(i)
        else {
          shuffle=(Math.imul(shuffle,1664525)+1013904223)>>>0
          const j=Math.floor(shuffle/4294967296*(rest.length+1))
          rest.push(i)
          rest[rest.length-1]=rest[j]
          rest[j]=i
        }
      }
      geo.setIndex(fixed.concat(rest))
    }
    const from=Math.min(geo.index.count,geo.drawRange.count)
    const fraction=small?[1,.81,.615]:[1,.75,.5,.306]
    thinning={from,to:Math.round(from*fraction[quality]/fraction[quality-1]),t:0}
    level=quality
  }
  function fade(dt) {
    if(!thinning)return
    const f=thinning, t=f.t=Math.min(1,f.t+dt/.8)
    rig.geometry.setDrawRange(0,Math.round(f.from+(f.to-f.from)*t*t*(3-2*t)))
    if(t===1)thinning=null
  }
  function density(small,quality=level) {
    if(small===mobile&&quality===level)return
    mobile=small
    thinning=null
    level=quality
    rig.geometry.dispose()
    rig.geometry=orbits(mobile,level)
  }
  function resize(w,h) {
    sky.setSize(w,h)
    mist.setSize(mobile?1:Math.ceil(w/4),mobile?1:Math.ceil(h/4))
    u.pixel.value.set(1/w,1/h)
  }
  function start(camera) {
    // 화면과 중간 버퍼는 색 공간이 다르다. 그릴 때와 같은 버퍼를 선택해야
    // three.js가 첫 프레임에서 같은 점군의 셰이더를 다시 만들지 않는다.
    renderer.setRenderTarget(sky)
    renderer.compile(scene,camera)
    renderer.setRenderTarget(mist)
    renderer.compile(down,camera)
    renderer.setRenderTarget(null)
    renderer.compile(final,camera)
  }
  function render(camera){
    // 주소 복원이나 빠른 스크롤로 세 번째 장면부터 여는 경우도 첫 그림을 보장한다.
    if(pending && u.form.value>0)prepare(true)
    renderer.setRenderTarget(sky)
    renderer.render(scene,camera)
    if(!mobile) {
      renderer.setRenderTarget(mist)
      renderer.render(down,camera)
    }
    renderer.setRenderTarget(null)
    renderer.render(final,camera)
  }
  function dispose(){
    pending=null
    u.figures.value?.dispose()
    u.figures.value=null
    sky.dispose()
    mist.dispose()
    stars.dispose()
    blur.dispose()
    compose.dispose()
    plane.dispose()
    rig.geometry.dispose()
  }
  return {rig,u,density,thin,fade,resize,start,render,dispose,prepare,get level(){return thinning?level-1+thinning.t:level}}
}
