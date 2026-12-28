import { Vector3 } from 'three'

const clamp = (x, a, b) => Math.min(b,Math.max(a,x))
const tau = 2 * Math.PI

export function controls(canvas, camera, rig, state, wake, onPick) {
  const point = new Vector3()
  const drag = { pitch:0, yaw:0, x:0, y:0, mx:.5, my:.5, attract:0 }
  let tx=0, ty=0, influence=0, hold=0
  const save = { touchAction:canvas.style.touchAction }
  function aim(e) {
    const b=canvas.getBoundingClientRect()
    drag.mx=(e.clientX-b.left)/b.width
    drag.my=1-(e.clientY-b.top)/b.height
    tx=clamp((drag.mx-state.x)*2.5,-1,1)
    ty=clamp((drag.my-1+state.y)*2,-1,1)
    influence=1
  }
  canvas.style.touchAction = 'pan-y pinch-zoom'
  let active, vx = 0, vy = 0, rest = 0
  function hit(e) {
    if (state.s > .45 || state.pause || !state.drawn) return null
    const rect = canvas.getBoundingClientRect()
    const x=e.clientX-rect.left, y=e.clientY-rect.top
    const r=state.scale*state.h*.5, b=state.breath
    const dx=x-state.x*rect.width, dy=y-state.y*rect.height
    const distance=Math.hypot(dx,dy)
    let nearest=-1, best=Infinity
    for(let k=0;k<6;k++){
      const a=k*Math.PI/3
      point.set(Math.sin(a)*b,Math.cos(a)*b,0).applyMatrix4(rig.matrixWorld).project(camera)
      const dist=Math.hypot(x-(1+point.x)*rect.width*.5,y-(1-point.y)*rect.height*.5)
      if(dist<best){best=dist;nearest=k}
    }
    if(best<=Math.max(24,r*.22))return nearest
    if(distance>1.11*r)return null
    return distance<r*.20?-1:nearest
  }
  function down(e) {
    if (e.button !== 0 || !e.isPrimary || active) return
    aim(e)
    const key = hit(e)
    if (key == null) {
      if (e.pointerType === 'touch') { hold=.45; influence=0; tx=ty=0 }
      return
    }
    const x = e.clientX, y = e.clientY
    active = { id:e.pointerId, key, x, y, startX:x, startY:y, time:e.timeStamp, moved:false }
    vx = vy = 0
    hold=0
    canvas.setPointerCapture?.(e.pointerId)
    wake()
  }
  function move(e) {
    if (!active) {
      if (e.pointerType === 'touch') return
      aim(e)
      return
    }
    if (active.id !== e.pointerId) return
    aim(e)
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
    drag.pitch = clamp(drag.pitch + dy, -.663, .663)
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
    if(e.pointerType==='touch') { hold=.45; influence=0; tx=ty=0 }
    rest = 3
    if (e.type !== 'pointerup' || e.timeStamp - record.time > 80) vx = vy = 0
    if (e.type === 'pointerup' && record.key >= 0 && !record.moved && Math.hypot(e.clientX-record.startX, e.clientY-record.startY) < 8 && state.s < .45) {
      onPick?.(record.key)
    }
    wake()
  }
  function update(dt) {
    hold-=dt
    drag.attract+=((hold>0?1:influence)-drag.attract)*(1-Math.exp(-dt*7))
    drag.x += (tx-drag.x)*(1-Math.exp(-dt*5))
    drag.y += (ty-drag.y)*(1-Math.exp(-dt*5))
    if (state.s >= .76) {
      drag.yaw = drag.pitch = vx = vy = rest = 0
    } else if (!active) {
      const decay = Math.pow(.92, dt * 60)
      drag.yaw += vx * (1 - decay) / 5
      drag.pitch = clamp(drag.pitch + vy * (1-decay) / 5, -.663,.663)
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
    tx = ty = influence = hold = 0
  }
  // 뒤 장면은 글과 링크가 캔버스 위에 있다. 원래 동작을 가로채지 않고 포인터 위치만 읽는다.
  const scope=canvas.closest('.mx')
  function follow(e){
    if(!e.isPrimary || e.target===canvas || active || state.pause)return
    if(e.target.closest?.('a, button, input, select, textarea')){ influence=0; return }
    if(e.pointerType==='touch' && e.type!=='pointerdown')return
    aim(e)
    if(e.pointerType==='touch'){hold=.45; influence=tx=ty=0}
  }
  function leave(){ if(!active)influence=tx=ty=0 }
  scope?.addEventListener('pointermove',follow,{passive:true})
  scope?.addEventListener('pointerdown',follow,{passive:true})
  scope?.addEventListener('pointerleave',leave,{passive:true})
  const events = { pointerdown:down, pointermove:move, pointerup:up, pointercancel:up, lostpointercapture:up, pointerleave:e => { if (!active && e.pointerType!=='touch') reset() } }
  for (const [type,handler] of Object.entries(events)) canvas.addEventListener(type, handler, { passive:true })
  return {
    update, reset,
    destroy() {
      reset()
      for (const [type,handler] of Object.entries(events)) canvas.removeEventListener(type, handler)
      scope?.removeEventListener('pointermove',follow)
      scope?.removeEventListener('pointerdown',follow)
      scope?.removeEventListener('pointerleave',leave)
      Object.assign(canvas.style,save)
    }
  }
}
