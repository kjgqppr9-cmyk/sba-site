/* 컨설팅 · 여섯 축에서 찾은 한 점을 상담 신청까지 잇는다. */
window.__sbaConsultRun = function(bm){
  'use strict';
  var motion=matchMedia('(prefers-reduced-motion: reduce)');
  function particles(gl){
    /* ── 입자: 흩어진 시작점 → 육각형 진단 필드(고리 · 여섯 축 · 꼭짓점 · 중심) ─────
       kind 0 고리(옅은) 1 먼지(안 모임) 2 고리(또렷) 3 꼭짓점 노드 4 축 선 5 중심 군집. axis = 0~5 (해당 없으면 -1) */
    var pts=[], i, k, t;
    function add(x,y,z,kind,axis,ringT){
      var R=1.6+1.6*Math.random(), th=Math.random()*Math.PI*2, ph=(Math.random()-.5)*1.6;   /* 시작: 멀리 흩어진 구 */
      pts.push({tx:x,ty:y,tz:z, sx:Math.cos(th)*R, sy:Math.sin(th)*R*0.9, sz:Math.sin(ph)*1.2, kind:kind, axis:axis, ring:ringT, seed:Math.random()});
    }
    function hexPt(r,ang){ return [Math.cos(ang)*r, Math.sin(ang)*r]; }
    var A0=Math.PI/2;                                        /* 꼭짓점 0 = 위 */
    function vert(k,r){ return hexPt(r, A0 - k*Math.PI/3); }
    /* 고리 8겹: 3겹(1/3,2/3,1)은 또렷, 나머지는 옅게 */
    var rings=[0.14,0.25,0.333,0.45,0.56,0.667,0.8,0.9,1.0], crispSet={0.333:1,0.667:1,1.0:1};
    for(var ri=0;ri<rings.length;ri++){
      var r=rings[ri], crisp=!!crispSet[r], cnt=Math.round((crisp?170:70)*(0.5+r));
      for(i=0;i<cnt;i++){
        t=Math.random(); k=Math.floor(t*6); var f=t*6-k;
        var a=vert(k,r), b=vert((k+1)%6,r);
        var x=a[0]+(b[0]-a[0])*f, y=a[1]+(b[1]-a[1])*f;
        var jit=(Math.random()-.5)*(crisp?0.006:0.02);
        var len=Math.hypot(x,y)||1; x+=x/len*jit; y+=y/len*jit;
        add(x,y,(Math.random()-.5)*(crisp?0.01:0.05), crisp?2:0, -1, r);
      }
    }
    /* 여섯 축 선 */
    for(k=0;k<6;k++){ var v=vert(k,1.0); for(i=0;i<150;i++){ var s=Math.pow(Math.random(),0.8); var jx=(Math.random()-.5)*0.012, jy=(Math.random()-.5)*0.012; add(v[0]*s+jx, v[1]*s+jy, (Math.random()-.5)*0.02, 4, k, s); } }
    /* 꼭짓점 노드 */
    for(k=0;k<6;k++){ var vv=vert(k,1.0); for(i=0;i<150;i++){ var rr=0.055*Math.sqrt(Math.random()), aa=Math.random()*Math.PI*2; add(vv[0]+Math.cos(aa)*rr, vv[1]+Math.sin(aa)*rr, (Math.random()-.5)*0.03, 3, k, rr/0.055); } }
    /* 중심 군집 */
    for(i=0;i<420;i++){ var g=(Math.random()+Math.random()+Math.random())/3; var rc=0.16*Math.pow(Math.abs(g-0.5)*2,1.2), ac=Math.random()*Math.PI*2; add(Math.cos(ac)*rc, Math.sin(ac)*rc, (Math.random()-.5)*0.04, 5, -1, 0); }
    /* 먼지 — 모이지 않고 멀리 떠 있다 */
    for(i=0;i<720;i++){ var Rd=1.3+2.2*Math.pow(Math.random(),.6), thd=Math.random()*Math.PI*2, phd=(Math.random()-.5)*1.4; var p={tx:Math.cos(thd)*Rd,ty:Math.sin(thd)*Rd*0.8,tz:Math.sin(phd)*0.9}; p.sx=p.tx;p.sy=p.ty;p.sz=p.tz; p.kind=1;p.axis=-1;p.ring=1;p.seed=Math.random(); pts.push(p); }

    var N=pts.length, aTgt=new Float32Array(N*3), aSrc=new Float32Array(N*3), aSeed=new Float32Array(N), aKind=new Float32Array(N), aAxis=new Float32Array(N), aRing=new Float32Array(N);
    for(i=0;i<N;i++){ var q=pts[i]; aTgt[i*3]=q.tx;aTgt[i*3+1]=q.ty;aTgt[i*3+2]=q.tz; aSrc[i*3]=q.sx;aSrc[i*3+1]=q.sy;aSrc[i*3+2]=q.sz; aSeed[i]=q.seed; aKind[i]=q.kind; aAxis[i]=q.axis; aRing[i]=q.ring; }

    var VS=[
    'attribute vec3 aTgt; attribute vec3 aSrc; attribute float aSeed; attribute float aKind; attribute float aAxis; attribute float aRing;',
    'uniform float uT; uniform vec2 uRes; uniform vec2 uTilt; uniform vec2 uMouse; uniform float uDpr; uniform float uShift; uniform float uScale; uniform float uSel; uniform float uSelMix; uniform float uPrev; uniform float uOffY; uniform float uRot;',
    'varying float vA; varying float vSeed; varying float vKind; varying float vHit; varying float vGold; varying float vRing; varying float vSpark; varying float vT;',
    'void main(){',
    /* 모임: 입자마다 조금씩 다른 때에 출발해 2.6초 안에 제자리로 (먼지는 제외) */
    '  float dly = aSeed*1.1 + (aKind>4.5 ? 0.0 : aRing*0.5);',
    '  float pr = clamp((uT*1.54 - dly)/1.7, 0.0, 1.0);',
  '  float e = pr < 0.5 ? 4.0*pr*pr*pr : 1.0 - pow(-2.0*pr + 2.0, 3.0)/2.0;',
    '  if(aKind>0.5 && aKind<1.5) e = 1.0;',
    '  vec3 p = mix(aSrc, aTgt, e);',
    /* 모인 뒤 숨쉬기 + 먼지는 천천히 돈다 */
    '  float br = 1.0 + 0.011*sin(uT*1.36591 + aSeed*0.5);',
    '  if(aKind>0.5 && aKind<1.5){ float w=uT*0.02; float c=cos(w), s=sin(w); p.xy = mat2(c,-s,s,c)*p.xy; }',
    '  p.xy *= br * uScale;',
    /* 모인 뒤 육각형 전체가 아주 천천히 돈다 (라벨도 JS 에서 같은 각도로 따라간다) */
    '  { float c=cos(uRot), s2=sin(uRot); p.xy = mat2(c,-s2,s2,c)*p.xy; }',
    /* 선택된 축: 꼭짓점 노드와 축 선이 금색으로 살아난다 (이전 축은 서서히 꺼진다) */
    '  float isSel = (aAxis > -0.5 && abs(aAxis - uSel) < 0.5) ? 1.0 : 0.0;',
    '  float wasPrev = (aAxis > -0.5 && abs(aAxis - uPrev) < 0.5) ? 1.0 : 0.0;',
    '  float gold = isSel*uSelMix + wasPrev*(1.0-uSelMix);',
    '  if(aKind>4.5) gold = 1.0;',   /* 중심은 늘 금빛 */
    '  if(aKind>2.5 && aKind<3.5){ p.xy *= 1.0 + 0.06*gold; }',
    /* 꼭짓점 노드의 일부(약 1/4)와 축 선의 일부는 금색이 될 때 빛갈라짐 스파크가 된다 */
  '  float spark = ((aKind>2.5 && aKind<3.5 && aSeed>0.74) || (aKind>3.5 && aKind<4.5 && aSeed>0.93) || (aKind>4.5 && aSeed>0.86)) ? 1.0 : 0.0;',
    /* 살짝 눕힌 시점 — 마우스가 시점을 당긴다 */
    '  float tx = -0.40 + uTilt.y*0.10 + 0.10*sin(uRot*1.0), ty = uTilt.x*0.14 + 0.12*cos(uRot*1.0);',
    '  float cx=cos(tx), sx=sin(tx); p.yz = mat2(cx,-sx,sx,cx)*p.yz;',
    '  float cy=cos(ty), sy=sin(ty); p.xz = mat2(cy,-sy,sy,cy)*p.xz;',
    '  p.x += uShift; p.y += uOffY;',
    '  float fov=2.6; float sc = fov/(fov+p.z);',
    '  vec2 ndc = vec2(p.x*sc*uRes.y/uRes.x, p.y*sc);',
    /* 마우스 근처는 살짝 비켜나고 밝아진다 */
    '  vec2 asp = vec2(uRes.x/uRes.y, 1.0);',
    '  vec2 d = (ndc - uMouse)*asp; float L=length(d);',
    '  float push = 1.0-smoothstep(0.0,0.22,L);',
    '  ndc += normalize(d+1e-4) * push * 0.035 / asp;',
    '  gl_Position = vec4(ndc, 0.0, 1.0);',
    '  float tw = 0.8 + 0.2*sin(uT*(1.4+aSeed*2.2) + aSeed*40.0);',
    '  float sz = 1.6 + 2.8*pow(aSeed,2.0);',
    '  if(aKind<0.5) sz *= 0.9; if(aKind>0.5&&aKind<1.5) sz = 0.7+1.5*aSeed; if(aKind>1.5&&aKind<2.5) sz *= 1.5;',
    '  if(aKind>2.5&&aKind<3.5) sz = (aSeed>0.92 ? 6.0 : 2.0+2.2*aSeed) * (1.0+1.6*gold);',
    '  if(aKind>3.5&&aKind<4.5) sz = (1.2+1.4*aSeed)*(1.0+1.4*gold); if(aKind>4.5) sz = (aSeed>0.9 ? 5.5+3.0*aSeed : 1.8+2.4*pow(aSeed,1.5));',
    /* 스파크는 금색일 때 크게 펼쳐진다(빛갈라짐이 들어갈 자리) */
    '  if(spark>0.5){ float tw2 = 0.75 + 0.25*sin(uT*(1.1+aSeed*1.7) + aSeed*31.0); float big = aSeed>0.975 ? 64.0 : (26.0 + 22.0*aSeed); if(aKind>4.5) big *= 0.8; sz = mix(sz, big*tw2, gold); }',
    '  float arrive = 0.55 + 0.45*e;',
    '  gl_PointSize = sz*sc*uDpr*(1.0+push*1.2)*tw*arrive;',
    '  float baseA = 0.55+0.45*aSeed; if(aKind<0.5) baseA*=0.68; if(aKind>0.5&&aKind<1.5) baseA=0.26; if(aKind>1.5&&aKind<2.5) baseA=1.37;',
    '  if(aKind>2.5&&aKind<3.5) baseA = 0.9 + 0.8*gold; if(aKind>3.5&&aKind<4.5) baseA = 0.5 + 0.9*gold; if(aKind>4.5) baseA = 1.0+0.4*aSeed;',
    '  if(spark>0.5) baseA = mix(baseA, 1.0, gold);',
    '  vA = baseA * sc * tw * (0.25+0.75*e); vSeed=aSeed; vKind=aKind; vHit=push; vGold=gold; vRing=aRing; vSpark=spark*gold; vT=uT;',
    '}'].join('\n');

    var FS=[
    'precision mediump float;',
    'varying float vA; varying float vSeed; varying float vKind; varying float vHit; varying float vGold; varying float vRing; varying float vSpark; varying float vT;',
    'float hsh(float n){ return fract(sin(n)*43758.5453); }',
    'void main(){',
    '  vec2 q=gl_PointCoord-0.5; float d=length(q);',
    '  vec3 goldC=vec3(0.95,0.72,0.35), goldHi=vec3(1.0,0.90,0.62), amber=vec3(0.80,0.50,0.16);',
    /* ── 스파크: 부드러운 금빛 광채 + 흰 심 + 길이·각도가 제각각인 6갈래 */
    '  if(vSpark>0.02){',
    '    float r = d*2.0;',
    '    float glow = exp(-r*r*7.0)*0.55 + exp(-r*r*60.0)*1.1;',
    '    float ang = atan(q.y,q.x) + 0.25*sin(vT*0.5 + vSeed*9.0);',
    '    float rays = 0.0;',
    '    for(int k=0;k<6;k++){',
    '      float fk = float(k);',
    '      float ak = fk*1.0472 + (hsh(vSeed*17.0+fk)-0.5)*0.55;',        /* 60도 간격에서 ±16도쯤 어긋난다 */
    '      float len = 0.45 + 0.55*hsh(vSeed*29.0+fk*3.0);',              /* 갈래마다 길이가 다르다 */
    '      float wdt = 0.05 + 0.05*hsh(vSeed*41.0+fk*7.0);',
    '      float dd = abs(mod(ang - ak + 3.14159, 6.28318) - 3.14159);',
    '      rays += exp(-dd*dd/(2.0*wdt*wdt)) * pow(max(0.0, 1.0 - r/len), 1.6);',
    '    }',
    '    float core = exp(-r*r*90.0);',
    '    vec3 c = mix(amber, goldC, clamp(glow*1.4,0.0,1.0));',
    '    c = mix(c, goldHi, clamp(rays*0.9 + core*1.2, 0.0, 1.0));',
    '    c = mix(c, vec3(1.0,0.98,0.92), core*0.9);',
    '    float aa = clamp(glow + rays*0.85, 0.0, 1.0) * vA * vSpark;',
    '    gl_FragColor = vec4(c*aa, aa); return;',
    '  }',
    '  float a = 1.0-smoothstep(0.05,0.5,d); a *= a; a *= vA;',
    /* 금색이 된 일반 입자: 테두리를 부드럽게 넓혀 금빛이 번지게 */
    '  if(vGold>0.02){ float halo = exp(-d*d*14.0); a = mix(a, clamp(halo*1.15,0.0,1.0)*vA, vGold*0.8); }',
    '  vec3 mint=vec3(0.50,0.88,0.75), gold=vec3(0.95,0.72,0.35), white=vec3(0.96,1.0,0.98), deep=vec3(0.18,0.77,0.55);',
    '  vec3 c = mix(deep, mint, vRing);',
    '  if(vSeed<0.05) c=white;',
    '  if(vKind>0.5&&vKind<1.5) c=mix(mint,white,0.5)*0.8;',
    '  if(vKind>1.5&&vKind<2.5) c=mix(mint,white,0.4);',
    '  if(vKind>2.5&&vKind<3.5) c=mix(mint,white,0.3);',
    '  if(vKind>4.5) c = vSeed>0.9 ? mix(white,mint,0.2) : mix(white,mint,0.45);',
    '  vec3 gmix = mix(goldC, goldHi, 1.0-smoothstep(0.0,0.35,d));',                          /* 가운데는 밝은 금, 가장자리는 진한 금 */
    '  c = mix(c, gmix, clamp(vGold,0.0,1.0));',                                        /* 금색은 선택된 한 축에만 */
    '  float h = clamp(vHit*1.3,0.0,1.0); float lum = dot(c, vec3(0.33));',
    '  c = clamp(mix(vec3(lum), c, 1.0 + 1.4*h) * (1.0 + 0.2*h), 0.0, 1.0);',
    '  gl_FragColor = vec4(c*a, a);',
    '}'].join('\n');

    function sh(type,src){
      var s=gl.createShader(type);
      if(!s)return null;
      gl.shaderSource(s,src);gl.compileShader(s);
      if(gl.getShaderParameter(s,gl.COMPILE_STATUS))return s;
      gl.deleteShader(s);return null;
    }
    var vs=sh(gl.VERTEX_SHADER,VS);
    if(!vs)return null;
    var fs=sh(gl.FRAGMENT_SHADER,FS);
    if(!fs){gl.deleteShader(vs);return null;}
    var prog=gl.createProgram();
    if(!prog){gl.deleteShader(vs);gl.deleteShader(fs);return null;}
    gl.attachShader(prog,vs);gl.attachShader(prog,fs);gl.linkProgram(prog);
    gl.deleteShader(vs);gl.deleteShader(fs);
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){gl.deleteProgram(prog);return null;}
    gl.useProgram(prog);
    var buffers=[];
    function buf(data,name,size){ var b=gl.createBuffer(); buffers.push(b); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW); var loc=gl.getAttribLocation(prog,name); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,size,gl.FLOAT,false,0,0); }
    buf(aTgt,'aTgt',3); buf(aSrc,'aSrc',3); buf(aSeed,'aSeed',1); buf(aKind,'aKind',1); buf(aAxis,'aAxis',1); buf(aRing,'aRing',1);
    var U={}; ['uT','uRes','uTilt','uMouse','uDpr','uShift','uScale','uSel','uSelMix','uPrev','uOffY','uRot'].forEach(function(k){ U[k]=gl.getUniformLocation(prog,k); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0,0,0,0);
    return {
      draw:function(t,w,h,dpr,scale,tilt,mouse,sel,prev,mix,rot){
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(U.uT,t);gl.uniform2f(U.uRes,w,h);gl.uniform2f(U.uTilt,tilt.x,tilt.y);
        gl.uniform2f(U.uMouse,mouse.x,mouse.y);gl.uniform1f(U.uDpr,dpr);gl.uniform1f(U.uShift,0);gl.uniform1f(U.uScale,scale);
        gl.uniform1f(U.uSel,sel);gl.uniform1f(U.uSelMix,mix);gl.uniform1f(U.uPrev,prev);gl.uniform1f(U.uOffY,0);gl.uniform1f(U.uRot,rot);
        gl.drawArrays(gl.POINTS,0,N);
      },
      release:function(){buffers.forEach(function(b){gl.deleteBuffer(b);});gl.deleteProgram(prog);}
    };
  }
  /* 입자와 라벨은 글 옆의 같은 정사각형 안에서만 움직인다. */
  function field(host,listen,resize){
    var cv=host.querySelector('.hf-gl'), labs=host.querySelector('.hf-labs'), text=host.querySelector('.hf-txt');
    var labels=[], names=['자기관리','생산관리','목표관리','관계관리','판매관리','재무관리'];
    var gl=cv.getContext('webgl',{antialias:false,alpha:true,premultipliedAlpha:true});
    var gpu=gl && particles(gl), W=0,H=0,dpr=1,scale=1,mobile=false;
    var tilt={x:0,y:0},aim={x:0,y:0},mouse={x:9,y:9},cursor={x:9,y:9};
    var tag=document.createElement('div'), frameX,frameY, axis=[];
    names.forEach(function(name){
      var node=document.createElement('div');node.className='hf-lab';node.textContent=name;
      labs.appendChild(node);labels.push(node);axis.push({});
    });
    tag.className='hf-tag';tag.textContent='이번 달 바꿀 한 가지';labs.appendChild(tag);
    function reset(){
      aim.x=aim.y=0;cursor.x=cursor.y=9;
    }
    listen(host,'pointermove',function(e){
      if(e.pointerType==='touch') return;
      var r=cv.getBoundingClientRect();
      cursor.x=(e.clientX-r.left)*2/W-1;cursor.y=1-(e.clientY-r.top)*2/H;
      aim.x=Math.max(-1,Math.min(1,cursor.x));aim.y=Math.max(-1,Math.min(1,cursor.y));
    });
    listen(host,'pointerleave',reset);
    function size(){
      var w=host.clientWidth,h=host.clientHeight, tx=text.getBoundingClientRect(), frame=host.getBoundingClientRect();
      mobile=matchMedia('(max-width:960px)').matches;
      var left=tx.right-frame.left,top=tx.bottom-frame.top;
      var room=w-left;
      W=mobile?Math.min(694,w):Math.min(650,room-16);
      H=mobile?Math.min(matchMedia('(max-width:767px)').matches?424:574,h-top-126):Math.min(636,h-152);
      W=Math.max(1,Math.round(W));H=Math.max(1,Math.round(H));
      var x=mobile?(w-W)/2:Math.min(w-W-6,left+Math.max(8,Math.min(50,(room-W)*.45)));
      var y=mobile?Math.round(top+(h-top-H-104)*.42):Math.round((h-H-82)*.5);
      frameX=x;frameY=y;
      var radius=Math.min((W-(mobile?108:132))*.435,(H-(mobile?68:94))*.42);
      scale=2*Math.max(40,radius)/H;
      host.style.setProperty('--fx',x+'px');host.style.setProperty('--fy',y+'px');
      host.style.setProperty('--fw',W+'px');host.style.setProperty('--fh',H+'px');
      dpr=Math.min(devicePixelRatio||1,2);
      if(gpu){
        var pw=Math.round(W*dpr),ph=Math.round(H*dpr);
        if(cv.width!==pw || cv.height!==ph){cv.width=pw;cv.height=ph;}
        gl.viewport(0,0,pw,ph);
      }
      labels.forEach(function(l){l.half=l.offsetWidth*.5;});
      return {x:x+W/2,y:y+H/2,width:W,bottom:y+H,axis:axis};
    }
    // 셰이더와 같은 순서로 기울여 축 이름을 꼭짓점 바깥에 둔다.
    function draw(t,dt,still){
      var gather=2.3, period=4.6,elapsed=Math.max(0,t-gather);
      var cycle=Math.floor(elapsed/period),sel=cycle%6,prev=cycle?(sel+5)%6:0;
      var mix=cycle?Math.min(1,(elapsed%period)/.86):1;
      var rot=elapsed*.02*(1-Math.exp(-elapsed/2.5));
      var ease=still?1:1-Math.exp(-dt*3.1);
      if(still) reset();
      tilt.x+=(aim.x-tilt.x)*ease;tilt.y+=(aim.y-tilt.y)*ease;
      if(cursor.x>5 || mouse.x>5){mouse.x=cursor.x;mouse.y=cursor.y;}
      else{mouse.x+=(cursor.x-mouse.x)*ease;mouse.y+=(cursor.y-mouse.y)*ease;}
      if(gpu) gpu.draw(t,W,H,dpr,scale,tilt,mouse,sel,prev,mix,rot);
      var tx=-.40+tilt.y*.10+.10*Math.sin(rot),ty=tilt.x*.14+.12*Math.cos(rot);
      labels.forEach(function(el,k){
        var a=Math.PI/2-k*Math.PI/3-rot,c=Math.cos(a),s=Math.sin(a);
        var x=c*scale,y=s*scale,z=-y*Math.sin(tx);
        var sc=2.6/(2.6+z*Math.cos(ty)-x*Math.sin(ty));
        var px=W/2+(x*Math.cos(ty)+z*Math.sin(ty))*sc*H/2+c*(mobile?40:49);
        var py=H/2-y*Math.cos(tx)*sc*H/2-s*(mobile?31:38);
        var margin=el.half+(mobile?16:6);
        px=Math.max(margin,Math.min(W-margin,px));py=Math.max(10,Math.min(H-10,py));
        var r=axis[k];
        r.x=frameX+px-el.half-3;r.right=frameX+px+el.half+3;
        r.y=frameY+py-10;r.bottom=frameY+py+10;
        el.style.transform='translate3d('+px.toFixed(1)+'px,'+py.toFixed(1)+'px,0) translate(-50%,-50%)';
        el.classList.toggle('on',k===(mix>.5?sel:prev));
      });
      labs.classList.toggle('lit',!gpu || t>1.05);
      tag.classList.toggle('on',!gpu || t>1.7);
    }
    function lost(e){ e.preventDefault();gpu=null;host.classList.add('csx-fallback'); }
    listen(cv,'webglcontextlost',lost);
    listen(cv,'webglcontextrestored',function(){gpu=particles(gl);host.classList.toggle('csx-fallback',!gpu);resize();});
    host.classList.toggle('csx-fallback',!gpu);
    return {size:size,draw:draw,dispose:function(){
      if(gpu)gpu.release();labs.textContent='';host.classList.remove('csx-fallback');
    }};
  }
  // 위 꼭짓점 또는 왼쪽 변의 중점에서 시계 방향으로 그린다. 모서리 양옆만 짧은 곡선으로 잇는다.
  function hexagon(cx,cy,r,side){
    var w=r*Math.sqrt(3)/2,h=r/2,t=.055;
    // SVG의 양쪽 끝을 같은 이진 격자에 맞춰 중심을 보존한다.
    function coord(n){return Math.round(n*1024)/1024;}
    function p(x,y){return coord(cx+w*x)+' '+coord(cy+h*y);}
    var top=p(0,-2),left=p(-1,0);
    var upper='L'+p(-1,-1+t)+'Q'+p(-1,-1)+' '+p(-1+t,-1-t)+
      'L'+p(-t,-2+t)+'Q'+p(-t/2,-2)+' '+top;
    var rest='Q'+p(t/2,-2)+' '+p(t,-2+t)+'L'+p(1-t,-1-t)+'Q'+p(1,-1)+' '+p(1,-1+t)+
      'L'+p(1,1-t)+'Q'+p(1,1)+' '+p(1-t,1+t)+'L'+p(t,2-t)+'Q'+p(t/2,2)+' '+p(0,2)+
      'Q'+p(-t/2,2)+' '+p(-t,2-t)+'L'+p(-1+t,1+t)+'Q'+p(-1,1)+' '+p(-1,1-t)+'L'+left;
    return 'M'+(side?left+upper+rest:top+rest+upper)+'Z';
  }
  var railId=0;
  function timeline(tl,clean){
    var items=Array.from(tl.children),colors=['var(--goldd)','var(--accent)','var(--house)'];
    var nodes=items.map(function(item,i){
      var svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),id='csx-rail-'+(++railId);
      svg.setAttribute('class','csx-mark');
      svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
      svg.style.color=colors[i];svg.style.setProperty('--arrival',(100+i*600)+'ms');
      var ring=hexagon(0,0,12.5),link;
      if(i<items.length-1){
        link=document.createElement('i');link.className='csx-link';link.setAttribute('aria-hidden','true');
        link.style.setProperty('--depart',(300+i*600)+'ms');
        item.appendChild(link);
      }
      svg.innerHTML=
        '<path class="csx-aura" d="'+hexagon(0,0,18.6)+'"/>'+
        '<path class="csx-flash" d="'+hexagon(0,0,22)+'"/>'+
        '<clipPath id="'+id+'-cut"><path d="'+ring+'"/></clipPath>'+
        '<g clip-path="url(#'+id+'-cut)"><path class="csx-face" d="'+ring+'"/>'+
        '<path class="csx-ring" pathLength="1" d="'+ring+'"/></g>';
      item.appendChild(svg);
      clean.push(function(){svg.remove();if(link)link.remove();});
      return {svg:svg,link:link};
    });
    return function(){
      // 실수 좌표를 유지해야 3등분한 열과 여러 줄인 행에서도 끝점이 맞는다.
      var boxes=items.map(function(el){return el.getBoundingClientRect();});
      var down=boxes[1].top>boxes[0].top,left=tl.getBoundingClientRect().left;
      nodes.forEach(function(node,i){
        var a=boxes[i],b=boxes[i+1],svg=node.svg;
        var x=10+(down?left-a.left:0),y=down?18:29;
        svg.style.left=x+'px';svg.style.top=y+'px';
        svg.querySelector('.csx-ring').setAttribute('d',hexagon(0,0,12.5,!down));
        if(!b)return;
        // 선 끝을 테두리 안쪽으로 약 0.2px 넣어 반올림으로 생기는 틈을 막는다.
        var line=node.link.style,edge=down?12.25:10.625;
        line.left=(down?x-1:x+edge)+'px';line.top=(down?y+edge:y-1)+'px';
        line.width=(down?2:b.left-a.left-2*edge)+'px';
        line.height=(down?b.top-a.top-2*edge:2)+'px';
      });
    };
  }
  function journey(root){
    var layer=document.createElement('div');
    layer.className='csx-light';layer.setAttribute('aria-hidden','true');
    layer.innerHTML='<div class="csx-morn"></div><div class="csx-night"></div><div class="csx-air"></div>'+
      '<canvas class="csx-ray"></canvas><div class="csx-stops"></div>';
    var point=layer.querySelector('canvas'),ctx=point.getContext('2d'),markers=layer.querySelector('.csx-stops');
    if(!ctx)return null;
    var dawn,night,dusk,rx,ry,edges=[],clock=0,previous,drift=0,exposure=0;
    function unit(x){return Math.min(1,Math.max(0,x));}
    // 같은 조리개를 통과한 상은 모두 위 꼭짓점이 같다. 초점에 따라 테와 바깥 산란만 달라진다.
    function aperture(x,y){
      var u=Math.abs(x),v=Math.abs(y),d=.5*u+.8660254*v;
      var corner=Math.max(0,.055-Math.abs(u-d));
      var cap=Math.max(0,.055-u);
      return (Math.max(u,d)+(corner*corner+cap*cap)/.22)*1.15470054;
    }
    // 마주 보는 세 쌍의 날에 수직인 회절광. 중심에서 멀수록 옅어지며 폭이 조금 넓어진다.
    var beams=[[1,0,1,.81],[.5,.8660254,.72,.94],[-.5,.8660254,.9,.77]];
    function diffraction(x,y,r){
      var power=0;
      for(var i=0;i<3;i++){
        var axis=beams[i],u=x*axis[0]+y*axis[1],v=x*axis[1]-y*axis[0];
        var f=Math.abs(u)/(u>0?axis[2]:axis[3]),w=.014+.026*f;
        var t=v*v/(w*w);
        power+=(.55/(1+t)+.45/(1+.075*t))*ease(1-f)/(1+2.28*f+1.35*f*f);
      }
      return unit(power*1.28)*ease((1-r)*5);
    }
    function plate(n,kind,soft){
      var cv=document.createElement('canvas');cv.width=cv.height=n;
      var c=cv.getContext('2d');
      if(!c)return cv;
      var pixels=c.createImageData(n,n),data=pixels.data,seed=4159;
      for(var j=0;j<n;j++)for(var i=0;i<n;i++){
        var x=(2*i+1)/n-1,y=(2*j+1)/n-1,r=Math.sqrt(x*x+y*y),k=(j*n+i)*4;
        var a,g,b;
        if(kind===0){
          var e=1/(.22+230*r*r)+.29*Math.exp(-r*4.7);
          a=unit(e*1.65)*unit((1-r)*4);g=176+79*unit(e*1.4);b=78+177*unit(e*.92);
        }else if(kind===1){
          a=Math.exp(-5*r*r)*unit((1-r)*5);g=205;b=89;
        }else if(kind===6){
          a=unit(1.48*Math.exp(-r*r*22)+.2*Math.exp(-r*r*6))*unit((1-r)*4);
          g=248+7*unit(a);b=222+33*unit(a);
        }else if(kind===7){
          a=Math.exp(-5*r*r)*unit((1-r)*5);g=252;b=242;
        }else if(kind===10){
          a=diffraction(x,y,r);g=240+15*a;b=163+92*a;
        }else{
          var h=aperture(x,y),blur=soft?.195:kind===4?.21:kind===3?.084:kind===9?.074:kind===11?.055:.032;
          var delta=h-.718,z=delta/blur;
          var lip=1/(1+z*z),body=ease(.5-(delta-.009)/(blur*2.65));
          // 고정된 미세한 결은 광량만 바꾼다. 매 장 난수를 뽑지 않는다.
          seed=(Math.imul(seed,1664525)+1013904223)>>>0;
          var grain=(seed/4294967296-.5)*(.13-.5*blur);
          var tone=.9+.11*y-.06*x+grain,edge=(.58-2.3*blur)*lip;
          if(kind===11){
            g=248+7*lip+grain*8;b=211+44*lip+grain*38-8*y;
            a=unit(body*(.7*tone+.09*y)+lip*.66+.14/(1+z*z*.11));
          }else if(kind===5){
            // 크림에서만 쓰는 반사. 살구빛 면과 반투명한 금빛 테를 한 번 구워 둔다.
            a=body*(.1+grain)+edge*1.55;g=246+3*y-20*lip;b=225+6*y-99*lip;
          }else if(kind===8 || kind===9){
            var sharp=kind===8 && !soft;
            g=sharp?234+7.5*lip+1.1*y:232+2*y+2*lip;
            b=sharp?205-61*lip+5*y:196+6*y-24*lip;
            a=body*((sharp?.89:.75)*tone)+lip*(sharp?.88:soft?.14:.54);
          }else{
            g=191+23*lip+14*y;b=84+28*lip+13*y;
            a=body*(.51*tone)+edge*(1+.21*y-.14*x);
          }
          a*=ease((1-h)/.18);
        }
        data[k]=255;data[k+1]=g;data[k+2]=b;data[k+3]=255*unit(a);
      }
      c.putImageData(pixels,0,0);return cv;
    }
    var sun=plate(144,0),mist=plate(96,1),discs=[plate(80,2),plate(80,3),plate(80,4)];
    var honey=plate(80,8),apricot=plate(80,9),rays=plate(164,10),amber=plate(88,11);
    function stamp(img,x,y,w,h,alpha){
      if(alpha<.004 || w<=0 || h<=0)return;
      ctx.globalAlpha=unit(alpha);ctx.drawImage(img,x-w,y-h,w*2,h*2);
    }
    // 사진과 카드 가장자리 안쪽에만 남는 반사광. 긴 쪽과 짧은 쪽에 한 장씩 쓴다.
    var strip=document.createElement('canvas');
    strip.width=288;strip.height=24;
    var brush=strip.getContext('2d');
    if(!brush)return null;
    brush.drawImage(mist,0,-24,288,48);
    brush.globalAlpha=.68;brush.drawImage(sun,54,-38,180,76);
    // 돌아가는 반사 띠에는 방향이 없는 산란광만 담는다. 보케는 고정된 화면 좌표에서 그린다.
    brush.globalAlpha=.48;brush.drawImage(mist,28,-17,54,34);
    brush.globalAlpha=.33;brush.drawImage(mist,203,-12,32,24);
    var silver=document.createElement('canvas');
    silver.width=288;silver.height=24;
    var reflection=silver.getContext('2d');
    if(!reflection)return null;
    reflection.drawImage(strip,0,0);reflection.globalCompositeOperation='source-atop';
    reflection.fillStyle='rgba(255,253,244,.91)';reflection.fillRect(0,0,288,24);
    var rim=document.createElement('canvas');
    rim.className='csx-rim';rim.setAttribute('aria-hidden','true');
    rim.width=rim.height=224;
    var pen=rim.getContext('2d',{willReadFrequently:true});
    if(!pen)return null;
    var rimLit=false;
    function reflect(x,y,power,dt,day){
      rimLit=false;
      rim.style.transform='translate3d('+(mobile?0:Math.round(x-160))+'px,'+Math.round(y-160)+'px,0)';
      pen.setTransform(1,0,0,1,0,0);pen.clearRect(0,0,rim.width,rim.height);
      pen.setTransform(.7,0,0,.7,mobile?x*.7:112,112);
      var fade;
      function side(distance,tx,ty,angle,thickness){
        if(distance>=135)return;
        rimLit=true;pen.save();pen.translate(tx,ty);pen.rotate(angle);
        var level=unit(power*Math.pow(1-distance/135,2)*fade);
        if(mobile){
          pen.globalAlpha=level*(.88-.25*day);
          pen.drawImage(bounce,-100,-thickness*1.35,200,thickness*2.7);
          pen.globalAlpha=level*(day*.92+.08);
          pen.drawImage(mist,-75,-thickness*1.12,150,thickness*2.24);
          pen.globalAlpha=level*.84;
          pen.drawImage(white,-70,-thickness*1.65,140,thickness*3.3);
        }
        if(day<1){pen.globalAlpha=level*(1-day);pen.drawImage(strip,-144,0,288,thickness);}
        if(day>0){pen.globalAlpha=level*day;pen.drawImage(silver,-144,0,288,thickness);}
        pen.restore();
      }
      edges.forEach(function(edge){
        // 반투명한 동안과 마우스로 카드를 들어 올렸을 때에는 바탕만 비춘다.
        if(!edge.started && !edge.el.classList.contains('in'))return;
        if(!edge.started){edge.started=true;return;}
        edge.age+=dt;
        edge.cover=ease((edge.age-edge.wait)/.18);
        if(!edge.cover)return;
        var b=edge.rect,dx=x-b.x,dy=y-b.y;
        var nearX=Math.max(0,-dx,dx-b.w),nearY=Math.max(0,-dy,dy-b.h);
        if(nearX>140 || nearY>140 || edge.el.matches(':hover'))return;
        fade=edge.cover*(mobile?1.35:1);pen.save();pen.translate(-dx,-dy);
        if(edge.angle){
          pen.translate(b.w/2,b.h/2);pen.rotate(edge.angle);pen.translate(-b.w/2,-b.h/2);
        }
        pen.beginPath();
        if(pen.roundRect)pen.roundRect(0,0,b.w,b.h,edge.radius);
        else pen.rect(0,0,b.w,b.h);
        pen.clip();
        var h=edge.photo?24:12;
        if(mobile && !edge.photo)h=10+(edge.story?14*ease((b.w*1.25-dy-65)/80):0);
        if(mobile && y>dawn){
          var primary=dx<b.w/2;
          var shift=-42-15*Math.sin(clock*.8);
          var key=fade;
          fade*=.52;
          side(nearX,primary?b.w:0,dy+shift,primary?Math.PI/2:-Math.PI/2,h);
          fade=key;
        }
        side(Math.abs(dy),dx,0,0,h);
        side(Math.abs(dy-b.h),dx,b.h,Math.PI,h);
        side(Math.abs(dx),0,dy,-Math.PI/2,h);
        side(Math.abs(dx-b.w),b.w,dy,Math.PI/2,h);
        pen.restore();
      });
    }
    // 좌우 거리, 깊이에 따른 세로 위치, 반지름, 광량, 초점
    var lens=[
      [-52,-49,18,.78,0],[17,-76,31,.41,1],[67,24,53,.39,2],[-103,38,27,.53,1],
      [-17,73,17,.51,1],[-102,-73,58,.36,2],[122,-38,26,.51,0],[29,131,72,.22,2],
      [172,37,38,.37,1],[-198,-29,76,.25,2],[61,-122,19,.43,0],[-42,114,42,.33,1],
      [-158,63,17,.59,0],[218,81,88,.18,2],[200,-70,54,.26,1],[-273,33,38,.36,1]
    ];
    // 여백의 길이와 글자까지의 거리에 따라 광원 전체를 감쇠한다.
    // 완전히 나타난 사진과 카드는 앞 레이어에서 빛을 자연스럽게 가린다.
    function ease(v){
      v=unit(v);return v*v*(3-2*v);
    }
    function roomAt(x,y,solid){
      var d=300;
      for(var i=0;i<bounds.length;i++){
        var b=bounds[i];
        if(y<b.y-d || y>b.bottom+d || x<b.x-d || x>b.right+d)continue;
        var dx=Math.max(0,b.x-x,x-b.right),dy=Math.max(0,b.y-y,y-b.bottom);
        var distance=Math.sqrt(dx*dx+dy*dy);
        if(b.edge && !solid)distance+=b.edge.cover*300;
        d=Math.min(d,distance);
      }
      return d;
    }
    // 창가의 넓은 반사. 흰색을 기준으로 아주 옅은 샴페인색과 사선의 결을 더한다.
    function daylight(){
      var cv=document.createElement('canvas');cv.width=280;cv.height=180;
      var c=cv.getContext('2d');
      if(!c)return cv;
      var img=c.createImageData(280,180),p=img.data;
      for(var j=0;j<180;j++)for(var i=0;i<280;i++){
        var x=(i-139.5)/140,y=(j-89.5)/90,r=x*x+y*y,k=(j*280+i)*4;
        var axis=x+.73*y;
        var key=Math.exp(-axis*axis*8-r*1.34);
        var side=Math.exp(-Math.pow((axis+.39)*8,2)-r*2);
        var l=unit(key*1.26+side*.58),white=ease((key-.28)*1.6);
        p[k]=255;p[k+1]=238+17*white;p[k+2]=186+69*white;
        p[k+3]=255*ease(1-r)*(.27+.65*l);
      }
      c.putImageData(img,0,0);return cv;
    }
    var windowLight=daylight(),pearl=plate(192,5),white=plate(120,6),glow=plate(96,7);
    var glass=[[-121,-24,128,.89],[78,-61,58,.69],[134,43,145,.56],[-56,75,71,.65]];
    // 카드 뒤에서 새어 나온 빛의 흰 중심과 바깥쪽의 따뜻한 굴절.
    function caustic(){
      var cv=document.createElement('canvas');cv.width=cv.height=160;
      var c=cv.getContext('2d');
      if(!c)return cv;
      var img=c.createImageData(160,160),p=img.data;
      for(var j=0;j<160;j++)for(var i=0;i<160;i++){
        var x=(i-79.5)/80,y=(j-79.5)/80,k=(j*160+i)*4;
        var r=Math.hypot(x,y),f=ease((.59-r)/.34);
        p[k]=255;p[k+1]=234+21*f;p[k+2]=173+82*f;
        p[k+3]=255*ease(1-r)*(.75+.25*f);
      }
      c.putImageData(img,0,0);return cv;
    }
    var bounce=caustic();
    // 빛이 닿는 쪽의 짧은 반사. 중심은 카드 아래에 가리고 가장 밝은 부분만 가장자리로 샌다.
    function edgeLight(){
      var cv=document.createElement('canvas');cv.width=112;cv.height=192;
      var c=cv.getContext('2d');
      if(!c)return cv;
      var img=c.createImageData(112,192),p=img.data;
      for(var j=0;j<192;j++)for(var i=0;i<112;i++){
        var x=(i-55.5)/56,y=(j-95.5)/96,k=(j*112+i)*4;
        var r=x*x+y*y,ray=Math.exp(-Math.pow(y+.17*x,2)*275-x*x*3);
        var ice=ease(1-r*8)+ray,alpha=ease(1-r)*(.79+.21*ray);
        p[k]=255;p[k+1]=232+23*ice;p[k+2]=149+106*ice;p[k+3]=255*alpha;
      }
      c.putImageData(img,0,0);return cv;
    }
    var glint,softGold,softPearl;
    // 좁은 화면의 양쪽 여백은 시차를 두고 빛을 받는다.
    // 안쪽 보케는 카드가 다 나타난 뒤에만 그림 뒤로 들어간다.
    var banks=[[10,-82,76,.89],[43,-7,58,.7],[5,74,93,.74],[58,119,37,.49]];
    function spill(x,y,power,day,lag){
      var start=x<width/2?1:-1;
      for(var i=0;i<2;i++){
        var dir=i?-start:start,edge=dir>0?0:width;
        var delay=i?-62-lag*.31:0,intensity=power*(i?.54:1.13);
        var side=edge+dir*(18+7*Math.sin(clock*.75+i))-x;
        stamp(glow,side,delay,118,131,intensity*day*.68);
        var clear=roomAt(x+side,y+delay,false);
        if(day>0){
          // 또렷한 반사는 글과 등장 중인 사진까지의 여백 안에서만 비춘다.
          var free=roomAt(x+side+dir*19,y+delay,false);
          stamp(bounce,side+dir*19,delay,82,87,intensity*day*(.3+.46*ease(free/40)));
          var beam=Math.min(84,clear);
          stamp(glow,side,delay,beam,Math.min(27,beam),intensity*day*.7*ease(beam/52));
        }
        if(day<1){
          stamp(mist,side,delay,134,128,intensity*(1-day)*(.08+.47*ease(clear/89)));
        }
        for(var j=0;j<banks.length;j++){
          var item=banks[j],phase=clock*.52+j*2+i*4;
          var u=edge+dir*(item[0]+8*Math.sin(phase));
          var v=delay+item[1]+10*Math.cos(phase)-lag*(.38-.11*j);
          var r=Math.min(item[2],ry-Math.abs(v),roomAt(u,y+v,false));
          var a=intensity*item[3]*ease((r-10)/34);
          stamp(j%2?apricot:softGold,u-x,v,r,r,a*day*1.35);
          stamp(j%2?pearl:softPearl,u-x,v,r,r,a*day*.36);
          stamp(discs[j%3],u-x,v,r,r,a*(1-day)*.57);
        }
      }
      for(var m=0;m<edges.length;m++){
        var e=edges[m],b=e.rect;
        if(y<b.y-104 || y>b.bottom+104)continue;
        var present=ease(1-Math.max(0,b.y-y,y-b.bottom)/104);
        var left=start>0?b.x:b.right;
        var rimX=left+start*7;
        // 반투명한 동안에는 날카로운 반사를 넣지 않는다.
        stamp(bounce,rimX-x,0,53,73,present*power*day*.72);
        var reach=Math.min(80,roomAt(rimX,y,false));
        var level=present*power*ease(reach/67);
        stamp(glint,rimX-x,0,reach*.61,reach,level*(.62+.38*day));
      }
      // 글을 피해 초록 제목 위쪽의 빈 곳에 남는 렌즈 반사.
      var top=night+92-y;
      if(Math.abs(top)<ry){
        var group=.56*power*ease((ry-Math.abs(top))/64);
        for(var k=0;k<6;k++){
          var pos=width*(.1+.158*k)+7*Math.sin(clock*.37+k);
          var h=top+21*Math.sin(k*4.5+clock*.26);
          var rad=Math.min(ry-Math.abs(h),roomAt(pos,y+h,false),lens[k+2][2]*1.25);
          stamp(discs[k%3],pos-x,h,rad,rad,group*ease(rad/20)*(.25+.13*Math.sin(k*7.3)));
        }
      }
    }

    // 신청 칸 앞에 남은 여백 안에서만 모인다. 스크롤을 멈춰도 잔광이 이어진다.
    var landing=document.createElement('canvas'),land=landing.getContext('2d');
    if(!land)return null;
    landing.className='csx-lens csx-arrive';
    var embers=[[-142,3,35],[-109,13,17],[-53,-9,29],[52,11,24],[89,-7,40],[146,8,17]];
    var settle=0,rested=false,half=0,landingReady=false;
    function arrive(y,dt,still){
      var distance=last-y;
      if(landingReady)return;
      if(distance>245 && !still && !settle){
        if(!rested){land.setTransform(1,0,0,1,0,0);land.clearRect(0,0,landing.width,landing.height);}
        rested=true;return;
      }
      var near=ease(1-distance/245);
      // 도착한 뒤 위로 되돌아가거나 폭을 바꿔도 흩어지는 장면을 다시 시작하지 않는다.
      if(still)settle=1;
      else if(distance<48 || settle>0)settle=Math.min(1,settle+dt/2.08);
      rested=settle===1;
      landingReady=rested;
      var fall=ease((settle-.18)/.82),drop=-10*(1-fall);
      var opacity=settle?1:ease(near*1.25);
      var cx=landing.width*.5,cy=landing.height*.5;
      land.setTransform(1,0,0,1,cx,cy);land.clearRect(-cx,-cy,cx*2,cy*2);
      function expose(image,x,y,w,h,a){
        if(a<.004)return;
        land.globalAlpha=unit(a);land.drawImage(image,x-w,y-h,w*2,h*2);
      }
      expose(glow,0,0,cx*.89,cy,opacity*.69);
      var energy=opacity*(.62+.38*fall);
      expose(bounce,0,drop,100,half*.99,energy*.86);
      expose(mist,0,drop,75,half*.94,energy*.53);
      for(var i=0;i<embers.length;i++){
        var dot=embers[i],t=ease((settle-.027*i)/.83);
        var x=dot[0]*(1-t)*Math.min(1,cx/185);
        var v=dot[1]*(1-t)+Math.sin(i*2.7+t*5)*4*(1-t)+drop*t;
        var r=Math.min(dot[2]*(1-.39*t),half-Math.abs(v)-2);
        var level=(1-t*t)*opacity;
        expose(i%2?apricot:honey,x,v,r,r,level*(i%3?.79:.62));
        expose(pearl,x,v,r,r,level*.62);
      }
      // 여섯 상이 만나면 같은 방향의 큰 조리개 상 하나와 흰 심만 남긴다.
      var focus=ease((settle-.32)/.62),rad=half*(.56+.29*focus);
      expose(honey,0,drop,rad,rad,focus*.86);
      expose(sun,0,drop,70,70,energy);
      land.globalCompositeOperation='source-atop';
      land.fillStyle='#fff';land.globalAlpha=.405;land.fillRect(-cx,-cy,2*cx,2*cy);
      land.globalCompositeOperation='source-over';
      // 흰 번짐을 낸 뒤 기존 테만 얹어 도착한 윤곽을 남긴다.
      expose(pearl,0,drop,rad,rad,focus*.75);
      expose(rays,0,drop,half*.98,half*.98,energy*(.84-.26*focus));
      expose(white,0,drop,27,27,energy);
    }

    // 크림 배경과 노을의 높이에 맞춰 흰빛의 양을 미리 계산한다.
    // 4px당 한 점만 저장하고, 움직이는 빛에서 색이 있는 부분에만 겹친다.
    var exposureMap=document.createElement('canvas');
    function prepareExposure(paper){
      exposureMap.width=1;exposureMap.height=Math.ceil(root.offsetHeight/4);
      var c=exposureMap.getContext('2d');
      if(!c)return;
      var pixels=c.createImageData(1,exposureMap.height);
      for(var i=0;i<exposureMap.height;i++){
        var y=i*4+2;
        var dist=Math.min(y-dawn,Math.max(night-y,y-dusk));
        var level=y<night?Math.min(unit((y-dawn-125)/(night-dawn-705)),unit((night-110-y)/470)):
          Math.min(unit((y-dusk-120)/(paper-dusk-120)),unit((last-y)/(last-paper)));
        var amount=(.155+.47*level)*ease((dist+62)/100);
        var duskLight=.82*ease((dist+58)/84)*(1-ease((dist-140)/127));
        amount=Math.max(amount,duskLight);
        var k=i*4;
        pixels.data[k]=pixels.data[k+1]=pixels.data[k+2]=255;
        pixels.data[k+3]=255*amount;
      }
      c.putImageData(pixels,0,0);
    }
    function develop(y){
      if(y+ry<dawn-90 || (y-ry>night+90 && y+ry<dusk-90))return;
      ctx.save();
      ctx.setTransform(1,0,0,1,0,0);
      ctx.globalCompositeOperation='source-atop';
      ctx.globalAlpha=1;
      ctx.drawImage(exposureMap,0,(y-ry)/4,1,ry/2,0,0,point.width,point.height);
      ctx.restore();
    }

    // 사례 사진 사이의 두 틈과 양옆에만, 서로 다른 깊이의 반사가 지나간다.
    var panes=[],row,stories;
    function caseWindows(cases){
      row=cases;panes=[];
      if(mobile)return;
      stories=edges.filter(function(e){return e.story;});
      var middle=box('.three figure:nth-child(2)');
      var spots=[cases.x-24,(box('.three figure').right+middle.x)/2,
        (middle.right+box('.three figure:last-child').x)/2,cases.right+24];
      spots.forEach(function(u,i){
        var outer=!i || i===3,dir=i<2?-1:1;
        if(outer && Math.min(u,width-u)<32)u+=dir*40;
        var cv=document.createElement('canvas'),c=cv.getContext('2d');
        if(!c)return;
        cv.className='csx-pane';cv.width=300;cv.height=360;
        cv.style.left=(u-150)+'px';
        c.translate(150,180);
        function cast(img,x,y,r,a){
          c.globalAlpha=a;c.drawImage(img,x-r,y-r,r*2,r*2);
        }
        cast(bounce,0,0,150,1);
        cast(honey,dir*19,-65,outer?82:59,.78);
        cast(apricot,dir*4,68,outer?59:78,.6);
        cast(pearl,dir*19,-65,outer?82:59,.36);
        cast(white,0,0,outer?113:137,1);
        c.globalCompositeOperation='source-atop';
        c.fillStyle='#fff';c.globalAlpha=.20;c.fillRect(-150,-180,300,360);
        markers.appendChild(cv);panes.push(cv);
      });
    }
    var panePhase=0;
    function panePosition(i,angle){
      var shift=.26*Math.sin(Math.PI*row.progress)*Math.sin(i*4.12+panePhase+clock*.47+angle);
      var center=row.y+150+(row.h-300)*(row.progress+shift);
      return 'translate3d(0,'+Math.round(center-180)+'px,0)';
    }
    function caseLight(y,power){
      if(!panes.length)return;
      var amount=ease((y-row.y+65)/125)*ease((row.bottom+60-y)/125);
      if(!amount && !row.active)return;
      row.active=!!amount;
      // 보케가 제목과 설명까지 올라가지 않도록 카드 높이 안에서만 이동한다.
      row.progress=unit((y-row.y+65)/(row.h+125));
      var cover=stories.reduce(function(a,e){return Math.min(a,e.cover);},1);
      row.gain=amount*cover;
      panes.forEach(function(cv,i){
        cv.style.opacity=(row.gain*power*(.92+.08*Math.sin(clock*1.4+i*4))).toFixed(3);
        if(row.gain)cv.style.transform=panePosition(i,0);
      });
    }
    function light(y,dt,still){
      if((y===first || y===last) && previous===y)return;
      if(previous==null || still || Math.abs(y-previous)>ry){previous=y;exposure=drift=0;}
      var dy=y-previous;
      previous=y;clock+=dt;
      exposure+=(dy/Math.max(.012,dt)*.15-exposure)*(1-Math.exp(-dt*(dy?13:5)));
      drift=(drift+dy)*Math.exp(-dt*4.2);
      var pulse=still?0:Math.sin(clock*1.366),x=curve(y);
      var distance=Math.min(Math.abs(y-dawn),Math.abs(y-night),Math.abs(y-dusk));
      var twilight=unit(1-distance/200),dark=unit(.5+Math.max(dawn-y,Math.min(y-night,dusk-y))/120);
      var gold=Math.max(dark,ease((twilight-.42)/.45)),day=1-gold;
      var start=unit((y-first)/85),end=unit((last-y)/140);
      var peak=(.92+.075*pulse)*start,zoom=(mobile?.82:1)*(1+twilight*.35+pulse*.065);
      zoom*=.78+.22*end;
      peak*=ease((last-y)/82);
      // 폰의 광원은 여백에서만 보이고, 옆으로 빠질 때는 반사광만 남는다.
      var border=Math.min(x,width-x),open=mobile?ease((border-24)/63):1;
      var gutter=roomAt(x,y,true);
      var visible=open*ease((gutter-5)/(15+20*day));
      var center=mobile?width/2:x;
      point.style.transform='translate3d('+(center-rx).toFixed(2)+'px,'+(y-ry).toFixed(2)+'px,0)';
      ctx.setTransform(point.width/(2*rx),0,0,point.height/(2*ry),point.width/2,point.height/2);
      ctx.clearRect(-rx,-ry,2*rx,2*ry);
      if(mobile)ctx.translate(x-center,0);
      reflect(x,y,peak*(1.08+.1*day),dt,day);
      caseLight(y,peak);
      if(!peak)return;
      var air=roomAt(x,y,false),breath=ease((air-1)/72);
      var widthScale=mobile?.76:1;
      var offset=Math.min(85,Math.max(-85,drift));
      if(mobile && open<1 && y>dawn){
        spill(x,y,peak*(1-open)*ease((y-dawn)/110)*ease((distance-76)/78),day,offset);
        for(var m=0;m<pools.length;m++){
          var delta=pools[m]-y;
          if(Math.abs(delta)>=154)continue;
          var shift=(x<width/2?1:-1)*Math.min(width*.26,115);
          var spread=peak*(1-open)*ease(1-Math.abs(delta)/154)*ease((distance-72)/75);
          var height=Math.min(116,ry-Math.abs(delta));
          stamp(bounce,shift,delta,117,height,spread*day*.78);
          stamp(glow,shift,delta,150,height,spread*day*.8);
          var reflected=Math.min(102,roomAt(x+shift,y+delta,false),height);
          var glassLight=spread*ease((reflected-24)/43);
          stamp(pearl,shift,delta,reflected,reflected,glassLight*day*.65);
          stamp(discs[2],shift,delta,reflected,reflected,glassLight*gold*.22);
          stamp(mist,shift,delta,144,height,spread*gold*(.052+.43*ease(reflected/65)));
        }
      }
      if(day>.001){
        var strength=day*peak*(.33+.67*breath)*(.52+.48*open)*(1-.47*bloom);
        stamp(windowLight,0,0,rx,ry*(.7+.3*end),strength*end);
        if(!mobile)stamp(bounce,0,0,173,154,strength*end);
        for(var i=0;i<(mobile?3:glass.length);i++){
          var g=glass[i],u=g[0]*widthScale+Math.sin(clock*.48+i*3)*9;
          var v=g[1]+Math.cos(clock*.61+i)*7-offset*(.56-.12*i);
          var free=roomAt(x+u,y+v,false);
          var radius=Math.min(g[2]*widthScale,free,ry-Math.abs(v),rx-Math.abs(u));
          var amount=ease((radius-22)/38)*(.84+.16*Math.sin(clock*.9+i*4));
          var lightness=strength*end*amount*g[3];
          stamp(i%2?honey:apricot,u,v,radius,radius,lightness*1.35);
          stamp(pearl,u,v,radius,radius,lightness*.52);
        }
      }
      if(gold>.001){
        var power=peak*gold*(.14+.86*ease(air/82))*(.51+.49*open);
        stamp(mist,0,0,Math.min(rx,270*zoom),Math.min(ry,210*zoom),power*(.4-.15*dark));
        for(var j=0;j<(mobile?10:lens.length);j++){
          var item=lens[j],depth=item[4],r=item[2]*zoom;
          var a=item[0]*(mobile?.74:1.14)+8*Math.sin(j*7+clock*.42);
          var b=item[1]+Math.cos(j+clock*.58)*9-offset*(.8-depth*.31);
          r*=depth===2?1.62:depth===0?1.73:1.14;
          if(j===1 || j===4 || j===7)a*=.27;
          var gap=roomAt(x+a,y+b,false);
          var level=unit(1-Math.abs(b)/233)*(.78+.22*Math.sin(j*11+clock*1.1));
          level*=ease(gap/r)*ease((ry-Math.abs(b))/r);
          r=Math.min(gap,r,ry-Math.abs(b),rx-Math.abs(a));
          stamp(discs[depth],a,b,r,r,peak*gold*end*item[3]*level*(dark+.49*twilight)*open*(1-.78*bloom));
        }
      }
      // 같은 곡선을 거꾸로 더듬어 노출 잔상을 만든다. 글자 앞에서는 먼저 꺼진다.
      var reach=Math.sign(exposure)*Math.min(180,Math.abs(exposure))*end*(1-bloom);
      var count=mobile?14:20,px=x,py=y;
      if(Math.abs(reach)>2)for(var k=1;k<=count;k++){
        var t=k/count,yy=y-reach*t,xx=curve(yy),w=(12+18*t)*zoom;
        var dx=xx-px,dyStep=yy-py,len=Math.hypot(dx,dyStep);
        if(yy<first || yy>last || Math.abs(xx-x)>rx-w)break;
        var clearance=roomAt((xx+px)/2,(yy+py)/2,false);
        if(clearance<len*.5+4)break;
        var energy=peak*.38*(1-t)*unit(Math.abs(reach)/36)*ease((clearance-len*.5)/w)*open;
        w=Math.min(w,(clearance-len*.5)*.96);
        ctx.save();
        ctx.translate((xx+px)/2-x,(yy+py)/2-y);ctx.rotate(Math.atan2(dyStep,dx));
        stamp(mist,0,0,w+len*.5,w,energy*gold);
        stamp(glow,0,0,w+len*.5,w,energy*day);
        ctx.restore();px=xx;py=yy;
      }
      var veil=ease((air-2)/46)*peak*open;
      stamp(mist,0,0,112*zoom,107*zoom,veil*.4*gold);
      stamp(mist,0,0,62*zoom,50*zoom,veil*.28*gold);
      stamp(glow,0,0,158*zoom,110*zoom,veil*.78*day*(.38+.62*visible));
      var moving=ease(Math.abs(exposure)/65),core=1-.65*bloom;
      var size=Math.min(zoom*(54+40*unit(gutter/29)),air*2.1);
      var reachLight=Math.min(air,zoom*(53+44*moving+23*bloom),border);
      stamp(rays,0,0,reachLight,reachLight,visible*peak*(.89+.11*moving)*(1-.48*bloom));
      size*=core;
      stamp(sun,0,0,size*.86,size*.86,unit(peak*1.2)*visible*gold);
      stamp(white,0,0,size*.45,size*.45,unit(peak*1.22)*visible*day);
      stamp(white,0,0,Math.min(21,size*.36),Math.min(21,size*.36),visible*peak);
      develop(y);
      split(x,y,gutter);
    }
    // 실제 이동 경로의 매듭에만 표식을 놓는다. 진단 두 가지, 고른 한 가지, 남는 문서 세 장.
    var signs={
      together:'<path d="'+hexagon(20,20,15.8)+'"/><path d="'+hexagon(36,20,15.8)+'"/>',
      focus:'<path d="'+hexagon(28,20,15)+'"/>',
      papers:'<rect x="10" y="9" width="21" height="26" rx="3" transform="rotate(-13 20 34)"/>'+
        '<rect x="25" y="9" width="21" height="26" rx="3" transform="rotate(13 36 34)"/>'+
        '<rect x="17" y="4" width="22" height="30" rx="3"/>'
    };
    var pools=[],seals=[],path=[],bounds=[],first,last,width,mobile,bias,choice,choices,maxY;
    function query(s){return root.querySelector(s);}
    function box(el){
      if(typeof el==='string') el=query(el);
      var x=0,y=0,w=el.offsetWidth,h=el.offsetHeight;
      for(var e=el;e && e!==root;e=e.offsetParent){x+=e.offsetLeft;y+=e.offsetTop;}
      return {x:x,y:y,w:w,h:h,right:x+w,bottom:y+h};
    }
    root.querySelectorAll('.gl,.fig').forEach(function(el){
      var photo=el.matches('.fig');
      edges.push({el:el,story:el.matches('.three figure'),age:0,cover:0,photo:photo,radius:photo?22:el.matches('figure')?20:el.matches('.paper')?6:18});
    });
    function knot(x,y){path.push({x:x,y:y});}
    function curve(y){
      for(var i=1;i<path.length;i++){
        var b=path[i],a=path[i-1];
        if(y>b.y)continue;
        var t=Math.max(0,(y-a.y)/Math.max(1,b.y-a.y));
        return a.x+(b.x-a.x)*t*t*(3-2*t);
      }
      return path[path.length-1].x;
    }
    // 표식 가까이 오면 같은 중심에 잠깐 머문 뒤 다시 가속한다.
    function rendezvous(y){
      for(var i=0;i<seals.length;i++){
        var at=seals[i].y,d=y-at;
        // 긴 사례 카드가 끝나는 쪽에서는 뒤의 빛이 먼저 문서 중심에 닿는다.
        var hold=mobile?60:(seals[i].papers && d<0?100:35);
        var span=hold*1.45+40;
        if(Math.abs(d)<span+hold)return at+d*ease((Math.abs(d)-hold)/span);
      }
      return y;
    }
    // 스크롤 자체는 건드리지 않는다. 각 표식에서 한 번만 초점을 고정한 뒤 현재 위치로 부드럽게 잇는다.
    var visited={},meeting=null,bloom=0;
    function encounter(y,dt,still){
      bloom=0;
      if(still){meeting=null;return y;}
      if(!meeting){
        for(var i=0;i<seals.length;i++){
          var mark=seals[i];
          if(visited[i] || Math.abs(mark.y-y)>.6)continue;
          // 위아래 여백이 다른 표식에서도 여섯 상이 사진 안으로 들어가지 않게 한다.
          var arms=[];
          for(var j=0;j<6;j++){
            var beam=beams[j%3],dir=j<3?1:-1,arm=(mobile?68:88)*(.46+.54*beam[j<3?2:3]);
            while(arm>24 && roomAt(width/2+dir*beam[0]*arm,mark.y+dir*beam[1]*arm,true)<arm*.34)arm-=3;
            arms.push(arm);
          }
          visited[i]=true;
          meeting={y:mark.y,t:0,arms:arms,cream:!mark.el.classList.contains('csx-focus')};
          break;
        }
      }
      if(!meeting)return y;
      var delta=y-meeting.y;
      if(Math.abs(delta)>innerHeight*.76){meeting=null;return y;}
      // 빠른 이동에서는 화면 밖으로 나가기 전에 잔상을 먼저 모은다.
      meeting.t=Math.max(meeting.t+dt,1.84*ease(Math.abs(delta)/(innerHeight*.72)));
      var t=meeting.t;
      if(t>=1.84){meeting=null;return y;}
      if(t<1.24)bloom=ease(Math.min(t,1.24-t)/.62);
      return meeting.y+delta*ease((t-1.24)/.6);
    }
    function split(x,y,air){
      if(bloom<.002)return;
      var size=Math.min(1,air/46),spread=bloom*size;
      // 두 크림 표식에서만 넓힌다. 노을 위 표식의 원래 색과 크기, 여섯 갈래 경로는 그대로 둔다.
      var radius=meeting.cream?size*1.29:size,ink=meeting.cream?honey:amber;
      // 커진 상이 일찍 켜지지 않도록 감쇠 기준도 함께 넓힌다.
      var fade=meeting.cream?12.9:10;
      for(var i=0;i<6;i++){
        var pair=beams[i%3],dir=i<3?1:-1;
        var arm=meeting.arms[i],reach=arm*spread;
        var u=dir*pair[0]*reach,v=dir*pair[1]*reach;
        var free=roomAt(x+u,y+v,true);
        var r=Math.min(arm*(.29+.04*Math.sin(i*4))*radius*(.35+.65*bloom),free);
        var gain=bloom*ease(r/fade)*(.92+.08*Math.sin(i*2.7));
        var nightfall=meeting.cream?0:ease((30-y-v+dusk)/85)*ease((y+v-night)/110);
        stamp(glow,u,v,r*1.72,r*1.72,gain*(.38-.3*nightfall));
        stamp(discs[i%2],u,v,r,r,gain*nightfall*.96);
        stamp(ink,u,v,r,r,gain*(.88-.84*nightfall));
      }
    }
    function focus(height,headerHeight){
      bias=Math.max(0,height*.56-headerHeight-first);
    }
    function layout(field,headerHeight){
      path=[];bounds=[];width=root.clientWidth;mobile=matchMedia('(max-width:767px)').matches;
      var mid=width/2,hero=box('.hf'),dark=box('.csx-dark'),doc=box('.csx-keep');
      var diag=box('.csx-diag .wrap'),fast=box('.csx-fast .wrap'),ai=box('.csx-dark .wrap');
      var fit=box('.csx-fit .wrap'),cases=box('.three'),pages=box('.papers'),cta=box('.act');
      function set(p,n){layer.style.setProperty(p,Math.round(n)+'px');}
      set('--dawn',hero.bottom);set('--night',dark.y);set('--dusk',dark.bottom);set('--paper',doc.y);
      dawn=hero.bottom;night=dark.y;dusk=dark.bottom;
      rx=mobile?Math.max(240,width*.5):390;ry=mobile?224:250;
      point.style.width=rx*2+'px';point.style.height=ry*2+'px';
      // 움직이는 부분만 다시 그린다. 폴드에서는 약 10만, PC에서는 약 22만 화소다.
      var pw=mobile?Math.round(rx*1.36):585,ph=mobile?305:375;
      if(point.width!==pw || point.height!==ph){point.width=pw;point.height=ph;}
      var rimWidth=mobile?width:320;
      rim.style.width=rimWidth+'px';
      if(rim.width!==Math.round(rimWidth*.7))rim.width=Math.round(rimWidth*.7);
      edges.forEach(function(edge){
        var el=edge.el;
        edge.rect=box(el);edge.wait=.82+.12*Number(el.style.getPropertyValue('--i')||0);
        edge.angle=mobile?0:(el.matches('.tilt')?-1.6:el.matches('.tiltr')?1.4:0)*Math.PI/180;
      });
      pools=[];
      if(mobile){
        if(!glint){
          glint=edgeLight();softGold=plate(80,8,true);softPearl=plate(80,5,true);
        }
        // 그림이 긴 구간은 광원을 밖으로 보내고, 앞뒤 여백에 머무는 반사를 차례로 켠다.
        edges.forEach(function(edge){
          var r=edge.rect;
          pools.push(r.y-12,r.bottom+12);
        });
        root.querySelectorAll('.csx-sec h2,.csx-dark h2,.head h2').forEach(function(el){
          var heading=box(el);
          pools.push(heading.y-56,heading.bottom+16);
        });
        pools=pools.sort(function(a,b){return a-b;}).filter(function(v,i,list){return !i || v-list[i-1]>75;});
      }
      previous=null;
      first=field.y;
      half=Math.min(60,Math.floor((root.offsetHeight-cta.bottom)/2));
      last=root.offsetHeight-half;
      focus(innerHeight,headerHeight);
      maxY=field.bottom;bounds=[];
      var lane=mobile?14:Math.max(12,diag.x+10);
      var a=mobile?lane:(box('.steps').right+box('.csx-diag .fig').x)/2;
      var b=mobile?width-lane:(box('.csx-fast .fig').right+box('.tl').x)/2;
      var c=mobile?lane:(box('.vs').right+box('.csx-dark .fig').x)/2;
      var d=mobile?width-lane:(box('.three figure:nth-child(2)').right+box('.three figure:last-child').x)/2;
      var e=mobile?lane:(box('.papers .paper:nth-child(2)').right+box('.papers .paper:last-child').x)/2;
      root.querySelectorAll('.hf-txt,.hf-tag,.hf-hint,.eye,h2,.lead,.steps li,.fig,.tl,.vs>div,.three figure,.paper,.act').forEach(function(el){
        var r=box(el),pad=el.matches('.tilt,.tiltr') && !mobile?10:0;
        if(el.matches('.hf-hint,.hf-tag')){
          var z=el.getBoundingClientRect(),p=root.getBoundingClientRect();
          if(el.matches('.hf-hint')){
            var range=document.createRange();range.selectNodeContents(el);z=range.getBoundingClientRect();
          }
          r={x:z.left-p.left,y:z.top-p.top,right:z.right-p.left,bottom:z.bottom-p.top};
        }
        r.edge=edges.find(function(e){return e.el===el;});
        if(mobile && el.matches('.tl')){
          bounds.push({x:r.x,y:r.y,right:r.x+34,bottom:r.bottom+28});
          var walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),node,range=document.createRange();
          var anchor=el.getBoundingClientRect();
          while((node=walker.nextNode())){
            if(!node.textContent.trim())continue;
            range.selectNodeContents(node);
            Array.from(range.getClientRects()).forEach(function(row){
              var left=r.x+row.left-anchor.left,top=r.y+row.top-anchor.top;
              bounds.push({x:left-4,y:top-4,right:left+row.width+4,bottom:top+row.height+28});
            });
          }
          return;
        }
        if(el.matches('h2,.lead,.eye')){
          // 인라인 줄의 실제 폭을 쓴다. 오른쪽 빈 곳까지 제목으로 취급하지 않는다.
          var line=document.createRange(),boxEl=el.getBoundingClientRect();
          line.selectNodeContents(el);
          Array.from(line.getClientRects()).forEach(function(row){
            if(!row.width || !row.height)return;
            var left=r.x+row.left-boxEl.left,top=r.y+row.top-boxEl.top;
            bounds.push({x:left-3,y:top-4,right:left+row.width+3,bottom:top+row.height+28});
          });
          return;
        }
        r.x-=pad+1;r.right+=pad+1;r.y-=12;r.bottom+=(el.hasAttribute('data-rv')?32:8)+pad;
        bounds.push(r);
      });
      var stops='';
      function bend(y0,y1,x1,x2,x3,key){
        var y=(y0+y1)/2;
        var lock=key && signs[key]?Math.min(22,(y1-y0)*.15):0;
        knot(x1,y0);
        if(lock)knot(x2,y-lock);
        knot(x2,y);
        if(lock)knot(x2,y+lock);
        knot(x3,y1);
        if(!key || y1-y0<36) return;
        if(signs[key]){
          stops+='<svg class="csx-seal csx-'+key+'" viewBox="0 0 56 40" focusable="false" '+
            'style="left:'+x2+'px;top:'+y+'px">'+signs[key]+'<path class="csx-seed" d="'+hexagon(28,20,3.9)+'"/></svg>';
          return;
        }
        // 열 가지 선택은 배경의 보케와 분리해 다섯 번째만 환하게 남긴다.
        stops+='<div class="'+key+'"><div class="csx-reflections"></div><svg class="csx-lens" viewBox="0 0 220 26" focusable="false">';
        for(var n=0;n<10;n++)stops+='<path d="'+hexagon(11+22*n,13,n===4?8.6:5.1)+'"/>';
        stops+='</svg></div>';
      }
      knot(field.x,first);
      var out=mobile?width*.82:field.x-Math.min(146,field.width*.39);
      bend(field.bottom-8,diag.y-18,out,mid+Math.min(75,width*.08),a);
      // 작은 화면에서도 사진이 안쪽으로 들어간 만큼 빛이 따라 들어간다.
      function around(name,laneX){
        if(!mobile)return;
        var f=box(name),left=laneX<mid,gap=left?f.x:width-f.right;
        knot(laneX,f.y-16);
        knot(left?gap*.55:width-gap*.55,f.y+f.h*.4);
        knot(laneX,f.bottom+8);
      }
      around('.csx-diag .fig',a);
      bend(diag.bottom+46,fast.y-20,a,mid,b,'together');
      around('.csx-fast .fig',b);
      bend(fast.bottom+46,ai.y-20,b,mid,c,'csx-ten');
      choice=path[path.length-2].y;
      around('.csx-dark .fig',c);
      bend(ai.bottom+46,fit.y-20,c,mid,d,'focus');
      bend(cases.bottom+36,box('.csx-keep .head').y-20,d,mid,e,'papers');
      var side=mobile?lane:Math.min(width-14,pages.right+20);
      knot(e,pages.bottom+34);knot(side,Math.max(pages.bottom+35,cta.y-14));
      knot(side,cta.bottom+12);knot(mid,last);
      markers.innerHTML=stops;choices=markers.querySelector('.csx-ten');
      prepareExposure(doc.y);caseWindows(cases);
      landing.width=Math.min(420,width);landing.height=half*2;
      landing.style.top=last+'px';markers.appendChild(landing);
      rested=false;landingReady=false;meeting=null;
      // 노을 안쪽에 초점이 다른 반사를 남긴다. 줄이기 설정에서도 같은 풍경이다.
      [dawn,night,dusk].forEach(function(at,j){
        var glow=document.createElement('canvas'),w=Math.min(width,mobile?450:850),h=mobile?136:182;
        glow.width=w;glow.height=h;glow.className='csx-haze';
        glow.style.top=(at-h/2)+'px';
        var haze=glow.getContext('2d');
        if(!haze)return;
        for(var k=0;k<10;k++){
          var a=lens[(k*7+j*3)%lens.length],r=(mobile?.7:1.02)*(a[2]*.73+12);
          var px=w*(.5+a[0]/610),py=h*(.5+(j===1?1:-1)*(.18+.15*Math.sin(k*3.85+j)));
          r=Math.min(r,py,h-py,roomAt(mid-w/2+px,at-h/2+py,false));
          haze.globalAlpha=(k===4?.48:.13+.105*Math.cos(k*2.85))*unit(r/14);
          haze.drawImage(discs[a[4]],px-r,py-r,r*2,r*2);
        }
        if(j===1 && choices)choices.querySelector('.csx-reflections').appendChild(glow);
        else markers.prepend(glow);
      });
      if(mobile){
        // 긴 초록 구간에서 주광이 아래로 내려간 뒤에도 제목 위에 얕은 반사를 남긴다.
        var sky=document.createElement('canvas'),skyPen=sky.getContext('2d');
        sky.className='csx-haze csx-canopy';sky.width=width;sky.height=116;
        sky.style.top=(night+24)+'px';
        if(skyPen)for(var m=0;m<7;m++){
          var cx=width*(.06+m*.146),cy=66+Math.sin(m*4.13)*22;
          var size=Math.min(23+21*Math.cos(m*5.2),cy,116-cy,roomAt(cx,night+24+cy,false));
          if(size<9)continue;
          skyPen.globalAlpha=.10+.09*(m%3);
          skyPen.drawImage(discs[(m+2)%3],cx-size,cy-size,2*size,2*size);
        }
        if(skyPen)markers.prepend(sky);
      }
      // 매 프레임 좌표가 갱신되는 여섯 이름은 정적인 노을 배치가 끝난 다음에 참조한다.
      bounds=bounds.concat(field.axis);
      seals=Array.from(markers.querySelectorAll('.csx-seal'),function(el){
        return {el:el,y:parseFloat(el.style.top),papers:el.classList.contains('csx-papers')};
      });
    }
    function track(y,dt,still){
      if(!path.length)return;
      // 첫 장에서는 입자 중심에서 출발한다. 선택의 밤을 지나면 열 개의 반사가 잦아든다.
      if(!still && y>last+innerHeight*.56+ry)return false;
      if(y<maxY && bias)y-=bias*Math.min(1,(maxY-y)/Math.max(1,maxY-first-bias));
      y=encounter(rendezvous(Math.max(first,Math.min(y,last))),dt,still);
      if(choices && previous!==y)choices.style.setProperty('--many',(.26+.74*unit((choice+100-y)/165)).toFixed(2));
      seals.forEach(function(s){
        var lit=Math.abs(y-s.y)<12;
        if(s.lit!==lit){s.el.classList.toggle('csx-lit',lit);s.lit=lit;}
        var passed=y>s.y+12;
        if(s.passed===passed)return;
        s.passed=passed;s.el.classList.toggle('csx-passed',passed);
      });
      arrive(y,dt,still);
      light(y,dt,still);
      return !still && y>first && (y<last || !rested);
    }
    // 잔상이 잦아들면 마지막 그림을 그대로 두고 합성 단계에서만 한 호흡씩 밝힌다.
    var breathing=[],paced=[];
    function rest(){
      if(meeting || !point.animate)return false;
      var parts=rimLit?[point,rim]:[point];
      // 4.6초의 한 주기를 138번으로 나눠 고주사율 화면에서도 초당 30회만 바꾼다.
      parts.forEach(function(el){
        breathing.push(el.animate([{opacity:1,easing:'ease-in-out'},
          {opacity:.82,easing:'ease-in-out'},{opacity:1}],
          {duration:4600,iterations:Infinity,easing:'steps(138)'}));
      });
      // 같은 13.8초 확대 곡선을 멈춘 동안에만 초당 30번 표본화한다. 재개할 때 시계는 그대로 둔다.
      root.querySelectorAll('.three figure.in:not(.csx-rest) img').forEach(function(img){
        if(!img.getAnimations)return;
        img.getAnimations().forEach(function(a){
          if(a.animationName!=='csxBreathe' || !a.effect || !a.effect.updateTiming)return;
          a.effect.updateTiming({easing:'steps(414)'});paced.push(a.effect);
        });
      });
      // PC 사례의 네 반사는 같은 궤도를 돈다. 한 바퀴에 세 번 숨 쉬고, 재개할 때 위상을 잇는다.
      if(row.gain)panes.forEach(function(cv,i){
        var frames=[];
        for(var j=0;j<=48;j++){
          var a=2*Math.PI*j/48;
          var level=row.gain*(.92+.075*Math.sin(clock*1.366+3*a))*(.92+.08*Math.sin(clock*1.4+i*4+3*a));
          frames.push({transform:panePosition(i,a),opacity:level});
        }
        breathing.push(cv.animate(frames,{duration:2000*Math.PI/.47,iterations:Infinity,easing:'steps(401)'}));
      });
      return true;
    }
    function wake(smooth){
      paced.forEach(function(effect){effect.updateTiming({easing:'linear'});});
      paced=[];
      breathing.forEach(function(a){
        var el=a.effect.target;
        if(el===panes[0])panePhase=(panePhase+(a.currentTime||0)*.00047)%(2*Math.PI);
        if(smooth)el.animate([{opacity:getComputedStyle(el).opacity},{}],{duration:180,easing:'ease-out'});
        a.cancel();
      });
      breathing=[];
    }
    root.prepend(layer);root.appendChild(rim);
    return {layout:layout,focus:focus,track:track,rest:rest,wake:wake,remove:function(){
      wake(false);
      rim.remove();layer.remove();
    }};
  }
  function mount(root){
    if(root.__csxClose)root.__csxClose();
    var hero=root.querySelector('.hf'),tl=root.querySelector('.tl'),list=root.querySelector('[data-cycle]');
    var clean=[],gone=false,raf=0,layout=true,scroll=true,still=motion.matches,seen=new Set(),order=new Map();
    var header,form,finish,ro,dt=0,nowHero=.55,then=0,due=0,step=1000/60,cycle=0,checked=-1;
    var chart=field(hero,listen,resize),road=journey(root),counters=new Map(),travel=0;
    var viewChanged=false,pageWidth,pageHeight,density,menuHeight,viewHeight,targetHeight;
    var lastMove=0,resting=false,slow=false;
    var fitTimeline=timeline(tl,clean);
    root.__csxClose=close;hero.__sbaGl=true;
    function listen(el,name,cb){
      el.addEventListener(name,cb,{passive:name!=='click' && name!=='webglcontextlost'});
      clean.push(function(){el.removeEventListener(name,cb);});
    }
    function close(){
      if(gone)return;
      gone=true;cancelAnimationFrame(raf);
      clean.forEach(function(fn){fn();});
      if(finish)finish.remove();
      tl.classList.remove('csx-settled');
      chart.dispose();if(road)road.remove();
      root.classList.remove('csx-on','csx-motion','csx-sleep');delete hero.__sbaGl;
      if(root.__csxClose===close)delete root.__csxClose;
    }
    function ask(){
      if(!raf && !gone && !document.hidden)raf=requestAnimationFrame(frame);
    }
    function resize(){layout=true;ask();}
    function viewport(){viewChanged=true;ask();}
    function wake(smooth){
      if(resting)road.wake(smooth);
      resting=false;
    }
    // 상단 메뉴와 신청 폼은 각각 따로 들어온다. 폼 바깥, 바닥글 앞에만 해질녘을 더한다.
    function surroundings(){
      var h=document.querySelector('section.global-top')||document.querySelector('header.global-header');
      if(h!==header){
        if(ro && header)ro.unobserve(header);
        header=h;if(ro && h)ro.observe(h);resize();
      }
      var f=document.querySelector('.cs-form');
      if(f===form && (!f || finish && finish.previousElementSibling===f))return;
      if(finish)finish.remove();
      form=f;
      if(f){
        finish=document.createElement('div');finish.className='csx-sunset';
        finish.setAttribute('aria-hidden','true');f.after(finish);
      }
    }
    function reveal(el){
      if(!el.hasAttribute('data-rv') || el.classList.contains('in'))return;
      el.classList.add('in');
      el.querySelectorAll('[data-n]').forEach(function(b){
        var n=Number(b.getAttribute('data-n'));
        if(n>1 && !still){b.textContent='0';counters.set(b,{el:el,to:n,t:0});}
      });
    }
    function checks(){
      var index=still?5:Math.min(5,Math.floor((cycle-.7)/1.84)+1);
      if(cycle>11.5 && !still)index=0;
      if(checked===index)return;
      checked=index;
      Array.from(list.children).forEach(function(el,i){el.classList.toggle('on',i<index);});
    }
    function frame(t){
      raf=0;
      if(!root.isConnected){close();return;}
      if(document.hidden)return;
      if(!layout && !still && !(slow && (scroll || viewChanged)) && t+.8<due){ask();return;}
      dt=then?Math.min(.064,(t-then)*.001):0;
      if(viewChanged){
        viewChanged=false;
        targetHeight=innerHeight;
        if(pageWidth!==root.clientWidth || pageHeight!==root.offsetHeight || density!==devicePixelRatio)layout=true;
        scroll=true;
      }
      if(scroll || layout){lastMove=t;wake(!still && !layout);}
      // 멈춘 직후에는 잔상과 카드 등장을 30장으로 이어 가고, 이동 입력은 바로 받는다.
      var quiet=t-lastMove,slower=quiet>120 && !seen.has(hero) && !counters.size;
      var gap=slower?step*2:step;
      due=layout || slower!==slow || t-due>=gap?t+gap:due+gap;
      slow=slower;
      var loop=false;
      if(layout){
        var hh=header && Math.round(header.getBoundingClientRect().height);
        if(hh>0 && hh<200)root.style.setProperty('--csx-hdr',hh+'px');
        else root.style.removeProperty('--csx-hdr');
        fitTimeline();
        var fieldSize=chart.size();
        menuHeight=hh||0;
        if(road)road.layout(fieldSize,menuHeight);
        pageWidth=root.clientWidth;pageHeight=root.offsetHeight;density=devicePixelRatio;
        viewHeight=targetHeight=innerHeight;scroll=true;
      }
      // 주소창만 접히면 경로와 표식을 보존하고 화면 안의 기준 높이만 따라간다.
      if(viewHeight!==targetHeight){
        var delta=targetHeight-viewHeight;
        viewHeight=still || Math.abs(delta)<.1?targetHeight:viewHeight+delta*(1-Math.exp(-Math.min(dt||.016,.022)*18));
        if(road)road.focus(viewHeight,menuHeight);
        scroll=true;loop=!still;
      }
      var move=scroll || layout || (!still && !resting && seen.has(root));
      if(scroll || layout)travel=still?Infinity:viewHeight*.56-root.getBoundingClientRect().top;
      if(seen.has(hero) || layout){
        if(!still && seen.has(hero)){nowHero+=dt;loop=true;}
        chart.draw(still?3.1:nowHero,dt,still);
      }
      if(road && move && road.track(travel,dt,still) && seen.has(root)){
        if(quiet>2250 && !seen.has(hero) && viewHeight===targetHeight)resting=road.rest();
        if(!resting)loop=true;
      }
      counters.forEach(function(c,b){
        c.t+=dt;var p=still || !seen.has(c.el)?1:Math.min(1,c.t/.85);
        var str=String(Math.round(c.to*(1-Math.pow(1-p,3))));
        if(b.textContent!==str)b.textContent=str;
        if(p===1)counters.delete(b);else loop=true;
      });
      if(seen.has(list) && !still){cycle=(cycle+dt)%13.8;checks();loop=true;}
      then=loop?t:0;layout=scroll=false;if(loop)ask();
    }
    // SVG 안의 도형 변형은 스타일로 멈추지 않으므로 따로 세운다.
    function chartPaper(){
      var svg=root.querySelector('.radar');if(!svg)return;
      if(still){svg.pauseAnimations();svg.setCurrentTime(0);}
      else if(seen.has(svg.closest('.paper')))svg.unpauseAnimations();
      else svg.pauseAnimations();
    }
    function preference(){
      if(motion.matches)tl.classList.add('csx-settled');
      still=motion.matches;root.classList.toggle('csx-motion',!still);
      if(still)root.querySelectorAll('[data-rv]').forEach(reveal);
      checks();chartPaper();resize();
    }
    function visibility(){
      root.classList.toggle('csx-sleep',document.hidden);
      cancelAnimationFrame(raf);raf=then=due=0;wake(false);
      if(!document.hidden)resize();
    }
    function visible(el,yes){
      if(el===root && !yes)wake(false);
      el.classList.toggle('csx-rest',!yes);
      if(yes){seen.add(el);reveal(el);}else seen.delete(el);
      if(el.matches('.paper'))chartPaper();
    }
    var io=window.IntersectionObserver && new IntersectionObserver(function(entries){
      if(gone)return;
      entries.forEach(function(entry){visible(entry.target,entry.isIntersecting);});
      ask();
    });
    if(io)clean.push(function(){io.disconnect();});
    // 작은 제목 아래 설명도 제목과 같이 나타난다.
    root.querySelectorAll('.head > .lead:not([data-rv])').forEach(function(el){
      el.setAttribute('data-rv','');
      clean.push(function(){el.removeAttribute('data-rv');});
    });
    if(io)io.observe(root);else seen.add(root);
    root.querySelectorAll('[data-rv],.hf,.beat,[data-cycle]').forEach(function(el){
      if(el.hasAttribute('data-rv')){
        var k=order.get(el.parentElement)||0;order.set(el.parentElement,k+1);
        if(el.matches('.head > .lead'))k=1;
        if(el.matches('.steps li,.three figure,.paper,.vs>div'))k+=1;
        el.style.setProperty('--i',k);
      }
      if(io){el.classList.add('csx-rest');io.observe(el);}else visible(el,true);
    });
    root.querySelectorAll('.three figure>img').forEach(function(img){
      var clip=document.createElement('div');clip.className='csx-photo';
      img.before(clip);clip.appendChild(img);clean.push(function(){clip.replaceWith(img);});
    });
    // 테두리 네 가닥과 앞쪽 흰 심이 같은 속도로 한 바퀴를 돈다.
    root.querySelectorAll('.gl:not(.fig)').forEach(function(el){
      var edge=document.createElementNS('http://www.w3.org/2000/svg','svg');
      edge.setAttribute('class','csx-edge');edge.setAttribute('aria-hidden','true');edge.setAttribute('focusable','false');
      var r=el.matches('.paper')?6:el.matches('figure')?20:18;
      edge.innerHTML=[[20,'#b07e22',.2],[12,'#d9ae4b',.6],[7,'#f3d889',.94],[2,'#fbefc3',1]].map(function(u){
        return '<rect x="0" y="0" width="100%" height="100%" rx="'+r+'" ry="'+r+'" pathLength="100" stroke="'+u[1]+'" opacity="'+u[2]+'" stroke-dasharray="0 '+(100-u[0])+' '+u[0]+' 0"/>';
      }).join('');
      el.appendChild(edge);clean.push(function(){edge.remove();});
      listen(el,'pointerenter',function(e){
        if(still || e.pointerType==='touch')return;
        el.classList.add('csx-pass');void el.offsetWidth;el.classList.remove('csx-pass');
      });
    });
    listen(root,'click',function(e){
      var go=e.target.closest('[data-go]');if(!go)return;
      var dest=go.dataset.go==='how'?root.querySelector('#csx-how'):document.querySelector('.cs-form');
      if(!dest)return;
      e.preventDefault();
      // 키보드 사용자가 다음 탭으로 곧장 이름 칸에 갈 수 있게 한다.
      // 폼 자체의 속성, 초점 순서, 입력 동작은 바꾸지 않는다.
      if(e.detail===0){
        var entry=dest.closest('section')||dest.parentElement;
        var temporary=!entry.hasAttribute('tabindex');
        if(temporary){
          entry.tabIndex=-1;
          entry.addEventListener('blur',function(){entry.removeAttribute('tabindex');},{once:true});
        }
        entry.focus({preventScroll:true});
      }
      var hh=header?header.getBoundingClientRect().height:0;
      window.scrollTo({top:scrollY+dest.getBoundingClientRect().top-hh,behavior:still?'instant':'smooth'});
    });
    listen(root,'focusin',function(e){var el=e.target.closest('[data-rv]');if(el)reveal(el);});
    if(window.ResizeObserver){
      ro=new ResizeObserver(resize);
      root.querySelectorAll(':scope>section,.hf-txt,.wrap,.tl,.act').forEach(function(el){ro.observe(el);});
      clean.push(function(){ro.disconnect();});
    }
    // 본문과 신청 칸, 머리글이 교체되는 경로만 본다. 블록 안의 입력·숫자 변경은 감시하지 않는다.
    var mo=new MutationObserver(function(){
      if(!root.isConnected){close();return;}
      if(header && header.isConnected && form && form.isConnected &&
         finish && finish.previousElementSibling===form)return;
      watch();
    });
    function watch(){
      mo.disconnect();
      surroundings();
      var parents=new Set();
      [root,form,header].forEach(function(el){
        for(var p=el && el.parentElement;p && !parents.has(p);p=p.parentElement){
          parents.add(p);mo.observe(p,{childList:true});
        }
      });
      // 늦게 들어오는 블록을 찾는 동안에만 해당 페이지 내부 변경도 본다.
      if(!form || !header){
        var section=root.parentElement.closest('section'),page=section && section.parentElement;
        var area=page && !header?page.parentElement:page;
        if(area && area!==document.body)mo.observe(area,{childList:true,subtree:true});
      }
    }
    watch();clean.push(function(){mo.disconnect();});
    if(motion.addEventListener)listen(motion,'change',preference);
    listen(window,'scroll',function(){if(!still){scroll=true;ask();}});
    // 카드가 들리거나 돌아오면 정지해 둔 반사도 다시 계산한다.
    function hover(e){
      if(resting && e.pointerType!=='touch' && e.target.closest('.gl,.fig')){scroll=true;ask();}
    }
    listen(root,'pointerover',hover);listen(root,'pointerout',hover);
    listen(window,'resize',viewport);listen(document,'visibilitychange',visibility);
    if(document.fonts)document.fonts.ready.then(resize);
    if(document.hidden)visibility();
    if(road)root.classList.add('csx-on');
    preference();
    return {close:close,resize:resize};
  }
  var bound=null,active;
  function boot(){
    var root=bm.container && bm.container.querySelector('.csx');
    if(bound!==root || root && !root.__csxClose){
      if(active)active.close();
      bound=root;active=root?mount(root):null;
    }else if(active)active.resize();
    return !!root;
  }
  if(!boot()){
    var tries=0,timer=setInterval(function(){if(boot() || ++tries>200)clearInterval(timer);},50);
  }
  bm.onContextChange=boot;
};
