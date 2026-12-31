// 放大兩倍再送出，讓視訊壓縮後的中文字仍然清楚。
function startSharpDisplay(source){
 const out=$('#screen')
 out.width=480;out.height=320
 const view=out.getContext('2d',{alpha:false})
 view.imageSmoothingEnabled=false
 let last=-100
 function render(now){
  requestAnimationFrame(render)
  if(now-last<30||!running)return
  last=now
  view.drawImage(source,0,0,480,320)
 }
 requestAnimationFrame(render)
}
