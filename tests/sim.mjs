import {
  timing,
  nodes,
  stats,
  shot,
  buy,
  price,
  settle,
  fresh,
  unlocked,
} from "../public/model.js";
for (const strategy of [
  "casual",
  "average",
  "expert",
  "earnings",
  "power",
  "fast",
]) {
  let seed = 42,
    s = fresh(),
    times = [],
    swings = 1,
    buys = 0;
  settle(s, shot(s, 0));
  s.seconds = 12;
  let [perfect, bad, prep] =
    strategy === "casual"
      ? [0.19, 0.23, 1.6]
      : strategy === "expert"
        ? [0.78, 0.02, 0.85]
        : [0.42, 0.09, 1.2];
  while (!s.done && swings++ < 100000) {
    let a = stats(s),
      x = (seed = (seed * 16807) % 2147483647) / 2147483647;
    s.trim = Math.max(0, a.max - 650);
    let r = shot(
      s,
      x < Math.min(0.96, perfect + (a.green - 0.09) * 1.3)
        ? 2
        : x > 1 - bad + (a.yellow - 0.49) * 0.45
          ? 0
          : 1,
    );
    settle(s, r);
    s.seconds +=
      (r.win
        ? (r.duration * 0.25 + timing.drop) / timing.slow - r.duration * 0.25
        : 0) +
      prep +
      timing.windup +
      r.duration / (strategy === "fast" && !r.win ? timing.fast : 1) +
      0.85;
    while (
      s.best >= [10, 25, 50, 100, 200, 300, 400, 500, 600, 650][times.length]
    )
      times.push(Math.round(s.seconds / 60));
    if (s.done || a.max >= 650) continue;
    let rank = (n) =>
      price(s, n) *
      ((strategy === "earnings" && n.b === 3) || (strategy === "power" && !n.b)
        ? 0.25
        : 1);
    let n = nodes
      .filter((n) => unlocked(s, n) && s.levels[n.id] < n.max)
      .sort((a, b) => rank(a) - rank(b))[0];
    if (n && buy(s, n)) {
      buys++;
      s.seconds += 2;
    }
  }
  console.log(
    strategy,
    swings,
    s.earned - 1e12,
    buys,
    (s.seconds / 3600).toFixed(2),
    times.join("/"),
  );
}
