import { BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2 } from 'three'

const halfRoot = Math.sqrt(3) / 2
const bore = .152
const gap = .006
const inner = 1, seam = 2, outside = 0
const p = (x, y) => new Vector2(x, y)
const normal = e => p(e.y, -e.x)
const norm = (x, y, z) => {
  const l = Math.hypot(x, y, z)
  return [x / l, y / l, z / l]
}

// 중심에서 바라본 위쪽 한 조각. 이음매의 모따기 폭은 외곽보다 좁다.
const outline = [
  p(-halfRoot * .5 + .5 * gap, .75 + halfRoot * gap),
  p(-halfRoot * .5 * bore + .5 * gap, .75 * bore + halfRoot * gap),
  p(0, bore),
  p(halfRoot * .5 * bore - .5 * gap, .75 * bore + halfRoot * gap),
  p(halfRoot * .5 - .5 * gap, .75 + halfRoot * gap),
  p(0, 1)
]
const kinds = [seam, inner, inner, seam, outside, outside]
const sides = outline.map((a, i) => outline[(i + 1) % 6].clone().sub(a).normalize())

function loop(inset) {
  const ring = []
  const offset = k => inset * (k === seam ? .17 : k === inner ? .74 : 1)
  for (let i = 0; i < 6; i++) {
    const before = (i + 5) % 6, a = sides[before], b = sides[i]
    const turn = Math.atan2(a.cross(b), a.dot(b))
    const r = i === 5 ? .072 - inset : i === 2 ? .036 + inset * .74 : .011 - inset * .14
    const d = Math.sign(turn) * r
    const ca = offset(kinds[before]) + d
    const cb = offset(kinds[i]) + d
    const center = outline[i].clone().addScaledVector(normal(a), -ca)
    center.addScaledVector(a, (-cb + ca * a.dot(b)) / a.cross(b))
    const count = i === 5 || i === 2 ? 10 : 4
    for (let j = 0; j <= count; j++) {
      const t = j / count
      const ang = Math.atan2(-a.x, a.y) + turn * t
      const n = p(Math.cos(ang), Math.sin(ang))
      const xy = center.clone().addScaledVector(n, d)
      ring.push({ xy, n, k: t < .5 ? kinds[before] : kinds[i] })
    }
  }
  return ring
}

// 단면을 한 층씩 깎는다. 옆면의 얕은 홈과 앞뒤의 광택 띠도 실제 면이다.
// 순서대로 안쪽 거리, 높이, 법선 기울기, 광택, 틈새의 밝기.
const cuts = [
  [0, 0, 0, 0, 1],
  [0, .132, 0, 0, 1],
  [.0004, .136, 20, .35, 1],
  [.005, .1402, 42, .83, .81],
  [.005, .1462, 0, .18, .48],
  [.0004, .1505, -35, .86, .92],
  [0, .152, 0, .44, 1],
  [0, .176, 0, .2, 1],
  [.0006, .18, 16, .88, 1],
  [.0037, .184, 41, 1, 1],
  [.0347, .215, 45, 1, 1],
  [.0375, .218, 63, .96, 1],
  [.04, .2195, 79, .85, 1],
  [.042, .22, 90, .10, 1]
]

export function cutPiece() {
  const pos = [], normals = [], mach = [], idx = []
  function vertex({ xy, n, k }, z, slope, polish, ao, cap = false) {
    const a = slope * Math.PI / 180
    const q = Math.cos(a) / (k === seam ? .35 : k === inner ? .85 : 1)
    pos.push(xy.x, xy.y, z)
    normals.push(...norm(n.x * q, n.y * q, Math.sin(a)))
    mach.push(cap ? 3 : k, cap ? 0 : polish, ao)
  }
  for (const sign of [1, -1]) {
    let prev
    for (const [distance, z, tilt, polish, ao] of cuts) {
      const ring = loop(distance)
      const start = pos.length / 3
      for (const pt of ring) vertex(pt, z * sign, tilt * sign, polish, ao)
      if (prev != null) {
        for (let i = 0; i < ring.length; i++) {
          const j = (i + 1) % ring.length
          const a = prev + i, b = prev + j, c = start + j, d = start + i
          if (sign === 1) idx.push(a,b,c,a,c,d)
          else idx.push(a,c,b,a,d,c)
        }
      }
      prev = start
    }
    const [distance, top] = cuts[cuts.length - 1]
    const ring = loop(distance)
    const offset = pos.length / 3
    for (const pt of ring) vertex(pt, top * sign, sign * 90, 0, 1, true)
    const triangles = ShapeUtils.triangulateShape(ring.map(pt => pt.xy.clone()), [])
    for (const [a,b,c] of triangles) {
      idx.push(offset + a, offset + (sign === 1 ? b : c), offset + (sign === 1 ? c : b))
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geometry.setAttribute('mach', new Float32BufferAttribute(mach, 3))
  geometry.setIndex(idx)
  geometry.computeBoundingSphere()
  geometry.computeBoundingBox()
  return geometry
}
