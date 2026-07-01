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
  }

  let drawing = false;
  let revealedPct = 0;

  function getPos(e){
    const rect = canvas.getBoundingClientRect();
    const point = e.touches ? e.touches[0] : e;
    return { x: point.clientX - rect.left, y: point.clientY - rect.top };
  }

  function scratch(x,y){
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, Math.max(18, canvas.width*0.07), 0, Math.PI*2);
    ctx.fill();
  }

  let revealCheckQueued = false;
  function checkReveal(){
    // Throttle to once per frame: getImageData is expensive, and running it
    // on every single mousemove/touchmove event was blocking the browser's
    // paint step, which is what made the scratch marks lag behind the
    // cursor/finger instead of appearing instantly.
    if(revealCheckQueued) return;
    revealCheckQueued = true;
    requestAnimationFrame(() => {
      revealCheckQueued = false;
      const data = ctx.getImageData(0,0,canvas.width,canvas.height).data;
      let cleared = 0;
      for(let i=3; i<data.length; i+=4*20){ if(data[i] === 0) cleared++; }
      const total = data.length/(4*20);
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

  canvas.addEventListener('mousedown', e => { drawing = true; const p = getPos(e); scratch(p.x,p.y); });
  canvas.addEventListener('mousemove', e => { if(drawing){ const p = getPos(e); scratch(p.x,p.y); checkReveal(); } });
  window.addEventListener('mouseup', () => drawing = false);

  canvas.addEventListener('touchstart', e => { drawing = true; const p = getPos(e); scratch(p.x,p.y); }, {passive:true});
  canvas.addEventListener('touchmove', e => { if(drawing){ const p = getPos(e); scratch(p.x,p.y); checkReveal(); } }, {passive:true});
  window.addEventListener('touchend', () => drawing = false);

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