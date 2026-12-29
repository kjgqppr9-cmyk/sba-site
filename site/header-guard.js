/* 식스샵 상단 메뉴. 정상일 때는 읽기만 하고, 부품이 사라진 채 320ms가 지나면 한 번 다시 그린다. */
(function () {
  'use strict';
  if (window.__sbaHeaderGuard) return;
  window.__sbaHeaderGuard = true;

  var id = '6a1f1fcc0ec22de225a9020c', key = '[data-block-id="' + id + '"]';
  var selector = '.app-block' + key, nonce = document.currentScript && document.currentScript.nonce;
  var top, parent, sample, props, spare, help, timer, text, logo, old, path, last = 0, attempts = 0;
  var observer = new MutationObserver(check);

  function valid(raw) {
    try { var p = JSON.parse(raw); return p.logo && p.general && p.menus.length; }
    catch (_) { return false; }
  }

  /* 처음 받은 테마의 이 부품만 사용한다. 새 응답이나 임의의 DOM에서 실행문을 얻지 않는다. */
  function original() {
    var q = window.__NEXT_DATA__.props.pageProps.dehydratedState.queries.find(function (v) {
      return v.queryKey[0] === 'website';
    });
    var rows = q.state.data.style.globalSection.top;
    for (var row of rows) for (var item of row.blocks) if (item.id === id) return item.property;
  }

  function remember() {
    try {
      var p = original();
      logo = p.logo.imageUrl.base;
      text = p.app.component.snippet.common;
    } catch (_) {}
  }

  function watch(section) {
    observer.disconnect();
    top = section;
    parent = top.parentElement; path = location.pathname;
    observer.observe(top, {childList:true, subtree:true, attributes:true, attributeFilter:['data-property']});
    /* 페이지 전환과 상단 칸 교체만 감시한다. 본문 안의 변화는 받지 않는다. */
    for (var n = parent; n; n = n.parentElement) observer.observe(n, {childList:true});
  }

  function check() {
    var area = document.querySelector('section.global-top:not([data-sba-shell])');
    if (area && top && top.hasAttribute('data-sba-shell')) top.remove();
    if (!area && top && top.isConnected) area = top;
    if (area && area !== top) watch(area);
    /* 지킴이가 늦게 도착해 상단 칸까지 이미 없을 때도 본래 메뉴가 있는 화면만 복원한다. */
    if (!area && !parent) {
      var body = document.querySelector('#body');
      if (!body || !body.parentElement.querySelector('#bottom')) return;
      try { if (!original()) return; } catch (_) { return; }
      top = document.createElement('section'); top.className = 'global-top';
      parent = body.parentElement; path = location.pathname;
      observer.observe(parent, {childList:true});
    }
    if (!area && path !== location.pathname) {
      if (help && !top.isConnected) { help.remove(); help = null; }
      return;
    }
    var b = area && (area.querySelector(selector) || spare);
    if (spare) {
      var real = area && area.querySelector(selector + ':not([data-sba-spare])');
      if (real || !spare.isConnected) { if (spare.isConnected) spare.remove(); spare = null; b = real; }
    }
    /* 식스샵의 옛 배너 관찰자는 분리 뒤에도 가장 가까운 section을 찾는다.
       떨어진 노드만 빈 section 안에 둔다. 화면에는 넣지 않는다. */
    if (old && !old.isConnected) {
      var detached = old.getRootNode();
      if (!old.closest('section') && detached.nodeType === 1) document.createElement('section').appendChild(detached);
      old = null;
    }
    var raw = b && b.getAttribute('data-property');
    var h = b && b.querySelector('header.global-header');
    if (h && ((props && raw === props) || valid(raw)) && h.querySelector('[data-logo-wrapper]') &&
        h.querySelector('[data-sidebar-open]') && h.querySelector('a[href="/cart"]') && b.querySelector('[data-sidebar] a[href]')) {
      clearTimeout(timer); timer = 0;
      if (help) { help.remove(); help = null; }
      if (!text) remember();
      props = raw; sample = b; old = h.closest('.container'); path = location.pathname;
      return;
    }
    if (!timer && !(help && help.isConnected)) timer = setTimeout(repair, 320);
  }

  function repair() {
    timer = 0;
    if (!top || (!top.isConnected && path !== location.pathname)) return;
    if (!top.isConnected && !parent.isConnected) return emergency();
    if (!top.isConnected) {
      var body = parent.querySelector('#body');
      if (!body) return emergency();
      var shell = top.cloneNode(false);
      shell.dataset.sbaShell = '';
      body.before(shell); watch(shell);
    }
    var b = top.querySelector(selector) || spare;
    if (performance.now() - last > 5000) attempts = 0;
    last = performance.now();
    if (++attempts > 3) return emergency();
    try {
      if (!text) remember();
      if (!props) {
        var p = Object.assign({}, original());
        delete p.app; delete p.device; delete p.__colorTokenRef;
        props = JSON.stringify(p);
      }
      if (!valid(props) || !window.BlockMaker || !/^<script>\s*\(function\s*\(\)\s*\{\s*const bm = new BlockMaker\(/.test(text)) return emergency();
      if (!b) {
        b = spare = sample ? sample.cloneNode(false) : document.createElement('div');
        b.className = 'app-block'; b.dataset.blockId = id; b.dataset.sbaSpare = '';
        /* 식스샵이 새 부품을 만들면 원래 자리가 문서에서 항상 먼저 오게 둔다. */
        if (top.hasAttribute('data-sba-shell')) b.dataset.blockId += '-spare';
        top.appendChild(b);
      }
      b.replaceChildren();
      if (b.getAttribute('data-property') !== props) b.setAttribute('data-property', props);
      var script = document.createElement('script');
      script.dataset.blockId = b.dataset.blockId;
      if (nonce) script.nonce = nonce;
      script.text = text.slice(8, text.lastIndexOf('</script>'));
      document.body.appendChild(script);
      script.remove();
      check();
    } catch (_) { emergency(); }
  }

  /* 원본이나 실행기까지 없는 경우에도 기본 링크와 검색은 쓸 수 있게 한다. */
  function emergency() {
    if (help && help.isConnected) return;
    help = document.createElement('nav');
    help.setAttribute('aria-label', '주 메뉴');
    help.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:62px;padding:0 5%;background:#f2f0eb;color:#0a2018';
    help.innerHTML = '<a href="/"><b>SBA</b></a><details><summary style="cursor:pointer">☰ 메뉴</summary>' +
      '<div style="position:absolute;z-index:1200;left:0;right:0;display:grid;gap:14px;padding:20px 5%;background:#f2f0eb;max-height:75vh;overflow:auto">' +
      '<a href="/cmpwyv9vbez3001un7sl62e2w">소개</a><details><summary>강의</summary>' +
      '<a href="/cmpwyv9vbez2u01un64870ttq">강의 신청</a> · <a href="/cmspw5m604p5g01qjbvdv153w">강의실</a></details>' +
      '<a href="/cmpwyv9vbez2s01unagivd0pq">컨설팅</a><a href="/boards/5619">블로그</a>' +
      '<a href="/cmq1zi2unbif901wmfd0hfumx">사업가 유형 테스트</a>' +
      '<form action="/search"><input name="query" aria-label="검색어"><button>검색</button></form></div></details>' +
      '<a href="/auth/login">로그인</a><a href="/cart">장바구니</a>';
    if (logo) {
      var image = new Image(88);
      image.alt = '스몰브랜드설계자'; image.src = logo;
      help.firstChild.replaceChildren(image);
    }
    if (top.isConnected) top.appendChild(help); else document.body.prepend(help);
  }

  function start() {
    check();
    if (!top) {
      var mount = document.querySelector('#body') || document.querySelector('#__next');
      if (mount) observer.observe(mount.parentNode, {childList:true, subtree:mount.id !== 'body'});
    }
    window.addEventListener('pageshow', check);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true});
  else start();
})();
