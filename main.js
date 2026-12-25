// Only load the simulation when the playground enters the viewport.
const liveRoot = document.getElementById("live-root");
const launch = liveRoot.querySelector("#mj-launch");
const status = liveRoot.querySelector("#mj-start-status");
let autoStart;
async function startPlayground(){
  if (launch.disabled) return;
  autoStart?.disconnect();
  launch.disabled = true;
  launch.textContent = "Loading playground…";
  try {
    const moduleUrl="./live/playground.js?v=c7afe7561a";
    const { SteerWBCPlayground } = await import(moduleUrl).catch(async ()=>{
      await new Promise(r=>setTimeout(r,800));
      return import(moduleUrl+"&retry="+Date.now());
    });
    new SteerWBCPlayground(liveRoot).launch();
  } catch(error) {
    console.error(error);
    liveRoot.replaceChildren(launch,status);
    launch.disabled = false;
    launch.textContent = "Try again";
    status.hidden=false;
    status.textContent = "Could not open the simulation. Check your connection and WebGL support.";
  }
}
launch.addEventListener("click",startPlayground);
// Avoid loading unrelated videos as the browser travels through the long page.
if(location.hash==="#live")document.getElementById("live").scrollIntoView({behavior:"instant"});
document.querySelectorAll('a[href^="#"]').forEach(link=>link.addEventListener("click", e=>{
  if(e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.defaultPrevented)return;
  const target=document.getElementById(link.hash.slice(1));
  if(!target||Math.abs(target.getBoundingClientRect().top)<innerHeight*2)return;
  document.documentElement.classList.add("jump-to-live");
  requestAnimationFrame(()=>requestAnimationFrame(()=>document.documentElement.classList.remove("jump-to-live")));
}));
if (new URLSearchParams(location.search).get("autostart")==="1" || (location.hash==="#live" && !navigator.connection?.saveData)) startPlayground();
else if ("IntersectionObserver" in window && !navigator.connection?.saveData){
  let timer;
  autoStart=new IntersectionObserver(entries=>{
    const e=entries[entries.length-1];
    clearTimeout(timer);
    if(e.isIntersecting) timer=setTimeout(startPlayground,180);
  });
  autoStart.observe(liveRoot);
}

