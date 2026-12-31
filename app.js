const heroes=[[1,"Kasel","카셀"],[2,"Frey","프레이"],[3,"Cleo","클레오"],[4,"Roi","로이"],[5,"Gau","가우"],[7,"Lakrak","라크락"],[8,"Kaulah","카울라"],[9,"Epis","에피스"],[10,"Selene","셀레네"],[11,"Maria","마리아"],[12,"Miruru","미르르"],[13,"Lorraine","로레인"],[15,"Clause","클라우스"],[16,"Rephy","레피"],[17,"Dimael","디마엘"],[18,"Reina","레이나"],[20,"Demia","데미아"],[21,"Naila","네일라"],[22,"Rodina","로지나"],[23,"Morrah","모라"],[24,"Baudouin","보두앵"],[25,"Jane","제인"],[27,"Leo","레오"],[29,"Luna","루나"],[30,"Ell","라이아스"],[31,"Arch","아르크"],[34,"Annette","아네트"],[44,"Priscilla","프리실라"],[63,"Sonia","소니아"],[65,"Mirianne","미리안느"],[71,"Kirze","키르제"],[85,"FallenFrey","타락 프레이"],[83,"ClauseTraitor","반역자 클라우스"],[6,"Phillop","필롭"],[75,"Dakaris","다카리스"],[54,"Lavril","라브릴"],[102,"Isaiah","이사야"],[47,"Yuria","유리아"],[66,"Shea","시아"]]
const $=id=>document.getElementById(id),say=t=>$('msg').textContent=t
let deck=[],key=0,match,timer,mine,waiting=false
const audioFiles=fetch('audio/events.json?v=23').then(r=>r.json()).catch(()=>({}))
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
 if(['FallenFrey','Phillop','Dakaris','Isaiah','Yuria','Shea'].includes(name))return
 voice.src='audio/Select.Hero.'+name+'.wav'
 voice.play().catch(()=>{})
}
async function playCue(code){
 const file=(await audioFiles)[code]
 if(!file)return
 const sound=new Audio('audio/'+encodeURIComponent(file))
 await sound.play().catch(()=>{})
}
window.addEventListener('pagehide',()=>{music.pause();voice.pause();clearTimeout(timer)})

const faces=heroes.map(([id,n,label])=>{
 const b=document.createElement('button')
 b.innerHTML='<img src="portraits/'+n+'.png" alt=""><span>'+label+'</span><em></em>'
 b.onclick=()=>{if(waiting)return;const i=deck.indexOf(id);if(i>=0)deck.splice(i,1);else if(deck.length<4){deck.push(id);selectVoice(n)};draw()}
 $('list').append(b);return b
})
function draw(){
 faces.forEach((b,i)=>{const j=deck.indexOf(heroes[i][0]);b.classList.toggle('picked',j>=0);b.setAttribute('aria-pressed',j>=0);b.querySelector('em').textContent=j<0?'':j+1})
 $('cancel').hidden=!mine;$('cancel').disabled=waiting
 $('join').disabled=waiting||deck.length!==4||!$('nick').validity.valid
 $('join').textContent=deck.length===4?(mine?'편성 저장':'덱 등록'):'편성 '+deck.length+' / 4'
 $('team').textContent=deck.map(id=>heroes.find(h=>h[0]===id)[2]).join(' · ')
}
const endpoint='https://crest-four-arena.tower-defense-web.workers.dev/decks'
async function request(type,params={}){
 let owner=localStorage.getItem('arenaOwner')
 if(!owner){owner=crypto.randomUUID();localStorage.setItem('arenaOwner',owner)}
 const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type,owner,...params}),signal:AbortSignal.timeout(20000)})
 const data=await r.json()
 if(!r.ok)throw Error(data.error||'등록 덱을 확인할 수 없습니다.')
 return data
}
async function run(job){
 if(waiting)return
 waiting=true;draw();$('refresh').disabled=true
 try{await job()}catch(e){say(e.message)}finally{waiting=false;draw();$('refresh').disabled=false}
}
function card(team,own){
 const row=document.createElement('div');row.className='deckRow'
 const title=document.createElement('strong');title.textContent=(own?'내 덱 · ':'')+team.name;const record=document.createElement('small')
 record.className='record';record.textContent='방어 '+team.wins+'승 '+team.losses+'패'
 title.append(record);row.append(title)
 const group=document.createElement('div')
 for(const id of team.deck){const pic=new Image();pic.src='portraits/'+code(id)+'.png';pic.alt=pic.title=label(id);group.append(pic)}
 row.append(group)
 const btn=document.createElement('button');btn.textContent=own?'다시 편성':'전투하기';btn.className='gold'
 btn.onclick=own?edit:()=>run(()=>fight(team.id))
 row.append(btn)
 if(own){const del=document.createElement('button');del.textContent='등록 해제';del.onclick=()=>{if(!waiting&&confirm('서버에서 내 등록 덱을 삭제할까요?'))run(async()=>display(await request('remove')))};row.append(del)}
 return row
}
function display(state){
 mine=state.mine
 if(!mine){$('pick').hidden=false;$('lobby').hidden=true;say('영웅 편성');return}
 deck=mine.deck.slice();$('nick').value=mine.name
 $('pick').hidden=true;$('lobby').hidden=false
 $('mine').replaceChildren(card(mine,true))
 $('people').replaceChildren(...state.others.map(t=>card(t,false)))
 $('count').textContent=state.others.length+'팀'
 if(!state.others.length){const p=document.createElement('p');p.textContent='아직 등록된 상대 덱이 없습니다.';$('people').append(p)}
 say('등록 덱 대전');window.scrollTo(0,0)
}
function refresh(){return run(async()=>{say('등록 덱 불러오는 중');await saving;display(await request('list'))})}
function edit(){if(waiting)return;stopBattle();$('lobby').hidden=true;$('pick').hidden=false;draw();say('영웅 편성');window.scrollTo(0,0)}
$('nick').oninput=draw
$('join').onclick=()=>run(async()=>{say('저장 중');await saving;display(await request('save',{deck,name:$('nick').value.trim()}));bgm('PVPWindowBGM')})
$('cancel').onclick=refresh
$('refresh').onclick=refresh
$('again').onclick=()=>{stopBattle();$('lobby').hidden=false;refresh()}
$('change').onclick=edit
function compact(){
 $('battle').classList.remove('wide');$('full').textContent='전체화면'
 try{screen.orientation?.unlock?.()}catch{}
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
}
$('full').onclick=async()=>{
 const el=$('battle')
 if(el.classList.contains('wide'))return compact()
 el.classList.add('wide');el.scrollTop=0;$('full').textContent='화면 축소'
 try{await el.requestFullscreen({navigationUI:'hide'})}catch{}
 if(el.hidden||!el.classList.contains('wide'))return compact()
 try{await screen.orientation.lock('landscape')}catch{}
}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)compact()})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('battle').classList.contains('wide'))compact()})
function stopBattle(){
 $('shell').classList.remove('finished')
 key++;clearTimeout(timer);match=null;cancelAnimationFrame(animLoop);compact()
 $('battle').hidden=true;bgm('PVPWindowBGM')
}
let saving=Promise.resolve()
async function report(fightId,battle,k){
 const payload=JSON.stringify({type:'finish',owner:localStorage.getItem('arenaOwner'),fightId,moves:battle.moves,time:battle.t})
 for(let attempt=0;attempt<2;attempt++){
 try{
 const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:payload,keepalive:true,signal:AbortSignal.timeout(10000)})
 if(res.ok&&(await res.json()).winner===battle.winner){
 if(k===key&&battle.winner!==-1)$('log').textContent+=' · 상대 덱 '+(battle.winner===1?'1승':'1패')
 return
 }
 }catch{}
 }
 if(k===key)$('log').textContent+=' · 전적 저장 실패'
 else say('전적 저장 실패')
}
async function fight(id){
 say('전투 준비 중')
 const {a,b,data,fightId,seed}=await request('fight',{id,rules:2})
 mine=a;deck=a.deck.slice();$('nick').value=a.name
 const k=++key
 await preload([...deck,...b.deck],k)
 if(key!==k)return
 match=createBattle(data,deck,b.deck,seed)
 match.moves=[]
 showTeams({side:0,deck:b.deck,enemy:b.name})
 bgm('ArenaBattle01BGM');tick(match.packet());$('log').textContent='자동 전투 · AUTO를 눌러 개별 해제'
 const ready=performance.now()+3000
 for(const a of actors)a.ready=ready
 const epoch=ready+300
 let next=epoch+50
 const count=document.createElement('strong')
 count.style.cssText='position:absolute;top:48%;left:50%;transform:translate(-50%,-50%);font:italic 900 13cqw Georgia;color:#ffcf58;-webkit-text-stroke:.24cqw #381809;text-shadow:0 .5cqw .45cqw #120800;pointer-events:none;z-index:5'
 $('stage').append(count)
 function countdown(){
 const left=ready-performance.now()
 if(key!==k||!match||left<=0){count.remove();return}
 count.textContent=Math.ceil(left/1000)
 requestAnimationFrame(countdown)
 }
 countdown()
 function advance(){
 if(key!==k||!match)return
 const now=performance.now()
 while(next<=now&&match.winner==null){match.step();next+=50}
 const packet=match.packet();packet.epoch=epoch
 tick(packet)
 if(match.winner!==null)saving=report(fightId,match,k)
 else timer=setTimeout(advance,Math.max(1,next-performance.now()))
 }
 timer=setTimeout(advance,3350)
}

