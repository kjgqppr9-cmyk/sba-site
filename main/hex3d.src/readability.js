// 고정 캔버스 앞을 가로지르는 실제 글줄을 따라간다. 화면이 움직일 때만 위치를 읽는다.
export function readability(canvas,state,u) {
  const root=canvas.closest('.mx')
  if(!root)return {update(){},invalidate(){},dispose(){}}
  const range=document.createRange()
  const why=root.querySelector('.s2 .why')
  const photo=root.querySelector('.s4 .hl')
  const ending=root.querySelector('.s7')
  const regions=[
    [0,.9,'.s1 .cap, .s1 .sub, .s1 .say .ln, .s1 .tb-l'],
    [.03,1.9,'.s2 .stat-h, .s2 .stats, .s2 .why .eye, .s2 h2, .s2 .why-b p'],
    [1,2.24,'.s3 .head h2, .s3 .head .lead, .s3 .rd i, .s3 .rd em'],
    [2.74,3.15,'.s4 .pro h3, .s4 .pro > p, .s4 .steps b, .s4 .steps small'],
    [5.3,6,'.s7 .eye, .s7 h2, .s7 .lead, .s7 .ln, .s7 .btn']
  ].map(([a,b,selector])=>[a,b,[...root.querySelectorAll(selector)]])
  // 화면 담당이 같은 프레임에서 스타일을 쓰기 전에 글의 위치를 읽는다.
  // 빠르게 건너뛰거나 읽을 영역이 바뀔 때만 그리기 직전에 한 번 더 잰다.
  let measured=-1
  function region(){
    const {s}=state
    let key=0
    for(let i=0;i<regions.length;i++)if(s>=regions[i][0]&&s<=regions[i][1])key|=1<<i
    if(photo&&s>2.87&&s<3.4)key|=32
    if(s<.9&&state.axis!=null)key|=(state.axis+1)<<6
    return key
  }
  function measure(key){
    measured=key
    u.maskCount.value=0
    u.veil.value=0
    u.photo.value.set(-2,-2,-1,-1)
    if(!key)return
    const {s,mobile}=state
    const base=canvas.getBoundingClientRect()
    if(!base.width||!base.height)return
    if(why && s>.38 && s<1.78) {
      // PC에서 한 장면에 머무는 동안에도 제목이 올라가는 만큼 흘러나오는 가루가 는다.
      const top=why.getBoundingClientRect().top-base.top
      u.leakFlow.value=Math.min(1,Math.max(0,.74-top/base.height))
    }
    const view=b=>b.width>1 && b.height>1 && b.bottom>base.top-32 && b.top<base.bottom+32
    const assign=(target,b)=>target.set((b.left-base.left)/base.width,(b.top-base.top)/base.height,
      (b.right-base.left)/base.width,(b.bottom-base.top)/base.height)
    let count=0
    for(const [from,to,elements] of regions){
      if(s<from||s>to)continue
      for(const el of elements){
        if(count>=u.masks.value.length)break
        if(el.classList.contains('tb-l')&&el.parentElement.getAttribute('aria-pressed')!=='true')continue
        if(!mobile && el.closest('.steps'))continue
        const b=el.getBoundingClientRect()
        if(!view(b))continue
        range.selectNodeContents(el)
        const row=range.getBoundingClientRect()
        if(!view(row))continue
        const target=u.masks.value[count++]
        assign(target,row)
        // 아직 올라오는 문단은 24px 위의 최종 자리까지 감싸고 멈춘 뒤 글줄에 다시 맞춘다.
        if(el.hasAttribute('data-rv') && !el.classList.contains('in'))target.y-=24/base.height
        if(mobile && el.classList.contains('tb-l')){
          target.y-=10/base.height
          target.w+=10/base.height
        }
      }
    }
    u.maskCount.value=count
    if(key&32){
      const b=photo.getBoundingClientRect()
      if(view(b)){
        assign(u.photo.value,b)
        const d=Math.abs((b.top+.5*b.height-base.top)/base.height-.5)
        const x=Math.max(0,Math.min(1,(.69-d)/.47))
        u.veil.value=x*x*(3-2*x)
      }
    }
  }
  function invalidate(){measured=-1}
  function scroll(){
    if(state.pause||document.hidden||!state.drawn||!canvas.isConnected){invalidate();return}
    measure(region())
  }
  function update(){
    const key=region()
    if(measured!==key)measure(key)
    u.automatic.value=+!root.classList.contains('touched')
    // 글이 보이지 않는 저녁빛에 사각형 그림자가 남지 않게 화면과 같은 등장값을 쓴다.
    const {s}=state
    const reveal=s>5 && ending?.style.getPropertyValue('--e')
    u.maskFade.value=s<=5?1:reveal?Math.sqrt(Math.max(0,Math.min(1,+reveal))):Math.max(0,Math.min(1,(s-5.5)/.22))
  }
  function settled(event){
    if(event.propertyName==='translate' && event.target.hasAttribute('data-rv'))invalidate()
  }
  window.addEventListener('scroll',scroll,{passive:true})
  root.addEventListener('transitionend',settled)
  root.addEventListener('transitioncancel',settled)
  function dispose(){
    window.removeEventListener('scroll',scroll)
    root.removeEventListener('transitionend',settled)
    root.removeEventListener('transitioncancel',settled)
  }
  return {update,invalidate,dispose}
}