// One navigation tree for both the fixed index and the small-screen drawer.
;(() => {
  const nav = document.querySelector('#contents');
  const index = nav.querySelector('.toc-index');
  const open = document.querySelector('.toc-open');
  const close = nav.querySelector('.toc-close');
  const shade = document.querySelector('.toc-shade');
  const progress = nav.querySelector('.toc-progress');
  const body = document.body;
  const page = document.querySelector('main.page');
  const behind = [page, document.querySelector('.toc-bar'), document.querySelector('footer')].filter(Boolean);
  const mobile = matchMedia('(width < 960px)');
  const entries = [...index.querySelectorAll('a[href^="#"]')].map(link => ({
    link, section:document.getElementById(link.hash.slice(1))
  })).filter(item => item.section);
  let current, frame = 0;
  const isOpen = () => body.classList.contains('toc-shown');
  function keepVisible() {
    if(!current || !index.clientHeight) return;
    const {top,bottom} = current.link.getBoundingClientRect();
    const view = index.getBoundingClientRect();
    if(top < view.top+8) index.scrollTop -= view.top-top+32;
    else if(bottom > view.bottom-8) index.scrollTop += bottom-view.bottom+24;
  }
  function update() {
    frame = 0;
    const height = document.documentElement.clientHeight;
    const max = Math.max(1,document.documentElement.scrollHeight-height);
    const y = Math.max(0,scrollY);
    const cursor = Math.min(150,Math.max(96,height*.17));
    let active = entries[0];
    for (const entry of entries) {
      if (entry.section.getBoundingClientRect().top > cursor) break;
      active = entry;
    }
    if(y >= max-2) active = entries[entries.length-1];
    progress.style.strokeDashoffset = String(100 - 100*Math.min(1,y/max));
    if(current === active) return;
    current?.link.removeAttribute('aria-current');
    active.link.setAttribute('aria-current','location');
    current = active;
    if(!mobile.matches || isOpen()) keepVisible();
  }
  function schedule(){ if(!frame) frame = requestAnimationFrame(update); }
  function drawer(show, restoreFocus=false) {
    body.classList.toggle('toc-shown',show);
    shade.hidden = !show;
    behind.forEach(el=>{el.inert=show});
    open.setAttribute('aria-expanded',String(show));
    if(show) {
      keepVisible();
      close.focus({preventScroll:true});
    } else if(restoreFocus) open.focus({preventScroll:true});
  }
  function setCompact(compact) {
    // Use the chapter under the reading line to preserve position on reflow.
    const markers = [...page.querySelectorAll('section[id], [id].method-row, .demo-scroll, .system-environment, .evidence, #training-motions')];
    const marker = markers.filter(el=>el.getClientRects().length && el.getBoundingClientRect().top<=125).pop();
    const before = marker?.getBoundingClientRect().top;
    const atEnd = scrollY+innerHeight >= document.documentElement.scrollHeight-2;
    body.classList.toggle('toc-compact',compact);
    if(atEnd) window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'});
    else if(marker) window.scrollBy({top:marker.getBoundingClientRect().top-before,behavior:'instant'});
    (compact ? open : close).focus({preventScroll:true});
    schedule();
    if(!compact) keepVisible();
  }
  open.addEventListener('click',()=>mobile.matches?drawer(true):setCompact(false));
  close.addEventListener('click',()=>mobile.matches?drawer(false,true):setCompact(true));
  shade.addEventListener('click',()=>drawer(false,true));
  nav.addEventListener('click', event=>{
    const link=event.target.closest('a[href^="#"]');
    if(!link || event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if(isOpen()) drawer(false);
    const target=document.getElementById(link.hash.slice(1));
    if(target) {
      target.setAttribute('tabindex','-1');
      if(event.detail===0) target.focus({preventScroll:true});
    }
  });
  document.addEventListener('keydown',event=>{
    if(!isOpen()) return;
    if(event.key==='Escape') { event.preventDefault(); drawer(false,true); }
    if(event.key==='Tab') {
      const first = nav.querySelector('.toc-wordmark'), last = nav.querySelector('.toc-home');
      if(event.shiftKey && document.activeElement===first) {
        event.preventDefault(); last.focus();
      } else if(!event.shiftKey && document.activeElement===last) {
        event.preventDefault(); first.focus();
      }
    }
  });
  function layout() {
    drawer(false);
    const label = mobile.matches ? 'Close contents' : 'Collapse contents';
    close.title=label;
    close.setAttribute('aria-label',label);
    schedule();
  }
  mobile.addEventListener('change',layout);
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  window.addEventListener('pageshow',schedule);
  window.addEventListener('hashchange',schedule);
  new ResizeObserver(schedule).observe(page);
  layout();
})();


// Each clip plays on its own clock, including the hardware demonstrations.
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const autoAllowed = () => !reduce.matches && !navigator.connection?.saveData;
const groups = new Map();
const isTouch = matchMedia('(pointer:coarse)').matches;
const full = document.getElementById("overview-film");
const all = Array.from(document.querySelectorAll('video[data-autoplay]'));
const obs = new IntersectionObserver(entries => {
  for (const e of entries) {
    const s = groups.get(e.target);
    s.visible = e.intersectionRatio >= .12;
    playVisible(s);
  }
}, {threshold:[0,.12,.5]});
// An offscreen poster fetch competes with the first playable frames.
// Assign posters only as they approach the visible part of the page.
function posterFor(v) {
  if(v.dataset.poster && !v.hasAttribute('poster') && v.readyState<2)
    v.poster=v.dataset.poster;
}
const posterTimers=new WeakMap();
const nearMedia = new IntersectionObserver(entries=>{
  for(const e of entries){
    const v=e.target;
    clearTimeout(posterTimers.get(v));
    if(!e.isIntersecting)continue;
    posterTimers.set(v,setTimeout(()=>{
      if(!v.closest("[hidden]"))posterFor(v);
      nearMedia.unobserve(v);
    },145));
  }
},{rootMargin:'160px 0px'});
document.querySelectorAll('video[data-poster]').forEach(v=>nearMedia.observe(v));

// The badge only covers a small corner. Keep it out of the hit target, so
// the movie, gesture controls and keyboard shortcut continue to work.
function playbackBadge(v) {
  const holder=v.parentElement;
  holder.classList.add('clip-host');
  const badge=document.createElement('i');
  badge.setAttribute('aria-hidden','true');
  badge.className='clip-indicator';
  holder.appendChild(badge);
  function state(kind) {
    if(badge.dataset.state===kind)return;
    badge.dataset.state=kind;
    if(kind==='loading')v.setAttribute('aria-busy','true');
    else v.removeAttribute('aria-busy');
  }
  const loading=()=>state('loading');
  const ready=()=>state('');
  const paused=()=>state(v.ended||v.id==='real-writing'?'':'paused');
  v.addEventListener('play',()=>{if(v.readyState<3)loading()});
  v.addEventListener('playing',ready);
  v.addEventListener('waiting',()=>{if(!v.paused)loading()});
  v.addEventListener('canplay',()=>{if(!v.paused)ready()});
  v.addEventListener('pause',paused);
  v.addEventListener('ended',ready);
  v.addEventListener('error',()=>state('paused'));
  return state;
}
const waitingForVideo=new WeakMap();
for(const v of document.querySelectorAll('video[data-autoplay],video[data-film],#real-writing')){
  waitingForVideo.set(v,playbackBadge(v));
}
// pause() alone continues downloading even after the clip is off screen.
// Release partial transfers after a short delay, keeping complete clips and
// the playhead for a return visit. All of these elements use preload=none.
const pausedSources=new WeakMap();
const releaseTimers=new WeakMap(), resumeTimes=new WeakMap();
function keepClip(v) {
  clearTimeout(releaseTimers.get(v));
  releaseTimers.delete(v);
  if(pausedSources.has(v)){
    if(!v.hasAttribute("src"))v.src=pausedSources.get(v);
    pausedSources.delete(v);
  }
}
function leaveClip(v){
  if(pausedSources.has(v)||releaseTimers.has(v)||v.ended||v.networkState!==v.NETWORK_LOADING)return;
  releaseTimers.set(v,setTimeout(()=>{
    keepClip(v);
    if (!v.paused || v.ended || v.networkState!==v.NETWORK_LOADING || document.fullscreenElement===v) return;
    if(v.buffered.length && v.buffered.end(v.buffered.length-1)>=v.duration-.1)return;
    if(v.currentTime>.05 && !v.seeking)resumeTimes.set(v,v.currentTime);
    if(v.src){
      pausedSources.set(v,v.src);
      v.removeAttribute("src");
    }
    v.preload="none";
    v.load();
    waitingForVideo.get(v)?.('');
  },300));
}
document.addEventListener("loadedmetadata",e=>{
  const v=e.target,at=resumeTimes.get(v);
  if(at===undefined)return;
  resumeTimes.delete(v);
  if(!v.currentTime && at<v.duration)v.currentTime=at;
},true);
document.addEventListener("play",e=>keepClip(e.target),true);

// Training clips use the same network slots as the other visible rows.
function trainingVisibility(v,visible){
  let s=groups.get(v);
  if(!s){
    s={video:v,hold:false,requested:false,training:true};
    groups.set(v,s);
    for(const event of ["playing","pause","error"])v.addEventListener(event,()=>releaseSlot(v));
  }
  s.visible=visible;
  playVisible(s);
}


const starters=new Map();
const queued=new Set();
function releaseSlot(v) {
  clearTimeout(starters.get(v));
  if(starters.delete(v))queueMicrotask(pumpVideoQueue);
}
function pumpVideoQueue(){
  if(document.hidden||!full.paused)return;
  for(const s of queued){
    if(starters.size>=3)return;
    const v=s.video;
    queued.delete(s);
    if(!s.visible||s.hold||v.closest('[hidden]'))continue;
    starters.set(v,setTimeout(()=>releaseSlot(v),3800));
    startClip(v);
  }
}
function startClip(v){
  if(v.dataset.film && !v.src)v.src=v.dataset.film;
  v.muted=true;
  v.play().catch(e=>{
    releaseSlot(v);
    if(e.name!=='AbortError'){
      waitingForVideo.get(v)?.('paused');
      v.controls=true;
    }
  });
}
function playVisible(s) {
  const v=s.video;
  clearTimeout(s.timer);
  queued.delete(s);
  if (!s.visible || s.hold || document.hidden || !full.paused || v.closest('[hidden]')) {
    releaseSlot(v);
    v.pause();
    if(!s.visible){leaveClip(v);waitingForVideo.get(v)?.('')}
    else if(s.hold)waitingForVideo.get(v)?.('paused');
    return;
  }
  keepClip(v);
  if (!autoAllowed() && !s.requested && !s.training){posterFor(v);waitingForVideo.get(v)?.('paused');return}
  if(!v.paused)return;
  if(s.requested||v.readyState>=3){startClip(v);return}
  waitingForVideo.get(v)?.('loading');
  // Ignore intermediate sections while a visitor scrolls through the page.
  s.timer=setTimeout(()=>{queued.add(s);pumpVideoQueue()},s.training?140:85);
}

function refreshLoops(){groups.forEach(playVisible)}
for(const x of all) {
  const s={video:x,visible:false,hold:false,requested:false};
  groups.set(x,s);
  function toggle(){
    if(x.error){ x.load(); }
    s.hold = !x.paused && x.readyState>=3;
    s.requested = true;
    playVisible(s);
  }
  x.tabIndex=0;
  for(const event of ['playing','error','pause'])x.addEventListener(event,()=>releaseSlot(x));
  const clickable = !!x.closest('.sequence, .demo-scroll, .training, .hardware-clips, .tracking, .motion-grid') || isTouch;
  if(!x.hasAttribute('aria-labelledby') && !x.hasAttribute('aria-label')) x.setAttribute('aria-label',x.closest('figure')?.querySelector('figcaption')?.textContent.trim()||'Motion example');
  if(clickable){
    x.addEventListener('click',()=>{if(!x.controls)toggle()});
    if(!x.hasAttribute('aria-labelledby'))x.title='Click to pause or play';
    x.addEventListener('dblclick',()=>{if(x.requestFullscreen)x.requestFullscreen().catch(()=>{});else x.webkitEnterFullscreen?.()});
  } else {
    const show=()=>{x.controls=true};
    const hide=()=>{if(!x.paused && !x.matches(':focus-visible'))x.controls=false};
    x.addEventListener('mouseenter',show);
    x.addEventListener('focus',show);
    x.addEventListener('mouseleave',hide);
    x.addEventListener('blur',hide);
    x.addEventListener('pause',()=>{if(x.controls && s.visible && !document.hidden && full.paused)s.hold=true});
    x.addEventListener('play',()=>{s.hold=false});
  }
  x.addEventListener('keydown',e=>{
    if(!x.controls && (e.key===' '||e.key==='Enter')){e.preventDefault();toggle()}
  });
  x.addEventListener('error',()=>{x.controls=true});
  if(!autoAllowed())x.controls=true;
  obs.observe(x);
}

// Switching tasks leaves each clip's playhead and manual pause state intact.
const taskButtons = [...document.querySelectorAll('#manipulation .hardware-tasks button')];
for (const selected of taskButtons) {
  selected.addEventListener('click', () => {
    if (selected.getAttribute('aria-pressed') === 'true') return;
    for (const button of taskButtons) {
      const panel = document.getElementById(button.getAttribute('aria-controls'));
      const active = button === selected;
      button.setAttribute('aria-pressed', String(active));
      if (!active && !panel.hidden) {
        for (const clip of panel.querySelectorAll('video')) {
          groups.get(clip).visible = false;
          clip.pause();
        }
      }
      panel.hidden = !active;
    }
  });
}
document.addEventListener('visibilitychange',refreshLoops);
reduce.addEventListener('change',()=>{for(const s of groups.values()){if(s.training)continue;s.hold=reduce.matches;s.video.controls=reduce.matches}refreshLoops()});
full.addEventListener('play',refreshLoops);
full.addEventListener('pause',refreshLoops);
new IntersectionObserver(([e])=>{if(!e.isIntersecting && !full.paused && !document.fullscreenElement)full.pause()}).observe(full);
document.querySelectorAll('[data-lightbox]').forEach(img=>{
  img.tabIndex=0;
  img.setAttribute('role','button');
  img.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();img.click()}});
});

