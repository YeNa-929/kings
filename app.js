const heroes=[[1,"Kasel","카셀"],[2,"Frey","프레이"],[3,"Cleo","클레오"],[4,"Roi","로이"],[5,"Gau","가우"],[7,"Lakrak","라크락"],[8,"Kaulah","카울라"],[9,"Epis","에피스"],[10,"Selene","셀레네"],[11,"Maria","마리아"],[12,"Miruru","미르르"],[13,"Lorraine","로레인"],[15,"Clause","클라우스"],[16,"Rephy","레피"],[17,"Dimael","디마엘"],[18,"Reina","레이나"],[20,"Demia","데미아"],[21,"Naila","네일라"],[22,"Rodina","로지나"],[23,"Morrah","모라"],[24,"Baudouin","보두앵"],[25,"Jane","제인"],[27,"Leo","레오"],[29,"Luna","루나"],[30,"Ell","라이아스"],[31,"Arch","아르크"],[34,"Annette","아네트"],[44,"Priscilla","프리실라"],[63,"Sonia","소니아"],[65,"Mirianne","미리안느"],[71,"Kirze","키르제"]]
const $=id=>document.getElementById(id),say=t=>$('msg').textContent=t
let deck=[],socket,me,key,loaded,heart
const audioFiles=fetch('audio/events.json').then(r=>r.json()).catch(()=>({}))
const music=new Audio(),voice=new Audio()
music.loop=true
function bgm(track){
 if(music.dataset.track===track&&!music.paused)return
 if(music.dataset.track!==track){music.dataset.track=track;music.src='audio/'+track+'.mp3'}
 music.play().catch(()=>{})
}
function selectVoice(name){
 bgm('PVPWindowBGM')
 voice.pause()
 voice.src='audio/Select.Hero.'+name+'.wav'
 voice.play().catch(()=>{})
}
async function playCue(code){
 const file=(await audioFiles)[code]
 if(!file)return
 const sound=new Audio('audio/'+encodeURIComponent(file))
 await sound.play().catch(()=>{})
}
window.addEventListener('pagehide',()=>{music.pause();voice.pause();socket?.close()})
const faces=heroes.map(([id,n,label])=>{
 const b=document.createElement('button')
 b.innerHTML='<img src="portraits/'+n+'.png" alt=""><span>'+label+'</span><em></em>'
 b.onclick=()=>{if(socket)return;const i=deck.indexOf(id);if(i>=0)deck.splice(i,1);else if(deck.length<4){deck.push(id);selectVoice(n)};draw()}
 $('list').append(b);return b
})
function draw(){
 faces.forEach((b,i)=>{const j=deck.indexOf(heroes[i][0]);b.classList.toggle('picked',j>=0);b.setAttribute('aria-pressed',j>=0);b.querySelector('em').textContent=j<0?'':j+1})
 $('join').disabled=!!socket||deck.length!==4||!$('nick').validity.valid
 $('join').textContent=deck.length===4?'로비 입장':'편성 '+deck.length+' / 4'
 $('team').textContent=deck.map(id=>heroes.find(h=>h[0]===id)[2]).join(' · ')
}
function send(type,id){if(socket?.readyState===1)socket.send(JSON.stringify({type,id,key}))}
function row(ids){return ids.map(id=>faces[heroes.findIndex(h=>h[0]===id)].innerHTML.replace(/<em>.*?<\/em>/,'')).map(s=>'<div>'+s+'</div>').join('')}
function leave(){send('leave');$('battle').hidden=true;$('lobby').hidden=false}
$('again').onclick=leave
$('exit').onclick=()=>socket?.close()
$('nick').oninput=draw
$('join').onclick=()=>{
 if(socket)return
 const ws=socket=new WebSocket('wss://crest-four-arena.tower-defense-web.workers.dev/lobby')
 say('연결 중');draw()
 ws.onopen=()=>{ws.send(JSON.stringify({name:$('nick').value.trim(),deck}));heart=setInterval(()=>send('ping'),20000)}
 ws.onclose=e=>{clearInterval(heart);bgm("PVPWindowBGM");socket=null;key=loaded=null;$('pick').hidden=false;$('battle').hidden=$('lobby').hidden=true;say(e.reason||'로비 연결 종료');draw()}
 ws.onmessage=async e=>{
 const g=JSON.parse(e.data)
 if(g.type==='joined'){me=g.id;$('pick').hidden=true;$('lobby').hidden=false;say('온라인');$('mine').textContent=$('team').textContent;return}
 if(g.type==='notice')return say(g.text)

 if(g.type==='preload'){
 const k=loaded=key=g.key
 try{await preload(g.ids,k);if(key===k){send('loaded');say('상대방 로딩 대기 중')}}
 catch(error){console.error(error);if(key===k){send('loaded');say('3D 로딩 실패 · 편성 화면으로 진행')}}
 return}
 if(g.type==='paired'&&g.key===key){showTeams(g);bgm('ArenaBattle01BGM');say('전투 중');return}
 if(g.type==='tick'&&g.key===key){tick(g);return}
 if(g.type!=='list')return
 key=g.key
 if(!['paired','finished'].includes(g.status)){bgm('PVPWindowBGM');$('battle').hidden=true;$('lobby').hidden=false}
 $('people').replaceChildren();$('invite').replaceChildren()
 const btn=(el,t,fn)=>{let b=document.createElement('button');b.textContent=t;b.onclick=fn;el.append(b)}
 const prompt=$('invite')
 if(key&&!['paired','finished'].includes(g.status)){
 prompt.textContent=g.status==='received'?g.peer+'님이 전투를 신청했습니다.':g.status==='sent'?g.peer+'님의 응답 대기 중':'양쪽 영웅 로딩 중'
 if(g.status==='received')btn(prompt,'수락',()=>send('accept'))
 btn(prompt,g.status==='received'?'거절':'취소',leave)
 }
 for(const u of g.users){
 const r=document.createElement('div');r.className='bar person'
 r.textContent=u.name+(u.id===me?' (나)':'')
 const state=document.createElement('span');state.textContent=({idle:'대기 중',paired:'전투 중',finished:'전투 종료',sent:'신청 중',received:'응답 중',loading:'로딩 중'})[u.status]
 r.append(state)
 if(!key&&u.status==='idle'&&u.id!==me)btn(r,'전투 신청',()=>{say('온라인');send('invite',u.id)})
 $('people').append(r)
 }

 }
}

