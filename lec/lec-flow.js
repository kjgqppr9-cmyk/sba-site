/* 은하의 별 → 강의마다 켜지는 한 칸 → 신청서 앞 한 개의 육각형.
   섹션과 카드가 문서에 붙어 있으므로 스크롤 때는 위치를 계산하지 않는다. */
(() => {
  'use strict';
  const script = document.currentScript;
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('lec-flow.css', script.src).href;
  css.onerror = () => {
    css.remove();
    // 스크립트 실패와 같은 경로로 태그를 지우고 기존 배경을 복구한다.
    script.dispatchEvent(new Event('error'));
  };
  css.onload = start;
  document.head.append(css);

  const $ = (selector, parent = document) => parent.querySelector(selector);
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
  const px = n => n + 'px';

  // 조리개의 여섯 변까지 거리로 초점, 반투명한 면, 가장자리의 이중 반사를 한 번만 굽는다.
  const plates = new Map();
  function aperture(type) {
    if (plates.has(type)) return plates.get(type);
    const c = document.createElement('canvas'), n = 192;
    c.width = c.height = n;
    const ctx = c.getContext('2d'), img = ctx.createImageData(n,n);
    const soft = type === 'mist', night = type === 'night';
    const blur = soft ? .21 : .035;
    let seed = 8537;
    for(let j=0,k=0; j<n; j++) for(let i=0; i<n; i++,k+=4){
      const x=(2*i+1)/n-1, y=(2*j+1)/n-1;
      const ax=Math.abs(x), ay=Math.abs(y), r=Math.hypot(x,y);
      const d=Math.max(ax,ax*.5+ay*.8660254)-.646;
      const z=d/blur, rim=1/(1+z*z), face=smooth(.5-z*.39);
      seed = (Math.imul(1664525,seed)+1013904223)>>>0;
      const grain=(seed/4294967296-.5)*(soft?.018:.068);
      let red=255, g, b, a;
      if(type==='distant'){
        const fog=smooth(.5-d*2.25);
        g=210+20*fog; b=123+41*fog;
        a=.88*fog*smooth((1-Math.max(ax,ay))/.19);
      }else if(type==='bloom'){
        // 중심은 흰빛, 초점 밖으로 갈수록 살구색이 얇아지며 사라진다.
        const hot=Math.exp(-r*r*11);
        g=210+45*hot; b=148+107*hot;
        a=.96*Math.exp(-r*r*4.4)*smooth((1-r)*4);
      }else if(type==='rim'||type==='lit'||type==='gem'){
        const edge=1/(1+(d/.027)**2), inner=1/(1+((d+.065)/.012)**2);
        const glint=clamp(.5-.5*x+.35*y), white=Math.exp(-r*r*6);
        if(type==='rim'){
          red=226;g=169+32*glint;b=71+30*glint;
          a=.57*edge+.025*face;
        }else{
          const gem=type==='gem';
          const side=clamp(.43-.48*y+.36*x+grain);
          const hot=clamp(white*(gem?1.36:.24)+.22*glint+.3*inner);
          g=177+43*side+66*hot+27*edge;
          b=66+66*side+154*hot+85*edge;
          a=(gem?.91:.84)*face+.46*edge;
          if(gem&&Math.abs(d+.09)<.035){
            const facet=smooth(1-Math.abs(d+.09)/.035);
            g+=facet*46; b+=facet*116;
          }
        }
        a*=smooth((1-Math.max(ax,ay))/.17);
      }else if(type==='star'){
        const line=Math.min(ay,Math.abs(ay*.5-ax*.866));
        const ray=Math.exp(-line*65-r*3.8);
        a=clamp(1.9*ray+2.1*Math.exp(-r*r*80)+.47*Math.exp(-r*r*5))*smooth((1-r)*4);
        g=202+53*a; b=92+163*a;
      }else{
        const gleam=clamp(.52+.35*y-.29*x);
        a=face*((soft?.39:night?.38:.68)+.19*gleam+grain)+rim*(soft?.11:.68);
        if(night){
          g=189+33*gleam+25*rim; b=80+42*gleam+36*rim;
        }else{
          g=226+11*gleam+grain*22-15*rim; b=186+20*gleam-71*rim+grain*90;
        }
        a*=smooth((1-Math.max(ax,ay))/.17);
      }
      img.data.set([red,g,b,255*clamp(a)],k);
    }
    ctx.putImageData(img,0,0);
    plates.set(type,c);
    return c;
  }

  // 여백 안에서만 빛을 굽는다. 네 변에 가까워질수록 농도와 기울기가 함께 0이 된다.
  // 칸과 별은 별도 레이어라 번짐을 넓혀도 윤곽이 흐려지지 않는다.
  function wash(pool,w,h,cx,cy,unit,sign,near,far){
    const c=document.createElement('canvas');
    c.className='lf-light lf-wash';
    const scale=Math.min(1,360/Math.max(w,h));
    const nx=c.width=Math.ceil(w*scale),ny=c.height=Math.ceil(h*scale);
    const ctx=c.getContext('2d'), image=ctx.createImageData(nx,ny);
    const stepX=w/nx,stepY=h/ny;
    function glass(x,y,r){
      const u=Math.abs(x)/r,v=Math.abs(y)/r;
      const d=Math.max(u,u*.5+v*.866);
      return smooth((1.55-d)/1.16);
    }
    function taper(at,center,limit){
      const t=(at-center)/(at<center?center:limit-center);
      return Math.exp(-.6*t*t/(1-t*t));
    }
    const fades=Array.from({length:nx},(_,i)=>taper((i+.5)*stepX,cx,w));
    for(let j=0,k=0;j<ny;j++){
      const py=(j+.5)*stepY, y=(py-cy)/unit;
      const fadeY=taper(py,cy,h);
      for(let i=0;i<nx;i++,k+=4){
        const px=(i+.5)*stepX, x=sign*(px-cx)/unit;
        const fade=fadeY*fades[i];
        const r=x*x+y*y, hot=Math.exp(-r*15);
        const a=glass(x+near[0],y-near[1],near[2]);
        const b=glass(x-far[0],y+far[1],far[2]);
        const alpha=fade*(.31*Math.exp(-r*2.1)+.31*a+.25*b+.53*hot);
        image.data[k]=255;
        image.data[k+1]=215+39*hot+7*b;
        image.data[k+2]=158+96*hot+7*a;
        image.data[k+3]=255*clamp(alpha);
      }
    }
    ctx.putImageData(image,0,0);
    box(c,0,0,w,h);
    pool.append(c);
  }

  // 중심으로 내려오는 순서로 배치한다. 각 칸의 가로·세로 위치, 거리, 밝기.
  const cascade=[
    [ .045,.73,.97,1],[-.137,.53,.78,.87],[ .183,.39,1.15,.60],
    [-.31,.305,1.33,.46],[ .312,.225,.73,.73],[-.045,.23,.79,.62],
    [ .139,.65,.70,.68]
  ];

  function make(parent,cls) {
    const el = document.createElement('div');
    el.className=cls;
    parent.append(el);
    return el;
  }
  function box(el,x,y,w,h){
    Object.assign(el.style,{left:px(x),top:px(y),width:px(w),height:px(h)});
  }
  // 모든 좌표는 해당 여백 안의 비율. 움직이는 빛까지 그 여백 밖으로 나가지 않는다.
  function paint(pool,w,h,kind,phase) {
    const s=Math.min(h,w), mid=w/2, cy=h/2;
    function light(type,x,y,size,cls='',delay=0){
      const c=document.createElement('canvas');
      const n=Math.min(256,Math.ceil(size*2));
      c.width=c.height=n;
      c.className='lf-light '+cls;
      c.getContext('2d').drawImage(aperture(type),0,0,n,n);
      box(c,x-size/2,y-size/2,size,size);
      c.style.setProperty('--lf-delay',-delay+'s');
      c.style.setProperty('--lf-time',(4.4+delay%3)+'s');
      pool.append(c);
      return c;
    }
    if(kind==='current'){
      wash(pool,w,h,mid,cy,h*1.15,1,[.39,.055,.27],[.37,.09,.225]);
      return;
    }
    if(kind==='card'){
      const tile=light(phase===2||phase===3?'distant':'lit',mid,cy,78,'lf-tile');
      pool.style.opacity=cascade[phase][3];
      Object.assign(tile.style,{left:'0',top:'0',width:'100%',height:'100%',animationDelay:(6-phase)*.075+'s'});
      return;
    }
    if(kind==='one'){
      const reach=Math.min(w*.32,s*.91);
      light('bloom',mid,cy,s*1.55,'lf-aura');
      light('mist',mid-s*.5,cy+s*.07,s*.76,'lf-haze',2);
      light('mist',mid+s*.49,cy-s*.09,s*.63,'lf-haze',4);
      for(let i=0;i<6;i++){
        const t=i*Math.PI/3;
        const c=light('lit',mid,cy,s*(.26+.046*(i%3)),'lf-gather');
        c.style.setProperty('--lf-dx',px(Math.cos(t)*reach));
        c.style.setProperty('--lf-dy',px(Math.sin(t)*s*.37));
      }
      light('gem',mid,cy,s*.77,'lf-seal');
      light('star',mid,cy,s*1.03,'lf-heart');
      return;
    }
    if(kind==='sky'||kind==='dusk'){
      const evening=kind==='dusk', unit=Math.min(h,w*.24);
      const x=w*(evening?.45:.59), y=h*(evening?.39:.55);
      const scatter=evening?
        [[-.28,.04,.64],[-.09,.06,.37],[.06,-.03,.46],[.19,.07,.74]]:
        [[-.41,-.12,.7],[-.26,.03,.31],[-.15,-.09,.83],[-.064,.14,.39],
         [.015,-.1,.45],[.084,.04,.69],[.16,-.13,.28],[.29,.045,.52]];
      scatter.forEach(([dx,dy,d],i)=>{
        light(d>.5?'mist':'night',x+w*dx,y+h*dy,d*unit,'lf-constellation',i*.73);
      });
      if(!evening)light('star',x,y,unit*.9,'lf-constellation',3);
      return;
    }
    if(kind==='bank'){
      const unit=Math.min(w*.9,h,290), sign=phase%2?1:-1;
      wash(pool,w,h,mid,cy,unit,1,[.095,.14*sign,.31],[.15,.1*sign,.17]);
      light('warm',mid+unit*.18,cy-unit*.14*sign,unit*.43,'lf-haze',4);
      light('warm',mid-unit*.12,cy-unit*.27*sign,unit*.24,'lf-haze',2);
      light('star',mid+unit*.04,cy-unit*.06*sign,unit*.54,'lf-haze',5);
      return;
    }
    // 여섯 자리의 윤곽과 채워진 면을 분리해 앞 장의 빛을 다음 장으로 넘긴다.
    const unit=Math.min(h,w*.62), cx=w*[.46,.59,.49][phase];
    const center=h*[.56,.48,.51][phase], r=unit*[.264,.307,.34][phase];
    const order=[.96,.81,1.08,.88,1.04,.84];
    const sign=phase===1?-1:1;
    wash(pool,w,h,cx,center,unit,sign,[.39,.065,[.27,.32,.36][phase]],[.405,.11,[.16,.185,.22][phase]]);
    for(let i=0;i<6;i++){
      const t=(i+3)*Math.PI/3+[.08,-.22,0][phase];
      const x=cx+Math.cos(t)*r*[1.24,1.42,1.06][phase],y=center+Math.sin(t)*r;
      const d=r*order[i]*1.03;
      light('rim',x,y,d,'lf-outline');
      if(i<2*(phase+1)){
        const cell=light('lit',x,y,d,i<2*phase?'lf-full':'lf-fill');
        if(i>=2*phase)cell.style.animationDelay=(.14+.34*(i-2*phase))+'s';
      }
    }
    light('star',cx,center,unit*(.46+phase*.105),'lf-pulse');
  }

  // 상세·신청 창이 열리면 뒤의 빛은 쉬고 키보드 이동도 창 안에 머문다.
  function focusDialog(){
    const overlay=$('#ov.on');
    if(overlay&&!overlay.contains(document.activeElement))$('[data-close]',overlay)?.focus({preventScroll:true});
  }
  function bindDialog(overlay, sync){
    if(!overlay)return;
    overlay.setAttribute('role','dialog');
    overlay.setAttribute('aria-modal','true');
    let back=null;
    function update(){
      if(overlay.classList.contains('on')){
        if(!back)back=document.activeElement;
        const title=$('h3',overlay);
        if(title){title.id='lf-dialog-title';overlay.setAttribute('aria-labelledby',title.id);}
        focusDialog();
        requestAnimationFrame(focusDialog);
      }else if(back){
        if(back.isConnected)back.focus({preventScroll:true});
        back=null;
      }
      sync();
    }
    new MutationObserver(update).observe(overlay,{attributes:true,attributeFilter:['class'],childList:true,subtree:true});
    overlay.addEventListener('focusout',e=>{
      if(!overlay.contains(e.relatedTarget))requestAnimationFrame(focusDialog);
    });
    overlay.addEventListener('keydown',e=>{
      if(e.key!=='Tab')return;
      const nodes=Array.from(overlay.querySelectorAll('button,input,textarea,a[href],select,[tabindex]'))
        .filter(el=>el.tabIndex>=0&&!el.disabled&&el.getClientRects().length);
      const first=nodes[0],last=nodes[nodes.length-1];
      if(first&&document.activeElement===(e.shiftKey?first:last)){
        e.preventDefault();(e.shiftKey?last:first).focus();
      }
    });
    update();
  }

  function start(){
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    // 직접 주소 진입과 뒤로 가기 때 브라우저의 초기 초점 복원 뒤에도 확인한다.
    window.addEventListener('pageshow',()=>requestAnimationFrame(focusDialog));
    const selectors=['.lhx','.slp','#sba-apply','.sba-ft'];
    let roots=[], fields=[], frame=0;
    const pools=new Map(), visible=new Set(), bound=new WeakSet();
    // 폭이나 바깥 블록이 바뀌어 다시 그려도 끝난 장면은 되감지 않는다.
    const filled=new WeakSet();
    let watched=new WeakSet();
    let gathered=false;
    const sleeping=new IntersectionObserver(entries=>{
      for(const e of entries)e.target.classList.toggle('lf-sleep',!e.isIntersecting);
    });
    function play(el){
      const active=visible.has(el)&&!motion.matches&&!document.hidden&&!$('#ov.on');
      // 숨은 탭에서는 다음 프레임이 오지 않을 수 있어 모이는 동작만 끝낸 뒤 멈춘다.
      if(!active&&!gathered&&el.matches('.lf-one.lf-lit.lf-seen')){
        for(const a of el.getAnimations({subtree:true})){
          if(a.effect.getComputedTiming().iterations!==Infinity)a.finish();
        }
        gathered=true;
      }
      el.classList.toggle('lf-lit',active);
    }
    const io=new IntersectionObserver(entries=>{
      for(const e of entries){
        if(!e.target.isConnected) continue;
        if(e.isIntersecting) visible.add(e.target);
        else visible.delete(e.target);
        if(e.intersectionRatio>=.45)e.target.classList.add('lf-seen');
        play(e.target);
      }
    },{threshold:[0,.45]});
    const sync=()=>visible.forEach(play);
    motion.addEventListener('change',sync);
    document.addEventListener('visibilitychange',sync);
    const resize=new ResizeObserver(layout);
    const changes=new MutationObserver(schedule);
    function schedule(){
      if(!frame) frame=requestAnimationFrame(()=>{frame=0; mount();});
    }
    function remove(pool){
      visible.delete(pool);io.unobserve(pool);pool.remove();
    }
    function mount(){
      const next=selectors.map(sel=>$(sel));
      if(!next[1]){
        // 강의 페이지를 떠났다. 떼어진 블록과 그림을 놓아준다.
        if(roots.length){
          changes.disconnect();resize.disconnect();sleeping.disconnect();
          pools.forEach(remove);pools.clear();
          roots=[];fields=[];watched=new WeakSet();
        }
        watchBlocks(next);return;
      }
      if(next.some((el,i)=>el!==roots[i]) || fields.some(f=>f&&!f.isConnected)){
        changes.disconnect();resize.disconnect();sleeping.disconnect();
        watched=new WeakSet();
        fields=next.map((root,i)=>{
          const old=fields[i];
          if(root)resize.observe(root);
          if(root===roots[i]&&old?.parentElement===root)return old;
          old?.remove();
          if(!root)return null;
          // 블록 전체를 복제한 경우 빈 캔버스도 함께 복제된다.
          $(':scope > .lf-field',root)?.remove();
          root.classList.add(['lf-sky','lf-lessons','lf-paper','lf-foot'][i]);
          const field=make(root,'lf-field');
          field.setAttribute('aria-hidden','true');
          return field;
        });
        roots=next;
        for(const [key,el] of pools)if(!el.isConnected){remove(el);pools.delete(key);}
        watchBlocks(roots);
        const overlay=$('#ov',roots[1]);
        if(overlay&&!bound.has(overlay)){bound.add(overlay);bindDialog(overlay,sync);}
        for(const block of document.querySelectorAll('.lhx,.slp .now,.slp .sch-sec,.slp .list-sec,.sba-ft,.slp .calbox')){
          sleeping.observe(block);
        }
        for(const el of document.querySelectorAll('.lhx-act,.slp section,.slp .wrap,#cards,#openGrid,.af-box,.af-title,.sba-ft__inner')){
          resize.observe(el);
          changes.observe(el,{childList:true,subtree:true,characterData:true});
        }
      }
      layout();
    }
    function layout(){
      const [sky,lessons,paper,foot]=roots;
      if(!lessons?.isConnected||!lessons.clientWidth)return;
      const width=document.documentElement.clientWidth;
      const plans=new Map();
      // 실제 열 너비에 맞춰 여백을 먼저 잡아 둔다. 0건일 때는 남기지 않는다.
      const groups=[];
      for(const grid of lessons.querySelectorAll('#openGrid,#cards')){
        const cards=grid.querySelectorAll('.open-card,.lc');
        if(cards.length&&!grid.clientWidth)return;
        for(const el of cards)if(!watched.has(el)){
          watched.add(el);
          for(const animated of el.querySelectorAll('.btn.wide,.dday,.ccm'))sleeping.observe(animated);
        }
        const count=Math.min(cards.length,cascade.length);
        const unit=Math.max(40,Math.min(59,grid.clientWidth*.125));
        const depth=unit*(count===1?1.4:count<4?2.02:2.52);
        const pad=count?px(depth+22):'0px';
        if(grid.style.getPropertyValue('--lf-space')!==pad)grid.style.setProperty('--lf-space',pad);
        groups.push({grid,cards,count,unit,depth});
      }
      function pool(key,i,x,y,w,h,kind,phase=0){
        if(!fields[i]||w<6||h<6)return;
        plans.set(key,{i,x,y,w,h,kind,phase});
      }
      // 등장 중인 translateY는 레이아웃 좌표에 포함하지 않는다.
      function rect(el,root){
        const r=el.getBoundingClientRect(), style=getComputedStyle(el);
        const dy=style.transform==='none'?0:new DOMMatrixReadOnly(style.transform).m42;
        const y=r.top-root.getBoundingClientRect().top-dy;
        return {x:r.left,right:r.right,y,bottom:y+r.height,w:r.width,h:r.height};
      }
      const vars=roots.map(root=>root?{'--lf-x':px(-root.getBoundingClientRect().left),'--lf-w':px(width)}:{});
      let airHeight, lightStop;
      const act=sky&&$('.lhx-act',sky);
      if(act){
        const last=rect(act,sky), air=sky.offsetHeight-last.bottom;
        airHeight=px(Math.max(0,air));
        const hint=$('.lhx-hint',sky);
        const cap=hint?rect(hint,sky).y:sky.offsetHeight;
        // 단추가 제자리에 도착하기 전에는 그 아래로 내려오는 빛을 가린다.
        const h=cap-last.bottom;
        lightStop=px(Math.max(0,Math.min(air*.65,h)));
        const w=Math.min(width*.79,air*7,h*10);
        pool('sky',0,(width-w)*.72,last.bottom,w,h,'sky');
      }
      const cal=$('.sch-sec',lessons), list=$('.list-sec',lessons);
      if(!cal||!list)return;
      const noon=rect(cal,lessons);
      vars[1]['--lf-calendar']=px(noon.y);
      vars[1]['--lf-noon']=px(noon.y+noon.h/2);
      vars[1]['--lf-list']=px(rect(list,lessons).y);
      for(const [index,title] of lessons.querySelectorAll('h2.sec').entries()){
        const section=title.closest('section');
        if(!section)continue;
        const eye=$('.eyebrow',section), sub=$('.sec-sub',section);
        if(!eye||!sub)continue;
        const range=document.createRange();range.selectNodeContents(title);
        const right=Math.max(range.getBoundingClientRect().right,eye.getBoundingClientRect().right);
        const end=rect(sub,lessons).y;
        const top=rect(section,lessons).y;
        const avail=width-right;
        if(avail<Math.min(112,(end-top)*.93)){
          // 긴 제목 오른쪽에서 작아지는 대신 앞 섹션과 제목 사이의 빈 곳을 쓴다.
          const prev=section.previousElementSibling;
          const extra=prev?.matches('section')?parseFloat(getComputedStyle(prev).paddingBottom):0;
          const y=top-Math.max(0,extra-22);
          const h=rect(eye,lessons).y-y;
          const w=Math.min(width*.82,h*2.7);
          pool(title,1,(width-w)*.83,y,w,h,'head',index);
        }else{
          const w=Math.min(avail*.96,(end-top)*2.65);
          pool(title,1,right+(avail-w)*[.29,.64,.4][index],top,w,end-top,'head',index);
        }
      }
      const calendar=$('.calbox',lessons);
      for(const {grid,cards,count,unit,depth} of groups){
        if(!count)continue;
        const area=rect(grid,lessons), base=area.bottom-depth;
        const span=Math.min(area.w*.95,unit*5.65);
        const glow=Math.min(area.w,depth*(count>2?2.7:1.8));
        pool(grid,1,area.x+(area.w-glow)/2,base,glow,depth,'current');
        for(let i=0;i<count;i++){
          const [u,v,scale]=cascade[i], d=unit*scale;
          const x=area.x+area.w/2+span*(count===1?0:count===2?(i?-.084:.066):u);
          const y=base+depth*(count===1?.5:count===2?(i?.29:.68):v);
          pool(cards[i],1,x-d/2,y-d/2,d,d,'card',i);
        }
      }
      for(const [i,node] of [calendar,...lessons.querySelectorAll('.open-card,.empty-card')].entries()){
        if(!node)continue;
        const r=rect(node,lessons), margin=Math.min(r.x,width-r.right);
        if(margin<104||!r.h)continue;
        const h=Math.min(margin*1.7,r.h,400);
        pool(node===calendar?'calendar':'bank'+i,1,i%2?width-margin*.96:margin*.04,r.y+(r.h-h)*.59,margin*.92,h,'bank',i);
      }
      const more=$('#moreWrap',lessons);
      if(paper&&more){
        const end=rect(more,lessons).bottom;
        const height=lessons.getBoundingClientRect().height-end;
        pool('one',1,0,end,width,height,'one');
      }
      const form=paper&&$('.af-box',paper), cols=foot&&$('.sba-ft__inner',foot);
      if(form&&cols){
        const r=rect(form,paper), gap=paper.getBoundingClientRect().height-r.bottom;
        vars[2]['--lf-gap']=px(Math.max(0,gap));
        const dusk=rect(cols,foot).y;
        vars[3]['--lf-gap']=px(dusk);
        const span=Math.min(width*.78,dusk*9);
        pool('dusk',3,(width-span)*.23,0,span,dusk*.72,'dusk');
        if(r.x>104)for(const side of [0,1]){
          const h=Math.min(r.x*1.25,r.h*.42);
          pool('form'+side,2,side?r.right+r.x*.05:r.x*.05,r.y+(r.h-h)*(side?.73:.23),r.x*.9,h,'bank',side);
        }
      }
      if(airHeight){
        sky.style.setProperty('--lf-air',airHeight);
        sky.style.setProperty('--lf-light-stop',lightStop);
      }
      fields.forEach((f,i)=>{
        if(f)for(const [key,value] of Object.entries(vars[i]))f.style.setProperty(key,value);
      });
      for(const [key,el] of pools)if(!plans.has(key)){remove(el);pools.delete(key);}
      for(const [key,{i,x,y,w,h,kind,phase}] of plans){
        let el=pools.get(key);
        if(!el){
          el=make(fields[i],'lf-pool lf-'+kind);
          pools.set(key,el);io.observe(el);
        }
        box(el,x,y,w,h);
        if(kind==='sky'){
          const entrance=act.getAnimations().find(a=>a.playState!=='finished'&&a.effect.getComputedTiming().iterations!==Infinity);
          if(entrance&&!el.hidden){
            el.hidden=true;
            const show=()=>{
              el.hidden=false;
              if(!motion.matches&&!document.hidden&&sky.getBoundingClientRect().bottom>0){
                el.animate([{opacity:0},{opacity:1}],{duration:560,easing:'ease-out'});
              }
            };
            entrance.finished.then(show,show);
          }
        }
        // 칸 하나는 정사각형이므로 열 너비가 변해도 같은 질감을 쓴다.
        const size=kind==='card'?kind:[w,h,kind].join('/');
        if(el.dataset.size!==size){
          el.dataset.size=size;
          el.replaceChildren();
          paint(el,w,h,kind,phase);
          if(kind==='one'||kind==='head'||kind==='card'){
            const done=kind==='one'?gathered:filled.has(key);
            el.classList.toggle('lf-done',done);
            if(!done){
              const last=Array.from(el.querySelectorAll('.lf-seal,.lf-fill,.lf-tile')).pop();
              last?.addEventListener('animationend',()=>{
                if(kind==='one')gathered=true;
                else filled.add(key);
              },{once:true});
            }
          }
        }
      }
    }
    document.addEventListener('sba:lecture-render',schedule);
    let lastWidth=document.documentElement.clientWidth;
    window.addEventListener('resize',()=>{
      const w=document.documentElement.clientWidth;
      if(w!==lastWidth){lastWidth=w;schedule();}
    });
    document.fonts?.ready.then(schedule);
    // 모두 붙으면 블록에서 body까지 각 부모의 직계 자식 교체만 감시한다.
    const loading=new MutationObserver(records=>{
      if(roots.some((root,i)=>root&&(!root.isConnected||fields[i]?.parentElement!==root)))return schedule();
      if(roots.length&&roots.every(Boolean))return;
      for(const record of records)for(const node of record.addedNodes){
        if(node.nodeType===1&&selectors.some((sel,i)=>!roots[i]&&(node.matches(sel)||$(sel,node))))return schedule();
      }
    });
    function watchBlocks(blocks){
      loading.disconnect();
      if(!blocks.every(Boolean)){
        loading.observe(document.body,{childList:true,subtree:true});
        return;
      }
      const parents=new Set();
      for(let el of blocks)while(el&&!parents.has(el)){
        parents.add(el);
        loading.observe(el,{childList:true});
        el=el.parentElement;
      }
    }
    mount();
  }
})();
