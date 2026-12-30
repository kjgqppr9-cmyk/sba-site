/* ══ 실적 숫자 — 여기 한 곳만 고친다 ══════════════════════════════ */
var SBA_NUMBERS = {
  lecture: 130,    /* 오프라인 강의 횟수 */
  consult: 90,     /* 컨설팅 횟수 */
  year: 2026       /* 「○○○○년 기준」 */
};
/* 고치는 법 (식스샵 저장·발행 없음)
   ① 위 숫자만 고친다. 따옴표 · 쉼표 · 「회」 없이 숫자만.
   ② 커밋하고 main 에 push 한다. 태그는 만들지 않는다.
   ③ 브라우저로 https://purge.jsdelivr.net/gh/kjgqppr9-cmyk/sba-site@main/site/numbers.js 를 한 번 연다(배포 서버의 옛 파일 비우기).
      방문자에게는 길어도 5분 안에 바뀐다. ③을 빠뜨리면 최대 12시간 뒤에 바뀐다.

   바뀌는 곳: 메인 · 소개의 실적 숫자 줄, 강의 첫 화면의 칩과 기준 줄. 블로그 · 후기 글은 건드리지 않는다.
   블록 안에 적힌 숫자는 이 파일을 못 받았을 때 그대로 보이는 대비용이다.
   불러오는 조각은 식스샵 테마 코드 head 끝에 있다. 주소는 cdn.jsdelivr.net 이어야 한다(fastly. 주소는 ③으로 비워지지 않음 — 2026-12-29 실측).
   2026-12-29 라이브 적용. */
(function(){
  if(window.__sbaNumbers) return; window.__sbaNumbers = 1;
  var N = SBA_NUMBERS, ok = function(v){ return typeof v === 'number' && v > 0 && v % 1 === 0; };
  var STAT = {'오프라인 강의': N.lecture, '컨설팅': N.consult};
  var TEXT = [   /* [찾을 글, 새 값] — 「컨설팅 2회 포함」 같은 다른 글은 두고 실적 표기(회+ · 회 넘게)만 */
    [/(오프라인 강의 )\d+(?=회(?:\+| 넘게))/g, N.lecture],
    [/(컨설팅 )\d+(?=회(?:\+| 넘게))/g, N.consult],
    [/()20\d\d(?=년 기준)/g, N.year]
  ].filter(function(r){ return ok(r[1]); });

  function still(){ return !window.requestAnimationFrame || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function inView(b){ var r = b.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }
  /* 이미 보이는 숫자는 툭 바꾸지 않고 이어서 센다. 도중에 페이지의 움직임이 숫자를 쓰면 물러난다 */
  function count(b, to){
    var from = parseInt(b.textContent, 10) || 0, last = b.textContent, t0 = performance.now();
    if(still() || !inView(b)){ b.textContent = to; return; }
    requestAnimationFrame(function step(now){
      if(b.textContent !== last) return;
      var p = Math.min(1, Math.max(0, (now-t0)/600)); p = 1-Math.pow(1-p,3);
      b.textContent = last = String(Math.round(from+(to-from)*p));
      if(p < 1) requestAnimationFrame(step);
    });
  }
  function stat(b, to){
    b.__sbaTo = to;
    var old = b.getAttribute('data-n'); if(old === String(to)) return;
    b.setAttribute('data-n', to);   /* 아직 안 센 숫자는 페이지의 움직임이 이 값을 읽어 센다 */
    var waiting = !!b.style.minWidth;   /* 페이지가 세기 전 · 세는 중에만 폭을 잡아 둔다 */
    if(b.textContent !== old){ if(waiting && old.length !== String(to).length) b.style.minWidth = String(to).length + 'ch'; settle(b); }   /* 0 이거나 세는 중 */
    else if(waiting){ b.style.minWidth = ''; b.textContent = to; b.style.minWidth = b.getBoundingClientRect().width + 'px'; }
    else count(b, to);
  }
  /* 옛 값을 쥔 채 세던 움직임이 끝나면(0.2초 조용하면) 새 값까지 이어서 센다. 0 은 아직 시작 전이라 둔다 */
  function settle(b){
    clearTimeout(b.__sbaT);
    b.__sbaT = setTimeout(function(){ var t = b.textContent; if(t !== '0' && t !== String(b.__sbaTo)) count(b, b.__sbaTo); }, 200);
  }
  function words(el){
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n;
    while((n = w.nextNode())){ var v = n.nodeValue, s = v;
      TEXT.forEach(function(r){ s = s.replace(r[0], function(m, a){ return a + r[1]; }); });
      if(s !== v) n.nodeValue = s; }
  }
  function each(sel, f){ Array.prototype.forEach.call(document.querySelectorAll(sel), f); }
  function fill(){
    each('.mx .stat, .abx .stat', function(c){
      var b = c.querySelector('b[data-n]'), l = c.querySelector('.l'), u = c.querySelector('small');
      var to = b && l && STAT[l.textContent.trim()];
      if(ok(to) && u && u.textContent.charAt(0) === '회') stat(b, to);
    });
    each('.mx .stat-h, .abx .stat-h, .lhx-chip, .lhx-meta', words);
  }
  /* 블록이 늦게 그려지거나, 페이지를 옮기거나, 강의 첫 화면 글이 다시 쓰일 때. 값이 같으면 쓰지 않으므로 되풀이되지 않는다 */
  function start(){
    fill();
    new MutationObserver(function(rs){
      var other = false;
      rs.forEach(function(r){ if(r.target.__sbaTo) settle(r.target); else other = true; });
      if(other) fill();
    }).observe(document.documentElement, {childList:true, subtree:true});
  }
  /* 식스샵(React)은 서버에서 온 화면을 넘겨받고 곧이어 블록 본문을 갈아 끼운다. 그 전에 글을 바꾸면 화면이 한 번 더 밀린다(실측 +0.028).
     넘겨받은 표시가 있고 본문이 0.5초 동안 그대로일 때 시작한다. 표시를 못 찾으면 페이지가 다 뜨고 3초 뒤에 시작한다 */
  var root, since = Date.now(), loaded = 0;
  (function wait(){
    var b = document.querySelector('.app-block'), r = document.querySelector('.mx, .abx, .lhx'), now = Date.now();
    var taken = b && Object.keys(b).some(function(k){ return k.indexOf('__react') === 0; });
    if(r !== root || !taken){ root = r; since = now; }
    if(document.readyState === 'complete' && !loaded) loaded = now;
    if(now - since >= 500 || (loaded && now - loaded > 3000)) start();
    else setTimeout(wait, 50);
  })();
})();
