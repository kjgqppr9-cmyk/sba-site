/* 은하의 별 → 강의마다 켜지는 한 칸 → 신청서 앞 한 개의 육각형.
   섹션과 카드가 문서에 붙어 있으므로 스크롤 때는 위치를 계산하지 않는다. */
(() => {
  'use strict';
  const script = document.currentScript;
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('lec-flow.css', script.src).href;
  css.onerror = () => script.remove();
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
    const c = document.createElement('canvas'), n = 144;
    c.width = c.height = n;
    const ctx = c.getContext('2d'), img = ctx.createImageData(n,n);
    const soft = type === 'mist', night = type === 'night', core = type === 'core';
    const blur = soft ? .17 : core ? .018 : .035;
    let seed = 8537;
    for(let j=0,k=0; j<n; j++) for(let i=0; i<n; i++,k+=4){
      const x=(2*i+1)/n-1, y=(2*j+1)/n-1;
      const ax=Math.abs(x), ay=Math.abs(y), r=Math.hypot(x,y);
      const d=Math.max(ax,ax*.5+ay*.8660254)-.646;
      const z=d/blur, rim=1/(1+z*z), face=smooth(.5-z*.39);
      seed = (Math.imul(1664525,seed)+1013904223)>>>0;
      const grain=(seed/4294967296-.5)*(soft?.018:.068);
      let red=255, g, b, a;
      if(type==='star'){
        const line=Math.min(ay,Math.abs(ay*.5-ax*.866));
        const ray=Math.exp(-line*65-r*3.8);
        a=clamp(1.9*ray+2.1*Math.exp(-r*r*80)+.47*Math.exp(-r*r*5))*smooth((1-r)*4);
        g=202+53*a; b=92+163*a;
      }else{
        const gleam=clamp(.52+.35*y-.29*x);
        a=face*((soft?.39:night?.38:core?.84:.68)+.19*gleam+grain)+rim*(soft?.11:.68);
        if(core){
          g=197+33*gleam+15*rim; b=82+63*gleam+37*rim;
          a+=.18*Math.exp(-r*r*4);
        }else if(night){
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
    const s=Math.min(h,w)*(kind==='one'?.77:1), dark=kind==='sky'||kind==='dusk';
    function light(type,x,y,size,delay,cls=''){
      const c=document.createElement('canvas');
      const n=Math.min(192,Math.ceil(size*1.6));
      c.width=c.height=n;
      c.className='lf-light '+cls;
      c.getContext('2d').drawImage(aperture(type),0,0,n,n);
      box(c,x-size/2,y-size/2,size,size);
      c.style.setProperty('--lf-delay',-(delay+phase)+'s');
      c.style.setProperty('--lf-time',(cls==='lf-gather'?5.8:4.4+delay%3)+'s');
      pool.append(c);
      return c;
    }
    const mid=w/2, cy=h/2;
    if(kind==='card'){
      light('mist',mid,cy,s*.95,2);
      light('core',mid,cy,s*.67,0,'lf-chip');
      light('star',mid,cy,s*.65,1);
      return;
    }
    if(kind==='one'){
      light('warm',mid,cy,s*1.06,2);
      light('core',mid,cy,s*.82,5,'lf-chip');
      for(let i=0;i<6;i++){
        const t=i*Math.PI/3;
        const c=light('warm',mid,cy,s*.32,0,'lf-gather');
        c.style.setProperty('--lf-dx',px(Math.cos(t)*s*.66));
        c.style.setProperty('--lf-dy',px(Math.sin(t)*s*.4));
      }
      light('star',mid,cy,s*.96,3);
      return;
    }
    if(dark){
      // 심도 차이가 큰 바깥 보케와, 초점을 지나며 안으로 내려오는 별.
      const unit=Math.min(h,w*.28);
      const count=Math.round(w/unit*1.7);
      for(let i=0;i<count;i++){
        const f=(i+.5)/count-.5;
        const u=.5+f*(.6+1.6*f*f)+.42*Math.cos(i*2.3)/count;
        const depth=Math.cos(i*3.7), soft=i%3===0||i%7===4;
        const d=(soft?.67+.22*Math.cos(i*1.87):.29+.15*Math.sin(i*4))*unit;
        const x=unit*.46+(w-unit*.92)*u;
        const y=h*(.48+(soft?.05:.2)*depth);
        light(soft?'mist':'night',x,y,d,i*.76,'lf-constellation');
      }
      light('night',w*.53,cy,unit*.38,2);
      light('star',w*.53,cy,unit*.92,4);
      return;
    }
    make(pool,'lf-veil');
    if(kind==='bank'){
      const unit=Math.min(w,h,240);
      const tilt=phase%2?1:-1;
      light('mist',w*.45,h*.47,unit*.94,2);
      light('warm',w*.34,h*(.5-.12*tilt),unit*.43,1);
      light('warm',w*.67,h*(.5+.04*tilt),unit*.55,4);
      light('mist',w*.54,h*(.5+.22*tilt),unit*.36,6);
      light('star',w*.55,h*.49,unit*.66,5);
      return;
    }
    const size=Math.min(w*.39,h*.65), a=phase%2 ? -1 : 1;
    function dot(type,x,y,d,t){
      light(type,mid+x*size*a,cy+y*size,d*size,t);
    }
    dot('mist',-.62,.13,.94,1);
    dot('mist',.61,-.13,.69,4);
    // 세 제목을 따라 여섯 칸 중 켜진 면이 늘어난다.
    for(let i=0;i<6;i++){
      const t=(i+2)*Math.PI/3;
      const filled=i<2*(phase+1);
      dot(filled?'warm':'mist',Math.cos(t)*.41,Math.sin(t)*.41,filled?.48:.36,i*.91);
    }
    dot('core',0,0,.21,1);
    dot('star',0,0,.72,4);
  }

  // 상세·신청 창이 열리면 뒤의 빛은 쉬고 키보드 이동도 창 안에 머문다.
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
        if(!overlay.contains(document.activeElement))$('[data-close]',overlay)?.focus({preventScroll:true});
      }else if(back){
        if(back.isConnected)back.focus({preventScroll:true});
        back=null;
      }
      sync();
    }
    new MutationObserver(update).observe(overlay,{attributes:true,attributeFilter:['class'],childList:true,subtree:true});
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
    let roots=[], fields=[], frame=0;
    const pools=new Map(), visible=new Set(), bound=new WeakSet();
    const sleeping=new IntersectionObserver(entries=>{
      for(const e of entries)e.target.classList.toggle('lf-sleep',!e.isIntersecting);
    });
    function play(el){
      el.classList.toggle('lf-lit',visible.has(el)&&!motion.matches&&!document.hidden&&!$('#ov.on'));
    }
    const io=new IntersectionObserver(entries=>{
      for(const e of entries){
        if(!e.target.isConnected) continue;
        if(e.isIntersecting) visible.add(e.target);
        else visible.delete(e.target);
        play(e.target);
      }
    });
    const sync=()=>visible.forEach(play);
    motion.addEventListener('change',sync);
    document.addEventListener('visibilitychange',sync);
    const resize=new ResizeObserver(layout);
    const changes=new MutationObserver(schedule);
    // 목록을 거를 때 사라진 카드의 빛은 같은 프레임 안에 지운다.
    const reveals=new MutationObserver(entries=>{
      for(const e of entries){
        const lamp=pools.get(e.target);
        if(lamp&&e.target.classList.contains('in')){
          lamp.style.transitionDelay=e.target.style.transitionDelay;
          lamp.classList.add('lf-ready');
        }
      }
    });
    function schedule(){
      if(!frame) frame=requestAnimationFrame(()=>{frame=0; mount();});
    }
    function remove(pool){
      visible.delete(pool);io.unobserve(pool);pool.remove();
    }
    function mount(){
      const next=[$('.lhx'),$('.slp'),$('#sba-apply'),$('.sba-ft')];
      if(!next[1])return;
      if(next.some((el,i)=>el!==roots[i]) || fields.some(f=>f&&!f.isConnected)){
        pools.forEach(remove);pools.clear();
        changes.disconnect();resize.disconnect();reveals.disconnect();sleeping.disconnect();
        fields.forEach(f=>f?.remove());
        roots=next;
        fields=roots.map((root,i)=>{
          if(!root)return null;
          root.classList.add(['lf-sky','lf-lessons','lf-paper','lf-foot'][i]);
          const field=make(root,'lf-field');
          field.setAttribute('aria-hidden','true');
          resize.observe(root);
          return field;
        });
        const overlay=$('#ov',roots[1]);
        if(overlay&&!bound.has(overlay)){bound.add(overlay);bindDialog(overlay,sync);}
        for(const block of document.querySelectorAll('.lhx,.slp .now,.slp .sch-sec,.slp .list-sec,.sba-ft,.slp .calbox')){
          sleeping.observe(block);
        }
        for(const grid of document.querySelectorAll('#openGrid,#cards')) reveals.observe(grid,{attributes:true,attributeFilter:['class'],subtree:true});
        for(const el of document.querySelectorAll('.lhx-act,.slp section,.slp .wrap,#cards,#openGrid,.af-box,.af-title,.sba-ft__inner')){
          resize.observe(el);
          changes.observe(el,{childList:true,subtree:true,characterData:true});
        }
      }
      layout();
    }
    function layout(){
      const [sky,lessons,paper,foot]=roots;
      if(!lessons?.isConnected)return;
      const width=document.documentElement.clientWidth;
      const plans=new Map();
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
        pool('sky',0,(width-w)*.55,last.bottom,w,h,'sky');
      }
      const cal=$('.sch-sec',lessons), list=$('.list-sec',lessons);
      if(!cal||!list)return;
      const noon=rect(cal,lessons);
      vars[1]['--lf-calendar']=px(noon.y);
      vars[1]['--lf-noon']=px(noon.y+noon.h/2);
      vars[1]['--lf-list']=px(rect(list,lessons).y);
      for(const [index,title] of lessons.querySelectorAll('h2.sec').entries()){
        const section=title.closest('section');
        const eye=$('.eyebrow',section), sub=$('.sec-sub',section);
        const range=document.createRange();range.selectNodeContents(title);
        const right=Math.max(range.getBoundingClientRect().right,eye.getBoundingClientRect().right);
        const end=rect(sub,lessons).y;
        const top=rect(section,lessons).y;
        const avail=width-right;
        const w=Math.min(avail*.95,(end-top)*2.4);
        pool(title,1,right+(avail-w)*.45,top,w,end-top,'head',index);
      }
      const calendar=$('.calbox',lessons);
      const cards=lessons.querySelectorAll('.open-card,.lc');
      const row=$('#cards',lessons);
      const gapX=parseFloat(getComputedStyle(row).columnGap);
      for(const [i,el] of cards.entries()){
        const r=rect(el,lessons), prev=el.previousElementSibling;
        const adj=prev&&rect(prev,lessons);
        const edge=adj&&adj.right<=r.x?adj.right:0;
        const multi=el.parentElement===row&&r.w*2<=row.clientWidth;
        const size=Math.min(r.x-edge,r.h*.19,multi?gapX:32);
        pool(el,1,r.x-size,r.y+Math.min(r.h*.24,r.w*.25),size,size,'card',i*.85);
      }
      for(const [i,node] of [calendar,...lessons.querySelectorAll('.open-card,.empty-card')].entries()){
        if(!node)continue;
        const r=rect(node,lessons), margin=Math.min(r.x,width-r.right);
        if(margin<64||!r.h)continue;
        const h=Math.min(margin*1.7,r.h,400);
        pool(node===calendar?'calendar':'bank'+i,1,i%2?width-margin:0,r.y+(r.h-h)*.64,margin,h,'bank',i);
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
        pool('dusk',3,(width-span)/2,0,span,dusk,'dusk');
        if(r.x>72)for(const side of [0,1]){
          const h=Math.min(r.x*1.25,r.h*.42);
          pool('form'+side,2,side?r.right:0,r.y+(r.h-h)*(side?.78:.18),r.x,h,'bank',side);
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
        if(kind==='card'){
          el.classList.toggle('lf-ready',key.classList.contains('in'));
          el.style.transitionDelay=key.style.transitionDelay;
        }
        if(kind==='card'&&!el.dataset.size){
          for(const animated of key.querySelectorAll('.btn.wide,.dday,.ccm'))sleeping.observe(animated);
        }
        const size=[w,h,kind].join('/');
        if(el.dataset.size!==size){
          el.dataset.size=size;
          el.replaceChildren();
          paint(el,w,h,kind,phase);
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
    // 식스샵의 다른 블록은 로더보다 늦게 붙을 수 있다.
    const loading=new MutationObserver(()=>{
      if($('.slp')&&$('.lhx')&&$('#sba-apply')&&$('.sba-ft')) loading.disconnect();
      if(!roots[1]?.isConnected || roots.some((root,i)=>!root&&$(['.lhx','.slp','#sba-apply','.sba-ft'][i]))) schedule();
    });
    loading.observe(document.body,{childList:true,subtree:true});
    mount();
    if(roots.length&&roots.every(Boolean))loading.disconnect();
  }
})();