// Runtime for the original bone matrices sampled by ArenaBuild.WebModels.
const scene=$('game'),gl=scene.getContext('webgl2',{alpha:true,antialias:true})
let program,boneTex,actors=[],frames=[],battleState,side=0,animLoop,matchKey,assets=new Map()
function shader(type,src){
 const s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\n'+src);gl.compileShader(s)
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
 gl.attachShader(program,s)
}
function initGL(){
 program=gl.createProgram()
 shader(gl.VERTEX_SHADER,`precision highp float;
 layout(location=0) in vec3 pos;layout(location=1) in vec2 uv;
 layout(location=2) in vec4 bones;layout(location=3) in vec4 weights;
 uniform highp sampler2D pose; uniform vec4 at;out vec2 v;
 vec3 skin(int n){vec4 p=vec4(pos,1.);
 return vec3(dot(texelFetch(pose,ivec2(0,n),0),p),dot(texelFetch(pose,ivec2(1,n),0),p),dot(texelFetch(pose,ivec2(2,n),0),p));}
 void main(){vec3 p=vec3(0.);for(int i=0;i<4;i++){if(weights[i]>0.)p+=weights[i]*skin(int(bones[i]));}
 float x=p.z*at.z+p.x*at.w;float z=p.z*at.w-p.x*at.z;
 gl_Position=vec4(at.x+x*.155,at.y+p.y*.34+z*.13,(at.y+z*.12-p.y*.05)*.5,1.);v=uv;}`)
 shader(gl.FRAGMENT_SHADER,`precision highp float;uniform sampler2D diffuse;uniform float flash;in vec2 v;out vec4 color;
 void main(){vec3 rgb=texture(diffuse,v).rgb;color=vec4(mix(rgb,vec3(1.),flash),1.);}`)
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST)
 gl.uniform1i(gl.getUniformLocation(program,'pose'),1);gl.uniform1i(gl.getUniformLocation(program,'diffuse'),0)
 boneTex=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,boneTex)
 for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST)
 gl.activeTexture(gl.TEXTURE0)
}
async function model(name){
 const response=await fetch('models/'+name+'.gz')
 if(!response.ok)throw Error(name+' '+response.status)
 let data=await response.arrayBuffer()
 if(new Uint8Array(data)[0]===31)data=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const dv=new DataView(data);let p=0
 const int=()=>{p+=4;return dv.getInt32(p-4,true)},float=()=>{p+=4;return dv.getFloat32(p-4,true)},read=n=>{const view=new Uint8Array(data,p,n);p+=n;return view}
 const textures=[],draws=[],buffers=[],clips=[]
 for(let i=int();i>0;i--){
 const img=await createImageBitmap(new Blob([read(int())],{type:'image/png'}))
 const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);img.close()
 gl.generateMipmap(gl.TEXTURE_2D);textures.push(t)
 }
 function buffer(target,bytes){const b=gl.createBuffer();buffers.push(b);gl.bindBuffer(target,b);gl.bufferData(target,bytes,gl.STATIC_DRAW);return b}
 for(let i=int();i>0;i--){
 const vb=buffer(gl.ARRAY_BUFFER,read(int()*52))
 for(let j=int();j>0;j--){
 const tex=textures[int()],n=int(),vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb)
 for(let l=0;l<4;l++){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,[3,2,4,4][l],gl.FLOAT,false,52,[0,12,20,36][l])}
 buffer(gl.ELEMENT_ARRAY_BUFFER,read(n*4));draws.push({tex,n,vao});gl.bindVertexArray(null)
 }}
 const bones=int()
 for(let k=0;k<9;k++){const count=int();if(!count){clips.push(null);continue}
 const len=float()*1000,values=new Float32Array(read(count*bones*48).slice().buffer)
 clips.push({count,len,values})}
 if(p!==data.byteLength||!clips[0])throw Error('model '+name)
 return {bones,clips,draws,dispose(){textures.forEach(t=>gl.deleteTexture(t));buffers.forEach(b=>gl.deleteBuffer(b));draws.forEach(d=>gl.deleteVertexArray(d.vao))}}
}
const code=id=>heroes.find(x=>x[0]===id)[1],label=id=>heroes.find(x=>x[0]===id)[2]
async function preload(ids,k){
 if(!gl)return
 if(!program)initGL()
 for(const [n,m] of assets)if(!ids.map(code).includes(n)){m.dispose();assets.delete(n)}
 const list=[...new Set(ids.map(code))].filter(n=>!assets.has(n))
 let done=0
 async function task(){while(list.length&&key===k){
 const n=list.pop(),m=await model(n);if(key!==k){m.dispose();return}
 assets.set(n,m);say('영웅 로딩 '+(++done)+' / '+new Set(ids).size)
 }}
 await Promise.all([task(),task(),task()])
}
function startScene(ids){
 cancelAnimationFrame(animLoop)
 let prev=performance.now()
 document.querySelectorAll('.hp,.amount,.burst').forEach(el=>el.remove())
 actors=ids.map((id,i)=>{const own=(i>>2)===side,dir=own?1:-1
 const melee=[1,4,5,9,15,18,20,21,23,25,44,63,71].includes(id)
 const bar=document.createElement('div');bar.className='hp'+(own?'':' foe');bar.innerHTML='<u></u>';$('stage').append(bar)
 return {id,m:assets.get(code(id)),dir,bar,melee,x:-dir*(1.02+.065*(i%4)),lane:.045-(i%4)*.175,y:.045-(i%4)*.175,clip:0,time:0,flash:0}})
 if(!gl||!program)return
 gl.viewport(0,0,scene.width,scene.height)
 const at=gl.getUniformLocation(program,'at'),flash=gl.getUniformLocation(program,'flash')
 function frame(now){
 if($('battle').hidden)return
 const dt=Math.min(60,now-prev);prev=now
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 for(const a of actors){
 if(!a.m)continue
 const {clips,bones,draws}=a.m
 const t=actors[a.target],enemy=t&&t.dir!==a.dir&&t.clip!==6
 let x=-a.dir*(a.melee?.15:.55+Math.round((.045-a.lane)/.175)%2*.17)
 if(enemy&&a.melee)x=t.x-a.dir*.27
 const dy=(enemy&&a.melee&&!t.melee?t.lane*.74+a.lane*.26:a.lane)-a.y,dx=x-a.x,run=a.clip<6&&Math.hypot(dx,dy)>.018
 if(run)a.y+=Math.sign(dy)*Math.min(Math.abs(dy),dt*.0012)
 if(run)a.x+=Math.sign(dx)*Math.min(Math.abs(dx),dt*.00094)
 a.bar.style.left=(50+a.x*50)+'%';a.bar.style.top=(20-a.y*40)+'%'
 let elapsed=Math.max(0,now-a.time)
 if(a.clip>0&&a.clip<6&&elapsed>=a.duration)a.clip=0
 const k=run&&clips[8]?8:a.clip,clip=clips[k]||(k===4&&clips[3])||clips[1]||clips[0]
 const phase=k===0||k===8?(now%clip.len)/clip.len:Math.min(1,elapsed/(k>=6?clip.len:a.duration))
 const f=phase*(clip.count-1),size=bones*12,idx=Math.floor(f)*size,end=Math.min(idx+size,clip.values.length-size)
 const pose=a.pose??=new Float32Array(size),mix=f%1
 for(let h=0;h<size;h++)pose[h]=clip.values[idx+h]*(1-mix)+clip.values[end+h]*mix
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,boneTex)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,3,bones,0,gl.RGBA,gl.FLOAT,pose)
 gl.activeTexture(gl.TEXTURE0)
 gl.uniform4f(at,a.x,a.y,a.dir*.94,-.341)
 gl.uniform1f(flash,Math.max(0,(a.flash-now)/200))
 for(const d of draws){gl.bindVertexArray(d.vao);gl.bindTexture(gl.TEXTURE_2D,d.tex);gl.drawElements(gl.TRIANGLES,d.n,gl.UNSIGNED_INT,0)}
 }
 animLoop=requestAnimationFrame(frame)
 }
 animLoop=requestAnimationFrame(frame)
}

