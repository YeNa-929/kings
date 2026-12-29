const heroes=[[1,"Kasel","카셀"],[2,"Frey","프레이"],[3,"Cleo","클레오"],[4,"Roi","로이"],[5,"Gau","가우"],[7,"Lakrak","라크락"],[8,"Kaulah","카울라"],[9,"Epis","에피스"],[10,"Selene","셀레네"],[11,"Maria","마리아"],[12,"Miruru","미르르"],[13,"Lorraine","로레인"],[15,"Clause","클라우스"],[16,"Rephy","레피"],[17,"Dimael","디마엘"],[18,"Reina","레이나"],[20,"Demia","데미아"],[21,"Naila","네일라"],[22,"Rodina","로지나"],[23,"Morrah","모라"],[24,"Baudouin","보두앵"],[25,"Jane","제인"],[27,"Leo","레오"],[29,"Luna","루나"],[30,"Ell","라이아스"],[31,"Arch","아르크"],[34,"Annette","아네트"],[44,"Priscilla","프리실라"],[63,"Sonia","소니아"],[65,"Mirianne","미리안느"],[71,"Kirze","키르제"]]
const $=id=>document.getElementById(id),say=t=>$('msg').textContent=t
let deck=[],socket,me,key,loaded,heart
const audioFiles=fetch('audio/events.json').then(r=>r.json()).catch(()=>({}))
const music=new Audio(),voice=new Audio()
music.loop=true
const endCue=new Audio()
function bgm(track){
 endCue.pause();music.loop=true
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
let editing=false
const faces=heroes.map(([id,n,label])=>{
 const b=document.createElement('button')
 b.innerHTML='<img src="portraits/'+n+'.png" alt=""><span>'+label+'</span><em></em>'
 b.onclick=()=>{if(socket&&!editing)return;const i=deck.indexOf(id);if(i>=0)deck.splice(i,1);else if(deck.length<4){deck.push(id);selectVoice(n)};draw()}
 $('list').append(b);return b
})
function draw(){
 faces.forEach((b,i)=>{const j=deck.indexOf(heroes[i][0]);b.classList.toggle('picked',j>=0);b.setAttribute('aria-pressed',j>=0);b.querySelector('em').textContent=j<0?'':j+1})
 $('join').disabled=!!socket&&!editing||deck.length!==4||!$('nick').validity.valid
 $('join').textContent=deck.length===4?(editing?'편성 저장':'로비 입장'):'편성 '+deck.length+' / 4'
 $('team').textContent=deck.map(id=>heroes.find(h=>h[0]===id)[2]).join(' · ')
}
function send(type,id){if(socket?.readyState===1)socket.send(JSON.stringify({type,id,key}))}
function row(ids){return ids.map(id=>faces[heroes.findIndex(h=>h[0]===id)].innerHTML.replace(/<em>.*?<\/em>/,'')).map(s=>'<div>'+s+'</div>').join('')}
function leave(){send('leave');key=loaded=null;cancelAnimationFrame(animLoop);bgm('PVPWindowBGM');$('battle').hidden=true;$('lobby').hidden=false}
$('again').onclick=leave
function returnToPick(reason){
 const ws=socket
 editing=false;$('nick').disabled=false;socket=null;key=loaded=me=null;clearInterval(heart);cancelAnimationFrame(animLoop)
 if(ws){ws.onopen=ws.onclose=ws.onmessage=null;ws.close()}
 $('pick').hidden=false;$('battle').hidden=$('lobby').hidden=true
 $('people').replaceChildren();$('invite').replaceChildren();$('result')?.remove()
 bgm('PVPWindowBGM');say(reason||'영웅 편성');draw()
}
$('exit').onclick=()=>send('edit')
$('change').onclick=()=>send('edit')
$('disconnect').onclick=()=>returnToPick()
$('nick').oninput=draw
$('join').onclick=()=>{
 if(editing&&socket?.readyState===1){socket.send(JSON.stringify({type:'deck',deck}));return}
 if(socket)return
 const ws=socket=new WebSocket('wss://crest-four-arena.tower-defense-web.workers.dev/lobby')
 say('연결 중');draw()
 ws.onopen=()=>{ws.send(JSON.stringify({name:$('nick').value.trim(),deck}));heart=setInterval(()=>send('ping'),20000)}
 ws.onclose=e=>{if(socket===ws)returnToPick(e.reason||'로비 연결 종료')}
 ws.onmessage=async e=>{
 const g=JSON.parse(e.data)
 if(g.type==='joined'){me=g.id;$('pick').hidden=true;$('lobby').hidden=false;say('온라인');$('mine').textContent=$('team').textContent;return}
 if(g.type==='saved'){deck=g.deck;editing=false;$('pick').hidden=true;draw();$('mine').textContent=$('team').textContent;say('편성 저장 완료');return}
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
 $('exit').disabled=!['idle','finished'].includes(g.status)
 if(g.status==='editing'){
 if(!editing){editing=true;cancelAnimationFrame(animLoop);bgm('PVPWindowBGM');$('nick').disabled=true;$('battle').hidden=$('lobby').hidden=true;$('pick').hidden=false;draw();say('온라인 · 영웅 편성');window.scrollTo(0,0)}
 return
 }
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
 const state=document.createElement('span');state.textContent=({idle:'대기 중',editing:'편성 중',paired:'전투 중',finished:'전투 종료',sent:'신청 중',received:'응답 중',loading:'로딩 중'})[u.status]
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
 gl_Position=vec4(at.x+x*.115,at.y+p.y*.252+z*.13,(at.y+z*.12-p.y*.05)*.5,1.);v=uv;}`)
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
 const response=await fetch('models/'+name+'.gz?v=7')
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
 const byName=new Map()
 for(let i=int();i>0;i--){
 const tag=new TextDecoder().decode(read(int())),count=int(),len=float()*1000,values=new Float32Array(read(count*bones*48).slice().buffer)
 byName.set(tag.split('_').pop(),{tag,count,len,values})}
 const get=k=>byName.get(k)
 clips.push(get('Idle')||get('Astand'),get('Attack1')||get('Attack1-1'),get('Skill1'),get('Skill2'),get('Skill3'),get('Damage'),get('Dead'),get('Victory'),get('Run'))
 if(p!==data.byteLength||!clips[0])throw Error('model '+name)
 return {bones,byName,clips,draws,dispose(){textures.forEach(t=>gl.deleteTexture(t));buffers.forEach(b=>gl.deleteBuffer(b));draws.forEach(d=>gl.deleteVertexArray(d.vao))}}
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
 for(let slot=0;slot<=3;slot++){
 const stem=n+slot
 if(slot&&stem!=='Jane3')new Image().src='battle/fx'+stem+'.jpg?v=7'
 if(sheets['hit'+stem])new Image().src='battle/hit'+stem+'.jpg?v=7'
 }
 assets.set(n,m);say('영웅 로딩 '+(++done)+' / '+new Set(ids).size)
 }}
 await Promise.all([task(),task(),task()])
}
const ranks={"1":30,"2":10,"3":20,"4":30,"5":30,"7":20,"8":10,"9":30,"10":10,"11":20,"12":20,"13":20,"15":30,"16":10,"17":10,"18":30,"20":30,"21":30,"22":10,"23":30,"24":20,"25":30,"27":10,"29":10,"30":10,"31":10,"34":20,"44":30,"63":30,"65":20,"71":30}
function actionTrack(a,slot,id,parts){
 const m=a.m?.byName
 if(!m)return []
 if(!slot)return [m.get('Attack1-'+(id%100+1))||m.get('Attack1')].filter(Boolean)
 const tag='Skill'+slot
 // Compound clips are kept separate and use the asset's frame rate.
 const sequence=names=>names.map(n=>m.get(n)).filter(Boolean)
 if(id===2030)return sequence(['Skill3A','Skill3B','Skill3C'])
 if(id===2110)return sequence(['Skill1-a','Skill1-b'])
 if(id===430)return sequence(parts.map((_,i)=>'Skill2-'+(i+1)))
 if(id===420)return sequence(['Skill1-1'])
 if(id===1720)return sequence(['Skill2-1'])
 if(id===1810)return sequence(['Skill1-3'])
 if(id===910)return sequence(['Skill1-1','Skill1-2','Skill1-3'])
 if(!m.has(tag)&&m.has(tag+'-1'))return sequence([...m.keys()].filter(k=>k.startsWith(tag+'-')).sort())
 const matched=[...m.values()].filter(c=>/^(Skill|Attack)[123]_/.test(c.tag)&&!c.tag.includes('-')&&Math.abs(c.len-a.duration)<101)
 if(matched.length===1&&(!m.has(tag)||Math.abs(m.get(tag).len-a.duration)>101))return matched
 return sequence([tag])
}
function startScene(ids){
 cancelAnimationFrame(animLoop)
 let prev=performance.now()
 document.querySelectorAll('.hp,.amount,.burst').forEach(el=>el.remove())
 actors=ids.map((id,i)=>{const own=(i>>2)===side,dir=own?1:-1
 const rank=ranks[id],melee=rank===30
 const team=ids.slice((i>>2)*4,(i>>2)*4+4),row=team.filter(v=>ranks[v]===rank)
 const index=row.indexOf(id)-(row.length-1)/2,lane=-.245+index*.232+(rank===20?.089:0)
 const home=-dir*((melee?.104:rank===20?.46:.716)+Math.abs(index)*.036)
 const bar=document.createElement('div');bar.className='hp'+(own?'':' foe');bar.innerHTML='<u></u>';$('stage').append(bar)
 return {id,m:assets.get(code(id)),dir,bar,melee,x:-dir*(1.02+.065*(i%4)),home,lane,y:lane,clip:0,time:0,flash:0}})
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
 let x=a.home
 if(a.melee&&enemy&&!t.melee)x=t.x-a.dir*.217
 else if(a.melee&&!enemy&&a.target!=null)x=a.x
 const dy=(enemy&&a.melee&&!t.melee?t.lane*.74+a.lane*.26:a.lane)-a.y,dx=x-a.x,run=a.clip<6&&Math.hypot(dx,dy)>.018
 if(run)a.y+=Math.sign(dy)*Math.min(Math.abs(dy),dt*.0012)
 if(run)a.x+=Math.sign(dx)*Math.min(Math.abs(dx),dt*.00114)
 a.bar.style.left=(50+a.x*50)+'%';a.bar.style.top=(26-a.y*40)+'%'
 let elapsed=Math.max(0,now-a.time)
 if(a.clip>0&&a.clip<6&&elapsed>=a.duration)a.clip=0
 const k=run&&clips[8]&&a.clip<2?8:a.clip
 let clip=clips[k],pos=elapsed
 if(k>=1&&k<=4){
 pos*=a.speed||1
 clip=null
 for(const part of a.track||[]){
 if(pos<part.len){clip=part;break}
 pos-=part.len
 }
 }
 if(!clip)clip=clips[0]
 if(a.lastK!==clip){a.lastK=clip;a.change=now}
 const phase=clip===clips[0]||k===8?((now-a.change)%clip.len)/clip.len:Math.min(1,pos/clip.len)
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
 $('change').hidden=true
 side=g.side;const ids=side?[...g.deck,...deck]:[...deck,...g.deck]
 $('other').textContent=g.enemy;$('my').textContent=$('nick').value
 $('battle').hidden=false;$('lobby').hidden=true;$('again').textContent='로비 복귀'
 $('log').textContent='';$('clock').textContent='1:30'
 $('result')?.remove();$('panel').hidden=false;$('panel').style.display=''
 $('panel').replaceChildren();$('damage').textContent='DPS'
 startScene(ids)
 for(let j=side*4;j<side*4+4;j++){
 const id=ids[j],item=document.createElement('div');item.className='fighter';item.id='f'+j
 const row=document.createElement('div');row.textContent=label(id);const d=document.createElement('span');d.id='d'+j;row.append(d);$('damage').append(row)
 item.innerHTML='<img src="battle/p'+id+'.png" alt=""><button class="auto on" aria-label="'+label(id)+' 자동 스킬"></button><div class="vitals"><u></u><u></u></div>'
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
const sheets={"fxAnnette1":8,"fxAnnette2":8,"fxAnnette3":8,"fxArch1":8,"fxArch2":8,"fxArch3":8,"fxBaudouin1":8,"fxBaudouin2":8,"fxBaudouin3":8,"fxClause1":8,"fxClause2":8,"fxClause3":8,"fxCleo1":8,"fxCleo2":4,"fxCleo3":8,"fxDemia1":4,"fxDemia2":8,"fxDemia3":4,"fxDimael1":8,"fxDimael2":8,"fxDimael3":8,"fxEll1":8,"fxEll2":8,"fxEll3":8,"fxEpis1":8,"fxEpis2":8,"fxEpis3":4,"fxFrey1":4,"fxFrey2":8,"fxFrey3":8,"fxGau1":8,"fxGau2":4,"fxGau3":4,"fxJane1":8,"fxJane2":4,"fxKasel1":8,"fxKasel2":8,"fxKasel3":8,"fxKaulah1":4,"fxKaulah2":8,"fxKaulah3":8,"fxKirze1":8,"fxKirze2":8,"fxKirze3":4,"fxLakrak1":8,"fxLakrak2":8,"fxLakrak3":8,"fxLeo1":8,"fxLeo2":8,"fxLeo3":4,"fxLorraine1":8,"fxLorraine2":8,"fxLorraine3":4,"fxLuna1":8,"fxLuna2":8,"fxLuna3":8,"fxMaria1":8,"fxMaria2":8,"fxMaria3":4,"fxMirianne1":4,"fxMirianne2":8,"fxMirianne3":8,"fxMiruru1":8,"fxMiruru2":4,"fxMiruru3":4,"fxMorrah1":8,"fxMorrah2":8,"fxMorrah3":8,"fxNaila1":8,"fxNaila2":8,"fxNaila3":8,"fxPriscilla1":4,"fxPriscilla2":8,"fxPriscilla3":8,"fxReina1":8,"fxReina2":4,"fxReina3":4,"fxRephy1":4,"fxRephy2":4,"fxRephy3":8,"fxRodina1":8,"fxRodina2":8,"fxRodina3":8,"fxRoi1":8,"fxRoi2":8,"fxRoi3":8,"fxSelene1":8,"fxSelene2":8,"fxSelene3":8,"fxSonia1":8,"fxSonia2":8,"fxSonia3":8,"hitAnnette0":6,"hitAnnette1":4,"hitAnnette2":6,"hitAnnette3":6,"hitArch0":4,"hitArch1":6,"hitArch3":6,"hitBaudouin0":6,"hitBaudouin1":6,"hitBaudouin2":6,"hitBaudouin3":6,"hitClause2":6,"hitCleo0":6,"hitCleo1":6,"hitCleo2":6,"hitDemia0":6,"hitDemia1":6,"hitDemia3":6,"hitDimael1":6,"hitDimael2":6,"hitEll0":6,"hitEll1":4,"hitEll2":6,"hitEll3":6,"hitEpis0":6,"hitEpis1":6,"hitEpis2":6,"hitEpis3":4,"hitFrey0":6,"hitFrey1":6,"hitFrey2":6,"hitFrey3":6,"hitGau0":6,"hitGau2":4,"hitJane1":6,"hitJane2":4,"hitJane3":4,"hitKaulah0":6,"hitKaulah1":6,"hitKaulah2":6,"hitKaulah3":4,"hitKirze2":6,"hitKirze3":6,"hitLakrak0":6,"hitLakrak1":6,"hitLakrak2":6,"hitLakrak3":6,"hitLeo0":6,"hitLeo1":6,"hitLeo2":4,"hitLeo3":6,"hitLorraine0":6,"hitLorraine1":6,"hitLorraine2":4,"hitLorraine3":4,"hitLuna1":4,"hitLuna2":6,"hitLuna3":4,"hitMaria0":6,"hitMaria1":4,"hitMaria2":6,"hitMaria3":4,"hitMirianne0":6,"hitMirianne1":6,"hitMirianne3":6,"hitMiruru1":6,"hitMiruru2":6,"hitMiruru3":6,"hitMorrah0":6,"hitMorrah1":4,"hitMorrah2":6,"hitMorrah3":6,"hitNaila1":6,"hitNaila2":6,"hitNaila3":6,"hitPriscilla3":6,"hitReina0":4,"hitReina1":6,"hitReina3":6,"hitRephy0":6,"hitRephy1":6,"hitRephy2":6,"hitRephy3":6,"hitRodina1":6,"hitRodina2":4,"hitRodina3":6,"hitRoi1":6,"hitRoi2":6,"hitRoi3":6,"hitSelene0":6,"hitSelene1":6,"hitSelene2":6,"hitSonia1":6,"hitSonia2":6}
function burst(a,slot,target,hit=false){
 const name=(hit?'hit':'fx')+code(a.id)+slot,grid=sheets[name]
 if(!grid)return
 const el=document.createElement('div')
 el.className='burst';el.style.backgroundImage='url(battle/'+name+'.jpg?v=7)'
 el.style.backgroundSize=grid*100+'% '+grid*100+'%'
 el.style.width=(!slot?12:hit?18:27)+'%'
 el.style.maskImage='radial-gradient(ellipse,#000 46%,transparent 72%)'
 el.style.aspectRatio='1';el.style.animation='none'
 $('stage').append(el)
 const begin=hit?performance.now():a.time,duration=grid===4?1360:grid*grid*1000/30
 function frame(now){
 const p=Math.max(0,(now-begin)/duration)
 if(p>=1||!el.isConnected||$('battle').hidden){el.remove();return}
 const f=Math.floor(p*grid*grid)
 el.style.backgroundPosition=(f%grid*100/(grid-1))+'% '+(Math.floor(f/grid)*100/(grid-1))+'%'
 el.style.left=(50+target.x*50)+'%';el.style.top=(35-target.y*40)+'%'
 el.style.transform='translate(-50%,-50%) scaleX('+a.dir+')'
 requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
function floating(target,type,value,critical,block,shield){
 const number=document.createElement('div')
 number.className='amount '+type+(critical?' crit':'')
 const glyph=(name,tag=false)=>{const img=new Image();img.src='battle/d'+name+'.png';img.style.height=tag?'.85em':'1em';number.append(img)}
 if(type==='miss'||type==='resist')glyph(type==='miss'?'Text_Miss':'Text_Resist',true)
 else{
 if(block)glyph('Text_Block',true)
 if(critical)glyph('Text_Critical',true)
 if(type==='heal')glyph('Char_Plus')
 for(const digit of String(Math.max(0,Math.round(value))))glyph(digit)
 number.setAttribute('aria-label',String(value))
 }
 number.style.filter='drop-shadow(1px 1px 1px black) '+(shield?'sepia(1) hue-rotate(155deg) saturate(5)':type==='heal'?'sepia(1) hue-rotate(65deg) saturate(6)':critical?'sepia(1) saturate(8)':'')
 const now=performance.now()
 target.stack=now-target.lastNumber<350?(target.stack+1)%4:0;target.lastNumber=now
 number.style.left=(50+target.x*50+target.stack*1.3)+'%';number.style.top=(32-target.y*40-target.stack*4)+'%'
 number.style.filter+=' drop-shadow(0 1px 1px #201008)';number.style.display='flex';number.style.alignItems='center'
 $('stage').append(number);setTimeout(()=>number.remove(),780)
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
 for(const [type,i,j,value,slot,critical,block,shield] of g.events){
 const a=actors[i],target=actors[j]
 if(type==='cast'){
 a.time=now;a.clip=value+1;a.target=j;a.duration=critical||900;a.speed=Number(block)||1;a.track=actionTrack(a,value,slot,Array.isArray(shield)?shield:[])
 if(value){burst(a,value,a);const b=$('f'+i)?.querySelectorAll('.skill')[value-1];b?.animate([{filter:'brightness(3)'},{filter:'brightness(1)'}],500)}
 a.action=value?'Skill'+value:'Attack1'
 if(value||now-(voices[i]||-3000)>4500){cue('Voice',a,a.action);voices[i]=now}
 if(value)$('log').textContent=label(a.id)+' · 스킬 '+value+' → '+label(target.id)
 }else if(type==='weapon'){
 $('f'+i)?.classList.add('proc');setTimeout(()=>$('f'+i)?.classList.remove('proc'),650)
 }else if(type==='miss'||type==='resist'){floating(target,type)
 }else if(type==='hit'||type==='heal'){
 if(type==='hit'){
 target.flash=now+75
 if(now-lastHit>100){cue('Hit',a,slot?'Skill'+slot:'Attack1');lastHit=now}
 if(!target.clip){target.time=now;target.clip=5;target.duration=320}
 }
 if(target.effect!==now||target.source!==i){burst(a,slot||0,target,true);target.effect=now;target.source=i}
 floating(target,type,value,critical,block,shield)
 }else if(type==='dead'){a.time=now;a.clip=6;cue('Voice',a,'Dead1')}
 }
 if(g.win!=null){
 $('change').hidden=false;$('panel').style.display='none'
 music.pause();music.dataset.track=''
 if(g.win!==-1){
 const won=g.win===side,track=won?'Victory':'Lose'
 music.loop=false;music.src='audio/'+track+'BGM.wav';music.play().catch(()=>{})
 endCue.src='audio/'+track+'.wav';endCue.play().catch(()=>{})
 const badge=new Image();badge.id='result';badge.alt=won?'승리':'패배';badge.src='battle/'+(won?'win':'Lose')+'.png'
 badge.style.cssText='position:absolute;left:50%;top:53%;width:24%;transform:translate(-50%,-50%);z-index:5;pointer-events:none'
 $('stage').append(badge)
 }
 $('log').textContent='전투 종료 · '+$('clock').textContent
 say($('clock').textContent)
 const victor=actors.find((a,i)=>g.units[i].hp&&i>>2===g.win)
 if(victor)cue('Voice',victor,'Victory1')
 actors.forEach((a,i)=>{if(g.units[i].hp&&(i>>2)===g.win){a.clip=7;a.time=now}})
 }
}

draw()