const signature=document.getElementById('signature');
signature.defaultPlaybackRate=Number(signature.dataset.speed);
const watch=document.getElementById('play-overview');
const poster=document.getElementById('writing-cover');
const signIcons={
 pause:'<path d="M6.8 5v14M17.2 5v14" stroke-width="3.5" stroke-linecap="round" stroke="currentColor"/>',
 play:'<path fill="currentColor" d="M6.5 3.5v17L20 12Z"/>',
 replay:'<path d="M4 9a8.5 8.5 0 1 1 .55 7.15M4 3v6h6" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2"/>'
};
let signVisible=false;
function runSign(){
 if(document.hidden||!signVisible||!autoAllowed()||!full.paused){signature.pause();if(!signVisible)leaveClip(signature);return}
 keepClip(signature);
 if(!signature.src)signature.src='media/videos/signature.mp4?v=2b52fe0bd7';
 signature.muted=true;
 signature.playbackRate=signature.defaultPlaybackRate;
 signature.play().catch(()=>{});
}
new IntersectionObserver(entries=>{signVisible=entries[entries.length-1].isIntersecting;runSign()}).observe(signature);
document.addEventListener('visibilitychange',runSign);
reduce.addEventListener('change',runSign);
const hardware=document.getElementById('real-writing');
const hardwareToggle=document.getElementById('writing-toggle');
const exitFilm=document.getElementById('back-to-cover');
let hardwareVisible=false,hardwareStopped=!autoAllowed(),hardwareStarted=false;
function updateHardware(){
 const action=hardware.ended?'replay':hardware.paused?'play':'pause';
 hardwareToggle.innerHTML='<svg width="16" height="16" aria-hidden="true" viewBox="0 0 24 24">'+signIcons[action]+'</svg><span>Real G1 · 1×</span>';
 hardwareToggle.title={play:'Play real G1 air writing',pause:'Pause real G1 air writing',replay:'Replay the full real G1 writing from the start'}[action];
 hardwareToggle.setAttribute('aria-label',hardwareToggle.title);
}
function runHardware(){
 if(document.hidden||!hardwareVisible||hardwareStopped||poster.hidden||!full.paused){hardware.pause();if(!hardwareVisible)leaveClip(hardware);return}
 keepClip(hardware);
 if(hardware.ended)return;
 if(!hardwareStarted){
   hardwareStarted=true;
   hardware.src='media/videos/writing-intro.mp4?v=a72d8d16fa';
 }
 hardware.muted=true;
 hardware.play().catch(updateHardware);
}
function resetCover(){
 full.pause();full.hidden=true;poster.hidden=false;exitFilm.hidden=true;
 updateHardware();runHardware();runSign();
}
function startOverview(){
 posterFor(full);
 hardware.pause();signature.pause();
 poster.hidden=true;full.hidden=false;exitFilm.hidden=false;
 if(full.ended)full.currentTime=0;
 full.play().catch(()=>full.focus({preventScroll:true}));
}
hardwareToggle.onclick=()=>{
 if(!hardware.paused){hardwareStopped=true;hardware.pause();if(!hardwareVisible)leaveClip(hardware);return}
 keepClip(hardware);
 if(!hardwareStarted){
   hardwareStarted=true;hardware.src='media/videos/16_steerwbc_1x.mp4?v=eda6bb6631';
 }
 if(hardware.ended){
   if(hardware.src.includes('writing-intro.mp4'))hardware.src='media/videos/16_steerwbc_1x.mp4?v=eda6bb6631';
   else hardware.currentTime=0;
 }
 hardwareStopped=false;runHardware();
};
for(const ev of ['play','pause','ended','error','loadedmetadata'])hardware.addEventListener(ev,updateHardware);
new IntersectionObserver(entries=>{
 hardwareVisible=entries[entries.length-1].intersectionRatio>=.16;
 runHardware();
},{threshold:[0,.16]}).observe(poster);
document.addEventListener('visibilitychange',runHardware);
reduce.addEventListener('change',()=>{hardwareStopped=!autoAllowed();runHardware()});
watch.onclick=startOverview;
exitFilm.onclick=()=>{resetCover();watch.focus({preventScroll:true})};

