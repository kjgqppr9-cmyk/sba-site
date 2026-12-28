import { BufferGeometry, Float32BufferAttribute, Mesh, ShaderMaterial } from 'three'

export function hub() {
  // 조각 아래의 짙은 초록색 육각 축. 안쪽 모서리는 가는 황동으로 깎는다.
  const profile = [
    [.139,-.152,0], [.139,.152,0], [.129,.162,1], [.119,.162,1],
    [.116,.159,0], [.115,.155,0], [.108,.155,0], [.108,.159,0],
    [0,.159,0]
  ]
  const pos = [], indices = [], lip = []
  profile.forEach(([radius,z,brass],j) => {
    for (let i=0; i<6; i++) {
      const a = i * Math.PI / 3
      pos.push(-Math.sin(a)*radius,Math.cos(a)*radius,z)
      lip.push(brass)
      const v = j*6+i, w = j*6+(i+1)%6
      if (j) indices.push(v-6,w-6,w,v-6,w,v)
      else if (i > 0 && i < 5) indices.push(0,i+1,i)
    }
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(pos,3))
  geometry.setAttribute('lip',new Float32BufferAttribute(lip,1))
  geometry.setIndex(indices)
  const material = new ShaderMaterial({
    uniforms:{ pulse:{value:0}, quiet:{value:0} },
    vertexShader:`
      attribute float lip;
      varying float rim;
      varying vec3 space, pt;
      void main() {
        pt = position;
        rim = lip;
        vec4 p = modelViewMatrix * vec4(position,1.);
        space = p.xyz;
        gl_Position = projectionMatrix * p;
      }
    `,
    fragmentShader:`
      uniform float pulse, quiet;
      varying vec3 space, pt;
      varying float rim;
      void main() {
        vec3 n = normalize(cross(dFdx(space),dFdy(space)));
        vec3 r = reflect(normalize(space), n);
        float a = atan(pt.x,pt.y);
        float value = .39 + .2 * r.y + .19 * r.x + .10 * cos(2.*a + r.y*4. + r.x*3.);
        float groove = .04*sin(length(pt.xy)*650.);
        vec3 green = vec3(.032,.055,.047) + vec3(.08,.126,.104) * (value + groove)*1.9;
        vec3 brass = mix(vec3(.41,.26,.085),vec3(1.,.93,.76),value + pulse);
        vec3 color = mix(green,brass,rim);
        gl_FragColor = vec4(mix(color,vec3(.64,.57,.42),quiet*.69),1.);
      }
    `
  })
  return new Mesh(geometry,material)
}
