/* 스몰브랜드설계자 메인 페이지 (2026-12-28) 「금빛이 모이는 육각형 은하」 — 로더 블록이 불러온 뒤 window.__sbaMainRun(bm) 을 부른다.
   · 3D 는 hex3d.js(window.SBAHex)가 그린다. 여기서는 스크롤을 읽어 장면(0~6) · 자리 · 고른 역량을 넘길 뿐, 스크롤을 가로채지 않는다.
   · 육각형 자리 = 장면마다 하나씩 있는 .slot. 크기와 자리를 바꾸려면 main.css 의 .slot 만 고친다.
   · 움직임 줄이기 · WebGL 없음 · 저사양 · 엔진 실패 → 같은 자리에 정지 그림 hex-1 ~ hex-7.webp */
window.__sbaMainRun = function(bm, base){
  var BASE = base || window.__sbaMxBase || (function(){ var s = document.getElementById('sba-mx-js'); return s && s.src ? s.src.replace(/[^\/]*$/, '') : ''; })();
  function mq(q){ try{ return matchMedia(q).matches; }catch(e){ return false; } }
  function keyed(el){ try{ return el.matches(':focus-visible'); }catch(e){ return false; } }   /* 이 선택자를 모르는 옛 브라우저는 오류를 던진다 */
  /* 2026-12-21 s1221m2: 다가오는 · 최근 강의 — 강의 페이지가 쓰는 lecture.js 의 LECTURES 를 그대로 읽는다(따로 고칠 곳 없음).
     강의 페이지 주소에서 지금 쓰는 태그를 찾고 → 그 태그의 lecture.js 를 받아 → 'const LECTURES = [' 부터 첫 '\n];' 까지만 값으로 읽는다(강의 페이지의 다른 코드는 돌리지 않는다).
     공개 강의 · 초청 특강만(컨설팅 · 개인 · 필싸 일정 제외). 앞으로 있는 것을 먼저, 모자라면 최근에 끝난 것으로 3개를 채운다. 실패하면 섹션을 숨긴 채 둔다. */
  var BRAND_NAME = '작은 사업 설계자';   /* 2026-12-21: 이름을 바꿀 때는 이 한 줄만 고친다(메인의 data-brand 자리 · 사진 설명 · 강의 카드 주최자까지 따라 바뀜) */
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
        var host = String(l.host||'').split('·').map(function(s){ return s.trim(); }).filter(function(s){ return s && !/모집|정원|프라이빗/.test(s); }).join(' · ').replace(/스몰브랜드설계자|작은 사업 설계자/, BRAND_NAME);
        var when = fmt(r.d0) + (r.n > 1 ? ' 외 '+(r.n-1)+'회' : '');
        return '<a class="lc" data-rv href="'+LEC_PAGE+'"><div class="top"><span class="st'+(isUp?' up':'')+'">'+(isUp?'다가오는 강의':'진행 완료')+'</span><span class="kd">'+kd+'</span></div>'
          + '<div class="dt">'+when+'</div><strong>'+esc(lecName(l.title))+(l.edition?' '+esc(l.edition):'')+'</strong><small>'+esc(host)+'</small></a>'; }).join('');
      /* 목록이 뒤늦게 열려 키보드 초점이 화면 밖으로 밀리면 다시 보이게 한다. 보통 스크롤은 건드리지 않는다 */
      var f = document.activeElement, seen = function(){ var q = f.getBoundingClientRect(); return q.bottom > 0 && q.top < innerHeight; };
      if(f && root.contains(f) && keyed(f) && seen() && sec.compareDocumentPosition(f) & 4) requestAnimationFrame(function(){ if(document.activeElement === f && !seen()) f.scrollIntoView({block:'nearest', behavior:'instant'}); });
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
      }).catch(function(e){ sec.hidden = true; try{ console.warn('[sba-mx] 강의 목록을 불러오지 못했습니다:', e && e.message); }catch(_){}
        /* 받는 중에 다른 페이지로 갔다가 「뒤로」로 되살아난 화면이면 다시 받는다 */
        addEventListener('pageshow', function again(e){ if(!e.persisted) return; removeEventListener('pageshow', again); if(root.isConnected) load(); }); });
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
  /* 하늘: 진행값 하나로 정한다. n = 밤, d = 새벽빛 원의 진하기, z = 원의 크기
     새벽(3.28~3.97): 빛 원이 가운데에서 커져 화면을 덮고, 그 밑에서 밤이 걷힌다
     저녁(5.06~5.60): 그것을 거꾸로 — 샴페인빛 원이 덮은 밑에 밤이 깔리고, 원이 은하 가운데로 조여들며 밤이 가장자리부터 돌아온다. 줄어드는 비율이 고르게 곱으로 줄여, 화면이 한 색으로 덮여 있는 때가 짧다 */
  function sky(v){ return v < 4.5 ? {n:1-step(v,3.48,3.8), d:step(v,3.28,3.46)*(1-step(v,3.8,3.97)), z:mix(.12,3.5,step(v,3.28,3.84))}
                                  : {n:step(v,5.15,5.2), d:step(v,5.06,5.15)*(1-step(v,5.5,5.6)), z:2.8*Math.pow(.055,step(v,5.16,5.56))}; }

  /* ═══ 2차 C ═══  시간으로 흐르는 빛은 보일 때만, 글의 밝기는 기존 무대 위치로만 정한다. */
  function accents(root, on, offs){
    var note = root.querySelector('.note'), ai = root.querySelector('.c-ai');
    var go = root.querySelector('.go'), button = root.querySelector('.note .btn');
    var targets = root.querySelectorAll('.c-ink,.note,.note .btn,.c-ai,.btn.gold,.go');
    var pointer = window.matchMedia && matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
    var io = window.IntersectionObserver && new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if(e.target === button && go) go.classList.toggle('c-away', e.isIntersecting);
        else e.target.classList.toggle('c-view', e.isIntersecting);
      });
    });
    function awake(){ root.classList.toggle('c-awake', !document.hidden); }
    awake(); on(document, 'visibilitychange', awake);
    function spot(e){
      if(!pointer || !pointer.matches || e.pointerType === 'touch') return;
      var b = this.getBoundingClientRect();
      this.style.setProperty('--c-x', Math.round(e.clientX-b.left)+'px');
      this.style.setProperty('--c-y', Math.round(e.clientY-b.top)+'px');
    }
    targets.forEach(function(el){
      if(io) io.observe(el); else if(el.matches('.c-ink')) el.classList.add('c-view');
      if(el.matches('.btn.gold,.go')) on(el, 'pointermove', spot, {passive:true});
    });
    offs.push(function(){ if(io) io.disconnect(); root.classList.remove('c-awake'); if(go) go.classList.remove('c-away'); });
    function set(el, key, x){
      var v = x.toFixed(3);
      if(el && el.style.getPropertyValue(key) !== v) el.style.setProperty(key, v);
    }
    return function(s, p, flat){
      /* 여섯째 역량에서 다음 무대로 옮겨 가는 비율. 중앙에 닿기 전에 마지막 줄까지 선명하게. */
      set(note, '--c-first', flat ? 1 : mix(.66, 1, step(p,.10,.27)));
      set(note, '--c-key', flat ? 1 : mix(.81, 1, step(p,.20,.39)));
      set(note, '--c-last', flat ? 1 : mix(.64, 1, step(p,.30,.45)));
      set(ai, '--c-fill', flat ? .7 : step(s,2.18,2.44));
      set(ai, '--c-warm', flat ? .6 : step(s,2.44,2.57));
    };
  }

  /* 장면 7에서 이어지는 금빛. 가만히 있는 지평선과 떨어지는 가루를 따로 그린다.
     두 그림 모두 우리 블록 안에 두며, 식스샵이 관리하는 바닥글은 건드리지 않는다. */
  function starfall(last, on, offs){
    var band = last.querySelector('.drift'), slot = last.querySelector('.slot');
    if(!band) return;
    // :has()가 없어도 아래 블록이 별가루 자리를 비워 두게 한다.
    var body = band.closest('#body');
    if(body){
      body.classList.add('mx-drift');
      offs.push(function(){ body.classList.remove('mx-drift'); });
    }
    var sky = band.firstElementChild.getContext('2d'), dust = band.lastElementChild.getContext('2d');
    if(!sky || !dust) return;
    var calm = matchMedia('(prefers-reduced-motion: reduce)'), active = false, frame = 0, start = 0, next = 0, time = 0;
    var W, H, base, origin, spread, small, density, grains = [], seed, dark = false;
    function random(){ seed = seed * 16807 % 2147483647; return seed / 2147483647; }
    function fit(ctx, h){
      var d = Math.min(devicePixelRatio || 1, 2);
      ctx.canvas.width = Math.round(W*d); ctx.canvas.height = Math.round(h*d);
      ctx.setTransform(d,0,0,d,W*d/2,0);
    }
    function dot(ctx, x, y, r, a){
      ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x,y,r,0,2*Math.PI); ctx.fill();
    }
    function star(x, y, r){
      sky.save(); sky.translate(x,y); sky.fillStyle = '#F3D889';
      sky.globalCompositeOperation = 'lighter';
      for(var i=28;i>0;i--) dot(sky,0,0,r*i*i/200,.07*(1-i/29));
      sky.rotate(Math.PI/6);
      sky.globalAlpha = .75; sky.fillStyle = '#FBEFC3';
      for(i=0;i<6;i++){
        sky.beginPath(); sky.moveTo(-r*.19,0); sky.quadraticCurveTo(0,r*.18,0,r*1.8);
        sky.quadraticCurveTo(0,r*.18,r*.19,0); sky.fill(); sky.rotate(Math.PI/3);
      }
      dot(sky,0,0,r*.2,1); sky.restore();
    }
    function ridge(x){ return base/2 + (small ? 26 : 48)*x*x; }
    function compose(){
      var w = band.clientWidth, h = band.clientHeight, strip = sky.canvas.clientHeight;
      if(!w || !h || !strip) return false;
      var narrow = innerWidth <= 760, d = Math.min(devicePixelRatio || 1,2);
      var stageH = last.querySelector('.wrap').offsetHeight, size = slot.offsetHeight;
      var from = h-strip - (narrow ? stageH-slot.offsetTop-size*1.03 : stageH/2-size*.56);
      if(W===w && H===h && base===strip && density===d && small===narrow){
        if(origin!==from) dust.clearRect(-W/2,0,W,H);
        origin = from; return true;
      }
      W = w; H = h; base = strip; density = d; small = narrow; origin = from;
      spread = W*.47; seed = 1729;
      fit(sky,base); fit(dust,H);
      sky.fillStyle = '#F3D889';
      for(var i=0;i<W*1.85;i++){
        var x = random()*2-1, d = random(), v = (random()-.5)*(1.3+48*d*d*d);
        dot(sky,x*spread,ridge(x)+v,.27+random()*.86,(1-x*x)*(.23+random()*.72));
      }
      star(0,base/2,small ? 7 : 10);
      [-.6,-.32,.26,.53].forEach(function(x){ star(x*spread,ridge(x),2+random()*2); });
      grains = [];
      for(i=0;i<(small ? 118 : 188);i++){
        var end = (random()-.5)*1.65;
        grains.push({x:end*Math.abs(end), t:random(), speed:.095+random()*.11, r:.42+random()*.98});
      }
      return true;
    }
    function draw(now){
      frame = 0;
      if(!active || document.hidden || !band.isConnected) return;
      /* 고주사율에서도 느린 빛가루는 초당 60번까지만 갱신한다. */
      if(now+.5 < next){ frame = requestAnimationFrame(draw); return; }
      next = Math.max(now, next + 1000/60);
      if(start) time += Math.min(now-start,64)/1000;
      start = now;
      dust.clearRect(-W/2,Math.max(0,origin-3),W,H); dust.fillStyle = '#F3D889';
      grains.forEach(function(p){
        var t = (p.t+time*p.speed)%1, bend = Math.sin(t*Math.PI);
        var sway = bend*Math.sin(7*p.t+4*t);
        var x = p.x*spread*t*t + 20*sway;
        var y = mix(origin,H-base+ridge(p.x),t), light = .68+.25*Math.sin(time*1.4+p.t*38);
        /* 휴대폰에서는 제목·진단 단추의 가장자리를 돌아 지평선으로 이어진다. */
        if(small){
          var side = (p.x<0?-1:1)*W*(.42+.1*Math.abs(p.x))*step(t,0,.4);
          x = mix(side,p.x*spread,step(t,.64,1))+14*sway;
          light *= .25+.75*Math.max(step(Math.abs(x)/W,.38,.48),step(y,H-base-48,H-base+12));
        }
        dot(dust,x,y,p.r,light*step(t,0,.08)*(1-step(t,.86,1)));
      });
      if(!calm.matches && window.IntersectionObserver && !last.parentElement.classList.contains('flat')) frame = requestAnimationFrame(draw);
    }
    function sync(){
      cancelAnimationFrame(frame); frame = start = next = 0;
      if(active && dark && !document.hidden && compose()){ next = performance.now(); draw(next); }
    }
    var io = window.IntersectionObserver && new IntersectionObserver(function(es){ active = es[es.length-1].isIntersecting; sync(); }, {rootMargin:'-62px 0px 0px'});
    if(io) io.observe(band); else { active = true; sync(); }
    var measure = window.ResizeObserver && new ResizeObserver(sync);
    if(measure) measure.observe(band);
    on(window,'resize',sync); on(document,'visibilitychange',sync);
    if(calm.addEventListener) on(calm,'change',sync);
    offs.push(function(){ active = false; if(io) io.disconnect(); if(measure) measure.disconnect(); cancelAnimationFrame(frame); });
    return function(light){
      var opacity = light < 1 ? light.toFixed(3) : '';
      if(band._light !== opacity){ band._light = opacity; band.style.opacity = opacity; }
      if(dark !== (light > 0)){ dark = light > 0; sync(); }
    };
  }

  function stage(root, quit){
    var cv = root.querySelector('.st-gl'), box = root.querySelector('.st');
    var slots = [].slice.call(root.querySelectorAll('.slot')).sort(function(a,b){ return a.dataset.s - b.dataset.s; });
    var steps = [].slice.call(root.querySelectorAll('.steps li')), cst = root.querySelector('.cst'), hx = root.querySelector('.hx'), hp = root.querySelector('.hp');
    var offs = []; function on(t, n, f, o){ t.addEventListener(n, f, o); offs.push(function(){ t.removeEventListener(n, f, o); }); }
    var tabs = [].slice.call(root.querySelectorAll('.tb')), rows = [].slice.call(root.querySelectorAll('.row'));
    var title = [].slice.call(root.querySelectorAll('.s1 .bk,.s1 .fr'));
    var asm = root.querySelector('.asm'), pin = root.querySelector('.pin'), tun = root.querySelector('.tun'), last = root.querySelector('.s7'), cta = last.querySelector('.btn');
    var falling = starfall(last, on, offs);
    var chan = root.querySelector('.chs'), card = root.querySelector('.hl');
    // 정지 화면과 모듈 실패 때도 같은 원본을 일반 사진으로 한 번 더 읽는다.
    var picture = card.querySelector('.hl-art img'), attempts = 0, loading = false, near = false, closePhoto;
    function plainPhoto(){
      if(picture.hasAttribute('crossorigin')) picture.removeAttribute('crossorigin');
      else picture.parentElement.classList.add('no-photo');
    }
    on(picture,'error',plainPhoto);
    on(picture,'load',function(){ picture.parentElement.classList.remove('no-photo'); });
    if(picture.complete && !picture.naturalWidth) plainPhoto();
    // 뒤의 사진도 원본을 못 받았을 때만 대체 그림을 쓴다. 원래 크기와 대체 글은 남겨 둔다.
    root.querySelectorAll('.three .im img,.fig img').forEach(function(img){
      function check(){ img.parentElement.classList.toggle('no-photo', !img.naturalWidth); }
      on(img,'error',check); on(img,'load',check);
      if(img.complete) check();
    });
    offs.push(function(){ delete card.__photo; });
    var night = root.querySelector('.nt'), dawn = root.querySelector('.dw'), glow = root.querySelector('.gl'), stick = null;
    var ways = root.querySelector('.ways'), pics = [].slice.call(root.querySelectorAll('.three .im')), sun5, bands5, core5;
    var reduced = mq('(prefers-reduced-motion: reduce)'), mobile = function(){ return innerWidth <= 760; };
    var hex = null, live = false, asked = false, paused = null, raf = 0, W = 0, H = 0, wasMobile = null;
    var axis = null, sent = {}, demo = -2.2, nextAxis = 0, wait = 0, gone = false, free = null;

    var lightText = accents(root, on, offs);
    /* 정지 그림은 3D를 못 쓸 때만 넣는다. 소개 구간의 투명한 자리는 스크롤 좌표만 맡는다. */
    function still(n){ var s = slots[n]; if(!s || s.querySelector('img') || !BASE) return; var im = new Image(); im.alt = ''; im.decoding = 'async';
      im.onerror = function(){ im.remove(); }; im.src = BASE + 'hex-' + (n+1) + '.webp'; s.appendChild(im); }
    function fallback(err){ if(gone) return; if(closePhoto) closePhoto(); live = false; clearInterval(wait); hex = null; root.classList.remove('live'); root.classList.add('flat'); for(var i=0;i<7;i++) if(i!==5) still(i); update();
      if(err) try{ console.warn('[sba-mx] 3D 대신 정지 그림을 씁니다:', err && err.message || err); }catch(e){} }
    root.querySelectorAll('img[data-f]').forEach(function(im){ if(BASE) im.src = BASE + im.dataset.f; });   /* 새 그림도 같은 태그에서 */

    /* 여섯 역량 버튼 ↔ 육각형 */
    function pick(i){ axis = i; tabs.forEach(function(t,k){ t.setAttribute('aria-pressed', k===i ? 'true' : 'false'); }); update(); }
    function byHand(i){ var toggle = root.classList.contains('touched') && axis === i; root.classList.add('touched'); pick(toggle ? null : i); }
    tabs.forEach(function(t,i){ on(t, 'click', function(){ byHand(i); }); });
    on(cv, 'pointermove', function(e){ if(e.buttons) root.classList.add('touched'); }, {passive:true});
    /* 첫 그림과 같은 시계. 화면을 떠나면 남은 시간까지 멈추고, 직접 고른 뒤에는 넘기지 않는다. */
    function startDemo(dt){
      if(gone || !live || reduced || sent.s > .3 || root.classList.contains('touched')) return;
      demo += dt;
      if(demo < 2.6) return;
      demo -= 2.6; pick(nextAxis); nextAxis = (nextAxis+1)%6;
    }

    function put(name, key, val, a){ if(sent[name] === key) return; sent[name] = key; if(hex) hex[name].apply(hex, a || [val]); }
    /* 은하가 쉬는 자리: 붙는 자리(sticky)는 CSS 의 top 에서, 나머지는 화면 높이의 비율로 */
    function rests(m, hdr){ var y = m ? [0,.46,0,0,.22,.2,0] : [0,.5,.49,.5,.205,.5,.5];
      return slots.map(function(el,i){ var c = getComputedStyle(el), h = el.offsetHeight; return c.position === 'sticky' ? parseFloat(c.top) - hdr + h/2 : m && i === 2 ? el.offsetTop + h/2 : H*y[i]; }); }
    var was = {}; function style2(k, v){ if(was[k] !== v){ was[k] = v; root.style.setProperty(k, v); } }
    function style(el, k, v){ if(el['_'+k] !== v){ el['_'+k] = v; el.style[k] = v; } }

    /* 마지막 글: 스크롤에 묶으면 반쯤 비치는 채 멈출 수 있어, 하늘이 다 어두워진 뒤 0.45초 동안 시간으로 나타난다. --e 는 엔진이 글 뒤 빛을 낮출 때도 읽는다 */
    var eTo = -1, eNow = 0, eRaf = 0;
    /* 채널 줄·마지막 글이 옅어져 있을 때 키보드 초점이 들어오면, 읽을 수 있는 자리(화면 가운데)로 돌린다 */
    [chan, last.querySelector('.end')].forEach(function(box){ on(box, 'focusin', function(e){ if(!keyed(e.target)) return;
      requestAnimationFrame(function(){ if(!gone && box.contains(document.activeElement) && +getComputedStyle(box).opacity < .99) box.scrollIntoView({block:'center', behavior:'instant'}); }); }); });
    function show(to, cut){ if(to === eTo) return; eTo = to; last.classList.toggle('off', !to); cancelAnimationFrame(eRaf); var from = eNow, t0 = 0, ms = to ? 450 : 180;
      (function f(t){ if(gone) return; if(t && !t0) t0 = t; eNow = cut ? to : mix(from, to, smooth(t0 ? (t-t0)/ms : 0)); last.style.setProperty('--e', eNow.toFixed(3)); if(!cut && eNow !== to) eRaf = requestAnimationFrame(f); })(0); }
    /* 줄 사이에서 멈추면 가까운 쪽으로 완성된다(장면 3 여섯 역량 · 과정 네 단계). x 는 스크롤이 정한 자리, 돌려주는 값은 화면에 보일 자리.
       스크롤하는 동안은 줄 사이의 가운데 30% 에서만 바뀌고, 0.15초 멎으면 0.45초에 걸쳐 가까운 줄에 선다. 스크롤 위치는 건드리지 않는다.
       다시 움직이면 지금 보이는 값에서 이어 간다: k 는 다시 움직이기 시작한 자리와 그때 값 */
    var restT = 0, qRow = {}, qStep = {};
    function rest(q, x, n){ var now = performance.now(), i = Math.min(n-1, Math.floor(x)), f = x-i, k;
      if(q.x === undefined || Math.abs(x-q.x) > 1e-4){
        k = q.x === undefined || q.i !== i ? null : q.s ? {f:q.x-i, v:q.v} : q.k; if(f <= .35 || f >= .65) k = null;
        q.v = !k ? i + step(f,.35,.65) : f > k.f ? mix(k.v, i+1, step(f, k.f, Math.max(.65, k.f+.02))) : mix(k.v, i, step(-f, -k.f, -Math.min(.35, k.f-.02)));
        q.x = x; q.i = i; q.k = k; q.s = null; q.t = now; clearTimeout(restT); restT = setTimeout(ask, 150);
      } else if(now - q.t >= 140){ k = Math.round(x); if(!q.s){ if(Math.abs(q.v-k) > .001) q.s = {v:q.v, to:k, t:now}; else q.v = k; }
        if(q.s){ if(now-q.s.t < 450){ q.v = mix(q.s.v, q.s.to, smooth((now-q.s.t)/450)); ask(); } else q.v = q.s.to; } }
      return q.v; }
    /* 사진 윗변이 지평선이다. 마지막 빛을 그 선 위에서 거두고, 밤바탕이 깔린 뒤에만 다시 모은다. */
    function daylight(s, horizon, size, flat){
      var dawnLight = s < 3.97 ? 1 : step(horizon || 0, 0, Math.min(H*.32,size*.85));
      var evening = flat ? +(s > 5.17) : step(s,5.28,5.52);
      var edge = s >= 3.97 && horizon > 0 && horizon < H;
      style(cv,'clipPath',edge ? 'inset(0 0 '+(H-horizon).toFixed(2)+'px)' : '');
      if(flat) style(slots[4],'opacity',dawnLight.toFixed(3));
      if(falling) falling(evening);
      return Math.max(dawnLight,evening);
    }
    function update(){ raf = 0; if(gone) return; if(!root.isConnected){ quit(); return; } var vw = innerWidth, vh = innerHeight;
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
      var tr = tun.getBoundingClientRect(), t0 = tr.top - b.top, pre = smooth((H - t0)/(H*.5)), k = clamp((H*.5 - t0)/(tr.height - H*.28));   /* 앞 카드가 아직 위에 있을 때 모이기 시작해, 다음 제목이 아래에서 올라올 때 새벽이 끝난다 */
      var hub0 = r[4].y - t0 + H*.78 - tr.height, g4 = k < 1 ? 0 : smooth((hub0 - r[4].y)/(hub0 - y[4])), g5 = g4 < 1 ? 0 : go(5, H*.2);
      /* 마지막: 채널 줄이 지나간 뒤 흩어진 빛이 돌아온다 */
      var lr = last.getBoundingClientRect(), g6 = smooth((H*.52 - (lr.top-b.top))/(H*.52 + (lr.height-H)*.6));
      var hr = hx.getBoundingClientRect(), hl = hr.height - hp.offsetHeight, hd = b.top - hr.top, out = g2 < 1 ? 0 : step(hd-hl, H*(m?.02:.06), H*(m?.18:.36));   /* 여섯째 역량의 설명이 물러나면 그 조각도 함께 걷히고, 한쪽이 눌린 육각형이 다음 문장을 맞는다 */
      var s = g1 + g2 + .18*Math.max(g3, out) + along(q) + .08*pre + .84*k + .08*g4 + g5 + g6;

      /* AI 직원 과정: 네 단계를 읽는 줄에 맞춰 은하의 별이 차례로 켜진다(-1 시작 전, 4 끝난 뒤) */
      var cu = null, cr = -9; if(s > 2.9 && s < 3.2 && steps.length){ var yl = b.top + H*(m ? H < 680 ? .74 : .7 : .56), sc = steps.map(function(li){ var q = li.getBoundingClientRect(); return q.top + q.height/2; }), g = sc[1]-sc[0];
        cu = yl < sc[0] ? (yl-sc[0])/g : yl > sc[3] ? 3 + (yl-sc[3])/g : 0; for(var j=0;j<3 && yl >= sc[0] && yl <= sc[3];j++) if(yl > sc[j]) cu = j + (yl-sc[j])/(sc[j+1]-sc[j]);
        cr = cu; if(cu <= -1 || cu >= 4) cu = null; }
      if(cu === null) qStep = {}; else if(!root.classList.contains('flat')) cu = rest(qStep, cu, 4);
      var P = {x:r[0].x, y:m ? Math.max(H*.27, Math.min(y[0], r[0].y)) : y[0], h:r[0].h};   /* 휴대폰은 첫 자리를 따라 올라가다 넘어간다(빈 자리가 남지 않게) */ function to(x,yy,h,t){ if(t > 0) P = {x:mix(P.x,x,t), y:mix(P.y,yy,t), h:mix(P.h,h,t)}; }
      /* 휴대폰의 빈 별은 제목과 본문 사이를 따라간다. 다음 글로 넘어가면 무대로 되돌린다. */
      var why = m ? step(g1,.66,.9)*(1-step(g2,.025,.26)) : 0;
      to(r[1].x, y[1], r[1].h, g1); to(r[2].x, y[2], r[2].h, g2); to(r[3].x, y[3], r[3].h, g3);
      if(why) P.y = mix(P.y, Math.max(H*.14,Math.min(H*.84,r[1].y)), why);
      to(W*.5, H*.5, Math.min(H*.66, W*.8), pre);
      // 터널을 빠져나온 은하가 먼저 가운데서 빛난 뒤, 글과 사진이 다가오며 제자리에 앉는다.
      var seat5 = step(s,3.90,3.966);
      to(mix(W*.5,r[4].x,seat5), mix(H*.414,Math.max(-H*.26,Math.min(r[4].y,y[4])),seat5),
        mix(Math.min(W*.67,H*.48),r[4].h,seat5), step(s,3.7,3.92));
      var cq = m && cr > -3 ? cst.getBoundingClientRect() : null, ct = cq && cq.height ? step(cr,-2.6,-.5)*(1-step(cr,3.5,4.7)) : 0;
      if(ct) to(W*.5, cq.top + cq.height/2 - b.top, cq.height*.7, ct);   /* 휴대폰: 네 단계를 읽는 동안 은하는 목록 바로 위 제 무대에서 단계 그림이 된다 */
      if(g6 > 0) to(r[5].x, y[5], r[5].h, g5);
      to(W*.5, H*(m?.45:.5), m ? Math.min(H*.42, W*.76) : H*.7, step(s,5.02,5.3)); to(r[6].x, y[6], r[6].h, step(s,5.36,5.86));   /* 흩어진 빛은 먼저 화면 가운데로 와 여섯 변을 세우고, 그다음 마지막 자리로 커진다 */
      var op = 1;
      op *= 1 - .5*Math.sin(Math.PI*g1) - .7*Math.sin(Math.PI*g2) - .5*Math.sin(Math.PI*g3);                       /* 글 뒤를 지나는 동안은 옅게 */
      if(m) op *= 1 - .6*step(H*.4 - r[0].y, 0, H*.22)*(1-g2)*(1-why);
      var hq = card.getBoundingClientRect(); op *= 1 - .8*step(1 - Math.abs(hq.top + hq.height/2 - b.top - H/2)/(H*.55), 0, .5);   /* 「스브설의 방식」 사진이 지나는 동안 뒤의 별은 물러난다 */
      if(m) op *= 1 - .7*step(y[3] - r[3].y, 0, H*.3)*(1-pre);                               /* 휴대폰: 과정 설명 뒤에서는 옅게 */
      op = mix(op, .9, ct);
      if(!m && s < .02) op = 1;

      /* 자리 읽기는 여기까지 모두 끝낸다. 아래부터는 쓰기만 한다(번갈아 하면 브라우저가 배치를 여러 번 다시 계산한다) */
      var flat = root.classList.contains('flat'), chT = chan.getBoundingClientRect().top; dock(m && s >= 3.94 && s < 5.12);
      // 사진이 녹기 시작한 뒤부터 새벽 제목이 들어올 때까지 버튼을 한 번만 비킨다.
      var passage = hq.top < vh + H*.14 && s < 3.94;
      var hit = swap || passage ? true : bar ? false : blocked(s);
      var tb = hex && live && hex.setTitleBox && s < 1 ? title.map(function(x){ return x.getBoundingClientRect(); }) : null;
      var horizon = ways && wires(m, flat || r[4].y < y[4] ? r[4] : P, b, flat || reduced, s);
      op *= daylight(s,horizon,r[4].h,flat);

      lightText(s, g3, flat);
      var S = sky(s); if((flat || reduced) && s > 4.5){ S.d = 0; S.n = s > 5.17 ? 1 : 0; }   /* 움직임 줄이기·정지 그림: 줄어드는 원 대신 밤과 글이 짧게 한꺼번에 바뀐다 */
      dawn.classList.toggle('eve', s > 4.5); style(night,'opacity',S.n.toFixed(3)); root.classList.toggle('dusk', s > 5.17); style(dawn,'opacity',s >= 3.97 && s <= 5.28 && !S.d ? '0' : Math.max(.002,S.d).toFixed(3)); style(dawn,'transform','translate('+(P.x-W/2).toFixed(1)+'px,'+(P.y-H/2).toFixed(1)+'px) scale('+((flat ? 2.4 : S.z)*Math.max(vw,vh)/512).toFixed(3)+')');
      style(glow,'opacity',(S.n*S.n*S.n*Math.min(1,op*1.1)*(s > 4.5 ? step(s,5.42,5.66) : 1-step(s,3.25,3.48))).toFixed(3)); style(glow,'transform','translate('+P.x.toFixed(1)+'px,'+P.y.toFixed(1)+'px) scale('+(P.h*2/600).toFixed(3)+')');
      show(s > (flat || reduced ? 5.17 : eTo ? 5.56 : 5.6) ? 1 : 0, flat || reduced);
      style2('--rd', (1-step(s,2,2.03)).toFixed(2)); style2('--tb', (1-step(s,0,.05)).toFixed(2));
      root.classList.toggle('hero', s < .3); root.classList.toggle('mid', !passage && s > .65 && s < 5.12 && (bar || chT > vh - 20)); dodge(hit);
      /* 장면 3: 한 화면에 붙은 채 여섯 역량이 차례로 가운데 선다. u 는 0~5(줄 사이는 소수), 읽는 동안은 정수에 머문다 */
      var u = null, a = null, v = clamp((hd/Math.max(1,hl)*(m?5.5:5.9) - (m?.2:.4))/5)*5;
      if(!flat){ v = rest(qRow, v, 5); a = Math.round(v); if(hd > -H*(m?.1:.2) && s < 2.03) u = v;
        rows.forEach(function(li,k){ var d = k - v, n = Math.abs(d);
          style(li,'opacity',((m ? 1-step(n,.12,.5) : n < 1 ? 1-.78*step(n,.05,.8) : .22*(1-step(n,1,1.5)))*(1-step(hd-hl,H*.02,H*(m?.12:.3)))).toFixed(3)); style(li,'transform','translate3d(0,'+(d*(m ? 60 : H*.325)).toFixed(1)+'px,0)');
          li.classList.toggle('on', k === a); }); if(u === null) a = null; }
      else rows.forEach(function(li){ style(li,'opacity',''); style(li,'transform',''); });
      var cn = cu === null ? -1 : Math.round(cu); steps.forEach(function(li,k){ li.classList.toggle('on', cn === k); }); if(steps.length) steps[0].parentNode.classList.toggle('now', cn >= 0 && cn < 4);
      if(s < .5) a = axis;
      sent.s = s;
      if(!hex || !live) return;
      if(card.__photo) card.__photo(hq,b);
      else {
        var close = !document.hidden && hq.top < vh + Math.max(1050,2*H) && hq.bottom > -600;
        if(close && !near) photo();
        near = close;
      }
      cv.style.opacity = op < .995 ? op.toFixed(3) : '';
      var off = op < .0005 || b.bottom < 0 || b.top > vh || document.hidden;
      if(off !== paused){ paused = off; hex[off ? 'pause' : 'resume'](); }
      if(off) return;
      var look = S.n > .5 && (s < 4.5 || s > 5.28) ? 'dark' : 'light'; put('setTheme', look, look);
      put('setScene', s.toFixed(4), s);
      put('setAnchor', [P.x/W, P.y/H, P.h/H].map(function(v){ return v.toFixed(4); }).join(), {x:P.x/W, y:P.y/H, scale:P.h/H});
      put('setAxis', String(a), a);
      if(hex.setRow) put('setRow', String(u), u);
      if(hex.setCourse) put('setCourse', String(cu), cu);
      /* 첫 화면 제목 뒤 빛알만 약하게: 제목 상자를 엔진에 넘긴다 */
      if(tb){ var e = tb, t = {x0:(e[0].left-b.left)/W, y0:(e[0].top-b.top)/H, x1:(Math.max(e[0].right,e[1].right)-b.left)/W, y1:(e[1].bottom-b.top)/H};
        put('setTitleBox', [t.x0,t.y0,t.x1,t.y1].map(function(v){ return v.toFixed(3); }).join(), t); }
    }
    function photo(){
      if(loading || attempts >= 2 || gone || !live || !picture.hasAttribute('crossorigin')) return;
      loading = true;
      // 브라우저가 실패한 모듈 주소를 기억하므로 다음 근접 진입 때만 새 주소로 한 번 더 시도한다.
      var url = BASE + 'photo.js' + (attempts++ ? '?retry=1' : '');
      import(url).then(function(m){
        if(!gone && live && picture.hasAttribute('crossorigin')) closePhoto = m.mount(card,ask,offs);
      }).catch(function(){ loading = false; });
    }
    /* 첫 화면을 그린 뒤, 브라우저가 처음 만나는 재질을 작은 면적으로 한 번씩 그린다.
       원래 요소의 색과 모서리를 그대로 읽어 두고 스크롤 위치나 본문은 바꾸지 않는다. */
    function materials(){
      if(gone || document.hidden || paused || mobile() || sent.s > .5) return;
      var sheet = document.createElement('div'), timer;
      sheet.setAttribute('aria-hidden','true');
      sheet.inert = true; sheet.className = 'mx-samples';
      function tile(){
        var el = document.createElement('i');
        sheet.appendChild(el); return el;
      }
      var surfaces = ['.go','.go::before','.go::after','.note::before','.note p::before','.c-ai','.c-ai::before','.c-ai::after',
        '.hl-view::before','.hl .txt::before','.hl .tag::before','.dw','.sun5::after','.aurora5','.flash5','.core5::before','.core5::after','.tip5::after',
        '.im::before','.im::after','.drift','.s7::before','.end::before','.s7 .btn'];
      surfaces.forEach(function(name){
        var part = name.split('::'), el = root.querySelector(part[0]);
        if(!el) return;
        var src = getComputedStyle(el,part[1] ? '::'+part[1] : null), sample = tile();
        var style = sample.style;
        style.background = src.background; style.borderRadius = src.borderRadius;
        style.boxShadow = src.boxShadow; style.clipPath = src.clipPath;
        if(name.indexOf('.hl-')===0) style.willChange = 'transform';
        if(name === '.c-ai'){
          sample.textContent = el.textContent.charAt(0);
          style.webkitBackgroundClip = 'text'; style.backgroundClip = 'text'; style.color = 'transparent';
        }
      });
      var paint = root.querySelector('.chx radialGradient'), mark = paint && paint.closest('svg');
      if(mark){
        var icon = mark.cloneNode(true);
        icon.querySelectorAll('[id]').forEach(function(el){ el.removeAttribute('id'); });
        icon.setAttribute('width',22); icon.setAttribute('height',22);
        tile().appendChild(icon);
      }
      [root.querySelector('.three img'),root.querySelector('.fig img')].forEach(function(img){
        if(!img) return;
        var box = tile(), pic = img.cloneNode();
        pic.alt = ''; pic.loading = 'eager'; pic.removeAttribute('data-brand-alt');
        box.style.cssText = 'border-radius:9px;overflow:hidden';
        pic.style.cssText = 'width:100%;height:100%;object-fit:cover';
        if(img.closest('.fig')) pic.style.borderRadius = '8px';
        box.appendChild(pic);
      });
      box.prepend(sheet);
      function release(){ clearTimeout(timer); sheet.remove(); }
      timer = setTimeout(release,480); offs.push(release);
    }
    /* 화면이 뜬 뒤 사진을 차례로 풀어 둔다. 탭이 숨거나 무대를 떠나면 남은 일을 미룬다. */
    function prepare(){
      if(mobile() || mq('(pointer:coarse)')) return;
      if(ways && !sun5 && sent.s < 3.62){ rig5(); wires(false,null,null,false,-1); }
      var queue = [], id = 0, idle = window.requestIdleCallback && window.cancelIdleCallback;
      [].forEach.call(root.querySelectorAll('.three .im img,.fig img'),function(img){
        queue.push(function(){
          img.fetchPriority = 'low'; img.loading = 'eager';
          if(img.decode) img.decode().catch(function(){});
        });
      });
      // 그림을 읽는 동안 엔진 컴파일을 병행한다. 첫 입자 프레임을 기다리게 하지는 않는다.
      queue.push(materials);
      function next(){
        if(id || gone || !queue.length || document.hidden || paused) return;
        id = idle ? requestIdleCallback(one,{timeout:220}) : setTimeout(one,65);
      }
      function one(){
        id = 0;
        if(gone || document.hidden || paused) return;
        queue.shift()(); next();
      }
      on(document,'visibilitychange',next);
      on(window,'scroll',next,{passive:true});
      offs.push(function(){ if(id){ if(idle) cancelIdleCallback(id); else clearTimeout(id); } });
      next();
    }
    /* 장면 5. 밝은 중심과 사진 사이에만 얇은 그리기 면을 둔다. 별과 실은 같은 곡선의 호 길이를 쓴다. */
    var frame5 = 0, time5 = 0, last5 = 0, moved5 = true;
    function rig5(){
      sun5 = dawn.parentNode.querySelector('.sun5') || document.createElement('i');
      sun5.className = 'sun5'; sun5.innerHTML = '<i class="aurora5"></i><i class="flash5"></i>'; if(!sun5.parentNode) dawn.after(sun5);
      ways.innerHTML = pics.map(function(){ return '<g><path class="axis5" pathLength="1"/></g>'; }).join('');
      var sparks = ways.parentNode.querySelector('.sparks5') || document.createElement('div');
      sparks.className = 'sparks5'; sparks.setAttribute('aria-hidden','true');
      sparks.innerHTML = '<i class="core5"></i>';
      if(!sparks.parentNode) ways.after(sparks);
      core5 = sparks.firstChild;
      var section = ways.closest('.s5'), wash = wash5();
      on(document,'visibilitychange',function(){ section.classList.toggle('pause5',document.hidden); });
      offs.push(function(){ cancelAnimationFrame(frame5); });
      bands5 = pics.map(function(el,i){
        if(!el.querySelector('.rim5')) el.insertAdjacentHTML('beforeend','<canvas class="wash5" aria-hidden="true" width="288" height="48"></canvas><svg class="rim5" aria-hidden="true"><rect pathLength="1"/><rect pathLength="1"/></svg>');
        var light = el.querySelector('.wash5').getContext('2d');
        if(light && wash) light.putImageData(wash,0,0);
        var tail = document.createElement('div');
        tail.innerHTML = '<canvas></canvas><i class="tip5"></i>';
        sparks.appendChild(tail);
        var cv5 = tail.firstChild, beam = ways.children[i];
        return {el:el, beam:beam, tail:tail, path:beam.firstChild, cv:cv5, ctx:cv5.getContext('2d'), seed:i*1.73, points:[]};
      });
    }
    // 윗변을 적시는 반사광 한 장을 만들어 세 번 쓴다. 표면 가까이 두 가닥의 잔물결이 번진다.
    function wash5(){
      var cv5=document.createElement('canvas'), g=cv5.getContext('2d');
      if(!g) return;
      var img=g.createImageData(288,48), a=img.data;
      for(var y=0;y<48;y++) for(var x=0;x<288;x++){
        var u=Math.abs(x-143.5)/144, v=y/48, n=(y*288+x)*4;
        var edge=(1-smooth((u-.72)/.28))*Math.exp(-y*.87);
        var ring=Math.exp(-Math.pow((v-.12+.085*u*u)*31,2))*(1-u);
        var body=Math.exp(-u*u*5-v*v*4)*(1-smooth(v));
        a[n]=255; a[n+1]=212+43*clamp(edge*2+.54*body+ring); a[n+2]=99+154*clamp(edge*2+.59*body+.71*ring);
        a[n+3]=255*clamp(1.21*edge+.47*ring+.72*body);
      }
      return img;
    }
    // 두 곡선을 이어 호 길이, 법선, 양 끝에서 사라지는 너비를 한 번만 구한다.
    function course5(k, a, narrow, link, space, bottom){
      var pts=k.points, len=0, prev, pad=link?10:narrow?27:48, ax=a[0], ay=a[1], bx=a[a.length-2], by=a[a.length-1];
      var x0=Math.min(ax,bx)-pad, y0=ay-pad, dpr=narrow?2:1.35;
      k.origin=ax-x0; k.space=link ? Infinity : space; k.floor=bottom-y0;
      var w=Math.ceil((Math.abs(bx-ax)+pad*2)/32)*32, h=Math.ceil((by-ay+pad*2)/64)*64;
      if(k.cv.width!==Math.ceil(w*dpr) || k.cv.height!==Math.ceil(h*dpr)){
        k.cv.width=Math.ceil(w*dpr); k.cv.height=Math.ceil(h*dpr);
        k.cv.style.width=w+'px'; k.cv.style.height=h+'px';
      }
      style(k.cv,'transform','translate3d('+x0+'px,'+y0+'px,0)');
      k.ctx.setTransform(k.cv.width/w,0,0,k.cv.height/h,0,0);
      var count=link?12:a.length===8?52:112;
      for(var j=0;j<=count;j++){
        var u=j/count*(a.length-2)/6, l=u>1?6:0, t=u-l/6, v=1-t;
        var x=v*v*v*a[l]+3*v*v*t*a[l+2]+3*v*t*t*a[l+4]+t*t*t*a[l+6]-x0;
        var y=v*v*v*a[l+1]+3*v*v*t*a[l+3]+3*v*t*t*a[l+5]+t*t*t*a[l+7]-y0;
        var p=pts[j] || (pts[j]={});
        if(prev) len+=Math.hypot(x-prev.x,y-prev.y);
        p.x=x; p.y=y; p.len=len; prev=p;
      }
      pts.length=count+1;
      var wide=link?2.4:narrow?11:ax===bx?13.5:21.5;
      for(var n=0;n<=count;n++){
        var b=pts[n], c=pts[Math.min(count,n+1)], z=pts[Math.max(0,n-1)];
        b.u=b.len/len;
        var scale=wide*Math.pow(Math.sin(Math.PI*b.u),.78)/Math.max(.001,Math.hypot(c.y-z.y,c.x-z.x));
        b.nx=(z.y-c.y)*scale; b.ny=(c.x-z.x)*scale;
      }
      // 같은 길이 간격의 위치를 미리 저장해 입자가 굽이에서 머리를 추월하지 않게 한다.
      var map=k.map || (k.map=new Float32Array(513)), at=0;
      for(var i=0;i<=512;i++){
        while(at<count-1 && pts[at+1].u<i/512) at++;
        map[i]=at+clamp((i/512-pts[at].u)/Math.max(.00001,pts[at+1].u-pts[at].u));
      }
      k.num=Math.min(narrow?545:920,Math.round(len*1.79)); k.small=narrow;
    }
    // 실마다 다른 속도와 위상으로 엇갈리고, 바깥으로 흩어진 가루는 식었다가 다시 반짝인다.
    function stream5(k, clock){
      var g=k.ctx, pts=k.points, t=clock+k.seed, r=k.reach, end=0, sin=Math.sin;
      g.clearRect(0,0,k.cv.width,k.cv.height);
      while(end<pts.length-1 && pts[end+1].u<=r) end++;
      if(!end) return;
      var i,j,p,d,fade;
      for(i=0;i<=end;i++){
        p=pts[i]; fade=1-smooth((p.u-r+.11)/.115)*(1-step(r,.89,1));
        p.wave=.15*sin(8*p.u-t*1.14)+.09*sin(14*p.u-t*.63);
        p.span=(.83+.17*sin(9*p.u-t*1.7))*fade;
      }
      // 여러 농도의 반투명 면을 포갠다. 바깥 윤곽은 긋지 않는다.
      for(j=0;j<12;j++){
        var width=1.78*Math.pow((13-j)/13,1.95);
        g.beginPath();
        for(i=0;i<=end;i++){
          p=pts[i]; d=p.wave+p.span*width;
          g.lineTo(p.x+p.nx*d,p.y+p.ny*d);
        }
        for(i=end;i>=0;i--){
          p=pts[i]; d=p.wave-p.span*width;
          g.lineTo(p.x+p.nx*d,p.y+p.ny*d);
        }
        g.fillStyle=j<8?'#ffaf21':'#fff4ac'; g.globalAlpha=.025+j*.012; g.fill();
      }
      for(j=0;j<14;j++){
        var speed=t*(.53+.029*j), phase=j*2.4, spread=.22+.058*j;
        g.beginPath();
        for(i=0;i<=end;i++){
          p=pts[i];
          d=p.wave+p.span*spread*(.73*sin(7*p.u-speed+phase)+.31*sin(12*p.u-speed*.57+j));
          g.lineTo(p.x+p.nx*d,p.y+p.ny*d);
        }
        g.lineWidth=j<4 ? .94 : .62; g.strokeStyle=j%4===3?'#edab32':'#fffad7';
        g.globalAlpha=(.63-.029*j)*(.8+.2*sin(phase+t*1.6)); g.stroke();
      }
      // 고정된 씨앗을 따라 이동하므로 스크롤로 길이가 달라져도 입자가 다시 뿌려지지 않는다.
      var small=k.small ? .81 : 1;
      for(j=0;j<k.num;j++){
        var f=(j*.61803399+t*(.185+.14*((j*.34323)%1)))%1;
        if(f>r) continue;
        var idx=f*512, bin=Math.floor(idx), dist=mix(k.map[bin],k.map[bin+1],idx-bin);
        var n=Math.min(pts.length-2,Math.floor(dist)), z=pts[n], q=pts[n+1], a=dist-n;
        var w=(j*.75487767)%1, bright=sin(j*7.13+t*2.9-f*10);
        d=(2*w-1)*(.32+1.82*((j*.58331)%1))+.22*sin(15*f-t*1.3+j*3.72);
        var x=mix(z.x,q.x,a)+d*mix(z.nx,q.nx,a), y=mix(z.y,q.y,a)+d*mix(z.ny,q.ny,a);
        // 제목과 설명을 감싼 여백에 가까워지면 가장 멀리 튀는 반짝임부터 내려놓는다.
        var air=Math.max(k.space-Math.abs(x-k.origin),y-k.floor);
        if(air<=9) continue;
        var size=small*(.55+1.47*Math.pow((j*.32871)%1,2.75))*(.93+.25*bright);
        g.globalAlpha=step(air,9,19)*(.68+.31*bright)*step(f,0,.04)*(1-step(f,r-.045,r));
        g.fillStyle=j%5<2?'#fffce4':j%5===2?'#ffc141':'#ffdb78';
        g.fillRect(x-size*.5,y-size*.5,size,size);
        if(size>1.7 && bright>.65){
          g.globalAlpha*=.65; g.fillStyle='#fffef4'; g.fillRect(x-2*size,y-.33,4*size,.66); g.fillRect(x-.34,y-1.45*size,.68,2.9*size);
        }
      }
    }
    function flow5(now){
      frame5=0;
      if(gone || document.hidden || !root.isConnected) return;
      /* 120Hz 화면에서 가만히 읽는 동안은 한 번 걸러 그린다(60~90Hz 는 그대로). 줄기가 움직이는 동안은 매번 그린다 */
      if(!moved5 && now-last5 < 9.5){ frame5=requestAnimationFrame(flow5); return; }
      moved5=false;
      time5+=Math.min(50,now-last5)*.001; last5=now;
      var run=false;
      bands5.forEach(function(k){ if(k.active){ stream5(k,time5); run=true; } });
      if(run) frame5=requestAnimationFrame(flow5);
    }
    function wires(m, P, b, still, s){
      if(s < 3.62 || s > 4.9){
        if(sun5 && !ways.hidden5){
          ways.hidden5 = true; style(sun5,'display','none');
          style(ways,'visibility','hidden'); style(core5.parentNode,'visibility','hidden');
          ways.parentNode.classList.remove('near5');
          bands5.forEach(function(k){ k.active=false; k.beam.classList.remove('flow5'); k.el.classList.remove('run5'); });
        }
        return;
      }
      var o = ways.getBoundingClientRect(); if(!o.width) return;
      var cx = P.x+b.left-o.left, cy = P.y+b.top-o.top;
      var q = pics.map(function(p){ return p.getBoundingClientRect(); });
      var heading = root.querySelector('.top5 .t2'), lead = root.querySelector('.top5 .lead');
      range.selectNodeContents(heading); var left = range.getBoundingClientRect();
      range.selectNodeContents(lead); var right = range.getBoundingClientRect();
      var room = Math.min(cx+o.left-left.right,right.left-o.left-cx);
      var space = m ? cx+o.left-Math.max(left.right,right.right) : room;
      var bend = Math.max(0,room-50), bottom = Math.max(left.bottom,right.bottom)-o.top;
      if(!sun5) rig5();
      ways.parentNode.classList.toggle('near5',!still && q[q.length-1].bottom>b.top);
      if(ways.hidden5){
        ways.hidden5 = false; style(ways,'visibility',''); style(core5.parentNode,'visibility','');
      }
      // 빛이 수축할 때 어두운 하늘이 가장자리부터 드러난다. 지평선은 사진과 같은 거리를 이동한다.
      var horizon=q[0].top-b.top, radius=still ? 0 : 1-step(s,3.665,3.86);
      style(sun5,'display',horizon<=0 ? 'none' : '');
      style(sun5,'opacity',still ? '1' : step(s,3.65,3.69).toFixed(3));
      var room5 = (q[0].top-o.top).toFixed(1), rim5 = (q[0].top-o.top-bottom).toFixed(1);
      if(sun5.depth!==room5 || sun5.rise!==rim5){
        sun5.depth=room5; sun5.rise=rim5;
        sun5.style.setProperty('--deck5',room5+'px'); sun5.style.setProperty('--rise5',rim5+'px');
      }
      // 경계가 반 화소에 놓이면 잘린 하늘의 짙은 바탕이 가는 선으로 비친다.
      style(sun5,'transform','translate3d(0,'+Math.round(horizon)+'px,0)');
      var anchor='translate3d('+P.x.toFixed(2)+'px,'+(P.y-horizon).toFixed(2)+'px,0) scale(';
      style(sun5.firstChild,'transform',anchor+(P.h/218).toFixed(3)+')');
      style(sun5.lastChild,'display',radius>0 ? '' : 'none');
      if(radius>0){
        var size=mix(Math.min(W,H)*.57,Math.hypot(W,H)*1.11,1-step(s,3.67,3.747))*radius;
        style(sun5.lastChild,'transform',anchor+(size/320).toFixed(4)+')');
        style(sun5.lastChild,'opacity',(1-step(s,3.747,3.86)).toFixed(3));
      }
      style(core5,'transform','translate3d('+cx+'px,'+cy+'px,0)');
      style(core5,'opacity',still ? '1' : step(s,3.84,3.93).toFixed(3));
      var landed = 0, run=false;
      bands5.forEach(function(k,i){
        var e = q[i], tx = e.left+e.width*.5-o.left, ty = e.top-o.top, prior = m && i ? q[i-1] : null;
        // 사진의 실측값을 SVG 자체에 넣는다. 스크롤만 할 때는 테두리를 다시 쓰지 않는다.
        if(k.w!==e.width || k.h!==e.height || k.mobile!==m){
          k.w=e.width; k.h=e.height; k.mobile=m;
          k.el.querySelectorAll('.rim5 rect').forEach(function(rect){
            rect.setAttribute('x',1.5); rect.setAttribute('y',1.5);
            rect.setAttribute('width',Math.max(0,e.width-3)); rect.setAttribute('height',Math.max(0,e.height-3));
            rect.setAttribute('rx',m ? 12.5 : 14.5);
          });
        }
        var sx = prior ? tx : cx, sy = prior ? prior.bottom-o.top : cy, dy = ty-sy, dx = tx-sx;
        // 글줄 아래를 지난 뒤에도 굽힐 공간을 남겨 두고 끝의 접선은 수직으로 맞춘다.
        var arm = m ? Math.min(74,Math.abs(dx)*.33) : Math.min(bend,Math.abs(dx)*.6);
        var x=sx+Math.sign(dx)*arm, y=bottom+(ty-bottom)*.215, wing=tx-x;
        var handle=Math.min(arm*.84,Math.abs(wing)*.58)*Math.sign(dx);
        var a = prior || (!m && i===1) ? [sx,sy,sx,sy+dy*.33,tx,ty-dy*.33,tx,ty] :
          [sx,sy,sx+(x-sx)*(m ? .025 : .18),sy+(y-sy)*.69,x-handle,y-(ty-bottom)*.225,x,y,
            x+handle,y+(ty-bottom)*.225,tx,ty-(ty-bottom)*.60,tx,ty];
        var d='M'+sx+' '+sy+' C'+a.slice(2).join(' ');
        var line = (e.top-b.top)/H, at = m ? .67 : .79-.043*i;
        var span = prior ? .12 : Math.max(.16,(m ? .54 : .65)+(ty/H)-at);
        var t = clamp(1+(at-line)/span), reach = still ? 1 : t*t*(2-t);
        var visible=e.top>b.top && sy+o.top<b.bottom, on = !still && !document.hidden && e.bottom>b.top && sy+o.top<b.bottom;
        if(k.d !== d){
          k.d=d; k.path.setAttribute('d',d); k.tail.style.setProperty('--route5','path("'+d+'")');
        }
        if(k.reach !== reach){
          k.reach = reach; moved5 = true;
          [k.beam,k.tail].forEach(function(el){
            el.style.setProperty('--reach5',reach.toFixed(4));
            style(el,'opacity',step(reach,0,.06).toFixed(3));
          });
          if(reach===1) k.el.style.setProperty('--wait5',(!still && on ? landed++*85 : 0)+'ms');
          k.el.classList.toggle('lit5',reach===1);
          k.tail.classList.toggle('land5',reach===1);
        }
        k.beam.classList.toggle('flow5',on && reach===1 && visible);
        k.el.classList.toggle('run5',on && e.top < b.bottom);
        k.active=!!(k.ctx && on && visible && reach>0);
        if(k.ctx && visible && reach>0 && (k.course!==d || k.guard!==space || (still && !k.static5))){
          k.course=d; k.guard=space; moved5=true; course5(k,a,m,!!prior,space,bottom);
          if(still) stream5(k,1.5);
        }
        k.static5=still && visible;
        if(k.active) run=true;
      });
      if(run && !frame5) frame5=requestAnimationFrame(flow5);
      return horizon;
    }
    /* 따라오는 버튼은 글줄 · 다른 버튼과 겹치는 동안 비켜 있고, 빈 곳이 되면 0.3초 뒤 돌아온다 */
    var goB = root.querySelector('.go'), words = [].slice.call(root.querySelectorAll('section p,section h2,section h3,section small,section footer,section .btn,section .ln,section .steps b,section .stat *,section .k,section .role,section .im,section .fig,section .hl-stage,.lec-list')), back = 0, range = document.createRange();
    function blocked(s){ if(s <= .65 || s >= 5.12) return null; var w = goB.offsetWidth + 16, h = goB.offsetHeight + 12, x = innerWidth - w - (innerWidth <= 760 ? 60 : 8), y = innerHeight - h - (innerWidth <= 760 ? 10 : 24), hit = false;
      for(var i=0;i<words.length && !hit;i++){ var e = words[i], q = e.getBoundingClientRect(); if(q.bottom < y || q.top > innerHeight || q.right < x || !q.height) continue;
        if(/im|fig|hl|btn|lec-list/.test(e.className)){ hit = true; break; } range.selectNodeContents(e); var L = range.getClientRects(); for(var j=0;j<L.length;j++) if(L[j].right > x && L[j].bottom > y && L[j].top < innerHeight && L[j].width > 2){ hit = true; break; } }
      return hit; }
    /* 휴대폰의 낮 장면(5 · 6)은 글과 사진이 폭을 꽉 채워 비킬 자리가 없다. 그동안은 화면 맨 아래 띠에 넓은 버튼으로 앉는다. 모양은 버튼이 사라져 있는 사이에 바뀐다 */
    var bar = false, swap = 0;
    function dock(want){ if(want === bar){ clearTimeout(swap); swap = 0; } else if(!swap) swap = setTimeout(function(){ swap = 0; bar = want; root.classList.toggle('bar', bar); ask(); }, 420); }
    function dodge(hit){ if(hit === null) return; if(hit || bar){ clearTimeout(back); back = 0; goB.classList.toggle('wait', !!hit); } else if(goB.classList.contains('wait') && !back) back = setTimeout(function(){ back = 0; goB.classList.remove('wait'); }, 300); }
    /* 마지막 버튼에 손을 올리면 빛이 버튼으로 모인다 */
    function call(on){ if(!hex || !hex.setCTA) return; if(!on){ hex.setCTA(null); return; } var q = cta.getBoundingClientRect(), b = box.getBoundingClientRect(); hex.setCTA({x:(q.left+q.width/2-b.left)/b.width, y:(q.top+q.height/2-b.top)/b.height}); }
    ['pointerenter','focus'].forEach(function(n){ on(cta, n, function(){ call(true); }); }); ['pointerleave','blur'].forEach(function(n){ on(cta, n, function(){ call(false); }); });
    function ask(){ if(!raf) raf = requestAnimationFrame(update); }
    // 장면 5에서는 이미 예약된 WebGL 그리기보다 먼저 심지와 줄기를 함께 옮긴다.
    on(window, 'scroll', function(){
      if(sent.s>3.6 && sent.s<4.32){ cancelAnimationFrame(raf); update(); } else ask();
    }, {passive:true});
    on(window, 'resize', function(){ stick = null; if(hex && hex.resize) hex.resize(); ask(); });
    on(document, 'visibilitychange', ask);
    var ro = window.ResizeObserver ? new ResizeObserver(ask) : null; if(ro) ro.observe(root);        /* 그림 · 강의 목록이 늦게 들어와 자리가 밀릴 때 */
    update(); root.__hexState = function(){ return {s:sent.s, live:live, axis:sent.setAxis, anchor:sent.setAnchor, theme:sent.setTheme, row:sent.setRow, course:sent.setCourse, paused:paused}; };

    /* 3D 는 첫 글자 뒤에 */
    function weak(){ var n = navigator, c = n.connection || {}; if(c.saveData || (n.hardwareConcurrency && n.hardwareConcurrency <= 2) || (n.deviceMemory && n.deviceMemory <= 2)) return true;
      try{ var g = document.createElement('canvas').getContext('webgl2'); if(!g) return true; var x = g.getExtension('WEBGL_lose_context'); if(x) x.loseContext(); return false; }catch(e){ return true; } }
    function mount(){ if(gone || live || hex || root.classList.contains('flat')) return; if(!window.SBAHex || typeof window.SBAHex.mount !== 'function'){ fallback('hex3d.js 에 실행기가 없음'); return; } try{
        update();
        hex = window.SBAHex.mount(cv, { reduced:reduced, mobile:mobile(), onHeroFrame:startDemo, onPick:function(i){ byHand(i); },
          onReady:function(){ setTimeout(function(){ if(!hex || gone) return; live = true; clearInterval(wait); sent = {s:sent.s}; paused = null; root.classList.add('live'); update(); }, 0); },
          onFail:fallback });
        if(hex){ sent = {s:sent.s}; ask(); }
      }catch(e){ fallback(e); } }
    function bring(){ if(gone || asked) return; asked = true;
      if(reduced || weak()){ fallback(); return; }
      prepare();
      /* 화면을 보고 있는 12초 안에 3D 가 준비되지 않으면 정지 그림으로 간다(늦게 온 응답은 mount 가 무시한다) */
      var n = 0; wait = setInterval(function(){ if(document.hidden || ++n < 12) return; var h = hex; hex = null; fallback('3D 준비가 12초를 넘김'); if(h) try{ h.destroy(); }catch(e){} }, 1000);
      if(window.SBAHex && window.__sbaHexFrom === BASE){ mount(); return; }
      window.SBAHex = undefined;   /* 옛 판의 엔진이 남아 있으면 새 응답이 비었을 때 그것을 새것으로 착각한다 */
      var sc = document.createElement('script'); sc.src = BASE + 'hex3d.js'; sc.async = true; free = function(){ sc.onload = sc.onerror = null; free = null; };
      sc.onload = function(){ free(); window.__sbaHexFrom = BASE; mount(); }; sc.onerror = function(){ free(); fallback('hex3d.js 를 받지 못함'); }; document.head.appendChild(sc); }
    if('requestIdleCallback' in window) requestIdleCallback(bring, {timeout:900}); else setTimeout(bring, 250);
    /* 화면이 새 .mx 로 바뀔 때 옛 화면의 3D · 타이머 · 이벤트를 모두 놓는다 */
    return function(){ gone = true; live = false; if(free) free(); clearInterval(wait); clearTimeout(back); clearTimeout(swap); clearTimeout(restT); cancelAnimationFrame(raf); raf = 1; offs.forEach(function(f){ f(); }); if(ro) ro.disconnect(); if(hex){ var h = hex; hex = null; try{ h.destroy(); }catch(e){} } root.classList.remove('live','flat','touched','bar'); cv.replaceWith(cv.cloneNode(false)); };   /* 같은 화면에서 다시 시작할 수 있게 캔버스는 새것으로 */
  }

  function reveal(root){
    var reduced = mq('(prefers-reduced-motion: reduce)'), els = root.querySelectorAll('[data-rv]'), seen = new Map();
    els.forEach(function(el){ var p = el.parentElement, k = seen.get(p)||0; el.style.setProperty('--i', Math.min(k,4)); seen.set(p, k+1); });
    if(reduced || !window.IntersectionObserver){ els.forEach(function(el){ el.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }); }, {threshold:0, rootMargin:'0px 0px 12% 0px'});
    els.forEach(function(el){ io.observe(el); });
    /* 실적 숫자: 화면에 들어올 때 한 번 센다. 글자 폭을 잡아 두어 옆이 흔들리지 않는다 */
    var nums = [].slice.call(root.querySelectorAll('[data-n]'));
    if(nums.length){ nums.forEach(function(b){ b.style.minWidth = b.getBoundingClientRect().width + 'px'; });
      var nio = new IntersectionObserver(function(es){ es.forEach(function(e){ if(!e.isIntersecting) return; nio.unobserve(e.target); var b = e.target, to = parseInt(b.getAttribute('data-n'),10), t0 = performance.now();
        (function step(now){ var p = clamp((now-t0)/1500); p = 1-Math.pow(1-p,3); b.textContent = Math.round(to*p); if(p<1) requestAnimationFrame(step); else { b.textContent = to; b.style.minWidth = ''; } })(t0); }); }, {threshold:.6});
      nums.forEach(function(b){ nio.observe(b); }); }
  }

  /* 정리 함수는 블록 컨테이너에 둔다: 실행기가 두 번 불려도 앞엣것을 먼저 치운다 */
  var bound = null, leave = null, dead = false, box0 = bm.container, tries = 0, timer = 0, late = [];
  if(box0 && box0.__sbaStop) box0.__sbaStop();
  if(box0) box0.__sbaStop = function(){ dead = true; clearInterval(timer); late.forEach(clearTimeout); if(leave) leave(); leave = null; bound = null; };
  /* 부품이 빠져도 남는 상단 칸을 잰다. 식스샵이 칸째 바꾸면 관찰 대상도 바꾼다. */
  function fitHdr(root){
    var top, parent = root.closest('#body'), ro = window.ResizeObserver && new ResizeObserver(fit);
    function fit(){
      var next = document.querySelector('section.global-top') || document.querySelector('header.global-header');
      if(next !== top){ if(ro){ ro.disconnect(); if(next) ro.observe(next); } top = next; }
      var value = (top ? top.getBoundingClientRect().height : 0) + 'px';
      if(root.style.getPropertyValue('--mx-hdr') !== value) root.style.setProperty('--mx-hdr', value);
    }
    var mo = new MutationObserver(fit);
    if(parent && parent.parentNode) mo.observe(parent.parentNode, {childList:true});
    fit(); addEventListener('resize', fit);
    var retry = !ro && setTimeout(fit, 900);
    return function(){ removeEventListener('resize', fit); mo.disconnect(); if(ro) ro.disconnect(); clearTimeout(retry); };
  }
  function boot(){ if(dead) return true;
    var root = bm.container && bm.container.querySelector('.mx');
    if(root && !root.isConnected) root = null;   /* 컨테이너째 빠진 경우 */
    if(!root){ if(leave){ leave(); leave = null; bound = null; } return false; }
    if(bound === root) return true;
    if(leave) leave();
    bound = root;
    var unfit = fitHdr(root);
    /* 이름은 위 BRAND_NAME 한 줄만 고친다(data-brand 자리 · data-brand-alt 그림 설명이 모두 따라 바뀜) */
    root.querySelectorAll('[data-brand]').forEach(function(el){ if(el.textContent !== BRAND_NAME) el.textContent = BRAND_NAME; });
    root.querySelectorAll('[data-brand-alt]').forEach(function(el){ el.alt = el.getAttribute('data-brand-alt').replace('{BRAND}', BRAND_NAME); });
    reveal(root); var off = stage(root, function(){ if(bound === root && leave){ var f = leave; leave = null; bound = null; f(); } }); leave = function(){ unfit(); off(); }; lecInit(root);
    return true;
  }
  if(!boot()) timer = setInterval(function(){ if(boot() || ++tries>200) clearInterval(timer); }, 50);
  late.push(setTimeout(boot, 900), setTimeout(boot, 2600));
  if(typeof bm !== 'undefined') bm.onContextChange = function(){ boot(); };
};
/* 로더가 「지금 실행기가 어느 태그에서 왔는지」 견줄 때 읽는다 */
window.__sbaMainRun.base = document.currentScript && document.currentScript.src ? document.currentScript.src.replace(/[^\/]*$/, '') : '';