full.addEventListener('play',()=>{runSign();runHardware()});
full.addEventListener('pause',runSign);
full.addEventListener('ended',resetCover);
updateHardware();

// Copy BibTeX
const copyBtn = document.getElementById("copy-bib");
const bibCode = document.getElementById("bib-code");
if (copyBtn && bibCode) {
  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(bibCode.textContent);
      copyBtn.textContent = "Copied";
    } catch {
      // Local HTTP previews may lack the clipboard API.
      window.getSelection()?.selectAllChildren(bibCode);
      copyBtn.textContent = "Text selected";
    }
    setTimeout(() => { copyBtn.textContent = "Copy"; }, 1800);
  });
}

// Figure lightbox with caption
const dialog = document.getElementById("lightbox");
const lbImg = document.getElementById("lightbox-img");
const lbCap = document.getElementById("lightbox-caption");
const lbClose = document.getElementById("lightbox-close");
document.querySelectorAll("[data-lightbox]").forEach((img) => {
  img.addEventListener("click", () => {
    lbImg.src = img.src;
    lbImg.alt = img.alt;
    const figCap = img.closest("figure")?.querySelector("figcaption");
    lbCap.textContent = figCap ? figCap.textContent.trim() : img.alt;
    dialog.showModal();
  });
});
lbClose?.addEventListener("click", () => dialog.close());
dialog?.addEventListener("click", (e) => {
  if (e.target === dialog) dialog.close();
});

