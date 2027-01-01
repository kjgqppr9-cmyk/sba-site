/* 1) 바닥글 공지 한 줄: 2027-01-09 0시(한국)가 지나면 사라진다.
   2) /boards/notice 에서만 게시판 틀에 딸린 빈 게시판 블록을 숨긴다: 날짜와 상관없이 계속. */
(function () {
  'use strict';
  var end = Date.parse('2027-01-09T00:00:00+09:00'), root = '#bottom .footer-container', row = root + ' .sba-notice';
  var css =
    row + '{display:flex;align-items:center;gap:12px;box-sizing:border-box;width:100%;max-width:var(--ft-width,1184px);' +
      'margin:0 auto 24px;border-bottom:1px solid var(--ft-line,rgba(211,233,221,.2));' +
      'font-size:14px;line-height:1.5;letter-spacing:-.02em;word-break:keep-all}' +
    row + ' span{flex:none;font-size:13px;color:var(--ft-muted,#b2cbc0)}' +
    row + ' a{display:flex;align-items:center;min-width:0;min-height:48px;color:var(--ft-ink,#f4f7f5);font-weight:600;text-decoration:none}' +
    row + ' a:focus-visible{outline:2px solid #fbefc3;outline-offset:-2px}' +
    '@media(hover:hover){' + row + ' a:hover{color:white;text-decoration:underline;text-underline-offset:4px}}' +
    'html[data-sba-notice-board] #body section.section-type-Custom-T02:has(.board-wrapper){display:none!important}';
  var timer;

  function make() {
    var e = document.createElement('div');
    e.className = 'sba-notice';
    e.innerHTML = '<span>공지</span><a href="/posts/notice-terms-20270109">1월 9일부터 이용약관의 홈페이지 이름이 바뀝니다</a>';
    return e;
  }

  function board() {
    document.documentElement.toggleAttribute('data-sba-notice-board', /^\/boards\/notice\/?$/.test(location.pathname));
  }

  function place() {
    timer = 0;
    try {
      board();
      if (!document.querySelector('style[data-sba-notice]')) {
        var style = document.createElement('style');
        style.setAttribute('data-sba-notice', '');
        style.textContent = css;
        document.head.appendChild(style);
      }
      /* 이미 있는 줄을 다시 쓰므로 이 파일이 두 번 실행돼도 한 줄이다. */
      var e = document.querySelector(row), wrap = document.querySelector(root + ' > .wrapper');
      if (Date.now() >= end) { if (e) e.remove(); return; }
      if (!wrap) return;
      e = e || make();
      if (e.nextElementSibling !== wrap) wrap.before(e);
    } catch (_) {}
  }

  /* 페이지 전환과 늦게 그려지는 바닥글을 잡는다. 주소 확인은 바로, 나머지는 몰려도 0.2초에 한 번만. */
  new MutationObserver(function () {
    try { board(); } catch (_) {}
    timer = timer || setTimeout(place, 200);
  }).observe(document, {childList:true, subtree:true});
  place();
})();
