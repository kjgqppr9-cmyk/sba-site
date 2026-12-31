/* 스몰브랜드설계자 소개 · 블록의 기존 본문과 링크를 그대로 사용한다. */
window.__sbaAboutRun = function(bm){
  var beat=4.6, period=beat*4;
  var motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  var active=null, bound=null;
  function canvas(cv, anchor, first){
    var ctx=cv.getContext('2d');
    if(!ctx) return null;
    var W=0,H=0,dpr=1,mT=0,mS=0,pT=0,pS=0;
    var qs=/[?&]t=(\d+(?:\.\d+)?)/.exec(location.search||''), tOff=qs?parseFloat(qs[1]):0;   /* 확인용: ?t=초 로 장면을 앞당겨 본다 */
    function size(){
      var width=cv.clientWidth, height=cv.clientHeight, ratio=Math.min(2,window.devicePixelRatio||1);
      if(W===width && H===height && dpr===ratio) return;
      W=width; H=height; dpr=ratio;
      cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr);
    }
    var GOLD='217,174,75', GOLD2='243,216,137', MINT='127,224,190', PAPER='255,246,220', PERIOD=period;
    var motes=[]; for(var i=0;first && i<38;i++) motes.push({x:Math.random(), y:Math.random(), r:.6+Math.random()*1.6, s:.012+Math.random()*.02, ph:Math.random()*6.28});
    function shapeFor(k){ var a=[]; for(var i=0;i<6;i++){ a.push(0.42+0.5*(0.5+0.5*Math.sin(k*3.7+i*2.1+Math.cos(k*1.3+i)))); } return a; }
    function ease(x){ return x<=0?0:x>=1?1:x*x*(3-2*x); }
    function seg(t,a,b){ return ease((t-a)/(b-a)); }
    function hexPt(cx,cy,R,rot,i){ var a=rot+i*Math.PI/3; return [cx+Math.cos(a)*R, cy+Math.sin(a)*R]; }
    function glow(col,w,a){ if(a<=0.01) return; ctx.save(); ctx.lineCap='round'; ctx.lineJoin='round'; ctx.lineWidth=w+14; ctx.strokeStyle='rgba('+col+','+(a*0.07).toFixed(3)+')'; ctx.stroke(); ctx.lineWidth=w+6; ctx.strokeStyle='rgba('+col+','+(a*0.18).toFixed(3)+')'; ctx.stroke(); ctx.restore(); }
    function flare(x,y,r,rot,al){ if(al<=0.02) return; ctx.save(); ctx.translate(x,y); ctx.rotate(rot); ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=Math.min(1,al*ctx.globalAlpha);
      /* 그라데이션 없이: 갈래는 안쪽→바깥쪽 7조각을 점점 옅은 단색으로, 핵은 동심원 5겹 (웨일 GPU 캔버스 호환) */
      ctx.lineCap='round';
      for(var k=0;k<6;k++){ var L=r*(0.5+0.5*Math.abs(Math.sin(k*2.1+rot*2.0+x*0.01))), w=(k%2?0.9:1.7), N=7;
        for(var q=0;q<N;q++){ var f0=q/N, f1=(q+1)/N, a=0.95*Math.pow(1-f0,1.5), c=(q<2)?'255,242,205':'243,216,137';
          ctx.strokeStyle='rgba('+c+','+a.toFixed(3)+')'; ctx.lineWidth=w; ctx.beginPath(); ctx.moveTo(L*f0,0); ctx.lineTo(L*f1,0); ctx.stroke(); }
        ctx.rotate(Math.PI/3); }
      var cr=r*.34, ring=[[1,'243,216,137',.10],[.72,'243,216,137',.18],[.48,'243,216,137',.32],[.26,'255,250,236',.6],[.12,'255,250,236',1]];
      for(var m=0;m<ring.length;m++){ ctx.fillStyle='rgba('+ring[m][1]+','+ring[m][2]+')'; ctx.beginPath(); ctx.arc(0,0,cr*ring[m][0],0,6.2832); ctx.fill(); }
      ctx.restore(); }
    function hex(cx,cy,R,rot){ ctx.beginPath(); for(var k=0;k<6;k++){ var a=rot+k*Math.PI/3, x=cx+Math.cos(a)*R, y=cy+Math.sin(a)*R; if(k) ctx.lineTo(x,y); else ctx.moveTo(x,y); } ctx.closePath(); }
    /* 컴퍼스와 여섯 변, 안쪽 진단 도형, 치수선은 처음의 순서로 그린다. */
    function draw(tt){
      var loop=Math.floor(tt/PERIOD), t=tt-loop*PERIOD, i, x, y;
      pT+=(mT-pT)*0.06; pS+=(mS-pS)*0.06;
      ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,W,H);
      var cx=anchor.x+pT*12, cy=anchor.y+pS*9, R=anchor.r;
      var rot=-Math.PI/2+loop*0.36+(t/PERIOD)*0.05;
      // 컴퍼스가 비어 있는 동안에도 다음 선이 시작되는 자리를 표시한다.
      ctx.lineWidth=1;ctx.strokeStyle='rgba('+GOLD2+',.22)';
      hex(cx,cy,R,rot);ctx.stroke();
      var gap=(rot+Math.PI/2)%(Math.PI/3)-Math.PI/6;
      ctx.beginPath();ctx.moveTo(cx,cy+R*Math.cos(Math.PI/6)/Math.cos(gap));ctx.lineTo(anchor.x,anchor.y+R);ctx.stroke();
      var fade=1-seg(t,PERIOD-1.6,PERIOD); ctx.globalAlpha=fade;
      /* 컴퍼스 원 */
      var pC=seg(t,0.2,2.4);
      if(pC>0){ ctx.setLineDash([4,6]); ctx.strokeStyle='rgba('+GOLD2+',0.38)'; ctx.lineWidth=1; ctx.beginPath(); ctx.arc(cx,cy,R,rot,rot+pC*Math.PI*2); ctx.stroke(); ctx.setLineDash([]);
        if(pC<1){ var pa=rot+pC*Math.PI*2, ex0=cx+Math.cos(pa)*R, ey0=cy+Math.sin(pa)*R; ctx.strokeStyle='rgba('+GOLD2+',0.55)'; ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(ex0,ey0); ctx.stroke(); flare(ex0,ey0,22,t*2,0.9); }
        ctx.fillStyle='rgba('+PAPER+',0.9)'; ctx.beginPath(); ctx.arc(cx,cy,2.2,0,6.283); ctx.fill(); }
      /* 육각형 여섯 변 */
      var pts=[]; for(i=0;i<6;i++) pts.push(hexPt(cx,cy,R,rot,i));
      ctx.lineJoin='round'; ctx.lineCap='round';
      for(i=0;i<6;i++){ var p=seg(t,2.4+i*0.6,3.0+i*0.6); if(p<=0) break; var A=pts[i], B=pts[(i+1)%6], ex=A[0]+(B[0]-A[0])*p, ey=A[1]+(B[1]-A[1])*p;
        ctx.strokeStyle='rgba('+GOLD2+',0.95)'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(A[0],A[1]); ctx.lineTo(ex,ey); glow(GOLD2,2,0.8); ctx.stroke();
        if(p<1) flare(ex,ey,26,t*3,1); }
      /* 꼭짓점 십자 표시 */
      for(i=0;i<6;i++){ var pv=seg(t,3.0+i*0.6,3.4+i*0.6); if(pv<=0) continue; var sc=1+0.6*(1-pv), vx=pts[i][0], vy=pts[i][1]; ctx.strokeStyle='rgba('+PAPER+',0.85)'; ctx.lineWidth=1;
        ctx.beginPath(); ctx.arc(vx,vy,5*sc,0,6.283); ctx.stroke(); var c=9*sc;
        ctx.beginPath(); ctx.moveTo(vx-c,vy); ctx.lineTo(vx-c*0.45,vy); ctx.moveTo(vx+c*0.45,vy); ctx.lineTo(vx+c,vy); ctx.moveTo(vx,vy-c); ctx.lineTo(vx,vy-c*0.45); ctx.moveTo(vx,vy+c*0.45); ctx.lineTo(vx,vy+c); ctx.stroke(); }
      /* 중심축 여섯 + 안쪽 점선 육각형 */
      for(i=0;i<6;i++){ var px=seg(t,6.0+i*0.18,6.7+i*0.18); if(px<=0) break; ctx.strokeStyle='rgba('+MINT+',0.35)'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(cx+(pts[i][0]-cx)*px, cy+(pts[i][1]-cy)*px); ctx.stroke(); }
      var pIn=seg(t,6.6,7.6); if(pIn>0){ ctx.setLineDash([3,5]); ctx.strokeStyle='rgba('+GOLD+','+(0.3*pIn)+')'; ctx.lineWidth=1; var fr=[0.667,0.333]; for(var f=0;f<2;f++){ ctx.beginPath(); for(i=0;i<6;i++){ var q=hexPt(cx,cy,R*fr[f],rot,i); if(i) ctx.lineTo(q[0],q[1]); else ctx.moveTo(q[0],q[1]); } ctx.closePath(); ctx.stroke(); } ctx.setLineDash([]); }
      /* 진단 다각형 */
      var sh=shapeFor(loop), pD=seg(t,7.6,10.2);
      if(pD>0){ var total=6*pD, q0=hexPt(cx,cy,R*sh[0],rot,0), last=q0; ctx.strokeStyle='rgba('+GOLD2+',1)'; ctx.lineWidth=2.4; ctx.beginPath(); ctx.moveTo(q0[0],q0[1]);
        for(i=1;i<=6;i++){ var ff=Math.min(1,Math.max(0,total-(i-1))); if(ff<=0) break; var qa=hexPt(cx,cy,R*sh[(i-1)%6],rot,(i-1)%6), qb=hexPt(cx,cy,R*sh[i%6],rot,i%6); last=[qa[0]+(qb[0]-qa[0])*ff, qa[1]+(qb[1]-qa[1])*ff]; ctx.lineTo(last[0],last[1]); }
        glow(GOLD2,2.4,0.9); ctx.stroke(); if(pD<1) flare(last[0],last[1],30,t*3,1);
        var pF=seg(t,10.0,11.0); if(pF>0){ ctx.fillStyle='rgba('+GOLD+','+(0.16*pF)+')'; ctx.beginPath(); for(i=0;i<6;i++){ var qq=hexPt(cx,cy,R*sh[i],rot,i); if(i) ctx.lineTo(qq[0],qq[1]); else ctx.moveTo(qq[0],qq[1]); } ctx.closePath(); ctx.fill(); } }
      /* 치수 눈금 (한 변 바깥) */
      var pM=seg(t,10.6,11.8);
      if(pM>0){ var A2=pts[1], B2=pts[2], nx=(A2[0]+B2[0])/2-cx, ny=(A2[1]+B2[1])/2-cy, nl=Math.hypot(nx,ny)||1; nx/=nl; ny/=nl; var off=22, ax=A2[0]+nx*off, ay=A2[1]+ny*off, bx=B2[0]+nx*off, by=B2[1]+ny*off;
        ctx.strokeStyle='rgba('+PAPER+',0.7)'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(ax,ay); ctx.lineTo(ax+(bx-ax)*pM, ay+(by-ay)*pM); ctx.stroke();
        var tx=-ny, ty=nx; for(var k=0;k<=6;k++){ var fk=k/6; if(fk>pM) break; var kx=ax+(bx-ax)*fk, ky=ay+(by-ay)*fk, L=(k%6===0)?7:4; ctx.beginPath(); ctx.moveTo(kx-tx*L,ky-ty*L); ctx.lineTo(kx+tx*L,ky+ty*L); ctx.stroke(); } }
      /* 완성 후 숨쉬기 + 꼭짓점을 도는 반짝임 */
      var pH=seg(t,11.0,12.0);
      if(pH>0){ var br=0.5+0.5*Math.sin(tt*Math.PI*2/beat); ctx.strokeStyle='rgba('+GOLD2+','+(0.32*pH*(0.5+0.5*br))+')'; ctx.lineWidth=6; ctx.beginPath(); for(i=0;i<6;i++){ if(i) ctx.lineTo(pts[i][0],pts[i][1]); else ctx.moveTo(pts[i][0],pts[i][1]); } ctx.closePath(); glow(GOLD2,6,0.6*pH*(0.5+0.5*br)); ctx.stroke();
        var vi=Math.floor((t*0.8)%6); flare(pts[vi][0],pts[vi][1],26+8*br,t,0.9*pH); }
      ctx.globalAlpha=1;
      /* 금가루 */
      for(var m=0;m<motes.length;m++){ var o=motes[m], yy=((o.y-tt*o.s)%1+1)%1, xx=o.x*W+Math.sin(tt*0.5+o.ph)*10, al=0.1+0.20*(0.5+0.5*Math.sin(tt*1.3+o.ph)); if(yy*H>H-185) continue; ctx.fillStyle='rgba('+GOLD2+','+al.toFixed(3)+')'; ctx.beginPath(); ctx.arc(xx,yy*H,o.r,0,6.283); ctx.fill(); }
    }
    /* 마지막 외곽선은 도면과 맞물린 채 숨을 쉰다. 안쪽 선 두 겹만 천천히 돈다. */
    function finish(t){
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
      var cx=anchor.x,cy=anchor.y,R=anchor.r,angle=-Math.PI/2;
      function vertex(n){
        var dy=Math.sin(angle+n*Math.PI/3);
        return [cx+Math.cos(angle+n*Math.PI/3)*R,cy+dy*R+Math.sign(dy)*anchor.extra];
      }
      var pulse=.5-.5*Math.cos(t*Math.PI*2/beat);
      for(var j=0;j<3;j++){
        var Rj=R*(1-j*.115), rot=angle+(j? t*(j===1 ? .031:-.027)+j*.035:0);
        var a=j===0 ? .72+.23*pulse : .31-.07*j;
        ctx.save();ctx.strokeStyle='rgba('+GOLD2+','+a+')';ctx.lineWidth=j===0?1.6:1;
        if(!j){
          ctx.beginPath();
          for(var m=0;m<6;m++){
            var point=vertex(m);
            if(m) ctx.lineTo(point[0],point[1]);else ctx.moveTo(point[0],point[1]);
          }
          ctx.closePath();
        }else hex(cx,cy,Rj,rot);
        glow(GOLD2,ctx.lineWidth,a*.7);ctx.stroke();ctx.restore();
        for(var k=0;k<6;k++){
          var v=rot+k*Math.PI/3;
          var star=j ? [cx+Math.cos(v)*Rj,cy+Math.sin(v)*Rj] : vertex(k);
          flare(star[0],star[1],j?7:16+pulse*6,t*.18+k,j ? .21:.62);
        }
      }
      var u=t/(beat*3)%1, n=Math.floor(u*6), f=u*6-n, start=vertex(n), end=vertex(n+1);
      var px=start[0]+(end[0]-start[0])*f, py=start[1]+(end[1]-start[1])*f;
      flare(px,py,35,t*.65,.98);
    }
    return {
      size:size,
      pointer:function(x,y){ mT=x; mS=y; },
      render:function(t,still){
        if(!W || !H) return;
        if(still) pT=pS=mT=mS=0;
        if(first) draw(still?12.5:t+tOff); else finish(still?3.3:t);
      }
    };
  }
  /* 도면의 기준점은 고정하고, 움직이는 부분의 경계만 따라간다. */
  function drawing(root){
    var sheet = document.createElement('div');
    sheet.className = 'abx-sheet';
    sheet.setAttribute('aria-hidden','true');
    sheet.innerHTML = '<div class="morning"></div><div class="evening"></div><div class="gridlines"></div>' +
      '<svg class="tracing" xmlns="http://www.w3.org/2000/svg" focusable="false"></svg><i class="nib"></i>';
    root.prepend(sheet);
    var svg = sheet.querySelector('svg'), nib = sheet.lastElementChild, route = [], current = false;
    var first = {}, last = {}, slope = 1 / Math.sqrt(3);
    // 원래 경로는 빛의 속도 계산에만 쓰고, 도면에는 상자 밖의 선분만 보낸다.
    var layers=[], holes=[], blocks=[];
    function cut(line){
      var result='', connected=false;
      for(var i=1;i<line.length;i++){
        var a=line[i-1], b=line[i], dx=b[0]-a[0], dy=b[1]-a[1], gaps=[];
        if(!dx && !dy) continue;
        for(var j=0;j<holes.length;j++){
          var r=holes[j];
          if(Math.max(a[1],b[1])<r.top || Math.min(a[1],b[1])>r.bottom ||
             Math.max(a[0],b[0])<r.left || Math.min(a[0],b[0])>r.right) continue;
          var u=dx>0?r.left:r.right, v=dy>0?r.top:r.bottom;
          var enter=Math.max(0,dx?(u-a[0])/dx:0,dy?(v-a[1])/dy:0);
          var leave=Math.min(1,dx?((dx>0?r.right:r.left)-a[0])/dx:1,dy?((dy>0?r.bottom:r.top)-a[1])/dy:1);
          if(enter<leave) gaps.push([enter,leave]);
        }
        // 같은 구간에 사진과 글이 겹쳐도 한 번만 건너뛴다.
        gaps.sort(function(p,q){return p[0]-q[0];});
        var from=0;
        for(var k=0;k<=gaps.length;k++){
          var to=k<gaps.length?gaps[k][0]:1;
          if(to>from){
            if(!connected) result+='M'+pt(a[0]+from*dx,a[1]+from*dy);
            result+='L'+pt(a[0]+to*dx,a[1]+to*dy);
            connected=true;
          }
          if(k<gaps.length){ from=Math.max(from,gaps[k][1]);connected=false; }
        }
      }
      return result;
    }
    function pt(a,b){ return [Math.round(a*10)/10,Math.round(b*10)/10]; }
    function protect(){
      holes=[]; blocks=[];
      var base=root.getBoundingClientRect(), range=document.createRange();
      root.querySelectorAll('.ah-txt,.ah-fig,[data-rv],.flow .ar').forEach(function(el){
        var pos=box(el);
        if(el.matches('.gl,.fc,.quote,.facts,.act,.path-say,.ah-txt,.ah-fig')){
          var face=el.querySelector('.front,.fig img');
          if(el.matches('.fig') && face){
            // 사진이 기울어져 있으면 최종 위치에서도 모서리가 부모 밖으로 나온다.
            var frame=el.getBoundingClientRect(), photo=face.getBoundingClientRect();
            var dx=(photo.width-frame.width)/2, dy=(photo.height-frame.height)/2;
            pos.x-=dx;pos.end+=dx;pos.y-=dy;pos.bottom+=dy;
          }
          var area={left:pos.x-2,right:pos.end+2,top:pos.y-2,bottom:pos.bottom+2};
          holes.push(area);
          blocks.push({el:el,area:area,pos:pos,face:face,flip:el.matches('.fc')});
          return;
        }
        // 제목의 긴 행 전체를 막지 않고 실제 글줄과 떠오르는 범위만 비워 둔다.
        var dy=el.getBoundingClientRect().top-base.top-pos.y;
        range.selectNodeContents(el);
        Array.from(range.getClientRects()).forEach(function(r){
          if(!r.width || !r.height) return;
          holes.push({left:r.left-base.left-3,right:r.right-base.left+3,
            top:r.top-base.top-dy-3,bottom:r.bottom-base.top-dy+29});
        });
      });
    }
    function trim(seen,moving,refresh){
      var base, changed=refresh, again=false;
      blocks.forEach(function(item){
        var el=item.el, live=seen.has(el) && (moving.has(el) || item.flip);
        if(!refresh && !live) return;
        if(live) again=true;
        if(!base) base=root.getBoundingClientRect();
        // 도착할 자리와 기울어진 사진·뒤집히는 카드의 현재 외곽을 함께 비운다.
        var r=(item.face || el).getBoundingClientRect(), pos=item.pos, area=item.area;
        var top=Math.min(pos.y,r.top-base.top)-2, bottom=Math.max(pos.bottom,r.bottom-base.top)+2;
        var left=Math.min(pos.x,r.left-base.left)-2, right=Math.max(pos.end,r.right-base.left)+2;
        if(area.top===top && area.bottom===bottom && area.left===left && area.right===right) return;
        area.top=top;area.bottom=bottom;area.left=left;area.right=right;
        changed=true;
      });
      if(changed){
        layers.forEach(function(layer){
          var d=layer.lines.map(cut).join('');
          if(layer.d!==d){ layer.el.setAttribute('d',d);layer.d=d; }
        });
      }
      return again;
    }
    function box(sel){
      var el = typeof sel==='string'?root.querySelector(sel):sel, x = 0, y = 0, w = el.offsetWidth, h = el.offsetHeight;
      for(var e = el; e && e !== root; e = e.offsetParent){ x += e.offsetLeft; y += e.offsetTop; }
      return {x:x, y:y, w:w, h:h, mid:x+w/2, center:y+h/2, end:x+w, bottom:y+h};
    }
    function layout(){
      var w = root.clientWidth, h = root.offsetHeight, x = w/2, phone = w < 768, stack = w < 1200;
      if(!w || !h || getComputedStyle(sheet).position!=='absolute') return;   // 모양 파일이 아직 없으면 도면이 본문을 밀어낸다
      var hero = box('.ah'), portrait = box('.ah-fig'), stats = box('.stats'), label = box('.stat-h');
      var work = box('.abx-path .head'), cards = box('.why'), say = box('.path-say');
      var vow = box('.vows'), sample = box('.hexcard'), dark = box('.abx-dark'), heading = box('.abx-dark .head');
      var flow = box('.flow'), face = box('.abx-here .fig'), end = box('.abx-cta');
      first.x = phone ? x : portrait.x + portrait.w * (w<1100 ? .447:.36);
      first.y = phone ? portrait.center : portrait.center + 24;
      first.r = phone ? Math.min(w*.532, portrait.h*.623) : Math.min(hero.h*.438,portrait.w*1.04,w*.308);
      last.x = x; last.y = end.h/2; last.r = Math.min((w-22)/Math.sqrt(3),end.h*.461);
      last.extra = Math.max(0,end.h*.461-last.r);
      function set(k,n){ sheet.style.setProperty(k,n+'px'); }
      set('--rise',hero.h); set('--sun-x',first.x); set('--set',dark.y);
      var stroke = [], marks = [], guides = [], fine = [];
      function pen(a,b){ stroke.push(pt(a,b)); }
      function hex(a,b,r){
        var vs=[];
        for(var k=0;k<6;k++){ var n=k*Math.PI/3; vs.push(pt(a+r*Math.sin(n),b-r*Math.cos(n))); }
        vs.push(vs[0]);return vs;
      }
      function joint(a,b,r){
        marks.push(hex(a,b,r),hex(a,b,r*.45));
        var t=r+6;
        fine.push([pt(a-t,b),pt(a-r+1,b)],[pt(a+r-1,b),pt(a+t,b)]);
      }
      function leg(a,b,c,d){
        var mx = (a+c)/2, my = (b+d)/2, dx = c-a, dy = d-b, len = Math.hypot(dx,dy);
        if(len<48) return;
        var ox = -dy/len, oy = dx/len;
        for(var i=-3;i<=3;i++){
          var s = i===0 ? 7 : 3, u = mx+dx/len*i*6, v = my+dy/len*i*6;
          fine.push([pt(u+ox*4,v+oy*4),pt(u+ox*(4+s),v+oy*(4+s))]);
        }
      }
      /* 컴퍼스 아래의 기준점 → 숫자 카드 → ‘왜 설계인가’를 감싼 육각형의 두 어깨. */
      var head = first.y+first.r, edge = x+stats.w*(phone ? .465:.37);
      var hinge = Math.min(label.y-22,Math.max(head+40,hero.h+34));
      pen(first.x,head); pen(first.x,Math.max(head,hinge-Math.abs(edge-first.x)*slope)); pen(edge,hinge);
      joint(first.x,head,6); joint(edge,hinge,5);
      var r = w<=365 ? (w-24)/Math.sqrt(3) : Math.min(phone?w*.509:294,cards.w*.563);
      var crown = work.y-(phone?84:112);
      var shoulder = r*.866, bend = crown+r*.5, right = x+shoulder;
      pen(edge,stats.center); pen(x+stats.w*.13,stats.bottom-10); pen(x,Math.min(stats.bottom+68,crown-15)); pen(x,crown); pen(x-shoulder,bend);
      var foot = Math.min(shoulder,cards.w/2-33), drop=cards.y+12-(shoulder-foot)*slope;
      marks.push([pt(x,crown),pt(right,bend),pt(right,drop),pt(x+foot,cards.y+12)]);
      joint(x,crown,7); leg(x,crown,right,bend);
      var below = cards.bottom+24, left = phone?11:Math.max(16,x-391);
      var dock = stack?x:cards.x+cards.w*.16;
      pen(x-shoulder,drop);
      if(foot!==shoulder) pen(x-foot,cards.y+12);
      pen(dock,cards.center);
      pen(dock,cards.bottom-32); pen(left,below); pen(left,say.bottom+20);
      var start = say.bottom+(phone?58:78), lane = phone?vow.end-19:sample.mid;
      var bridge = lane-48;
      pen(left+Math.min(72,(lane-left)*.23),start-10);
      pen(bridge,start+12); pen(lane,start+40);
      joint(bridge,start+12,5); joint(left,say.bottom+20,4);
      if(!phone) guides.push([pt(bridge,start+12),pt(vow.end-20,start+67),pt(vow.end-20,vow.bottom-22)]);
      /* 약속과 여섯 축을 지난 선이 저녁의 첫 점에서 꺾이고 세 단계를 비춘다. */
      var exit = sample.bottom+18, mid = dark.y+(phone?8:0);
      pen(lane,exit);
      var side = Math.min(w-11,x+Math.min(flow.w*.5+58,569));
      pen(side,mid); pen(side,heading.bottom+32);
      joint(side,mid,6);
      var column = w<=1024, hub = column?flow.x+35:x-flow.w*.34;
      pen(flow.end-35,flow.y+46);
      if(column){
        pen(hub,flow.y+96);pen(hub,flow.bottom-48);
      }else{
        pen(flow.end-52,flow.bottom-25);pen(hub,flow.bottom-17);
      }
      pen(hub,flow.bottom+18);
      var elbow = flow.bottom+Math.min(92,(face.y-flow.bottom)*.5);
      pen(face.mid,elbow); joint(face.mid,elbow,6);
      /* 왼쪽 인물 사진 아래에서 출발한 마지막 선이 진단 육각형의 맨 위에 맞닿는다. */
      var toe = face.bottom+23, cap = end.y+last.y-last.r-last.extra;
      pen(face.mid,toe);
      if(phone){
        var gutter = 10;
        pen(gutter,toe+7); pen(gutter,cap-57); pen(x,cap-12);
      }else{
        var tail = Math.min(cap-25,toe+Math.abs(x-face.mid)*slope);
        pen(x,tail); leg(face.mid,toe,x,tail);
      }
      pen(x,cap); joint(x,cap,8);
      route=stroke;
      // 가로로 긴 선에서도 펜 끝이 순간 이동하지 않게 스크롤 거리를 나눈다.
      for(var i=0;i<route.length;i++){
        var p=route[i], prev=route[i-1], next=route[i+1];
        var shift=prev && next ? Math.min(54,Math.abs(next[0]-p[0])*.13,(p[1]-prev[1])*.44) : 0;
        p.push(p[1]-shift);
      }
      var ink = '#b18029', gold = '#f3d889';
      function stop(y,col,op){ return '<stop offset="'+Math.max(0,Math.min(1,y/h))+'" stop-color="'+col+'" stop-opacity="'+op+'"/>'; }
      var grad = stop(0,gold,.86)+stop(hero.h-40,gold,.9)+stop(hero.h+40,ink,.56)+stop(dark.y-60,ink,.52)+stop(dark.y+56,gold,.65)+stop(h,gold,.85);
      svg.setAttribute('viewBox','0 0 '+w+' '+h);
      svg.innerHTML='<defs><linearGradient id="abxThread" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="'+h+'">'+grad+'</linearGradient></defs>'+
        '<g stroke="url(#abxThread)"><path stroke-width="1.1"/>'+
        '<path opacity=".48" stroke-width=".8" stroke-dasharray="3 6"/>'+
        '<path stroke-width="1.2"/><path stroke-width=".85"/></g>';
      var paths=svg.querySelectorAll('path');
      layers=[[stroke],guides,marks,fine].map(function(lines,i){return {lines:lines,el:paths[i]};});
      protect();
      root.classList.add('drawn');
    }
    function track(y){
      var v = route.length > 0 && y>route[0][1] && y<route[route.length-1][1];
      if(!v){ if(current) nib.style.opacity='0';current=false;return; }
      current=true;
      for(var i=1;i<route.length;i++){
        var a=route[i-1], b=route[i];
        if(b[2]<y) continue;
        var t=(y-a[2])/Math.max(.01,b[2]-a[2]);
        var x=a[0]+t*(b[0]-a[0]), z=a[1]+t*(b[1]-a[1]), dist=50;
        for(var j=0;j<holes.length;j++){
          var r=holes[j];
          dist=Math.min(dist,Math.max(r.left-x,x-r.right,r.top-z,z-r.bottom));
        }
        // 선 위의 위치는 유지한다. 빛의 끝이 닿기 전에 다 사라지고, 반대편에서 서서히 켜진다.
        var f=Math.max(0,Math.min(1,(dist-24)/26));
        nib.style.opacity=(f*f*(3-2*f)).toFixed(3);
        if(f) nib.style.transform='translate3d('+x.toFixed(1)+'px,'+z.toFixed(1)+'px,0)';
        break;
      }
    }
    return {layout:layout,track:track,trim:trim,first:first,last:last};
  }
  function mount(root){
    if(root.__abxClose) root.__abxClose();
    root.__abxClose=close;
    var clean=[], gone=false, raf=0, layout=true, scroll=true, still=motion.matches;
    var plan=drawing(root), countTime=0, lastTime=0, finished=false;
    var step=1000/60, due=0;
    var hero=root.querySelector('.ah'), cta=root.querySelector('.abx-cta');
    var first=canvas(hero.querySelector('.ah-gl'),plan.first,true);
    var last=canvas(cta.querySelector('.cta-hex'),plan.last,false);
    var clocks=[{el:hero,paint:first,time:0},{el:cta,paint:last,time:0}];
    var num=root.querySelector('.abx-num'), stats=num.querySelector('.stats');
    var cards=Array.from(stats.querySelectorAll('.stat'));
    var header=null, ro, moving=new Set(), edges=true;
    function bindHeader(){
      var top=document.querySelector('section.global-top') || document.querySelector('header.global-header');
      if(top===header) return;
      if(ro && header) ro.unobserve(header);
      header=top;
      if(ro && header) ro.observe(header);
      resize();
    }
    var seen=new Set(), order=new Map();
    function on(el,type,fn){
      el.addEventListener(type,fn,{passive:true});
      clean.push(function(){ el.removeEventListener(type,fn); });
    }
    function close(){
      if(gone) return;
      gone=true;cancelAnimationFrame(raf);clean.forEach(function(f){f();});
      var sheet=root.querySelector('.abx-sheet'); if(sheet) sheet.remove();
      root.classList.remove('drawn','motion','asleep');
      if(root.__abxClose===close) delete root.__abxClose;
    }
    function ask(){ if(!raf && !gone && !document.hidden) raf=requestAnimationFrame(update); }
    function resize(){ layout=true; ask(); }
    function reveal(el){
      if(!el.hasAttribute('data-rv') || el.classList.contains('in')) return;
      el.classList.add('in');
      if(el.classList.contains('fc')) el.classList.add('flip');
    }
    /* site/numbers.js가 시각에 관계없이 data-n을 바꿀 수 있으므로 고정해 두지 않는다. */
    function numbers(ms){
      cards.forEach(function(card,i){
        var b=card.querySelector('b[data-n]'), t=Math.max(0,Math.min(1,(ms-i*95)/700));
        if(b){
          var to=parseInt(b.dataset.n,10), v=1-Math.pow(1-t,3);
          var next=String(Math.round(to*v));
          if(b.textContent!==next) b.textContent=next;
          if(t===1 && b.style.minWidth) b.style.minWidth='';
        }
        if(t===1) card.classList.add('hit');
      });
      finished=ms>=700+(cards.length-1)*95;
    }
    function update(now){
      raf=0;
      if(!root.isConnected){ close();return; }
      if(document.hidden) return;
      // 고주사율 화면에서도 금선과 캔버스는 초당 60회만 갱신한다. 스크롤은 브라우저에 맡긴다.
      if(!layout && !still && now+.8<due){ ask();return; }
      due = layout || now-due>=step ? now+step : due+step;
      var dt=lastTime ? Math.min(64,now-lastTime) : 0, loop=false;
      if(layout){
        var hh=header && Math.round(header.getBoundingClientRect().height);
        if(hh>0 && hh<200) root.style.setProperty('--abx-hdr',hh+'px');
        else root.style.removeProperty('--abx-hdr');
        plan.layout();clocks.forEach(function(c){ if(c.paint){ c.paint.size();c.drawn=false; } });
        scroll=true;
      }
      loop=plan.trim(seen,moving,layout || edges);
      if(!still && (scroll || edges || loop)) plan.track(innerHeight*.64-root.getBoundingClientRect().top);
      edges=false;
      clocks.forEach(function(c){
        if(!c.paint || !seen.has(c.el)) return;
        if(!still){ c.time+=dt*.001;loop=true; }
        if(!still || layout || !c.drawn) c.paint.render(c.time,still);
        c.drawn=true;
      });
      if(!finished && !still && seen.has(stats)){
        countTime+=dt; numbers(countTime); if(!finished) loop=true;
      }
      lastTime=loop?now:0;
      scroll=layout=false;
      if(loop && !still) ask();
    }
    function preference(){
      still=motion.matches;
      root.classList.toggle('motion',!still);
      // 진단 예시의 육각형은 CSS 가 아니라 SVG 자체 움직임이라 여기서 멈춘다.
      var sample=root.querySelector('.hexcard svg');
      if(still){ sample.pauseAnimations();sample.setCurrentTime(0); }
      else sample.unpauseAnimations();
      if(still){
        root.querySelectorAll('[data-rv]').forEach(reveal);
        root.querySelectorAll('.fc').forEach(function(c){c.classList.add('flat');});
        if(!finished) numbers(Infinity);
        num.classList.remove('anim');
      }
      resize();
    }
    function visibility(){
      root.classList.toggle('asleep',document.hidden);
      cancelAnimationFrame(raf);raf=lastTime=due=0;
      if(!document.hidden) resize();
    }
    if(!still && window.IntersectionObserver){
      cards.forEach(function(card){
        var b=card.querySelector('b[data-n]'); if(!b) return;
        b.style.minWidth=b.dataset.n.length+'ch';b.textContent='0';
      });
      num.classList.add('anim');
    }else numbers(Infinity);
    var io=window.IntersectionObserver && new IntersectionObserver(function(rows){
      if(gone) return;
      rows.forEach(function(e){
        var el=e.target, visible=e.isIntersecting;
        el.classList.toggle('rest',!visible);
        if(visible){seen.add(el);reveal(el);}
        else{
          seen.delete(el);
          if(el===stats && countTime>0 && !finished) numbers(Infinity);
          if(el.matches('.fc.flip')) el.classList.add('flat');
        }
      });
      edges=true;ask();
    });
    if(io) clean.push(function(){io.disconnect();});
    root.querySelectorAll('[data-rv],.ah,.abx-cta,.stats,.ah-eye,.ah-title,.ah-act,.ah-fig,.spk i,.hexlink,.act,.beat,.warm,.vows .ph').forEach(function(el){
      if(el.hasAttribute('data-rv')){
        var n=order.get(el.parentElement)||0; order.set(el.parentElement,n+1);
        el.style.setProperty('--i',n);
      }
      if(io){el.classList.add('rest');io.observe(el);}
      else{seen.add(el);reveal(el);}
    });
    on(root,'focusin',function(e){
      var el=e.target.closest('[data-rv]');
      if(el) reveal(el);
    });
    function boundary(e){
      if(e.propertyName!=='transform') return;
      if(e.target.matches('[data-rv]')){
        if(e.type==='transitionrun') moving.add(e.target);
        else moving.delete(e.target);
        edges=true;ask();
      }else if(e.type==='transitionend' && e.target.matches('.fc.flip .card')){
        e.target.closest('.fc').classList.add('flat');
      }
    }
    ['transitionrun','transitionend','transitioncancel'].forEach(function(type){on(root,type,boundary);});
    /* 꼭짓점의 별과 금선은 왼쪽 위에서 출발해 같은 모서리를 한 바퀴 돈다. */
    var trail=[[18,'#b07e22',.19],[11,'#d9ae4b',.55],[6,'#f3d889',.86],[2,'#fbefc3',1]];
    root.querySelectorAll('.gl:not(.fig)').forEach(function(c){
      var border=document.createElementNS('http://www.w3.org/2000/svg','svg');
      border.setAttribute('class','abx-pen');
      border.setAttribute('focusable','false');
      border.setAttribute('aria-hidden','true');
      border.innerHTML=trail.map(function(t){
        return '<rect x="0" y="0" width="100%" height="100%" rx="20" ry="20" pathLength="100" stroke="'+t[1]+'" opacity="'+t[2]+'" stroke-dasharray="0 '+(100-t[0])+' '+t[0]+' 0"/>';
      }).join('');
      c.appendChild(border);
      clean.push(function(){border.remove();});
      on(c,'pointerenter',function(e){
        if(still || e.pointerType==='touch' || !c.closest('.in')) return;
        c.classList.add('passing');void c.offsetWidth;c.classList.remove('passing');
      });
    });
    if(first){
      on(hero,'pointermove',function(e){
        if(still || e.pointerType==='touch') return;
        var r=hero.getBoundingClientRect();first.pointer((e.clientX-r.left)/r.width-.5,(e.clientY-r.top)/r.height-.5);
      });
      on(hero,'pointerleave',function(){first.pointer(0,0);});
    }
    if(window.ResizeObserver){
      ro=new ResizeObserver(resize);
      root.querySelectorAll(':scope > section,.ah-fig,.stats,.why,.abx-here .fig').forEach(function(e){ro.observe(e);});
      clean.push(function(){ro.disconnect();});
    }
    bindHeader();
    // 메뉴 지킴이가 상단 칸을 통째로 교체하거나 복구하면 높이 관찰도 옮긴다.
    var menu=new MutationObserver(function(rows){
      if(rows.some(function(row){return !root.contains(row.target);})) bindHeader();
    });
    menu.observe(document.body,{childList:true,subtree:true});
    clean.push(function(){menu.disconnect();});
    if(motion.addEventListener) on(motion,'change',preference);
    on(window,'scroll',function(){ if(!still){scroll=true;ask();} });
    on(window,'resize',resize);
    on(document,'visibilitychange',visibility);
    if(document.hidden) visibility();
    if(document.fonts) document.fonts.ready.then(resize);
    preference();
    return {close:close,resize:resize};
  }
  function boot(){
    var root=bm.container && bm.container.querySelector('.abx');
    if(root!==bound || (root && !root.__abxClose)){
      if(active) active.close();
      bound=root;active=root ? mount(root) : null;
    }else if(active) active.resize();
    return !!root;
  }
  if(!boot()){
    var tries=0, timer=setInterval(function(){if(boot() || ++tries>200)clearInterval(timer);},50);
  }
  bm.onContextChange=boot;
};
