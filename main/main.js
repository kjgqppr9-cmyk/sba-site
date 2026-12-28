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
  function mix(a,b,t){ return a + (b-a)*t; }
  function step(x,a,b){ return smooth((x-a)/(b-a)); }
  /* 장면마다 캔버스 진하기 */
  var SHOW = [1,1,1,1,1,.3,1];
  /* 하늘: 진행값 하나로 정한다(엔진의 낮 전환 3.45~3.80 · 밤 전환 5.27~5.64 와 같은 때). n = 밤, d = 새벽빛 원의 진하기, z = 원의 크기 */
  function sky(v){ return v < 4.5 ? {n:1-step(v,3.48,3.8), d:step(v,3.28,3.46)*(1-step(v,3.8,3.97)), z:mix(.12,3.5,step(v,3.28,3.84))}
                                  : {n:step(v,5.16,5.5), d:step(v,5.04,5.14)*(1-step(v,5.5,5.66)), z:mix(3.5,.12,step(v,5.08,5.64))}; }

  function stage(root){
    var cv = root.querySelector('.st-gl'), box = root.querySelector('.st');
    var slots = [].slice.call(root.querySelectorAll('.slot')).sort(function(a,b){ return a.dataset.s - b.dataset.s; });
    var tabs = [].slice.call(root.querySelectorAll('.tb')), rows = [].slice.call(root.querySelectorAll('.row'));
    var title = [].slice.call(root.querySelectorAll('.s1 .bk,.s1 .fr'));
    var asm = root.querySelector('.asm'), pin = root.querySelector('.pin'), tun = root.querySelector('.tun'), last = root.querySelector('.s7'), cta = last.querySelector('.btn');
    var chan = root.querySelector('.chs');
    var night = root.querySelector('.nt'), dawn = root.querySelector('.dw'), glow = root.querySelector('.gl'), stick = null;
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
    /* 은하가 쉬는 자리: 붙는 자리(sticky)는 CSS 의 top 에서, 나머지는 화면 높이의 비율로 */
    function rests(m, hdr){ var y = m ? [0,.3,0,0,.3,.2,0] : [0,.5,.5,.5,.215,.5,.5];
      return slots.map(function(el,i){ var c = getComputedStyle(el), h = el.offsetHeight; return c.position === 'sticky' ? parseFloat(c.top) - hdr + h/2 : m && i === 2 ? el.offsetTop + h/2 : H*y[i]; }); }
    var was = {}; function style2(k, v){ if(was[k] !== v){ was[k] = v; root.style.setProperty(k, v); } }
    function style(el, k, v){ if(el['_'+k] !== v){ el['_'+k] = v; el.style[k] = v; } }

    function update(){ raf = 0;
      var b = box.getBoundingClientRect(); if(!b.width || !b.height) return;
      var m = mobile(); if(!stick || W !== b.width || H !== b.height){ W = b.width; H = b.height; stick = rests(m, b.top); }
      var top = root.getBoundingClientRect().top, down = b.top - top;
      var r = slots.map(function(el){ var q = el.getBoundingClientRect(); return {x:q.left+q.width/2-b.left, y:q.top+q.height/2-b.top, h:q.height}; });
      var y = stick.slice(); y[0] = r[0].y + down; if(getComputedStyle(slots[6]).position !== 'absolute') y[6] = slots[6].offsetTop + r[6].h/2;
      /* 한 자리를 떠나 다음 자리가 올 때까지의 진행 0~1. 은하는 그동안 화면을 떠나지 않고 자리만 옮긴다 */
      function go(i, wait){ var a = y[i-1] - r[i-1].y - (wait||0), d = r[i].y - y[i]; return a <= .5 ? 0 : d <= .5 ? 1 : smooth(a/(a+d)); }
      var g1 = go(1), g2 = g1 < 1 ? 0 : go(2), g3 = g2 < 1 ? 0 : go(3);
      /* 장면 4: 빈 자리(2.18) → 민트빛 유입(~2.44) → 금빛으로(~2.57) → 여섯 변 한 바퀴(~2.86) → 전체가 자람(~3.00) */
      var ar = asm.getBoundingClientRect(), len = ar.height - pin.offsetHeight, q = len > 40 ? clamp((b.top - ar.top)/len) : g3;
      /* 통과: 가운데로 모여(3.08) 은하 한가운데를 지나(3.92) 새벽으로 */
      var tr = tun.getBoundingClientRect(), tl = tr.height - H, pre = smooth((H - (tr.top-b.top))/H), k = clamp((b.top - tr.top)/tl);
      var hub0 = r[4].y - (tr.bottom - b.top - H), g4 = k < 1 ? 0 : smooth((hub0 - r[4].y)/(hub0 - y[4])), g5 = g4 < 1 ? 0 : go(5, H*.2);
      /* 마지막: 채널 줄이 지나간 뒤 흩어진 빛이 돌아온다 */
      var lr = last.getBoundingClientRect(), g6 = smooth((H*.42 - (lr.top-b.top))/(H*.42 + (lr.height-H)*.66));
      var s = g1 + g2 + .18*g3 + along(q) + .08*pre + .84*k + .08*g4 + g5 + g6;

      var P = {x:r[0].x, y:y[0], h:r[0].h}; function to(x,yy,h,t){ if(t > 0) P = {x:mix(P.x,x,t), y:mix(P.y,yy,t), h:mix(P.h,h,t)}; }
      to(r[1].x, y[1], r[1].h, g1); to(r[2].x, y[2], r[2].h, g2); to(r[3].x, y[3], r[3].h, g3);
      to(W*.5, H*.5, Math.min(H*.66, W*.8), pre);
      to(r[4].x, Math.max(-H*.06, Math.min(r[4].y, y[4])), r[4].h, step(s,3.7,3.91));   /* 터널을 나오며 다시 모이는 자리. 제목이 올라오기 전에 끝난다 */
      to(r[5].x, y[5], r[5].h, g5); to(r[6].x, y[6], r[6].h, g6);
      var op = mix(1, SHOW[5], clamp(g5*2.4)); op = mix(op, 1, clamp(g6*4));
      op *= 1 - .42*Math.sin(Math.PI*g1) - .42*Math.sin(Math.PI*g2) - .42*Math.sin(Math.PI*g3);                       /* 글 뒤를 지나는 동안은 옅게 */
      if(m) op *= 1 - .7*step(y[3] - r[3].y, 0, H*.3)*(1-pre);                               /* 휴대폰: 과정 설명 뒤에서는 옅게 */
      if(!m && s < .02) op = 1;

      var S = sky(s); style(night,'opacity',S.n.toFixed(3)); style(dawn,'opacity',Math.max(.002,S.d).toFixed(3)); style(dawn,'transform','translate('+(P.x-W/2).toFixed(1)+'px,'+(P.y-H/2).toFixed(1)+'px) scale('+(S.z*Math.max(innerWidth,innerHeight)/512).toFixed(3)+')');
      style(glow,'opacity',(S.n*S.n*S.n*Math.min(1,op*1.1)*(s > 4.5 ? step(s,5.42,5.66) : 1-step(s,3.25,3.48))).toFixed(3)); style(glow,'transform','translate('+P.x.toFixed(1)+'px,'+P.y.toFixed(1)+'px) scale('+(P.h*2/600).toFixed(3)+')');
      last.style.setProperty('--e', root.classList.contains('flat') || reduced ? 1 : step(s,5.62,5.9).toFixed(3));
      style2('--rd', (1-step(s,2,2.03)).toFixed(2)); style2('--tb', (1-step(s,0,.05)).toFixed(2));
      root.classList.toggle('hero', s < .3); root.classList.toggle('mid', s > .65 && s < 5.12 && chan.getBoundingClientRect().top > innerHeight - 20); clear();
      if(ways){ var wb = ways.getBoundingClientRect(); if(wb.height) ways.style.setProperty('--w', reduced || root.classList.contains('flat') ? 1 : step(y[4]-r[4].y, -H*.02, H*.13).toFixed(3));
        else figs.forEach(function(f){ f.style.setProperty('--w', reduced ? 1 : smooth((innerHeight*.94 - f.getBoundingClientRect().top)/(innerHeight*.22)).toFixed(3)); }); }
      /* 장면 3: 줄 가운데가 0~5, 사이는 소수. 은하가 그 값에 맞춰 여섯 빛 조각으로 흘러 바뀐다 */
      var u = null, a = null; if(s > (m ? 1.95 : 1.5) && s < 2.03 && rows.length){ var line = m ? b.top + H*.78 : b.top + H*.5, c = rows.map(function(li){ var q = li.getBoundingClientRect(); return {y:q.top+q.height/2, h:q.height}; });
        if(line >= c[0].y - c[0].h*.42){ u = 0; for(var i=0;i<5;i++) if(line > c[i].y) u = i + step((line-c[i].y)/(c[i+1].y-c[i].y), .3, .7);   /* 줄을 읽는 동안은 조각이 완성된 채 머문다 */
           if(line <= c[5].y + c[5].h*(m ? .9 : .5)) a = Math.round(u); } }
      rows.forEach(function(li,k){ li.classList.toggle('on', k === a); });
      if(s < .5) a = axis;
      sent.s = s;
      if(!hex || !live) return;
      cv.style.opacity = op < .995 ? op.toFixed(3) : '';
      var off = b.bottom < 0 || b.top > innerHeight || document.hidden;
      if(off !== paused){ paused = off; hex[off ? 'pause' : 'resume'](); }
      if(off) return;
      var look = S.n > .5 ? 'dark' : 'light'; put('setTheme', look, look);
      put('setScene', s.toFixed(4), s);
      put('setAnchor', [P.x/W, P.y/H, P.h/H].map(function(v){ return v.toFixed(4); }).join(), {x:P.x/W, y:P.y/H, scale:P.h/H});
      put('setAxis', String(a), a);
      if(hex.setRow) put('setRow', u === null ? 'null' : u.toFixed(3), u);
      /* 첫 화면 제목 뒤 빛알만 약하게: 제목 상자를 엔진에 넘긴다 */
      if(hex.setTitleBox && s < 1){ var e = title.map(function(x){ return x.getBoundingClientRect(); }), t = {x0:(e[0].left-b.left)/W, y0:(e[0].top-b.top)/H, x1:(Math.max(e[0].right,e[1].right)-b.left)/W, y1:(e[1].bottom-b.top)/H};
        put('setTitleBox', [t.x0,t.y0,t.x1,t.y1].map(function(v){ return v.toFixed(3); }).join(), t); }
    }
    /* 따라오는 버튼은 글줄 · 다른 버튼과 겹치는 동안 비켜 있고, 빈 곳이 되면 0.3초 뒤 돌아온다 */
    var goB = root.querySelector('.go'), words = [].slice.call(root.querySelectorAll('section p,section h2,section h3,section small,section footer,section .btn,section .ln,section .steps b,section .stat *,section .k,section .role,section .im,section .hl,.lec-list')), back = 0, range = document.createRange();
    function clear(){ if(!root.classList.contains('mid')) return; var w = goB.offsetWidth + 16, h = goB.offsetHeight + 12, x = innerWidth - w - 8, y = innerHeight - h - 10, hit = false;
      for(var i=0;i<words.length && !hit;i++){ var e = words[i], q = e.getBoundingClientRect(); if(q.bottom < y || q.top > innerHeight || q.right < x || !q.height) continue;
        if(/im|hl|btn|lec-list/.test(e.className)){ hit = true; break; } range.selectNodeContents(e); var L = range.getClientRects(); for(var j=0;j<L.length;j++) if(L[j].right > x && L[j].bottom > y && L[j].top < innerHeight && L[j].width > 2){ hit = true; break; } }
      if(hit){ clearTimeout(back); back = 0; goB.classList.add('wait'); } else if(goB.classList.contains('wait') && !back) back = setTimeout(function(){ back = 0; goB.classList.remove('wait'); }, 300); }
    /* 마지막 버튼에 손을 올리면 빛이 버튼으로 모인다 */
    function call(on){ if(!hex || !hex.setCTA) return; if(!on){ hex.setCTA(null); return; } var q = cta.getBoundingClientRect(), b = box.getBoundingClientRect(); hex.setCTA({x:(q.left+q.width/2-b.left)/b.width, y:(q.top+q.height/2-b.top)/b.height}); }
    ['pointerenter','focus'].forEach(function(n){ cta.addEventListener(n, function(){ call(true); }); }); ['pointerleave','blur'].forEach(function(n){ cta.addEventListener(n, function(){ call(false); }); });
    function ask(){ if(!raf) raf = requestAnimationFrame(update); }
    addEventListener('scroll', ask, {passive:true});
    addEventListener('resize', function(){ stick = null; if(hex && hex.resize) hex.resize(); ask(); });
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
        if(hex){ sent = {s:sent.s}; ask(); }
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
