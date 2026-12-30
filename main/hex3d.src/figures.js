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
// 같은 각도마다 찍으면 오목한 부분과 끝 한 점에 몰린다. 윤곽 길이를 기준으로 다시 나눈다.
const heartCurve=(()=>{
  const points=[], arcs=[0]
  for (let i=0;i<=512;i++){
    const a=i*tau/512
    points.push([.627*sin(a)**3,.038*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))+.075,0])
    if(i)arcs.push(arcs[i-1]+distance(points[i-1],points[i]))
  }
  return u=>{
    const d=u*arcs[512]
    let j=0
    for(let k=256;k>0;k>>=1)if(arcs[j+k]<d)j+=k
    return between(points[j],points[j+1],(d-arcs[j])/(arcs[j+1]-arcs[j]))
  }
})()
function heart(t,u,v,w) {
  if(t<.126){
    const beats=[[-.681,.009,.23],[-.348,.015,.304],[-.276,.101,.32],[-.18,-.042,.332],[-.054,.236,.343],[.038,-.224,.346],[.116,.056,.34],[.184,.017,.326],[.35,.014,.31],[.673,.012,.223]]
    return [...line(beats,u),6.5]
  }
  const [x,y]=heartCurve(u)
  const rim=t<.324
  const r=rim?1-.012*v:sqrt(v)
  const depth=sqrt(max(0,1-r*r))*(w>.76?-1:1)
  const z=rim?(w-.5)*.101:.25*depth+.081*abs(x)*r
  const light=clamp(.51+.32*y-.34*x+.24*depth)
  return [x*r,y*r,z,rim?1.33:.15+light*.85]
}

function gears(t,u,v,w){
  const small=t>.595, teeth=small?8:12, pitch=small?.241:.361
  const cx=small?.304:-.235, cy=small?.162:-.108
  const angle=Math.atan2(.270,.539)+tau*(u+(small?.5/teeth:0))
  const flat=abs((u*teeth+.5)%1-.5)
  const outer=pitch+.032-.069*clamp((flat-.167)/.138)
  const inner=small?.075:.115
  let r,z,glow
  if(v<.18) {r=outer; z=.094; glow=1.65}
  else if(v<.36){r=outer;z=w*.192-.098;glow=.5}
  else if(v<.445){r=inner;z=w<.65?.101:-.09;glow=1.23}
  else if(v<.53){r=inner+.045;z=.105;glow=1.34}
  else {
    const f=(v-.53)/.47
    r=sqrt(inner*inner+(outer*outer-inner*inner)*f)
    const bevel=r<inner+.05||outer-r<.034
    z=w<.155?-.097:bevel?.105:.079
    glow=bevel?1.13:.26+.47*abs(cos(angle*3.))
  }
  return [cx+r*cos(angle),cy+r*sin(angle),z,(small?8:4)+glow]
}

function mountain(t,u,v,w){
  const top=[.085,.223,.052], pole=[.085,.678,.052], end=[.471,.572,.062], hem=[.085,.462,.052]
  if(t<.047)return [...between(top,pole,u),2.3]
  if(t<.191)return [...(t<.083?line([pole,end,hem,pole],u):triangle(pole,end,hem,u,v)),t<.083?5.8:4.94]
  const side=t<.387
  const peak=side?[-.336,.064,-.147]:top
  const base=side?[[-.673,-.38,-.082],[-.377,-.429,.125],[-.037,-.381,-.093],[-.314,-.347,-.329]]:
    [[-.43,-.402,-.023],[.015,-.453,.362],[.646,-.382,-.03],[.125,-.372,-.36]]
  // 빛이 모이는 능선과 면을 같은 비율로 꺾어서 눈이 덮인 봉우리를 만든다.
  const ridge=x=>{
    const t=clamp((peak[1]-x[1])/(peak[1]+.39))
    const edge=sin(t*Math.PI)
    x[0]+=edge*(.023*sin(t*25)+.012*sin(t*42)+.009*sin(t*81))
    x[1]+=edge*.011*sin(17*x[0]+7*t)
    return x
  }
  const k=u<.37?0:u<.75?1:u<.87?2:3, l=(k+1)%4
  const split=[0,.37,.75,.87,1], f=(u-split[k])/(split[k+1]-split[k])
  if(v<.094)return [...ridge(between(peak,base[k],w)),k===1?1.9:1.24]
  if(v<.165)return [...between(base[k],base[l],w),.93]
  const h=sqrt((v-.165)/.835)
  const pt=between(peak,between(base[k],base[l],w),h)
  const snow=h<(side?.225:.34)+.09*sin(12*w+2.8*k)+.05*cos(24*w)
  const facet=(k===0?.93:k===1?.41:.19)*(.78+.36*f)
  pt[2]+=.027*h*(1-h)*sin(53*w)
  return [...ridge(pt),snow?1.96:facet*(1.09-.42*h)]
}

