import { lossShader } from './loss.js'
import { courseShader } from './course.js'

// 빛알은 같은 원근 카메라에 투영한다. 한 변의 거리 1, 여섯 변을 다 지나면 6이다.
export const vertexShader = `
attribute vec4 look, life;
attribute float path;
uniform sampler2D figures;
uniform float row, form, passage, settle, travel, sunrise;
uniform float clock, intro, breath, selected, age, hero, pointScale, cloudScale, energy;
uniform float gap, spread, quiet, finale, road, inflow, gold, lap, gain, missing;
uniform float sweep5;
uniform vec2 cursor, pointer, button, buttonSize, focusArc;
uniform float css, mobile, dpr, day, recall, automatic, course;
uniform float attract, call, ratio, height, restore;
varying vec4 light;
const float unit = 1.047197551;
vec2 star(float a) { return vec2(sin(a*unit),cos(a*unit)); }
vec2 hex(float a) { float k=floor(a); return mix(star(k),star(k+1.),fract(a)); }
float distance6(float a,float b) { return abs(mod(a-b+3.,6.)-3.); }
float bell(float x) { return exp(-x*x); }
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
${courseShader}
${lossShader}
vec4 shape(float index) {
  // 조각 하나를 세 줄에 나눠 작은 그래픽 장치에서도 2,048픽셀 폭을 넘기지 않는다.
  vec4 samplePoint=texture2D(figures,vec2(fract(path*3.),(index*3.+floor(path*3.)+.5)/18.));
  vec3 p=samplePoint.xyz;
  float part=floor(samplePoint.w*.25);
  float edge=samplePoint.w-part*4.;
  float spark=0., alpha=1.;
  if(index<.5){
    float beat=fract(clock*1.1);
    p*=1.+.035*(bell((beat-.21)/.065)+.57*bell((beat-.41)/.085));
    if(part>0.)spark=1.63+2.48*bell((p.x+.75-1.5*beat)/.093);
    else alpha=mix(.47,.96,smoothstep(.025,.142,abs(p.y)))*mix(.8,1.,smoothstep(.71,1.2,edge));
  } else if(index<1.5){
    vec2 c=part<1.5?vec2(-.235,-.108):vec2(.304,.162);
    p.xy=c+turn(clock*(part<1.5?.36:-.54))*(p.xy-c);
  } else if(index<2.5){
    if(part>0.) {
      p.z+=.074*sin(clock*2.2-p.x*6.)*(p.x-.093)/.37;
      spark=.42;
    }
  } else if(index<3.5){
    if(part>0.)spark=1.65*bell((p.x-.61*sin(clock*1.4+part*1.3))/.059);
  } else if(index<4.5){
    if(part>0.){
      float cycle=fract(clock/1.6+(part-1.)/3.);
      vec2 center=vec2(.047,0.);
      p.xy=center+normalize(p.xy-center)*(.275+.36*cycle);
      spark=1.3*(1.-cycle);
      alpha=smoothstep(0.,.085,cycle)*(1.-smoothstep(.87,1.,cycle));
    }
    p.xy=turn(.349)*p.xy;
    p.xz=turn(-.15)*p.xz;
  } else {
    if(part>0.){
      float cycle=fract(clock/2.4+(3.-part)/3.);
      p.y+=.028*(1.-smoothstep(0.,.24,cycle)+smoothstep(.76,1.,cycle));
      spark=1.2*bell((cycle-.26)/.081);
    }
    alpha*=mix(part>0.&&edge>1.5&&edge<1.6?.74:.24,1.,smoothstep(-.055,.028,p.z));
    p.yz=turn(.49)*p.yz;
    p.y+=.032;
  }
  float scale=index<.5?1.105:index<1.5?1.16:index<2.5?1.115:index<3.5?1.112:index<4.5?1.165:1.295;
  p*=scale;
  float yaw=.19+.376*sin(clock*.69+.47);
  if(index>2.5 && index<3.5)yaw=.19+.285*sin(clock*.79+.35);
  if(index>3.5 && index<4.5)yaw=-.125+.28*sin(clock*.69);
  p.xz=turn(yaw)*p.xz;
  p.yz=turn(-.072)*p.yz;
  float power=alpha*mix(.355,1.09,smoothstep(-.24,.21,p.z-.16*p.x));
  float sheen=.88+.22*smoothstep(-.58,.56,p.y-.48*p.x);
  return vec4(p,power*sheen*(.27+edge*1.08+spark));
}
void main() {
  float a=position.x, r=position.y, z=position.z;
  float px=look.x, lum=look.y, kind=look.z, seed=look.w;
  float p=life.x, q=life.y, v=life.z;
  bool anchor=kind==4., bloom=kind==5.||kind==6.;
  bool dust=kind==2.||kind==8.;
  float mint=0., fall=1., hue=seed;
  // 별무리와 원경의 먼지만 각자의 속도로 공전한다.
  if (kind==1.) a+=clock*(.02+.04*p);
  if (dust) a+=clock*(.005+.01*p);
  if (kind==3.) {
    float ph=fract(clock/(18.+47.*p)+v-.011*life.w);
    r=(1.32+.83*position.y)*(1.-.92*pow(ph,1.8));
    a+=.268*ph*ph;
    z*=1.-ph*.55;
    lum*=smoothstep(0.,.14,ph)*(1.-smoothstep(.95,1.,ph))*(.68+.59*ph);
    hue+=.32*ph;
  }
  if(kind==9.) {
    float ph=fract(clock/(5.2+position.y*7.4)+v-.036*life.w);
    r=1.79-1.75*pow(ph,1.24);
    float offset=r-1.;
    float arc=max(0.,offset)/.66;
    a+=offset>0.?-.19*arc-.55*pow(arc,1.58):-.28*offset+1.08*offset*offset;
    a+=(p-.5)*(.03+.24*abs(offset));
    z*=.27+abs(offset);
    lum*=smoothstep(0.,.14,ph)*(1.-smoothstep(.92,1.,ph));
    hue=.82;
  }
  if(kind==12.){
    float t=r;
    float branch=sin(2.4*a);
    r=1.+.66*t+.009*p*sin(t*3.14);
    a+=-.19*t-.55*pow(t,1.58)+(.011+.058*t)*p*sin(4.4*t+.55*branch)+.009*(q-.5);
    z=.18*t*p;
    lum*=(.54+.46*pow(.5+.5*cos(18.*t+1.9*clock+branch),2.))*(1.-smoothstep(.40,1.,t));
    hue=.93;
  }
  float d=distance6(a,4.);
  float place=1.-smoothstep(.04,1.045,d);
  float hole=place*smoothstep(.18,.82,r);
  float outer=smoothstep(.68,.96,r);
  float target=distance6(a,selected);
  float held=(1.-smoothstep(.16,.84,target))*form*smoothstep(.67,.94,r);
  if(hero>0.) {
    // 시연은 한 줄기만 옆 별로 건넨다. 직접 눌렀을 때만 양쪽으로 파문을 더한다.
    float distanceToLight=distance6(a,focusArc.x);
    float glint=hero*focusArc.y*smoothstep(.68,.96,r);
    float spot=glint*bell(distanceToLight/.285);
    float wave=selected<0.?0.:(1.-automatic)*hero*bell((target-age/.55)/.235)*
      smoothstep(.39,.92,r)*smoothstep(.0,.21,age);
    lum*=1.+.32*hero*focusArc.y+.46*glint*bell(distanceToLight/.89)+1.32*spot+1.8*wave;
    px*=1.+.07*hero*focusArc.y+spot*(anchor?.28:.23)+.25*wave;
  }
  if(anchor) {
    px*=1.+.8*held*spread;
    z+=.45*held*spread;
    lum*=1.+.64*held*spread;
  }
  // 한 힘이 빠져나갈 때는 그 변의 알갱이가 빈자리로 새고, 다른 다섯 별은 남는다.
  float wedge=gap*(1.-smoothstep(.467,.605,d));
  float gapArc=wedge*smoothstep(.016,.108,r);
  lum*=1.-max(.962*hole*missing,max(.885*hole*gap,.96*gapArc));
  // 부서진 힘의 양편은 안으로 접히고, 겹마다 끊긴 끝에서만 작은 불씨가 남는다.
  float torn=gap*bell((d-.624)/.151)*smoothstep(.09,.45,r);
  if(kind==7.){
    lum*=1.+torn*(.63+1.18*p);
    r*=1.-torn*(.085+.06*seed);
  }
  if(kind!=0. && !anchor)r*=1.-gap*hole*.23;
  float currentStar=selected<0.?0.:1.-smoothstep(.16,.84,target);
  float cluster=1.-smoothstep(.032,.19,abs(fract(a+.5)-.5));
  float line=smoothstep(.9,.995,r)*cluster;
  if(!anchor)lum*=mix(1.,.145+.82*line,spread);
  if(kind==7.)lum*=1.-.81*form;
  lum*=1.-.45*spread*(1.-currentStar)*form;
  r*=1.+.176*spread*outer;
  if(anchor)z+=.15*spread;
  // 마지막에는 안쪽의 몇 가닥이 밖으로 이어져 PC 열네 겹, 휴대폰 열 겹이 된다.
  if(finale>0. && (kind==7. || kind==0.)){
    float weave=max(finale,smoothstep(.44,.88,recall));
    float inner=mobile>.5?4.:8.;
    // 넓어진 바깥 다섯 가닥에는 둘레만큼 더 많은 알을 보낸다. 주 궤도는 원래 변이 맡는다.
    float share=mobile>.5?.38:.235;
    float slot=seed<share?floor(seed*inner/share)-inner:floor((seed-share)*5./(1.-share));
    if(slot>=2.)slot+=1.;
    if(kind==0.){
      if(seed<.565)slot=2.;
      else{slot=floor((seed-.565)*5./.435); if(slot>=2.)slot+=1.;}
    }
    float radius=slot<0.?mix(.265,.77,1.+(slot+1.)/(inner-1.)):
      (slot<1.?.84:slot<2.?.92:slot<3.?1.:slot<4.?1.12:slot<5.?1.24:1.38);
    if(mobile>.5){
      // 휴대폰은 제목이 은하 아래에 있다. 왼쪽과 오른쪽 끝이 잘리지 않게 안쪽까지 고르게 쓴다.
      radius=slot<0.?mix(.143,.498,1.+(slot+1.)/3.):
        (slot<1.?.628:slot<2.?.731:slot<3.?1.:slot<4.?.831:slot<5.?.918:1.09);
    }
    float curl=sin(fract(a)*3.141593);
    float filament=.006*sin(12.*a+slot*1.46+clock*.27)*curl;
    float drift=(p+q+v-1.5)*(.006+.013*step(.65,q));
    if(kind==0.)drift=(r-1.)*(slot==2.?1.:.64);
    r=mix(r,radius+drift+filament,weave);
    z*=1.-weave*(kind==7.?.74:.33);
    float ridge=slot<0.?mix(.64,2.7,smoothstep(.54,.82,radius)):
      (slot<1.?1.56:slot<2.?2.19:slot<3.?1.14:slot<4.?2.1:slot<5.?1.6:1.26);
    if(mobile>.5 && slot<0.)ridge=1.48;
    lum*=mix(1.,ridge,finale);
    px*=1.+finale*(kind==7.?.19:.07)*smoothstep(.52,.84,radius);
  }
  if(anchor)px*=1.+.25*finale;
  vec2 xy=hex(a)*r;
  if(kind==1.||dust||kind==9.||kind==12.)xy=star(a)*r;
  float mark=kind;
  // 흘러나가는 꼬리가 방향을 바꾸더라도 비어 있는 부채꼴 안을 다시 메우지 않는다.
  if(gap>0.){
    float along=max(.01,dot(xy,star(4.)));
    float across=abs(dot(xy,star(5.5)));
    float empty=(1.-smoothstep(.455*along,.628*along,across))*
      smoothstep(.07,.19,along)*(1.-smoothstep(.69,.94,along));
    lum*=1.-.86*gap*empty;
    loss(xy,z,px,lum,mark);
  }
  // 이웃 궤도의 원래 빛알을 바깥에서 끌어들여 네 번째 별과 양쪽 변에 끼운다.
  float incoming=restore*(1.-smoothstep(.05,.90,d))*outer;
  if(incoming>0.){
    float t=clamp(inflow*1.35-.35*seed,0.,1.);
    float tail=1.-t;
    vec2 river=star(4.-.44*tail*tail+.09*(q-.5))* (1.+.97*tail);
    float join=(1.-smoothstep(.32,.95,t))*incoming;
    // 가루만 흘러들게 하고 잔불이 있던 별은 원래 꼭짓점에서 다시 켜진다.
    if(!anchor){
      xy=mix(xy,river,join);
      z+=.19*join;
    }
    lum+=look.y*incoming*(1.-gold)*smoothstep(.05,.42,inflow)*(.64+1.32*bell((t-.74)/.28));
    mint=(1.-gold)*smoothstep(.0,.19,inflow)*smoothstep(.02,.36,incoming);
  }
  float distanceAround=mod(a-4.+6.,6.);
  float passed=lap*6.-distanceAround;
  float beam=bell(passed/.22)+.59*bell((passed-.31)/.42);
  beam*=restore*outer*smoothstep(0.,.056,lap)*(1.-smoothstep(.96,1.,lap));
  lum*=1.+5.4*beam+.37*restore*smoothstep(0.,.22,passed);
  px*=1.+.67*beam;
  if(!anchor && !bloom)lum*=1.+.18*finale;
  if(kind==7.)px*=1.+.19*finale;
  // 작은 갈림점에는 먼 별이 덜 보이게 한다. 여섯째 장면에서는 같은 빛알이 천천히 흩어진다.
  lum*=1.-road*(dust||kind==3.?.86:kind==12.||kind==9.?.5:.04);
  if(quiet>0.){
    vec2 freePos=star(6.*q+clock*.011)*sqrt(v)*1.23;
    freePos.x+=.25;
    float mote=step(.77,seed)*(1.-smoothstep(.77,1.27,length(freePos)));
    float tiny=1.25+2.27*fract(5.7*seed+v);
    float dustLight=mote*(.33+.66*abs(p));
    if(recall>0.){
      // 저녁에는 여섯 별과 바깥 변이 먼저 자리를 잡고 안쪽 궤도가 뒤따른다.
      // 모이는 중간에도 별이 변 밖으로 튀지 않도록 별과 변의 도착 시각을 같이 쓴다.
      bool rim=anchor||kind==0.;
      float t=clamp((recall-.067*seed)/.933,0.,1.);
      float approach=rim?smoothstep(.06,.355,recall):smoothstep(.03,.405,t);
      float lock=rim?smoothstep(.10,.335,recall):smoothstep(.098,.448,t);
      float home=smoothstep(.59,1.,t);
      float lane=.195+.126*floor(6.*seed)+(.012+.042*v*v)*(q-.5);
      float targetR=rim?1.+.64*(r-1.):lane;
      float angle=a+(rim?.26:.76)*(1.-lock);
      float ring=mix(1.59+.43*v,targetR,lock);
      vec2 spiral=hex(angle)*ring;
      vec2 sweep=mix(freePos,spiral,approach);
      xy=mix(sweep,xy,home);
      z*=mix(rim?.43*approach:.0,1.,home);
      float thread=kind==7.?(.48+.83*v):kind==0.?(.64+.95*seed):0.;
      if(anchor)thread=.94;
      if(kind==1.)thread=.33+.40*p;
      if(kind==1.)xy=mix(xy,star(a)*r,lock*(1.-home));
      float lit=thread*smoothstep(.16,.95,approach);
      float moving=lum;
      lum=mix(mix(dustLight,lit,approach),lum,home);
      if(kind==12.||kind==9.){
        float stream=smoothstep(.30,.64,recall);
        xy=mix(xy,star(a)*r,stream);
        lum=mix(lum,moving*mix(kind==9.?.41:.32,1.,home),stream);
      }
      float flare=smoothstep(.26,.47,recall);
      float size=rim?(anchor?.83*px:mix(tiny,px,.52)):(kind==7.?tiny*.89:tiny);
      px=mix(mix(tiny,size,anchor?flare:approach),px,home);
    }else{
      xy=mix(xy,freePos,quiet);
      z*=1.-quiet;
      if(anchor || bloom)lum*=1.-smoothstep(.03,.50,quiet);
      lum=mix(lum,dustLight,quiet);
      px=mix(px,tiny,quiet);
    }
    if(bloom||kind==11.)lum*=1.-smoothstep(.0,.38,quiet);
  }
  // 모든 궤도·꼭짓점에 단 하나의 호흡값을 적용한다.
  if(!dust)xy*=breath;
  vec3 dest=vec3(xy,z);
  float delay=.41*p+.16*q;
  float t=clamp((intro-delay)/(1.67+.20*v),0.,1.);
  fall=hero*pow(1.-t,3.);
  if(!dust) {
    float wind=(1.-t)*(.27+.91*q)*hero;
    vec3 birth=vec3(star(a+(p-.5)*1.34+wind)*(1.6+v*1.2),(q-.5)*2.6);
    if(kind==1.||kind==3.)birth.xy*=.12+.82*seed;
    if(kind==1.)birth.z*=.56;
    dest=mix(dest,birth,fall);
    lum*=mix(1.,.44+.56*q,sqrt(fall));
    // 빠르게 날아드는 가루는 차츰 밝아지고, 도착한 뒤에는 본래 밝기를 유지한다.
    lum*=1.-hero*.39*(1.-smoothstep(.48,1.,t));
    if(anchor||bloom)lum*=1.-smoothstep(.01,.44,fall);
  }
  if(form>0. && path>0.){
    // 줄 사이 전환과 멎은 뒤의 완성 속도는 화면이 결정한다. 여기서 다시 가속하지 않는다.
    float id=floor(row), crossfade=fract(row);
    vec4 start=shape(id), end=shape(min(id+1.,5.));
    vec4 figure=mix(start,end,crossfade);
    float arc=sin(3.141593*crossfade);
    figure.xy+=arc*(.07+.13*seed)*vec2(-(end.y-start.y),end.x-start.x);
    figure.z+=arc*.19*(q-.5);
    vec3 startPos=dest;
    dest=mix(dest,figure.xyz,form);
    dest.xy+=sin(3.141593*form)*.13*vec2(-startPos.y,startPos.x);
    float depth=smoothstep(-.27,.19,figure.z);
    px=mix(px,(2.59+1.54*seed)*(.858+.329*depth),form);
    lum=mix(lum,figure.w*(.74+.84*q),form);
    hue=mix(hue,.86,form);
  }
  if(form>0. && kind==3. && life.w==0. && seed>.83){
    float k=row;
    float band=fract(v+clock*.16);
    vec3 link=vec3(star(k)*(.62+.56*band)+star(k+1.5)*(.005*seed+.05*sin(band*3.141593)),.24*band);
    dest=mix(dest,link,form);
    lum=mix(lum,.74*bell((band-.7)/.56)*smoothstep(.0,.12,band)*(1.-smoothstep(.88,1.,band)),form);
    px=mix(px,1.75,form);
  }
  if(course> -1. && course<4.){
    // 첫 단계로 모이고 마지막 단계에서 풀릴 때도 화면이 준 진행률을 쓴다.
    float show=min(1.,min(course+1.,4.-course));
    float page=clamp(course,0.,3.);
    float id=floor(page);
    float turnPage=fract(page);
    float lit=show*(1.-smoothstep(.0,.86,distance6(a,id+turnPage)))*outer;
    lum*=1.+1.1*lit;
    if(anchor)px*=1.+lit*.41;
    lum*=1.-.914*show*(1.-smoothstep(.57,.91,r));
    lum*=1.-mobile*.72*show;
    if(anchor)px*=1.-mobile*.42*show;
    if(path>0.){
      vec4 start=coursePoint(id,path,p,q,seed);
      vec4 end=coursePoint(min(id+1.,3.),path,p,q,seed);
      vec4 mark=mix(start,end,turnPage);
      mark.z+=.18*sin(3.141593*turnPage)*(q-.5);
      dest=mix(dest,mark.xyz*(1.+.21*mobile),show);
      px=mix(px,(2.42+1.08*seed)*(1.-.17*mobile),show);
      lum=mix(lum,mark.w*(.68+.48*v),show);
      hue=mix(hue,.9,show);
      mint=show*.16;
    }
  }
  float blink=.84+.16*sin(clock*(.6+1.9*q)+v*39.);
  if(anchor||bloom)blink=.93+.07*sin(clock*1.2+seed*8.);
  float depth=dest.z;
  dest.xy+=cursor*(.085*depth);
  // 새벽의 바깥 별과 실은 같은 면에, 안쪽은 터널에서 지나온 층별로 묶는다.
  // 겹마다 유한한 각을 보간해 오래 머문 뒤 되감아도 회전이 갑자기 빨라지지 않는다.
  if(road>0.){
    float band=kind==7.?1.+floor(life.w*.5):0.;
    float phase=clock*(.43+.081*band)+1.91*band;
    float arc=sweep5-.5;
    float spin=(.21+.067*band)*sin(phase*.72)+arc*(mod(band,2.)<.5?.56:-.76);
    dest.xy=turn(road*spin)*dest.xy;
    dest.yz=turn(road*(.23+.105*band)*cos(phase*.83))*dest.yz;
    dest.xz=turn(road*((.34+.109*band)*sin(phase)+.33*arc))*dest.xz;
    float nearSide=smoothstep(-.41,.42,dest.z);
    float sweep=bell(distance6(a,clock*.68+band*.73+sweep5*2.)/.29);
    lum*=mix(1.,.63+nearSide*.88+.74*sweep,road);
    if(kind==7.)px*=1.+road*(.32+.31*nearSide);
    if(anchor){px*=1.+.26*road;lum*=1.+road*(.52+.58*sweep);}
    if(kind==5.){
      px*=1.+.62*road;
      lum*=1.+road*(.72+1.62*bell((arc+.23)/.15)+.23*sin(clock*2.3));
    }
  }
  vec4 eye=modelViewMatrix*vec4(dest,1.);
  // 여덟 겹의 궤도를 앞뒤로 펼친다. 시야 밖으로 지나간 빛은 수평선 너머에 다시 모인다.
  if(passage>0.){
    float deck=kind==7.?1.8-.8*life.w:1.8;
    vec2 tunnel=dest.xy;
    float glow=1.;
    if(kind==7.){
      tunnel=hex(a)*(.952+.038*p+.011*(v-.5));
      glow=1.75;
      px*=1.+.21*passage;
    } else if(kind==3.||kind==9.||dust||kind==1.||kind==10.||kind==11.){
      float flight=fract(.093*clock+v-life.w*.043);
      deck=-4.1+5.86*flight;
      float edge=floor(a+.5)+.076*(q-.5);
      tunnel=hex(mix(a,edge,kind==3.?.82:.0))*(.78+.39*q);
      glow=smoothstep(0.,.10,flight)*(1.-smoothstep(.91,1.,flight))*(kind==3.?1.68:.82);
    } else if(bloom){
      deck=kind==5.?-4.65:1.8;
      glow=kind==5.?.71+sunrise*2.45:.18;
      if(kind==5.)px*=1.+1.37*sunrise;
    }
    float fromEye=5.-travel-deck;
    eye.xy=mix(eye.xy,tunnel,passage);
    eye.z=mix(eye.z,deck-5.+travel*(1.-settle),passage);
    if(fromEye<=0.){
      eye.z-=7.2*(1.-settle);
      glow*=smoothstep(.0,.49,-fromEye);
    }
    lum*=mix(1.,glow,passage)*smoothstep(.5,1.5,-eye.z);
    if(eye.z>-.055)eye.z=-.055;
  }
  float perspective=min(3.05,5./max(.1,-eye.z));
  gl_Position=projectionMatrix*eye;
  // 스크린 좌표에서 끌어당겨 깊이가 다른 별도 손가락과 같은 곳으로 모인다.
  vec2 uv=.5*gl_Position.xy/gl_Position.w+.5;
  vec2 delta=(pointer-uv)*vec2(ratio,1.);
  float force=attract*(1.-road)*(1.-smoothstep(.02,mobile>.5?.22:.18,length(delta)));
  if(!anchor)uv=mix(uv,pointer,force*(.13+.36*q));
  lum*=1.+.34*force;
  // 버튼 중심은 비워 두고 바깥 가장자리만 따라간다. 줄과 둥근 양 끝의 밀도는 같다.
  if(call>0. && (kind==0.||kind==7.) && v<(mobile>.5?.043:.044)){
    float dist=length((uv-button)*vec2(1.,1./ratio));
    // 휴대폰에서는 별자리와 버튼 사이에 제목이 있다. 글을 지나가는 동안은 아주 약하게 한다.
    float gather=call*(mobile>.5?1.:1.-smoothstep(.375,.435,dist));
    float reach=max(0.,buttonSize.x-buttonSize.y);
    float radius=buttonSize.y+css*(2.+16.*p*p);
    float halfLen=2.*reach+3.141593*radius;
    float pathLen=fract(q+.014*clock)*2.*halfLen;
    float offset=mod(pathLen,halfLen)-2.*reach;
    vec2 border=offset<0.?vec2(offset+reach,radius):
      vec2(reach+radius*sin(offset/radius),radius*cos(offset/radius));
    border*=pathLen<halfLen?1.:-1.;
    uv=mix(uv,button+border/vec2(ratio,1.),gather);
    px=mix(px,2.6+2.55*seed,gather);
    lum*=(1.+.64*gather)*(1.-mobile*.86*sin(3.141593*gather));
  }
  gl_Position.xy=(uv*2.-1.)*gl_Position.w;
  float pointSize=max(1.3,px*perspective*(anchor||bloom||kind==8.?cloudScale:pointScale));
  // 근거리의 빛알이 새벽에 갈색 방울로 뭉치지 않도록 정점과 가루를 구분한다.
  if(!anchor&&!bloom)pointSize=mix(pointSize,min(pointSize,dpr*mix(12.,3.5,day)),max(passage,day));
  else if(day>0.)pointSize=mix(pointSize,min(pointSize,3.5*dpr),smoothstep(.05,.50,quiet)*smoothstep(.12,.52,day));
  gl_PointSize=pointSize;
  light=vec4(lum*blink*energy,mint,mark,hue);
}
`

