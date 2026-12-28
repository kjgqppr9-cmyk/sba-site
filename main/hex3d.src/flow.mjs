import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import sharp from 'sharp'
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
for(const s of [4,4.2,4.5,4.8,5,5.25,5.4,5.55,5.7,5.85,6])sample(s)

await withBrowser(async browser=>{
  const snap=await stage(browser,392)
  const frames=[],detail=[],tiles=[]
  for(const at of path){
    const frame=await snap(at)
    frames.push(frame)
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
  await writeFile(dir+'flow.json',JSON.stringify(detail,null,2))
  console.log('왕복 일치 '+frames.length+'곳, 빛 조각 '+rows.size+'개, 과정 '+lessons.size+'개, 터널 '+tiles.length+'장, 빈 화면 없음')
})
