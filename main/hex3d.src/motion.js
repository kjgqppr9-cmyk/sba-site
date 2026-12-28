const rad = Math.PI / 180
const clamp = x => Math.max(0,Math.min(1,x))
const smooth = t => (t = clamp(t), t*t*(3 - 2*t))
const windowed = (x,a,b,c,d) => smooth((x-a)/(b-a)) * (1-smooth((x-c)/(d-c)))

// 회전각, 카메라 거리와 화각, 반사판 방위, 노출. 위치와 크기는 화면 쪽이 정한다.
const pc = [
  [-14,-22,  6,5.4,32,-.022,1.08],
  [ 18, 34,-12,5.6,34,0,1.02],
  [-10, 16,  0,5.5,32,-.061,1.02],
  [-18,-26, 12,5.2,34,0,1.08],
  [-24,  0,  0,5.8,32,-.026,1.02],
  [ 12,-38, 24,6.8,30,0,.78],
  [ -6,  0,  0,5.4,32,0,1.08]
]
const phone = [
  [-16,-14,  4,5.2,36,-.073,1.08],
  [ 20, 28,-10,5.6,36,0,1.02],
  [-14, 10,  0,5.5,36,-.031,1.02],
  [-16,-18,  8,5.4,36,-.044,1.08],
  [-22,  0,  0,5.8,36,-.026,1.02],
  [ 10,-34, 20,6.8,34,0,.78],
  [ -6,  0,  0,5.2,36,0,1.08]
]

export function pose(state,seconds,drag,rig,pieces,core,shade,dt) {
  const {s,axis,light,mobile} = state
  const poses = mobile ? phone : pc
  const i = Math.min(5, Math.floor(s))
  const k = smooth(s-i)
  const at = j => poses[i][j] * (1-k) + poses[i+1][j]*k
  const hero = 1 - smooth(s/.48)
  const dent = windowed(s,.50,1,1,1.45)
  const open = windowed(s,1.45,2,2,2.45)
  const read = windowed(s,1.80,1.94,2,2.27)
  const arrive = smooth((s-2)/.38) * Math.pow(1-clamp((s-2.45)/.48),3)
  const glow = windowed(s,2.23,2.50,3.03,3.45)
  const pulse = windowed(s,2.79,2.9,2.9,3)
  const spin = windowed(s,3.55,4,4,4.5)
  const end = smooth((s-5.55)/.45)
  const tilt = (at(0) + 2.3 * hero * Math.sin(seconds * .73) + end * 1.3 * Math.sin(seconds * .55)) * rad
  const turn = (at(1) + hero * 2.8 * Math.sin(seconds * .59) + end * 2 * Math.sin(seconds * .64)) * rad
  // 장면 5를 떠날 때 가장 가까운 한 바퀴로 정리한다.
  state.spin += dt * .18 * spin
  if (!spin) state.spin = 0
  else if (spin === 1 && state.spin > Math.PI) state.spin -= Math.PI*2
  else if (spin < 1) state.spin = Math.min(Math.PI,state.spin)
  const angle = state.spin * spin
  rig.rotation.set(tilt + hero * drag.pitch, turn + hero * drag.yaw + angle, at(2)*rad,'YXZ')
  rig.position.y = .012 * hero * Math.sin(seconds * 1.14)
  core.scale.setScalar(Math.max(.001,1-open))
  core.visible = open < .996
  core.material.uniforms.pulse.value = pulse
  let animating = false
  pieces.forEach((piece,j) => {
    const u = piece.material.uniforms
    const a = -Math.PI / 3 * j
    const ai = j === 4 ? arrive : 0
    const target = j === axis ? Math.max(hero,read) : 0
    let lit = u.pick.value + (target - u.pick.value) * (1-Math.exp(-dt*13))
    if (Math.abs(target-lit) < .002) lit = target
    else animating = true
    const reach = .268 * open + .43 * ai + .016 * lit
    piece.position.set(-Math.sin(a)*reach, Math.cos(a)*reach, (.16+.16*open)*lit + .55 * ai)
    piece.rotation.set(8 * rad * lit * read,0,a,'ZXY')
    u.dent.value = dent
    u.pick.value = lit
    u.ai.value = j === 4 ? (.14 + .31 * Math.max(pulse,arrive)) * glow : 0
    u.yaw.value = at(5) - hero * .005 * Math.sin(seconds * .68) - .105 * arrive
    u.light.value = light
    u.spread.value = Math.min(1,open + ai)
    u.intensity.value = at(6) * (1 - .23*arrive)
  })
  // 떠오른 조각과 맞닿는 두 면에만 좁은 그림자가 생긴다.
  pieces.forEach((piece,j) => {
    const before = pieces[(j+5)%6].material.uniforms.pick.value
    const after = pieces[(j+1)%6].material.uniforms.pick.value
    piece.material.uniforms.neighbour.value.set(before,after)
  })
  shade.position.set(.05,-1.14-.29*open,-.61)
  shade.scale.set(2.16+.46*open,.36+.06*open,1)
  shade.material.uniforms.power.value = (.39-.17*light) * (1-.55*open)
  return {distance:at(3), fov:at(4), envelope:1+.255*open+.16*arrive, animating:animating || hero > 0 || end > 0 || spin > 0}
}
