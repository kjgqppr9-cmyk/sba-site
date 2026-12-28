import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { withBrowser, demo, dir } from './browser.mjs'
import { Group, Mesh } from 'three'
import { metal, shadow } from './studio.js'
import { hub } from './core.js'
import { pose } from './motion.js'

const results = {}, problems = []
const check = (ok,desc) => {
  if (!ok) problems.push(desc)
  console.log(ok ? '통과' : '실패',desc)
}
const delay = ms => new Promise(r => setTimeout(r,ms))
const intervals = (samples) => samples.slice(1).map((x,i) => x - samples[i])
function stats(data) {
  const a = data.filter(x => Number.isFinite(x)).sort((x,y) => x-y)
  const f = x => +x.toFixed(3)
  return a.length ? {표본:a.length, 평균:f(a.reduce((x,y)=>x+y,0)/a.length), 중앙값:f(a[Math.floor(a.length*.5)]),상위95:f(a[Math.ceil(a.length*.95)-1])} : '못 쟀음'
}

// 조립 구간을 작은 휠 이동으로 되짚어도 이음매가 두 번 번쩍이지 않아야 한다.
function assembly(mobile) {
  const state = {mobile, axis:null, light:0}, rig = new Group(), core = hub()
  const pieces = Array.from({length:6},(_,i)=>new Mesh(undefined,metal(null,null,i)))
  const shade = new Mesh(undefined,shadow()), ai = pieces[4]
  const mode = mobile ? '휴대폰' : 'PC'
  function step(s,seconds=0) {
    state.s = s
    pose(state,seconds,{pitch:0,yaw:0},rig,pieces,core,shade,1/60)
  }
  step(2)
  check(pieces.every(p=>p.visible && p.position.length()>.26),mode+' 여섯 조각 펼침')
  step(2.32)
  check(!ai.visible && pieces.filter(p=>p.visible && p.position.length()===0).length===5,mode+' 다섯 조각이 먼저 모이고 한 자리 비움')
  let reach = Infinity, steady = true
  for (let i=0;i<33;i++) {
    step(2.51+i*.01)
    const d = ai.position.length()
    if (!ai.visible || d > reach + .00001 || ai.material.uniforms.mint.value < .70) steady = false
    reach = d
  }
  step(2.84)
  check(steady && ai.position.length()<.00001 && !state.flash,mode+' 민트 조각이 튀지 않고 맞물림')
  let once = true
  for (const s of [2.91,2.82,2.85,...Array(30).fill(3)]) {
    const phase = state.flash
    step(s)
    if (state.flash <= phase && phase < 1) once = false
  }
  check(once && state.flash===1,mode+' 결합 뒤 이음매 빛 한 번')
  step(4)
  const anchor = [rig.rotation.x,rig.rotation.y,rig.rotation.z,rig.position.y]
  step(4,2)
  check(anchor.join()===[rig.rotation.x,rig.rotation.y,rig.rotation.z,rig.position.y].join(),mode+' 갈래선에 닿는 꼭짓점 고정')
}
assembly(false)
assembly(true)

