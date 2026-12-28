// The chase after the trigger, worked out frame by frame for any Hold (used by simulator.html for the Holds nobody has logged).
// Everyone is a circle. Each frame they all try to step forward at their own speed; where two overlap, they're moved apart, each
// giving way in proportion to his own speed (someone standing still doesn't move). Tested by sim/chase_check.py.
const CHASE = (() => {
  const START = { ch: [-148.838936, -160.09], cl: [-158.280112, -181.728182], el: [-156.126364, -176.791786] }, FIRST = 3;      // where they are 3 frames after the trigger
  const STAND = { 'X-2': [-97.333, -33.6612], 'X-1': [-96.611252, -32.119774], X: [-95.889496, -30.578346] };             // the Crusader's stops
  const U = 1.0012, SPEED = { ch: 2.55 * U, cl: 2.04 * U, el: 2.21 * U, cr: 1.7 * U }, SIZE = { ch: 11, cl: 3, el: 2.5, cr: 3, pr: 2.5 };
  const W1 = [-93.4667, -33.1836], W2 = [-65.4359, 67.8773], REST = [[212.109, 506.889], [498.562, 703.201], [638.789, 829.756]];
  const ROUTE = { ch: [W1, W2, ...REST], cl: [W1, ...REST], el: [W1, ...REST], cr: [[-26.6918, 117.203], [304.455, 595.455]] };
  const REACHED = 10, rad = d => d * Math.PI / 180, TURN = rad(7.2), SHARP = rad(56.8), QUICK = [15.512, 18.076, 14.412].map(rad);   // a sharp corner starts with three quicker turns
  // keep every digit: the corner past the Priest makes a difference of 0.0001 here about a thousand times bigger
  const who = Object.keys(ROUTE), all = [...who, 'pr'], pairs = all.flatMap((a, i) => all.slice(i + 1).map(b => [a, b]));

  // -> { cr, ch, cl, el }: a list of positions each, from the trigger to the end.
  // battles: frames an encounter starts on. Afterwards everyone is a frame further back, but still faces the way he had already turned,
  // so whoever is in a corner cuts it a little (tested by sim/battle_check.py). Just after the release it acts one frame later (18 of 20 logged ones).
  function run(spot, hold, priest, battles = []) {
    const hits = battles.map(b => b >= hold && b < hold + 13 ? b : b - 1), end = Math.max(620, hold + 484), out = { cr: [], ch: [], cl: [], el: [] }, me = {};
    for (const w of who) { const p = START[w] || STAND[spot], g = ROUTE[w][0]; me[w] = { p, was: p, i: 0, face: Math.atan2(g[1] - p[1], g[0] - p[0]), quick: [] }; }
    for (let k = 0; k <= FIRST; k++) out.cr[k] = me.cr.p;
    for (const w of ['ch', 'cl', 'el']) out[w][FIRST] = me[w].p;
    for (let k = FIRST + 1; k <= end; k++) {
      const go = { pr: priest }, v = { pr: 0 }, push = { pr: [0, 0] };
      for (const w of who) {
        const m = me[w], to = ROUTE[w]; push[w] = [0, 0]; go[w] = m.p; v[w] = 0;
        if (w === 'cr' && k < hold) continue;                                    // still praying
        const next = m.i < to.length - 1 && Math.hypot(m.was[0] - to[m.i][0], m.was[1] - to[m.i][1]) < REACHED; if (next) m.i++;
        const g = to[m.i]; let d = Math.atan2(g[1] - m.p[1], g[0] - m.p[0]) - m.face; d = Math.atan2(Math.sin(d), Math.cos(d));
        if (next) m.quick = Math.abs(d) > SHARP ? [...QUICK] : [];
        const most = m.quick.shift() ?? TURN; m.face += Math.max(-most, Math.min(most, d)); v[w] = SPEED[w];
        go[w] = [m.p[0] + v[w] * Math.cos(m.face), m.p[1] + v[w] * Math.sin(m.face)];
      }
      for (const [a, b] of pairs) {
        const x = go[b][0] - go[a][0], z = go[b][1] - go[a][1], n = Math.hypot(x, z), over = SIZE[a] + SIZE[b] - n; if (over <= 0 || !n || !(v[a] + v[b])) continue;
        const s = v[a] / (v[a] + v[b]);
        push[a][0] -= x / n * over * s; push[a][1] -= z / n * over * s; push[b][0] += x / n * over * (1 - s); push[b][1] += z / n * over * (1 - s);
      }
      for (const w of who) { const m = me[w]; m.was = m.p; out[w][k] = m.p = [go[w][0] + push[w][0], go[w][1] + push[w][1]]; }
      if (hits.includes(k)) for (const w of who) { const m = me[w]; if (out[w][k - 2]) { m.p = out[w][k - 1]; m.was = out[w][k - 2]; } }
      const w5 = REST[2]; if (Math.hypot(me.cl.p[0] - w5[0], me.cl.p[1] - w5[1]) < REACHED) break;       // Clasko is past the cutscene line: nothing left to see
    }
    return out;
  }
  return { run };
})();
