/* 스브설의 방식 — 사진의 밝기로 한 점씩 인화한다. 좌표는 육각 창 기준, 위에서 아래로 0…1. */
const common = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D photo;
uniform vec4 box;
uniform vec3 screen;
uniform vec2 eye;
// 사진 비율, 흩어진 거리, 전체 밝기, 회전 방향
uniform vec4 phase;
uniform float gleam;
uniform float crop, phone;
uniform int mode;
float hexagon(vec2 p){
  vec2 a=abs(2.*p-1.);
  return max(a.x,a.y+.46*a.x);
}
vec2 uv(vec2 p){return vec2(1.,0.)+vec2((p.x-.988)*crop,p.y)/.963;}
float lightness(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float shade(vec2 p){return mix(smoothstep(.055,.34,p.x),1.,phone);}
float rand(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
`;

const vertex = common + `
uniform vec2 grid, target;
out vec2 pos;
out vec4 light;
const vec2 corner[6]=vec2[](vec2(.5,0.),vec2(1.,.23),vec2(1.,.77),vec2(.5,1.),vec2(0.,.77),vec2(0.,.23));

void main(){
  int i=gl_VertexID;
  vec2 p;
  float depth=1.;
  gl_PointSize=1.;
  light=vec4(0.);
  if(mode==0){
    p=vec2(float(i&1),float(i>>1))*1.22-.11;
  }else{
    vec2 id=vec2(i%1024,i/1024);
    float a=rand(id+.1), b=rand(id+13.2), c=rand(id+25.1), d=rand(id+4.7);
    float scatter=phase.y, cover=phase.x, power=phase.z;
    float size, alpha;
    if(mode==1){
      p=(vec2(mod(float(i),grid.x),floor(float(i)/grid.x))+.1+.8*vec2(a,b))/grid;
      float lum=lightness(textureLod(photo,uv(p),0.).rgb);
      float rim=hexagon(p);
      float drift=smoothstep(.0,.65+.35*b,scatter)*(.48+.52*c);
      float density=(1.-smoothstep(.94,1.01,rim))*mix(1.,.14,scatter);
      density*=1.-.77*smoothstep(.73,.995,scatter);
      if(phase.w>0.) density*=1.-.62*smoothstep(.08,.48,scatter);
      float g=lum*lum;
      size=(box.z/grid.x)*(.62+.96*lum+.52*c);
      alpha=power*density*(1.-cover)*(.046+g*.92)*(.4+.6*d)*shade(p);
      depth+=drift*(b-.2);
      float angle=drift*(1.4+1.1*b)*phase.w;
      vec2 v=p-.5;
      vec2 swirl=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*v;
      float spread=phase.w>0. ? .34 : .62;
      p=mix(p,target,drift)+drift*(swirl*.5+vec2(a-.5,b-.5)*spread);
    }else{
      int j=i%6;
      float t=mode==3 ? 0. : a;
      vec2 axis=mix(corner[j],corner[(j+1)%6],t)-.5;
      float dust=(b-.33)*c*c*c;
      float curve=sin(3.14159*t);
      float filaments=sin(float(j)*13.+t*3.8+b*.9);
      float radius=1.017+dust*(.09+.35*d)+curve*(.007+.028*filaments);
      if(d<.19) radius=1.017+curve*(.015+.023*sin(t*4.+float(j)*1.5))+dust*.034;
      if(mode==3) radius=1.017;
      p=.5+axis*radius;
      float away=scatter*(.25+.75*d);
      p=mix(p,target,away*.75)+away*(vec2(a,b)-.5)*.8;
      float arc=cos(1.0472*(float(j)+t)-gleam);
      alpha=power*(1.-scatter)*(.16+.68*d*d)*mix(.38,1.,shade(p));
      alpha*=1.+.9*smoothstep(.95,1.,arc);
      size=mix(1.05,2.8,d*d)*(1.+.65*c)*(1.-phone*.23);
      if(mode==3){size=mix(152.,82.,phone);alpha=power*(1.-scatter)*mix(.56,1.,shade(p))*(1.+.38*smoothstep(.78,1.,arc));}
      depth=1.3+d*.86;
    }
    if(alpha<.009){gl_Position=vec4(2.,2.,0.,1.);pos=p;return;}
    gl_PointSize=max(1.,size*screen.z);
    light=vec4(mix(vec3(.88,.57,.16),vec3(1.,.94,.74),b),alpha);
  }
  pos=p;
  vec2 xy=box.xy+box.zw*p+eye*depth;
  gl_Position=vec4(xy/screen.xy*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;

const fragment = common + `
in vec2 pos;
in vec4 light;
out vec4 color;
void main(){
  if(mode>0){
    vec2 s=gl_PointCoord*2.-1.;
    float r=length(s);
    float intensity=1.-smoothstep(.09,1.,r);
    if(mode==3){
      float spike=min(abs(s.y),abs(abs(s.x)*.866-abs(s.y)*.5));
      intensity=exp(-r*5.)*.54+exp(-r*21.)+exp(-spike*88.)*(1.-smoothstep(.015,.48,r))*.74;
    }
    float y=gl_FragCoord.y/(screen.y*screen.z);
    color=vec4(light.rgb,1.)*(light.a*intensity*smoothstep(.0,.065,min(y,1.-y)));
    return;
  }
  vec2 v=uv(pos);
  float edge=hexagon(pos), n=rand(floor(pos*box.zw*screen.z));
  float seal=1.-smoothstep(.88,1.024,edge+(n-.5)*.051);
  float veil=smoothstep(.82,.97,edge)*(1.-smoothstep(.988,1.072,edge));
  float cover=phase.x;
  float lit=smoothstep(.0,.82,cover);
  float alpha=seal*shade(pos)*(1.-smoothstep(.92,1.,v.y))*(1.-smoothstep(.98,1.,v.x));
  vec3 rgb=texture(photo,v).rgb;
  float lum=lightness(rgb);
  vec3 tone=mix(vec3(.02,.113,.084),vec3(1.,.819,.458),lum*lum);
  vec3 ink=mix(tone,rgb,smoothstep(.14,.96,cover));
  vec2 sun=(v-vec2(.406,.204))*vec2(1.79,1.)-eye*.0018;
  float beam=abs(sun.x-.62*sun.y);
  float warmth=.64*exp(-dot(sun,sun)*16.)+.25*exp(-beam*15.)*(1.-smoothstep(.0,.60,length(sun)));
  float ray=dot(sun,vec2(1.,-.72-.05*sin(gleam)));
  warmth+=smoothstep(-.03,.14,sun.y)*(1.-smoothstep(.23,.72,length(sun)))*
    (.18*exp(-abs(ray+.08)*31.)+.12*exp(-abs(ray-.01)*17.)+.065*exp(-abs(ray+.18)*38.));
  ink+=(1.-ink)*vec3(1.,.82,.43)*warmth;
  ink*=1.-.13*veil;
  alpha*=phase.z*(.21*(1.-phase.y)+.79*lit);
  float flakes=veil*phase.z*(1.-phase.y)*(.1+smoothstep(.9,1.,n)*.46)*mix(.15,1.,shade(pos));
  color=vec4(ink*alpha+vec3(1.,.79,.39)*flakes,alpha+flakes);
}`;

async function renderer(canvas, img, closed){
  const gl = canvas.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false});
  if(!gl) return null;
  let prog,tex,released=false;
  const loc = {};
  function dispose(){
    if(released) return;
    released=true;
    if(tex) gl.deleteTexture(tex);
    if(prog) gl.deleteProgram(prog);
    if(!gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
  try{
    prog = gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const sh = gl.createShader(type);
      gl.shaderSource(sh,src);
      gl.compileShader(sh);
      gl.attachShader(prog,sh);
      gl.deleteShader(sh);
    }
    const asyncLink=gl.getExtension('KHR_parallel_shader_compile');
    gl.linkProgram(prog);
    // 동기식 링크 결과 조회로 첫 스크롤을 막지 않는다.
    if(asyncLink){
      const until=performance.now()+4800;
      let count=0;
      while(!closed() && !gl.isContextLost() && !gl.getProgramParameter(prog,asyncLink.COMPLETION_STATUS_KHR)){
        if(++count>=200 || performance.now()>=until) throw Error('사진 셰이더 준비 시간 초과');
        await new Promise(resolve=>setTimeout(resolve,24));
      }
    }
    if(closed() || gl.isContextLost()){ dispose(); return null; }
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    for(const key of ['mode','box','grid','crop','screen','phone','target','eye','phase','gleam'])
      loc[key]=gl.getUniformLocation(prog,key);
    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);
    gl.enable(gl.BLEND);
  }catch(error){
    dispose();
    throw error;
  }
  let W,H,X,Y,A,B,N,mobile,blank=false;
  function size(view,art){
    const v=view.getBoundingClientRect(), a=art.getBoundingClientRect();
    if(!(v.width>0 && v.height>0 && a.width>0 && a.height>0)) return false;
    W=v.width; H=v.height; A=a.width; B=a.height; X=a.left-v.left; Y=a.top-v.top;
    mobile=getComputedStyle(art).gridRowStart==='auto';
    const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(1900000/(W*H)));
    canvas.width=Math.round(W*ratio); canvas.height=Math.round(H*ratio);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform4f(loc.box,X,Y,A,B);
    gl.uniform3f(loc.screen,W,H,ratio);
    gl.uniform1f(loc.phone,mobile?1:0);
    gl.uniform1f(loc.crop,A/B*img.naturalHeight/img.naturalWidth);
    const gap=Math.max(mobile?1.65:2.45,Math.sqrt(A*B/(mobile?49000:122000)));
    const nx=Math.ceil(A/gap), ny=Math.ceil(B/gap);
    gl.uniform2f(loc.grid,nx,ny);
    N=nx*ny;
    return true;
  }
  function draw(t,x,y){
    const out=t>0, mix=ease(-.315,-.066,t)*(1-ease(.315,.575,t));
    const dust=1-ease(-.85,-.34,t)*(1-ease(.47,.835,t));
    const power=ease(-.92,-.54,t)*(1-ease(.525,.84,t));
    // 가루가 모두 사라진 동안은 한 번만 지운다.
    if(dust===1){
      if(!blank) gl.clear(gl.COLOR_BUFFER_BIT);
      blank=true;
      return;
    }
    blank=false;
    gl.uniform4f(loc.phase,mix,dust,power,out?1:-1);
    gl.uniform1f(loc.gleam,(t+.23)*6.283);
    gl.uniform2f(loc.eye,x,y);
    gl.uniform2f(loc.target,(((out||mobile) ? .5 : .73)*W-X)/A,((out ? .88 : .2)*H-Y)/B);
    gl.clear(gl.COLOR_BUFFER_BIT);
    // 한 장에 사진, 명암점, 여섯 변의 가루, 꼭짓점의 빛 순서로 올린다.
    gl.uniform1i(loc.mode,0);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    gl.blendFunc(gl.ONE,gl.ONE);
    if(mix<1){
      gl.uniform1i(loc.mode,1);
      gl.drawArrays(gl.POINTS,0,N);
    }
    gl.uniform1i(loc.mode,2);
    gl.drawArrays(gl.POINTS,0,mobile?3100:7600);
    gl.uniform1i(loc.mode,3);
    gl.drawArrays(gl.POINTS,0,6);
  }
  return {size,draw,dispose};
}

function ease(a,b,x){
  const k=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return k*k*(3-2*k);
}

/* 맨 처음과 대체 화면에서는 사진 한 장만 쓴다. 메인 무대가 정리될 때 이벤트도 함께 놓는다. */
export function mount(card,ask,offs){
  const view=card.querySelector('.hl-view'), art=card.querySelector('.hl-art'), img=art.querySelector('img');
  const lines=[...card.querySelectorAll('.txt p>span')];
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let gpu,dead=false,dirty=true,active=false,prev=null,tx=0,ty=0,x=0,y=0;
  const ro=new ResizeObserver(resize);
  function resize(){if(!dead){dirty=true;ask();}}
  function preference(){if(motion.matches) clear();else resize();}
  // 숨은 동안 그림 버퍼가 비었을 수 있어, 돌아오면 같은 자리라도 한 번 다시 그린다.
  function shown(){if(!document.hidden){prev=null;ask();}}
  function clear(){
    card.classList.remove('lit');
    view.style.removeProperty('--hl-haze');
    lines.forEach(line=>line.style.removeProperty('opacity'));
    prev=null;
  }
  function stop(){
    if(dead) return;
    dead=true;
    clear();
    ro.disconnect();
    img.removeEventListener('load',start);
    img.removeEventListener('error',stop);
    canvas.removeEventListener('webglcontextlost',stop);
    view.removeEventListener('pointermove',move);
    view.removeEventListener('pointerleave',reset);
    motion.removeEventListener('change',preference);
    document.removeEventListener('visibilitychange',shown);
    if(gpu) gpu.dispose();
    canvas.remove();
  }
  function move(e){
    if(!active||e.pointerType!=='mouse'||innerWidth<=760) return;
    tx=(e.clientX/innerWidth-.5)*10;
    ty=(e.clientY/innerHeight-.5)*7;
    ask();
  }
  function reset(){tx=ty=0;ask();}
  function update(r,b){
    if(dead) return;
    if(motion.matches){if(card.classList.contains('lit')) clear();return;}
    active=!document.hidden&&r.top<innerHeight&&r.bottom>b.top;
    if(!active){x=y=tx=ty=0;prev=null;return;}
    // 화면 중앙을 0으로 잡아 아래위로 같은 자리에서 같은 그림을 보여 준다.
    const t=Math.max(-.94,Math.min(.88,(b.top+b.height*.5-r.top-r.height*.5)/b.height));
    if(dirty){
      if(!gpu.size(view,art)){ clear(); return; }
      dirty=false;prev=null;
    }
    if(prev===t && x===tx && y===ty) return;
    x+=.16*(tx-x); y+=.16*(ty-y);
    if(Math.abs(tx-x)+Math.abs(ty-y)<.05){x=tx;y=ty;} else ask();
    gpu.draw(t,x,y);
    if(t!==prev){
      const haze=ease(-.94,-.48,t)*(1-ease(.5,.88,t));
      view.style.setProperty('--hl-haze',Math.max(.004,haze).toFixed(3));
      lines.forEach((line,i)=>{
        const f=ease(-.61+i*.093,-.38+i*.093,t);
        line.style.opacity=(.72+.28*f).toFixed(3);
      });
      if(prev===null) card.classList.add('lit');
      prev=t;
    }
  }
  async function start(){
    if(dead||!img.naturalWidth) return;
    try{
      if(img.decode) await img.decode().catch(()=>{});
      if(dead) return;
      gpu=await renderer(canvas,img,()=>dead);
    }catch(e){console.warn('[스브설] 정지 사진으로 표시합니다.',e.message);}
    if(!gpu){stop();return;}
    if(dead){gpu.dispose();return;}
    view.prepend(canvas);
    canvas.addEventListener('webglcontextlost',stop);
    view.addEventListener('pointermove',move,{passive:true});
    view.addEventListener('pointerleave',reset);
    motion.addEventListener('change',preference);
    document.addEventListener('visibilitychange',shown);
    ro.observe(view); ro.observe(art);
    card.__photo=update;
    ask();
  }
  offs.push(stop);
  if(img.complete){if(img.naturalWidth) start();else stop();}
  else{
    img.addEventListener('error',stop,{once:true});
    img.addEventListener('load',start,{once:true});
    img.loading='eager';
  }
  return stop;
}
