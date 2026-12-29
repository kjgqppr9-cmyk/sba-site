// 장면 2. 비어 있는 모서리에 원래 변의 자취를 남기고, 안쪽 띠의 가루를 틈으로 보낸다.
export const lossShader = `
uniform float leakFlow;
void loss(inout vec2 xy,inout float z,inout float px,inout float lum,inout float mark) {
  float a=position.x, k=look.z, seed=look.w, p=life.x, q=life.y;
  float dist=distance6(a,4.);
  vec2 socket=star(4.);
  // 두 방향의 빛이 금실을 타고 내려와 빈 별 앞에서 사그라진다.
  float pulse=pow(.5+.5*cos(6.2831853*(clock*.34+dist*.61)),12.);
  if(k==0. || k==4.) {
    float rim=smoothstep(.39,.68,dist);
    lum*=1.+gap*rim*1.45*pulse;
    if(k==0. && dist<.61) {
      float ghost=gap*(1.-smoothstep(.43,.60,dist));
      // 실선의 흔적은 변 위에 드문드문 남은 작은 빛알로만 보인다.
      vec2 fleck=vec2(p-.5,q-.5)*(.005+.024*seed);
      xy=mix(xy,hex(a)+fleck,ghost);
      z*=1.-ghost;
      float trace=step(.75-.135*mobile,seed)*smoothstep(.012,.091,dist);
      trace*=(.28+.54*q*q)*(.74+.26*pulse);
      lum=mix(lum,trace,ghost);
      px=mix(px,1.52+1.09*p+.33*mobile,ghost);
    }
  }
  if((k==3. || k==9. || k==12.) && dist<.72)lum*=1.-gap*(1.-smoothstep(.24,.72,dist));
  bool vacant=k==4. && dist<.01;
  bool grain=k==7. && dist<.43 && position.y>.17;
  if(!vacant && !grain)return;
  // 자리를 바꾸는 순간에는 양쪽 모두 투명하다. 각 알은 저마다 다른 시각에 떨어진다.
  if(gap<.32) {
    lum*=1.-smoothstep(.05,.32,gap);
    return;
  }
  float reveal=smoothstep(.32,.86,gap);
  if(vacant) {
    mark=13.;
    xy=socket;
    // 5초에 한 번, 먼저 약하게 들고 다시 밝아진 뒤 긴 여운만 남는다.
    float t=fract(.2*clock+.18);
    float spark=bell((t-.111)/.063)*.52+bell((t-.265)/.109);
    float after=smoothstep(.14,.26,t)*(1.-smoothstep(.31,.91,t));
    float flutter=.88+.08*sin(24.*clock)+.04*sin(37.*clock+.9);
    px=138.+24.*mobile;
    lum=reveal*(.102+(.91*spark+.62*after)*flutter);
  } else {
    // 양쪽 안쪽 궤도에서도 틈을 향해 가느다란 빛이 휘어 들지만 한 뼘 앞에서 멎는다.
    if(q<.29) {
      float side=sign(a-4.);
      float t=fract(life.z+clock*(.39+.047*p));
      float lane=floor(10.*q);
      vec2 start=hex(4.+side*.62)*(.58+.13*lane);
      vec2 bend=star(4.+side*.12)*(.64+.11*lane);
      vec2 aim=socket*.965+star(4.+side*1.5)*.036;
      xy=mix(mix(start,bend,t),mix(bend,aim,t),t)+.016*(p-.5)*socket;
      z*=.49;
      px=1.8+1.37*seed;
      lum=reveal*(.36+.66*p)*smoothstep(.0,.18,t)*(1.-smoothstep(.67,.91,t));
      return;
    }
    float t=fract(life.z+clock*(.29+.16*p));
    float spread=(p+q+seed-1.645)*(.012+.27*t*t);
    float drift=-.17*t+.115*t*t+.034*t*sin(7.*t+3.14*p);
    xy=socket+turn(.21)*vec2(drift+spread,-.003-.27*t-.88*t*t);
    z=(q-.5)*(.022+.41*t);
    px=(1.8+3.7*seed*seed)*(.88+.24*t);
    float fade=smoothstep(.01,.16,t)*(1.-smoothstep(.61,1.,t));
    float amount=.53+.47*leakFlow;
    lum=reveal*fade*(.42+1.14*q*q)*smoothstep(.32+.45*seed,1.,gap);
    lum*=1.-smoothstep(amount-.18,amount+.025,p);
  }
}
`
