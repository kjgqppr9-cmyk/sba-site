import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import sharp from 'sharp'
import { Euler, Vector3 } from 'three'
import { withBrowser,dir } from './browser.mjs'
import { stage,grid } from './capture.mjs'

// 시계를 고정하면 차이는 스크롤과 읽는 줄에서만 생긴다.
// 실제 페이지의 위치·배경·글자와 관계없이 같은 좌표가 같은 그림을 만드는지 검사한다.
const path=[]
function sample(s,row=null) {
  const axis=row==null?null:Math.round(row)
  path.push({s,row,axis,scale:.62,time:3000})
}
for(let k=0;k<13;k++)sample(k/6.5)
for(let k=0;k<=10;k++)sample(2,k/2)
for(const s of [2.04,2.12,2.18,2.27,2.35,2.44,2.51,2.57,2.68,2.77,2.86,3])sample(s)
for(let i=-1;i<=8;i++)path.push({s:3,row:null,axis:null,course:i*.5,scale:.62,time:3000})
const first=path.length
for(let k=0;k<40;k++)sample(3.08+k*.84/39)
for(const s of [4,4.2,4.5,4.8,5,5.08,5.2,5.26,5.32,5.38,5.44,5.5,5.56,5.62,5.68,5.78,5.82,5.86,6])sample(s)

// 마지막 글이 들기 직전에 여섯 변이 모두 보이고 중심에 금빛이 남는지 확인한다.
async function checkDusk(frame){
  const {data,info:{width:w,height:h}}=await sharp(frame).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const rim=Array.from({length:6},()=>new Set())
  let gold=0
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4
    if(data[i+3]<95)continue
    const dx=(x+.5-w/2)/h, dy=(h/2-y-.5)/h
    if(dx*dx+dy*dy<.002 && data[i]>data[i+1]+10 && data[i+1]>data[i+2]+35)gold++
    const theta=Math.atan2(dx,dy)*3/Math.PI
    const a=(theta+6)%6
    const d=Math.hypot(dx,dy)*Math.cos((a%1-.5)*Math.PI/3)
    if(d>.266 && d<.307)rim[Math.floor(a)].add(Math.floor(a%1*16))
  }
  assert.ok(gold>20,'저녁의 중심 금빛이 약합니다.')
  assert.ok(rim.every(r=>r.size>=14),'저녁의 여섯 변이 끊겼습니다.')
  console.log('저녁 중심 금빛 '+gold+'픽셀, 변마다 16구간 중 '+rim.map(r=>r.size).join('·')+'구간 확인')
}

