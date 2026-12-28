import { Raycaster, Vector2 } from 'three'

const clamp = (x, a, b) => Math.min(b,Math.max(a,x))
const tau = 2 * Math.PI

export function controls(canvas, camera, pieces, core, state, wake, onPick) {
  const targets = [...pieces,core]
  const ray = new Raycaster(), pointer = new Vector2()
  const drag = { pitch:0, yaw:0 }
  const save = { cursor:canvas.style.cursor, touchAction:canvas.style.touchAction }
  canvas.style.touchAction = 'pan-y pinch-zoom'
  let active, vx = 0, vy = 0, rest = 0, hover = null
  function hit(e) {
    if (state.s > .45 || state.pause || !state.drawn) return null
    const rect = canvas.getBoundingClientRect()
    pointer.set((e.clientX - rect.left) / rect.width * 2 - 1,1 - (e.clientY - rect.top) / rect.height * 2)
    ray.setFromCamera(pointer,camera)
    const first = ray.intersectObjects(targets,false)[0]
    // 가운데 축도 잡고 돌릴 수 있지만 여섯 역량 중 하나를 고르지는 않는다.
    return first ? first.object === core ? -1 : first.object.userData.axis : null
  }
  function down(e) {
    if (e.button !== 0 || !e.isPrimary || active) return
    const key = hit(e)
    if (key == null) return
    const x = e.clientX, y = e.clientY
    active = { id:e.pointerId, key, x, y, startX:x, startY:y, time:e.timeStamp, moved:false }
    vx = vy = 0
    hover = null
    canvas.style.cursor = 'grabbing'
    canvas.setPointerCapture?.(e.pointerId)
    wake()
  }
  function move(e) {
    if (!active) {
      if (e.pointerType === 'touch') return
      hover = hit(e)
      canvas.style.cursor = hover == null ? save.cursor : 'grab'
      return
    }
    if (active.id !== e.pointerId) return
    if (!active.moved) {
      const ax = Math.abs(e.clientX - active.startX), ay = Math.abs(e.clientY - active.startY)
      if (ax + ay < 6 || (e.pointerType === 'touch' && (ax < 12 || ay > ax))) return
      active.moved = true
    }
    const interval = Math.max(8,e.timeStamp - active.time) * .001
    const scale = e.pointerType === 'touch' ? 2.9 / Math.max(180, state.h * state.scale) : .006
    const dx = (e.clientX - active.x) * scale
    const dy = (e.clientY - active.y) * scale
    drag.yaw += dx
    drag.pitch = clamp(drag.pitch + dy, -.733, .733)
    vx = clamp(.6*vx + .4*dx/interval,-7,7)
    vy = clamp(.6*vy + .4*dy/interval,-4,4)
    active.x = e.clientX
    active.y = e.clientY
    active.time = e.timeStamp
    wake()
  }
  function up(e) {
    if (!active || active.id !== e.pointerId) return
    const record = active
    active = null
    if (canvas.hasPointerCapture?.(e.pointerId)) canvas.releasePointerCapture(e.pointerId)
    canvas.style.cursor = save.cursor
    rest = 3
    if (e.type !== 'pointerup' || e.timeStamp - record.time > 80) vx = vy = 0
    if (e.type === 'pointerup' && record.key >= 0 && !record.moved && Math.hypot(e.clientX-record.startX, e.clientY-record.startY) < 8 && state.s < .45) {
      onPick?.(record.key)
    }
    wake()
  }
  function update(dt) {
    if (state.s >= .76) {
      drag.yaw = drag.pitch = vx = vy = rest = 0
    } else if (!active) {
      const decay = Math.pow(.92, dt * 60)
      drag.yaw += vx * (1 - decay) / 5
      drag.pitch = clamp(drag.pitch + vy * (1-decay) / 5, -.733,.733)
      vx *= decay
      vy *= decay
      rest -= dt
      if (rest < 0) {
        drag.yaw -= Math.round(drag.yaw / tau)*tau
        const recover = 1 - Math.exp(-dt * 3.12)
        drag.yaw *= 1 - recover
        drag.pitch *= 1 - recover
      }
    }
    return drag
  }
  function reset() {
    if (active) up({ type:'pointercancel', pointerId:active.id })
    hover = null
    canvas.style.cursor = save.cursor
  }
  const events = { pointerdown:down, pointermove:move, pointerup:up, pointercancel:up, lostpointercapture:up, pointerleave:() => { if (!active && hover != null) reset() } }
  for (const [type,handler] of Object.entries(events)) canvas.addEventListener(type, handler, { passive:true })
  return {
    update, reset,
    destroy() {
      reset()
      for (const [type,handler] of Object.entries(events)) canvas.removeEventListener(type, handler)
      Object.assign(canvas.style,save)
    }
  }
}
