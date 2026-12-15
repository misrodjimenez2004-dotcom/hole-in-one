export const branches = ["Power", "Control", "Ball", "Earnings"];
const names = [
  "Stronger Grip|Better Stance|Club Reinforcement|Improved Shaft|Heavier Club Head|Muscle Training|Enhanced Impact|Titanium Club Head|Experimental Driver|Unreasonable Strength",
  "Steady Hands|Better Timing|Improved Focus|Muscle Memory|Larger Sweet Spot|Controlled Swing|Precision Training|Perfect Form",
  "New Golf Ball|Improved Dimples|Reduced Air Resistance|Optimized Launch Angle|Better Bounce|Reduced Ground Friction|Extended Roll|Aerodynamic Engineering",
  "Club Polish|Local Support|Equipment Deals|Small Sponsorship|Club Membership|Pro Sponsorship|Television Coverage|International Sponsor|Celebrity Golfer",
];
const gates = [
  [0, 4, 9, 24, 49, 99, 199, 299, 399, 499],
  [3, 15, 45, 90, 160, 250, 380, 520],
  [4, 18, 40, 80, 150, 240, 350, 480],
  [1, 10, 25, 50, 100, 180, 275, 390, 500],
];
export const nodes = names.flatMap((line, b) =>
  line.split("|").map((name, i) => {
    const id = b * 10 + i,
      max =
        b === 0
          ? [1, 5, 15, 25, 50, 100, 100, 100, 100, 151][i]
          : i === 0
            ? 1
            : b === 2
              ? 15
              : 5;
    const type = [
      "Carry",
      ["Sweet spot", "Slowdown", "Good zone"][i % 3],
      ["Carry", "Carry", "Carry", "Carry", "Bounce", "Roll", "Roll", "Carry"][
        i
      ],
      "Pay per yard",
    ][b];
    const step = {
      Carry: 1,
      Bounce: 1,
      Roll: 1,
      "Sweet spot": 1.6,
      Slowdown: 2,
      "Good zone": 1.4,
      "Pay per yard": 1,
    }[type];
    return {
      name,
      b,
      id,
      max,
      type,
      step,
      gate: gates[b][i],
      prev: i ? id - 1 : null,
    };
  }),
);
export function fresh() {
  return {
    version: 1,
    levels: Array(40).fill(0),
    cash: 0,
    best: 0,
    earned: 0,
    yards: 0,
    counts: [0, 0, 0],
    seconds: 0,
    scene: 0,
    done: false,
    seen: [],
    trim: 0,
  };
}
export function stats(s) {
  let a = {
    Carry: 3,
    Bounce: 0,
    Roll: 0,
    "Pay per yard": 1,
    "Sweet spot": 9,
    "Good zone": 49,
    Slowdown: 0,
  };
  for (let n of nodes) a[n.type] += s.levels[n.id] * n.step;
  return {
    carry: a.Carry,
    bounce: a.Bounce,
    roll: a.Roll,
    max: a.Carry + a.Bounce + a.Roll,
    rate: a["Pay per yard"],
    green: a["Sweet spot"] / 100,
    yellow: a["Good zone"] / 100,
    speed: 1.23 * (1 - a.Slowdown / 100),
  };
}
export function quality(p, a) {
  let delta = Math.abs(p - 0.5) * 2;
  return delta <= a.green ? 2 : delta <= a.yellow ? 1 : 0;
}
export function price(s, n) {
  let l = s.levels[n.id],
    d = n.gate + l + 1;
  if (!l && [0, 1, 20, 30].includes(n.id))
    return { 0: 5, 1: 15, 20: 25, 30: 10 }[n.id];
  return Math.ceil(
    d *
      (1 + Math.min(41, d / 13)) *
      (n.b === 1 ? 6 : n.b === 3 ? 12 : n.b === 2 ? 7 : 9) *
      (d < 35 ? 1.5 : Math.max(0.89, Math.min(2.05, 2.12 - d * 0.0034))),
  );
}
export function unlocked(s, n) {
  return (
    s.best >= n.gate &&
    (n.prev === null ||
      s.levels[n.prev] === nodes.find((x) => x.id === n.prev).max)
  );
}
export function buy(s, n) {
  let cost = price(s, n);
  if (!unlocked(s, n) || s.levels[n.id] >= n.max || cost > s.cash) return false;
  s.cash -= cost;
  s.levels[n.id]++;
  return true;
}
export function shot(s, q) {
  let a = stats(s),
    factor = [0.42, 0.77, 1][q],
    power = (a.max - s.trim) / a.max;
  let total = Math.round((a.max - 3) * factor * power + (q + 1) * power);
  let roll = (a.roll + a.carry * 0.1) * factor * power,
    bounce = (a.bounce + a.carry * 0.16) * factor * power;
  let win = q === 2 && Math.abs(total - 650) < 0.5;
  return {
    q,
    total,
    roll,
    bounce,
    flight: total - roll - bounce,
    win,
    pay: total * a.rate,
    duration: 1.25 + Math.sqrt(total) * 0.13,
  };
}
export function settle(s, r) {
  s.counts[r.q]++;
  s.cash += r.pay;
  s.earned += r.pay;
  s.yards += r.total;
  s.best = Math.max(s.best, r.total);
  s.done = r.win;
  if (r.win) s.earned += 1e12;
}

export const timing = { windup: 0.32, fast: 2, slow: 0.55, drop: 0.5 };
// Sample the same shot at any time, independent of frame cadence and viewport.
export function trajectory(r, age) {
  let u = Math.min(1, age / r.duration),
    i = u < 0.56 ? 0 : u < 0.7 ? 1 : u < 0.78 ? 2 : 3;
  let v = (u - [0, 0.56, 0.7, 0.78][i]) / [0.56, 0.14, 0.08, 0.22][i];
  let h = Math.min(110, 5 + Math.sqrt(r.total) * 4),
    b = r.bounce,
    f = r.flight;
  let x = [
    f * v,
    f + b * 0.69 * v,
    f + b * (0.69 + 0.31 * v),
    r.total - r.roll * (1 - v) ** 2,
  ][i];
  let height = 4 * v * (1 - v) * h * [1, 0.16, 0.05, 0][i];
  return { x: u === 1 ? r.total : x, h: height, stage: i, finished: u === 1 };
}
