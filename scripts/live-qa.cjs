// Runs in a temporary copy of the packaged app, on a fresh Windows runner.
;(() => {
 const {app} = require('electron')
 const fs = require('node:fs')
 const log = (...args) => fs.appendFileSync(process.env.QA_REPORT, JSON.stringify(args)+'\n')
 const wait = ms => new Promise(resolve => setTimeout(resolve,ms))
 // Bach's Open Goldberg Variations, performed and released under CC0 by the artist:
 // https://opengoldbergvariations.org/
 // https://kimikoishizaka.bandcamp.com/album/j-s-bach-open-goldberg-variations-bwv-988-piano
 // Exact recording: https://www.youtube.com/watch?v=T7J_MHLgRt4
 const fixture={title:'Variatio 1. a 1 Clav.',artist:'Kimiko Ishizaka',query:'Kimiko Ishizaka Variatio 1 a 1 Clav'}
 // Only known, explicit provider verdicts are classified as externally blocked.
 const externalRestriction = /This track is age-restricted\. Sign in to YouTube Music in this browser to play it\.|This track isn[’']t available in your country|This track is private|The channel behind this track was terminated/i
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
     await go('/search?q='+encodeURIComponent(fixture.query))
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
         const f=${JSON.stringify(fixture)}
         const norm=s=>s.trim().replace(/\\s+/g,' ').toLowerCase()
         const b=[...document.querySelectorAll('button')].find(x=>{
           const lines=x.innerText.split('\\n').map(norm)
           return lines.includes(norm(f.title))&&lines.includes(norm('Song · '+f.artist))
         })
         if(!b)return false
         b.click();return true
       })()`)
     }
     log('YouTube search match and play click',found,fixture.title,fixture.artist)
     let audible=0, blocked=false
     if(found) for(let i=0;i<35 && audible<4;i++){
       await wait(1000)
       // Do not attempt to sign in or switch clients to overcome a provider verdict.
       blocked=externalRestriction.test(await run("document.body.innerText.slice(-1000)"))
       if(blocked)break
       if(page.isCurrentlyAudible())audible++
       if([2,10,30].includes(i)) log('Playback',await run(`JSON.stringify([window.qaAudio,navigator.mediaSession.playbackState,navigator.mediaSession.metadata?.title,document.body.innerText.slice(-250),window.decks.map(e=>[e.currentTime,e.readyState,e.paused]),[...document.querySelectorAll('[role=alert],[role=status]')].map(e=>e.innerText.slice(0,120))])`))
     }
     log('Audible samples at one second intervals',audible)
     if(blocked)log('YouTube playback SKIPPED: provider requires access unavailable to the signed-out runner')
     else if(!found)log('YouTube playback FAILED: exact public-domain fixture not found; no unrelated track was played')
     else if(audible<4)log('YouTube playback FAILED: fixture did not produce enough audible samples')
     log('Search screen',await run("document.body.innerText.slice(0,350)"))
     await go('/spotify')
     for(let i=0;i<12;i++){
       await wait(1000)
       if(await run(`(()=>{const b=[...document.querySelectorAll('button,a')].find(x=>x.innerText?.trim()==='Sign In');b?.click();return !!b})()`))break
     }
     for(let i=0;i<15&&!spotify;i++)await wait(1000)
     log('Spotify login loaded',spotify)
     // A blocked external check is explicitly incomplete, not a falsely passing test.
     app.exit(spotify && !blocked && audible>=4?0:spotify && blocked?3:1)
   }catch(e){log('Test error',e.name);app.exit(2)}
 }))
})()
