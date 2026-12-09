// Shared engine for the Djose Skip graphics.
//
// Every graphic is a pure function of time: draw(t) paints the state at t seconds.  That gives two modes from one page:
//   site mode  (default)      plays once when scrolled into view, then stays interactive (filters, hover)
//   video mode (?video=1)     fixed 1920x1080 stage, no controls; render.mjs calls window.renderAt(t) for each frame.
//                             &alpha=1 makes the background transparent so the clip can sit over gameplay in Resolve.
(function () {
  const q = new URLSearchParams(location.search);
  const VIDEO = q.has('video'), ALPHA = q.has('alpha');
  document.documentElement.classList.toggle('video', VIDEO);
  document.documentElement.classList.toggle('alpha', ALPHA);

  const ease = {
    out: x => 1 - Math.pow(1 - clamp01(x), 3),
    inOut: x => { x = clamp01(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
    back: x => { x = clamp01(x); const c = 1.4; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); },
  };
  function clamp01(x) { return Math.max(0, Math.min(1, x)); }
  // progress of a step that starts at `start` and lasts `dur` seconds
  const prog = (t, start, dur) => clamp01((t - start) / dur);

  // Run a graphic.  opts: { duration, draw(t) }.  Returns { replay(speed) }.
  function graphic(opts) {
    let raf = null;
    window.DURATION = opts.duration;
    window.renderAt = t => opts.draw(t);
    function play(speed = 1) {
      cancelAnimationFrame(raf);
      const t0 = performance.now();
      const tick = now => {
        const t = (now - t0) / 1000 * speed;
        opts.draw(Math.min(t, opts.duration));
        if (t < opts.duration) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }
    if (VIDEO) { opts.draw(0); }
    else {
      opts.draw(0);
      const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { play(); io.disconnect(); } }, { threshold: 0.3 });
      io.observe(document.querySelector('.stage'));
    }
    window.READY = true;
    return { replay: play };
  }

  // embedded in another page (iframe): tell the parent our height so it can size the frame without scrollbars
  if (window.parent !== window) {
    const post = () => window.parent.postMessage({ djoseHeight: document.documentElement.scrollHeight, page: location.pathname }, '*');
    new ResizeObserver(post).observe(document.body); window.addEventListener('load', post);
  }

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  window.DS = { VIDEO, ALPHA, ease, prog, clamp01, graphic, esc };
})();
