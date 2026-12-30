// 과정 네 줄의 뜻을 노트북, 펼친 책, 카드 여섯 장, 보고 말풍선으로 그린다.
// 사진·문자 없이 기존 궤도 빛알만 사용한다.
export const courseShader = `
vec2 border(float a) {
  float s=fract(a)*4.;
  if(s<1.)return vec2(2.*s-1.,1.);
  if(s<2.)return vec2(1.,3.-2.*s);
  if(s<3.)return vec2(5.-2.*s,-1.);
  return vec2(-1.,2.*s-7.);
}
vec4 coursePoint(float stage,float u,float a,float b,float seed){
  vec2 edge=border(a);
  vec2 fill=vec2(2.*a-1.,2.*b-1.);
  vec3 pos=vec3(0.);
  float glow=1.;
  if(stage<.5){
    if(u<.57) {
      pos=vec3(vec2(.47,.298)*(u<.30?edge:fill),-.057);
      pos.y+=.078;
      glow=u<.30?1.47:.16;
    }else if(u<.81){
      vec2 key=u<.72?edge:fill;
      pos=vec3(key.x*(.53-.065*key.y),-.285+key.y*.069,.15-.205*key.y);
      glow=u<.72?1.28:.36;
    }else{
      float r=.127*(b<.54?1.:sqrt(b));
      pos=vec3(r*hex(6.*a),.021);
      pos.y+=.078;
    }
  }else if(stage<1.5) {
    float side=u<.5?-1.:1.;
    float layer=fract(u*2.);
    vec2 page=layer<.32?edge:fill;
    float x=.5*page.x+.5;
    float y=.343*page.y-.078+.116*sin(2.24*x);
    float z=.096*sin(3.141593*x)-.06;
    if(layer>.69) {
      float k=floor(5.*b);
      x=.12+.75*a;
      y=.102-.091*k+.111*sin(2.24*x);
      z+=.027;
    }
    pos=vec3(side*x*.51,y,z);
    glow=layer<.32?1.47:layer<.69?.22:1.;
  }else if(stage<2.5) {
    float i=floor(u*6.), layer=fract(u*6.);
    vec2 card=(layer<.42?edge:fill)*vec2(.148,.179);
    pos=vec3(card+vec2((mod(i,3.)-1.)*.358,.214-.428*floor(i/3.)),.02*cos(i*1.23+clock*.93));
    glow=layer<.42?1.29:.49;
    if(layer>.76){
      pos.y+=.018+.054*sin(5.7*a+i)-card.y;
      glow=1.32;
    }
  }else{
    if(u<.67){
      vec2 center=vec2(.361,.194);
      vec2 body=edge*center+.119*normalize(edge*edge*edge);
      pos=vec3(u<.42?body:fill*vec2(.45,.27),.025);
      pos.y+=.074;
      glow=u<.42?1.53:.14;
    }else if(u<.8){
      pos=vec3(mix(vec2(-.256,-.43),vec2(b<.5?-.286:-.061,-.221),a),.035);
    }else{
      float n=floor((u-.80)*15.);
      pos=vec3(vec2((n-1.)*.185,.077)+star(6.*a)*.046*sqrt(b),.075);
      glow=1.+1.22*bell((n-2.*fract(.55*clock))/.47);
    }
  }
  pos.xy=turn(-.11)*pos.xy;
  pos.yz=turn(.126)*pos.yz;
  pos.xz=turn(-.21+.147*sin(.72*clock))*pos.xz;
  pos.z+=.045*(seed-.5);
  return vec4(pos,glow);
}
`
