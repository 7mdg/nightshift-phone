const stage=document.querySelector('#screen'),editor=document.querySelector('#editor'),toast=document.querySelector('#toast')
let data=structuredClone(defaults)
try{Object.assign(data,JSON.parse(localStorage.nightshift||'{}'))}catch{}
// Earlier editors stored only names and the mechanic index. Retire each old
// preset once, retaining renamed contacts, added duplicates and custom entries.
if((data.bookVersion||1)<3){
 const legacy=data.bookVersion===2
  ?['Agent 14','Angel','Assistant','Brucie','Bryony','Captain','Charlie','Chastity','Cheetah','Dax','Downtown Cab Co.','Emergency Services','English Dave','Franklin','Fufu','Gerald','Infernus','Imani','Jamal Amir','Junk Energy','Juliet','Lamar','Lazlow','Lester','LJT','Malc','Martin','Mechanic','Merryweather','Mors Mutual Insurance','Ms. Baker','Mutt','Nikki','Oscar','Paige','Pavel','Peach','Pegasus','Raf','Ron','Sapphire','Sessanta','KDJ','Simeon','Tony','Tom Connors','Wendy','West Coast Classics','Yohan','Vincent','Yung Ancestor']
  :['Avery','Cab Co.','Insurance','Mechanic','Nico','Rosa']
 const previous=new Set([...legacy,...roster])
 previous.delete('Mechanic') // This entry is identified by its saved index.
 const extra=data.people.filter((name,i)=>i!==data.mechanic&&!previous.delete(name))
 const mechanicName=data.people[data.mechanic]
 data.people=[...roster,...extra]
 data.mechanic=defaults.mechanic
 data.people[data.mechanic]=mechanicName||'Mechanic'
 data.bookVersion=3
}
function sortContacts(book){
 const order=new Intl.Collator('en',{sensitivity:'base',numeric:true})
 const rows=book.people.map((name,index)=>({name,index}))
 rows.sort((a,b)=>order.compare(a.name.trim(),b.name.trim()))
 book.mechanic=rows.findIndex(row=>row.index===book.mechanic)
 book.people=rows.map(row=>row.name)
}
sortContacts(data)
let state='Home',who=0,car=0,app=-1,connected=0,timer,audio,bus,notice
function message(s){
 clearTimeout(notice);toast.textContent=s;toast.hidden=false;notice=setTimeout(()=>toast.hidden=true,1800)
}

