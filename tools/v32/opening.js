// ── 00 OPENING (v3.2) ─────────────────────────
// Desktop (wider than 768 px): the v3 scroll-scrubbed controller and its v3 source
// (R2 Sequence1.mp4), restored as it was in v3. v3.1 replaced both with a coalescing
// seek controller and a GOP-6 derivative on the same origin; that is the desktop lag.
// Phones: a plain muted inline loop at normal speed. A still frame from the footage
// (#seq1-still, a <picture> chosen by aspect ratio) sits above the video and is
// removed only once the video's currentTime and presented frames are seen to advance,
// so the Opening is never black while the film loads, is blocked, or fails.
// v3.1 on phones gated play() on a buffered-download estimate that iOS never
// satisfies (Safari ignores preload) and, through the loader, seeked the video before
// it had played, which on iOS drops the poster and leaves a black element.
// Phone media comes from public CDNs (jsDelivr pinned to a commit, R2 as fallback),
// never from the access-protected preview origin.
// Reduced motion: the still only; no video is requested.
const opening = (() => {
  const wrap = $('#seq1-wrap'), video = $('#seq1-video'), still = $('#seq1-still'), btn = $('#seq1-play');
  // touch-first devices (phones in either orientation, tablets) play; a mouse or trackpad
  // scrubs with the v3 controller. Width alone sent landscape phones (> 768 px) to the scrub.
  const MODE = reduce ? 'still' : (isMob || isTouch) ? 'play' : 'scrub';
  const SRC = MEDIA.opening;
  const S = { mode: MODE, src: '', proven: false, blocked: false, error: '', plays: 0, waits: 0, stalls: 0, inView: true, loaderDone: false, fallback: false };
  const portrait = () => innerWidth / innerHeight < .8;
  const pick = () => MODE === 'scrub' ? SRC.master : portrait() ? SRC.portrait : SRC.landscape;
  const hideStill = () => { still.classList.add('off'); };
  const showStill = () => { still.classList.remove('off'); };
  const setSrc = url => { S.src = url; S.proven = false; video.src = url; };

  if (MODE === 'still') {
    video.removeAttribute('src'); video.hidden = true;
  } else {
    video.muted = true; video.defaultMuted = true; video.playsInline = true;
    video.setAttribute('muted', ''); video.setAttribute('playsinline', ''); video.setAttribute('webkit-playsinline', '');
    video.preload = 'auto';
    if (MODE === 'play') { video.loop = true; video.setAttribute('autoplay', ''); }
    setSrc(pick());
    video.addEventListener('playing', () => { S.blocked = false; btn.hidden = true; });
    video.addEventListener('waiting', () => S.waits++);
    video.addEventListener('stalled', () => S.stalls++);
    video.addEventListener('error', () => {
      S.error = video.error ? 'code ' + video.error.code : 'error';
      // a derivative that fails falls back to the R2 master once; the still stays up meanwhile
      if (MODE === 'play' && !S.fallback) { S.fallback = true; setSrc(SRC.master); tryPlay(); }
    });
  }

  // desktop: the still covers the element until the loader's first seek has presented frame 0
  if (MODE === 'scrub') video.addEventListener('seeked', () => {
    if (typeof video.requestVideoFrameCallback === 'function') {
      let done = false; const fin = () => { if (!done) { done = true; S.proven = true; hideStill(); } };
      video.requestVideoFrameCallback(fin); setTimeout(fin, 1500);
    } else setTimeout(() => { S.proven = true; hideStill(); }, 120);
  }, { once: true });

  // phones: proof of playback = currentTime advancing and two distinct frames presented
  let watching = false;
  function watch() {
    if (watching || S.proven) return; watching = true;
    const t0 = video.currentTime; let frames = 0, last = -1;
    const ok = () => { if (S.proven) return; S.proven = true; watching = false; hideStill(); btn.hidden = true; };
    const check = () => { if (frames >= 2 && Math.abs(video.currentTime - t0) > .05 && !video.paused) ok(); };
    if (typeof video.requestVideoFrameCallback === 'function') {
      const step = (_, m) => { if (S.proven) return; if (m.mediaTime !== last) { last = m.mediaTime; frames++; } check(); if (!S.proven) video.requestVideoFrameCallback(step); };
      video.requestVideoFrameCallback(step);
    } else {
      const tu = () => { frames++; check(); if (S.proven) video.removeEventListener('timeupdate', tu); };
      video.addEventListener('timeupdate', tu);
    }
    setTimeout(() => { watching = false; }, 8000); // allows a later watch() to start over
  }
  function tryPlay() {
    if (MODE !== 'play' || !S.inView || document.hidden) return;
    S.plays++;
    const p = video.play();
    watch();
    if (p && p.then) p.then(() => { S.blocked = false; btn.hidden = true; }).catch(e => {
      // the button only while the film is really stopped (the autoplay attribute may still start it)
      if (e && e.name === 'NotAllowedError' && video.paused) { S.blocked = true; btn.hidden = false; }
    });
  }
  btn.addEventListener('click', () => { S.blocked = false; btn.hidden = true; tryPlay(); });

  if (MODE === 'play') {
    tryPlay();
    // keep it alive: resume after pauses by the system, stalls, or other controls
    setInterval(() => {
      if (!S.inView || document.hidden || S.blocked) return;
      if (video.paused) tryPlay();
      else if (!S.proven) watch();
    }, 1000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) video.pause(); else tryPlay(); });
    addEventListener('pageshow', e => { if (e.persisted) tryPlay(); });
    // rotation: portrait crop ↔ landscape file; the matching still (via <picture>) covers the swap
    let rt = 0;
    addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => {
      const want = S.fallback ? SRC.master : pick();
      if (want !== S.src) { showStill(); setSrc(want); tryPlay(); }
    }, 300); });
  }
  new IntersectionObserver(([e]) => {
    S.inView = e.isIntersecting;
    if (MODE !== 'play') return;
    if (S.inView) tryPlay(); else if (!video.paused) video.pause();
  }, { threshold: 0 }).observe(wrap);

  return {
    state: () => ({ mode: S.mode, src: S.src.split('/').pop(), proven: S.proven, blocked: S.blocked, error: S.error, inView: S.inView, t: +video.currentTime.toFixed(2), paused: video.paused, rate: video.playbackRate, plays: S.plays, waits: S.waits, stalls: S.stalls, still: !still.classList.contains('off') }),
    onLoaderDone: () => { S.loaderDone = true; tryPlay(); },
    reset: () => { if (MODE === 'play') { try { video.currentTime = 0; } catch (e) {} tryPlay(); } },
  };
})();
window.__site.opening = opening;

