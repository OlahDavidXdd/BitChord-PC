// Runs in a temporary copy of the packaged app, on a fresh Windows runner.
;(() => {
 const {app} = require('electron')
 const fs = require('node:fs')
 const log = (...args) => fs.appendFileSync(process.env.QA_REPORT, JSON.stringify(args)+'\n')
 const wait = ms => new Promise(resolve => setTimeout(resolve,ms))
 let spotify = false, started = false
 app.on('web-contents-created',(_,wc)=>{
   wc.on('did-finish-load',()=>{
     const host = new URL(wc.getURL()).hostname
     if(host==='accounts.spotify.com') {spotify=true;log('Spotify sign-in page loaded')}
   })
 })
 app.on('browser-window-created',(_,win)=>win.webContents.once('did-finish-load',async()=>{
   const page = win.webContents
   if(started || !page.getURL().startsWith('app://bitchord/'))return
   started=true
   const run = script => page.executeJavaScript(script,true)
   const go = path => run("history.pushState({},'',"+JSON.stringify(path)+");dispatchEvent(new PopStateEvent('popstate'));true")
   try {
     await wait(3000)
     await go('/search?q=Alan%20Walker%20Spectre')
     await run(`(()=>{
       window.qaAudio={events:[],seconds:0}; window.decks=[]; window.Audio=new Proxy(Audio,{construct(t,args){const a=new t(...args); window.decks.push(a);return a}})
       for(const name of ['playing','timeupdate','error','waiting','stalled','pause']){
         document.addEventListener(name,e=>{
           if(!(e.target instanceof HTMLMediaElement))return
           const a=window.qaAudio
           if(name!=='timeupdate' && a.events.length<15)a.events.push([name,e.target.error?.code])
           a.seconds=Math.max(a.seconds,e.target.currentTime||0)
         },true)
       }
       return true
     })()`)
     let found=false
     for(let i=0;i<30 && !found;i++){
       await wait(1000)
       found=await run(`(()=>{
         const b=[...document.querySelectorAll('button')].find(x=>/spectre/i.test(x.innerText)&&/song/i.test(x.innerText)&&/walker/i.test(x.innerText))
         if(!b)return false
         b.click();return true
       })()`)
     }
     log('YouTube search match and play click',found)
     let audible=0
     if(found) for(let i=0;i<35 && audible<4;i++){
       await wait(1000)
       if(page.isCurrentlyAudible())audible++
       if([2,10,30].includes(i)) log('Playback',await run(`JSON.stringify([window.qaAudio,navigator.mediaSession.playbackState,navigator.mediaSession.metadata?.title,document.body.innerText.slice(-250),window.decks.map(e=>[e.currentTime,e.readyState,e.paused]),[...document.querySelectorAll('[role=alert],[role=status]')].map(e=>e.innerText.slice(0,120))])`))
     }
     log('Audible samples at one second intervals',audible)
     log('Search screen',await run("document.body.innerText.slice(0,350)"))
     await go('/spotify')
     for(let i=0;i<12;i++){
       await wait(1000)
       if(await run(`(()=>{const b=[...document.querySelectorAll('button,a')].find(x=>x.innerText?.trim()==='Sign In');b?.click();return !!b})()`))break
     }
     for(let i=0;i<15&&!spotify;i++)await wait(1000)
     log('Spotify login loaded',spotify)
     app.exit(spotify && audible>=4?0:1)
   }catch(e){log('Test error',e.name);app.exit(2)}
 }))
})()