function createBattle(data,first,second,seed,boost=true){
 // Scale final damage, direct healing and shields together. Life steal uses damage already dealt.
 const arenaScale=boost?0.20:1
 // Use the same random sequence for browser combat and server replay.
 function roll(){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0
 return seed/4294967296
 }
 const heroes=new Map(data.map(h=>[h.id,h]))
function prepareHero(id,elapsedMs=0){
 const source=heroes.get(id)
 if(!source)throw Error('Unknown hero')
 const {library,weapon,skills}=structuredClone(source)
 const byId=new Map(library.map(x=>[x.trigger[0],x]))
 const pending=[],applied=[],stateLimits=new Map(),modifiers=[]
 const events=new Map()
 function apply(op){
  const v=op[11]
  if(op[3]!==0||op[19]||op[15]||op[27]||!v)return false
  if(op[13]>0&&elapsedMs>=op[13])return false
  if(op[2]===224&&v[1]==='MaxStack'){stateLimits.set(v[0],Number(v[2]));return true}
  if([31,36,39,49,57,61,64,67,108].includes(op[2])&&Number.isFinite(+v[0])){
   modifiers.push({type:op[2],value:+v[0],duration:op[13]});return true
  }
  const dst=byId.get(+v[0]);if(!dst)return false
  if(op[2]===214&&v[1]==='True'){dst.trigger[13]=false;return true}
  if(op[2]===191){
   const action=dst.actions.find(x=>x[1]===+v[1])
   if(!action?.[30]?.includes(7))return false
   action[30]=action[30].filter(flag=>flag!==7)
   return true
  }
  if(op[2]===196&&v[2]==='SkillReqHpRatio'){dst.trigger[17]=+v[3];return true}
  if(op[2]===196&&v[2]==='SkillMaxRangeMm'&&+v[1]===0){
   dst.trigger[39]+=Number(v[3]);return true
  }
  if(op[2]!==202&&op[2]!==197)return false
  const row=dst.actions.find(x=>x[1]===+v[1])
  const index=op[2]===197?+v[2]:+(v[4]??0)
  const field=op[2]===197?'Value':v[2]
  if(field==='SkillTriggerRatio'&&+v[1]===0){dst.trigger[12]=+v[3];return true}
  if(field==='SkillTriggerValue'&&+v[1]===0&&dst.trigger[11]?.[index]!=null){dst.trigger[11][index]=v[3];return true}
  if(!row)return false
  if(field==='Value'||field==='ConditionValue'){
   const arr=row[field==='Value'?11:20];if(arr?.[index]==null)return false
   arr[index]=v[3];return true
  }
  const pos={DurationMs:13,Width:8,Angle:10}[field]
  if(pos===undefined)return false
  row[pos]=+v[3];return true
 }
 if(weapon.trigger[10]===1&&weapon.trigger[12]===1000&&!weapon.trigger[13]){
  for(const op of weapon.actions)(apply(op)?applied:pending).push(op)
 }
 for(const skill of [...library,weapon]){
  const trigger=skill.trigger
  if(trigger[13]||!trigger[10])continue
  if(!events.has(trigger[10]))events.set(trigger[10],[])
  events.get(trigger[10]).push(skill)
 }
 return {id,skills,weapon,byId,events,modifiers,stateLimits,applied,pending}
}
function prepareTeams(a,b){
 return [a,b].map(deck=>{
 if(deck.length!==4||new Set(deck).size!==4)throw Error('Invalid team')
 return deck.map(id=>prepareHero(id))
 })
}

// The server clock is in ms. Per-mille values come from SkillTable.
// Fallbacks for native-only rules: defence curve, range groups, proc limits,
// mana recovery, match timeout, complex conditions and targeting.
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x)), num=x=>Number(x)||Number(String(x).match(/-?\d+(?:\.\d+)?/)?.[0])||0
class Battle{
 constructor(teams){
 this.t=0;this.q=[];this.fx=[];this.winner=null
 this.units=teams.flat().map((h,i)=>{
 const src=heroes.get(h.id),s=src.stats
 const base=h.weapon.base,mag=src.creature[12]?.includes(2)
 const a={...h,i,side:i>>2,hp:s[5]+base[2],max:s[5]+base[2],atk:s[mag?3:1]+base[+mag],def:[s[7]+base[3],s[9]+base[4]],status:src.status,reach:h.byId.get(h.skills[0]).trigger[39],mp:0,auto:true,cd:{},busy:0,next:0,shield:0,shieldEnd:0,mods:[],timers:new Map(),until:new Map(),casts:[],combo:0,rank:src.creature[18],magic:src.creature[12]?.includes(2)}
 for(const m of h.modifiers){if(m.type===31)a.hp=a.max=Math.round(a.hp*(1+m.value/1000));else a.mods.push({type:m.type,v:m.value,end:m.duration||Infinity})}
 // Apply the arena bonus after equipment without changing the source stats.
 if(boost){
  a.baseMax=a.max; a.baseDef=a.def
  a.hp=a.max=Math.round(a.max*1.5)
  a.def=a.def.map(value=>value*1.25)
 }
 a.active=new Set([...h.skills,...src.creature.slice(49,51).flat().filter(Boolean),h.weapon.effect])
 for(const x of h.applied)if(x[2]===214)a.active.add(+x[11][0])
 for(const s of h.events.get(3)||[])a.timers.set(s.trigger[0],num(s.trigger[11]?.[0])||1000)
 return a})
 for(const a of this.units){
 for(const op of a.pending){
 const v=op[11][0]
 if(a.id===54&&op[2]===64&&op[3]===0){
 const [name,cap]=a.status[op[28]]
 this.mod(a,64,num(v),op[13],a,a.weapon.effect*100+op[1],cap,name)
 }
 if(op[2]===188)this.mod(a,106,num(v),op[13],a)
 if(op[2]===39)for(const u of this.allies(a))this.mod(u,39,num(v),op[13],a)
 if(op[2]===36)this.mod(a,36,this.value(a,a,v),op[13],a)
 }
 this.proc(a,1,null,null)
 }
 }
 mod(u,type,v,ms,a,src=0,max=1,name){
 const matching=u.mods.filter(m=>m.type===type&&m.a===a.i&&(m.src===src||name?.startsWith("Unique")&&name===m.name))
 if(matching.length>=Math.max(1,max))u.mods.splice(u.mods.indexOf(matching[0]),1)
 const end=ms?this.t+ms:Infinity
 u.mods.push({type,v,end,a:a.i,src,name})
 if(a.id===54&&u!==a&&name==='5440'&&type===42){
 for(const op of a.pending)if(op[2]===64&&op[19]===10&&op[20]?.[0]===name){
 const [status,cap]=a.status[op[28]]
 this.mod(u,64,num(op[11][0]),op[13],a,a.weapon.effect*100+op[1],cap,status)
 }
 }
 if(name&&u===a&&a.events.has(25))this.proc(a,25,u,name)
 }
 stat(u,...k){return u.mods.reduce((s,m)=>s+(k.includes(m.type)?m.v:0),0)}
 has(u,...k){return u.mods.some(m=>k.includes(m.type))}
 allies(a){return this.units.filter(u=>u.hp>0&&a.side===u.side)}
 count(u,name){
 return u?.mods.filter(m=>m.name===name&&m.end>this.t).length||0
 }
 defense(a,mag){
 return Math.max(0,(a.def[+mag]+this.stat(a,34,mag?36:35))*(1+this.stat(a,39,mag?41:40)/1000))
 }
 power(a){
 return Math.max(1,(a.atk+this.stat(a,42,a.magic?44:43))*(1+this.stat(a,45,a.magic?47:46)/1000))
 }
 value(a,u,x){
 const v=num(x)
 if(typeof x!=='string'||!x.startsWith('$'))return v
 const factor=v/1000
 if(x.startsWith('$ByPhysicalDefense('))return this.defense(a,false)*factor
 if(x.startsWith('$ByMagicalDefense('))return this.defense(a,true)*factor
 if(x.startsWith('$ByPhysicalAttack('))return this.power(a)*factor
 if(x.startsWith('$ByPiercePower('))return this.stat(a,57)*factor
 if(x.startsWith('$ByOverPhysicalBlockChance('))return Math.max(0,this.stat(a,50,51)-1000)*factor
 if(x.startsWith('$ByOverMagicalBlockChance('))return Math.max(0,this.stat(a,50,52)-1000)*factor
 if(x.startsWith('$ByMaxHp('))return (u.baseMax||u.max)*factor
 if(x.startsWith('$ByCurrentHp('))return (u.baseMax||u.max)*u.hp/u.max*factor
 return v
 }
 targets(a,s,last){
 const r=s.trigger,k=r[35]
 if(k===40||k===42)return this.allies(a).filter(x=>k===40||x!==a).sort((x,y)=>(y.damage||0)-(x.damage||0)).slice(0,r[36])
 if(k===0)return [a]
 if([1,2,3,4].includes(k)&&last?.hp)return [last]
 let friend=[5,7,8,10,11,13,14,16,17,19,20,22,23,25,26,28,29,31,32,34].includes(k)
 let us=this.units.filter(x=>x.hp>0&&(friend?a.side===x.side:a.side!==x.side&&!this.has(x,155)))
 if([7,10,13,16].includes(k))us=us.filter(x=>x!==a)
 if(k===33)us.sort((x,y)=>this.defense(x,true)-this.defense(y,true))
 else if([8,9,10].includes(k))us.sort((x,y)=>x.hp/x.max-y.hp/y.max)
 else if([11,12,13].includes(k)){for(let i=us.length-1;i>0;i--){let j=Math.floor(roll()*(i+1));[us[i],us[j]]=[us[j],us[i]]}}
 else if(k>=14&&k<=16)us.sort((x,y)=>x.rank-y.rank)
 else if(k>=17&&k<=22)us.sort((x,y)=>y.atk-x.atk)
 else us.sort((x,y)=>y.rank-x.rank||x.i-y.i)
 return us.slice(0,r[36]||4)
 }
 proc(a,event,target,source,dealt=0){
 if(!a?.hp)return
 for(const s of a.events.get(event)||[]){
 const r=s.trigger,id=r[0]
 if(!a.active.has(id)||event===1&&id===a.weapon.effect||a.cd[id]>this.t)continue
 if(event===25&&r[11]?.[1]!==source)continue
 if(event===3){
 if((a.timers.get(id)||0)>this.t)continue
 a.timers.set(id,this.t+(num(r[11]?.[1])||1000))
 }
 if(event===2&&a.nextProc>this.t)continue
 if(event===2)a.nextProc=this.t+Math.max(1000,r[19]||0)
 const mask=r[11]?.[0]
 if([4,6,7].includes(event)&&mask&&/^\d+(;\d+)*$/.test(mask)&&!mask.split(';').includes(String(source)))continue
 if(id===6547&&!this.count(target,'MirianneTarget'))continue
 if(roll()*1000>=r[12])continue
 a.cd[id]=this.t+r[19]
 if(id===a.weapon.effect)this.fx.push(['weapon',a.i])
 this.enqueue(a,s,target,this.t,1,0,1,null,dealt)
 }
 }
 // Evaluate against the pre-hit state once per target and action mark.
 // A stack consumed by one action must still be visible to its sibling actions.
 eligible(e){
 const {op,a,u,s,context:c}=e,kind=op[19],args=op[20]||[],id=s.trigger[0]
 if(!kind||e.periodic)return true
 const [name,limit,cmp]=args
 let subject=op[3]===0&&c.target?c.target:u
 if(name==='UniqueClause1'||name==='AnnetteCharge'||name==='AnnettePower'||name==='FreyFallen_4SkillStack')subject=a
 const key=subject.i+'/'+name
 if(!c.counts.has(key)){
 const n=id===6540?this.units.filter(x=>x.hp&&x.side!==a.side).reduce((v,x)=>v+this.count(x,name),0):this.count(subject,name)
 c.counts.set(key,n)
 }
 const count=c.counts.get(key)
 if(!c.hp.has(u.i))c.hp.set(u.i,u.hp*1000/u.max)
 const hp=c.hp.get(u.i)
 let ok=false
 switch(kind){
 case 1:ok=true;break
 case 3:ok=roll()*1000<num(name);break
 case 4:ok=hp>=num(name);break
 case 5:ok=hp>=num(name);break
 case 7:ok=hp<num(name);break
 case 8:ok=hp<num(name);break
 case 10:ok=count>0;break
 case 11:ok=!count;break
 case 15:ok=this.stat(a,50,name==='PhysicalBlockChance'?51:52)>=num(cmp);break
 case 16:ok=cmp==='Equal'?count===+limit:count>=+limit;break
 case 17:ok=a.active.has(+name);break
 case 19:ok=name==='Hero';break
 case 21:ok=false;break // No bosses in a hero-versus-hero match.
 case 28:ok=this.allies(a).some(x=>x.id===+name);break
 }
 return op[21]?!ok:ok
 }
 enqueue(a,s,last,time,depth,slot,speed=1,selected,dealt=0){
 if(!s||depth>6||this.q.length>650)return
 const r=s.trigger,ts=selected||this.targets(a,s,last)
 const marks=r[27]?.length?r[27]:['0']
 for(const z of marks){
 const ids=z.match(/\[([^\]]+)\]/)?.[1]?.split(':').map(Number)
 const when=time+Math.max(0,parseInt(z)||0)/speed
 const context={dealt,target:ts[0],counts:new Map(),hp:new Map()}
 let prev=ts
 for(const op of s.actions){
 if(ids&&!ids.includes(op[1])||op[30]?.includes(7)&&!(op.enabledUntil>when)||op[18]&&!a.active.has(op[18]))continue

 let group=op[3]===0?[a]:op[3]===3?prev:ts
 const harm=[12,14,16,22,23,143,144,150].includes(op[2])
 const support=[2,4,5,6,165].includes(op[2])
 if(op[3]!==3&&(harm||support||op[3]===1&&op[7])){
 const center=op[3]===0?a:ts[0]
 if(!center)continue
 const side=harm?1-a.side:support?a.side:op[4]===1?1-center.side:center.side
 const pool=this.units.filter(x=>x.side===side&&x.hp>0&&(side===a.side||!this.has(x,155)))
 const primary=ts.find(x=>x.side===side)||pool.slice().sort((x,y)=>y.rank-x.rank||x.i-y.i)[0]
 if(op[7]>0&&pool.length){
 // Replay has no Unity world transforms. Project the original attack ranges onto the front/back axis.
 const front=Math.min(...pool.map(x=>x.reach))
 const reach=center.side===side?center.reach:front
 const move=s.actions.find(x=>x[2]===163&&!x[18]&&!x[19]&&!x[30]?.includes(7))
 const gap=op[3]===0&&harm?Math.abs(num(move?.[11]?.[0])):0
 group=pool.filter(x=>x===primary||Math.abs(x.reach-reach)+gap<=op[7])
 }else if(group[0]?.side!==side)group=primary?[primary]:[]
 }
 if(support)group=group.filter(x=>x.side===a.side)
 if(harm)group=group.filter(x=>x.side!==a.side)
 prev=group
 for(const u of group)this.q.push({when:when+(op[15]?.[0]||0),a,u,op,s,depth,slot,context})
 }
 }
 if(r[8]&&slot>0&&depth<4)this.enqueue(a,a.byId.get(r[8]),ts[0],time+Math.max(0,r[25]?.[0]||0)/speed,depth+1,slot,speed)
 }
 skillAt(a,slot){
 const original=a.skills[slot]
 if(slot!==2||![54,102].includes(a.id))return original
 const change=a.mods.find(m=>m.type===229&&m.end>this.t&&Math.floor(m.src/100)===original)
 return change?.v??original
 }
 cast(a,slot){
 if(slot>0&&a?.hp&&a.busy>this.t&&slot<=3&&Number.isInteger(slot)&&a.mp>=a.byId.get(this.skillAt(a,slot)).trigger[16]&&!(a.cd[this.skillAt(a,slot)]>this.t)){a.queued=slot;return true}
 if(!a||!a.hp||this.winner!=null||slot<0||slot>3||!Number.isInteger(slot)||this.t<a.busy||this.has(a,143,144,145,150)||slot&&this.has(a,146))return false
 const id=slot?this.skillAt(a,slot):a.combo||a.skills[0],s=a.byId.get(id)
 if(!s)return false
 const r=s.trigger,ts=this.targets(a,s)
 if(!ts.length||this.t<a.cd[id]||r[16]>a.mp)return false
 if(slot&&(a.id===83||a.id===102)&&r[17])a.hp=Math.max(1,a.hp-Math.floor(a.hp*r[17]/1000))
 a.mp-=r[16];a.cd[id]=this.t+r[19]
 if(!slot){a.combo=r[8]&&a.byId.has(r[8])?r[8]:0;a.mp=Math.min(6000,a.mp+450)}
 const speed=clamp(1+this.stat(a,106)/1000,.35,3)
 const parts=[]
 let step=r,duration=0
 while(step&&parts.length<5){
 const len=step[25]?.[0]||0
 parts.push([step[0],len]);duration+=len
 step=slot&&step[8]?a.byId.get(step[8])?.trigger:null
 }
 a.busy=this.t+(duration||r[23]||100)/speed
 a.next=a.busy
 this.fx.push(['cast',a.i,ts[0].i,slot,id,Math.round(a.busy-this.t),speed,parts])
 this.enqueue(a,s,ts[0],this.t,0,slot,speed,ts)
 this.proc(a,4,ts[0],id)
 if(slot)this.proc(a,35,ts[0],id)
 return true
 }
 hit(e){
 const {a,u,op,s,depth,slot}=e,k=op[2],v=op[11]||[],r=s.trigger
 if(!u.hp||!a.hp&&!e.periodic||e.token&&!u.mods.includes(e.token)&&e.when<e.token.end)return
 if(!e.periodic){
 for(const row of s.actions){
 if(!row[19]||!row[20])continue
 const name=row[20][0]
 for(const x of [u,a,e.context.target]){
 if(!x)continue
 const id=x.i+'/'+name
 if(!e.context.counts.has(id)&&r[0]!==6540)e.context.counts.set(id,this.count(x,name))
 }
 }
 if(!e.context.hp.has(u.i))e.context.hp.set(u.i,u.hp*1000/u.max)
 }
 if(!this.eligible(e))return
 const value=x=>this.value(a,u,x)
 const n=value(v[0]),dur=op[13],key=r[0]*100+op[1]
 const power=this.power(a)
 const [name,limit]=a.status[op[28]]||[]
 const cap=a.stateLimits.get(name)||limit||1
 const apply=(type,amount)=>this.mod(u,type,amount,dur,a,key,cap,name)
 if(k===229&&[5420,10220].includes(r[0])&&v[2]==='True'&&a.byId.has(+v[1])){
 apply(229,+v[1]);return
 }
 if(k===162||k===158){
 let remove=k===162?Infinity:Math.max(0,-num(v[1]))
 u.mods=u.mods.filter(m=>m.name!==v[0]||remove--<=0)
 return
 }
 if(k===191){
 if(name)apply(191,0)
 const action=a.byId.get(n)?.actions.find(x=>x[1]===+v[1])
 if(action?.[30]?.includes(7))action.enabledUntil=dur?this.t+dur:Infinity
 return
 }
 if(k===178&&e.context.dealt>0){
 const heal=Math.min(u.max-u.hp,Math.round(e.context.dealt*n/1000))
 u.hp+=heal
 if(heal)this.fx.push(['heal',a.i,u.i,heal,slot])
 return
 }
 if(k===172&&v[0]==='True'){apply(133,num(v[1]));if(v[2])apply(108,-num(v[2]));return}
 if(k===173&&v[0]==='Hero'){apply(133,num(v[1]));apply(108,-num(v[2]));return}
 if(k===194&&v[2]?.startsWith('$ByPiercePower(')){apply(194,value(v[2]));u.mods.at(-1).action=n*100+num(v[1]);return}
 if(k===27){u.mp=clamp(u.mp+Math.round(6000*n/1000),0,6000);return}
 if(k===182||k===184||k===185){
 const skills=k===182?[n]:a.skills.slice(1,4).filter(id=>a.cd[id]>this.t).slice(0,n)
 for(const id of skills)if(a.cd[id]>this.t){
 const delta=num(v[1])*(k===185?(a.cd[id]-this.t)/1000:1)
 a.cd[id]=Math.max(this.t,a.cd[id]+Math.round(delta))
 }
 return
 }
 if(k===156&&v[0]==='Stun'){
 apply(156,0)
 return
 }
 if(!e.periodic&&[4,6,22,23].includes(k)&&dur>0){
 if(name)apply(0,0)
 const token=name?u.mods.at(-1):null
 let delay=Math.max(250,op[16]||1000)
 if(typeof delay!=='number'||!Number.isFinite(delay))delay=1000
 for(let t=delay;t<=Math.min(dur,30000)&&this.q.length<650;t+=delay)this.q.push({...e,periodic:true,token,when:this.t+t})
 return
 }
 if([2,4,5,6,165].includes(k)){
 let amount=Math.round(arenaScale*(([5,6].includes(k)?u.max:power)*n/1000+num(v[1]))*Math.max(0,1+this.stat(u,49)/1000))
 if(k===165){u.shield=amount;u.shieldEnd=this.t+dur}
 else u.hp=clamp(u.hp+amount,0,u.max)
 this.fx.push(['heal',a.i,u.i,amount,slot,false,false,k===165]);return
 }
 if([12,14,16,22,23,222].includes(k)){
 if(u.side===a.side||this.has(u,155))return
 const mag=[14,23].includes(k)||k===16&&a.magic
 const dodge=this.stat(u,73,mag?75:74)-this.stat(a,76)
 const flags=String(v[2]||'').split('|')
 if(!flags.includes('Unavoidable')&&!e.periodic&&roll()*1000<dodge){this.fx.push(['miss',a.i,u.i]);return}
 let crit=flags.includes('Critical')||!flags.includes('NoCritical')&&roll()*1000<150+this.stat(a,67,mag?69:68)-this.stat(u,mag?72:71)
 let raw=power*(value(v[0])+(k===16?num(v[4])*this.count(u,v[3]):0))/1000+value(v[1])
 const flat=this.stat(u,34,mag?36:35),rate=1+this.stat(u,39,mag?41:40)/1000
 const original=Math.max(0,((u.baseDef||u.def)[+mag]+flat)*rate)
 const enhanced=Math.max(0,(u.def[+mag]+flat)*rate)
 let def=Math.max(0,original-this.stat(a,57))
 if(boost){
  // Apply the same relative arena mitigation even when defence is bypassed.
  const pierce=s.actions.find(x=>[196,202].includes(x[2])&&!x[18]&&!x[19]&&!x[30]?.includes(7)&&+x[11]?.[0]===r[0]&&+x[11]?.[1]===op[1]&&x[11]?.[2]==='PiercePower')
  if(String(v[2]).includes('IgnoreDefence'))def=0
  else if(pierce)def*=1-clamp(num(pierce[11][3])/1000,0,1)
  raw*=(1000+original)/(1000+enhanced)
 }
 const bonus=a.mods.reduce((v,m)=>m.action===key?v+m.v:v,0)
 raw*=Math.max(0,1-this.stat(u,108,mag?110:109)/1000)*(1+(this.stat(a,133)+bonus)/1000)
 const block=!flags.includes('IgnoreBlock')&&roll()*1000<this.stat(u,50,mag?52:51)
 let dmg=Math.max(0,Math.round(arenaScale*raw*1000/(1000+def)*(crit?1.5+this.stat(a,64)/1000:1)*(block?.5:1)*(1+this.stat(u,93,mag?95:94)/1000)*(1+this.t/90000)))
 if(block)this.proc(u,15,a,r[0])
 if(!dmg)return
 const absorbed=Math.min(u.shield,dmg);u.shield-=absorbed;dmg-=absorbed
 a.damage=(a.damage||0)+Math.min(u.hp,dmg);u.hp=Math.max(0,u.hp-dmg);u.mp=Math.min(6000,u.mp+100)
 if(dmg&&u.hp)this.proc(u,8,a,r[0])

 this.fx.push(['hit',a.i,u.i,dmg,slot,crit,block])
 if(!e.periodic&&r[0]!==a.weapon.effect&&depth<5&&![6,11].includes(r[10])){
 this.proc(a,6,u,r[0],dmg);if(!slot&&r[29])this.proc(a,7,u,r[0]);if(crit)this.proc(a,11,u,r[0])
 }
 if(!u.hp){this.fx.push(['dead',u.i]);this.proc(a,16,u,r[0])}
 return
 }
 if(k===188&&a.id===29){this.mod(a,106,n,0,a,key);return}
 if(k===26){u.mp=clamp(u.mp+n,0,6000);return}
 if([203,205].includes(k)){this.enqueue(a,a.byId.get(n),u,this.t,depth+1,slot);return}
 if(k===214){
 if(v[1]==='True'){a.active.add(n);if(dur)a.until.set(n,this.t+dur)}
 else{a.active.delete(n);a.until.delete(n)}
 return
 }
 if(k===183){if(a.cd[n]>this.t)a.cd[n]+=Math.round((a.cd[n]-this.t)*num(v[1])/1000);return}
 if(k===159||k===160){u.mods=u.mods.filter(m=>m.src===834601||(k===159?m.a===undefined||this.units[m.a].side===u.side:m.a===undefined||this.units[m.a].side!==u.side));return}
 if([141,142,143,144,145,146,148,150].includes(k)&&(this.has(u,138)||roll()*1000<this.stat(u,61))){this.fx.push(['resist',a.i,u.i]);return}
 if(k>=31&&k<=155&&!([141,142].includes(k)))apply(k,n)
 }
 step(){
 if(this.winner!=null)return
 const firstEvent=this.fx.length
 this.t+=50
 for(const a of this.units){
 if(!a.hp)continue
 a.mods=a.mods.filter(m=>m.end>this.t)
 for(const [id,end] of a.until)if(end<=this.t){a.active.delete(id);a.until.delete(id)}
 if(this.t>=a.shieldEnd)a.shield=0
 if(this.t%100===0)a.mp=clamp(a.mp+Math.round((25+this.stat(a,125)/10)*(1+this.stat(a,126)/1000)),0,6000)
 this.proc(a,2);this.proc(a,3)
 if(this.t>=a.next){if(a.queued&&this.cast(a,a.queued))a.queued=0;else if(!a.auto||![3,2,1].some(slot=>this.cast(a,slot)))this.cast(a,0)}
 }
 let todo=this.q.filter(e=>e.when<=this.t);this.q=this.q.filter(e=>e.when>this.t)
 todo.sort((a,b)=>a.when-b.when)
 for(const e of todo){
 const i=this.fx.length
 this.hit(e)
 for(let j=i;j<this.fx.length;j++)this.fx[j].eventMs=e.when
 }
 for(let i=firstEvent;i<this.fx.length;i++)this.fx[i].eventMs??=this.t
 const score=[0,1].map(side=>this.units.filter(a=>a.side===side&&a.hp>0).reduce((v,a)=>v+10+a.hp/a.max,0))
 if(!score[0]||!score[1]||this.t>=90000)this.winner=score[0]===score[1]?-1:+(score[1]>score[0])
 }
 packet(){
 return {type:'tick',t:this.t,win:this.winner,events:this.fx.splice(0),units:this.units.map(a=>({id:a.id,auto:!!a.auto,dps:Math.round((a.damage||0)*1000/Math.max(1000,this.t)),hp:a.hp,max:a.max,mp:a.mp,shield:a.shield,queued:a.queued||0,busy:a.busy>this.t||this.has(a,143,144,145,150),skills:[1,2,3].map(slot=>this.skillAt(a,slot)).map(id=>[a.byId.get(id).trigger[16],Math.max(0,(a.cd[id]||0)-this.t)])}))}
 }
}

 return new Battle(prepareTeams(first,second))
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
 void main(){vec3 rgb=texture(diffuse,v).rgb;color=vec4(rgb*(1.+flash*.28),1.);}`)
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST)
 gl.uniform1i(gl.getUniformLocation(program,'pose'),1);gl.uniform1i(gl.getUniformLocation(program,'diffuse'),0)
 boneTex=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,boneTex)
 for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST)
 gl.activeTexture(gl.TEXTURE0)
}
async function model(name){
 const response=await fetch('models/'+name+'.gz?v=20')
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
 const byName=new Map(),ordered=[]
 for(let i=int();i>0;i--){
 const tag=new TextDecoder().decode(read(int())),count=int(),len=float()*1000,values=new Float32Array(read(count*bones*48).slice().buffer)
 const clip={tag,count,len,values}
 ordered.push(clip);byName.set(tag.split('_').pop(),clip)}
 if(p<data.byteLength)for(const c of ordered)c.sockets=new Float32Array(read(c.count*256).slice().buffer)
 const get=k=>byName.get(k)
 clips.push(get('Idle')||get('Astand'),get('Attack1')||get('Attack1-1'),get('Skill1'),get('Skill2'),get('Skill3'),get('Damage'),get('Dead'),get('Victory'),get('Run'))
 if(p!==data.byteLength||!clips[0])throw Error('model '+name)
 return {bones,byName,clips,draws,dispose(){textures.forEach(t=>gl.deleteTexture(t));buffers.forEach(b=>gl.deleteBuffer(b));draws.forEach(d=>gl.deleteVertexArray(d.vao))}}
}
const code=id=>heroes.find(x=>x[0]===id)[1],label=id=>heroes.find(x=>x[0]===id)[2]
async function preload(ids,k){
 if(!gl)return
 if(!program)initGL()
 for(const [n,m] of fxCache)if(!ids.map(code).includes(n)){m.textures.forEach(t=>fg.deleteTexture(t));fxCache.delete(n)}
 for(const [n,m] of assets)if(!ids.map(code).includes(n)){m.dispose();assets.delete(n)}
 const list=[...new Set(ids.map(code))].filter(n=>!assets.has(n))
 let done=0
 async function task(){while(list.length&&key===k){
 const n=list.pop(),[m]=await Promise.all([model(n),loadEffects(n,k)])
 if(key!==k){m.dispose();return}
 assets.set(n,m);say('영웅 로딩 '+(++done)+' / '+new Set(ids).size)
 }}
 await Promise.all([task(),task(),task()])
}
const ranks={"1":30,"2":10,"3":20,"4":30,"5":30,"7":20,"8":10,"9":30,"10":10,"11":20,"12":20,"13":20,"15":30,"16":10,"17":10,"18":30,"20":30,"21":30,"22":10,"23":30,"24":20,"25":30,"27":10,"29":10,"30":10,"31":10,"34":20,"44":30,"63":30,"65":20,"71":30,"85":10,"83":30,"6":30,"75":10,"54":10,"102":20,"47":10,"66":10}
// Original BeginFireSkill and FireSkill action names, offsets and attachment points.
const actionNames={"100":"Attack1-1","101":"Attack1-2","102":"Attack1-3","103":"Attack1-4","104":"Attack1-1","105":"Attack1-2","106":"Attack1-3","107":"Attack1-4","114":"Skill1","116":"Skill1","130":"Skill2","140":"Attack3-1","144":"Attack3-2","145":"Attack3-3","148":"Attack3-1","149":"Attack3-2","200":"Attack1","210":"Skill1","220":"Attack2","227":"Attack2","230":"Skill2","240":"Skill3","300":"Attack1","310":"Skill1","330":"Skill2","340":"Attack3","400":"Attack1-1","401":"Attack1-2","402":"Attack1-3","410":"Skill1-2","420":"Skill1-1","430":"Skill2-1","434":"Skill2-2","435":"Skill2-3","436":"Skill2-4","437":"Skill2-5","444":"Attack3","500":"Attack1-1","501":"Attack1-2","502":"Attack1-3","510":"Skill1","520":"Attack2","530":"Skill2","600":"Attack1-1","601":"Attack1-2","602":"Attack1-3","603":"Attack1-4","610":"Skill1","620":"Attack2","630":"Skill2","700":"Attack1","710":"Skill1","720":"Attack2","730":"Skill2","800":"Attack1","810":"Skill1","820":"Attack2","830":"Skill2","840":"Attack3","900":"Attack1-1","901":"Attack1-2","902":"Attack1-3","903":"Attack1-4","910":"Skill1-1","914":"Skill1-2","915":"Skill1-3","930":"Skill2","944":"Attack3","1000":"Attack1","1010":"Skill1","1030":"Skill2","1040":"Attack3","1100":"Attack1","1110":"Skill1","1130":"Skill2","1140":"Attack3","1200":"Attack1","1210":"Skill1","1220":"Attack3","1230":"Skill2","1300":"Attack1","1310":"Skill1","1320":"Attack3","1330":"Skill2","1500":"Attack1-1","1501":"Attack1-2","1502":"Attack1-3","1510":"Skill1","1520":"Attack2","1534":"Skill2","1540":"Attack3","1600":"Attack1","1610":"Skill1","1620":"Skill2","1630":"Skill3","1640":"Attack2","1700":"Attack1-1","1701":"Attack1-2","1702":"Attack1-3","1710":"Skill1","1714":"Skill1","1720":"Skill2-1","1730":"Skill3","1800":"Attack1-1","1801":"Attack1-2","1802":"Attack1-3","1810":"Skill1-3","1820":"Skill2","1830":"Skill3","2000":"Attack1-1","2001":"Attack1-2","2002":"Attack1-3","2010":"Skill1","2020":"Skill2","2030":"Skill3A","2034":"Skill3C","2100":"Attack1-1","2101":"Attack1-2","2102":"Attack1-3","2103":"Attack1-4","2110":"Skill1-a","2114":"Skill1-b","2120":"Skill2-1","2130":"Skill3","2200":"Attack1","2210":"Skill1-1","2214":"Skill1-2","2215":"Skill1-3","2220":"Skill2","2230":"Skill3-1","2234":"Skill3-3","2240":"Attack2","2300":"Attack1-1","2301":"Attack1-2","2302":"Attack1-3","2303":"Attack1-4","2310":"Skill1","2320":"Skill2","2334":"Skill3","2400":"Attack1","2410":"Skill1","2420":"Skill2","2430":"Skill3","2500":"Attack1-1","2501":"Attack1-2","2502":"Attack1-3","2514":"Skill1","2520":"Skill2","2530":"Skill3","2544":"Attack2-2","2700":"Attack1","2710":"Skill1","2720":"Skill2","2730":"Skill3","2740":"Attack2","2900":"Attack1","2910":"Skill1","2920":"Skill2","2930":"Skill3","2940":"Attack1","3000":"Attack1","3010":"Skill1","3020":"Skill2","3030":"Skill3","3100":"Attack1","3110":"Skill1","3120":"Skill2","3130":"Skill3","3140":"Skill3","3400":"Attack1","3410":"Skill1","3420":"Skill2","3430":"Skill3","4400":"Attack1-1","4401":"Attack1-2","4402":"Attack1-3","4410":"Skill1","4420":"Skill2","4430":"Skill3","6300":"Attack1-1","6301":"Attack1-2","6302":"Attack1-3","6303":"Attack1-4","6310":"Skill1","6320":"Skill2","6330":"Skill3","6500":"Attack1-1","6501":"Attack1-2","6502":"Attack1-3","6503":"Attack1-4","6510":"Skill1","6520":"Skill2-1","6524":"Skill2-2","6525":"Skill2-1","6530":"Skill3-1","6534":"Skill3-2","6535":"Skill3-3","7100":"Attack1-1","7101":"Attack1-2","7102":"Attack1-3","7110":"Skill1","7120":"Skill2","7130":"Skill3","7500":"Attack1-1","7501":"Attack1-2","7502":"Attack1-3","7510":"Skill1","7520":"Skill2","7530":"Skill3","7534":"Skill3","7544":"Skill2","8300":"Attack1-1","8310":"Skill1","8320":"Skill2","8330":"Skill3-2-1","8500":"Attack1","8510":"Skill1","8520":"Skill2","8530":"Skill3-1","8534":"Skill3-3","5410":"Skill1","5420":"Skill2","5425":"Skill2","5430":"Skill3","4710":"Skill1","4720":"Skill2","4730":"Skill3","10210":"Skill1","10220":"Skill2A-1","10224":"Skill2A-2","10225":"Skill2B-1","10226":"Skill2B-2","10230":"Skill3","6610":"Skill1-1","6614":"Skill1-2","6615":"Skill1-3","6620":"Skill2-1","6624":"Skill2-2","6625":"Skill2-3","6630":"Skill3-1","6634":"Skill3-2","6635":"Skill3-3"}
const actionFX={"114":[[1000,0,-1],[1001,0,2]],"130":[[30,0,-1]],"140":[[1001,0,2],[1002,0,-1]],"144":[[1003,0,-1]],"210":[[10,0,-1]],"230":[[20,0,-1]],"240":[[30,0,-1]],"310":[[10,0,-1]],"330":[[33,0,-1],[30,0,-1]],"340":[[20,0,-1]],"420":[[20,0,-1]],"430":[[10,0,-1]],"434":[[14,0,-1]],"435":[[14,0,-1]],"436":[[14,0,-1]],"440":[[1000,0,-1]],"444":[[1001,0,-1],[30,0,-1]],"510":[[20,0,-1],[24,0,-1]],"520":[[10,0,-1],[1000,0,-1]],"530":[[30,0,-1]],"610":[[1000,0,-1]],"620":[[1001,0,-1]],"630":[[1002,0,-1]],"710":[[1000,0,-1],[1001,833,-1]],"810":[[10,0,-1]],"820":[[20,0,-1],[23,1200,-1]],"830":[[30,0,-1]],"910":[[20,0,-1],[1000,0,-1],[1001,0,-1]],"915":[[24,600,-1],[1002,0,-1]],"930":[[30,0,-1]],"944":[[10,0,-1]],"1010":[[10,0,-1]],"1030":[[30,0,-1]],"1040":[[20,0,-1]],"1110":[[10,0,-1],[1000,0,-1],[1001,0,-1]],"1130":[[30,0,-1]],"1140":[[1002,0,1],[20,0,-1]],"1210":[[10,0,-1],[12,0,-1]],"1220":[[22,0,-1]],"1230":[[33,0,-1],[30,0,-1]],"1310":[[10,0,-1]],"1320":[[20,0,-1]],"1330":[[30,0,-1]],"1510":[[30,0,-1]],"1520":[[20,0,-1]],"1534":[[10,0,-1]],"1610":[[10,0,-1]],"1620":[[1000,0,-1]],"1630":[[30,0,-1],[33,0,-1]],"1710":[[10,0,-1]],"1720":[[20,0,-1]],"1730":[[30,0,-1],[32,0,-1]],"1810":[[1000,0,-1],[1001,0,-1]],"1820":[[1004,0,-1,-90,1300],[1004,200,-1,90,1300]],"1830":[[1002,0,2],[1003,0,-1]],"2020":[[1000,0,-1]],"2030":[[1001,0,3]],"2110":[[1000,0,-1]],"2120":[[1001,0,-1]],"2130":[[1002,0,-1]],"2210":[[10,0,-1]],"2214":[[1000,0,-1]],"2215":[[12,0,-1],[1001,100,-1]],"2220":[[20,0,-1]],"2230":[[1002,0,-1],[32,0,-1]],"2310":[[10,0,-1]],"2320":[[20,0,-1]],"2334":[[30,0,-1]],"2410":[[1000,0,-1]],"2420":[[1001,0,-1],[1002,2200,-1]],"2430":[[1003,0,-1]],"2710":[[10,0,-1]],"2720":[[20,0,-1]],"2730":[[30,0,-1]],"2910":[[10,0,-1],[1000,200,-1]],"2920":[[20,0,-1]],"2930":[[1001,0,-1]],"3010":[[10,0,-1]],"3020":[[20,0,-1]],"3030":[[30,0,-1]],"3110":[[10,0,-1]],"3120":[[20,0,-1]],"3130":[[30,0,-1]],"3410":[[10,0,-1]],"3420":[[20,0,-1]],"3430":[[30,0,-1]],"4410":[[10,0,-1]],"4420":[[20,0,-1]],"4430":[[30,0,-1]],"6310":[[10,0,-1]],"6320":[[20,0,-1]],"6330":[[30,0,-1]],"6510":[[10,0,-1]],"6520":[[20,0,-1]],"6530":[[30,0,-1],[1000,0,-1]],"7110":[[10,0,-1]],"7120":[[20,0,-1]],"7130":[[30,0,-1],[34,0,-1]],"7510":[[10,0,-1]],"7520":[[20,0,-1]],"7530":[[30,0,-1]],"7534":[[30,0,-1]],"8310":[[10,0,-1]],"8320":[[20,0,-1]],"8330":[[1000,0,-1],[1001,0,-1],[1002,0,-1],[1003,0,-1],[1004,0,-1]],"8510":[[10,0,-1]],"8520":[[20,0,-1]],"8530":[[30,0,-1],[33,0,-1]],"5410":[[10,0,-1]],"5420":[[20,0,-1]],"5425":[[24,0,-1]],"5430":[[30,0,-1]],"10210":[[10,0,-1]],"10220":[[20,0,-1,0,867]],"10224":[[24,0,-1,0,1200]],"10225":[[25,0,-1,0,867]],"10226":[[26,0,-1,0,1200]],"10230":[[30,0,-1]],"4710":[[10,0,-1]],"4720":[[20,0,-1]],"4730":[[30,0,-1]],"6610":[[10,0,-1,0,10000]],"6620":[[20,0,-1,0,10000]],"6630":[[30,0,-1,0,10000]],"6614":[[13,0,-1,0,8000]],"6624":[[23,0,-1,0,8000]],"6634":[[33,0,-1,0,8000]]}
const skillChains={"110":[110,114],"130":[130],"140":[140,144,145],"210":[210],"230":[230],"240":[240],"310":[310],"330":[330],"340":[340],"420":[420],"430":[430,434,435,436,437],"440":[440,444],"510":[510],"520":[520],"530":[530],"610":[610],"620":[620],"630":[630],"710":[710],"720":[720],"730":[730],"810":[810],"820":[820],"830":[830],"910":[910,915],"930":[930,934],"940":[940,944],"1010":[1010,1020],"1030":[1030,1020],"1040":[1040,1020],"1110":[1110],"1130":[1130],"1140":[1140],"1210":[1210],"1220":[1220],"1230":[1230],"1310":[1310],"1320":[1320],"1330":[1330],"1510":[1510],"1520":[1520],"1530":[1530,1534],"1610":[1610],"1620":[1620],"1630":[1630],"1710":[1710],"1720":[1720],"1730":[1730],"1810":[1810],"1820":[1820],"1830":[1830],"2010":[2010],"2020":[2020],"2030":[2030,2034],"2110":[2110,2114],"2120":[2120],"2130":[2130],"2210":[2210,2214,2215],"2220":[2220],"2230":[2230,2234],"2310":[2310,2314],"2320":[2320],"2330":[2330,2334],"2410":[2410],"2420":[2420],"2430":[2430],"2710":[2710],"2720":[2720],"2730":[2730],"2910":[2910],"2920":[2920],"2930":[2930],"3010":[3010],"3020":[3020],"3030":[3030],"3110":[3110],"3120":[3120],"3130":[3130],"3410":[3410,3414],"3420":[3420,3424],"3430":[3430,3434],"4410":[4410],"4420":[4420],"4430":[4430],"6310":[6310],"6320":[6320],"6330":[6330],"6510":[6510],"6520":[6520,6524],"6530":[6530,6534,6535],"7110":[7110],"7120":[7120],"7130":[7130],"7510":[7510],"7520":[7520],"7530":[7530,7534],"8310":[8310],"8320":[8320],"8330":[8330,8334],"8510":[8510],"8520":[8520],"8530":[8530,8534],"10220":[10220,10224],"10225":[10225,10226],"6610":[6610,6614,6615],"6620":[6620,6624,6625],"6630":[6630,6634,6635]}
function actionTrack(a,slot,id,parts){
 const m=a.m?.byName
 if(!m)return []
 if(!slot)return [m.get('Attack1-'+(id%100+1))||m.get('Attack1')].filter(Boolean)
 const tag='Skill'+slot
 // Compound clips are kept separate and use the asset's frame rate.
 const sequence=names=>names.map(n=>m.get(n)).filter(Boolean)
 if(id===7530&&parts.length>1)return sequence(['Skill3','Skill3'])
 if(id===8530||id===8330||id===2230||id===2210){
 const first=m.get(tag+'-1'),last=m.get(tag+'-3')
 const loop=sequence(id!==8330?[tag+'-2']:['Skill3-2-1','Skill3-2-2','Skill3-2-3'])
 if(first&&last&&loop.length){
 const out=[first]
 let left=a.duration*a.speed-first.len-last.len
 for(let j=0;left>0&&j<48;j++){
 const c=loop[j%loop.length]
 out.push({...c,len:Math.min(left,c.len),repeat:true});left-=c.len
 }
 return [...out,last]
 }
 }
 if(id===2030)return sequence(['Skill3A','Skill3B','Skill3C'])
 if(id===2110)return sequence(['Skill1-a','Skill1-b'])
 if(id===430)return sequence(parts.map((_,i)=>'Skill2-'+(i+1)))
 if(id===420)return sequence(['Skill1-1'])
 if(id===1720)return sequence(['Skill2-1'])
 if(id===1810)return sequence(['Skill1-3'])
 if(id===910)return sequence(['Skill1-1','Skill1-2','Skill1-3'])
 const chain=parts.length>1?parts.map(p=>p[0]):skillChains[id]||[id]
 const found=sequence(chain.map(k=>actionNames[k]))
 if(found.length)return found
 return sequence([tag,tag+'-1']).slice(0,1)
}
function startScene(ids){
 cancelAnimationFrame(animLoop)
 playing.length=0
 let prev=performance.now()
 document.querySelectorAll('.hp,.amount').forEach(el=>el.remove())
 actors=ids.map((id,i)=>{const own=(i>>2)===side,dir=own?1:-1
 const rank=ranks[id],melee=rank===30
 const team=ids.slice((i>>2)*4,(i>>2)*4+4),row=team.filter(v=>ranks[v]===rank)
 const index=row.indexOf(id)-(row.length-1)/2,lane=-.245+index*.232+(rank===20?.089:0)
 const home=-dir*((melee?.104:rank===20?.46:.716)+Math.abs(index)*.036)
 const bar=document.createElement('div');bar.className='hp'+(own?'':' foe');bar.innerHTML='<u></u>';$('stage').append(bar)
 return {id,m:assets.get(code(id)),dir,bar,melee,x:-dir*((melee?.405:rank===20?.55:.75)+Math.abs(index)*.04),home,lane,y:lane,clip:0,time:0,flash:0}})
 if(!gl||!program)return
 gl.viewport(0,0,scene.width,scene.height)
 const at=gl.getUniformLocation(program,'at'),flash=gl.getUniformLocation(program,'flash')
 function frame(now){
 if($('battle').hidden)return
 const dt=Math.min(100,now-prev);prev=now
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 for(const a of actors){
 if(!a.m)continue
 const {clips,bones,draws}=a.m
 const t=actors[a.target],enemy=t&&t.dir!==a.dir&&t.clip!==6
 let run=false
 const live=a.clip<6
 if(live&&a.travel?.length&&a.travel[0].at<=now){
 const m=a.travel.shift()
 if(enemy){
 const face=Math.sign(t.x-a.x)||a.dir
 const to=m.relative?a.x+face*m.dist:t.x-face*m.dist
 a.move={...m,x:a.x,y:a.y,end:Math.max(-.88,Math.min(.88,to)),lane:m.relative?a.y:t.y+(a.lane-t.y)*.34}
 }
 }
 if(live&&a.move){
 a.entered=true
 const m=a.move,p=Math.min(1,(now-m.at)/m.duration)
 a.x=m.x+(m.end-m.x)*p;a.y=m.y+(m.lane-m.y)*p
 if(p>=1)a.move=null
 }else if(live&&now>=(a.ready||0)&&a.clip===0&&(!a.entered||a.melee&&enemy)){
 const dx=!a.entered?a.home-a.x:t.x-a.x,dy=!a.entered?0:t.y-a.y
 const dist=Math.hypot(dx,dy*.45)
 const gap=a.entered?.195:0
 if(dist>gap+.006){
 const step=Math.min(Math.min(dt,now-(a.ready||0))*.00114,dist-gap)/dist
 a.x+=dx*step;a.y+=dy*step;run=true
 }else a.entered=true
 }
 if(enemy&&Math.abs(t.x-a.x)>.04)a.face=Math.sign(t.x-a.x)
 a.bar.style.left=(50+a.x*50)+'%';a.bar.style.top=(26-a.y*40)+'%'
 let elapsed=Math.max(0,now-a.time)
 if(a.clip>0&&a.clip<6&&elapsed>=a.duration)a.clip=0
 const k=run&&clips[8]&&a.clip===0?8:a.clip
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
 const si=Math.round(f)*64
 a.sockets=clip.sockets?.subarray(si,si+64)
 const hand=fxCache.get(code(a.id))?.anchors.get(clip.tag)
 a.hand=null
 if(a.sockets){
 const [px,py,pz]=a.sockets.subarray(12,15)
 a.hand={x:a.x+(pz*.94-px*.341)*(a.face||a.dir)*.115,y:a.y+py*.252+(-pz*.341-px*.94)*.13}
 }else if(hand?.length){
 const hf=phase*(hand.length/3-1),lo=Math.floor(hf)*3,hi=Math.min(lo+3,hand.length-3)
 const coord=d=>hand[lo+d]+(hand[hi+d]-hand[lo+d])*(hf%1)
 const px=coord(0),py=coord(1),pz=coord(2)
 a.hand={x:a.x+(pz*.94-px*.341)*(a.face||a.dir)*.115,y:a.y+py*.252+(-pz*.341-px*.94)*.13}
 }
 const pose=a.pose??=new Float32Array(size),mix=f%1
 for(let h=0;h<size;h++)pose[h]=clip.values[idx+h]*(1-mix)+clip.values[end+h]*mix

 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,boneTex)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,3,bones,0,gl.RGBA,gl.FLOAT,pose)
 gl.activeTexture(gl.TEXTURE0)
 gl.uniform4f(at,a.x,a.y,(a.face||a.dir)*.94,-.341)
 gl.uniform1f(flash,Math.max(0,(a.flash-now)/200))
 for(const d of draws){gl.bindVertexArray(d.vao);gl.bindTexture(gl.TEXTURE_2D,d.tex);gl.drawElements(gl.TRIANGLES,d.n,gl.UNSIGNED_INT,0)}
 }
 renderGeometry(now)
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
 $('change').hidden=false
 side=g.side;const ids=side?[...g.deck,...deck]:[...deck,...g.deck]
 $('other').textContent=g.enemy;$('my').textContent=$('nick').value
 $('battle').hidden=false;$('lobby').hidden=true;$('again').textContent='대기실'
 $('log').textContent='';$('clock').textContent='1:30'
 $('shell').classList.remove('finished');$('battle').scrollTop=0;$('result')?.remove();$('panel').hidden=false;$('panel').style.display=''
 $('panel').replaceChildren();$('damage').innerHTML='<b>DPS</b>'
 startScene(ids)
 for(let j=side*4;j<side*4+4;j++){
 const id=ids[j],item=document.createElement('div');item.className='fighter';item.id='f'+j
 const row=document.createElement('div');row.textContent=label(id);const d=document.createElement('span');d.id='d'+j;row.append(d);$('damage').append(row)
 item.innerHTML='<img src="battle/p'+id+'.png" alt=""><button class="auto on" aria-label="'+label(id)+' 자동 스킬"></button><div class="vitals"><u></u><u></u></div>'
 const auto=item.querySelector('button')
 const command=data=>{
 if(!match||match.winner!=null)return
 const unit=match.units[j]
 if(data.type==='auto'||match.t>0)match.moves.push([match.t,j,data.type==='auto'?data.on:data.slot])
 if(data.type==='auto')unit.auto=data.on
 else if(match.t>0)match.cast(unit,data.slot)
 tick(match.packet())
 }
 auto.onclick=()=>command({type:'auto',on:!auto.classList.contains('on')})
 for(let slot=1;slot<=3;slot++){
 const button=document.createElement('button');button.className='skill';button.disabled=true
 button.style.backgroundImage='url(battle/s'+id+'_'+slot+'.png)'
 button.onclick=()=>command({type:'skill',slot});item.append(button)
 }
 $('panel').append(item)
 }
}
// Batched geometry sampled from the original Unity renderer and particle systems.
const stageFX=document.createElement('canvas')
stageFX.width=1280;stageFX.height=712
stageFX.style.cssText='position:absolute;inset:0;width:100%;height:100%;border-radius:0'
$('effects').prepend(stageFX)
const fg=stageFX.getContext('webgl2',{alpha:false,antialias:true}),fxCache=new Map(),playing=[]
let pipeline,vertex,indexBuffer,loc
function initEffects(){
 pipeline=fg.createProgram()
 function compile(type,source){
 const sh=fg.createShader(type);fg.shaderSource(sh,'#version 300 es\n'+source);fg.compileShader(sh)
 if(!fg.getShaderParameter(sh,fg.COMPILE_STATUS))throw Error(fg.getShaderInfoLog(sh))
 fg.attachShader(pipeline,sh)
 }
 compile(fg.VERTEX_SHADER,`precision highp float;
 layout(location=0) in vec3 point;layout(location=1) in vec2 uv;layout(location=2) in vec4 color;
 uniform mat4 world,socket;uniform vec4 anchor;out vec2 v;out vec4 hue;
 void main(){
 vec3 p=(socket*world*vec4(point/512.,1.)).xyz;
 float x=(p.z*.94-p.x*.341)*anchor.z;
 float z=-p.z*.341-p.x*.94;
 gl_Position=vec4(anchor.x+x*.115,.08+.8*(anchor.y+p.y*.252+z*.13),0.,1.);
 v=vec2(uv.x/4096.,1.-uv.y/4096.);hue=color;
 }`)
 compile(fg.FRAGMENT_SHADER,`precision highp float;
 in vec2 v;in vec4 hue;uniform vec4 tint;uniform sampler2D tex;out vec4 outColor;
 void main(){vec4 c=texture(tex,v)*hue*tint;float peak=max(max(c.r,c.g),c.b);float white=min(min(c.r,c.g),c.b);outColor=vec4(c.rgb/max(1.,peak)*c.a*(1.-.55*smoothstep(.55,1.,white)),1.);}`)
 fg.linkProgram(pipeline);if(!fg.getProgramParameter(pipeline,fg.LINK_STATUS))throw Error(fg.getProgramInfoLog(pipeline))
 fg.useProgram(pipeline)
 loc=Object.fromEntries(['world','anchor','tint','socket'].map(k=>[k,fg.getUniformLocation(pipeline,k)]))
 vertex=fg.createBuffer();indexBuffer=fg.createBuffer()
 fg.bindBuffer(fg.ARRAY_BUFFER,vertex);fg.bindBuffer(fg.ELEMENT_ARRAY_BUFFER,indexBuffer)
 for(let i=0;i<3;i++){fg.enableVertexAttribArray(i);fg.vertexAttribPointer(i,[3,2,4][i],i===2?fg.UNSIGNED_BYTE:fg.SHORT,i===2,14,[0,6,10][i])}
 fg.enable(fg.BLEND);fg.blendFunc(fg.ONE,fg.ONE);fg.blendEquation(fg.MAX)
}
const identity=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])
async function loadEffects(n,k){
 if(!fg||fxCache.has(n))return
 if(!pipeline)initEffects()
 const response=await fetch('battle/'+n+'.fx.gz?v='+(n==='Reina'?21:20))
 if(!response.ok)throw Error('Missing effects '+n)
 let data=await response.arrayBuffer()
 if(new Uint8Array(data)[0]===31)data=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const dv=new DataView(data),assets=new Map(),textures=[]
 let p=0
 const int=()=>{p+=4;return dv.getInt32(p-4,true)},read=len=>{const b=new Uint8Array(data,p,len);p+=len;return b}
 const floats=len=>new Float32Array(read(4*len).slice().buffer)
 function geometry(){
 const count=int(),size=int()
 return {verts:read(count*14),indices:read(size*2),size}
 }
 try{
 for(let id=int();id!==-1;id=int()){
 const frames=int(),count=int(),materials=[],local=[],samples=[]
 for(let i=0;i<count;i++){
 const ti=int()
 if(ti<0){materials.push(null);continue}
 if(ti===local.length){
 const img=await createImageBitmap(new Blob([read(int())],{type:'image/png'}),{premultiplyAlpha:'none'})
 const t=fg.createTexture();textures.push(t);local.push(t);fg.bindTexture(fg.TEXTURE_2D,t)
 fg.texImage2D(fg.TEXTURE_2D,0,fg.RGBA,fg.RGBA,fg.UNSIGNED_BYTE,img);img.close()
 fg.texParameteri(fg.TEXTURE_2D,fg.TEXTURE_MIN_FILTER,fg.LINEAR)
 }
 const tint=floats(4),mesh=int()?geometry():null
 materials.push({tex:local[ti],tint,mesh})
 }
 for(let f=0;f<frames;f++){
 const list=[]
 for(const mat of materials){
 const kind=int();if(!kind)continue
 const world=kind===1?floats(16):identity,mesh=kind===2?geometry():mat?.mesh
 if(mat&&mesh?.size)list.push({mat,world,mesh})
 }
 samples.push(list)
 }
 for(const mat of materials){
 if(!mat?.mesh)continue
 const transforms=samples.map(frame=>frame.find(x=>x.mat===mat)?.world)
 mat.fixed=transforms.every(m=>m&&m.every((v,i)=>v===transforms[0][i]))
 }
 assets.set(id,samples)
 }
 const anchors=new Map()
 if(p<data.byteLength){
 const count=int()
 for(let i=0;i<count;i++)anchors.set(new TextDecoder().decode(read(int())),floats(int()*3))
 }
 if(p!==data.byteLength)throw Error('Incomplete FX bundle '+n)
 if(key===k){fxCache.set(n,{assets,textures,anchors});return}
 }finally{if(!fxCache.has(n))textures.forEach(t=>fg.deleteTexture(t))}
}
const identitySocket=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])
function playGeometry(a,slot,part,target,begin,flight=0,key=slot*10+part,socket=-1,yaw=0,stop=0){
 const frames=fxCache.get(code(a.id))?.assets.get(key)
 if(!frames)return false
 const speed=part===0||part>=4?a.speed||1:1
 const natural=frames.length*1000/30/speed
 const duration=flight||stop/speed||(part===3&&a.duration>natural?a.duration:natural)
 const s=Math.sin(yaw*Math.PI/180),c=Math.cos(yaw*Math.PI/180)
 const pivot=yaw?new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1]):null
 playing.push({a,target,frames,begin,duration,flight,part,speed,socket,pivot,marks:a.strikes})
 return true
}
function renderGeometry(now){
 if(!pipeline)return
 fg.clear(fg.COLOR_BUFFER_BIT)
 for(let i=playing.length-1;i>=0;i--){
 const e=playing[i],{a,target,frames,begin,duration,flight,part,speed}=e
 if(now<begin)continue
 const p=(now-begin)/duration
 if(p>=1||(a.clip===6&&part!==1&&!e.start)){playing.splice(i,1);continue}
 const f=Math.floor((now-begin)*.03*speed)%frames.length
 const face=a.face||a.dir
 let x=target.x,y=target.y,dir=face
 if(flight){
 const start=e.start??=a.hand||{x:a.x+face*.08,y:a.y+.206}
 dir=target.x>=start.x?1:-1
 x=start.x+(target.x-start.x)*p
 y=start.y+(target.y+.19-start.y)*p
 }
 const opacity=Math.min(1,(1-p)*8)*(part===1?.76:1)
 fg.uniform4f(loc.anchor,x,y,dir,0)
 fg.uniformMatrix4fv(loc.socket,false,e.socket>=0&&a.sockets?a.sockets.subarray(e.socket*16,e.socket*16+16):e.pivot||identitySocket)
 for(const {mat,world,mesh} of frames[f]){
 fg.bindTexture(fg.TEXTURE_2D,mat.tex)
 const [r,g,b,alpha]=mat.tint
 let weight=1
 if(mat.fixed&&(part===0||part>=4)&&e.marks?.length){
 const d=Math.min(...e.marks.map(time=>Math.abs(now-time)))
 weight=Math.max(0,1-d/Math.min(duration,350))
 if(!weight)continue
 }
 fg.uniform4f(loc.tint,r,g,b,opacity*alpha*weight)
 fg.uniformMatrix4fv(loc.world,false,world)
 fg.bufferData(fg.ARRAY_BUFFER,mesh.verts,fg.STREAM_DRAW)
 fg.bufferData(fg.ELEMENT_ARRAY_BUFFER,mesh.indices,fg.STREAM_DRAW)
 fg.drawElements(fg.TRIANGLES,mesh.size,fg.UNSIGNED_SHORT,0)
 }
 }
}
function beginAction(a,target,slot,id,parts){
 const now=a.time,combo=slot?0:id%100,part=combo>0&&combo<4?combo+3:0
 a.castId=id; a.strikes=[]
 const scheduled=slot&&parts.some(([k])=>actionFX[k]?.some(([key])=>fxCache.get(code(a.id))?.assets.has(key)))
 if(!scheduled&&!playGeometry(a,slot,part,a,now)&&part)playGeometry(a,slot,0,a,now)
 if(slot&&!scheduled)playGeometry(a,slot,3,a,now)
 if(id===8330&&scheduled){
 let at=now
 for(const clip of a.track){
 const idx=['Skill3-2-2','Skill3-2-3','Skill3-2-1','Skill3-1','Skill3-3'].indexOf(clip.tag.split('_').pop())
 if(idx>=0)playGeometry(a,slot,0,a,at,0,actionFX[id][idx][0])
 at+=clip.len/a.speed
 }
 }
 const seen=new Set()
 let offset=0
 a.travel=[]
 for(const [skill,len] of parts){
 const src=match?.units[actors.indexOf(a)]?.byId.get(skill)
 if(!src)continue
 const before=playing.length
 if(scheduled&&id!==8330){
 for(const [key,delay,socket,yaw,stop] of actionFX[skill]||[]){
 if(key===slot*10+2)continue
 playGeometry(a,slot,key===slot*10+3?3:0,a,now+offset+delay/a.speed,0,key,socket,yaw,stop)
 }
 }
 if(!scheduled&&offset&&slot)playGeometry(a,slot,3+parts.findIndex(p=>p[0]===skill),a,now+offset)
 for(const mark of src.trigger[27]?.length?src.trigger[27]:['0']){
 const ids=mark.match(/\[([^\]]+)\]/)?.[1].split(':').map(Number)
 const t=offset+(parseInt(mark)||0)/a.speed
 if([6614,6624,6634].includes(skill)&&ids?.includes(1))playGeometry(a,slot,4,a,now+t,0,slot*10+4,-1,0,1000)
 for(const op of src.actions){
 if(ids&&!ids.includes(op[1])||op[30]?.includes(7)||op[18]||op[19])continue
 if((op[2]===163||op[2]===164)&&target.dir!==a.dir){
 const dist=Number(op[11]?.[0]),ms=Number(op[11]?.[1])/a.speed
 if(Number.isFinite(dist)&&Number.isFinite(ms))a.travel.push({at:now+t,dist:dist*.000108,duration:Math.max(50,ms),relative:op[2]===164})
 }
 if(![2,12,14,16,165].includes(op[2])||target===a)continue
 const delay=op[15]?.[0]||0,arrival=t+delay
 if(seen.has(arrival)||arrival<1)continue
 seen.add(arrival);a.strikes.push(now+arrival)
 const travel=delay||Math.min(arrival,Math.max(100,Math.abs(target.x-a.x)*310))
 playGeometry(a,slot,2,target,now+arrival-travel,travel,skill===5425?26:slot*10+2)
 }
 }
 if(scheduled&&actionFX[skill]?.some(([k])=>k===slot*10+2)&&!playing.slice(before).some(e=>e.flight)){
 playGeometry(a,slot,2,a,now+offset)
 }
 offset+=len/a.speed
 }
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
 document.querySelectorAll('.total').forEach(el=>{
 const teamSide=el.contains($('my'))?side:1-side
 const group=g.units.filter((u,j)=>(j>>2)===teamSide)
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
 for(const event of g.events){
 const [type,i,j,value,slot,critical,block,shield]=event
 const stamp=g.epoch!=null&&Number.isFinite(event.eventMs)?g.epoch+event.eventMs:now
 const a=actors[i],target=actors[j]
 if(type==='cast'){
 a.time=stamp;a.clip=value+1;a.target=j;a.duration=critical||900;a.speed=Number(block)||1;a.track=actionTrack(a,value,slot,Array.isArray(shield)?shield:[])
 // Map every clip to its authored action window, including chained attacks.
 if(!a.track.length&&value===0&&a.m?.clips[1])a.track=[a.m.clips[1]]
 const windows=shield?.map(p=>p[1]).filter(ms=>ms>0)||[]
 const total=a.track.reduce((sum,c)=>sum+c.len,0)
 a.track=a.track.map((c,i)=>({...c,len:windows.length===a.track.length?windows[i]:c.len*a.duration*a.speed/total}))
 beginAction(a,target,value,slot,shield)
 if(value){const b=$('f'+i)?.querySelectorAll('.skill')[value-1];b?.animate([{filter:'brightness(1.35)'},{filter:'brightness(1)'}],500)}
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
 if(target.effect!==stamp||target.source!==i){playGeometry(a,slot||0,1,target,stamp,slot===2&&a.castId===5425?25:(slot||0)*10+1);target.effect=stamp;target.source=i}
 floating(target,type,value,critical,block,shield)
 }else if(type==='dead'){a.move=null;a.travel=[];a.time=now;a.clip=6;cue('Voice',a,'Dead1')}
 }
 if(g.win!=null){
 $('change').hidden=false;$('shell').classList.add('finished')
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

draw();refresh()
