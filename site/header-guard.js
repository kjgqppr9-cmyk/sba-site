/* 식스샵 상단 메뉴. 첫 로딩을 기다리고, 정상 메뉴가 사라지면 320ms 뒤 복구한다. */
(function () {
  'use strict';
  if (window.__sbaHeaderGuard) return;
  window.__sbaHeaderGuard = true;

  var id = '6a1f1fcc0ec22de225a9020c', key = '[data-block-id="' + id + '"]';
  var selector = '.app-block' + key, nonce = document.currentScript && document.currentScript.nonce;
  var top, parent, sample, props, spare, help, timer, text, logo, old, path, last = 0, attempts = 0;
  var seen = false, ready = false, total = 0;
  var observer = new MutationObserver(check);
  var saved, copy, failures = 0, log = window.__sbaHeaderLog = [], lastError;
  var narrow = window.matchMedia('(max-width: 1023px)');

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

  /* 식스샵이 렌더 오류를 자체 처리하면 script 실행은 성공해도 두 결과가 비어 있다.
     이번 시도에서 나온 이 부품의 기록만 값으로 복사한다. 네트워크·저장소에는 쓰지 않는다. */
  function note(b, before, reason) {
    try {
      var source = window.__bmErrorLog || [], helpers = window.Handlebars && window.Handlebars.helpers || {};
      var rows = source.slice(source.lastIndexOf(before) + 1).filter(function (row) {
        return row && row.blockId === (b ? b.dataset.blockId : id);
      });
      lastError = source[source.length - 1];
      if (!rows.length && !reason) return;
      if (!rows.length) rows.push({time:new Date().toISOString(), blockId:id, phase:reason});
      rows.slice(-5).forEach(function (row) {
        var item = Object.assign({}, row, {attempt:total, size:b ? b.innerHTML.length : 0,
          helpers:Object.keys(helpers).length, eq:typeof helpers.eq, ifHelper:typeof helpers['if']});
        if (log.length >= 5) log.shift();
        log.push(item);
      });
    } catch (_) {}
  }

  function healthy(b) {
    return b && b.querySelector('header [data-logo-wrapper]');
  }

  /* 첫 정상본은 즉시 보관한다. 이후 연속되는 정렬 변경만 묶고, 대기 중에도 정상본을 유지한다. */
  var layoutTimer, users;
  var layout = new MutationObserver(function () {
    clearTimeout(layoutTimer);
    layoutTimer = setTimeout(function () {
      if (saved && saved.isConnected) { saved = null; check(); }
    }, 120);
  });

  /* 원본이 떨어져도 목록 참조에는 마지막 상태가 남는다. 같은 작업 안에서 수량을 바꾸고
     비운 경우까지 잡기 위해 최초 소실 때만 계정·장바구니 목록을 정상본에 옮긴다. */
  function freezeUsers() {
    if (!copy || !users) return;
    var c = saved && saved.closest('.container');
    var latest = c && c.querySelectorAll('.user-menu-list');
    if (latest && latest.length === users.length) users = latest;
    copy.querySelectorAll('.user-menu-list').forEach(function (list, i) {
      if (users[i] && users[i].firstElementChild) list.replaceWith(users[i].cloneNode(true));
    });
    users = null;
  }

  /* 복제 대상은 그림과 서식뿐이다. 실행기와 분리 감지기는 복사하지 않는다. */
  function snapshot(b, node) {
    var c = node.closest('.container'), style = b.querySelector('style');
    if (!c || !style || !style.textContent) return;
    users = c.querySelectorAll('.user-menu-list');
    if (saved === node && copy) return;
    clearTimeout(layoutTimer);
    var card = document.createElement('div');
    card.dataset.sbaFallback = 'copy';
    card.dataset.blockId = b.dataset.blockId;
    card.appendChild(style.cloneNode(true));
    card.appendChild(c.cloneNode(true));
    card.querySelectorAll('script,disconnect-sentinel').forEach(function (e) { e.remove(); });
    card.querySelectorAll('.open,.visible').forEach(function (e) { e.classList.remove('open','visible'); });
    card.querySelectorAll('header .scroll-fade-in').forEach(function (e) { e.classList.remove('scroll-fade-in'); });
    card.querySelectorAll('input').forEach(function (e) { e.value = ''; });
    copy = card; saved = node;
    layout.disconnect();
    layout.observe(node.closest('header'), {attributes:true, attributeFilter:['class']});
    layout.observe(c, {attributes:true, attributeFilter:['style']});
  }

  function empty(b, before, reason) {
    note(b, before, reason);
    failures++;
    /* 재시도 중에도 정상 복제본이 있으면 빈 칸을 먼저 가린다. */
    if (copy || failures >= 3 || attempts >= 3 || total >= 6) emergency();
    if (failures < 3 && attempts < 3 && total < 6)
      timer = setTimeout(repair, failures === 1 ? 900 : 2100);
  }

  function check() {
    try { inspect(); } catch (_) {}
  }

  function inspect() {
    var area = document.querySelector('section.global-top:not([data-sba-shell])');
    if (area && top && top.hasAttribute('data-sba-shell')) {
      /* 식스샵 onDestroy는 부품이 section 밖에 있을 때만 창 리스너를 정리한다. */
      if (spare && top.contains(spare)) spare.remove();
      top.remove();
    }
    if (!area && top && top.isConnected) area = top;
    if (area && area !== top) watch(area);
    /* 지킴이가 늦게 도착해 상단 칸까지 이미 없을 때도 본래 메뉴가 있는 화면만 복원한다. */
    if (!area && !parent) {
      var body = document.querySelector('#body');
      if (!body || !body.parentElement || !body.parentElement.querySelector('#bottom')) return;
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
    var h = healthy(b);
    if (h) {
      var errors = window.__bmErrorLog;
      if (errors) lastError = errors[errors.length - 1];
      seen = true; failures = 0;
      clearTimeout(timer); timer = 0;
      if (help) { help.remove(); help = null; }
      if (!text) remember();
      if (raw !== props && valid(raw)) { props = raw; saved = null; }
      sample = b; old = h.closest('.container'); path = location.pathname;
      snapshot(b, h);
      return;
    }
    layout.disconnect();
    clearTimeout(layoutTimer);
    freezeUsers();
    /* 첫 실행이 비었다가 재시도에서 성공하더라도 최초의 실패 기록은 남긴다. */
    if (b && b.querySelector('.container') && window.__bmErrorLog) note(b, lastError);
    if ((!seen && !ready) || timer || (help && help.isConnected)) return;
    if (!window.BlockMaker) {
      document.addEventListener('load', makerLoaded, true);
      emergency();
      return;
    }
    timer = setTimeout(repair, seen ? 320 : 0);
  }

  function makerLoaded() {
    if (!window.BlockMaker) return;
    document.removeEventListener('load', makerLoaded, true);
    /* 비상 메뉴가 떠 있으면 check 는 거기서 멈춘다. 늦게 온 정상 메뉴로 바꾼다. */
    if (help && help.isConnected && !timer) timer = setTimeout(repair, 0);
    else check();
  }

  function repair() {
    timer = 0;
    try { restore(); } catch (_) { emergency(); }
  }

  function restore() {
    if (!window.BlockMaker) return check();
    if (!top || (!top.isConnected && path !== location.pathname)) return;
    if (!top.isConnected && (!parent || !parent.isConnected)) return emergency();
    if (!top.isConnected) {
      var body = parent.querySelector('#body');
      if (!body) return emergency();
      var shell = top.cloneNode(false);
      shell.dataset.sbaShell = '';
      body.before(shell); watch(shell);
    }
    var b = top.querySelector(selector) || spare;
    if (healthy(b)) return check();
    if (performance.now() - last > 5000) attempts = 0;
    last = performance.now();
    if (++attempts > 3 || total >= 6) return emergency();
    if (!text) remember();
    if (!props) {
      var p = Object.assign({}, original());
      delete p.app; delete p.device; delete p.__colorTokenRef;
      props = JSON.stringify(p);
    }
    if (!valid(props) || !/^<script>\s*\(function\s*\(\)\s*\{\s*const bm = new BlockMaker\(/.test(text)) return emergency();
    if (!b) {
      b = spare = sample ? sample.cloneNode(false) : document.createElement('div');
      b.className = 'app-block'; b.dataset.blockId = id; b.dataset.sbaSpare = '';
      /* 식스샵이 새 부품을 만들면 원래 자리가 문서에서 항상 먼저 오게 둔다. */
      if (top.hasAttribute('data-sba-shell')) b.dataset.blockId += '-spare';
      top.appendChild(b);
    }
    /* 속성 변경을 처리하는 식스샵의 관찰자가 지킴이보다 늦게 기록한 오류도 회수한다. */
    if (window.__bmErrorLog) note(b, lastError);
    var errors = window.__bmErrorLog || [], before = errors[errors.length - 1];
    b.textContent = '';
    if (b.getAttribute('data-property') !== props) b.setAttribute('data-property', props);
    var script = document.createElement('script');
    script.dataset.blockId = b.dataset.blockId;
    if (nonce) script.nonce = nonce;
    /* 원본 onDestroy가 놓치는 배너·색상 관찰자는 이 실행 안에서만 추적한다.
       전역 생성자와 식스샵의 기존 부품에는 손대지 않는다. */
    var watchers = [];
    script.track = function (fn) {
      var m = new MutationObserver(fn);
      watchers.push(m);
      return m;
    };
    /* 이 테마는 빈 렌더에도 검색창과 사이드바가 있다고 가정한다. 재실행본의 두 함수에만
       검사 한 줄을 붙인다. 원본·전역 타이머·창 리스너를 바꾸지 않고 다음 정상 렌더를 받는다. */
    var code = text.slice(8, text.lastIndexOf('</script>')).replace(
      /function (setupEvent|handleResize)\(\)\s*\{/g,
      '$&\n    if (!container.querySelector("[data-logo-wrapper]")) return;'
    );
    /* 삽입한 script 안의 동기 예외는 appendChild 바깥의 catch로 잡히지 않는다. */
    script.text = '(function(MutationObserver){try{\n' + code +
      '\n}catch(_){document.currentScript.failed = true;}})(document.currentScript.track);';
    total++;
    document.body.appendChild(script);
    script.remove();
    var end = b.querySelector('disconnect-sentinel');
    if (end) end.addEventListener('dom-disconnected', function () {
      try {
        watchers.forEach(function (m) { m.disconnect(); });
        if (!b.isConnected && b.hasAttribute('data-sba-spare') && b.parentNode) b.remove();
      } catch (_) {}
    }, {capture:true, once:true});
    if (!healthy(b)) return empty(b, before, script.failed ? 'script:failed' : 'render:empty');
    check();
  }

  function emergency() {
    try { showLinks(); } catch (_) {}
  }

  function link(item) {
    var a = document.createElement('a'), url = item.link && item.link.value;
    a.textContent = item.name;
    if (url && /^(\/(?!\/)|https?:\/\/)/i.test(url)) a.href = url;
    if (item.shouldOpenInNewTab) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    return a;
  }

  function showLinks() {
    if (help && help.isConnected) return;
    var data;
    try { data = props ? JSON.parse(props) : original(); } catch (_) {}
    var menus = data && data.menus;
    if (!menus || !menus.length) menus = [
      {name:'소개', link:{value:'/cmpwyv9vbez3001un7sl62e2w'}},
      {name:'강의', id:'lesson', link:{value:'/cmpwyv9vbez2u01un64870ttq'}, childMenus:[
        {name:'강의 신청', link:{value:'/cmpwyv9vbez2u01un64870ttq'}},
        {name:'강의실', link:{value:'/cmspw5m604p5g01qjbvdv153w'}}]},
      {name:'컨설팅', link:{value:'/cmpwyv9vbez2s01unagivd0pq'}},
      {name:'블로그', link:{value:'/boards/5619'}},
      {name:'사업가 유형 테스트', link:{value:'/cmq1zi2unbif901wmfd0hfumx'}}
    ];
    help = copy ? copy.cloneNode(true) : basic(menus);
    if (copy) {
      /* 로그아웃은 식스샵 bm.do 전용이다. 연결되지 않는 조작은 복제본에 남기지 않는다. */
      help.querySelectorAll('script,[data-logout],[data-search-toggle],[data-search-panel],[data-sidebar-remove-button]').forEach(function (el) {
        var item = el.closest('.user-menu-item');
        el.remove();
        if (item && !item.firstElementChild) item.remove();
      });
      help.querySelectorAll('.cart-count').forEach(function (badge) {
        var a = badge.closest('a');
        if (a) a.dataset.sbaCnt = badge.textContent.trim() || '0';
      });
    }
    if (top && top.isConnected) top.appendChild(help);
    else if (document.body) document.body.insertBefore(help, document.body.firstChild);
    controls(help, menus, data && data.logo && data.logo.width);
  }

  /* cloneNode는 부품의 이벤트를 복사하지 않는다. 동작은 이 복제본 안에서만 연결한다. */
  function controls(root, menus, widths) {
    function find(q) { return root.querySelector(q); }
    var mega = find('[data-mega-menu]'), side = find('[data-sidebar]'), shade = find('[data-overlay]');
    var nav = find('[data-sidebar-menu-wrapper]'), primary = nav && nav.firstElementChild;
    function back() {
      if (primary && !nav.contains(primary)) { nav.textContent = ''; nav.appendChild(primary); }
    }
    function close() {
      back();
      if (mega) mega.classList.remove('visible');
      if (side) side.classList.remove('open');
      if (shade) { shade.classList.remove('open'); shade.style.zIndex = ''; }
      root.querySelectorAll('[aria-expanded]').forEach(function (e) { e.setAttribute('aria-expanded','false'); });
    }
    /* 데스크톱 원본에는 모바일 전용 줄이 없다. 화면이 좁아질 때만 같은 링크들로 조립한다. */
    function fit() {
      try {
        close();
        if (root.dataset.sbaFallback !== 'copy') return;
        var header = find('header'), c = find('.container'), mobile = narrow.matches;
        if (!header || !c) return;
        if (mobile && !find('.mobile-logo-left-wrapper')) {
          var logoNode = find('[data-logo-wrapper]'), menu = find('.mobile-menu');
          var gnbNode = find('[data-gnb-wrapper]'), userNode = find('[data-user-menu-wrapper]');
          if (!logoNode || !gnbNode || !userNode || !menu) return;
          var row = document.createElement('div');
          row.className = 'mobile-logo-left-wrapper';
          row.innerHTML = '<div class="mobile-menu-wrapper"></div>';
          var logoLink = logoNode.cloneNode(true), gnb = gnbNode.cloneNode(false), user = userNode.cloneNode(true);
          logoLink.className = 'logo-wrapper mobile-logo-position-left';
          gnb.className = 'gnb-wrapper mobile-logo-position-left';
          user.className = 'user-menu-wrapper mobile-logo-position-left';
          gnb.appendChild(menu.cloneNode(true));
          row.firstChild.append(gnb, user); row.prepend(logoLink);
          header.prepend(row);
        }
        header.classList.toggle('mobile-logo-position-left', mobile);
        if (widths) c.style.setProperty('--logo-width', (mobile ? widths.mobile : widths.desktop) + 'px');
      } catch (_) {}
    }
    root.fit = fit;
    fit();
    function openMenu(a) {
      close();
      var item = menus[a.dataset.primaryMenuIndex], list = find('.sub-menu-list');
      if (!mega || !list || !item || !item.childMenus || !item.childMenus.length) return;
      list.textContent = '';
      item.childMenus.forEach(function (child) {
        var row = document.createElement('li'), el = link(child);
        row.className = 'sub-menu-item gnb-align-left';
        if (root.dataset.sbaFallback === 'copy') el.className = 'sub-menu-link';
        row.appendChild(el); list.appendChild(row);
      });
      mega.classList.add('visible'); a.setAttribute('aria-expanded','true');
      var area = find('.mega-menu-layout'), card = find('.mega-menu-content');
      var r = a.getBoundingClientRect(), gap = parseFloat(getComputedStyle(area).paddingLeft) || 0;
      var x = r.left + r.width/2 - area.getBoundingClientRect().left - gap - card.offsetWidth/2;
      card.style.setProperty('--sba-mega-x', Math.max(0, Math.min(Math.round(x), area.clientWidth - gap*2 - card.offsetWidth))+'px');
    }
    root.querySelectorAll('[data-primary-menu-index]').forEach(function (a) {
      a.addEventListener('mouseenter', function () { openMenu(a); });
      a.addEventListener('focus', function () { openMenu(a); });
    });
    function submit() {
      var input = find('[data-sidebar-search-input]');
      if (input && input.value.trim()) location.href = '/search?query=' + encodeURIComponent(input.value.trim());
    }
    root.addEventListener('click', function (event) {
      var target = event.target, btn = target.closest('[data-sidebar-open]'), sub = target.closest('[data-sidebar-submenu-button]');
      if (btn && side) {
        close(); side.classList.add('open'); btn.setAttribute('aria-expanded','true');
        if (shade) { shade.style.zIndex = '1200'; shade.classList.add('open'); }
      } else if (target.closest('[data-overlay],[data-sidebar-close]')) close();
      else if (target.closest('[data-sidebar-search-btn]')) submit();
      else if (target.closest('[data-back-sidebar-menu]')) back();
      else if (sub && nav) {
        var item = menus.find(function (m) { return m.id === sub.dataset.menuId; });
        if (!item || !item.childMenus) return;
        nav.innerHTML = '<div class="selected-primary-menu-title"><button type="button" class="sidebar-chevron-button icon-button left" aria-label="이전으로 돌아가기" data-back-sidebar-menu></button><p class="heading3"></p></div>';
        var arrow = sub.querySelector('svg'), prev = nav.querySelector('button');
        if (arrow) prev.appendChild(arrow.cloneNode(true));
        else prev.textContent = '‹';
        nav.querySelector('p').textContent = item.name;
        item.childMenus.forEach(function (m) {
          var a = link(m); a.className = 'sidebar-menu-link';
          a.style.cssText = 'display:block;padding:7px 0 7px 30px;line-height:24px'; nav.appendChild(a);
        });
      }
    });
    root.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') close();
      if (event.key === 'Enter' && event.target.matches('[data-sidebar-search-input]')) submit();
    });
    root.addEventListener('mouseleave', function () { if (mega) mega.classList.remove('visible'); });
    root.addEventListener('focusout', function (e) { if (e.relatedTarget && !root.contains(e.relatedTarget)) close(); });
  }

  /* 정상 화면을 한 번도 받지 못했을 때만 사용한다. 식스샵의 공통 img 규칙보다 크기를 우선한다. */
  function basic(menus) {
    var root = document.createElement('div');
    root.dataset.blockId = id;
    root.dataset.sbaFallback = 'basic';
    root.className = 'sba-rescue';
    root.innerHTML = '<style>' +
      '.sba-rescue{position:relative;background:#f2f0eb;color:#1a1a17;font:500 15px/24px var(--font-family-body,sans-serif)}' +
      '.sba-rescue :is(a,button){font:inherit;color:inherit;text-decoration:none;cursor:pointer;border:0;background:none;padding:0}' +
      '.sba-rescue :is(a,button):hover{color:#006241}.sba-rescue header{margin:auto;max-width:1360px;box-sizing:border-box;height:83.328125px;padding:0 22.5px;display:flex;align-items:center}' +
      '.sba-rescue [data-logo-wrapper]{display:flex;width:160px;height:100%;align-items:center;margin-right:37.5px}' +
      '.sba-rescue [data-logo-wrapper] img{display:block;width:160px!important;height:53.333px!important;max-width:100%!important;object-fit:contain}' +
      '.sba-rescue .sba-gnb{display:flex;gap:15px;white-space:nowrap}.sba-rescue .sba-login{display:flex;margin-left:auto;margin-right:15px}' +
      '.sba-rescue [data-sidebar-open],.sba-rescue [data-mega-menu],.sba-rescue [data-sidebar],.sba-rescue [data-overlay]{display:none}' +
      '.sba-rescue [data-mega-menu].visible{display:block;position:absolute;top:100%;left:0;right:0;padding-top:8px;z-index:410}' +
      '.sba-rescue .mega-menu-content{width:216px;margin-left:var(--sba-mega-x);background:white;padding:12px 18px;border-radius:16px;box-shadow:0 12px 28px #0a20181a}' +
      '.sba-rescue .sub-menu-list{list-style:none;padding:0;margin:0}.sba-rescue .sub-menu-list a{display:block;padding:8px;border-radius:8px}.sba-rescue .sub-menu-list a:hover{background:#e4f1eb}' +
      '@media(max-width:1023px){.sba-rescue header{padding:0 15px;height:62.5px}.sba-rescue [data-logo-wrapper]{width:120px;margin-right:0}' +
      '.sba-rescue [data-logo-wrapper] img{width:120px!important;height:40px!important}.sba-rescue .sba-gnb,.sba-rescue [data-mega-menu].visible{display:none}' +
      '.sba-rescue [data-sidebar-open]{display:flex;align-items:center;justify-content:end;width:33.75px;height:45px}' +
      '.sba-rescue [data-sidebar].open{display:block;position:fixed;z-index:1210;inset:15px;margin:auto;max-width:767px;overflow:auto;padding:15px;background:#f2f0eb}' +
      '.sba-rescue [data-overlay].open{display:block;position:fixed;inset:0;background:#0a20183d}' +
      '.sba-rescue [data-sidebar-close]{display:block;margin:0 0 10px auto;width:40px;font-size:24px}' +
      '.sba-rescue .selected-primary-menu-title{display:flex;gap:10px;align-items:center;margin:10px 0;font-size:20px;font-weight:700}.sba-rescue .selected-primary-menu-title button{width:20px;font-size:24px}' +
      '.sba-rescue [data-sidebar] form,.sba-rescue .sba-line{display:flex;align-items:center;gap:10px;padding:9px 0}' +
      '.sba-rescue [data-sidebar] input{min-width:0;flex:1;padding:10px 14px;border:none;border-radius:14px;font:inherit;background:#e8e6e1}.sba-rescue .sba-line button{margin-left:auto;width:44px;font-size:22px}}' +
      '</style><header class="global-header"><a href="/" data-logo-wrapper><img alt="스몰브랜드설계자"></a>' +
      '<nav class="sba-gnb" aria-label="주 메뉴"></nav><a class="sba-login" href="/auth/login" aria-label="로그인"><svg width="22.5" height="22.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M14.75 2a.75.75 0 0 0 0 1.5h3.5a2.25 2.25 0 0 1 2.25 2.25v12.5a2.25 2.25 0 0 1-2.25 2.25h-3.5a.75.75 0 0 0 0 1.5h3.5A3.75 3.75 0 0 0 22 18.25V5.75A3.75 3.75 0 0 0 18.25 2h-3.5ZM9.704 6.47a.75.75 0 0 1 1.06 0l4.293 4.293a1.75 1.75 0 0 1 0 2.474l-4.292 4.293a.75.75 0 1 1-1.061-1.06l3.72-3.72H2.75a.75.75 0 0 1 0-1.5h10.675l-3.72-3.72a.75.75 0 0 1 0-1.06Z"/></svg></a>' +
      '<a class="icon-button user-menu-icon" href="/cart" aria-label="장바구니"></a><button type="button" data-sidebar-open aria-label="메뉴 열기"><svg width="22.5" height="22.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M2.5 6a.75.75 0 0 1 .75-.75h17.5a.75.75 0 0 1 0 1.5H3.25A.75.75 0 0 1 2.5 6Zm0 6a.75.75 0 0 1 .75-.75h17.5a.75.75 0 0 1 0 1.5H3.25A.75.75 0 0 1 2.5 12Zm.75 5.25a.75.75 0 0 0 0 1.5h17.5a.75.75 0 0 0 0-1.5H3.25Z"/></svg></button></header>' +
      '<div data-mega-menu><div class="mega-menu-layout"><div class="mega-menu-content"><ul class="sub-menu-list"></ul></div></div></div>' +
      '<div data-overlay></div><div data-sidebar><button type="button" data-sidebar-close aria-label="메뉴 닫기">×</button>' +
      '<form action="/search"><input data-sidebar-search-input name="query" placeholder="검색어를 입력해주세요" aria-label="검색어"><button>검색</button></form>' +
      '<nav data-sidebar-menu-wrapper><div></div></nav></div>';
    root.querySelector('img').src = logo || 'https://cdn.sixshop.io/sf-gateway/public/stores/sba01/themes/%EA%B0%80%EB%A1%9C-%EB%A1%9C%EA%B3%A01_1780649646004.png';
    menus.forEach(function (m, i) {
      var a = link(m), row = document.createElement('div');
      a.dataset.primaryMenuIndex = i;
      root.querySelector('.sba-gnb').appendChild(a);
      row.className = 'sba-line'; row.appendChild(link(m));
      if (m.childMenus && m.childMenus.length) {
        var btn = document.createElement('button');
        btn.type = 'button'; btn.dataset.sidebarSubmenuButton = ''; btn.dataset.menuId = m.id;
        btn.setAttribute('aria-label',m.name+' 펼치기'); btn.textContent = '›'; row.appendChild(btn);
      }
      root.querySelector('[data-sidebar-menu-wrapper] div').appendChild(row);
    });
    return root;
  }

  function onNarrow() {
    try { if (help && help.isConnected && help.fit) help.fit(); } catch (_) {}
  }
  if (typeof narrow.addEventListener === 'function') narrow.addEventListener('change', onNarrow);
  else if (typeof narrow.addListener === 'function') narrow.addListener(onNarrow);

  function loaded() {
    /* load 뒤 늦게 붙는 메뉴 스크립트까지 기다린다. 정상 메뉴를 보면 즉시 평소 기준으로 전환한다. */
    if (!seen) setTimeout(function () { ready = true; if (!seen) check(); }, 9000);
  }

  function start() {
    check();
    if (!top) {
      var mount = document.querySelector('#body') || document.querySelector('#__next');
      if (mount && mount.parentNode) observer.observe(mount.parentNode, {childList:true, subtree:mount.id !== 'body'});
    }
    if (document.readyState === 'complete') loaded();
    else window.addEventListener('load', loaded, {once:true});
    window.addEventListener('pageshow', check);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true});
  else start();
})();
