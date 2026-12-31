const touch=[],remote=[],points=new Map(),msg=t=>$('#notice').textContent=t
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
function receive(mask){for(let b=0;b<(window.gbaMode?10:8);b++){remote[b]=!!(mask&(1<<b));sync(2,b)}}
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
  if(notifyPeer&&s.link?.open)try{s.link.send('leave')}catch{}
  setTimeout(()=>s.peer?.destroy(),200)
  s.stream?.getTracks().forEach(t=>t.stop())
 }
 const v=$('#feed');v.onplaying=v.onclick=null;v.pause();v.srcObject=null;v.hidden=true
 $('#invite').hidden=true
 window.resetTurn?.();pending=0;channel=null;guest=false;points.clear();update();receive(0)
 $('#overlay').hidden=!!nes&&running
 document.body.classList.remove('guest');showLobby(false);expand(false);msg(note)
}
$('#leave').onclick=()=>end('已離開房間',true)
window.addEventListener('pagehide',()=>{if(active)end('已離開房間',true)})
function direct(s){
 if(!alive(s)||s.mode==='direct')return
 s.mode='direct';clearTimeout(s.timer);$('#invite').hidden=true
 document.body.classList.toggle('guest',s.second)
 if(s.second){$('#feed').hidden=false;$('#overlay').hidden=true;pending=0;s.link.send(String(bits))}
 else $('#turn').hidden=false
 msg((s.second?'2P':'1P')+' 已連線')
}
function bind(s,c){
 s.link=c;channel={get readyState(){return c.open?'open':'closed'},send:x=>c.send(x)}
 c.on('data',d=>{
  if(!alive(s))return
  if(d==='leave')return end('對方已離開房間')
  if(d==='full')return end('房間已滿')
  if(!s.second&&d==='ready'){c.send('direct');direct(s)}
  else if(s.second&&d==='direct')direct(s)
  else if(!s.second&&s.mode==='direct'&&/^\d{1,4}$/.test(String(d)))receive(Number(d)&1023)
 })
 c.on('close',()=>{if(alive(s))end('連線中斷，請重新建立房間')})
}
function connect(second){
 if(active)return
 if(!second&&!running)return msg('請先選擇並啟動遊戲')
 const code=second?$('#roomcode').value.trim():String(crypto.getRandomValues(new Uint32Array(1))[0]%1e8).padStart(8,'0')
 if(!/^\d{8}$/.test(code))return msg('請輸入 8 碼房號')
 const s=active={second,mode:'connecting',room:{code}}
 guest=second;if(second)$('#rom').disabled=true
 pending=0;bits=0;points.clear();update()
 if(second&&running)setPaused(true)
 showLobby(true);msg('連線準備中…')
 const p=s.peer=second?new Peer():new Peer(PREFIX+code)
 p.on('error',e=>{if(alive(s)&&s.mode!=='direct')end(e.type==='peer-unavailable'?'找不到房間，請確認房號':'連線失敗，請再試一次')})
 p.on('disconnected',()=>{if(alive(s)&&s.mode!=='direct'&&!p.destroyed)p.reconnect()})
 if(second){
  s.timer=setTimeout(()=>{if(alive(s))end('連線逾時，請確認房號，或換一個網路再試')},30000)
  p.on('open',()=>{if(alive(s)&&!s.link)bind(s,p.connect(PREFIX+code,{reliable:true}))})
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
  p.on('open',()=>{if(alive(s)&&!s.link){msg('房號 '+code+' ・ 等待 2P');$('#invite').hidden=false}})
  p.on('connection',c=>{
   if(!alive(s)||s.link){c.on('open',()=>{c.send('full');setTimeout(()=>c.close(),500)});return}
   bind(s,c);msg('2P 已加入，正在建立連線…')
   c.on('open',()=>{if(alive(s))p.call(c.peer,s.stream)})
   s.timer=setTimeout(()=>{if(alive(s))end('連線逾時，請重新建立房間')},30000)
  })
 }
}
$('#host').onclick=()=>connect(false)
$('#join').onclick=()=>connect(true)
$('#invite').onclick=async()=>{
 const url=location.origin+location.pathname+'?room='+active.room.code
 try{if(matchMedia('(pointer:coarse)').matches&&navigator.share)await navigator.share({url});else{await navigator.clipboard.writeText(url);$('#invite').textContent='已複製邀請連結'}}catch{}
}
const invited=new URLSearchParams(location.search).get('room')
if(/^\d{8}$/.test(invited||'')){$('#roomcode').value=invited;msg('按「加入 2P」開始連線')}
