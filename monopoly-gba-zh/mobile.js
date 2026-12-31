// 每位遠端玩家目前按住的鍵（位元遮罩），索引 2～4
const MAX=4,remotes=[0,0,0,0,0],touch=[],points=new Map(),msg=t=>$('#notice').textContent=t
let pending=0,bits=0,guest=false,channel,active=null
function update(){
 let mask=0
 for(let b=0;b<(window.gbaMode?10:8);b++){
 touch[b]=[...points.values()].includes(b)
 if(touch[b])mask|=1<<b
 document.querySelector('[data-k="'+b+'"]').classList.toggle('down',touch[b])
 if(!guest)sync(1,b)
 }
 if(guest){
  if(mask!==bits){pending|=mask; if(channel?.readyState==='open'&&(!active||active.mode==='direct'))try{channel.send(String(mask))}catch{};active?.wake?.()}
 }
 bits=mask
}
function receive(p,mask){remotes[p]=mask;for(let b=0;b<10;b++)sync(p,b)}
const pad=$('#pad')
function press(e){
 const key=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-k]')
 points.set(e.pointerId,key?Number(key.dataset.k):-1);update()
}
// Cancel native mobile gestures over the controller, not over the rest of the page.
const preventPadDefault=e=>{if(e.cancelable)e.preventDefault()}
for(const type of ['contextmenu','selectstart','dragstart','touchstart','touchmove','touchend']){
 pad.addEventListener(type,preventPadDefault,{passive:false,capture:true})
}
pad.onpointerdown=e=>{preventPadDefault(e);pad.setPointerCapture(e.pointerId);press(e)}
pad.onpointermove=e=>{if(points.has(e.pointerId)){preventPadDefault(e);press(e)}}
pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{preventPadDefault(e);points.delete(e.pointerId);update()}
function releasePad(){points.clear();update()}
window.addEventListener('blur',releasePad)
document.addEventListener('visibilitychange',()=>{if(document.hidden)releasePad()})
for(const event of ['keydown','keyup'])window.addEventListener(event,e=>{
 if(!guest||!KEYS[e.code]||e.target?.matches?.('input'))return
 e.preventDefault();e.stopImmediatePropagation()
 if(event==='keydown')points.set(e.code,KEYS[e.code][1]);else points.delete(e.code)
 update()
},true)
function expand(on){
 document.body.classList.toggle('play',on)
 $('#bFull').textContent=on?'退出':'全螢幕'
 if(on)document.documentElement.requestFullscreen?.().catch(()=>{})
 else if(document.fullscreenElement)document.exitFullscreen()
}
$('#bFull').onclick=()=>expand(!document.body.classList.contains('play'))
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)expand(false)})
// 房間：PeerJS 公開伺服器只負責配對，畫面和按鍵由兩台裝置直接傳送。
const PREFIX='cn-monopoly-zh-'
const alive=s=>active===s
function showLobby(on){
 $('#leave').hidden=!on
 for(const x of ['host','join','roomcode'])$('#'+x).hidden=on
}
function end(note='已離開房間',notifyPeer=false){
 const s=active;active=null
 if(s){
  clearTimeout(s.timer)
  for(const x of s.second?[s]:s.seats.values()){clearTimeout(x.timer);if(notifyPeer&&x.link?.open)try{x.link.send('leave')}catch{}}
  setTimeout(()=>s.peer?.destroy(),200)
  s.stream?.getTracks().forEach(t=>t.stop())
 }
 const v=$('#feed');v.onplaying=v.onclick=null;v.pause();v.srcObject=null;v.hidden=true
 $('#invite').hidden=true
 pending=0;channel=null;guest=false;points.clear();update();remotes.fill(0);window.resetTurn()
 $('#overlay').hidden=!!nes&&running
 document.body.classList.remove('guest');showLobby(false);expand(false);msg(note)
}
$('#leave').onclick=()=>end('已離開房間',true)
window.addEventListener('pagehide',()=>{if(active)end('已離開房間',true)})
// 房主：更新 1P～4P 按鈕，並告訴每位朋友現在輪到誰。
window.turnChanged=()=>{
 const s=active
 if(!s||s.second)return
 const on=[...s.seats].filter(([,x])=>x.on).map(([p])=>p).sort()
 $('#turns').hidden=!on.length
 for(const x of document.querySelectorAll('#turns button')){
  const p=Number(x.dataset.p)
  x.disabled=p!==1&&!on.includes(p);x.setAttribute('aria-pressed',p===owner)
 }
 for(const [p,x] of s.seats)if(x.on)x.link.send('turn:'+p+':'+owner)
 $('#invite').hidden=s.seats.size>=MAX-1
 msg('房號 '+s.room.code+(on.length?' ・ 已加入 '+on.map(p=>p+'P').join('、')+' ・ 輪到 '+owner+'P':' ・ 等待朋友加入（最多 3 位）'))
}
function vacate(s,p,seat){
 if(!alive(s)||s.seats.get(p)!==seat)return
 clearTimeout(seat.timer);s.seats.delete(p);remotes[p]=0
 seat.call?.close();setTimeout(()=>seat.link.close(),200)
 if(owner===p)choose(1);else turnChanged()
}
function admit(s,c){
 let p=2;while(s.seats.has(p))p++
 if(!alive(s)||p>MAX){c.on('open',()=>{c.send('full');setTimeout(()=>c.close(),500)});return}
 const seat={link:c,on:false};s.seats.set(p,seat)
 seat.timer=setTimeout(()=>vacate(s,p,seat),30000)
 c.on('open',()=>{if(alive(s))seat.call=s.peer.call(c.peer,s.stream)})
 c.on('data',d=>{
  if(!alive(s)||s.seats.get(p)!==seat)return
  if(d==='leave')vacate(s,p,seat)
  else if(d==='ready'){clearTimeout(seat.timer);seat.on=true;c.send('direct');turnChanged()}
  else if(seat.on&&/^\d{1,4}$/.test(String(d)))receive(p,Number(d)&1023)
 })
 c.on('close',()=>vacate(s,p,seat))
}
// 朋友：連到房主
function joinHost(s,c){
 s.link=c;channel={get readyState(){return c.open?'open':'closed'},send:x=>c.send(x)}
 c.on('data',d=>{
  if(!alive(s))return
  if(d==='leave')return end('房主已關閉房間')
  if(d==='full')return end('房間已滿（最多 4 人）')
  if(d==='direct'){
   s.mode='direct';clearTimeout(s.timer);document.body.classList.add('guest')
   $('#feed').hidden=false;$('#overlay').hidden=true;pending=0;c.send(String(bits))
  }
  const t=/^turn:([2-4]):([1-4])$/.exec(d)
  if(t)msg('你是 '+t[1]+'P ・ '+(t[1]===t[2]?'輪到你了！':'輪到 '+t[2]+'P'))
 })
 c.on('close',()=>{if(alive(s))end('連線中斷，請重新加入房間')})
}
function connect(second){
 if(active)return
 if(!second&&!running)return msg('請先選擇並啟動遊戲')
 const code=second?$('#roomcode').value.trim():String(crypto.getRandomValues(new Uint32Array(1))[0]%1e8).padStart(8,'0')
 if(!/^\d{8}$/.test(code))return msg('請輸入 8 碼房號')
 const s=active={second,mode:'connecting',room:{code},seats:new Map()}
 guest=second;if(second)$('#rom').disabled=true
 pending=0;bits=0;points.clear();update()
 if(second&&running)setPaused(true)
 showLobby(true);msg('連線準備中…')
 const p=s.peer=second?new Peer():new Peer(PREFIX+code)
 p.on('error',e=>{
  if(!alive(s)||s.mode==='direct'||s.seats.size)return
  if(!second&&s.open&&e.type!=='unavailable-id')return
  end(e.type==='peer-unavailable'?'找不到房間，請確認房號':'連線失敗，請再試一次')
 })
 // 房主要一直連著配對伺服器，後面的人才進得來。
 p.on('disconnected',()=>setTimeout(()=>{if(alive(s)&&s.mode!=='direct'&&!p.destroyed&&p.disconnected)p.reconnect()},1000))
 if(second){
  s.timer=setTimeout(()=>{if(alive(s))end('連線逾時，請確認房號，或換一個網路再試')},30000)
  p.on('open',()=>{if(alive(s)&&!s.link)joinHost(s,p.connect(PREFIX+code,{reliable:true}))})
  p.on('call',call=>{
   if(!alive(s)||call.peer!==PREFIX+code)return call.close()
   call.answer()
   call.on('stream',stream=>{
    if(!alive(s))return
    const v=$('#feed');v.srcObject=stream;v.hidden=false
    v.onplaying=()=>{if(alive(s)&&!s.sent){s.sent=true;s.link.send('ready')}}
    v.onclick=()=>v.play().catch(()=>{})
    v.play().catch(()=>msg('請點畫面播放'))
   })
  })
 }else{
  s.stream=$('#screen').captureStream(30)
  p.on('open',()=>{if(alive(s)){s.open=true;turnChanged()}})
  p.on('connection',c=>admit(s,c))
 }
}
$('#host').onclick=()=>connect(false)
$('#join').onclick=()=>connect(true)
$('#invite').onclick=async()=>{
 const url=location.origin+location.pathname+'?room='+active.room.code
 try{if(matchMedia('(pointer:coarse)').matches&&navigator.share)await navigator.share({url});else{await navigator.clipboard.writeText(url);$('#invite').textContent='已複製邀請連結'}}catch{}
}
const invited=new URLSearchParams(location.search).get('room')
if(/^\d{8}$/.test(invited||'')){$('#roomcode').value=invited;msg('按「加入房間」開始連線')}
