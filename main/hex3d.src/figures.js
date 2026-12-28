import { DataTexture, FloatType, RGBAFormat, NearestFilter } from 'three'

const tau = Math.PI*2
const {sin,cos,sqrt,abs,min,max}=Math
const clamp=x=>min(1,max(0,x))
const lerp=(a,b,t)=>a+(b-a)*t
const between=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)]
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])

// 능선은 길이에 비례해 고르게, 평면은 삼각형 안에 면적이 고르게 되도록 뽑는다.
function line(path,t) {
  let length=0
  for(let j=1;j<path.length;j++)length+=distance(path[j-1],path[j])
  let at=t*length
  for(let j=1;j<path.length;j++){
    const span=distance(path[j-1],path[j])
    if(at<=span)return between(path[j-1],path[j],at/span)
    at-=span
  }
  return path[path.length-1]
}
function triangle(a,b,c,u,v) {
  return between(a,between(b,c,v),sqrt(u))
}

// 네 번째 값은 부품 번호 × 4 + 밝기 단계(표면, 능선, 강조선)다.
function heart(t,u,v,w) {
  if(t<.185){
    const beats=[[-.646,.024,.23],[-.317,.024,.276],[-.255,.104,.286],[-.178,-.055,.29],[-.042,.242,.3],[.034,-.202,.3],[.106,.057,.298],[.168,.016,.29],[.34,.022,.27],[.63,.025,.235]]
    return [...line(beats,u),6]
  }
  const a=tau*u
  const x=.622*sin(a)**3, y=.0376*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))+.085
  const edge=t<.55, back=t>.88
  const depth=edge?(v-.5)*.26:(back?-1:1)*sqrt(v)
  const radius=sqrt(max(0,1-depth*depth))
  return [x*radius,y*radius,.24*depth,edge?1:0]
}

function gears(t,u,v,w){
  const small=t>.607, teeth=small?8:12, pitch=small?.241:.361
  const cx=small?.304:-.235, cy=small?.162:-.108
  const angle=Math.atan2(.270,.539)+tau*(u+(small?.5/teeth:0))
  const flat=abs((u*teeth+.5)%1-.5)
  const outer=pitch+.031-.063*clamp((flat-.165)/.145)
  const inner=small?.082:.129
  let r,z,glow=1
  if(v<.44) {r=outer; z=v<.31?.091:(v-.31)/.13*.18-.09}
  else if(v<.604){r=inner;z=v<.57?.091:-.089}
  else if(v<.672){r=inner+.041;z=.091}
  else {r=lerp(inner,outer,(v-.672)/.328);z=w<.16?-.09:.089;glow=0}
  return [cx+r*cos(angle),cy+r*sin(angle),z,(small?8:4)+glow]
}

function mountain(t,u,v,w){
  const top=[.093,.205,0], pole=[.093,.66,0], end=[.45,.568,.011], hem=[.093,.456,0]
  if(t<.086)return [...between(top,pole,u),2]
  if(t<.258)return [...(t<.37*.48?line([pole,end,hem,pole],u):triangle(pole,end,hem,u,v)),t<.178?6:5]
  const side=t<.462
  const peak=side?[-.31,.038,-.115]:top
  const base=side?[[-.69,-.385,-.049],[-.35,-.365,.095],[-.061,-.386,-.04],[-.34,-.35,-.32]]:
    [[-.414,-.394,.031],[.011,-.448,.31],[.67,-.395,.045],[.148,-.318,-.30]]
  const k=Math.floor(u*4), l=(k+1)%4
  if(v<.27)return [...between(peak,base[k],w),k===3?0:1]
  if(v<.49)return [...between(base[k],base[l],w),1]
  if(v<.60&&!side){
    const ridge=[[-.108,-.038,.021],[-.046,.012,.075],[.039,-.081,.15],[.146,.002,.092],[.237,-.047,.065],[.295,-.001,.042]]
    return [...line(ridge,w),2]
  }
  return [...triangle(peak,base[k],base[l],u*4-k,w),0]
}