const rollingRows=new WeakMap();
;(()=>{
 for(const root of document.querySelectorAll('#ground,#training-motions,.demo-scroll')){
  const contact=root.id==='ground', reel=root.matches('.demo-scroll');
  const toggle=root.querySelector(".tm-toggle"), viewer=root.querySelector(".tm-viewer"), player=viewer?.querySelector("video");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const overview=document.getElementById("overview-film");
  let paused=reduced.matches || (!contact && !!navigator.connection?.saveData);
  const mod=(v,n)=>((v%n)+n)%n;
  const rows=(reel?[root]:[...root.querySelectorAll(contact?".foot-grid":".tm-belt")]).map(row=>{
    const cards=[...row.children], films=cards.map(c=>c.querySelector("video"));
    const sign=row.dataset.direction==='right'?-1:1;
    const speed=sign*(row.classList.contains('command-row')?21:row.classList.contains('path-row')?27:(sign<0?26:30));
    let step=1, width=0, pos=0, last=0, raf=0, drag=null, focus=false, live=false, moved=false;
    row.classList.add("tm-on");
    row.style.overflow="clip";
    let cardWidth=0, resumeAt=0, velocity=0;
    // Momentum from a trackpad already arrives in its wheel events.
    // Only direct touchscreen flicks need an inertial tail.
    function moveBy(px){pos=mod(pos+px/step,cards.length)}
    function holdAuto(){resumeAt=performance.now()+1150}
    function place(){
      const visible=live && !viewer?.open && !document.hidden && (!overview || overview.paused);
      const animate=visible && !paused;
      cards.forEach((card,i)=>{
        const x=(mod(i-pos+1,cards.length)-1)*step;
        card.style.transform='translate3d('+(x-i*step)+'px,0,0)';
        const shown=x<width && x+step>0;
        card.style.visibility=shown?'visible':'hidden';
        if(reel)return;
        if(contact){
          // Keep digits together as the column crosses either edge.
          if(!shown)return;
          const w=cardWidth;
          const room=Math.min(x+w*.05,width-x-Math.min(89,w*.39));
          card.style.setProperty('--readable',String(Math.max(0,Math.min(1,room/10))));
          return;
        }
        const film=films[i];
        if(animate && shown){
          if(!film.dataset.active){
            film.dataset.active="1";
            trainingVisibility(film,true);
          }
        }else if(film.dataset.active){
          delete film.dataset.active;
          trainingVisibility(film,false);
        }
      });
      if(visible && !drag && (velocity || (animate && !focus)) && !raf)raf=requestAnimationFrame(frame);
    }
    function frame(now){
      raf=0;
      const dt=last?Math.max(0,Math.min(60,now-last)):0;
      if(velocity){
        const decay=Math.exp(-dt/155);
        moveBy(velocity*155*(1-decay));
        velocity*=decay;
        if(Math.abs(velocity)<.018)velocity=0;
      }else if(!drag && !focus && !paused && now>=resumeAt){
        const ramp=Math.min(1,(now-resumeAt)/420);
        moveBy(speed*dt/1000*ramp*ramp*(3-2*ramp));
      }
      last=now;
      place();
    }
    function refresh(){last=0;cancelAnimationFrame(raf);raf=0;place()}
    rollingRows.set(row,{position:()=>pos,align:(p,hold=0)=>{pos=mod(p,cards.length);velocity=0;if(hold)resumeAt=performance.now()+hold;refresh()}});
    new ResizeObserver(()=>{
      if(!row.clientWidth)return;
      width=row.clientWidth;
      cardWidth=cards[0].getBoundingClientRect().width;
      step=cardWidth+parseFloat(getComputedStyle(row).columnGap);
      refresh();
    }).observe(row);
    new IntersectionObserver(entries=>{
      live=entries[entries.length-1].isIntersecting;
      if(!live)velocity=0;
      refresh();
    }).observe(row);
    row.addEventListener('wheel',e=>{
      if(drag || e.ctrlKey || e.metaKey || e.defaultPrevented)return;
      const unit=e.deltaMode===1?16:e.deltaMode===2?width:1;
      const sideways=Math.abs(e.deltaX)>Math.abs(e.deltaY);
      if(!sideways && !e.shiftKey)return;
      const dx=sideways?e.deltaX:e.deltaY;
      if(!dx)return;
      if(e.cancelable)e.preventDefault();
      velocity=0;holdAuto();moveBy(dx*unit);place();
    },{passive:false});
    row.addEventListener('dragstart',e=>e.preventDefault());
    row.addEventListener('pointerdown',e=>{
      if(!e.isPrimary || e.button!==0 || drag)return;
      velocity=0;moved=false;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,p:pos,prev:e.clientX,time:e.timeStamp,v:0};
      refresh();
    });
    row.addEventListener('pointermove',e=>{
      if(!drag || drag.id!==e.pointerId)return;
      const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
      if(!moved){
        if(Math.abs(dx)<5 || Math.abs(dx)<Math.abs(dy))return;
        row.setPointerCapture(e.pointerId);
        row.classList.add('tm-drag');moved=true;
      }
      const dt=e.timeStamp-drag.time;
      if(dt>0){
        const sample=(drag.prev-e.clientX)/Math.max(dt,8);
        drag.v=dt>90?sample:.55*sample+.45*drag.v;
        drag.time=e.timeStamp;drag.prev=e.clientX;
      }
      pos=mod(drag.p-dx/step,cards.length);place();
    });
    const stop=e=>{
      if(!drag || e.pointerId!==drag.id)return;
      if(moved){
        holdAuto();
        if(e.type==='pointerup' && e.pointerType==='touch' && !reduced.matches && e.timeStamp-drag.time<75){
          velocity=Math.max(-2.4,Math.min(2.4,drag.v));
          if(Math.abs(velocity)<.08)velocity=0;
        }
      }
      drag=null;row.classList.remove('tm-drag');refresh();
    };
    window.addEventListener('pointerup',stop);
    window.addEventListener('pointercancel',stop);
    row.addEventListener('lostpointercapture',e=>{if(e.target===row)stop(e)});
    // A swipe starting on a movie must not generate a play/pause or open its viewer.
    for(const event of ['click','dblclick'])row.addEventListener(event,e=>{
      if(moved && e.detail){e.preventDefault();e.stopPropagation()}
    },true);
    if(contact || reel){
      if(reel)row.addEventListener('click',e=>{
        if(!moved && e.target.closest('.phase-rail')){holdAuto();resumeAt+=3200}
      });
      return refresh;
    }
    row.addEventListener("focusin",e=>{focus=e.target.matches(':focus-visible');refresh()});
    row.addEventListener("focusout",()=>{focus=false;refresh()});
    row.addEventListener('keydown',e=>{
      if(!['ArrowRight','ArrowLeft'].includes(e.key))return;
      e.preventDefault();
      const dest=mod(cards.indexOf(e.target)+(e.key==='ArrowRight'?1:-1),cards.length);
      pos=mod(dest-1,cards.length);refresh();cards[dest].focus({preventScroll:true});
    });
    cards.forEach((c,i)=>c.addEventListener('click',e=>{
      root.querySelector('#tm-title').textContent=c.querySelector("span").textContent;
      player.poster=films[i].poster||films[i].dataset.poster;player.src=films[i].dataset.film;
      viewer.showModal();update();player.play().catch(()=>{});
    }));
    return refresh;
  });
  function update(){
    if(toggle){
      toggle.textContent=paused?"Play":"Pause";
      toggle.setAttribute('aria-label',toggle.textContent+" training motions");
    }
    rows.forEach(refresh=>refresh());
  }
  toggle?.addEventListener('click',()=>{paused=!paused;update()});
  if(viewer){
  viewer.querySelector('.tm-close').onclick=()=>viewer.close();
  viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close()});
  viewer.addEventListener('close',()=>{player.pause();player.removeAttribute('src');player.load();update()});
  }
  reduced.addEventListener('change',()=>{paused=reduced.matches;update()});
  document.addEventListener('visibilitychange',update);
  overview?.addEventListener('play',update);
  overview?.addEventListener('pause',update);
  update();
 }
})();

