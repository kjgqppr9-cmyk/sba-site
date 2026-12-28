import {
  DataTexture, LinearFilter, LinearMipMapLinearFilter, RepeatWrapping, RGBAFormat,
  ShaderMaterial, UnsignedByteType, Vector2
} from 'three'

const { PI, sin, cos, abs, sqrt, min, max } = Math
const clamp = x => min(1, max(0, x))
function dataMap(data, width, height, tile) {
  const texture = new DataTexture(data, width, height, RGBAFormat, UnsignedByteType)
  texture.wrapS = RepeatWrapping
  if (tile) texture.wrapT = RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = LinearMipMapLinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

// 롤지, 넓은 확산판, 검은 차광판과 긴 조명판을 경위도 환경 맵에 굽는다.
// 방사 휘도는 제곱근으로 저장해 어두운 반사의 계조를 남긴다.
export function studioMap() {
  const w = 512, h = 256, rgba = new Uint8Array(w * h * 4)
  // 방위각, 고도, 반폭, 반높이, 기울기, 경계 폭, 밝기, 색온도 차이
  const panels = [
    [-57,-22, 16,48, -.48,13, 2.10, .05],
    [-74,-24, 1.7,50,-.48,1, 3.3, -.08],
    [-30,-29, 7,40, -.48,4,-.32,0],
    [-14, 6, 7,50, -.32,8, 1.5, .04],
    [ 13, 1, 14,42, -.4,11, -.29, 0],
    [ 32, 9, 6,50, -.42,4, 2.6, -.08],
    [ 64,24, 20,38, .1,15, 1.45,-.2],
    [ 92, 5, 6,42, .08,2, 3.4, .08],
    [ 116,-23,14,34, -.38,7, 1.06,-.05],
    [ 144, 0, 4,50, .18,2, 2.8, .02],
    [-159,16, 23,35,-.4,9, 1.43, .02],
    [-123, 8, 5,53, .04,3, 3.25,-.16],
    [-98,32, 13,24, -.1,7, .95,-.03],
    [ -8, 64, 56,10, -.08,5, 2.5, .06],
    [ 28,-63, 67,4, -.06,3, 1.2, -.08]
  ].map(([x,y,a,b,r,s,l,t]) => [x,y,a,b,cos(r),sin(r),s,l,t])
  for (let v = 0; v < h; v++) {
    const y = (v + .5) / h * 180 - 90
    const horizon = .23 + .12 * sin((y - 7) * PI / 35) + .12 * (y / 90)
    for (let u = 0; u < w; u++) {
      const x = (u + .5) / w * 360 - 180
      let l = horizon + .08 * cos(x * PI / 77), temp = 0
      for (const card of panels) {
        let dx = x - card[0], dy = y - card[1]
        if (dx > 180) dx -= 360
        if (dx < -180) dx += 360
        const a = abs(card[4] * dx + card[5] * dy) - card[2]
        const b = abs(-card[5] * dx + card[4] * dy) - card[3]
        const f = clamp(.5 - .5 * max(a, b) / card[6])
        const radiance = f * f * (3 - 2 * f) * card[7]
        l += radiance
        temp += radiance * card[8]
      }
      // 첫 화면에 비치는 큰 확산판과 그 왼편의 검은 가림막.
      const panel = clamp((y+6)/10) * clamp((66-y)/12) * clamp((x+106)/25) * clamp((-x-7)/13)
      const t = x + 44 - .52*(y-26)
      const wash = clamp((t+4)/15)
      const key = .038 + .016 * cos(t*.34) + wash*wash*(3-2*wash)*2.8
                  + .62 * Math.exp(-((t+16)**2)/18) + .18 * Math.exp(-((t-1)**2)/3)
      l += (key - l) * panel
      temp *= 1 - panel
      const i = (v * w + u) * 4
      rgba[i] = 255 * sqrt(clamp(max(.026, l + temp) / 8))
      rgba[i+1] = 255 * sqrt(clamp(max(.03, l) / 8))
      rgba[i+2] = 255 * sqrt(clamp(max(.04, l - temp) / 8))
      rgba[i+3] = 255
    }
  }
  return dataMap(rgba, w, h, false)
}

// 고정 난수로 간격이 조금씩 다른 선삭 결을 만든다. 카메라가 움직여도 결은 표면에 남는다.
export function brushMap() {
  const n = 512, pixels = new Uint8Array(n * n * 4)
  let state = 35173
  const rand = () => ((state = Math.imul(state, 1664525) + 1013904223 | 0) >>> 0) / 4294967296
  for (let row = 0; row < n; row++) {
    const line = rand() * .7 + .15, scratch = rand() > .978 ? rand() * .42 : 0
    const phase = rand() * 2 * PI
    let noise = rand()
    for (let col = 0; col < n; col++) {
      const i = (n * row + col) * 4
      noise = .84 * noise + .16 * rand()
      pixels[i] = 255 * clamp(.47 * line + .96 * noise - .215 + scratch * sin(col / n * 2 * PI + phase))
      pixels[i+1] = 255 * rand()
      pixels[i+2] = 255 * rand()
      pixels[i+3] = 255
    }
  }
  return dataMap(pixels, n, n, true)
}

const vertexShader = `
attribute vec3 mach;
uniform vec2 press;
uniform float dent;
varying vec3 point, vNormal, vPos, finish, tangent;
void main() {
  vec3 p = position, n = normal;
  // 모든 조각에 같은 공간의 압력을 줘서 변형 중에도 절단면을 맞춘다.
  float d = dot(p.xy, press) - .235;
  vec2 side = vec2(-press.y,press.x);
  float y = dot(p.xy,side);
  float f = clamp(abs(y) * 2., 0., 1.);
  float k = (.76 - .35*f*f*(3.-2.*f)) * dent;
  float dk = -.35*12.*f*(1.-f)*sign(y)*dent;
  p.xy -= press * (max(0., d) * k);
  if (d > 0.) n.xy += (press*k + side*d*dk) * (dot(n.xy,press)/(1.-k));
  point = position;
  finish = mach;
  tangent = normalize(normalMatrix * vec3(1.,0.,0.));
  vNormal = normalize(normalMatrix * n);
  vec4 pEye = modelViewMatrix * vec4(p, 1.);
  vPos = pEye.xyz;
  gl_Position = projectionMatrix * pEye;
}
`

const fragmentShader = `
uniform sampler2D studio, grain;
uniform float yaw, light, pick, ai, spread, intensity, dent;
uniform vec2 press, neighbour;
varying vec3 point, vNormal, vPos, finish, tangent;

vec3 reflection(vec3 r, float lod) {
  vec2 uv = vec2(atan(r.x,r.z) * .159154943 + .5 + yaw, asin(clamp(r.y,-1.,1.)) * .318309886 + .5);
  vec3 m = textureLod(studio,uv,lod).rgb;
  return m*m*8.;
}

vec3 film(vec3 x) {
  return pow(clamp(x * (2.51*x+.03) / (x*(2.43*x+.59)+.14),.0,1.), vec3(.454545));
}

void main() {
  vec3 n = normalize(vNormal), v = normalize(-vPos);
  float face = step(2.99,finish.x);
  float edge = finish.y;
  float wall = 1. - face;
  float joint = smoothstep(1.15,1.88,finish.x) * wall;
  float inside = max(0.,1.-abs(finish.x-1.)) * wall;
  float thick = abs(point.z);
  float across = mix(point.z, point.y, face);
  vec2 uv = vec2(point.x, across);
  vec2 fine = texture2D(grain, uv * vec2(.7,2.15), -.62).rg - .5;
  vec2 wide = texture2D(grain, uv * vec2(.91,.47) + vec2(.23,.8), -.58).rg - .5;
  float fleck = texture2D(grain, uv * 1.2, -.3).b - .5;
  float lines = fine.r * .98 + wide.r * .52 + fleck * .15;
  float satin = 1. - .85*edge;
  vec3 t = normalize(tangent - n*dot(tangent,n) + vec3(.00001));
  vec3 b = normalize(cross(n,t));
  n = normalize(n + b * (lines * .044 * satin + face * (.087 * (point.y - .48) + .012))
                  + t * (face * .095 * point.x + fine.y * .005 * satin));
  // 6개의 정밀 기준점. 절삭 구멍과 선삭 홈의 경계는 한 픽셀 안에서 부드럽게 잇는다.
  float radius = length(point.xy);
  float fw = max(.0001,fwidth(radius));
  float s = radius - .695;
  float mark = 1.-smoothstep(max(.0,.0025-fw*.4),.0025+fw*.66,abs(s));
  float glint = 1.-smoothstep(max(.0,.0019-fw*.4),.0019+fw*.64,abs(s-.0042));
  vec2 hole = point.xy - vec2(0.,.797);
  float h = length(hole);
  float hw = max(.0001,fwidth(h));
  float sink = (1.-smoothstep(.036,.036+hw,h)) * face;
  float ring = (1.-smoothstep(.0015,.0015+hw,abs(h-.041))) * face;
  float centre = 1.-smoothstep(.019,.019+hw,h);
  vec2 dir = normalize(point.xy);
  vec3 radial = dir.x*t + dir.y*b;
  vec3 holeN = (t*hole.x + b*hole.y) / max(.0001,h);
  n = normalize(n - holeN * sink * (.65+.20*smoothstep(.022,.036,h)));
  vec3 r = reflect(-v,n);
  // 절삭 방향으로 길게 퍼지는 반사와 좁은 모따기 반사를 따로 계산한다.
  float rough = mix(.26 + .22 * dent * smoothstep(.18,.42,dot(point.xy,press)), .18, edge) + wide.r * .025;
  float lod = mix(2.40, 1.1, edge) + .22 * wall;
  vec3 e = reflection(r,lod);
  const float anisotropy = .65;
  vec3 brush = normalize(b * .939373 + t * .342898);
  vec3 blur = brush * rough * (.169 + .23 * anisotropy);
  e = .53 * e + .235 * (reflection(normalize(r+blur),lod) + reflection(normalize(r-blur),lod));
  e = e * (.77 + .055 * light) + vec3(.006, .009, .012);
  e *= 1. + satin * (.34 * lines + .115 * fine.y + .10 * fleck);

  float facing = clamp(dot(n,v),0.,1.);
  float fresnel = pow(1.-facing,5.);
  vec3 f0 = mix(vec3(1.,.619,.237),vec3(1.,.746,.327),edge);
  f0 = mix(f0, vec3(1.,.79,.374),pick * .72);
  const float metalness = .94;
  const float clearcoat = .12;
  vec3 spec = mix(mix(vec3(.04),f0,metalness),vec3(1.),fresnel);
  spec += clearcoat * mix(.04,1.,fresnel) * .65;
  float ao = mix(1.,.15 + .66*spread + .10*pick,joint);
  ao *= mix(1.,mix(.4,.9,smoothstep(.02,.18,thick)),inside);
  ao *= finish.z;
  ao *= mix(1.,.13 + .13*smoothstep(-.19,.17,point.z),wall*(1.-edge));
  ao *= mix(1.,.66+.34*abs(vNormal.z),edge);
  ao *= 1. - .22 * wall * (1.-edge) * smoothstep(.08,.18,abs(point.z));
  // 깎은 안쪽 테두리와 조각 사이의 접촉 음영.
  float rim = .8660254 * point.y + .5 * abs(point.x);
  float join = .5 * point.y - .8660254 * abs(point.x);
  ao *= 1. - face * .28 * exp(-100. * abs(join)) * (1. - spread);
  ao *= 1. - face * .14 * exp(-45. * abs(rim-.16));
  float high = mix(neighbour.x,neighbour.y,step(0.,point.x)) * (1.-spread);
  ao *= 1.-.72*high*exp(-14.*max(join,.0))*face;
  float turned = (1. - smoothstep(.69,.70,radius)) * face;
  float grooves = sin(radius*1441.) * clamp(1. - fw*243.,0.,1.);
  ao *= 1. + turned * (.047*grooves - .048);
  ao *= 1. - .22*ring;
  ao *= 1. - sink * (.22+.71*centre);
  vec3 radiance = spec * (e * ao * intensity) + vec3(.007,.005,.002);
  float mask = max(edge,face);
  radiance *= 1. + pick * (.28 + .39 * mask);
  radiance += vec3(.28,.17,.050) * pick * (.19 + mask);
  float border = max(edge,exp(-48.*max(0.,join))*face);
  vec3 seamLight = mix(vec3(1.,.88,.54),vec3(.2,1.,.72),smoothstep(.15,.4,ai));
  radiance += vec3(1.,.79,.38)*ai*(.75+.33*mask);
  radiance += seamLight * ai * (4.*border + 6.*joint);
  radiance += vec3(.18,.52,.36) * (pick+ai*3.) * centre * sink;
  vec3 color = film(radiance);
  float shine = .47+.35*dot(normalize(vec3(-.62,.47,.66)),radial);
  color = mix(color,vec3(.21,.145,.071),.73*mark*face);
  color = mix(color,vec3(1.,.922,.709),shine*glint*face);
  color = mix(color,mix(vec3(.12,.085,.042),vec3(.59,.432,.194),(.5+.5*hole.y/.019)),centre*sink*.82*(1.-max(pick,ai*2.)));
  color += (.04 * lines + fleck * .022) * satin;
  gl_FragColor = vec4(color,1.);
}
`

export function metal(studio, grain, axis) {
  const angle = (4.5 - axis) * Math.PI / 3
  const uniforms = {
    studio: { value:studio }, grain: { value:grain },
    press: { value:new Vector2(Math.sin(angle), Math.cos(angle)) },
    neighbour:{value:new Vector2()},
    dent: { value:0 }, yaw: { value:0 }, light: { value:0 }, pick: { value:0 },
    ai: { value:0 }, spread: { value:0 }, intensity: { value:1 }
  }
  return new ShaderMaterial({ uniforms, vertexShader, fragmentShader })
}

export function shadow() {
  return new ShaderMaterial({
    transparent:true,
    depthWrite:false,
    uniforms:{ power:{value:1} },
    vertexShader:`
      varying vec2 vUv;
      void main() {
        vUv = (uv - .5) * 2.;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }
    `,
    fragmentShader:`
      uniform float power;
      varying vec2 vUv;
      void main() {
        vec2 u = vUv;
        float a = .42 * exp(-dot(u,u)*5.) + .27 * exp(-dot(u*vec2(1.,2.),u*vec2(1.,2.))*13.);
        gl_FragColor = vec4(.016,.023,.013,power*a);
      }
    `
  })
}