let fxMap={},voices={},lastHit=0
audioFiles.then(files=>{fxMap=files})
function cue(kind,a,type){
 if(!a)return
 const k=kind+'.Hero.'+code(a.id)+'.'+type
 const file=fxMap[k]?k:Object.keys(fxMap).find(x=>x.startsWith(k+'-')||x.startsWith(k+'_'))
 if(file)playCue(file)
}
function showTeams(g){
 side=g.side;const ids=side?[...g.deck,...deck]:[...deck,...g.deck]
 $('other').textContent=g.enemy;$('my').textContent=$('nick').value
 $('battle').hidden=false;$('lobby').hidden=true;$('again').textContent='로비 복귀'
 $('log').textContent='';$('clock').textContent='1:30'
 $('panel').replaceChildren();$('damage').textContent='DPS'
 startScene(ids)
 for(let j=side*4;j<side*4+4;j++){
 const id=ids[j],item=document.createElement('div');item.className='fighter';item.id='f'+j
 const row=document.createElement('div');row.textContent=label(id);const d=document.createElement('span');d.id='d'+j;row.append(d);$('damage').append(row)
 item.innerHTML='<img src="battle/p'+id+'.png" alt=""><button class="auto" aria-label="'+label(id)+' 자동 스킬"></button><div class="vitals"><u></u><u></u></div>'
 const auto=item.querySelector('button')
 const command=data=>{if(socket?.readyState===1)socket.send(JSON.stringify({...data,unit:j%4,key}))}
 auto.onclick=()=>command({type:'auto',on:!auto.classList.contains('on')})
 for(let slot=1;slot<=3;slot++){
 const button=document.createElement('button');button.className='skill';button.disabled=true
 button.style.backgroundImage='url(battle/s'+id+'_'+slot+'.png)'
 button.onclick=()=>command({type:'skill',slot});item.append(button)
 }
 $('panel').append(item)
 }
}
function burst(a,slot,target){
 const im=new Image();im.className='burst';im.src='battle/f'+a.id+'_'+slot+'.png'
 im.style.left=(50+target.x*50)+'%';im.style.top=(35-target.y*40)+'%'
 $('stage').append(im);setTimeout(()=>im.remove(),700)
}
function tick(g){
 if($('battle').hidden||!actors.length)return
 const now=performance.now(),sec=Math.max(0,Math.ceil((90000-g.t)/1000))
 $('clock').textContent=g.win==null?Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'):g.win===-1?'무승부':g.win===side?'승리':'패배'
 document.querySelectorAll('.total').forEach((el,k)=>{
 const group=g.units.filter((u,j)=>((j>>2)===side)===!!k)
 const sum=p=>group.reduce((v,u)=>v+u[p],0),hp=sum('hp'),pct=100*hp/sum('max')
 el.querySelector('span').textContent=hp.toLocaleString()+' / '+sum('max').toLocaleString()+'  ('+Math.ceil(pct)+'%)'
 el.querySelector('u').style.clipPath='inset(0 '+(100-pct)+'% 0 0)'
 })
 for(let j=0;j<8;j++){
 const u=g.units[j],el=$('f'+j),bar=actors[j].bar
 bar.hidden=!u.hp;bar.firstChild.style.width=(100*u.hp/u.max)+'%'
 if(!el)continue
 $('d'+j).textContent=(u.dps||0).toLocaleString()
 const auto=el.querySelector('.auto');auto.classList.toggle('on',!!u.auto);auto.setAttribute('aria-pressed',!!u.auto);auto.disabled=!u.hp||g.win!=null
 el.classList.toggle('out',u.hp<=0)
 el.querySelector('u').style.width=(100*u.hp/u.max)+'%'
 el.querySelector('u+u').style.width=(u.mp/60)+'%'
 el.querySelectorAll('.skill').forEach((b,z)=>{
 const [cost,cd]=u.skills[z]
 b.disabled=g.win!=null||!u.hp||u.mp<cost||cd>0
 b.classList.toggle('queued',u.queued===z+1)
 b.textContent=cd>0?Math.ceil(cd/1000):u.queued===z+1?'예약':''
 b.title='스킬 '+(z+1)+' · 마나 '+cost/1000
 })
 }
 for(const [type,i,j,value,slot,critical] of g.events){
 const a=actors[i],target=actors[j]
 if(type==='cast'){
 a.time=now;a.clip=value+1;a.target=j;a.duration=critical||900
 if(value)burst(a,value,a)
 a.action=value?'Skill'+value:'Attack1'
 if(value||now-(voices[i]||-3000)>4500){cue('Voice',a,a.action);voices[i]=now}
 if(value)$('log').textContent=label(a.id)+' · 스킬 '+value+' → '+label(target.id)
 }else if(type==='weapon'){
 $('f'+i)?.classList.add('proc');setTimeout(()=>$('f'+i)?.classList.remove('proc'),650)
 }else if(type==='hit'||type==='heal'){
 if(type==='hit'){
 target.flash=now+75
 if(now-lastHit>100){cue('Hit',a,slot?'Skill'+slot:'Attack1');lastHit=now}
 if(!target.clip){target.time=now;target.clip=5;target.duration=320}
 }
 if(slot>0&&slot<=3&&now-(target.effect||-500)>230){burst(a,slot,target);target.effect=now}
 const number=document.createElement('b')
 number.className='amount '+type+(critical?' crit':'')
 number.textContent=(type==='heal'?'+':'−')+value
 number.style.left=(50+target.x*50)+'%';number.style.top=(34-target.y*40)+'%'
 $('stage').append(number);setTimeout(()=>number.remove(),780)
 }else if(type==='dead'){a.time=now;a.clip=6;cue('Voice',a,'Dead1')}
 }
 if(g.win!=null){
 $('log').textContent='전투 종료 · '+$('clock').textContent
 say($('clock').textContent)
 const victor=actors.find((a,i)=>g.units[i].hp&&i>>2===g.win)
 if(victor)cue('Voice',victor,'Victory1')
 actors.forEach((a,i)=>{if(g.units[i].hp&&(i>>2)===g.win){a.clip=7;a.time=now}})
 }
}

draw()
