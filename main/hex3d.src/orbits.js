import { BufferGeometry, Float32BufferAttribute } from 'three'

// 첫 좌표는 위부터 시계 방향으로 잰 변 번호와 그 위의 거리다. 나머지는 반지름과 깊이다.
// 여섯 층의 실제 빛알을 먼저 놓고, 그 빛에서 나온 꼬리와 번짐은 별도 표본으로 그린다.
export function orbits(mobile,level=0) {
  const pos = [], look = [], life = []
  let seed = 111206
  const rand = () => ((seed = Math.imul(seed,1664525) + 1013904223 | 0) >>> 0) / 4294967296
  const normal = () => (rand()+rand()+rand()+rand()-2)*1.73
  const budgets = mobile ? [2600,2100,1600,1600] : [7200,5400,3600,2200]
  const n = budgets[level]
  const weights = mobile ? [1140,240,520,420,180,100] : [2750,450,1720,1440,540,300]
  const [edge,cluster,inside,streams,heart] = weights.map(x => Math.round(x*n/budgets[0]))
  const far = n-edge-cluster-inside-streams-heart
  const rim=Math.round(edge*2.55), lanes=Math.round(inside*(mobile?5.1:4.7))
  function add(a,r,z,size,power,kind,p=rand(),q=rand(),v=rand(),trail=0) {
    pos.push(a,r,z)
    look.push(size,power,kind,rand())
    life.push(p,q,v,trail)
  }
  for (let k=0;k<6;k++) add(k,1,0,[137,116,150,122,145,126][k],[1.13,1,1.05,.95,1.08,.99][k],4)
  for (let j=0;j<cluster-6;j++) {
    const hot=rand()**1.65
    add(j%6+.079*hot*normal(),1+.041*hot*normal(),.025*normal(),2+rand()**2*3,.22+rand()**2,0)
  }
  // 실은 모서리에서 만나고 변 안쪽에서만 조금씩 비껴간다.
  for(let j=0;j<rim;j++) {
    const a=(j+.96*rand())*6/rim, t=a%1, strand=j%9
    const bow=Math.sin(t*Math.PI), k=Math.floor(a)
    const wind=(strand-4)*.008*(.67+.95*Math.sin(t*6.28+strand+k*.4))-.007
    const r=1+(j%6===0 ? .0019*normal() : bow*wind+normal()*(j%4===0?.041:.0074))
    const power=(.34+rand()*.58)*(.85+.23*Math.cos(15*t+strand+k))
    const u=rand(), size=u<.7?1.4+rand()*1.2:u<.95?2.8+rand()*2:5.5+rand()*2.5
    add(a,r,normal()*.018,size,power,0)
  }
  const rings=mobile?[.145,.213,.304,.416,.552,.705,.862]:[.128,.188,.251,.339,.435,.546,.663,.786,.894]
  for(let j=0;j<lanes;j++){
    const r=rings[j%rings.length], a=rand()*6
    const band=j%rings.length, w=rand()
    const width=(.0055+.009*(.5+.5*Math.sin(4.5*band)))*(.59+w)
    const size=(1.37+rand()**2*2.85)*(.76+.29*r)
    const light=(.34+rand()**1.7*.82)*(.98+.26*Math.sin(2.13*band))*(1.26-.35*r)
    const deck=mobile?(band===0?6+j%2:6-band):Math.min(7,8-band)
    add(a,r+normal()*width,normal()*(.009+.022*w),size,light,7,rand(),rand(),rand(),deck)
  }
  // 각 꼭짓점을 스쳐 들어오는 빛줄기는 연속된 여러 시점의 위치에 점을 찍어 꼬리를 남긴다.
  // 궤도 자체의 호흡·회전은 건드리지 않고 빛알만 흘려보낸다.
  const curveCount=Math.round((mobile?40:102)*n/budgets[0])
  for(let k=0;k<6;k++)for(let i=0;i<curveCount;i++){
    const speed=rand(), p=rand(), q=rand(), v=rand()
    const length=i%4===0? (mobile?18:28) : 1
    for(let j=0;j<length;j++){
      const trail=j/length
      add(k,speed,(p-.5)*.115,j===0?2.2+q*3.4:1.35+q*1.28,
        j===0?.4+q*.69:.51*(1-trail)**1.65,9,p,q,v,trail)
    }
  }
  // 입자 흐름 사이에 실처럼 긴 곡선을 남겨 한 장에서도 방향을 알아볼 수 있게 한다.
  const samples=Math.round((mobile?135:275)*Math.sqrt(n/budgets[0]))
  for(let k=0;k<6;k++)for(let j=0;j<samples;j++)for(let lane=-1;lane<=1;lane++){
    const t=(j+rand())/samples
    add(k,t,0,1.65+rand()*1.8,(lane===0?.54:.26)*(.37+.83*rand()),12,lane,rand(),rand())
  }
  for(let i=0;i<(mobile?62:166);i++){
    const close=rand()>.59
    add(rand()*6,.25+rand()*1.18,close?.21+rand()*.29:-.25-rand()*.56,
      close?3+rand()**2*5.6:7+rand()*17,close?.42+rand()*.83:.052+rand()*.106,close?10:11)
  }
  // 중심의 불씨와 은은한 확산광.
  for(let j=0;j<heart;j++){
    const r=.012+.232*rand()**1.62
    add(rand()*6,r,normal()*(.018+.28*r),rand()<.08?5+rand()*2:1.4+rand()**2*2.8,.245+rand()**2*.63,1)
  }
  add(0,0,0,226,.75,5)
  for(let i=0;i<180;i++)add(i/180*6,.995+normal()*.018,0,48+rand()*40,.039+rand()*.024,6)
  for(let i=0;i<48;i++)add(rand()*6,.44*rand()**1.65,normal()*.05,73+71*rand(),.025+rand()*.037,6)
  // 먼 별, 카메라 앞쪽에서 초점이 흐려지는 먼지, 바깥에서 계속 흘러드는 빛 실.
  for(let i=0;i<far;i++){
    const near=rand()<.08, r=.27+Math.sqrt(rand())*2.15, spike=i%49===0
    add(rand()*6,r,near?.42+rand()*.38:rand()*1.8-1.2,spike?22+rand()*10:near?4+rand()*13:1.3+rand()**4*3.5,near?.03+rand()*.105:.12+rand()*.28,spike?8:2)
  }
  for(let i=0;i<streams;i++){
    const r=rand(),p=rand(),q=rand(),v=rand(), z=.12*normal()
    const a=i%6+normal()*(r<.59?.063:.35)
    const length=i%7===0?16:1
    for(let j=0;j<length;j++){
      const tail=j/length
      add(a,r,z,j===0?1.9+2.7*q:1.45+q*1.85,j===0?.222+q*.6:.27*(1-tail)**1.6,3,p,q,v,tail)
    }
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(pos,3))
  geo.setAttribute('look',new Float32BufferAttribute(look,4))
  geo.setAttribute('life',new Float32BufferAttribute(life,4))
  // 각 조각도 같은 궤도에 있던 점을 쓴다. 새 정점을 만들거나 바꿔 끼우지 않는다.
  const paths=new Float32Array(pos.length/3), ids=[]
  for(let i=0;i<paths.length;i++)if(look[i*4+2]===7)ids.push(i)
  const amount=Math.min(ids.length,mobile?2304:5760)
  for(let j=0;j<amount;j++){
    const i=ids[Math.floor(j*ids.length/amount)]
    paths[i]=(j+.5)/amount
  }
  geo.setAttribute('path',new Float32BufferAttribute(paths,1))
  geo.userData.stars=n+rim-edge+lanes-inside+curveCount*6+(mobile?62:166)
  return geo
}
