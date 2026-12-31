if(!crossOriginIsolated&&navigator.serviceWorker){
 navigator.serviceWorker.register('sw.js')
 navigator.serviceWorker.ready.then(()=>{
  if(sessionStorage.isolated)return
  sessionStorage.isolated='1';location.reload()
 })
}else sessionStorage.removeItem('isolated')