// ── SEQUENCE 1 SCRUB (v3, restored) ──────────
// The v3 loop, unchanged except: the cursor ring has its own loop since v3.1, the
// still frame takes the same transform as the video, and only desktop scrubs.
{ const seq1Wrap =document.getElementById('seq1-wrap');
  const seq1Video=document.getElementById('seq1-video');
  const seq1Still=document.getElementById('seq1-still');
  const seq1Bar  =document.getElementById('seq1-progress-bar');
  const hint     =document.getElementById('seq1-hint');
  let seq1Dur=0,seq1MediaTime=0,lastBackTs=0;
  const reducedMotion=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const CHASE=1.0,FINE=0.05,MAX_RATE=3.5,BACK_INT=42;
  const SCRUB=opening.state().mode==='scrub';
  if(seq1Video&&SCRUB){
    seq1Video.addEventListener('loadedmetadata',()=>{ seq1Dur=seq1Video.duration||0; },{once:true});
    (function rVFC(){
      if(typeof seq1Video.requestVideoFrameCallback==='function'){
        seq1Video.requestVideoFrameCallback((_,meta)=>{ seq1MediaTime=meta.mediaTime; rVFC(); });
      }
    })();
    window.addEventListener('scroll',()=>{ if(seq1Video.preload!=='auto') seq1Video.preload='auto'; },{once:true,passive:true});
  }
  function getSeq1Progress(){
    if(!seq1Wrap) return 0;
    const total=seq1Wrap.offsetHeight-innerHeight;
    return total<=0?0:Math.max(0,Math.min(1,scrollY/total));
  }
  // UNIFIED RAF
  function tick(){
    requestAnimationFrame(tick);
    const p=getSeq1Progress();
    if(hint) hint.classList.toggle('hide',scrollY>80);
    if(!isMob&&!reducedMotion){ curPX+=(targetPX-curPX)*PDAMP; curPY+=(targetPY-curPY)*PDAMP; }
    else{ curPX+=(0-curPX)*.08; curPY+=(0-curPY)*.08; }
    if(seq1Video){
      const endP=p<.85?0:Math.min(1,(p-.85)/.15);
      const vscale=(1.08+endP*.03).toFixed(4);
      const dX=Math.abs(curPX-lastPX),dY=Math.abs(curPY-lastPY);
      const sChanged=vscale!==seq1Video.dataset.ls;
      if(dX>PTHRESH||dY>PTHRESH||sChanged){
        lastPX=curPX;lastPY=curPY;seq1Video.dataset.ls=vscale;
        seq1Video.style.transform=seq1Still.style.transform=!isMob
          ?`translate(${curPX.toFixed(2)}px,${curPY.toFixed(2)}px) scale(${vscale})`
          :`scale(${vscale})`;
      }
    }
    if(seq1Bar){ seq1Bar.style.transform=`scaleX(${p.toFixed(4)})`; seq1Bar.style.width='100%'; }
    if(SCRUB&&seq1Dur>0&&seq1Video&&!reducedMotion&&!isMob){
      const tgt=p*seq1Dur;
      const ref=(seq1MediaTime>0&&Math.abs(seq1MediaTime-seq1Video.currentTime)<0.1)?seq1MediaTime:seq1Video.currentTime;
      const diff=tgt-ref;
      if(Math.abs(diff)>CHASE){ seq1Video.pause(); seq1Video.currentTime=tgt; }
      else if(diff>FINE){ const rate=Math.min(MAX_RATE,.4+diff*5);
        if(seq1Video.paused) seq1Video.play().catch(()=>{});
        if(Math.abs(seq1Video.playbackRate-rate)>.04) seq1Video.playbackRate=rate;
      } else if(diff<-FINE){
        if(!seq1Video.paused) seq1Video.pause();
        const now=performance.now();
        if(now-lastBackTs>=BACK_INT){ lastBackTs=now;
          const t=Math.max(0,tgt);
          if(typeof seq1Video.fastSeek==='function') seq1Video.fastSeek(t); else seq1Video.currentTime=t;
        }
      } else { if(!seq1Video.paused){ seq1Video.pause(); seq1Video.playbackRate=1; } }
    }
  }
  requestAnimationFrame(tick); }