// 이 탭에서 실제로 그린 프레임만 센다. 자바스크립트 소요 시간과 GPU 쿼리는 따로 잰다.
function measure() {
  const report = window.metrics = { clears:0, frames:[], cpu:[], gpu:[], rotation:[], ready:0 }
  const start = performance.now()
  const raf = window.requestAnimationFrame.bind(window)
  let gl, ext, query
  const pending = []
  const prototype = WebGL2RenderingContext.prototype
  const oldClear = prototype.clear, oldUniform = prototype.uniformMatrix4fv, oldLocation = prototype.getUniformLocation
  const locations = new WeakSet()
  prototype.getUniformLocation = function(program,name) {
    const slot = oldLocation.call(this,program,name)
    if (slot && name === 'modelViewMatrix') locations.add(slot)
    return slot
  }
  prototype.uniformMatrix4fv = function(slot,transpose,matrix,...args) {
    if (locations.has(slot) && report.rotation.length < 48) report.rotation.push(...matrix)
    return oldUniform.call(this,slot,transpose,matrix,...args)
  }
  prototype.clear = function(mask) {
    report.clears++
    report.rotation.length = 0
    if (!gl) {
      gl = this
      const detail = gl.getExtension('WEBGL_debug_renderer_info')
      report.device = detail && gl.getParameter(detail.UNMASKED_RENDERER_WEBGL)
      ext = gl.getExtension('EXT_disjoint_timer_query_webgl2')
    }
    if (ext && !query && report.timing) {
      query = gl.createQuery()
      gl.beginQuery(ext.TIME_ELAPSED_EXT,query)
    }
    return oldClear.call(this,mask)
  }
  window.requestAnimationFrame = callback => raf(now => {
    const before = report.clears
    const t = performance.now()
    callback(now)
    const cpu = performance.now()-t
    if (before === report.clears) return
    if (!report.ready) report.ready = performance.now() - start
    if (report.timing) {
      report.frames.push(now)
      report.cpu.push(cpu)
      if (query) {
        gl.endQuery(ext.TIME_ELAPSED_EXT)
        pending.push(query)
        query = null
        while (pending.length && gl.getQueryParameter(pending[0],gl.QUERY_RESULT_AVAILABLE)) {
          const q = pending.shift()
          if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) report.gpu.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6)
          gl.deleteQuery(q)
        }
      }
    }
  })
}
async function open(browser,w,h,mobile,mode='3d') {
  const page = await browser.newPage({
    viewport:{width:w,height:h},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?3:1,
    reducedMotion:mode === 'reduce' ? 'reduce' : 'no-preference'
  })
  page.on('pageerror',e => problems.push(e.message))
  page.on('console',msg => { if(msg.type() === 'error') problems.push(msg.text()) })
  await page.addInitScript(measure)
  if (mode === 'weak') await page.addInitScript(() => Object.defineProperty(navigator,'deviceMemory',{value:2}))
  if (mode === 'nogl') await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function(type,...args) {
      return type === 'webgl2' ? null : get.call(this,type,...args)
    }
  })
  await page.goto(demo)
  await page.waitForFunction(() => !!document.body.dataset.mode,null,{timeout:7000})
  const actual = await page.evaluate(() => document.body.dataset.mode)
  assert.equal(actual,mode === '3d' ? '3d' : 'still',await page.locator('#status').textContent())
  return page
}
async function frameCost(page,title,x,y,scale) {
  await page.evaluate(({x,y,scale}) => api.setAnchor({x,y,scale}),{x,y,scale})
  await delay(330)
  await page.evaluate(() => {metrics.timing = true})
  await page.waitForFunction(() => metrics.frames.length >= 101,null,{timeout:12000})
  const m = await page.evaluate(() => {
    metrics.timing = false
    return {...metrics,px:[cv.width,cv.height],box:[cv.clientWidth,cv.clientHeight],hidden:document.hidden}
  })
  results[title] = {
    그래픽:m.device, 캔버스:m.box, 높이비율:scale, 버퍼:m.px, 숨김:m.hidden, 첫그리기시각ms:+m.ready.toFixed(2),
    프레임간격ms:stats(intervals(m.frames)),자바스크립트ms:stats(m.cpu),그래픽처리ms:stats(m.gpu)
  }
  console.log(title, JSON.stringify(results[title]))
  check(m.frames.length>=101 && !m.hidden && m.frames[100]>m.frames[0], title+' 실제 그리기 100프레임 이상')
}
async function verifyIdle(page,why) {
  await delay(100)
  const count = await page.evaluate(()=>metrics.clears)
  await delay(160)
  check(count === await page.evaluate(()=>metrics.clears),why+'에 그리기 정지')
}
async function verifyRunning(page,why) {
  const count = await page.evaluate(()=>metrics.clears)
  await delay(170)
  check(count + 2 < await page.evaluate(()=>metrics.clears),why+'에 그리기 재개')
}
async function pick(page,x,y,r,mobile) {
  const values = []
  for (let i=0;i<6;i++) {
    const theta = i*Math.PI/3
    const a = x + Math.sin(theta)*r, b = y - Math.cos(theta)*r
    if (mobile) await page.touchscreen.tap(a,b)
    else await page.mouse.click(a,b)
    values.push(await page.locator('#axis').inputValue())
  }
  check(values.join() === '0,1,2,3,4,5',(mobile?'휴대폰':'PC')+' 위부터 시계 방향 선택 '+values.join('·'))
}
async function swipe(page,from,to) {
  const cdp = await page.context().newCDPSession(page)
  const send = (type,x,y) => cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type === 'touchEnd'?[]:[{x,y,id:1}]})
  await send('touchStart',...from)
  for(let i=1;i<=8;i++) {
    const t = i/8
    await send('touchMove',from[0]+t*(to[0]-from[0]),from[1]+t*(to[1]-from[1]))
    await delay(16)
  }
  await send('touchEnd')
  await cdp.detach()
}
const orientation = page => page.evaluate(()=>metrics.rotation.slice(0,12))
const amplitude = (a,b) => Math.max(...a.map((v,i) => Math.abs(v-b[i])))
const bundle = await readFile(new URL('../hex3d.js',import.meta.url))
const images = await Promise.all(Array.from({length:7},(_,i)=>readFile(new URL('../hex-'+(i+1)+'.webp',import.meta.url))))
results.용량 = {gzip:gzipSync(bundle).length, 그림합계:images.reduce((sum,img)=>sum+img.length,0)}
check(results.용량.gzip<=260000 && results.용량.그림합계<=600000,'코드와 그림 용량 '+JSON.stringify(results.용량))
check(bundle.toString().includes('The MIT License') && bundle.toString().includes('three.js authors'),'three.js 라이선스 보존')

