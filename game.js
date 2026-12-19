const $=s=>document.querySelector(s), dart=$('#dart'), board=$('#target'), pull=$('#pull'), aim=$('#aim'), msg=$('#msg'), skip=$('#skip'), restart=$('#restart')
const values=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5]
function draw(){
 let art='<svg viewBox="-250 -250 500 500" aria-hidden="true"><defs><radialGradient id="oak"><stop offset=".87" stop-color="#341507"/><stop offset=".91" stop-color="#a3511d"/><stop offset=".94" stop-color="#54220c"/><stop offset=".98" stop-color="#d08236"/><stop offset="1" stop-color="#321607"/></radialGradient></defs>'
 function circle(r,fill,stroke='#c28b49',sw=1){art+='<circle r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>'}
 circle(248,'url(#oak)');circle(239,'none');circle(232,'none');circle(224,'#181e19','#efb665',3);circle(218,'none')
 values.forEach((v,i)=>{
 art+='<g transform="rotate('+i*18+')">'
 for(let r of [184,174,116,106]){
 const x=r*Math.sin(Math.PI/20),y=-r*Math.cos(Math.PI/20)
 const fill=r===184||r===116?(i%2?'#29816a':'#c13720'):(i%2?'#ebca8b':'#132321')
 art+='<path d="M0 0 L'+(-x)+' '+y+' A'+r+' '+r+' 0 0 1 '+x+' '+y+'Z" fill="'+fill+'" stroke="#b48b56" stroke-width="1.25"/>'
 }
 art+='<text y="-191" text-anchor="middle" fill="#ffe1a3" font-size="29" font-weight="bold">'+v+'</text><circle cy="-229" r="2" fill="#ffd690"/></g>'
 })
 circle(20,'#237259');circle(10,'#ee4926','#fcc37c',2)
 return art+'<circle r="246" filter="url(#wear)" opacity=".76" clip-path="circle(49% at center)"/></svg>'
}
board.innerHTML=draw()
$('#display').innerHTML=board.innerHTML.replaceAll('oak','wood')
const center=el=>{const b=el.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2,b.width]}
let dragging=false,flying=false,count=0,total=0,dx=0,dy=0,point=[0,0],ended=false
function position(x,y,w,a){
 dart.style.width=w+'px'
 dart.style.transform='translate('+x+'px,calc('+y+'px - 50%)) rotate('+a+'deg)'
}
const range=$('#range')
const pullHint=$('#pullHint')
let hintDismissed=false
if('IntersectionObserver' in window){
 const hintObserver=new IntersectionObserver(entries=>{
  if(entries[0].isIntersecting&&!hintDismissed){pullHint.hidden=false;hintObserver.disconnect()}
 },{threshold:.35})
 hintObserver.observe(range)
}else pullHint.hidden=false
function dismissHint(){hintDismissed=true;pullHint.hidden=true}
function dock(local){
 const parent=local?range:document.body
 if(dart.parentNode!==parent)parent.append(dart)
 dart.style.position=local?'absolute':'fixed'
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const unit=n=>Math.min(1,Math.max(0,n))
const ease=t=>t*t*(3-2*t)
let trip=0,pose=null,followFrame=0,lastTime=0
function stopTrip(){cancelAnimationFrame(trip);trip=0}
for(const type of ['wheel','touchstart','pointerdown','keydown'])addEventListener(type,stopTrip,{passive:true})
document.querySelectorAll('a[href^="#"]').forEach(link=>link.onclick=e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
 e.preventDefault();stopTrip()
 const section=$(link.hash),from=scrollY
 const end=Math.min(document.documentElement.scrollHeight-innerHeight,section.getBoundingClientRect().top+from)
 const time=performance.now(),duration=Math.min(1050,510+Math.abs(end-from)*.21)
 function step(now){
  const t=reduced.matches?1:unit((now-time)/duration)
  scrollTo(0,from+(end-from)*(.5-.5*Math.cos(t*Math.PI)))
  if(t<1)trip=requestAnimationFrame(step)
  else{
   trip=0
   section.tabIndex=-1;section.focus({preventScroll:true})
   try{history.replaceState(null,'',link.hash)}catch{}
  }
 }
 trip=requestAnimationFrame(step)
})
function follow(){
 if(flying)return
 cancelAnimationFrame(followFrame)
 if(dragging||!aim.hidden||reduced.matches||!pose)animate(performance.now())
 else followFrame=requestAnimationFrame(animate)
}
// The SVG origin is the steel point. Its positive X axis runs back to the fins.
function trajectory(k){
 const [u,v]=center(pull),[x,y,w]=center(board)
 const sx=u+dx,sy=v-44+dy*.6
 const vx=x+point[0]*w/500-sx, rise=sy-y-point[1]*w/500
 // Limit the arc so a short throw cannot overshoot the target and reverse.
 const lift=Math.min(32,Math.max(0,rise)*.12)
 const vy=-rise-4*lift*(1-2*k)
 return [sx+vx*k,sy-rise*k-4*lift*k*(1-k),100-18*k,
         Math.atan2(-vy,-vx)*180/Math.PI]
}
function animate(now){
 if(flying)return
 dock(false)
 const W=document.documentElement.clientWidth,H=innerHeight
 const [x,y,w]=center($('#display')),[u,v]=center(pull)
 const first=ease(unit(scrollY/(H*.78)))
 const final=ease(unit(1-(v+56-H)/(H*.94)))
 const side=[W-Math.max(17,W*.032),H*.55,Math.min(146,W*.21),-90]
 const home=[x,y,w*.55,-37]
 const held=dragging||!aim.hidden
 // Turn from down to up via left, toward the board, keeping the fins on the right.
 const target=held?trajectory(0):[u,v-44,100,90]
 const mix=(a,b,t)=>a+(b-a)*t
 const goal=home.map((val,i)=>mix(mix(val,side[i],first),target[i],final))
 // Round the corner below the launch point before turning the tip upward.
 goal[1]+=Math.min(64,H*.09)*Math.sin(Math.PI*final)**2
 // Finish the approach as soon as the complete grip fits in the viewport.
 if(v+56<=H||held)goal.splice(0,4,...target)
 const f=held||!pose||reduced.matches?1:1-Math.exp(-Math.max(8,Math.min(now-lastTime,32))/65)
 lastTime=now
 pose=goal.map((val,i)=>mix(pose?.[i]??val,val,f))
 const [px,py,size,deg]=pose
 const angle=deg*Math.PI/180
 const tx=size*Math.cos(angle),ty=size*Math.sin(angle)
 const margin=size*.12+3
 const bound=(a,t,max)=>Math.max(margin-Math.min(0,t),Math.min(max-margin-Math.max(0,t),a))
 position(held?px:bound(px,tx,W),held?py:bound(py,ty,H),size,deg)
 dart.hidden=ended&&final>.98
 if(pose.some((n,i)=>Math.abs(n-goal[i])>.08))followFrame=requestAnimationFrame(animate)
}
addEventListener('scroll',follow,{passive:true});addEventListener('resize',follow);follow()
function update(){
 $('#score').textContent='Броски: '+count+' / 3　·　Очки: '+total
}
update()
function sight(){
 let [x,y,w]=center(board)
 point=[-dx/65*250,(1-dy/68)*230]
 aim.hidden=false;aim.style.left=(.5+point[0]/500)*100+'%';aim.style.top=w*(.5+point[1]/500)+'px'
 follow()
}
let start
pull.onpointerdown=e=>{
 if(flying||ended||dragging||e.button!==0)return
 dismissHint()
 stopTrip();pull.setPointerCapture(e.pointerId);dragging=true;start=[e.clientX,e.clientY,e.pointerId];dx=dy=0;sight()
}
pull.onpointermove=e=>{
 if(!dragging||start[2]!==e.pointerId)return
 dx=Math.max(-74,Math.min(74,e.clientX-start[0]));dy=Math.max(0,Math.min(130,e.clientY-start[1]));sight()
}
function cancel(){dragging=false;aim.hidden=true;dx=dy=0;follow()}
pull.onpointercancel=cancel
window.addEventListener('blur',()=>{if(dragging)cancel()})
pull.onpointerup=e=>{
 if(!dragging||start[2]!==e.pointerId)return
 pull.onpointermove(e)
 if(dy<7){msg.textContent='Потяни вниз, пока прицел не окажется на мишени.';cancel();return}
 shoot()
}
pull.onkeydown=e=>{
 if(flying||ended||dragging)return
 if(e.key==='Escape')return cancel()
 if(['Enter',' '].includes(e.key)){e.preventDefault();dismissHint();if(!aim.hidden)shoot();else sight();return}
 if(!e.key.startsWith('Arrow'))return
 e.preventDefault()
 dismissHint()
 const step=e.shiftKey?1:4
 dx=Math.max(-75,Math.min(75,dx+(e.key==='ArrowLeft'?-step:e.key==='ArrowRight'?step:0)))
 dy=Math.max(0,Math.min(135,dy+(e.key==='ArrowDown'?step:e.key==='ArrowUp'?-step:0)));sight()
}
function shoot(){
 dragging=false;flying=true;aim.hidden=true
 const [a,b]=point,r=Math.hypot(a,b),sector=values[(Math.floor(Math.atan2(a,-b)*10/Math.PI+.5)+20)%20]
 const points=r<=10?50:r<=20?25:r>184?0:sector*(r>=174?2:r>=106&&r<=116?3:1)
 cancelAnimationFrame(followFrame);pose=null;dock(true)
 const now=performance.now()
 function frame(time){
 let k=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.max(0,Math.min(1,(time-now)/340))
 const box=range.getBoundingClientRect()
 const [px,py,length,angle]=trajectory(k)
 position(px-box.left,py-box.top,length,angle)
 if(k<1)return requestAnimationFrame(frame)
 count++;total+=points;update()
 if(r<240){
 let mark=document.createElement('i')
 mark.style.cssText='position:absolute;width:3%;aspect-ratio:1;border-radius:100%;background:#170d04;border:2px solid white;transform:translate(-50%,-50%);left:'+(50+a/5)+'%;top:'+(50+b/5)+'%'
 board.append(mark)
 }
 ended=r<=10||count===3
 msg.textContent=r<=10?'В яблочко! +50. Ждём тебя на тренировке!':(points?'Попадание! +'+points+'. ':'Мимо! ')+(ended?'Сыграем ещё или встретимся в зале?':'Попробуй ещё раз.')
 if(ended){skip.textContent='Записаться в секцию';restart.hidden=false;pull.style.visibility='hidden';skip.classList.add('cta')}
 restart.disabled=true;setTimeout(()=>{flying=false;cancel();restart.disabled=false},360)
 }
 requestAnimationFrame(frame)
}
restart.onclick=()=>{
 if(flying)return
 board.querySelectorAll('i').forEach(m=>m.remove());count=total=0;ended=false;pull.style.visibility="";skip.classList.remove("cta");restart.hidden=true
 skip.textContent='Записаться сразу';msg.textContent='Твой ход!';update();follow()
}
const modal=$('#signup'),form=$('#signup form'),ticket=$('#ticket'),key='mai-darts-v1'
const remove=$('#remove'),saveError=$('#saveError'),deleteConfirm=$('#deleteConfirm')
const menuToggle=$('#menuToggle'),mainNav=$('#mainNav')
function closeMenu(){mainNav.classList.remove('is-open');menuToggle.setAttribute('aria-expanded','false');menuToggle.setAttribute('aria-label','Открыть меню')}
menuToggle.onclick=()=>{
 const open=mainNav.classList.toggle('is-open')
 menuToggle.setAttribute('aria-expanded',String(open))
 menuToggle.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню')
}
mainNav.querySelectorAll('a').forEach(link=>link.addEventListener('click',closeMenu))
document.addEventListener('pointerdown',e=>{if(!e.target.closest('header'))closeMenu()})
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()})
for(const field of form.querySelectorAll('input,select')){
 const marker=document.createElement('span')
 marker.className='marker'
 marker.setAttribute('aria-hidden','true')
 marker.innerHTML=dart.innerHTML.replaceAll('gold','gold'+field.name)
 field.after(marker)
}
function showFormError(message){saveError.textContent=message;saveError.hidden=false}
function openSignup(day){
 closeMenu()
 modal.setAttribute('aria-labelledby','signupTitle')
 form.hidden=false;ticket.hidden=true;remove.hidden=true
 deleteConfirm.hidden=true;saveError.hidden=true
 form.reset()
 try{
  const data=JSON.parse(localStorage.getItem(key))
  if(data){
   for(const el of form.elements)if(el.name)el.value=data[el.name]||''
   remove.hidden=false
  }
 }catch{}
 if(day)form.elements.day.value=day
 modal.showModal()
 form.elements.student.focus()
}
skip.onclick=()=>openSignup()
$('#headerJoin').onclick=()=>openSignup()
document.querySelectorAll('.flight-join').forEach(button=>button.onclick=()=>openSignup(button.dataset.day))
$('#close').onclick=()=>modal.close()
form.onsubmit=e=>{
 e.preventDefault()
 saveError.hidden=true
 const saved=JSON.stringify(Object.fromEntries(new FormData(form)))
 try{
  localStorage.setItem(key,saved)
  if(localStorage.getItem(key)!==saved)throw new Error('not persisted')
 }catch{
  showFormError('Не удалось сохранить заявку в этом браузере. Проверь настройки хранилища и попробуй ещё раз.')
  return
 }
 form.hidden=true;ticket.hidden=false;modal.setAttribute('aria-labelledby','ticketTitle');$('#close').focus()
}
remove.onclick=()=>{deleteConfirm.hidden=false;$('#deleteYes').focus()}
$('#deleteNo').onclick=()=>{deleteConfirm.hidden=true;remove.focus()}
$('#deleteYes').onclick=()=>{
 try{
  localStorage.removeItem(key)
  if(localStorage.getItem(key)!==null)throw new Error('not removed')
 }catch{
  showFormError('Не удалось удалить заявку из этого браузера. Попробуй ещё раз.')
  return
 }
 form.reset();remove.hidden=true;deleteConfirm.hidden=true;saveError.hidden=true
 form.elements.student.focus()
}
const instructors=[
 ['Шериф рубежа','Следит за линией броска. Видит заступ даже спиной к мишени.'],
 ['Штурман','Объясняет траекторию дротика за пять минут. Без единого интеграла.'],
 ['Лётчик-испытатель','Первым проверяет новые дротики. Стена за мишенью помнит каждый тест.'],
 ['Диспетчер','Считает очки быстрее калькулятора. Споры решает контрольным броском.']
]

