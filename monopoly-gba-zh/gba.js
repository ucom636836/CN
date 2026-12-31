window.gbaMode=true
// 歐版大富翁 (BUMP) 會在瀏覽器裡套用中文修補檔，遊戲檔不會上傳。
const MONOPOLY_EU='12095abd84a66c972b0a5390a04984c585cb76476c66047fa55a9d867ccf9638'
async function applyChinese(bytes){
 const digest=await crypto.subtle.digest('SHA-256',bytes)
 if(Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')!==MONOPOLY_EU)return bytes
 const res=await fetch('monopoly-zh.data')
 if(!res.ok)throw Error('中文修補檔下載失敗，請重新整理')
 const patch=new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
 const view=new DataView(patch.buffer),out=new Uint8Array(8388608).fill(255)
 out.set(bytes)
 for(let i=0;i<patch.length;){
  const at=view.getUint32(i,true),n=view.getUint32(i+4,true)
  out.set(patch.subarray(i+8,i+8+n),at);i+=8+n
 }
 return out
}
const $=s=>document.querySelector(s)
let nes=null,running=false,owner=1
const names=['a','b','select','start','up','down','left','right','l','r']
const KEYS=Object.fromEntries(['KeyZ','KeyX','ShiftLeft','Enter','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','KeyW'].map((k,i)=>[k,[1,i]]))
const held=new Set()
function sync(p,b){
 if(!running||p!==owner)return
 const on=p===1?touch[b]:remotes[p]>>b&1
 if(held.has(b)===!!on)return
 if(on){held.add(b);nes.buttonPress(names[b])}
 else{held.delete(b);nes.buttonUnpress(names[b])}
}
function release(){
 for(const b of held)nes.buttonUnpress(names[b])
 held.clear()
}
function choose(p){
 release();owner=p
 for(let b=0;b<10;b++)sync(p,b)
 window.turnChanged?.()
}
window.resetTurn=()=>{owner=1;release();$('#turns').hidden=true;$('#rom').disabled=!!nes;$('#pause').disabled=!nes}
for(const x of document.querySelectorAll('#turns button'))x.onclick=()=>choose(Number(x.dataset.p))
for(const ev of ['keydown','keyup'])window.addEventListener(ev,e=>{
 if(guest||!KEYS[e.code]||e.target.matches('input'))return
 e.preventDefault()
 if(ev==='keydown')points.set(e.code,KEYS[e.code][1]);else points.delete(e.code)
 update()
})
function setPaused(p){
 if(!nes)return
 release()
 if(p)nes.pauseGame();else nes.resumeGame()
 running=!p;$('#pause').textContent=p?'繼續':'暫停'
 $('#overlay').hidden=!p;$('#overlay').textContent='已暫停'
}
$('#pause').onclick=()=>setPaused(running)
$('#rom').onchange=e=>boot(e.target.files[0])
async function boot(file){
 if(!file||guest||nes)return
 try{
 if(!crossOriginIsolated)throw Error('瀏覽器尚未準備好，請重新整理頁面再試一次')
 if(!/\.gba$/i.test(file.name)||file.size>33554432||file.size<192)throw Error('請選擇有效的 .gba 檔')
 let bytes=new Uint8Array(await file.arrayBuffer())
 if(bytes[178]!==150)throw Error('GBA 標頭不正確')
 $('#rom').disabled=$('#join').disabled=true
 $('#hint').textContent='載入掌機中…'
 const original=bytes
 bytes=await applyChinese(bytes)
 const chinese=bytes.length===8388608&&String.fromCharCode(...bytes.slice(172,176))==='BUMP'
 const canvas=chinese?document.createElement('canvas'):$('#screen')
 const get=canvas.getContext.bind(canvas)
 canvas.getContext=(type,opts)=>get(type,{...opts,preserveDrawingBuffer:true})
 const core=await (await import('./mgba.js')).default({canvas})
 await core.FSInit()
 const path='/data/games/'+Array.from(bytes.slice(160,176),x=>x.toString(16).padStart(2,'0')).join('')+(chinese?'-zh':'')+'.gba'
 core.FS.writeFile(path,bytes)
 // 倒帶緩衝會一直佔用記憶體，玩幾分鐘後會讓模擬器當掉。
 core.setCoreSettings({rewindEnable:false,rewindBufferCapacity:0,rewindBufferInterval:0})
 if(!core.loadGame(path))throw Error('模擬器無法讀取此檔案')
 core.toggleInput(false)
 // 遊戲內存檔寫進瀏覽器，下次開啟仍在。
 core.addCoreCallbacks({saveDataUpdatedCallback:()=>{core.FSSync()}})
 nes=core;running=true; if(chinese)startSharpDisplay(canvas)
 $('#overlay').hidden=true;$('#pause').disabled=false
 $('#hint').textContent=file.name+(chinese?' ・ 已套用繁體中文':'')+' ・ 點一下畫面開啟聲音'
 $('#again').hidden=true;$('#rom').parentElement.hidden=true
 if(chinese)remember({name:file.name,bytes:original}).catch(()=>{})
 }catch(err){$('#hint').textContent=err.message;$('#rom').disabled=$('#join').disabled=false;$('#rom').value=''}
}


// 選過的遊戲檔只存在這台裝置的瀏覽器裡，下次不用再選。
function store(mode,run){return new Promise((ok,no)=>{
 const q=indexedDB.open('monopoly-zh',1)
 q.onupgradeneeded=()=>q.result.createObjectStore('rom')
 q.onerror=()=>no(q.error)
 q.onsuccess=()=>{const r=run(q.result.transaction('rom',mode).objectStore('rom'));r.onsuccess=()=>{ok(r.result);q.result.close()};r.onerror=()=>no(r.error)}
})}
const remember=v=>store('readwrite',s=>s.put(v,'last'))
store('readonly',s=>s.get('last')).then(v=>{
 if(!v||nes)return
 $('#again').hidden=false
 const start=()=>boot(new File([v.bytes],v.name))
 $('#again').onclick=start
 // 選過 ROM 就直接開始；用邀請連結進來的是 2P，不啟動。
 if(crossOriginIsolated&&!guest&&!new URLSearchParams(location.search).has('room'))start()
}).catch(()=>{})