const buffers={}
let nextPair=3,nextCancel=1,pair
function unlock(preview=false){
 if(!data.sound&&!preview)return
 const Context=window.AudioContext||window.webkitAudioContext
 if(!Context)return message('Audio unavailable in this browser')
 // Request media playback in Safari without changing device volume or mute settings.
 try{
  if(navigator.audioSession&&navigator.audioSession.type!=='playback')navigator.audioSession.type='playback'
 }catch{}
 try{
  if(!audio||audio.state==='closed'){
   audio=new Context();bus=audio.createGain();bus.connect(audio.destination)
  }
  // Resume during the tap itself, before decoding or scheduling delayed lines.
  if(audio.state!=='running')audio.resume().catch(()=>message('Tap Test sound in Settings to retry'))
  if(buffers.select)return
  // Both banks use mono PCM16 with a 44-byte header, at different rates.
  for(const [name,encoded] of Object.entries(samples)){
   const raw=atob(encoded),rate=raw.charCodeAt(24)+256*raw.charCodeAt(25)
   const b=audio.createBuffer(1,(raw.length-44)/2,rate)
   const channel=b.getChannelData(0)
   for(let j=0,i=44;i<raw.length;i+=2,j++){
    const v=raw.charCodeAt(i)+256*raw.charCodeAt(i+1)
    channel[j]=(v>=32768?v-65536:v)/32768
   }
   buffers[name]=b
  }
 }catch{
  message('Could not start audio. Try Test sound in Settings.')
 }
}
function play(name,delay=0,preview=false){
 if(!audio||audio.state==='closed'||!buffers[name]||(!data.sound&&!preview))return
 const source=audio.createBufferSource()
 source.buffer=buffers[name];source.connect(bus)
 source.start(audio.currentTime+delay)
}
function silence(){
 if(bus&&audio.state!=='closed'){bus.disconnect();bus=audio.createGain();bus.connect(audio.destination)}
}
function go(next,delay,after){
 if(next==='Home')app=-1
 if(next==='Contacts'&&state==='Home')who=0
 clearTimeout(timer);silence();state=next;render(true)
 if(after)timer=setTimeout(after,delay)
}
function garage(){go('Garage');play('beep')}
function call(){
 go('Calling',1940,()=>{
  connected=Date.now()
  if(who!==data.mechanic){go('Connected');play('beep');return}
  pair=nextPair;nextPair=pair%4+1
  const name='pickup'+pair
  go('Connected',data.sound&&buffers[name]?buffers[name].duration*1000+180:1450,garage)
  play(name)
 })
 play('select');play('ring',.22);play('ring',1.41)
}
function end(){
 const cancel=who===data.mechanic&&['Garage','Connected'].includes(state)
 const name='cancel'+nextCancel
 const duration=cancel&&data.sound&&buffers[name]?buffers[name].duration+.2:0
 go('Ended',duration*1000+750,()=>go('Contacts'))
 if(cancel){play(name,.1);nextCancel=nextCancel%3+1}
 play('beep',duration)
}
function selectCar(){
 const name='delivery'+pair
 go('Sent',Math.max(1800,1000*(buffers[name]?.duration||0)+800),end)
 play('select');play(name,.33)
}
function action(k){
 unlock()
 if(k==='home'){go('Home');play('back');return}
 if(k==='back'){
  if(state==='Contacts'||state==='Home'){go('Home');play('back')}
  else end()
  return
 }
 if(state==='Home'){
  if(k==='left')return settings()
  if(k.startsWith('app'))app=Number(k.slice(3))
  if(app<0)return
  if([2,3].includes(app))go('Contacts')
  else if(app===6)openCamera()
  else if([4,5].includes(app))settings(app===4?'vehicles':'')
  else render()
  play("select")
 }else if(state==='Contacts'||state==='Garage'){
  let list=state==='Contacts'
  if(k==='left'){if(list)return directory();car=(car+1)%data.cars.length;render();play('move')}
  else if(list)call();else selectCar()
 }else if(k==='left'&&state==='Connected'&&who===data.mechanic){garage()}
 else if(k==='center')end()
}
function directory(){
 play('move')
 const panel=box('div',0,140,390,554,'directory')
 const letters=new Map()
 data.people.forEach((name,i)=>{
  const first=name[0].toUpperCase()
  if(!letters.has(first))letters.set(first,i)
 })
 for(const [letter,i] of [['★',data.mechanic],...[...letters].sort(([a],[b])=>a.localeCompare(b))]){
  let key=document.createElement('button')
  key.textContent=letter
  if(letter==='★')key.ariaLabel='Jump to mechanic'
  key.onclick=()=>{who=i;render();play('select')}
  panel.append(key)
 }
 panel.style.zIndex=2
 for(const b of stage.querySelectorAll('button.hit'))b.onclick=()=>{render();play('move')}
}
function box(tag,x,y,w,h,cls){
 let e=document.createElement(tag);e.className=cls
 Object.assign(e.style,{left:x/3.9+'%',top:y/8.44+'%',width:w/3.9+'%',height:h/8.44+'%'})
 stage.append(e);return e
}
function hit(x,y,w,h,name,k){
 let b=box('button',x,y,w,h,'hit');b.ariaLabel=name;b.onclick=()=>action(k)
}
function time(){
 let t=Math.floor((Date.now()-connected)/1000)
 return [Math.floor(t/60),t%60].map(n=>String(n).padStart(2,'0')).join(':')
}
const now=()=>new Date().toTimeString().slice(0,5)
function render(animate=false){
 stage.replaceChildren()
 const list=state==='Contacts',menu=state==='Garage',home=state==='Home'
 let layers=scene(state,data,who,car,now(),new Date().toDateString().slice(0,3),time(),app)
 if(list||menu){
    let start=layers.findIndex(l=>l.name===(list?'Paper':'Vehicle'))
    layers.splice(start,layers.findIndex(l=>l.name==='Controls')-start)
 }
 for(let l of layers){
  if((list&&l.y>=140&&l.y<694)||(menu&&l.y>=372&&l.y<694))continue
  if(l.action==='left'&&!home&&!list&&!menu&&!(state==='Connected'&&who===data.mechanic))continue
  let e=box('div',l.center?l.x-195:l.x,l.text?l.y-l.size*.7:l.y,l.center?390:l.w,l.text?l.size*1.4:l.h,'layer')
  if(l.body){
   if((l.name==='Mechanic'||l.name==='Phone')&&l.y===191)e.append(portrait(who===data.mechanic?'Mechanic':data.people[who]))
   else if(l.name==='Wallpaper'&&wallSource(data.wall,data.photo)){
    const img=new Image();img.src=wallSource(data.wall,data.photo);img.alt='';e.append(img)
   }else if(l.action?.startsWith('app')){
    const slot=Number(l.action.slice(3))
    e.classList.add('app-sprite')
    e.style.left=(l.x+44)/3.9+'%';e.style.top=(l.y+44)/8.44+'%'
    e.style.backgroundImage='url('+homeSprite+')'
    e.style.backgroundPosition=(slot%3*50)+'% '+(Math.floor(slot/3)*50)+'%'
    if(slot===app)e.style.outline='3px solid white'
   }else if(l.name==='Focus'){
    e.remove()
   }else {
    e.innerHTML=l.body
    if(l.w===390||l.name==='Focus')e.firstChild.setAttribute('preserveAspectRatio','none')

   }
   if(l.action?.startsWith('app')){e.classList.add('tile');hit(l.x-10,l.y-18,108,124,l.name,l.action)}
   if(l.name==='Phone'&&state==='Calling'&&l.y===367)e.classList.add('pulse')
  }else{
   e.textContent=l.text;e.style.display='flex'
   Object.assign(e.style,{justifyContent:l.center?'center':'start',fontWeight:l.bold?700:400,color:l.c,fontSize:Math.min(l.size,(l.center?370:l.w)/(l.text.length*.65))/3.9+'cqw'})
   if(l.y===47&&l.center)e.id='clock'
   if(state==='Connected'&&l.y===533)e.id='elapsed'
  }
 }
 if(list||menu){
  const area=box('div',0,list?140:372,390,list?554:310,menu?'cars':'');area.id='list'
  let selected=list?who:car
  ;(list?data.people:data.cars).forEach((name,i)=>{
   let b=document.createElement('button');b.style.height='20%'
   if(list){
    let face=document.createElement('b')
    face.append(portrait(i===data.mechanic?'Mechanic':name))
    if(name.length>19)b.style.fontSize=Math.min(6.6,138/name.length)+'cqw'
    b.append(face)
   }
   let s=document.createElement('span');s.textContent=name;b.append(s)
   if(i===selected)b.className='chosen'
   b.onclick=()=>{
    unlock()
    if(i===selected)return action('center')
    if(list){
     who=i
     area.children[selected].classList.remove('chosen')
     b.classList.add('chosen');selected=i
     if(b.offsetTop<area.scrollTop)area.scrollTop=b.offsetTop
     else if(b.offsetTop+b.offsetHeight>area.scrollTop+area.clientHeight)area.scrollTop=b.offsetTop+b.offsetHeight-area.clientHeight
    }else{car=i;render()}
    play('move')
   }
   area.append(b)
  })
  let row=area.children[selected]
  area.scrollTop=Math.max(0,selected-(list&&selected===data.mechanic?1:menu?2:0))*row.getBoundingClientRect().height
 }
 if(home||list||menu||(state==='Connected'&&who===data.mechanic))hit(0,694,130,76,home?'Edit settings':list?'Contact index':menu?'Next':'Garage','left')
 hit(130,694,130,76,home?(app<0?'Select an app':'Open'):list?'Call':menu?'Request vehicle':'Hang up','center')
 hit(260,694,130,76,'Back','back');hit(110,770,170,74,'Home','home')
 if(animate){stage.classList.remove('enter');void stage.offsetWidth;stage.classList.add('enter')}
}
setInterval(()=>{let c=document.querySelector('#clock'),t=document.querySelector('#elapsed');if(c)c.textContent=now();if(t)t.textContent=time()},500)
render()
function wallSource(i,photo){return i===3?photo:wallpaperBank[i]?.[1]}
function settings(target=''){
 let photo=data.photo
 editor.innerHTML=`<header><h1>Settings</h1><button id="done">Save</button></header>
 <button type="button" id="cancel">Cancel</button>
 <label><input id="audio" type="checkbox"> Phone sounds</label>
 <h2 id="wall">Wallpaper</h2><select aria-label="Wallpaper"></select><div id="wallChoices"></div>
 <input type="file" accept="image/*" aria-label="Choose image"><small id="status"></small>
 <h2>Contacts</h2><small>The wrench marks the contact who delivers cars.</small>
 <section id="people"></section><button type="button" id="addperson">+ Contact</button>
 <h2 id="vehicles">Garage</h2><section id="cars"></section><button type="button" id="addcar">+ Vehicle</button>`
 const get=q=>editor.querySelector(q),wall=get('select'),save=get('#done')
 get('#audio').closest('label').insertAdjacentHTML('afterend',
  '<button type="button" id="testSound">Test sound</button><small>If quiet, turn up media volume and turn off Silent Mode.</small>')
 get('#testSound').onclick=()=>{
  unlock(true);silence();play('select',0,true);play('ring',.25,true);play('delivery3',.90,true)
 }
 get('#audio').onchange=()=>{if(!get('#audio').checked)silence()}
 const swatches=get('#wallChoices')
 wallpaperBank.forEach(([title],i)=>{
  wall.add(new Option(title,String(i)))
  const swatch=document.createElement('button')
  swatch.type='button';swatch.title=title;swatch.ariaLabel=title
  swatch.onclick=()=>{
   if(i===3&&!photo)return get('input[type=file]').click()
   wall.selectedIndex=i;wall.onchange()
  }
  swatches.append(swatch)
 })
 wall.onchange=()=>{
  Array.from(swatches.children).forEach((swatch,i)=>{
   let url=wallSource(i,photo)
   swatch.textContent=i===3&&!url?'+ Photo':''
   if(i===1||i===2)url='data:image/svg+xml,'+encodeURIComponent(facets(i))
   swatch.style.backgroundImage=url?'url("'+url+'")':'none'
   swatch.setAttribute('aria-pressed',String(wall.selectedIndex===i))
  })
 }
 get('#audio').checked=data.sound;wall.selectedIndex=data.wall;wall.onchange()
 function add(id,value='',locked=false){
  let row=document.createElement('div'),input=document.createElement('input'),b=document.createElement('button')
  input.value=value;input.placeholder=id==='people'?'Contact name':'Vehicle name';input.maxLength=26;input.required=true
  input.ariaLabel=locked?'Mechanic name':input.placeholder
  b.type='button';b.textContent=locked?'🔧':'×';b.disabled=locked;b.className='del';b.ariaLabel=locked?'Mechanic':'Remove '+value
  if(locked)row.dataset.mechanic='true'
  b.onclick=()=>row.remove();row.append(input,b);get('#'+id).append(row)
  if(!value)input.focus()
 }
 data.people.forEach((v,i)=>add('people',v,i===data.mechanic));data.cars.forEach(v=>add('cars',v))
 get('#addperson').onclick=()=>add('people');get('#addcar').onclick=()=>add('cars')
 get('input[type=file]').onchange=async e=>{
  let file=e.target.files[0];if(!file)return
  let url=URL.createObjectURL(file);save.disabled=true
  try{
   let img=new Image();img.src=url;await img.decode()
   let canvas=document.createElement('canvas'),s=Math.min(1,1440/Math.max(img.width,img.height))
   canvas.width=img.width*s;canvas.height=img.height*s;canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
   photo=canvas.toDataURL('image/jpeg',.84);wall.selectedIndex=3;wall.onchange();get('#status').textContent='Ready to save'
  }catch{get('#status').textContent='Choose another image'}finally{URL.revokeObjectURL(url);save.disabled=false}
 }
 get('#cancel').onclick=()=>{editor.hidden=true;go('Home')}
 editor.onsubmit=e=>{
  e.preventDefault()
  const values=id=>Array.from(editor.querySelectorAll('#'+id+' input'),i=>i.value.trim())
  let people=values('people'),cars=values('cars')
  if(!cars.length||[...cars,...people].some(x=>!x))return message('Fill in names and keep at least one car')
  if(wall.selectedIndex===3&&!photo)return message('Choose a photo first')
  let draft={...data,bookVersion:3,people,cars,mechanic:[...get('#people').children].findIndex(x=>x.dataset.mechanic),sound:get('#audio').checked,wall:wall.selectedIndex,photo}
  sortContacts(draft)
  try{localStorage.nightshift=JSON.stringify(draft)}catch{return message('Cannot save. Check browser storage.')}
  data=draft;who=0;car=0;get('#cancel').click()
 }
 editor.hidden=false;editor.scrollTop=0
 if(target)get('#'+target).scrollIntoView({block:'center'})
}
// Snapmatic live module
// One camera per viewfinder. No microphone, file picker or network uploads.
class SnapStream {
 constructor(video){
  this.video=video
  this.stream=null
  this.facing=null
  this.session=null
  video.muted=true
  video.defaultMuted=true
  video.playsInline=true
  video.autoplay=true
  video.setAttribute('playsinline','')
  video.setAttribute('webkit-playsinline','')
  video.style.objectFit='cover'
  video.style.objectPosition='50% 50%'
  video.style.transformOrigin='center'
 }

