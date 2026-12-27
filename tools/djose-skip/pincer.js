// What happens to Tidus at the Priest, worked out frame by frame from where Clasko and the chocobo go (used by simulator.html).
// Everyone is a circle. Each frame Clasko and the chocobo try to move at their own speed towards the next waypoint; if that
// overlaps Tidus he is moved out to touching distance, and when both overlap him the two moves are added together.
const PINCER = (() => {
  const W4 = [498.562, 703.201], W5 = [638.789, 829.756], SPEED = { ch: 2.55, cl: 2.04, el: 2.21 }, TOUCH = { ch: 15, cl: 7, el: 6.5, pr: 6.5 }, TURN = 10, FROM = 470, EARLY = 440;
  const B = 55.6 * Math.PI / 180, S = Math.sin(B), C = Math.cos(B), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // a stand is [along, side]: units past the Priest along the road, and to the right of the line through him
  const at = (pr, [a, s]) => [pr[0] + a * S + s * C, pr[1] + a * C - s * S];
  const stand = (pr, p) => { const x = p[0] - pr[0], z = p[1] - pr[1]; return [x * S + z * C, x * C - z * S]; };

  function tries(path, w) {                                                    // where he tries to be on each frame
    const out = []; let goal = W4;
    for (let k = 1; k < path.length; k++) {
      const a = path[k - 1]; if (!a) continue;
      if (goal === W4 && k > FROM && dist(a, W4) <= TURN) goal = W5;
      const n = dist(a, goal), v = SPEED[w]; out[k] = n > v ? [a[0] + (goal[0] - a[0]) * v / n, a[1] + (goal[1] - a[1]) * v / n] : path[k];
    }
    return out;
  }
  function over(cut, p) { const [[ax, az], [bx, bz]] = cut; return p[0] > 480 && p[0] < 620 && (bx - ax) * (p[1] - az) - (bz - az) * (p[0] - ax) > 0; }

  // one chase -> run(start) gives Tidus's path from there, the frame he's first touched, and whether he's carried over the line.
  // He gets there after Elma has run past; or give the frame he's there from, and Elma pushes him too
  function chase(ch, cl, el, pr, cut) {
    const tc = tries(ch, 'ch'), tl = tries(cl, 'cl'), te = tries(el, 'el'), last = ch.length - 1;
    const who = [[tc, TOUCH.ch], [tl, TOUCH.cl], [te, TOUCH.el]], reach = k => who.some(([t]) => t[k] && dist(t[k], pr) < 32);
    let near = EARLY; while (near < last && !reach(near)) near++;              // nobody can touch him before this
    function run(start, keep = true, from = 0) {
      let [x, z] = start, meet = 0, win = false; const path = [];
      const busy = k => [[tc[k], TOUCH.ch], [tl[k], TOUCH.cl]].some(([q, r]) => q && dist(start, q) < r - 4);
      let k0 = from || FROM + 1; while (!from && k0 < last && busy(k0)) k0++;                    // someone is already on that spot: he gets there once they've gone by
      for (let k = keep ? k0 : Math.max(k0, near); k <= last; k++) {
        let mx = 0, mz = 0;
        for (let i = 0; i < 4; i++) {
          if (i === 2 && !from) continue;                                       // Elma has already run past
          const q = i < 3 ? who[i][0][k] : pr, r = i < 3 ? who[i][1] : TOUCH.pr; if (!q) continue;
          const dx = x - q[0], dz = z - q[1]; if (dx > r || dx < -r || dz > r || dz < -r) continue; const n = Math.sqrt(dx * dx + dz * dz);
          if (n > 0 && n < r) { mx += dx * (r - n) / n; mz += dz * (r - n) / n; if (q !== pr) meet = meet || k; }
        }
        x += mx; z += mz; if (keep) path[k] = [x, z];
        if (!win && over(cut, [x, z])) { win = true; if (!keep) break; }
        if (!keep && tc[k] && tl[k] && tc[k][0] + tc[k][1] > x + z + 30 && tl[k][0] + tl[k][1] > x + z + 30) break;      // they've left him behind
      }
      return { path, meet, win };
    }
    return { run };
  }
  return { at, stand, chase, NEAR: 6.5, FAR: 15, EARLY };
})();
