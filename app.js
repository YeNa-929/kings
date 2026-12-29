const heroes=[[1,"Kasel","카셀"],[2,"Frey","프레이"],[3,"Cleo","클레오"],[4,"Roi","로이"],[5,"Gau","가우"],[7,"Lakrak","라크락"],[8,"Kaulah","카울라"],[9,"Epis","에피스"],[10,"Selene","셀레네"],[11,"Maria","마리아"],[12,"Miruru","미르르"],[13,"Lorraine","로레인"],[15,"Clause","클라우스"],[16,"Rephy","레피"],[17,"Dimael","디마엘"],[18,"Reina","레이나"],[20,"Demia","데미아"],[21,"Naila","네일라"],[22,"Rodina","로디나"],[23,"Morrah","모라"],[24,"Baudouin","보두앵"],[25,"Jane","제인"],[27,"Leo","레오"],[29,"Luna","루나"],[30,"Ell","엘"],[31,"Arch","아크"],[34,"Annette","아네트"],[44,"Priscilla","프리실라"],[63,"Sonia","소니아"],[65,"Mirianne","미리안느"],[71,"Kirze","키르제"]]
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
 if(g.type==='paired'&&g.key===key){
 $('enemy').innerHTML=row(g.deck);$('skills').innerHTML=row(deck);$('other').textContent=g.enemy;$('my').textContent=$('nick').value
 $('battle').hidden=false;$('lobby').hidden=true;bgm('ArenaBattle01BGM');say('매칭 완료');return}
 if(g.type!=='list')return
 key=g.key
 if(g.status!=='paired'){bgm('PVPWindowBGM');$('battle').hidden=true;$('lobby').hidden=false}
 $('people').replaceChildren();$('invite').replaceChildren()
 const btn=(el,t,fn)=>{let b=document.createElement('button');b.textContent=t;b.onclick=fn;el.append(b)}
 const prompt=$('invite')
 if(key&&g.status!=='paired'){
 prompt.textContent=g.status==='received'?g.peer+'님이 전투를 신청했습니다.':g.status==='sent'?g.peer+'님의 응답 대기 중':'양쪽 영웅 로딩 중'
 if(g.status==='received')btn(prompt,'수락',()=>send('accept'))
 btn(prompt,g.status==='received'?'거절':'취소',leave)
 }
 for(const u of g.users){
 const r=document.createElement('div');r.className='bar person'
 r.textContent=u.name+(u.id===me?' (나)':'')
 const state=document.createElement('span');state.textContent=({idle:'대기 중',paired:'매칭 완료',sent:'신청 중',received:'응답 중',loading:'로딩 중'})[u.status]
 r.append(state)
 if(!key&&u.status==='idle'&&u.id!==me)btn(r,'전투 신청',()=>{say('온라인');send('invite',u.id)})
 $('people').append(r)
 }
 if(g.status==='loading'&&key!==loaded){
 const k=loaded=key
 try{await Promise.all(faces.map(b=>b.firstChild.decode()));if(key===k)send('loaded')}
 catch{if(key===k){leave();say('초상화 로딩 실패 · 새로고침해 주세요')}}
 }
 }
}
draw()
