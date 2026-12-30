// The Hold equation, its usual values and the five sliders: shared by the calculator and the simulator.
if (window.self !== window.top) document.documentElement.classList.add('framed');
const HOLD = (() => {
  const PRAY = 181;
  const SPOT = { 'X-1': { target: 136, run: 26, least: 22 }, 'X': { target: 132, run: 25, least: 21 } };   // least: Run from the edge of talk range, worked out
  const TALKS = { Japanese: [26, 27], Chinese: [23, 24], English: [28, 29] };      // the usual ones
  const SPINS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 30];           // 30: only from exactly behind him; nothing between
  const RANGE = { talk: [22, 32], run: [21, 55], spin: [1, 16], stay: [0, 1], pause: [0, 12] };    // the Spin slider counts along SPINS
  const COL = { talk: '#3fe0ff', run: '#9defff', spin: '#c58bff', stay: '#ff9a3c', pause: '#ffffff', hold: '#ffd24a' };
  const KEYS = ['talk', 'run', 'spin', 'stay', 'pause'];         // what you put in; Hold is what comes out
  const $ = id => document.getElementById(id);
  const cap = k => k[0].toUpperCase() + k.slice(1);

  const clamp = (v, [lo, hi]) => Math.max(lo, Math.min(hi, v));
  const holdOf = s => PRAY + s.spin + s.stay - s.talk - s.run - s.pause;       // each pause during the Hold: Clasko walks a frame less
  const angle = n => n === 1 ? 'less than 12°' : n === 30 ? 'exactly behind him' : n === 15 ? '90° or more' : `${n * 6}-${n * 6 + 6}°`;
  const frames = n => `${n} frame${n === 1 ? '' : 's'}`;
  const times = n => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
  const sum = s => `${PRAY} + ${s.spin} + ${s.stay} − ${s.talk} − ${s.run} − ${s.pause} =\u00a0${holdOf(s)}`;

  function verdict(spot, hold) {
    const d = hold - SPOT[spot].target;
    return d ? `Hold ${frames(Math.abs(d))} too ${d < 0 ? 'short' : 'long'}` : 'The right Hold: Clasko and the chocobo reach the Priest together';
  }
  const tone = (spot, hold) => { const d = hold - SPOT[spot].target; return d ? d < 0 ? 'short' : 'long' : 'ok'; };      // colours: hold.css

  // a new stop or language starts from a combination that works
  function start(s) {
    s.talk = TALKS[s.lang].at(-1); s.run = SPOT[s.spot].run; s.stay = s.pause = 0;
    const need = () => SPOT[s.spot].target - PRAY + s.talk + s.run;
    if (need() < 1) s.run++;                                 // Chinese on X: nearly straight in front of him, where Run is 26
    s.spin = need();
  }

  // the changes that would put it right, each on its own
  function fixes(s) {
    const d = holdOf(s) - SPOT[s.spot].target, out = [];
    if (d) for (const [k, v] of [['pause', s.pause + d], ['spin', s.spin - d], ['talk', s.talk + d], ['run', s.run + d], ['stay', s.stay - d]]) {
      if (k === 'spin' ? !SPINS.includes(v) : v !== clamp(v, RANGE[k])) continue;
      out.push(`<button data-k="${k}" data-v="${v}"><b>${cap(k)} ${v}</b>${k === 'spin' ? v === 30 ? ': stand exactly behind him' : `: stand ${angle(v)} round` : k === 'pause' ? v ? `: pause ${times(v)} during the Hold` : ': don\'t pause' : ''}</button>`);
    }
    return out;
  }

  // the sliders are made once, so dragging one is never interrupted by a redraw; change(key, value) is called as they move
  function sliders(el, s, change) {
    el.innerHTML = KEYS.map(k => `<div class="row" style="--c:${COL[k]}"><label for="${k}">${cap(k)}</label>
      <button class="step less" data-k="${k}" data-d="-1" aria-label="${cap(k)} down 1">&minus;</button>
      <input type="range" id="${k}" min="${RANGE[k][0]}" max="${RANGE[k][1]}" step="1">
      <button class="step more" data-k="${k}" data-d="1" aria-label="${cap(k)} up 1">+</button>
      <output id="${k}-v" for="${k}"></output><small id="${k}-h"></small></div>`).join('');
    el.addEventListener('input', e => change(e.target.id, e.target.id === 'spin' ? SPINS[e.target.value - 1] : +e.target.value));
    el.addEventListener('click', e => { const b = e.target.closest('.step'); if (!b) return; const { k, d } = b.dataset;
      change(k, k === 'spin' ? SPINS[clamp(SPINS.indexOf(s.spin) + +d, [0, SPINS.length - 1])] : clamp(s[k] + +d, RANGE[k])); });
  }

  // put the numbers and notes beside the sliders, and mark the chosen buttons
  function show(s) {
    document.querySelectorAll('.chips[data-key]').forEach(c => c.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(s[c.dataset.key]))));
    for (const k of KEYS) { $(k).value = k === 'spin' ? SPINS.indexOf(s.spin) + 1 : s[k]; $(k + '-v').textContent = s[k]; }
    const { least } = SPOT[s.spot];
    $('talk-h').textContent = `Usually ${TALKS[s.lang].join(' or ')} in ${s.lang}`;
    $('run-h').textContent = s.run < least + 2 ? `Only from as far ahead as you can talk to him. About ${least} should be the shortest`
      : s.run > 39 ? 'Longer than the run itself: you would have to wait before running'
      : s.run > 28 ? 'From behind him, or with a wait before running'
      : s.spot === 'X' ? 'Usually 25, or 26 if you stand almost straight in front of him' : 'Usually 26. Shorter from further ahead, longer from behind';
    $('spin-h').textContent = s.spin === 30 ? 'Stand exactly behind him, within about 1°. 29 or 30 when tested' : `Stand ${angle(s.spin)} round from the way he's walking`;
    $('stay-h').textContent = s.stay ? 'He was already on the spot when you talked to him' : 'He just stepped onto the spot. 1 if he was already there';
    $('pause-h').textContent = s.pause ? `You pause the game ${times(s.pause)} between the trigger and the release` : 'Each time you pause the game during the Hold takes a frame off it';
  }
  return { PRAY, SPOT, TALKS, SPINS, COL, holdOf, angle, times, sum, verdict, tone, start, fixes, sliders, show };
})();