export const fragmentShader = `
uniform float sunrise, road, clock;
varying vec4 light;
void main() {
  vec2 q=gl_PointCoord*2.-1.;
  float rr=dot(q,q);
  if(rr>1.)discard;
  float d=sqrt(rr), k=floor(light.z+.5);
  float e;
  if(k==4.||k==8.||k==13.) {
    float spin=(light.w-.5)*.91;
    q=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*q;
    // 세 축을 따라 떨어지는 여섯 갈래 회절광과 두 겹의 부드러운 빛무리.
    vec3 crossLine=abs(vec3(q.y,.8660254*q.x+.5*q.y,.8660254*q.x-.5*q.y));
    float x=min(crossLine.x,min(crossLine.y,crossLine.z));
    float reach=.74+.21*sin(light.w*8.+(x==crossLine.x?0.:x==crossLine.y?2.:4.));
    float ray=(exp(-x*133.)+.24*exp(-x*34.))*pow(max(0.,1.-d/reach),2.34);
    if(k==13.){
      // 나머지 다섯 별과 같은 회절축 위에서 한쪽으로 기우는 코랄 잔광.
      vec2 drift=vec2(sin(4.1*clock+.3),cos(3.1*clock))*.037;
      vec2 a=q+drift+vec2(.078,-.021),b=q-drift-vec2(.04,-.064);
      float haze=.48*exp(-dot(a,a)*32.)+.32*exp(-dot(b,b)*16.);
      float wick=3.72*exp(-rr*1000.)+.82*exp(-rr*192.);
      e=wick+haze+.139*exp(-rr*5.1)+.51*ray*(.66+.34*sin(clock*8.));
    } else e=4.*exp(-rr*779.)+1.74*exp(-rr*178.)+1.24*ray+.53*exp(-rr*24.)+.17*exp(-rr*4.8);
  } else if(k==5.) {
    float hexD=max(abs(q.x),.5*abs(q.x)+.8660254*abs(q.y));
    float radial=hexD*hexD;
    e=1.21*exp(-radial*133.)+.48*exp(-radial*25.)+.19*exp(-radial*4.35);
    if(sunrise+road>0.){
      float axis=min(abs(q.y),abs(.8660254*abs(q.x)-.5*abs(q.y)));
      e+=(sunrise+road)*(exp(-axis*123.)*exp(-5.85*d)+2.6*exp(-510.*rr));
      e+=road*(exp(-axis*220.)+.32*exp(-axis*46.))*exp(-2.65*d);
    }
  } else if (k==11.) {
    e=.84*exp(-rr*3.63);
  } else if(k==6.) {
    e=.40*exp(-rr*19.)+.34*exp(-rr*3.6);
  } else {
    e=1.72*exp(-rr*5.85)+.22*exp(-rr*2.7);
  }
  e*=light.x*(1.-smoothstep(.76,1.,d));
  gl_FragColor=vec4(e*(1.-light.y),e*light.y,e*light.w,k==13.?e:0.)*.25;
}
`