// 렌더한 그림에서만 잰다. 궤도 수가 많아도 얇게 흩어져 한 겹처럼 보이는 경우를 잡는다.
async function inspectOrbits(browser) {
  const snap=await stage(browser,820)
  const scale=.59
  const plane=new Vector3(),rad=Math.PI/180
  async function frame(s,rotation,zoom=1) {
    const pic=await snap({s,scale})
    const {data,info:{width:w,height:h}}=await sharp(pic).ensureAlpha().extractChannel(3).raw().toBuffer({resolveWithObject:true})
    const rot=new Euler(...rotation.map(x=>x*rad),'YXZ')
    const at=(x,y)=>{
      plane.set(x,y,0).multiplyScalar(zoom).applyEuler(rot)
      const size=2.5*scale/(5-plane.z)
      const i=Math.floor(w*(.5+size*plane.x)), j=Math.floor(h*(.5-size*plane.y))
      return data[j*w+i]/255
    }
    return {at,total:data.reduce((a,n)=>a+n,0)}
  }
  const start=await frame(0,[-12,-14,0])
  const gap=await frame(1,[8,18,-12])
  const end=await frame(6,[-4,0,0],1.12)
  const sectors=Array.from({length:6},(_,k)=>{
    let total=0
    for(let j=-.34;j<.34;j+=.006){
      const a=(k+j)*Math.PI/3
      for(let r=.21;r<.73;r+=.003)total+=gap.at(r*Math.sin(a),r*Math.cos(a))
    }
    return total
  })
  const missing=5*sectors[4]/sectors.reduce((a,x,k)=>k===4?a:a+x,0)
  // 각 변의 양 끝은 큰 별이 있어 제외한다. 궤도 위와 양옆 틈의 불투명도를 같은 표본 수로 비교한다.
  function lane(r) {
    let total=0
    for(let k=0;k<6;k++){
      const a=k*Math.PI/3,b=(k+1)*Math.PI/3
      for(let t=.045;t<.96;t+=.004){
        const x=Math.sin(a)*(1-t)+Math.sin(b)*t
        const y=Math.cos(a)*(1-t)+Math.cos(b)*t
        for(let d=-.012;d<=.012;d+=.002)total+=end.at(x*(r+d),y*(r+d))
      }
    }
    return total
  }
  const between=[.811,.88,.96,1.06,1.18,1.31,1.44].map(lane)
  const peaks=[.84,.92,1,1.12,1.24,1.38].map((r,k)=>lane(r)/Math.max(between[k],between[k+1]))
  assert.ok(missing<.32,'장면 2의 안쪽 궤도가 빈자리를 메웠습니다.')
  assert.ok(peaks.every(x=>x>1.5),'장면 7의 바깥 여섯 겹이 서로 구분되지 않습니다.')
  assert.ok(end.total>1.3*start.total,'마지막 은하가 첫 은하보다 두드러지지 않습니다.')
  console.log('고정 크기에서 빈 쪽/나머지 평균 '+(missing*100).toFixed(1)+'%, 마지막 여섯 겹/옆 틈 '+peaks.map(x=>x.toFixed(2)).join('·')+'배, 불투명도 합계 첫 장면 대비 '+(end.total/start.total).toFixed(2)+'배')
}

await withBrowser(async browser=>{
  const snap=await stage(browser,392)
  const frames=[],detail=[],tiles=[]
  for(const at of path){
    const frame=await snap(at)
    frames.push(frame)
    if(at.s===5.5)await checkDusk(frame)
    const alpha=await sharp(frame).ensureAlpha().extractChannel(3).raw().toBuffer()
    const pixels=alpha.reduce((n,v)=>n+(v>10),0)
    assert.ok(pixels>100,'빛알이 보이지 않는 구간 '+JSON.stringify(at))
    if(frames.length>first&&frames.length<=first+40) {
      const x=Math.max(0,Math.min(1,(at.s-3.36)/.3)), t=x*x*(3-2*x)
      const background={r:11+231*t,g:36+204*t,b:26+209*t}
      tiles.push(await sharp(frame).flatten({background}).png().toBuffer())
    }
    detail.push({...at,pixels})
  }
  // 순서만 거꾸로 바꾼다. 중간 상태를 다시 정하거나 새 WebGL 장면을 만들지 않는다.
  for(let i=path.length-1;i>=0;i--){
    const backward=await snap(path[i])
    if(!backward.equals(frames[i])){
      const a=await sharp(frames[i]).raw().toBuffer(), b=await sharp(backward).raw().toBuffer()
      assert.ok(a.equals(b),'되감은 그림이 다른 구간 '+JSON.stringify(path[i]))
    }
  }
  const rows=new Set(frames.filter((_,i)=>path[i].s===2 && Number.isInteger(path[i].row)).map(x=>x.toString('base64')))
  assert.equal(rows.size,6,'여섯 줄 가운데 중복된 그림이 있습니다.')
  const lessons=new Set(frames.filter((_,i)=>path[i].course!=null&&path[i].course<4&&
    Number.isInteger(path[i].course)).map(x=>x.toString('base64')))
  assert.equal(lessons.size,4,'과정 네 줄 가운데 중복된 그림이 있습니다.')
  await grid(tiles,8,152,dir+'passage.png')
  await inspectOrbits(browser)
  await writeFile(dir+'flow.json',JSON.stringify(detail,null,2))
  console.log('왕복 일치 '+frames.length+'곳, 빛 조각 '+rows.size+'개, 과정 '+lessons.size+'개, 터널 '+tiles.length+'장, 빈 화면 없음')
})
