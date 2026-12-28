const apps=['Mail','Messages','Contacts','Phone','Garage','Settings','Snapmatic','Internet','Services']
const icons={
Mail:'M6 17H58L32 36Z M6 21L23 34L6 48Z M58 21V48L41 34Z M9 49L26 36L32 41L38 36L55 49Z',
Messages:'M17 48L11 56L14 42C-10 5 61 -5 58 31Q56 52 24 48Z',
Contacts:'M10 0H14V64H10Z M21 49V44Q21 39 31 36V33Q19 13 36 13Q52 13 41 33V36Q52 39 52 44V49Z',
Phone:'M11 11Q16 7 20 9L27 22L21 28Q24 36 36 42L42 36L56 43Q57 54 46 56C26 54 6 29 11 11Z',
Garage:'M6 27L32 8L58 27V55H52V29H12V55H6Z M16 43L20 33H44L48 43V54H42V51H22V54H16Z M21 42H43L40 36H24Z M20 45V48H25V45Z M39 45V48H44V45Z',
Settings:'M27 5H37L39 12L45 15L52 12L58 22L52 28V36L58 42L52 52L44 49L39 52L37 59H27L25 52L19 49L12 52L6 42L12 36V28L6 22L12 12L19 15L25 12Z M32 17A15 15 0 1 0 32 47A15 15 0 1 0 32 17 M32 23A9 9 0 1 0 32 41A9 9 0 1 0 32 23',
Snapmatic:'M5 18H18L22 11H42L46 18H59V53H5Z M32 21A14 14 0 1 0 32 49A14 14 0 1 0 32 21 M32 26A9 9 0 1 0 32 44A9 9 0 1 0 32 26 M9 22V26H16V22Z',
Internet:'M32 6A26 26 0 1 0 32 58A26 26 0 1 0 32 6 M32 11A21 21 0 1 0 32 53A21 21 0 1 0 32 11 M8 29H56V34H8Z M30 9Q11 32 30 55H35Q17 32 35 9Z M36 9Q54 32 36 55H31Q49 32 31 9Z',
Services:'M4 32Q32 -6 60 32Q32 70 4 32Z M32 20A12 12 0 1 0 32 44A12 12 0 1 0 32 20 M32 26A6 6 0 1 0 32 38A6 6 0 1 0 32 26',
Mechanic:'M54 9L42 21L33 13L45 1Q22 -1 24 24L4 44Q-3 54 9 60Q15 63 21 56L40 36Q62 36 54 9Z M12 47A4 4 0 1 0 12 55A4 4 0 1 0 12 47',
Back:'M4 30L29 8V21Q60 20 56 56Q51 36 29 36V49Z',
Plus:'M27 9H37V27H55V37H37V55H27V37H9V27H27Z',
Down:'M5 17L32 43L59 17V30L32 56L5 30Z',
End:'M4 43V31Q32 9 60 31V43H45L42 34H22L19 43Z',
Home:'M3 32L32 6L61 32H53V56H37V39H27V56H11V32Z',
Check:'M4 32L12 24L25 37L52 9L60 17L25 53Z'
}
const colors=['#ff6917','#24bb21','#ff8734','#1260da','#f79c05','#8589a0','#eca120','#0286c6','#b00535']
const roster=['Agent 14','Assistant','Atomic Blimp','Downtown Cab Co.','Emergency Services','Mechanic','Merryweather','Mors Mutual Insurance','Pegasus']
const defaults={mechanic:roster.indexOf('Mechanic'),people:roster,cars:['Comet S2','Elegy Retro','Jester Classic','Sultan RS','Turismo R'],wall:0,photo:'',sound:true}
const svg=(w,h,s)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+s+'</svg>'
const glyph=(name,color)=>'<path fill-rule="evenodd" fill="'+color+'" d="'+icons[name]+'"/>'
function tile(i){
let c=colors[i],name=apps[i]
return svg(64,64,`<defs><linearGradient id="t${i}" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".54"/><stop offset=".52" stop-color="#fff" stop-opacity=".04"/><stop offset="1" stop-opacity=".32"/></linearGradient></defs><rect width="64" height="64" rx="11" fill="${c}"/><rect width="64" height="64" rx="11" fill="url(#t${i})"/><rect x="1" y="1" width="62" height="62" rx="10" stroke="white" stroke-opacity=".55" fill="none"/>${glyph(name,i===2?'#791335':i===5?'#212133':'#fff')}<path fill="white" opacity=".17" d="M2 32V11Q2 2 11 2H53Q62 2 62 11V24Q35 20 2 32Z"/>`)
}
function facets(theme){
let palette=[['#61f5ff','#009cfa','#102eb5'],['#ffdc84','#fc5875','#530888'],['#82ffcf','#009e99','#002a50']][theme]||[]
let body=`<defs><linearGradient id="sky" x2=".6" y2="1"><stop stop-color="${palette[0]}"/><stop offset=".52" stop-color="${palette[1]}"/><stop offset="1" stop-color="${palette[2]}"/></linearGradient></defs><rect width="390" height="554" fill="url(#sky)"/>`
let p=(x,y)=>[x*100+Math.round(38*Math.sin(x*5+y*3)),y*100+Math.round(40*Math.cos(y*7+x*3))].join(',')
for(let x=-1;x<5;x++)for(let y=-1;y<6;y++)for(let j=0;j<2;j++){
let f=Math.sin(87*x+34*y+j*55)
body+='<polygon points="'+[p(x,y),p(x+1,y+1),p(x+j,y+1-j)].join(' ')+'" fill="'+(f>0?'white':'#001793')+'" opacity="'+Math.abs(f*.23)+'"/>'
}
return svg(390,554,body)
}
function scene(state,data=defaults,who=data.mechanic,car=0,clock='20:22',day='Sat',elapsed='00:04',app=-1){
let a=[],person=data.people[who],home=state==='Home',list=state==='Contacts',menu=state==='Garage',live=state==='Connected',dial=state==='Calling'
function art(name,x,y,w,h,body,action){a.push({name,x,y,w,h,body,action})}
function rect(name,y,h,c,x=0,w=390){art(name,x,y,w,h,svg(w,h,`<rect width="${w}" height="${h}" fill="${c}"/>`))}
function label(text,x,y,size,c='#fff',center=false,bold=true,w=360){a.push({text,x,y,size,c,center,bold,w})}
function icon(name,x,y,size,c,action){art(name,x,y,size,size,svg(64,64,glyph(name,c)),action)}
rect('Base',0,844,'#06070e')
rect('Status',0,70,'#000000')
art('Signal',18,38,51,19,svg(51,19,'<path fill="white" d="M0 18V14H4V18ZM6 18V10H10V18ZM12 18V6H16V18ZM18 18V2H22V18ZM30 4H50V15H39L34 19V15H30Z"/>'))
label(day,77,47,17,'#fff');label(clock,195,47,21,'#fff',true)
art('Battery',335,39,36,17,svg(36,17,'<rect x="1" y="1" width="30" height="15" rx="3" fill="none" stroke="white" stroke-width="2"/><path fill="white" d="M4 4H25V13H4ZM33 5H36V12H33Z"/>'))
rect('Title',70,70,list?'#486aa1':'#2958ce');rect('Gloss',70,33,list?'#7195cc':'#457df1')
label(home?(apps[app]||'Home'):list?'Contacts':menu?'Personal Vehicle':'Phone',195,105,29,'#fff',true,!list)
if(home){
art('Wallpaper',0,140,390,554,facets(data.wall))
apps.forEach((name,i)=>{
let x=40+i%3*111,y=205+Math.floor(i/3)*163
if(i===app)art('Focus',x-6,y-6,100,100,svg(100,100,'<rect x="2" y="2" width="96" height="96" rx="19" fill="none" stroke="white" stroke-width="4"/>'))
art(name,x,y,88,88,tile(i),'app'+i)
let count=[3,5,0,0,2,0,0,0,1][i]
if(count){art('Badge',x-9,y-9,28,28,svg(28,28,'<circle cx="14" cy="14" r="13" fill="#ec1642" stroke="white"/>'));label(String(count),x+5,y+5,16,'white',true)}
})
}else if(list){
rect('Paper',140,554,'#f7f8fb')
data.people.forEach((n,i)=>{
let y=140+i*92
rect('Contact',y,91,i===who?'#377be4':'#f7f8fb')
rect('Portrait',y+10,71,i===data.mechanic?'#1e2c47':colors[(i+3)%9],11,71)
if(i===data.mechanic)icon('Mechanic',23,y+22,48,'#fff')
else label(n.slice(0,1).toUpperCase(),46,y+45,35,'#fff',true)
label(n,99,y+45,25,i===who?'#fff':'#21283a',false,i===who,278)
})
}else{
art('Wallpaper',0,140,390,554,facets(data.wall))
rect('Call strip',166,128,'#0e1933')
icon(who===data.mechanic?'Mechanic':'Phone',22,191,76,'#fff')
label(person,119,208,29,'#fff',false,true,260)
label(dial?'DIALING…':state==='Ended'?'CALL ENDED':'CONNECTED',119,253,17,'#90dfff')
if(menu){
rect('Garage title',317,55,'#080f20');label('GARAGE',16,345,17,'#85c4ff');label((car+1)+' / '+data.cars.length,340,345,17,'#fff',true)
data.cars.forEach((n,i)=>{
let y=372+i*62
rect('Vehicle',y,62,i===car?'#ffffff':'#18243b')
label(n,19,y+31,22,i===car?'#101829':'#fff',false,false,320)
if(i===car)label('›',361,y+29,32,'#17243c',true)
})
}else{
icon(state==='Sent'?'Check':'Phone',141,367,108,'#fff')
label(state==='Sent'?data.cars[car]:live?elapsed:dial?'Calling…':'Call ended',195,533,30,'#fff',true)
if(state==='Sent')label('Delivery requested',195,585,20,'#fff',true)
}
}
rect('Controls',694,76,'#131522');rect('Reflection',694,36,'#282b40')
for(let x of [130,260])rect('Separator',703,57,'#757688',x,1)
if(list)art('Directory',44,711,42,42,svg(42,42,Array.from({length:9},(_,i)=>'<circle cx="'+(7+i%3*14)+'" cy="'+(7+Math.floor(i/3)*14)+'" r="5.6" fill="#ed7ccc"/>').join('')),'left')
else icon(home?'Settings':menu?'Down':'Garage',44,711,42,'#77c5ff','left')
icon(home?'Plus':list?'Phone':menu?'Check':'End',171,708,48,list?'#52c9fc':home||menu?'#7bff91':'#ff3253','center')
icon('Back',304,711,42,'#ff3153','back')
icon('Home',178,784,34,'#c7cbea','home')
return a
}
