import { writeFile } from 'node:fs/promises'
import sharp from 'sharp'
import { withBrowser,dir } from './browser.mjs'
import { stage,grid } from './capture.mjs'

// 바깥에서 흘러드는 가루를 제외하고 위아래 별 중심 간격을 그림 높이의 80%로 맞춘다.
async function trim(img,slot) {
  const {data,info:{width:w,height:h}}=await sharp(img).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const half=.327*h
  function peak(sign) {
    let n=0,sx=0,sy=0
    for(let y=Math.floor(h/2+sign*half-.105*h);y<h/2+sign*half+.105*h;y++) {
      for(let x=Math.floor(.35*w);x<.65*w;x++){
        const i=(y*w+x)*4, a=data[i+3]
        if(a<220)continue
        const power=((a-220)/35)**4
        sx+=(x+.5)*power
        sy+=(y+.5)*power
        n+=power
      }
    }
    return n>.06?[sx/n,sy/n]:null
  }
  let top=peak(-1),bottom=peak(1)
  // 기울어진 새벽 은하는 양 끝 별이 달라도 심지가 빛줄기의 시작점에 놓이게 한다.
  if(slot===4||slot===5) { top=[w/2,h/2-half]; bottom=[w/2,h/2+half] }
  if(!top||!bottom)throw Error('별 중심을 찾지 못한 장면 '+(slot+1))
  const width=Math.round((bottom[1]-top[1])/.8)
  const left=Math.round((top[0]+bottom[0]-width)*.5), y0=Math.round((top[1]+bottom[1]-width)*.5)
  if(left<0||y0<0||left+width>w||y0+width>h)throw Error('별이 잘린 장면 '+(slot+1))
  // 원경의 먼지는 그림 끝에서 투명해져 바탕에 사각 경계가 남지 않는다.
  for(let y=0;y<width;y++)for(let x=0;x<width;x++){
    const t=Math.min(1,Math.min(x,y,width-1-x,width-1-y)/(.077*width))
    const i=((y+y0)*w+x+left)*4+3
    data[i]=Math.round(data[i]*t*t*(3-2*t))
    if(data[i]<3)data[i]=0
  }
  return sharp(data,{raw:{width:w,height:h,channels:4}}).extract({left,top:y0,width,height:width}).png().toBuffer()
}

const first=process.argv.includes('--first')
const pictures=[]
await withBrowser(async browser=>{
  const snap=await stage(browser,1090)
  for(let i=0;i<(first?1:7);i++){
    const src=await snap({s:i===3?2.411:i,scale:i===2?.545:.654})
    const cut=await trim(src,i)
    await writeFile(dir+'full-'+i+'.png',cut)
    const budget=[134,57,54,85,35,22,80][i]*1000
    let size=[940,740,740,840,640,640,820][i], webp
    for(let j=0;j<6;j++){
      const raw=await sharp(cut).resize(size).ensureAlpha().raw().toBuffer()
      // 어두운 광륜에서 미세한 투명도 차이가 남도록 낮은 값에 더 많은 단계를 배분한다.
      const levels=42-j*5
      for(let n=3;n<raw.length;n+=4){
        const v=raw[n]
        const alpha=v<3+j?0:Math.round(255*(Math.round(Math.sqrt(v/255)*levels)/levels)**2)
        const wash=Math.min(1,alpha/188)
        const coral=i===1 && raw[n-3]-raw[n-2]>77 && raw[n-1]>65
        const cool=raw[n-2]-raw[n-3]>10&&i===3
        const day=i===4||i===5
        raw[n-3]=day?148+42*wash:cool?77+67*wash:229+24*wash
        raw[n-2]=day?103+32*wash:cool?191+53*wash:179+59*wash
        raw[n-1]=day?24+12*wash:cool?155+54*wash:77+114*wash
        if(coral){raw[n-3]=217;raw[n-2]=119;raw[n-1]=87}
        if(i===4){
          const core=Math.max(0,(alpha-130)/125)
          raw[n-3]=215+40*wash
          raw[n-2]=134+77*wash+42*core
          raw[n-1]=36+60*wash+140*core
        }
        raw[n]=alpha
      }
      webp=await sharp(raw,{raw:{width:size,height:size,channels:4}})
        .webp({lossless:true,effort:3}).toBuffer()
      if(webp.length<=budget||size===600&&j===5)break
      size=Math.max(600,Math.floor(size*.91))
    }
    pictures.push(webp)
    console.log('장면',i+1,'한 변',size,'바이트',webp.length)
  }
})
const bytes=pictures.reduce((sum,buf)=>sum+buf.length,0)
if(bytes>600000)throw Error('정지 그림이 600 KB를 넘습니다.')
for(const [i,img] of pictures.entries())await writeFile(new URL('../hex-'+(i+1)+'.webp',import.meta.url),img)
console.log('정지 그림 합계',bytes,'바이트')
await grid(pictures,first?1:4,first?600:320,dir+'stills.png')