;(()=>{
 for(const box of document.querySelectorAll('.sequence')){
   const v=box.querySelector('video'),buttons=[...box.querySelectorAll('button')];
   const cue=Number(v.dataset.cue)||0;
   let last=-1,initial=true;
   function display(){
     const t=initial ? cue : v.currentTime;
     const i=buttons.findLastIndex(b=>Number(b.dataset.start)<=t);
     if(i<0 || i===last)return;
     last=i;
     const caption = box.querySelector('figcaption strong');
     if (caption && buttons[i].dataset.command) caption.textContent = buttons[i].dataset.command;
     buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)));
   }
   function startAtPoster(){
     if(!initial)return;
     initial=false;
     display();
   }
   if(v.readyState>=1)startAtPoster();
   else v.addEventListener('loadedmetadata',startAtPoster,{once:true});
   buttons.forEach(b=>b.onclick=()=>{
     initial=false;
     v.currentTime=Number(b.dataset.start);
     const g=groups.get(v);
     if(g){g.hold=false;g.requested=true}
     v.play().catch(()=>{});
     display();
   });
   v.addEventListener('timeupdate',display);v.addEventListener('seeked',display);display();
 }
})();

;(() => {
  const section = document.querySelector('#capabilities');
  const picker = section.querySelector('.mode-picker');
  const row = section.querySelector('.command-row');
  const carousel = rollingRows.get(row);
  let active, timer;
  function clear() {
    clearTimeout(timer);
    if (!active) return;
    active.button.setAttribute('aria-pressed', 'false');
    active.demo.classList.remove('mode-focus');
    active = null;
  }
  function position() {
    if (!active) return;
    const demo = active.demo;
    const inset = row.clientWidth >= 2.9 * demo.offsetWidth ? 1 : 0;
    carousel.align([...row.children].indexOf(demo) - inset, 8500);
  }
  picker.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    clear();
    const demo = document.getElementById(button.getAttribute('aria-controls'));
    active = {button, demo};
    button.setAttribute('aria-pressed','true');
    demo.classList.add('mode-focus');
    position();
    const video = demo.querySelector('video');
    const group = groups.get(video);
    group.hold = false;
    group.requested = true;
    video.play().catch(() => {});
    if (demo.getBoundingClientRect().bottom > window.innerHeight) {
      row.scrollIntoView({block:'nearest', behavior:reduce.matches ? 'instant' : 'smooth'});
    }
    timer = setTimeout(clear, 8500);
  });
  row.addEventListener('wheel', e => { if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) clear(); }, {passive:true});
  row.addEventListener('pointermove', () => { if (row.classList.contains('tm-drag')) clear(); });
  window.addEventListener('resize', clear);
})();