 stop(){
  const session=this.session
  this.session=null
  session?.abort()
  this.stream?.getTracks().forEach(track=>track.stop())
  this.stream=null
  this.facing=null
  this.video.pause()
  this.video.srcObject=null
 }

 async start(facing='environment'){
  this.stop()
  if(!window.isSecureContext)
   throw new Error('Open the HTTPS link in Safari to use the live camera.')
  if(!navigator.mediaDevices?.getUserMedia)
   throw new Error('Live camera access is unavailable here. Open the link in Safari or Chrome.')

  const session=this.session=new AbortController()
  const {signal}=session
  const video=this.video
  const cancelled=()=>new DOMException('Camera closed','AbortError')
  try{
   const stream=await navigator.mediaDevices.getUserMedia({
    audio:false,
    video:{facingMode:{ideal:facing},width:{ideal:1920},height:{ideal:1080}}
   })
   // A permission sheet may outlive its original camera screen.
   if(signal.aborted){
    stream.getTracks().forEach(track=>track.stop())
    throw cancelled()
   }
   this.stream=stream
   const track=stream.getVideoTracks()[0]
   if(!track)throw new Error('No camera detected on this device.')
   this.facing=track.getSettings?.().facingMode||facing
   video.style.scale=this.facing==='user'?'-1 1':'1 1'
   video.srcObject=stream
   await new Promise((resolve,reject)=>{
    let poll
    const timer=setTimeout(()=>finish(new Error('No camera picture yet. Close other camera apps and try again.')),12000)
    const abort=()=>finish(cancelled())
    function finish(error){
     clearTimeout(timer)
     clearTimeout(poll)
     signal.removeEventListener('abort',abort)
     if(error)reject(error)
     else resolve()
    }
    function check(){
     if(signal.aborted)return finish(cancelled())
     if(track.readyState==='ended'||video.error)return finish(new Error('Camera stopped. Try opening it again.'))
     if(video.readyState>=2&&video.videoWidth&&video.videoHeight&&!track.muted)return finish()
     poll=setTimeout(check,40)
    }
    signal.addEventListener('abort',abort,{once:true})
    Promise.resolve().then(()=>video.play()).then(check,finish)
   })
   if(signal.aborted)throw cancelled()
   return this.facing
  }catch(error){
   if(signal.aborted)throw cancelled()
   this.stop()
   const messages={
    NotAllowedError:'Allow camera access for this site in your browser settings, then retry.',
    SecurityError:'Camera access is blocked. Open the HTTPS link directly in your browser.',
    NotFoundError:'No camera detected on this device.',
    NotReadableError:'Camera busy. Close other camera apps and try again.',
    AbortError:'Camera interrupted. Try opening it again.',
    OverconstrainedError:'This camera mode is unavailable. Try the other lens.'
   }
   throw new Error(messages[error.name]||error.message||'Could not start the camera.')
  }
 }

