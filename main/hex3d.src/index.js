import { PerspectiveCamera, WebGLRenderer } from 'three'
import { galaxy } from './studio.js'
import { controls } from './controls.js'
import { pose } from './motion.js'
import { readability } from './readability.js'

const here = document.currentScript?.src || document.baseURI
const clamp = (n, min, max) => Math.min(max, Math.max(min,n))
const instances = new WeakMap()

function mount(canvas, options = {}) {
  instances.get(canvas)?.destroy()
  const { mobile = false, reduced = false, onReady, onPick, onFail } = options
  const state = {
    s:0, mobile, axis:null, light:null, x:.5, y:.5, scale:mobile ? .42 : .76,
    w:0, h:0, pause:false, drawn:false, intro:0, title:!!canvas.closest('.mx')
  }
  const mql = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  let raf = 0, previous, due = 0, dirty = true, seconds = 0, dead = false, stopped = false
  let renderer, field, camera, controller, resizeObserver, intersection, textMask
  let failure, level = 0, ratioLimit = mobile ? 2 : 1.65
  let idle = null, titleMeasured = false
  const useIdle = !!(window.requestIdleCallback && window.cancelIdleCallback)
  let frames = 0, sum = 0, slow = 0, stall = 0, pressure = 0, shrink = false, lastStatic, view = true
  const narrow = window.matchMedia?.('(max-width: 760px)')
  const savedBg = canvas.style.background
  const api = {
    setScene(s) {
      if (!Number.isFinite(s)) return
      state.s = clamp(s,0,6)
      wake()
    },
    setAxis(axis) {
      state.axis = Number.isInteger(axis) && axis >= 0 && axis < 6 ? axis : null
      wake()
    },
    setAnchor(anchor) {
      if (!anchor) return
      for (const name of ['x','y','scale']) if (Number.isFinite(anchor[name])) state[name] = anchor[name]
      state.scale = clamp(state.scale,0,8)
      wake()
    },
    setRow(value) {
      state.row = Number.isFinite(value) ? clamp(value,0,5) : null
      wake()
    },
    setCourse(value) {
      state.course = Number.isFinite(value) ? clamp(value,-1,4) : null
      wake()
    },
    setCTA(pos) {
      state.cta = pos && Number.isFinite(pos.x) && Number.isFinite(pos.y) ? {...pos} : null
      if (state.cta) {
        const box = canvas.closest('.mx')?.querySelector('.s7 .btn')?.getBoundingClientRect()
        state.cta.w = box?.width || (state.mobile ? 206 : 230)
        state.cta.h = box?.height || (state.mobile ? 54 : 58)
      }
      wake()
    },
    setTitleBox(box) {
      const prior=state.titleBox
      state.titleBox = box && [box.x0,box.y0,box.x1,box.y1].every(Number.isFinite) ? {...box} : null
      // 세로 스크롤에서는 제목 세 줄과 안내·버튼이 같은 만큼 움직인다.
      // 화면이 스타일을 쓴 직후 다시 배치하지 않고 방금 받은 이동량만 더한다.
      if (field && titleMeasured && prior && state.titleBox && state.s < .6 &&
          prior.x0===box.x0 && prior.x1===box.x1 &&
          Math.abs((box.y1-box.y0)-(prior.y1-prior.y0))<1e-6) {
        const dy=box.y0-prior.y0
        if(state.lines)for(const row of state.lines){row[1]+=dy;row[3]+=dy}
        for(const name of ['hint','tabs']){
          const b=field.u[name].value
          b.y+=dy
          b.w+=dy
        }
        wake()
        return
      }
      titleMeasured=false
      state.lines=null
      if (field && state.s < .6) {
        const rect=canvas.getBoundingClientRect()
        const title=canvas.closest('.mx')?.querySelector('.s1 h1')
        // 실제 세 줄을 구분해 짧은 둘째 줄 옆 별은 밝게 남긴다.
        // 다른 화면에서 줄 구성이 바뀌면 화면 쪽이 준 상자 전체를 쓴다.
        if(state.titleBox && title && rect.width && rect.height){
          const range=document.createRange(), lines=[]
          for(const span of title.querySelectorAll('.bk,.fr')){
            range.selectNodeContents(span)
            for(const row of range.getClientRects()){
              if(row.width<1 || row.height<1)continue
              lines.push([
                Math.max(box.x0,(row.left-rect.left-3)/rect.width),
                Math.max(box.y0,(row.top-rect.top-3)/rect.height),
                Math.min(box.x1,(row.right-rect.left+3)/rect.width),
                Math.min(box.y1,(row.bottom-rect.top+3)/rect.height)
              ])
            }
          }
          titleMeasured=true
          if(lines.length===3)state.lines=lines
        }
        if (rect.width&&rect.height)for (const name of ['hint','tabs']) {
          const b=canvas.closest('.mx')?.querySelector('.s1 .'+name)?.getBoundingClientRect()
          if (b) field.u[name].value.set((b.left-rect.left)/rect.width,(b.top-rect.top)/rect.height,(b.right-rect.left)/rect.width,(b.bottom-rect.top)/rect.height)
        }
      }
      wake()
    },
    setTheme(theme) { state.light = theme === 'light' ? 1 : 0; wake() },
    pause() { state.pause = true; suspend() },
    resume() { state.pause = false; wake() },
    resize,
    destroy() {
      if (dead) return
      dead = true
      release()
      if (lastStatic != null) canvas.style.background = savedBg
      instances.delete(canvas)
    }
  }
  instances.set(canvas,api)

  function resize() {
    if (dead) return
    textMask?.invalidate()
    titleMeasured=false
    state.w = canvas.clientWidth
    state.h = canvas.clientHeight
    if (state.w && state.h && renderer) {
      const ratio = Math.min(Math.max(1.35,window.devicePixelRatio || 1),ratioLimit,Math.sqrt(2200000/(state.w * state.h)),4096 / Math.max(state.w,state.h))
      const w = Math.round(state.w * ratio), h = Math.round(state.h * ratio)
      if (canvas.width !== w || canvas.height !== h) renderer.setSize(w,h,false)
      field.resize(w,h)
    }
    wake()
  }
  function still() {
    if (onFail || dead || state.pause) return
    const frame = Math.round(state.s)+1
    const side = state.scale * canvas.clientHeight / .8
    const x = state.x * canvas.clientWidth - side / 2, y = state.y * canvas.clientHeight - side / 2
    const bg = 'url("' + new URL('hex-' + frame + '.webp',here).href + '") ' + x + 'px ' + y + 'px / ' + side + 'px ' + side + 'px no-repeat'
    if (lastStatic !== bg) canvas.style.background = lastStatic = bg
  }
  function scheduleFigures() {
    if (idle != null || !visible() || !state.drawn || field.u.figures.value) return
    const prepare = () => {
      idle = null
      if (!visible() || !state.drawn || field.u.figures.value) return
      // 높은 주사율에서도 작업을 계속 미루지 않도록 한 조각의 1/4만 준비한다.
      try { field.prepare() } catch (error) { fail(error) }
    }
    idle = useIdle ? window.requestIdleCallback(prepare,{timeout:120}) : window.setTimeout(prepare,48)
  }
  function suspend() {
    if (idle != null) {
      if (useIdle) window.cancelIdleCallback(idle)
      else window.clearTimeout(idle)
      idle = null
    }
    if (raf) cancelAnimationFrame(raf)
    raf = 0
    previous = undefined
    pressure=stall=0
    shrink=false
    state.compiling = undefined
    textMask?.invalidate()
    controller?.reset()
  }
  function layout(e) {
    state.mobile = e.matches
    ratioLimit = state.mobile ? 2 : 1.65
    level=pressure=0
    shrink=false
    field?.density(state.mobile,level)
    resize()
  }
  function release() {
    suspend()
    resizeObserver?.disconnect()
    intersection?.disconnect()
    window.removeEventListener('resize',resize)
    document.removeEventListener('visibilitychange',visibility)
    window.removeEventListener('pageshow',restored)
    document.fonts?.removeEventListener?.('loadingdone',lettered)
    mql?.removeEventListener?.('change',preference)
    narrow?.removeEventListener?.('change',layout)
    canvas.removeEventListener('webglcontextlost',lost)
    textMask?.dispose()
    textMask = null
    controller?.destroy()
    controller = null
    field?.dispose()
    if (renderer && !renderer.getContext().isContextLost()) renderer.clear()
    renderer?.dispose()
    field = renderer = camera = null
  }
  function fail(error) {
    if (dead || stopped) return
    stopped = true
    release()
    queueMicrotask(() => { if (!dead) { if (onFail) onFail(error); else still() } })
  }
  function lost(e) {
    e.preventDefault()
    fail(new Error('그래픽 장치와의 연결이 끊겼습니다.'))
  }
  function preference(e) { if (e.matches) fail(new Error('움직임 줄이기가 켜져 있습니다.')) }
  function visibility() {
    if (document.hidden) suspend()
    else wake()
  }
  // 뒤로 가기로 되살아난 화면에서는 visibilitychange가 오지 않는 브라우저가 있다.
  function restored(e) {
    if (!e.persisted) return
    suspend()
    wake()
  }
  // 글꼴이 늦게 오면 글줄의 폭이 달라진다. 스크롤을 기다리지 않고 자리를 다시 잰다.
  function lettered() {
    textMask?.invalidate()
    titleMeasured = false
    if (state.titleBox) api.setTitleBox(state.titleBox)
    else wake()
  }
  function visible() {
    return !dead && !stopped && !state.pause && view && !document.hidden && state.w && state.h
  }
  function wake(changed = true) {
    if (changed) dirty = true
    if (dead) return
    if (stopped) return still()
    if (visible() && !raf) raf = requestAnimationFrame(draw)
  }
  function draw(now) {
    raf = 0
    if (!visible()) return
    const { w, h, x, y, scale } = state
    const radius = h * scale * .89
    if (!scale || x*w < -radius || (x-1)*w > radius || y*h < -radius || (y-1)*h > radius) {
      if (state.drawn) renderer.clear()
      state.drawn = false
      previous = undefined
      return
    }
    // 셰이더가 준비되는 동안 메인 스레드를 막지 않고 첫 그림을 유지한다.
    // 병렬 컴파일을 지원하지 않는 장치에서는 three.js가 바로 준비됐다고 알려 준다.
    if (!state.ready && renderer.info.programs.some(p => p.isReady?.() === false)) {
      if (state.compiling == null) state.compiling = now
      if (now - state.compiling > 5000) fail(new Error('그래픽 장치 준비가 지연돼 정지 그림을 씁니다.'))
      else wake(false)
      return
    }
    // 고주사율 모니터에서도 대기 중인 물체는 초당 60회면 충분하다. 입력은 바로 반영한다.
    if (!dirty && previous != null && now + .55 < due) { wake(false); return }
    due = dirty || previous == null || now - due > 17 ? now + 1000/60 : due + 1000/60
    textMask.update()
    dirty = false
    const elapsed = previous == null ? 0 : now - previous
    const dt = clamp(elapsed / 1000, 0, .066)
    previous = now
    seconds += dt
    state.intro = state.s>=.62 ? 3 : Math.min(3,state.intro+Math.max(0,elapsed)/1000)
    if (state.s < .31 && dt) options.onHeroFrame?.(dt)
    // 한두 프레임의 지연은 넘긴다. 버퍼 크기는 지워진 채로 노출되지 않게 그리기 직전에 바꾼다.
    if (pressure>=2 && state.s<1.8) {
      pressure=0
      ratioLimit = Math.max(.84,canvas.height/h*.84)
      field.thin(state.mobile,++level)
      resize()
    }
    if (shrink) {
      shrink = false
      ratioLimit = Math.max(.84,Math.min(ratioLimit,window.devicePixelRatio || 1) * .77)
      field.density(state.mobile,++level)
      resize()
    }
    field.fade(dt)
    const drag = controller.update(dt)
    pose(state,seconds,drag,field,canvas.height/h,dt)
    camera.position.z = state.cameraZ
    camera.fov = state.fov
    camera.zoom = Math.tan(32 * Math.PI / 360) * 5 * scale
    // 무대 위의 자리만 투영 중심으로 옮긴다. 좌우로 움직여도 원근은 같다.
    camera.setViewOffset(w,h,w*(.5-x),h*(.5-y),w,h)
    try {
      field.render(camera)
      if (failure) throw failure
    } catch (error) { fail(error); return }
    if (!state.drawn) {
      state.drawn = true
      if (!state.ready) { state.ready = true; onReady?.() }
    }
    if (field && !field.u.figures.value) scheduleFigures()
    // 한 번 길게 멎은 것은 세지 않는다. 0.45초 넘는 프레임이 12번 이어질 때만 정지 그림으로 바꾼다.
    stall = elapsed < 450 ? 0 : stall + 1
    if (stall >= 12) { fail(new Error('이 기기에서는 정지 그림으로 보여 드립니다.')); return }
    if (elapsed > 0 && elapsed < 450 && ++frames > 12) {
      sum += elapsed
      if (frames === 52) {
        const average = sum / 40
        const loaded = average > (state.mobile?32:18.3) && level < (state.mobile?2:3)
        pressure = loaded && state.s<1.8 ? pressure+1 : 0
        if (loaded && !pressure) shrink = true
        else if (!loaded) {
          slow = average > 53 ? slow + 1 : 0
          if (slow >= 2) { fail(new Error('이 기기에서는 정지 그림으로 보여 드립니다.')); return }
        }
        frames = sum = 0
      }
    }
    wake(false)
  }
  try {
    if (reduced || mql?.matches) throw new Error('움직임 줄이기가 켜져 있습니다.')
    if ((navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) ||
        (navigator.deviceMemory && navigator.deviceMemory <= 2) ||
        navigator.connection?.saveData) throw new Error('기기 성능 또는 데이터 절약 설정에 맞춰 정지 그림을 씁니다.')
    const gl = canvas.getContext('webgl2',{alpha:true, antialias:false, powerPreference:'default', stencil:false, depth:false})
    if (!gl) throw new Error('이 브라우저에서 WebGL 2를 쓸 수 없습니다.')
    renderer = new WebGLRenderer({canvas,context:gl,alpha:true,antialias:false})
    renderer.setClearColor(0,0)
    renderer.debug.onShaderError = (ctx,program,vs,fs) => {
      failure = new Error([ctx.getProgramInfoLog(program),ctx.getShaderInfoLog(vs),ctx.getShaderInfoLog(fs)].join('\n'))
    }
    camera = new PerspectiveCamera(32,1,.05,30)
    field = galaxy(renderer,state.mobile)
    textMask = readability(canvas,state,field.u)
    resize()
    field.start(camera)
    controller = controls(canvas,camera,field.rig,state,wake,onPick)
    if (window.ResizeObserver) {
      resizeObserver = new ResizeObserver(resize)
      resizeObserver.observe(canvas)
    }
    if (window.IntersectionObserver) {
      intersection = new IntersectionObserver(entries => {
        view = entries[entries.length-1].isIntersecting
        if (!view) suspend()
        else wake()
      })
      intersection.observe(canvas)
    }
    window.addEventListener('resize',resize,{passive:true})
    document.addEventListener('visibilitychange',visibility)
    window.addEventListener('pageshow',restored)
    document.fonts?.addEventListener?.('loadingdone',lettered)
    mql?.addEventListener?.('change',preference)
    narrow?.addEventListener?.('change',layout)
    canvas.addEventListener('webglcontextlost',lost,false)
  } catch (error) { fail(error) }
  return api
}

window.SBAHex = { mount }