;(()=>{
  const root=document.getElementById('paths');
  if(!root)return;
  const modes=[...root.querySelectorAll('.path-modes button')];
  const panels=modes.map(b=>document.getElementById(b.getAttribute('aria-controls')));
  modes.forEach((button,i)=>button.addEventListener('click',()=>{
    if(!panels[i].hidden)return;
    const old=panels.find(p=>!p.hidden);
    const current=[...old.querySelectorAll('video')];
    current.forEach(v=>v.pause());
    const offsets=[...old.querySelectorAll('.path-row')].map(r=>rollingRows.get(r).position());
    const heading=root.querySelector('.path-modes').parentElement.querySelector('h3');
    heading.textContent=i===0?'Wrist tracking':'Wrist and pelvis tracking';
    old.hidden=true;
    panels[i].hidden=false;
    panels[i].querySelectorAll('.path-row').forEach((r,n)=>rollingRows.get(r).align(offsets[n]));
    modes.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    panels[i].querySelectorAll('video').forEach((v,j)=>{
      const prev=current[j];
      const sm=groups.get(prev), dest=groups.get(v);
      dest.hold=sm.hold;
      dest.requested=sm.requested;
      if(prev.readyState && sm.visible){
        if(!v.readyState && dest.hold){v.preload='auto';v.load()}
        v.currentTime=prev.currentTime;
      }
    });
  }));
})();


// Keep rich copies of a text selection free of the nonselectable media below it.
// Copying text alone, inputs and the BibTeX button retain native behavior.
document.addEventListener('copy',event=>{
  const selection=window.getSelection();
  if(event.defaultPrevented || !event.clipboardData || selection?.rangeCount!==1 ||
     selection.isCollapsed || event.target.closest?.('input,textarea,[contenteditable]')) return;
  const range=selection.getRangeAt(0);
  const main=document.querySelector('main');
  if(!main?.contains(range.commonAncestorContainer))return;
  const content=range.cloneContents();
  if(!content.querySelector('video'))return;
  const text=selection.toString().trim();
  if(!text)return;
  const box=document.createElement('div');
  box.append(content);
  box.querySelectorAll('.demo-scroll,.tm-belt,.phase-rail,video,[hidden],.mj-shell,.mj-tools,.sketch-hud').forEach(el=>el.remove());
  box.querySelectorAll('figure,div,section').forEach(el=>{
    if(!el.textContent.trim() && !el.querySelector('img'))el.remove();
  });
  event.clipboardData.setData('text/plain',text);
  if(box.textContent.trim())event.clipboardData.setData('text/html',box.innerHTML.trim());
  event.preventDefault();
});

