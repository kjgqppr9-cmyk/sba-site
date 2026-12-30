const rad=Math.PI/180
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=t=>(t=clamp(t),t*t*(3-2*t))
const between=(s,a,b,c,d)=>smooth((s-a)/(b-a))*(1-smooth((s-c)/(d-c)))
const poses=[[-12,-14,0],[8,18,-12],[-8,10,0],[-14,-16,6],[-18,0,0],[0,0,0],[-4,0,0]]

// 여섯째에서 첫째로 갈 때도 한 변만 건넌다. 밝기는 역량이 바뀌어도 이어진다.
function highlight(state,axis,age,dt,u) {
  if (axis!=null && axis!==state.aim) {
    const here=state.arc??axis
    state.from=here
    state.step=((axis-here+9)%6)-3
    state.aim=axis
  }
  if (axis!=null) state.arc=(state.from+state.step*smooth(age/.86)+6)%6
  else state.aim=null
  state.lit=clamp((state.lit||0)+(axis==null?-dt:dt)/.8)
  u.focusArc.value.set(state.arc??0,smooth(state.lit))
}

// 장면 4에서 여섯 변을 도는 빛의 위치도 스크롤 값 하나로 정한다.
export function pose(state,time,drag,field,dpr,dt) {
  const {mobile,scale,h,w,x,y,axis}=state
  // 읽는 줄이 지정된 동안에는 장면 경계의 흩어짐이나 터널을 섞지 않는다.
  // 줄을 벗어나 null을 받으면 원래 스크롤 위치로 바로 이어진다.
  const readingCourse=state.course!=null && state.course>=0 && state.course<=3
  const s=state.row!=null ? 2 : readingCourse ? 3 : state.s
  const {u,rig}=field
  const index=Math.min(5,Math.floor(s)), t=smooth(s-index)
  const rot=k=>rad*(poses[index][k]*(1-t)+poses[index+1][k]*t)
  const hero=1-smooth(s/.62), spread=between(s,1.36,2,2,2.18)
  const road=between(s,3.68,3.895,4.025,4.55), quiet=between(s,4.16,4.96,5.03,5.82)
  const finale=smooth((s-5.07)/.93)
  const recall=clamp((s-5.03)/.79), dusk=between(s,5.12,5.34,5.52,5.68)
  // 카메라는 중심이 정렬되면 곧게 전진한다. 되감아도 같은 깊이를 지나간다.
  const passage=between(s,3.08,3.305,3.70,3.925)
  const align=1-between(s,3.01,3.22,3.74,3.97)
  const settle=smooth((s-3.70)/.225)
  const travel=7.2*smooth((s-3.17)/.53)
  state.cameraZ=5-travel*(1-settle)
  state.fov=32+16*between(s,3.16,3.47,3.7,3.915)
  const smallEnd=mobile?finale:0
  const breath=1+(.025-.012*smooth((1.8-s)/.7))*Math.sin(time*.6)*(1-road)*(1-passage)*(1-.52*smallEnd)
  // 육각형 전체가 같은 축을 따라 선회한다. 기울기와 회전에 1/4주기 차를 둔다.
  const orbit=time*Math.PI*2/20.8
  const spin=hero*.11*Math.sin(orbit)
  rig.rotation.set(align*rot(0)*(1-smallEnd)+hero*(drag.pitch+drag.y*.105+.063*Math.cos(orbit)),align*rot(1)+hero*(drag.yaw+drag.x*.16+.081*Math.sin(orbit+.73)),align*rot(2)+spin,'YXZ')
  rig.position.y=0
  // 새벽에는 여섯 꼭짓점이 자유롭게 돌아도 빛줄기의 원점은 투영 중심에 남는다.
  u.sweep5.value=smooth((s-3.875)/.158)
  if(axis!==state.shown){
    state.shown=axis
    state.picked=time
  }
  const age=time-state.picked
  const fallback=s>2 || (s===2 && state.line>2.5)?5:0
  const target=state.row??axis??fallback
  if (state.row!=null || axis==null || state.line==null || s<1.58 || s>2.22) state.line=target
  else if(state.line!==target) {
    const diff=target-state.line
    state.line+=Math.sign(diff)*Math.min(Math.abs(diff),dt*2.65*Math.max(1,Math.abs(diff)))
  }
  const form=between(s,1.66,1.86,2.08,2.18)
  highlight(state,hero>0?axis:null,age,dt,u)
  state.call=clamp((state.call||0)+(state.cta?dt:-dt)/.55)
  const gain=between(s,2.86,3,3.11,3.72)
  // 짧은 휴대폰에서는 아래 별을 제목 위에 두고, 넓이는 그 바깥 궤도로 더한다.
  const growth=mobile?.014+.055*smooth((h-597)/190):.12
  const zoom=1+.115*gain+growth*finale
  rig.scale.setScalar(zoom)
  const radius=scale*h*.5
  const autoDay=between(s,3.75,3.917,5.238,5.4)
  const transitioning=(s>3.22 && s<3.93) || (s>5.05 && s<5.65)
  const values={
    course:s>=2.9&&s<=3.2?state.course??-1:-1,
    clock:time,intro:state.intro,breath,hero,spread,road,quiet,finale,passage,settle,travel,recall,dusk,dpr,
    gap:between(s,.38,1,1,1.78),missing:between(s,2,2.18,2.335,2.44),
    inflow:smooth((s-2.18)/.26),gold:smooth((s-2.44)/.13),lap:clamp((s-2.57)/.29),
    gain,restore:between(s,2.15,2.23,2.93,3.09),
    selected:form>0?state.line:axis??-1,age,row:state.line,form,
    dawn:between(s,3.325,3.47,3.765,3.90),sunrise:between(s,3.22,3.475,3.505,3.69),day:transitioning?autoDay:state.light??autoDay,mobile:mobile?1:0,
    attract:drag.attract*(1-passage)*(1-.7*form)*(1-.61*quiet)*(1-state.call),
    call:smooth(state.call)*smooth((s-5.57)/.31),css:1/h,
    ratio:w/h,height:scale,title:state.title||state.titleBox?1:0,
    pointScale:dpr*(mobile?1.25:1)*Math.min(1.3,Math.max(.52,(radius/290)**.55)),
    cloudScale:dpr*Math.max(.25,radius/290),
    energy:(1+.35*gain+.45*finale)*(1+.05*field.level)
  }
  for(const key in values)u[key].value=values[key]
  const box=state.titleBox
  if(state.lines) {
    u.titleBox.value.fromArray(state.lines[0])
    u.middle.value.fromArray(state.lines[1])
    u.last.value.fromArray(state.lines[2])
  } else if (box)u.titleBox.value.set(box.x0,box.y0,box.x1,box.y1)
  else if(mobile)u.titleBox.value.set(0,.05,.83,.3)
  else u.titleBox.value.set(0,.14,.51,.49)
  if(!state.lines){
    u.middle.value.set(-2,-2,-1,-1)
    u.last.value.set(-2,-2,-1,-1)
  }
  u.origin.value.set(x,1-y)
  u.cursor.value.set(drag.x*hero,drag.y*hero)
  u.pointer.value.set(drag.mx,drag.my)
  if(state.cta) {
    u.button.value.set(state.cta.x,1-state.cta.y)
    u.buttonSize.value.set(.5*state.cta.w/h,.5*state.cta.h/h)
  }
  state.breath=breath
}