 async capture(zoom=1){
  const video=this.video
  const track=this.stream?.getVideoTracks()[0]
  const {videoWidth:w,videoHeight:h,clientWidth:vw,clientHeight:vh}=video
  if(!track||track.readyState==='ended'||track.muted||video.readyState<2||!w||!h||!vw||!vh)
   throw new Error('Wait for a live picture, then try again.')
  // clientWidth and clientHeight measure the viewport before CSS zoom.
  const scale=Math.max(vw/w,vh/h)*(Number.isFinite(zoom)?Math.max(1,zoom):1)
  const sw=vw/scale, sh=vh/scale
  const canvas=document.createElement('canvas')
  canvas.width=Math.max(1,Math.round(sw))
  canvas.height=Math.max(1,Math.round(sh))
  const ctx=canvas.getContext('2d',{alpha:false})
  if(!ctx)throw new Error('Could not prepare the photo. Try again.')
  if(this.facing==='user'){
   ctx.translate(canvas.width,0)
   ctx.scale(-1,1)
  }
  ctx.drawImage(video,(w-sw)/2,(h-sh)/2,sw,sh,0,0,canvas.width,canvas.height)
  return new Promise((resolve,reject)=>{
   canvas.toBlob(blob=>{
    canvas.width=canvas.height=0
    if(blob)resolve(blob)
    else reject(new Error('Could not encode the photo. Try again.'))
   },'image/jpeg',.94)
  })
 }
}