function people(t,u,v,w){
  if(t<.096){
    const ring=Math.floor(v*3)
    const lift=sin(Math.PI*u)
    if(ring===2)return [lerp(-.467,.467,u),-.253-.167*lift,.07+.23*lift,12.83]
    const side=ring===0?-1:1
    return [side*(.409-.395*u),-.083+.113*lift+.048*u,.071+.16*u,4*(ring+1)+1.07]
  }
  const group=t<.356?-1:t<.746?0:1, f=group===0?1:.787
  const x=.425*group, y=group===0?.043:-.052, z=group===0?.145:-.075
  const a=tau*u
  if(v<.377) {
    const edge=w<.20
    const k=edge?(v-.19)*.34:(w-.2)*2.5-1, r=sqrt(max(0,1-k*k))*.141*f
    return [x+r*cos(a),y+(.229*f)+r*sin(a),z+k*.141*f,edge?1.05:.64+.29*sin(a)+.27*k]
  }
  const edge=v<.485, radius=edge?1:sqrt((v-.485)/.515)
  const h=sin(a)
  const depth=(w<.19?-1:1)*sqrt(max(0,1-radius*radius))
  const x1=.238*cos(a)*radius
  const y1=-.217+.242*h*(h<0?.38:1)*radius
  return [x+f*x1,y+f*y1,z+f*.171*depth,edge?1.25:.45+.26*h+.25*depth]
}

function horn(t,u,v,w){
  const angle=tau*u
  if(t<.164){
    const ring=Math.floor(t/.164*3)
    const radius=.327+.116*ring, a=(u-.5)*1.56
    return [.047+radius*cos(a),radius*sin(a),.018,4*(ring+1)+1.3]
  }
  if(t<.31){
    const corners=[[-.441,-.081,.048],[-.321,-.09,.048],[-.279,-.39,.048],[-.409,-.39,.048],[-.441,-.081,.048]]
    if(v<.301)return [...line(corners,u),1.52]
    return [-.441+.12*u+.035*w,-.092-.29*w,(v-.55)*.192,.69]
  }
  if(t<.404)return [-.582+.154*v,.115*cos(angle),.115*sin(angle),v<.15?1.26:.21]
  let x,r,level
  if(t<.532){x=.094+.032*v;r=.291+.011*w;level=1.54}
  else if(t<.59){x=-.44+.019*v;r=.109;level=1.14}
  else {
    x=-.438+.542*v
    r=.106+.187*v**1.38
    if(w<.119)return [x,(u>.5?1:-1)*r,(w-.225)*.08,1.4]
    level=.39+.43*sin(angle)+.28*cos(angle)+.27*v
  }
  return [x,r*cos(angle),r*sin(angle),max(.12,level)]
}

function coins(t,u,v,w) {
  const j=t<.22?0:t<.56?1:2
  const height=3+2*j, stacked=min(height-1,Math.floor(v*(height+.64)))
  const top=stacked===height-1
  const a=tau*u, x=.386*(j-1), y=-.373+.115*stacked, part=top?(j+1)*4:0
  const f=top?.491:.015
  const face=w<f
  const rim=!face && w<f+.293
  const radius=face?.165*sqrt(w/f):.166
  const h=face||rim?.046:-.029+.061*(w-f-.293)/(.707-f)
  const groove=.165+.225*abs(cos(a*21.))+.139*sin(a)
  return [x+cos(a)*radius,y+h,radius*sin(a),part+(rim?1.83:face?1.54:groove)]
}

// 색인 순서가 이웃한 점끼리 이어지도록 x·y 비트를 교차해 정렬한다.
function order(x,y){
  const a=Math.round(clamp(.5+x*.65)*1023),b=Math.round(clamp(.5+y*.65)*1023)
  let key=0
  for(let j=0;j<10;j++)key|=((a>>j&1)|((b>>j&1)<<1))<<(2*j)
  return key
}

// 여섯 표면은 첫 장면에 쓰지 않으므로 한 종류를 다시 네 번으로 나눠 만든다.
export function* figures() {
  const count=5760
  const data=new Float32Array(count*6*4)
  let seed=3075
  function rand(){ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296 }
  const shapes=[heart,gears,mountain,people,horn,coins]
  for(let row=0;row<shapes.length;row++){
    const sample=shapes[row], samples=[]
    for(let i=0;i<count;i++){
      const pt=sample((i+rand())/count,rand(),rand(),rand())
      samples.push({pt,order:order(pt[0],pt[1])})
      if((i+1)%(count/4)===0 && i+1<count)yield
    }
    samples.sort((a,b)=>a.order-b.order)
    samples.forEach(({pt},i)=>data.set(pt,(count*row+i)*4))
    if(row+1<shapes.length)yield
  }
  const texture=new DataTexture(data,count/3,18,RGBAFormat,FloatType)
  texture.minFilter=texture.magFilter=NearestFilter
  texture.needsUpdate=true
  return texture
}
