/* 스몰브랜드설계자 메인 페이지 (2026-12-28) 「금빛이 모이는 육각형 은하」 — 로더 블록이 불러온 뒤 window.__sbaMainRun(bm) 을 부른다.
   · 3D 는 hex3d.js(window.SBAHex)가 그린다. 여기서는 스크롤을 읽어 장면(0~6) · 자리 · 고른 역량을 넘길 뿐, 스크롤을 가로채지 않는다.
   · 육각형 자리 = 장면마다 하나씩 있는 .slot. 크기와 자리를 바꾸려면 main.css 의 .slot 만 고친다.
   · 움직임 줄이기 · WebGL 없음 · 저사양 · 엔진 실패 → 같은 자리에 정지 그림 hex-1 ~ hex-7.webp */
window.__sbaMainRun = function(bm){
  var BASE = window.__sbaMxBase || (function(){ var s = document.getElementById('sba-mx-js'); return s && s.src ? s.src.replace(/[^\/]*$/, '') : ''; })();
  function mq(q){ try{ return matchMedia(q).matches; }catch(e){ return false; } }
  /* 2026-12-21 s1221m2: 다가오는 · 최근 강의 — 강의 페이지가 쓰는 lecture.js 의 LECTURES 를 그대로 읽는다(따로 고칠 곳 없음).
     강의 페이지 주소에서 지금 쓰는 태그를 찾고 → 그 태그의 lecture.js 를 받아 → 'const LECTURES = [' 부터 첫 '\n];' 까지만 값으로 읽는다(강의 페이지의 다른 코드는 돌리지 않는다).
     공개 강의 · 초청 특강만(컨설팅 · 개인 · 필싸 일정 제외). 앞으로 있는 것을 먼저, 모자라면 최근에 끝난 것으로 3개를 채운다. 실패하면 섹션을 숨긴 채 둔다. */
  var BRAND_NAME = '스몰브랜드설계자';   /* 2026-12-21: 이름을 바꿀 때는 이 한 줄만 고친다(메인의 data-brand 자리 · 사진 설명 · 강의 카드 주최자까지 따라 바뀜) */
  var LEC_PAGE = '/cmpwyv9vbez2u01un64870ttq';
  /* 2026-12-21 대표님 결정 E-1: 메인에서만 도구 이름 대신 「AI 직원 과정」(강의 페이지 이름은 그대로). 되돌리려면 이 표를 비운다 */
  var LEC_RENAME = {'클로드 코드 마스터클래스':'AI 직원 과정'};
  function lecName(t){ return Object.prototype.hasOwnProperty.call(LEC_RENAME, t) ? LEC_RENAME[t] : t; }
  function lecInit(root){
    var sec = root.querySelector('.mx-lec'); if(!sec || sec.__lec) return; sec.__lec = true;
    var list = sec.querySelector('.lec-list');
    function p2(n){ return (n<10?'0':'')+n; }
    var now = new Date(), today = now.getFullYear()+'-'+p2(now.getMonth()+1)+'-'+p2(now.getDate()), WD = ['일','월','화','수','목','금','토'];
    function fmt(s){ var a = s.split('-'); var d = new Date(+a[0], +a[1]-1, +a[2]); return (+a[0]!==now.getFullYear()?a[0]+'년 ':'')+(+a[1])+'월 '+(+a[2])+'일('+WD[d.getDay()]+')'; }   /* 2026-12-21: 올해가 아닌 강의는 연도도 */
    function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
    function render(L){
      var rows = [];
      L.forEach(function(l){ if(l.kind && l.kind !== 'invite') return; var ss = (l.sessions||[]).map(function(x){ return x.date; }).filter(Boolean).sort(); if(!ss.length) return;
        rows.push({l:l, d0:ss[0], d1:ss[ss.length-1], n:ss.length}); });
      var up = rows.filter(function(r){ return r.d1 >= today; }).sort(function(a,b){ return a.d0 < b.d0 ? -1 : 1; });
      var past = rows.filter(function(r){ return r.d1 < today; }).sort(function(a,b){ return a.d1 > b.d1 ? -1 : 1; });
      var pick = up.slice(0,3).concat(past.slice(0, Math.max(0, 3-up.length)));
      if(!pick.length) return false;
      list.innerHTML = pick.map(function(r){ var l = r.l, isUp = r.d1 >= today;
        var kd = l.kind === 'invite' ? '초청 특강' : (l.paid ? '유료 과정' : '공개 과정');
        var host = String(l.host||'').split('·').map(function(s){ return s.trim(); }).filter(function(s){ return s && !/모집|정원|프라이빗/.test(s); }).join(' · ').replace('스몰브랜드설계자', BRAND_NAME);
        var when = fmt(r.d0) + (r.n > 1 ? ' 외 '+(r.n-1)+'회' : '');
        return '<a class="lc" data-rv href="'+LEC_PAGE+'"><div class="top"><span class="st'+(isUp?' up':'')+'">'+(isUp?'다가오는 강의':'진행 완료')+'</span><span class="kd">'+kd+'</span></div>'
          + '<div class="dt">'+when+'</div><strong>'+esc(lecName(l.title))+(l.edition?' '+esc(l.edition):'')+'</strong><small>'+esc(host)+'</small></a>'; }).join('');
      sec.hidden = false;
      list.querySelectorAll('[data-rv]').forEach(function(el, k){ el.style.setProperty('--i', k); setTimeout(function(){ el.classList.add('in'); }, 60); });
      sec.querySelectorAll('.lec-head[data-rv], .head [data-rv], .act[data-rv]').forEach(function(el){ el.classList.add('in'); });
      return true;
    }
    function load(){
      fetch(LEC_PAGE, {credentials:'same-origin'}).then(function(r){ return r.text(); }).then(function(html){
        var m = /sba-site@([A-Za-z0-9._-]+)\/lec\//.exec(html); if(!m) throw new Error('강의 태그 없음');
        return fetch('https://fastly.jsdelivr.net/gh/kjgqppr9-cmyk/sba-site@'+m[1]+'/lec/lecture.js');
      }).then(function(r){ if(!r.ok) throw new Error('lecture.js '+r.status); return r.text(); }).then(function(src){
        var a = src.indexOf('const LECTURES = ['); var b = src.indexOf('\n];', a); if(a < 0 || b < 0) throw new Error('LECTURES 못 찾음');
        var L = (new Function('return ' + src.slice(a + 'const LECTURES = '.length, b + 3)))();
        if(!render(L)) sec.hidden = true;
      }).catch(function(e){ sec.hidden = true; try{ console.warn('[sba-mx] 강의 목록을 불러오지 못했습니다:', e && e.message); }catch(_){} });
    }
    /* 섹션이 화면 가까이 올 때만 받는다(첫 화면 무게를 늘리지 않게). 섹션은 숨겨져 있으니 바로 앞 섹션을 본다 */
    var probe = sec.previousElementSibling || sec;
    if(window.IntersectionObserver){ var io = new IntersectionObserver(function(es){ if(es.some(function(e){ return e.isIntersecting; })){ io.disconnect(); load(); } }, {rootMargin:'900px 0px'}); io.observe(probe); }
    else load();
  }
  function clamp(x){ return x<0?0:x>1?1:x; }
  function smooth(x){ x = clamp(x); return x*x*(3-2*x); }

  /* 장면 4 무대 진행(0~1) → 형태값. 네 순간에 머무는 길이를 여기서 정한다 */
  var BEAT = [[0,0],[.05,0],[.34,.26],[.48,.39],[.80,.68],[.94,.82],[1,.82]];
  function along(q){ for(var i=1;i<BEAT.length;i++) if(q <= BEAT[i][0]){ var a = BEAT[i-1], b = BEAT[i]; return a[1] + (b[1]-a[1])*(q-a[0])/(b[0]-a[0]); } return .82; }
  /* 장면마다: 바탕 밝기, 캔버스 진하기(PC · 휴대폰) */
  var DARK = [1,1,1,1,0,0,1];
  var SHOW = [[1,1],[1,1],[1,1],[1,1],[1,1],[.16,.16],[1,1]];

  function stage(root){
    var cv = root.querySelector('.st-gl'), box = root.querySelector('.st');
    var slots = [].slice.call(root.querySelectorAll('.slot')).sort(function(a,b){ return a.dataset.s - b.dataset.s; });
    var tabs = [].slice.call(root.querySelectorAll('.tb')), rows = [].slice.call(root.querySelectorAll('.row'));
    var title = [].slice.call(root.querySelectorAll('.s1 .bk,.s1 .fr'));
    var asm = root.querySelector('.asm'), pin = root.querySelector('.pin');
    var ways = root.querySelector('.ways'), figs = [].slice.call(root.querySelectorAll('.three figure'));
    var reduced = mq('(prefers-reduced-motion: reduce)'), mobile = function(){ return innerWidth <= 760; };
    var hex = null, live = false, asked = false, paused = null, raf = 0, W = 0, H = 0, wasMobile = null;
    var axis = null, sent = {}, demo = 0;

    /* 정지 그림: 3D 를 못 쓸 때만(먼저 깔아 두면 빛이 모이는 입장 장면과 겹친다) */
    function still(n){ var s = slots[n]; if(!s || s.querySelector('img') || !BASE) return; var im = new Image(); im.alt = ''; im.decoding = 'async';
      im.onerror = function(){ im.remove(); }; im.src = BASE + 'hex-' + (n+1) + '.webp'; s.appendChild(im); }
    function fallback(err){ live = false; hex = null; root.classList.remove('live'); root.classList.add('flat'); for(var i=0;i<7;i++) still(i); update();
      if(err) try{ console.warn('[sba-mx] 3D 대신 정지 그림을 씁니다:', err && err.message || err); }catch(e){} }
    root.querySelectorAll('img[data-f]').forEach(function(im){ if(BASE) im.src = BASE + im.dataset.f; });   /* 새 그림도 같은 태그에서 */

    /* 여섯 역량 버튼 ↔ 육각형 */
    function pick(i){ axis = i; tabs.forEach(function(t,k){ t.setAttribute('aria-pressed', k===i ? 'true' : 'false'); }); update(); }
    function byHand(i){ clearInterval(demo); demo = 0; root.classList.add('touched'); pick(axis === i ? null : i); }
    tabs.forEach(function(t,i){ t.addEventListener('click', function(){ byHand(i); }); });
    cv.addEventListener('pointerdown', function(){ clearInterval(demo); demo = 0; }, {passive:true});
    cv.addEventListener('pointermove', function(e){ if(e.buttons) root.classList.add('touched'); }, {passive:true});
    /* 손대기 전에는 제목과 겹치지 않는 세 면(생산 · 목표 · 관계)만 차례로 켜져 「누를 수 있다」를 보여 준다 */
    function startDemo(){ if(reduced || demo || axis !== null || root.classList.contains('touched')) return; var k = -1;
      demo = setInterval(function(){ if(document.hidden || sent.s > .3) return; k = (k+1)%3; pick([2,3,1][k]); }, 2600); }

    function put(name, key, val, a){ if(sent[name] === key) return; sent[name] = key; if(hex) hex[name].apply(hex, a || [val]); }
    function update(){ raf = 0;
      var b = box.getBoundingClientRect(); W = b.width; H = b.height; if(!W || !H) return;
      var m = mobile(), r = slots.map(function(s){ var q = s.getBoundingClientRect(); return {x:q.left+q.width/2-b.left, y:q.top+q.height/2-b.top, h:q.height}; });
      /* 다음 자리가 화면 아래에서 올라오는 만큼 다음 장면으로 변한다. sg = 자리·밝기·진하기, s = 형태 */
      var g = [0], sg = 0; for(var i=1;i<7;i++) sg += g[i] = smooth((H*1.05 - r[i].y)/(H*.5));
      var n = Math.min(5, Math.floor(sg)), t = sg - n, A = r[n], B = r[n+1], P, near = Math.round(sg), look, col = m ? 1 : 0, op;
      if(B.y - A.y < H*1.2){ P = {x:A.x+(B.x-A.x)*t, y:A.y+(B.y-A.y)*t, h:A.h+(B.h-A.h)*t}; op = SHOW[n][col] + (SHOW[n+1][col]-SHOW[n][col])*t; }
      else { var on = look = A.y + A.h/2 > -20 ? n : n+1; P = r[on]; op = SHOW[on][col]; }      /* 두 자리가 한 화면보다 멀면 글 위를 가로질러 날지 않는다 */
      /* 장면 4: 무대가 붙어 있는 동안 빈 자리(2.18) → 민트빛 유입(~2.44) → 금빛으로(~2.57) → 여섯 변 한 바퀴(~2.86) → 전체가 자람(~3.00) */
      var ar = asm.getBoundingClientRect(), len = ar.height - pin.offsetHeight, q = len > 40 ? clamp((b.top - ar.top)/len) : g[3];
      var s = sg - g[3] + .18*g[3] + along(q);
      root.classList.toggle('hero', s < .3);
      if(ways){ var wb = ways.getBoundingClientRect(); if(wb.height) ways.style.setProperty('--w', reduced ? 1 : smooth((innerHeight*.86 - wb.top)/(innerHeight*.42)).toFixed(3));
        else figs.forEach(function(f){ f.style.setProperty('--w', reduced ? 1 : smooth((innerHeight*.94 - f.getBoundingClientRect().top)/(innerHeight*.22)).toFixed(3)); }); }
      /* 장면 3: 읽는 줄의 조각이 앞으로 */
      var a = null; if(s > 1.6 && s < 2.2){ var line = m ? b.top + H*.56 : b.top + H*.5; rows.forEach(function(li,k){ var q = li.getBoundingClientRect(); if(q.top <= line && q.bottom > line) a = k; });
        if(a === null && rows.length && rows[0].getBoundingClientRect().top > line) a = null; }
      rows.forEach(function(li,k){ li.classList.toggle('on', k === a); });
      if(s < .5) a = axis;
      sent.s = s;
      if(!hex || !live) return;
      cv.style.opacity = op < .995 ? op.toFixed(3) : '';
      var off = b.bottom < 0 || b.top > innerHeight || document.hidden;   /* 자리가 화면 밖이면 엔진이 스스로 지우고 쉰다 */
      if(off !== paused){ paused = off; hex[off ? 'pause' : 'resume'](); }
      if(off) return;
      look = DARK[look === undefined ? near : look] ? 'dark' : 'light'; put('setTheme', look, look);
      put('setScene', s.toFixed(4), s);
      put('setAnchor', [P.x/W, P.y/H, P.h/H].map(function(v){ return v.toFixed(4); }).join(), {x:P.x/W, y:P.y/H, scale:P.h/H});
      put('setAxis', String(a), a);
      /* 첫 화면 제목 뒤 빛알만 약하게: 제목 상자를 엔진에 넘긴다 */
      if(hex.setTitleBox && s < 1){ var e = title.map(function(x){ return x.getBoundingClientRect(); }), c = {x0:(e[0].left-b.left)/W, y0:(e[0].top-b.top)/H, x1:(Math.max(e[0].right,e[1].right)-b.left-e[0].height*.3)/W, y1:(e[1].bottom-b.top)/H};
        put('setTitleBox', [c.x0,c.y0,c.x1,c.y1].map(function(v){ return v.toFixed(3); }).join(), c); }
    }
    function ask(){ if(!raf) raf = requestAnimationFrame(update); }
    addEventListener('scroll', ask, {passive:true});
    addEventListener('resize', function(){ if(hex && hex.resize) hex.resize(); ask(); });
    document.addEventListener('visibilitychange', ask);
    if(window.ResizeObserver) new ResizeObserver(ask).observe(root);        /* 그림 · 강의 목록이 늦게 들어와 자리가 밀릴 때 */
    update(); root.__hexState = function(){ return {s:sent.s, live:live, axis:sent.setAxis, anchor:sent.setAnchor, theme:sent.setTheme, paused:paused}; };

    /* 3D 는 첫 글자 뒤에 */
    function weak(){ var n = navigator, c = n.connection || {}; if(c.saveData || (n.deviceMemory && n.deviceMemory <= 2)) return true;
      try{ var g = document.createElement('canvas').getContext('webgl2'); if(!g) return true; var x = g.getExtension('WEBGL_lose_context'); if(x) x.loseContext(); return false; }catch(e){ return true; } }
    function mount(){ if(live || !window.SBAHex) return; try{
        update();
        hex = window.SBAHex.mount(cv, { reduced:reduced, mobile:mobile(), onPick:function(i){ byHand(i); },
          onReady:function(){ setTimeout(function(){ if(!hex) return; live = true; sent = {s:sent.s}; paused = null; root.classList.add('live'); update(); setTimeout(startDemo, 2200); }, 0); },
          onFail:fallback });
        if(hex){ sent = {s:sent.s}; put('setTheme','dark','dark'); }
      }catch(e){ fallback(e); } }
    function bring(){ if(asked) return; asked = true;
      if(reduced || weak()){ fallback(); return; }
      if(window.SBAHex){ mount(); return; }
      var sc = document.createElement('script'); sc.src = BASE + 'hex3d.js'; sc.async = true; sc.onload = mount; sc.onerror = function(){ fallback('hex3d.js 를 받지 못함'); }; document.head.appendChild(sc); }
    if('requestIdleCallback' in window) requestIdleCallback(bring, {timeout:900}); else setTimeout(bring, 250);
  }

  function reveal(root){
    var reduced = mq('(prefers-reduced-motion: reduce)'), els = root.querySelectorAll('[data-rv]'), seen = new Map();
    els.forEach(function(el){ var p = el.parentElement, k = seen.get(p)||0; el.style.setProperty('--i', Math.min(k,4)); seen.set(p, k+1); });
    if(reduced || !window.IntersectionObserver){ els.forEach(function(el){ el.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }); }, {threshold:.12, rootMargin:'0px 0px -5% 0px'});
    els.forEach(function(el){ io.observe(el); });
    /* 실적 숫자: 화면에 들어올 때 한 번 센다. 글자 폭을 잡아 두어 옆이 흔들리지 않는다 */
    var nums = [].slice.call(root.querySelectorAll('[data-n]'));
    if(nums.length){ nums.forEach(function(b){ b.style.minWidth = b.getBoundingClientRect().width + 'px'; });
      var nio = new IntersectionObserver(function(es){ es.forEach(function(e){ if(!e.isIntersecting) return; nio.unobserve(e.target); var b = e.target, to = parseInt(b.getAttribute('data-n'),10), t0 = performance.now();
        (function step(now){ var p = clamp((now-t0)/1500); p = 1-Math.pow(1-p,3); b.textContent = Math.round(to*p); if(p<1) requestAnimationFrame(step); else { b.textContent = to; b.style.minWidth = ''; } })(t0); }); }, {threshold:.6});
      nums.forEach(function(b){ nio.observe(b); }); }
  }

  var bound = null;
  function fitHdr(root){ var h = document.querySelector('header.global-header'); if(!h) return; var hh = Math.round(h.getBoundingClientRect().height); if(hh>0 && hh<200) root.style.setProperty('--mx-hdr', hh+'px'); }
  function boot(){
    var root = bm.container && bm.container.querySelector('.mx');
    if(!root) return false;
    if(bound === root) return true;
    bound = root;
    fitHdr(root); addEventListener('resize', function(){ fitHdr(root); }); setTimeout(function(){ fitHdr(root); }, 900);
    /* 이름은 위 BRAND_NAME 한 줄만 고친다(data-brand 자리 · data-brand-alt 그림 설명이 모두 따라 바뀜) */
    root.querySelectorAll('[data-brand]').forEach(function(el){ if(el.textContent !== BRAND_NAME) el.textContent = BRAND_NAME; });
    root.querySelectorAll('[data-brand-alt]').forEach(function(el){ el.alt = el.getAttribute('data-brand-alt').replace('{BRAND}', BRAND_NAME); });
    reveal(root); stage(root); lecInit(root);
    return true;
  }
  if(!boot()){ var tries=0; var timer=setInterval(function(){ if(boot() || ++tries>200) clearInterval(timer); }, 50); }
  setTimeout(boot, 900); setTimeout(boot, 2600);
  if(typeof bm !== 'undefined') bm.onContextChange = function(){ boot(); };
};