const people = [
    {
        name: 'Никита Снетков',
        photo: 'images/1.jpeg'
    },
    {
        name: 'Павел Рожков',
        photo: 'images/2.jpeg'
    },
    {
        name: 'Дмитрий Ковриженков',
        photo: 'images/3.jpeg'
    },
    {
        name: 'Иван Севастьянов',
        photo: 'images/4.jpeg'
    }
]

function render(){
 $('.crew').replaceChildren()
 instructors.forEach(([role,desc],i)=>{
  const card=document.createElement('article')
  card.innerHTML='<div class="portrait"><svg viewBox="0 0 200 160" aria-hidden="true"><circle cx="100" cy="82" r="64" fill="none" stroke="#90c2d6" stroke-dasharray="3 5"/><path fill="#143a57" d="M37 160Q40 133 80 121L86 109Q72 100 71 78Q29 73 38 59L67 61Q71 20 85 26L100 31L115 26Q129 20 133 61L162 59Q171 73 129 78Q128 100 114 109L120 121Q160 133 163 160Z"/><path fill="#d2a35c" d="M67 52Q100 61 133 52V60Q100 69 67 60Z"/><path fill="#327bac" d="M80 119L100 130L120 119L100 150Z"/></svg><b>0'+(i+1)+'</b></div><h3></h3><p class="role"></p><p class="description"></p>'
  const person=people[i]
  if(person.photo){let img=new Image();img.src=person.photo;img.alt=person.name||role;card.querySelector('svg').replaceWith(img)}
  card.querySelector('h3').textContent=person.name||role
  card.querySelector('.role').textContent=role+'.'
  card.querySelector('.description').textContent=desc
  $('.crew').append(card)
 })
 follow()
}
render()
