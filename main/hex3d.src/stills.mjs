import { writeFile } from 'node:fs/promises'
import sharp from 'sharp'
import { withBrowser,dir } from './browser.mjs'
import { stage,grid } from './capture.mjs'

// 그림자보다 불투명한 부분만 재서 금속의 중심을 잡는다.
async function bounds(image) {
  const { data,info:{width,height} } = await sharp(image).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  let xmin = width, xmax = -1, ymin = height, ymax = -1
  for (let y=0;y<height;y++) {
    for (let x=0;x<width;x++) {
      if (data[(y*width+x)*4+3] < 128) continue
      xmin = Math.min(xmin,x)
      xmax = Math.max(xmax,x)
      ymin = Math.min(ymin,y)
      ymax = Math.max(ymax,y)
    }
  }
  if (xmax <= xmin || ymax <= ymin || !xmin || !ymin || xmax === width-1 || ymax === height-1) throw Error('형상이 잘렸거나 비었습니다.')
  return {x:(xmin+xmax+1)/2,y:(ymin+ymax+1)/2,h:ymax-ymin+1}
}

const pictures = []
await withBrowser(async browser => {
  const snap = await stage(browser,1370)
  for (let s=0;s<7;s++) {
    // AI 조각은 맞물리기 직전, 두 이음새와 결이 함께 보이는 순간을 고른다.
    const img = await snap({s:s === 3 ? 2.736 : s,scale:s === 2 ? .55 : .68})
    const {x,y,h} = await bounds(img)
    const n = Math.round(h / .8)
    const size = [1200,960,1060,1100,720,920,1120][s]
    const cut = await sharp(img)
      .extract({left:Math.round(x-n/2),top:Math.round(y-n/2),width:n,height:n})
      .resize(size).png().toBuffer()
    const budget = [135,73,82,97,40,67,94][s] * 1000
    let webp
    for (let quality = s === 0 ? 88 : 85; quality >= 69; quality -= 3) {
      webp = await sharp(cut).webp({quality, effort:6, alphaQuality:95, smartSubsample:true}).toBuffer()
      if (webp.length <= budget) break
    }
    const after = await bounds(webp)
    if (Math.abs(after.h-size*.80)>2 || Math.abs(after.x-size/2)>1.5 || Math.abs(after.y-size/2)>1.5) throw Error('정지 그림의 중심이나 높이를 확인하세요.')
    pictures.push(webp)
    console.log('장면',s+1, '한 변',size, '중심',after.x,after.y, '높이',after.h,'바이트',webp.length)
  }
})
const bytes = pictures.reduce((sum,buf) => sum+buf.length,0)
if (bytes > 600000) throw Error('정지 그림이 600 KB를 넘습니다.')
for (const [i,picture] of pictures.entries()) await writeFile(new URL('../hex-' + (i+1) + '.webp',import.meta.url),picture)
console.log('정지 그림 합계',bytes,'바이트')
await grid(pictures,4,320,dir+'stills.png')
