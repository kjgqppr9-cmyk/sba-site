import { demo } from './browser.mjs'
import sharp from 'sharp'

// 시험 탭에서 배포용 WebGL 묶음의 응집이 끝난 뒤 투명한 프레임을 저장한다.
export async function stage(browser,size) {
  const page = await browser.newPage({viewport:{width:size,height:size},reducedMotion:'no-preference'})
  page.on('pageerror',e => console.error(e.message))
  await page.goto(demo)
  await page.waitForFunction(() => document.body.dataset.mode)
  await page.evaluate(() => {
    api.destroy()
    document.body.innerHTML='<canvas style="width:100vw;height:100vh"></canvas>'
    const canvas = document.querySelector('canvas')
    const frames = new Map()
    let id = 0
    window.requestAnimationFrame = f => (frames.set(++id,f),id)
    window.cancelAnimationFrame = i => frames.delete(i)
    canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true})
    const scene = window.SBAHex.mount(canvas,{
      onReady:() => { window.primed = true },
      onFail:e => { window.failed = e.message }
    })
    // 캡처는 시계를 0에 고정한다. 병렬 컴파일을 마칠 때까지 그리기만 다시 요청한다.
    window.prime = () => {
      if (window.failed) throw Error(window.failed)
      const callbacks = [...frames.values()]
      frames.clear()
      for (const f of callbacks) f(0)
      return !!window.primed
    }
    window.snapshot = ({s,scale,time=2650,axis=null,row=null,course=null}) => {
      scene.setScene(s)
      scene.setAxis(axis)
      scene.setRow(row)
      scene.setCourse(course)
      scene.setTheme(s >= 3.55 && s < 5.55 ? 'light' : 'dark')
      scene.setAnchor({x:.5,y:.5,scale})
      const callbacks = [...frames.values()]
      frames.clear()
      if (!callbacks.length) throw Error(window.failed || '장면이 준비되지 않았습니다.')
      for (const f of callbacks) f(time)
      return canvas.toDataURL('image/png').split(',')[1]
    }
  })
  await page.waitForFunction(() => window.prime(),null,{polling:16,timeout:8000})
  return async args => Buffer.from(await page.evaluate(args => snapshot(args),args),'base64')
}

export async function grid(pics,columns,size,path) {
  const tiles = await Promise.all(pics.map(async (src,i) => ({
    input:await sharp(src).resize(size).png().toBuffer(),
    left:(i%columns)*size,top:Math.floor(i/columns)*size
  })))
  await sharp({create:{width:size*columns,height:size*Math.ceil(pics.length/columns),channels:3,background:'#07140f'}}).composite(tiles).png().toFile(path)
}
