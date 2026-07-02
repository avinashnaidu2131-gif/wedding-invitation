// ---------- Countdown to Aug 22, 2026, 5:00 PM local time ----------
(function countdown(){
  const target = new Date('2026-08-22T17:00:00');
  const els = {
    days: document.getElementById('cd-days'),
    hours: document.getElementById('cd-hours'),
    mins: document.getElementById('cd-mins'),
    secs: document.getElementById('cd-secs'),
  };
  function tick(){
    const now = new Date();
    let diff = Math.max(0, target - now);
    const days = Math.floor(diff / 86400000); diff -= days*86400000;
    const hours = Math.floor(diff / 3600000); diff -= hours*3600000;
    const mins = Math.floor(diff / 60000); diff -= mins*60000;
    const secs = Math.floor(diff / 1000);
    if(els.days){
      els.days.textContent = String(days).padStart(2,'0');
      els.hours.textContent = String(hours).padStart(2,'0');
      els.mins.textContent = String(mins).padStart(2,'0');
      els.secs.textContent = String(secs).padStart(2,'0');
    }
  }
  tick();
  setInterval(tick, 1000);
})();

// ---------- Scratch to reveal ----------
(function scratchCard(){
  const canvas = document.getElementById('scratchCanvas');
  if(!canvas) return;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const wrap = canvas.closest('.scratch-wrap');

  // Tiny off-DOM mirror canvas used ONLY for measuring reveal progress.
  // checkReveal() used to call getImageData() straight on the full-size
  // visible canvas. getImageData forces a synchronous GPU->CPU readback,
  // and doing that every animation frame while actively scratching is
  // expensive on real phones (desktop testing hides this). Every scratch
  // stroke is mirrored, scaled down, onto this 48x48 canvas, and reveal
  // percentage is measured there instead -- a fixed, tiny readback no
  // matter how large the actual card is on screen.
  const SAMPLE_SIZE = 48;
  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = SAMPLE_SIZE;
  sampleCanvas.height = SAMPLE_SIZE;
  const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });

  function size(){
    const rect = wrap.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
    paintScratchLayer();
  }

  function paintScratchLayer(){
    ctx.globalCompositeOperation = 'source-over';
    const grad = ctx.createLinearGradient(0,0,canvas.width,canvas.height);
    grad.addColorStop(0, '#C9A227');
    grad.addColorStop(1, '#7A1D38');
    ctx.fillStyle = grad;
    ctx.fillRect(0,0,canvas.width,canvas.height);

    ctx.fillStyle = 'rgba(251,243,236,0.9)';
    ctx.font = `${Math.max(14, canvas.width*0.055)}px Cinzel, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Positioned above center (not canvas.height/2) so it never sits on top
    // of the date text underneath, even mid-scratch or mid-fade.
    ctx.fillText('Scratch Here', canvas.width/2, canvas.height*0.18);

    // Reset the mirror to fully "unscratched" too, so revealedPct starts
    // back at 0 any time the real canvas gets repainted (e.g. on resize).
    sampleCtx.globalCompositeOperation = 'source-over';
    sampleCtx.fillStyle = '#000';
    sampleCtx.fillRect(0,0,SAMPLE_SIZE,SAMPLE_SIZE);
  }

  let drawing = false;
  let revealedPct = 0;
  let lastPos = null;
  let lastSamplePos = null;

  function getPos(e){
    const rect = canvas.getBoundingClientRect();
    const point = e.touches ? e.touches[0] : e;
    return { x: point.clientX - rect.left, y: point.clientY - rect.top };
  }

  // Stamps a circle at (x,y) and, if there's a previous point in this
  // stroke, also strokes a thick round-capped line from that previous
  // point to this one. mousemove/touchmove events don't fire densely
  // enough to keep up with a fast finger/cursor, so consecutive points
  // can land farther apart than the brush radius. Without connecting
  // them, that gap between two circles never gets cleared, which is
  // what showed up as the trail "lagging behind" / having holes in it.
  function scratch(x,y){
    const r = Math.max(18, canvas.width*0.07);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI*2);
    ctx.fill();
    if(lastPos){
      ctx.lineWidth = r*2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(lastPos.x, lastPos.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    lastPos = { x, y };

    // Same clear, mirrored at sample-canvas scale, so reveal progress can
    // be measured cheaply (see SAMPLE_SIZE note above).
    const scaleX = SAMPLE_SIZE / canvas.width;
    const scaleY = SAMPLE_SIZE / canvas.height;
    const sx = x * scaleX, sy = y * scaleY;
    const sr = Math.max(1.5, r * scaleX);
    sampleCtx.globalCompositeOperation = 'destination-out';
    sampleCtx.beginPath();
    sampleCtx.arc(sx, sy, sr, 0, Math.PI*2);
    sampleCtx.fill();
    if(lastSamplePos){
      sampleCtx.lineWidth = sr*2;
      sampleCtx.lineCap = 'round';
      sampleCtx.lineJoin = 'round';
      sampleCtx.beginPath();
      sampleCtx.moveTo(lastSamplePos.x, lastSamplePos.y);
      sampleCtx.lineTo(sx, sy);
      sampleCtx.stroke();
    }
    lastSamplePos = { x: sx, y: sy };
  }

  let revealCheckQueued = false;
  function checkReveal(){
    // Throttled to once per frame AND reading off the tiny sample canvas
    // (not the full-size visible one) -- see SAMPLE_SIZE note above for
    // why the full-size readback was the real source of lag on phones.
    if(revealCheckQueued) return;
    revealCheckQueued = true;
    requestAnimationFrame(() => {
      revealCheckQueued = false;
      const data = sampleCtx.getImageData(0,0,SAMPLE_SIZE,SAMPLE_SIZE).data;
      let cleared = 0;
      for(let i=3; i<data.length; i+=4){ if(data[i] === 0) cleared++; }
      const total = data.length/4;
      revealedPct = cleared/total;
      if(revealedPct > 0.55){
        // Clear all remaining pixels (including any leftover "Scratch Here"
        // text) immediately, instead of just fading opacity. Fading opacity
        // alone left a semi-transparent copy of the canvas text visible on
        // top of the date text for the duration of the transition, which is
        // what caused the overlapping/garbled text glitch.
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        canvas.style.transition = 'opacity .6s ease';
        canvas.style.opacity = '0';
        canvas.style.pointerEvents = 'none';
        setTimeout(()=>{ canvas.style.display = 'none'; }, 600);
      }
    });
  }

  // lastPos is reset to null whenever a stroke starts or ends, so the
  // very first dab of a new stroke never draws a connecting line back to
  // wherever the previous stroke happened to stop.
  canvas.addEventListener('mousedown', e => { drawing = true; lastPos = null; lastSamplePos = null; const p = getPos(e); scratch(p.x,p.y); });
  canvas.addEventListener('mousemove', e => { if(drawing){ const p = getPos(e); scratch(p.x,p.y); checkReveal(); } });
  window.addEventListener('mouseup', () => { drawing = false; lastPos = null; lastSamplePos = null; });

  canvas.addEventListener('touchstart', e => { drawing = true; lastPos = null; lastSamplePos = null; const p = getPos(e); scratch(p.x,p.y); }, {passive:true});
  canvas.addEventListener('touchmove', e => { if(drawing){ const p = getPos(e); scratch(p.x,p.y); checkReveal(); } }, {passive:true});
  window.addEventListener('touchend', () => { drawing = false; lastPos = null; lastSamplePos = null; });

  // ResizeObserver keeps the canvas locked to the actual box size at all
  // times (self-healing), instead of trusting a single size() call to have
  // run at exactly the right moment relative to layout/fonts/images.
  if(window.ResizeObserver){
    new ResizeObserver(size).observe(wrap);
  } else {
    window.addEventListener('resize', size);
  }
  size();
  // Repaint once webfonts are actually ready, so "Scratch Here" is drawn
  // with correct metrics rather than a fallback font substituted mid-load.
  if(document.fonts && document.fonts.ready){
    document.fonts.ready.then(size);
  }
})();

// ---------- Accordion ----------
(function accordion(){
  document.querySelectorAll('.accordion-head').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.accordion-item');
      const wasOpen = item.classList.contains('open');
      document.querySelectorAll('.accordion-item.open').forEach(i => i.classList.remove('open'));
      if(!wasOpen) item.classList.add('open');
    });
  });
})();

// ---------- RSVP form ----------
(function rsvp(){
  const form = document.getElementById('rsvpForm');
  const thanks = document.getElementById('rsvpThanks');
  if(!form) return;
  form.addEventListener('submit', e => {
    e.preventDefault();
    form.classList.add('hidden');
    thanks.classList.remove('hidden');
  });
})();

// ---------- Side rail active state ----------
(function rail(){
  const dots = document.querySelectorAll('.rail-dot');
  const sections = Array.from(dots).map(d => document.querySelector(d.getAttribute('href')));
  function onScroll(){
    const y = window.scrollY + window.innerHeight/2;
    let activeIdx = 0;
    sections.forEach((sec, i) => { if(sec && sec.offsetTop <= y) activeIdx = i; });
    dots.forEach((d,i) => d.classList.toggle('active', i === activeIdx));
  }
  window.addEventListener('scroll', onScroll, {passive:true});
  onScroll();
})();