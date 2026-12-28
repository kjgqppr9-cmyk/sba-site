// 고정 캔버스 앞을 가로지르는 실제 글줄을 따라간다. 화면이 움직일 때만 위치를 읽는다.
export function readability(canvas,state,u) {
  const root=canvas.closest('.mx')
  if(!root)return {update(){},dispose(){}}
  const range=document.createRange()
  const photo=root.querySelector('.s4 .hl')
  const ending=root.querySelector('.s7')
  const regions=[
    [0,.9,'.s1 .cap, .s1 .sub, .s1 .tb-l'],
    [.03,1.9,'.s2 .stats, .s2 h2, .s2 .why-b p'],
    [1,2.24,'.s3 .head h2, .s3 .head .lead, .s3 .rd i, .s3 .rd em'],
    [2.74,3.15,'.s4 .pro h3, .s4 .pro > p, .s4 .steps b, .s4 .steps small'],
    [5,6,'.s7 .eye, .s7 h2, .s7 .lead, .s7 .ln, .s7 .btn']
  ].map(([a,b,selector])=>[a,b,[...root.querySelectorAll(selector)]])
  let dirty=true
  const flag=()=>{dirty=true}
  window.addEventListener('scroll',flag,{passive:true})
  function update(changed){
    if(!changed && !dirty)return
    dirty=false
    const {s,mobile}=state
    const base=canvas.getBoundingClientRect()
    if(!base.width||!base.height)return
    const view=b=>b.width>1 && b.height>1 && b.bottom>base.top-32 && b.top<base.bottom+32
    const assign=(target,b)=>target.set((b.left-base.left)/base.width,(b.top-base.top)/base.height,
      (b.right-base.left)/base.width,(b.bottom-base.top)/base.height)
    u.automatic.value=+!root.classList.contains('touched')
    // 글이 보이지 않는 저녁빛에 사각형 그림자가 남지 않게 화면과 같은 등장값을 쓴다.
    const reveal=s>5 && ending?.style.getPropertyValue('--e')
    u.maskFade.value=s<=5?1:reveal?Math.sqrt(Math.max(0,Math.min(1,+reveal))):Math.max(0,Math.min(1,(s-5.5)/.22))
    let count=0
    for(const [from,to,elements] of regions){
      if(s<from||s>to||!u.maskFade.value||s===5)continue
      for(const el of elements){
        if(count>=u.masks.value.length)break
        if(el.classList.contains('tb-l')&&el.parentElement.getAttribute('aria-pressed')!=='true')continue
        if(!mobile && el.closest('.steps'))continue
        const b=el.getBoundingClientRect()
        if(!view(b))continue
        range.selectNodeContents(el)
        const row=range.getBoundingClientRect()
        if(view(row))assign(u.masks.value[count++],row)
      }
    }
    u.maskCount.value=count
    u.veil.value=0
    u.photo.value.set(-2,-2,-1,-1)
    if(photo && s>2.87 && s<3.4){
      const b=photo.getBoundingClientRect()
      if(view(b)){
        assign(u.photo.value,b)
        const d=Math.abs((b.top+.5*b.height-base.top)/base.height-.5)
        const x=Math.max(0,Math.min(1,(.69-d)/.47))
        u.veil.value=x*x*(3-2*x)
      }
    }
  }
  return {update,dispose(){window.removeEventListener('scroll',flag)}}
}