function openCamera(){
 render()
 const panel=document.createElement('section')
 panel.id='snap';panel.ariaLabel='Snapmatic'
 panel.innerHTML=`
 <video playsinline muted autoplay></video>
 <div class="thirds"></div>
 <div class="snapHelp">Tap to focus. Use the shutter to take a photo.</div>
 <div class="snapCount"></div><div class="reticle" hidden></div>
 <div class="snapNotice"><span role="status">Opening camera…</span><button hidden class="retry">Retry</button></div>
 <div class="snapBar">
  <button class="leave">Exit</button>
  <button class="gridToggle" aria-pressed="true">Grid</button>
  <button class="shoot" aria-label="Take photo"></button>
  <button class="zoom" aria-label="Zoom">1×</button>
  <button class="flip">Flip</button>
 </div>
 <div class="proof" hidden>
  <img alt="Captured photo">
  <div class="proofActions"><button class="closeProof">Exit</button><button class="discard">Delete</button><button class="share">Save</button><button class="redo">Redo</button></div>
  <a hidden download></a>
 </div>
 <div class="curtains" aria-hidden="true"></div>`
 stage.replaceChildren(panel)
 const find=s=>panel.querySelector(s),video=find('video'),camera=new SnapStream(video)
 const note=find('.snapNotice'),retry=find('.retry'),proof=find('.proof'),save=find('.share'),link=find('a')
 let facing='environment',zoom=1,ready=false,photo,url,busy=false,closed=false,focusTimer,helpTimer,session=0
 let count=0
 try{count=Number(localStorage.snapCount)||0}catch{}
 function counter(){find('.snapCount').textContent=count+' / 96  ★'}
 counter()
 function release(){
  if(url)URL.revokeObjectURL(url)
  url=null;photo=null;link.removeAttribute('href');find('img').removeAttribute('src')
 }
 function leave(){
  if(closed)return
  closed=true;session++;camera.stop();release();clearTimeout(focusTimer);clearTimeout(helpTimer)
  window.removeEventListener('pagehide',leave)
  document.removeEventListener('visibilitychange',visibility)
  document.removeEventListener('keydown',keys)
  
  panel.remove();go('Home');play('back')
 }
 function visibility(){
  if(document.hidden&&proof.hidden&&!busy){
   session++;camera.stop();ready=false;panel.classList.remove('live')
   show('Camera paused',true)
  }
 }
 function keys(e){if(e.key==='Escape')leave()}
 window.addEventListener('pagehide',leave)
 document.addEventListener('visibilitychange',visibility)
 document.addEventListener('keydown',keys)
 function show(text,again=false){
  panel.classList.remove('loading')
  note.hidden=false;note.querySelector('span').textContent=text;retry.hidden=!again
 }
 function scale(){
  video.style.transform='scale('+zoom+')'
  find('.zoom').textContent=zoom+'×'
 }
 const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 async function start(initial=false){
  const id=++session
  ready=false;busy=false;proof.hidden=true;panel.classList.remove('live','reviewing')
  show('Opening camera…');scale();find('.reticle').hidden=true
  panel.classList.add('loading')
  try{
   // Start permission and stream acquisition in the original tap.
   const [result]=await Promise.all([camera.start(facing),delay(initial?550:0)])
   if(closed||session!==id)return
   const track=camera.stream.getVideoTracks()[0]
   if(track.readyState==='ended'||track.muted){camera.stop();throw Error('Camera interrupted. Try again.')}
   panel.classList.remove('loading')
   facing=result;ready=true;note.hidden=true;panel.classList.add('live')
   camera.stream.getVideoTracks()[0].onended=()=>{
    if(!closed&&id===session&&ready){ready=false;camera.stop();panel.classList.remove('live');show('Camera interrupted',true)}
   }
   const hint=find('.snapHelp')
   hint.textContent=camera.stream.getVideoTracks()[0].getCapabilities?.().pointsOfInterest?'Tap to focus. Use the shutter to take a photo.':'Use the shutter to take a photo. Tap Flip for a self portrait.'
   hint.hidden=false;clearTimeout(helpTimer);helpTimer=setTimeout(()=>hint.hidden=true,3500)
  }catch(err){
   if(!closed&&id===session)show(err.message,window.isSecureContext)
  }
 }
 find('.leave').onclick=leave
 find('.closeProof').onclick=leave
 retry.onclick=()=>{unlock();start()}
 find('.flip').onclick=()=>{
  if(!ready||busy)return
  play('move');facing=facing==='user'?'environment':'user';zoom=1;start()
 }
 find('.zoom').onclick=()=>{if(ready&&!busy){zoom=zoom===1?1.5:zoom===1.5?2:1;scale();play('move')}}
 find('.gridToggle').onclick=e=>{
  const hidden=panel.classList.toggle('noGrid')
  e.currentTarget.setAttribute('aria-pressed',String(!hidden));play('move')
 }
 video.onclick=e=>{
  if(!ready||busy)return
  const mark=find('.reticle'),bounds=panel.getBoundingClientRect()
  const px=e.clientX-bounds.left,py=e.clientY-bounds.top
  mark.hidden=false;mark.style.left=px+'px';mark.style.top=py+'px'
  clearTimeout(focusTimer);focusTimer=setTimeout(()=>mark.hidden=true,800)
  const track=camera.stream.getVideoTracks()[0]
  if(track.getCapabilities?.().pointsOfInterest){
   const ratio=Math.max(video.clientWidth/video.videoWidth,video.clientHeight/video.videoHeight)*zoom
   const x=.5+(px-video.clientWidth/2)/(video.videoWidth*ratio)*(facing==='user'?-1:1)
   const y=.5+(py-video.clientHeight/2)/(video.videoHeight*ratio)
   track.applyConstraints({advanced:[{pointsOfInterest:[{x,y}]}]}).catch(()=>{})
  }
 }
 find('.shoot').onclick=async()=>{
  if(!ready||busy)return
  busy=true;unlock()
  try{
   ready=false
   panel.classList.add('exposing')
   play('shutter')
   const reopen=delay(100+1270)
   video.pause()
   const shot=camera.capture(zoom)
   const blob=await shot
   if(closed)return
   photo=new File([blob],'Snapmatic-'+Date.now()+'.jpg',{type:'image/jpeg'})
   url=URL.createObjectURL(photo);link.href=url;link.download=photo.name
   const still=find('img')
   still.src=url
   await Promise.all([still.decode(),delay(115)])
   if(closed)return
   camera.stop()
   await reopen
   if(closed)return
   panel.classList.remove('live');panel.classList.add('reviewing')
   proof.hidden=false
   let counted=false
   function record(){
    if(counted)return
    counted=true;count=count%96+1;counter()
    
    try{localStorage.snapCount=count}catch{}
   }
   save.onclick=async()=>{
    try{
     if(navigator.canShare?.({files:[photo]}))await navigator.share({files:[photo]})
     else link.click()
    }catch(err){
     if(err.name==='AbortError')return
     link.click()
    }
    record();play('select')
   }
   panel.classList.add('reopening')
   await delay(100)
  }catch(err){
   if(!closed){ready=false;camera.stop();release();panel.classList.remove('live','reviewing');show(err.message,true)}
  }finally{busy=false;panel.classList.remove('exposing','reopening')}
 }
 find('.discard').onclick=()=>{play('back');zoom=1;release();start()}
 find('.redo').onclick=()=>{play('move');release();start()}
 start(true)
}