function people(t,u,v,w){
  if(t<.152){
    const a=tau*u, ring=Math.floor(v*3)
    return [(.633+.034*ring)*cos(a),-.18+(.19+.034*ring)*sin(a),
      .37*sin(a),4*(ring+1)+1]
  }
  const group=t<.39?-1:t<.762?0:1, f=group===0?1:.79
  const x=.414*group, y=group===0?.045:-.067, z=group===0?.148:-.149
  const a=tau*u
  if(v<.383) {
    const k=w<.47?(v-.19)*.71:v/.383*2-1, r=sqrt(max(0,1-k*k))*.137*f
    return [x+r*cos(a),y+(.233*f)+r*sin(a),z+k*.137*f,w<.47?1:0]
  }
  const rim=v<.671, depth=rim?(w-.5)*.14:w*2-1
  let x1,y1,z1
  if(rim||v<.892){
    const r=rim?1:sqrt(max(0,1-depth*depth))
    x1=.24*cos(a)*r
    y1=-.22+.242*sin(a)*(sin(a)<0?.26:1)*r
    z1=.12*depth
  }else{
    x1=(u-.5)*.45
    y1=-.042-.205*w
    z1=.1*sqrt(max(0,1-(x1/.24)**2))
  }
  return [x+f*x1,y+f*y1,z+z1,rim?1:0]
}

function horn(t,u,v,w){
  const angle=tau*u
  if(t<.26){
    const ring=Math.floor(t/.26*3)
    const radius=.327+.116*ring, a=(u-.5)*1.56
    return [.047+radius*cos(a),radius*sin(a),.018,4*(ring+1)+1]
  }
  if(t<.427){
    const corners=[[-.441,-.081,.048],[-.321,-.09,.048],[-.279,-.39,.048],[-.409,-.39,.048],[-.441,-.081,.048]]
    if(v<.69)return [...line(corners,u),1]
    return [-.427+.118*u+.031*w,-.092-.29*w,(v-.86)*.25,0]
  }
  if(t<.516)return [-.582+.154*v,.115*cos(angle),.115*sin(angle),v<.21?1:0]
  let x,r,level=0
  if(t<.704){x=.094+.027*v;r=.291+.009*w;level=1}
  else if(t<.792){x=-.44+.019*v;r=.109;level=1}
  else {
    x=-.438+.542*v
    r=.106+.187*v**1.38
    if(w<.45)return [x,(u>.5?1:-1)*r,(w-.225)*.08,1]
  }
  return [x,r*cos(angle),r*sin(angle),level]
}

function coins(t,u,v,w) {
  const j=t<.225?0:t<.56?1:2
  const height=3+2*j, stacked=Math.min(height-1,Math.floor(v*(height+.64)))
  const top=stacked===height-1
  const a=tau*u, x=.391*(j-1), y=-.359+.104*stacked, part=top?(j+1)*4:0
  const r=top&&w<.22?.164*sqrt(w/.22):.166
  const surface=(w<.7||w>.964)
  const h=w>.964?-.036:surface?.041:lerp(-.035,.037,(w-.7)/.264)
  return [x+cos(a)*r,y+h,r*sin(a),part+(surface?(w<.22?0:1):0)]
}

// 색인 순서가 이웃한 점끼리 이어지도록 x·y 비트를 교차해 정렬한다.
function order(x,y){
  const a=Math.round(clamp(.5+x*.65)*1023),b=Math.round(clamp(.5+y*.65)*1023)
  let key=0
  for(let j=0;j<10;j++)key|=((a>>j&1)|((b>>j&1)<<1))<<(2*j)
  return key
}

export function figures() {
  const count=2400
  const data=new Float32Array(count*6*4)
  let seed=3075
  function rand(){ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296 }
  const shapes=[heart,gears,mountain,people,horn,coins]
  shapes.forEach((sample,row)=>{
    const samples=[]
    for(let i=0;i<count;i++){
      const pt=sample((i+rand())/count,rand(),rand(),rand())
      samples.push({pt,order:order(pt[0],pt[1])})
    }
    samples.sort((a,b)=>a.order-b.order)
    samples.forEach(({pt},i)=>data.set(pt,(count*row+i)*4))
  })
  const texture=new DataTexture(data,count,6,RGBAFormat,FloatType)
  texture.minFilter=texture.magFilter=NearestFilter
  texture.needsUpdate=true
  return texture
}