await withBrowser(async browser => {
  results.브라우저 = browser.version()
  let page = await open(browser,1440,825,false)
  await frameCost(page,'PC',.68,.5,.8)
  const center = [1440*.68,825*.5]
  await pick(page,...center,.8*825*.28,false)
  await delay(300)
  await page.screenshot({path:dir+'pc.png'})
  const before = await orientation(page)
  await page.mouse.move(center[0],center[1]-139)
  await page.mouse.down()
  await page.mouse.move(center[0]+133,center[1]-130,{steps:10})
  await page.mouse.up()
  await delay(35)
  const after = await orientation(page)
  await delay(145)
  const later = await orientation(page)
  check(amplitude(before,after)>.32 && amplitude(after,later)>.05,'끌기와 놓은 뒤 관성')
  check(await page.locator('#axis').inputValue()==='5','끌기로 잘못 선택된 면 없음')
  await page.evaluate(()=>api.pause())
  await verifyIdle(page,'일시 정지')
  await page.evaluate(()=>api.resume())
  await verifyRunning(page,'재생')
  await page.evaluate(()=>{cv.style.transform='translateY(-250%)'})
  await verifyIdle(page,'화면 밖 캔버스')
  await page.evaluate(()=>{cv.style.transform=''})
  await verifyRunning(page,'캔버스 복귀')
  await page.evaluate(()=>api.setAnchor({x:3}))
  await verifyIdle(page,'화면 밖 물체')
  await page.evaluate(()=>api.setAnchor({x:.68}))
  await verifyRunning(page,'물체 복귀')
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))})
  await verifyIdle(page,'탭 숨김 모의 신호')
  await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))})
  await verifyRunning(page,'탭 복귀 모의 신호')
  await page.evaluate(async () => {
    for (let i=0;i<=12;i++) {
      api.setScene(i/2)
      api.setTheme([2,3,4,8,9,10].includes(i)?'light':'dark')
      await new Promise(r=>requestAnimationFrame(r))
    }
    api.setScene(2)
    api.setAxis(3)
  })
  await delay(680)
  await verifyIdle(page,'분해 장면 선택 완료 뒤')
  await page.evaluate(()=>{api.setScene(0); api.setAxis(null)})
  await verifyRunning(page,'첫 장면 복귀')
  await page.evaluate(()=>{api.destroy();api.destroy()})
  await verifyIdle(page,'두 번 해제 후')
  await page.evaluate(()=>{window.again = SBAHex.mount(cv,{onReady(){window.readyAgain=true}})})
  await page.waitForFunction(()=>window.readyAgain,null,{timeout:4000})
  await verifyRunning(page,'같은 캔버스 재연결')
  await page.close()
  page = await open(browser,1366,693,false)
  await frameCost(page,'노트북',.68,.5,.8)
  await page.close()
  page = await open(browser,390,628,true)
  await frameCost(page,'휴대폰 모의 화면',.5,.43,.52)
  await pick(page,195,628*.43,628*.52*.28,true)
  await page.evaluate(()=>{document.body.style.height='300vh'})
  const start = await orientation(page)
  await swipe(page,[199,187],[301,189])
  await delay(65)
  check(amplitude(start,await orientation(page))>.35 && await page.evaluate(()=>scrollY===0),'휴대폰 가로 끌기')
  await page.evaluate(()=>{api.setScene(1)})
  await delay(90)
  await page.evaluate(()=>{api.setScene(0)})
  await delay(120)
  await swipe(page,[195,353],[194,171])
  await delay(180)
  const scroll = await page.evaluate(()=>[Math.round(scrollY),getComputedStyle(cv).touchAction])
  check(scroll[0]>95 && scroll[1].includes('pan-y'),'세로 스와이프 '+scroll.join('px · '))
  await page.evaluate(()=>cv.getContext('webgl2').getExtension('WEBGL_lose_context')?.loseContext())
  await delay(140)
  check(await page.evaluate(()=>document.body.dataset.mode==='still'),'사용 중 WebGL 연결을 잃으면 정지 그림')
  await page.close()
  for (const mode of ['reduce','weak','nogl']) {
    page = await open(browser,390,628,true,mode)
    const verified = await page.evaluate(async () => {
      for(let i=1;i<=7;i++) {
        $('#scene').value = i
        update()
        const image = new Image()
        image.src = cv.style.backgroundImage.slice(5,-2)
        await image.decode()
        if (image.naturalWidth<600 || image.naturalWidth!==image.naturalHeight) return false
      }
      return metrics.clears === 0
    })
    check(verified,({reduce:'움직임 줄이기',weak:'저사양',nogl:'WebGL 미지원'})[mode]+' 정지 그림 7장 로드')
    await page.close()
  }
})
await writeFile(dir+'measure.json',JSON.stringify({results,problems},null,2))
assert.deepEqual(problems,[])
console.log('브라우저 검증을 마쳤습니다.')
