const rad = Math.PI / 180
const clamp = x => Math.max(0,Math.min(1,x))
const smooth = t => (t = clamp(t), t*t*(3 - 2*t))
const windowed = (x,a,b,c,d) => smooth((x-a)/(b-a)) * (1-smooth((x-c)/(d-c)))

// 회전각, 카메라 거리와 화각, 반사판 방위, 노출. 위치와 크기는 화면 쪽이 정한다.
const pc = [
  [-14,-22,  6,5.4,32,-.022,1.08],
  [ 18, 22,-12,5.6,34,.061,1.02],
  [-10, 16,  0,5.5,32,-.061,1.02],
  [-18,-26, 12,5.2,34,0,1.08],
  [-24,  0,  0,5.8,32,-.093,.88],
  [ 12,-38, 24,6.8,30,0,.78],
  [ -6,  0,  0,5.4,32,0,.96]
]
const phone = [
  [-16,-14,  4,5.2,36,-.073,1.08],
  [ 20, 22,-10,5.6,36,.028,1.02],
  [-14, 10,  0,5.5,36,-.031,1.02],
  [-16,-18,  8,5.4,36,-.044,1.08],
  [-22,  0,  0,5.8,36,-.097,.88],
  [ 10,-34, 20,6.8,34,0,.78],
  [ -6,  0,  0,5.2,36,0,.96]
]

export function pose(state,seconds,drag,rig,pieces,core,shade,dt) {
  const {s,axis,light,mobile} = state
  const poses = mobile ? phone : pc
  const i = Math.min(5, Math.floor(s))
  const k = smooth(s-i)
  const at = j => poses[i][j] * (1-k) + poses[i+1][j]*k
  const hero = 1 - smooth(s/.48)
  const dent = windowed(s,.50,1,1,1.45)
  const open = windowed(s,1.45,2,2,2.235)
  const read = windowed(s,1.80,1.94,2,2.17)

  // 다섯 조각이 먼저 모인다. 2.24~2.43에는 왼쪽 아래 자리가 완전히 비어 있다.
  const leave = smooth((s-2.03)/.19)
  const appear = smooth((s-2.43)/.072)
  const flight = windowed(s,2.23,2.395,2.43,2.84)
  const waiting = windowed(s,2.12,2.245,2.71,2.94)
  const glow = windowed(s,2.40,2.50,3.03,3.45)
  const mint = .43*windowed(s,2.36,2.43,3.02,3.31) + .57*windowed(s,2.36,2.43,2.78,2.96)
  // 휠 한 칸으로 결합 지점을 지나도 0.42초 동안 빛이 한 번만 흐른다.
  // 결합 지점에서 스크롤이 약간 되돌아와도 다시 번쩍이지 않는다.
  if (s < 2.73 || s > 3.35) {
    state.armed = s >= 2 && s < 2.73
    state.flash = 1
  } else if (state.armed && s >= 2.84) {
    state.armed = false
    state.flash = 0
  } else if (state.flash < 1) state.flash = Math.min(1,state.flash + dt/.42)
  const flash = state.flash ?? 1
  const pulse = windowed(flash,0,.14,.14,.5)

  const road = windowed(s,3.25,4,4,4.72)
  const quiet = windowed(s,4.22,5,5,5.8)
  const finale = smooth((s-5.08)/.92)
  const end = smooth((s-5.55)/.45)
  const tilt = (at(0) + 2.3 * hero * Math.sin(seconds * .73) + end * 1.3 * Math.sin(seconds * .55)) * rad
  const turn = (at(1) + hero * 2.8 * Math.sin(seconds * .59) + end * 2 * Math.sin(seconds * .64)) * rad
  // 장면 5의 갈림선이 닿는 아래 꼭짓점은 고정하고 반사판을 움직인다.
  rig.rotation.set(tilt + hero * drag.pitch, turn + hero * drag.yaw, at(2)*rad,'YXZ')
  rig.position.y = .012 * hero * Math.sin(seconds * 1.14) - road * (mobile ? .006 : .010)
  const lightTrack = windowed(s,2.02,2.24,2.79,3)
  const yaw = (1-lightTrack) * at(5) + lightTrack * (-51-2*at(1))/360
            - hero * .005 * Math.sin(seconds * .68) + road * .004 * Math.sin(.72*seconds)
  core.scale.setScalar(Math.max(.001,1-open))
  core.visible = open < .996
  core.material.uniforms.pulse.value = pulse
  core.material.uniforms.quiet.value = quiet
  let animating = false, selected = 0
  pieces.forEach((piece,j) => {
    const u = piece.material.uniforms
    const a = -Math.PI / 3 * j
    const ai = j === 4
    const weakness = j === 5 ? dent : 0
    const target = j === axis ? Math.max(hero,read) : 0
    let lit = u.pick.value + (target - u.pick.value) * (1-Math.exp(-dt*13))
    if (Math.abs(target-lit) < .002) lit = target
    else animating = true
    selected = Math.max(selected,lit)
    const retreat = ai ? leave*(1-smooth((s-2.23)/.14)) : 0
    const travel = ai ? flight : 0
    const reach = .268*open + .56*travel + .32*retreat + .016*lit
    const lift = (.16+.16*open)*lit + .42*travel - .18*retreat - .10*weakness
    piece.position.set(-Math.sin(a)*reach, Math.cos(a)*reach + -.096*travel*travel, lift)
    piece.rotation.set((8*lit*read-9*travel)*rad,5*rad*travel,a-7*rad*travel,'ZXY')
    u.opacityAI.value = ai ? 1-leave+appear : 1
    piece.visible = u.opacityAI.value > .001
    u.dent.value = dent
    u.pick.value = lit
    u.ai.value = ai ? glow : 0
    u.mint.value = mint
    u.flash.value = flash
    u.low.value = weakness
    u.road.value = road
    u.quiet.value = quiet
    u.finale.value = finale
    u.centreShift.value = Math.sin(2*turn)*finale
    // 맞닿은 두 조각에서 AI 쪽 절단면에만 약한 반사광이 닿는다.
    u.relay.value = (j === 3 ? 1 : j === 5 ? -1 : 0) * (.25*waiting + glow * (1-flight))
    u.yaw.value = yaw
    u.light.value = light
    u.spread.value = Math.min(1,open + travel)
    u.intensity.value = at(6)
  })
  // 떠오른 조각과 맞닿는 두 면에만 좁은 그림자가 생긴다.
  pieces.forEach((piece,j) => {
    const before = pieces[(j+5)%6].material.uniforms.pick.value
    const after = pieces[(j+1)%6].material.uniforms.pick.value
    const u = piece.material.uniforms
    u.neighbour.value.set(before,after)
    u.flag.value = hero*selected
    u.phone.value = mobile ? 1 : 0
  })
  shade.position.set(.05,-1.14-.29*open,-.61)
  shade.scale.set(2.16+.46*open,.36+.06*open,1)
  shade.material.uniforms.power.value = (.39-.17*light) * (1-.55*open)
  return {distance:at(3), fov:at(4), envelope:1+.255*open+.15*waiting, animating:animating || flash < 1 || hero > 0 || end > 0 || road > 0}
}
