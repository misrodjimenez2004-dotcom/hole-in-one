import {
  timing,
  trajectory,
  fresh,
  nodes,
  branches,
  quality,
  stats,
  buy,
  price,
  shot,
  settle,
  unlocked,
} from "./model.js";
import { draw } from "./course.js";
import { start, volume, ambient, sound } from "./audio.js";
const $ = (s) => document.querySelector(s),
  ui = $("main"),
  money = (n) => "$" + n.toLocaleString("en-US"),
  sum = (a) => a.reduce((x, y) => x + y, 0);
const duration = (t) =>
  [t / 3600, (t / 60) % 60, t % 60]
    .map((v) => String(Math.floor(v)).padStart(2, "0"))
    .join(":");
const story = [
  "Your grandma lost her house.",
  "It’s going to cost $1,000,000,000,000 to buy it back.",
  "Luckily, there’s a golf competition offering exactly that amount.",
  "All you have to do is hit a 650-yard hole in one.",
  "Sounds easy enough. Let’s do it.",
  "Alright, you found your grandpa’s old club. Let’s do it.",
  "Time your swing in the green!",
  "Oh crap… this might take a while.",
];
const milestones = {
  1: "Grandpa, what were you playing with?",
  10: "At least it left the tee box.",
  50: "Grandma called. She’s not impressed.",
  100: "Starting to look like a golfer.",
  200: "Maybe this wasn’t such a terrible idea.",
  300: "People are starting to watch.",
  400: "Is this club even legal anymore?",
  500: "Scientists would like to speak with you.",
  600: "Grandma’s packing her bags.",
  649: "You’ve got to be kidding me.",
};
const colors = ["#eb6345", "#ba81ef", "#45b7df", "#e6aa22"],
  labels = ["BAD", "GOOD", "PERFECT"],
  inks = ["#ff7864", "#ffda55", "#9df677"];
let options = {
  master: 0.65,
  music: 0.28,
  effects: 0.7,
  shake: true,
  reduced: matchMedia("(prefers-reduced-motion:reduce)").matches,
  fast: false,
  ...JSON.parse(localStorage.hioSettings || "{}"),
};
let slot = 0,
  s = null,
  mode = "menu",
  phase = "ready",
  overlay = "",
  age = 0,
  time = 0,
  meter = 0,
  p = 0,
  r,
  ball = { x: 0, h: 0 },
  particles = [],
  trail = [],
  fast = false,
  record = false,
  message = "",
  lastInput = performance.now(),
  stage = -1;
const key = (i) => "hole-v1-" + i,
  read = (i) => JSON.parse(localStorage.getItem(key(i)) || "null");
function save() {
  if (s) localStorage.setItem(key(slot), JSON.stringify(s));
}
const button = (id, name, cls = "", disabled = false) =>
  `<button data-act="${id}" class="${cls}" ${disabled ? "disabled" : ""}>${name}</button>`;
const center = (title, content) =>
  `<div class="center panel"><h2>${title}</h2>${content}</div>`;
const slots = () =>
  [1, 2, 3]
    .map((i) => {
      let a = read(i);
      return `<div class="row">${button("slot" + i, "Slot " + i + " • " + (a ? (a.done ? "Recovered" : "In progress") + "<br>" + a.best + " yd · " + money(a.cash) + " · " + duration(a.seconds) : "New game"), "primary", mode === "chooseStats" && !a)}${a && mode === "slots" ? button("delete" + i, "Delete") : ""}</div>`;
    })
    .join("");
function statistics() {
  let [bad, good, perfect] = s.counts,
    total = sum(s.counts);
  return center(
    s.done ? "Grandma’s house recovered" : "Statistics",
    Object.entries({
      "Total swings": total,
      Perfect:
        perfect + " (" + ((perfect * 100) / (total || 1)).toFixed(1) + "%)",
      Good: good,
      Bad: bad,
      "Lifetime earnings": money(s.earned),
      "Upgrades purchased": sum(s.levels),
      "Total yards": s.yards,
      "Personal best": s.best + " yd",
      "Active playtime": duration(s.seconds),
      "Completion time": s.done ? duration(s.seconds) : "In progress",
    })
      .map(([k, v]) => `<div class="stat">${k}<b>${v}</b></div>`)
      .join("") +
      button(s.done ? "credits" : "menu", s.done ? "Credits" : "Main menu") +
      button("settings", "Settings"),
  );
}
function settings() {
  return center(
    "Settings",
    Object.entries({
      master: "Master volume",
      music: "Music",
      effects: "Sound effects",
      shake: "Screen shake",
      reduced: "Reduced motion",
      fast: "Fast-forward",
    })
      .map(
        ([k, v]) =>
          `<label>${v}<input data-option="${k}" ${typeof options[k] === "number" ? 'type="range" min="0" max="1" step=".01" value="' + options[k] + '"' : 'type="checkbox" ' + (options[k] ? "checked" : "")}></label>`,
      )
      .join("") +
      "<p>Backup includes all three slots</p>" +
      button("export", "Export") +
      button("import", "Import") +
      '<input hidden type="file" accept=".json" id="file"><br>' +
      button("close", "Back", "primary") +
      button("menu", "Main menu"),
  );
}
const icon = (b) => `<i class="icon i${b}" style="--branch:${colors[b]}"></i>`;
function node(n) {
  let l = s.levels[n.id],
    max = l === n.max,
    cost = price(s, n),
    open = unlocked(s, n),
    ready = open && !max && s.cash >= cost;
  let unit = n.b === 1 ? "%" : n.b === 3 ? " $/yd" : " yd",
    effect = (i) => Number((n.step * i).toFixed(1)) + unit;
  let desc = {
    Carry: "Launch farther",
    Roll: "Extend ground roll",
    Bounce: "Travel farther on impact",
    "Sweet spot": "Widen perfect zone",
    Slowdown: "Slow the marker",
    "Good zone": "Widen safe zone",
    "Pay per yard": "Earn more per yard",
  }[n.type];
  let prev = nodes.find((x) => x.id === n.prev);
  return `<button style="--branch:${colors[n.b]}" class="node ${ready ? "ready" : ""}" data-act="buy${n.id}" ${ready ? "" : "disabled"}>${n.name} · ${l}/${n.max}<small>${desc}<br>${n.type} bonus +${effect(l)}${max ? "" : " → " + effect(l + 1)}</small>${max ? "MAX" : money(cost)}<small>${open ? "Unlocked" : "Locked"} · ${n.gate} yd ${prev ? " + max " + prev.name : ""}</small></button>`;
}
const available = () =>
  nodes.filter((n) => unlocked(s, n) && s.levels[n.id] < n.max);
function shop() {
  let head = `<div class="row">${money(s.cash)} ${button(overlay === "tree" ? "shop" : "tree", overlay === "tree" ? "Shop" : "Skill tree")}${button("close", "Close")}</div>`;
  if (overlay === "tree")
    return `<div class="tree panel">${head}<div class="map">${branches
      .map(
        (name, b) =>
          `<section><strong style="color:white">${icon(b)}${name}</strong>${nodes
            .filter((n) => n.b === b)
            .map(node)
            .join("")}</section>`,
      )
      .join("")}</div></div>`;
  return `<aside class="panel">${head}<div class="list">${
    available()
      .map((n) => icon(n.b) + branches[n.b] + node(n))
      .join("") ||
    "All available skills mastered. Set your strength and aim for green!"
  }</div></aside>`;
}
function hud() {
  let a = stats(s),
    ready = phase === "ready",
    result = phase === "result",
    tut = s.scene < 8;
  let controls = ready
    ? `<div class="meter"><div style="width:${a.yellow * 100}%"></div><i style="left:${50 - a.green * 50}%;width:${a.green * 100}%"></i><b style="left:${p * 100}%"></b></div>${button("swing", "SWING", "primary")}`
    : result
      ? button("reset", "Back to tee", "primary")
      : button("fast", fast ? "2× speed" : "Fast-forward", "", r.win);
  return `<header><div class="panel"><strong>${money(s.cash)}</strong>${money(a.rate)} / yard</div><div class="panel readout"><strong id="distance">${Math.floor(ball.x)} yd</strong>${ready ? "Target 650 yd" : '<span style="color:' + inks[r.q] + '">' + labels[r.q] + " SWING!</span>"}</div><div class="row"><div class="panel">Best ${s.best} yd<div class="track"><div style="width:${Math.min(100, s.best / 6.5)}%"></div></div><span id="left"></span></div>${button("settings", "Menu")}</div></header>
 ${result ? `<div class="feedback panel dark">${record ? "PERSONAL BEST! " : ""}<strong>${r.total} YARD${r.total === 1 ? "" : "S"} · +${money(r.pay)}</strong>${Math.abs(650 - r.total)} yd ${r.total > 650 ? "past" : "short"}${message ? "<br>" + message : ""}</div>` : ready && tut ? '<div class="feedback panel">' + story[6] + "</div>" : ""}
 ${ready && a.max >= 600 ? `<div class="trim panel">Perfect target<br>${a.max - s.trim} yd<br>${button("less", "−10")}${button("minus", "−")}${button("plus", "+")}${button("more", "+10")}<br>${button("full", "Full")}</div>` : ""}
 <div class="controls">${controls}</div>
 ${!tut && (ready || result) ? button("shop", "Upgrades", "shop " + (available().some((n) => s.cash >= price(s, n)) ? "ready" : "")) : ""}`;
}
function render() {
  ui.className = options.reduced ? "still" : "";
  let pos = $(".map,.list"),
    x = pos?.scrollLeft || 0,
    y = pos?.scrollTop || 0;
  if (overlay === "settings") ui.innerHTML = settings();
  else if (mode === "menu")
    ui.innerHTML = `<div class="menu"><h1>HOLE <span>IN</span> ONE</h1><div class="subtitle">An incremental game about buying Grandma’s house back.</div>${[1, 2, 3].some(read) ? button("continue", "Continue", "primary") : ""}${button("slots", "Play", [1, 2, 3].some(read) ? "" : "primary")}<div class="row">${button("settings", "Settings")}${button("chooseStats", "Statistics")}</div><footer>Made by Tirannical Games</footer></div>`;
  else if (mode === "slots" || mode === "chooseStats")
    ui.innerHTML = center(
      mode === "slots" ? "Choose a save" : "Statistics",
      slots() + button("menu", "Back"),
    );
  else if (mode === "story")
    ui.innerHTML = `<div class="dialog panel">${story[s.scene]} ${button("next", "Next ›", "primary")}</div>`;
  else if (mode === "play") ui.innerHTML = hud() + (overlay ? shop() : "");
  else if (mode === "prize")
    ui.innerHTML = center(
      "HOLE IN ONE!",
      "650 YARDS. ONE SWING.<p>PRIZE WON:<br>$1,000,000,000,000</p>" +
        button("home", "Buy Grandma’s house", "primary"),
    );
  else if (mode === "home")
    ui.innerHTML =
      '<div class="dialog panel">“What took you so long?”<br>GRANDMA’S HOUSE: RECOVERED ' +
      button("stats", "Next") +
      "</div>";
  else if (mode === "stats") ui.innerHTML = statistics();
  else
    ui.innerHTML =
      '<div class="center"><h2 class="panel credits">Made by Tirannical Games</h2>' +
      button("menu", "Main menu") +
      button("slots", "New game") +
      "</div>";
  $(".map,.list")?.scrollTo(x, y);
}
function reset() {
  phase = "ready";
  age = meter = p = 0;
  ball = { x: 0, h: 0 };
  trail = [];
  particles = [];
  stage = -1;
  fast = options.fast;
}
function openSlot(i) {
  slot = i;
  s = read(i) || fresh();
  reset();
  mode =
    mode === "chooseStats" || s.done
      ? "stats"
      : s.scene < 6 || s.scene === 7
        ? "story"
        : "play";
  save();
}
function act(id) {
  lastInput = performance.now();
  start(options);
  if (
    overlay &&
    [
      "minus",
      "plus",
      "less",
      "more",
      "full",
      "swing",
      "reset",
      "fast",
    ].includes(id)
  )
    return;
  if (id === "menu") {
    save();
    s = null;
    overlay = "";
    reset();
    mode = "menu";
  } else if (id === "settings" || id === "tree" || id === "shop") overlay = id;
  else if (id === "close") overlay = "";
  else if (id === "continue") mode = "slots";
  else if (/^slot\d/.test(id)) openSlot(+id.slice(-1));
  else if (id.startsWith("delete")) {
    if (confirm("Permanently delete this save?"))
      localStorage.removeItem(key(+id.slice(-1)));
  } else if (id === "next") {
    s.scene++;
    if ([6, 8].includes(s.scene)) {
      reset();
      mode = "play";
    }
    save();
  } else if (id === "swing") {
    if (phase !== "ready" || overlay || mode !== "play") return;
    r = shot(s, s.scene === 6 ? 0 : quality(p, stats(s)));
    phase = "swing";
    age = 0;
    sound("club");
  } else if (id === "fast") fast = !fast;
  else if (id === "reset") {
    reset();
    if (s.scene === 7) {
      mode = "story";
      save();
    }
  } else if (id.startsWith("buy")) {
    let n = nodes.find((n) => n.id === +id.slice(3));
    if (buy(s, n)) {
      sound("buy");
      save();
      let toast = document.createElement("div");
      toast.className = "toast panel";
      toast.textContent = n.name + " • Lv " + s.levels[n.id];
      document.body.append(toast);
      setTimeout(() => toast.remove(), 850);
    }
  } else if (["minus", "plus", "less", "more", "full"].includes(id)) {
    s.trim =
      id === "full"
        ? 0
        : Math.max(
            0,
            Math.min(
              stats(s).max - 599,
              s.trim + { minus: 1, plus: -1, less: 10, more: -10 }[id],
            ),
          );
    save();
  } else if (id === "export") {
    save();
    let link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob(
        [JSON.stringify({ version: 1, slots: [1, 2, 3].map(read), options })],
        { type: "application/json" },
      ),
    );
    link.download = "grandma-golf.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
    return;
  } else if (id === "import") {
    $("#file").click();
    return;
  } else mode = id;
  render();
}
ui.onpointerdown = (e) => {
  if (e.target.closest("[data-act=swing]")) act("swing");
};
ui.onclick = (e) => {
  let id = e.target.closest("button")?.dataset.act;
  if (id && (id !== "swing" || !e.detail)) act(id);
};
ui.oninput = (e) => {
  let k = e.target.dataset.option;
  if (!k) return;
  options[k] =
    e.target.type === "checkbox" ? e.target.checked : +e.target.value;
  localStorage.hioSettings = JSON.stringify(options);
  start(options);
  fast = options.fast;
};
ui.onchange = async (e) => {
  if (e.target.id !== "file" || !e.target.files.length) return;
  try {
    let data = JSON.parse(await e.target.files[0].text());
    if (
      data.version !== 1 ||
      data.slots.length !== 3 ||
      !data.slots.every(valid) ||
      !Object.keys(options).every(
        (k) =>
          typeof options[k] === typeof data.options[k] &&
          (typeof options[k] !== "number" ||
            (data.options[k] >= 0 && data.options[k] <= 1)),
      )
    )
      throw Error();
    if (confirm("Replace all three slots and settings with this backup?")) {
      data.slots.forEach((v, i) =>
        localStorage.setItem(key(i + 1), JSON.stringify(v)),
      );
      s = null;
      localStorage.hioSettings = JSON.stringify(data.options);
      location.reload();
    }
  } catch {
    alert("Invalid or unsupported backup.");
  }
};
function valid(v) {
  const count = (n) => Number.isSafeInteger(n) && n >= 0;
  return (
    v === null ||
    (v.version === 1 &&
      Array.isArray(v.levels) &&
      v.levels.length === 40 &&
      v.levels.every(count) &&
      nodes.every((n) => v.levels[n.id] <= n.max) &&
      Array.isArray(v.counts) &&
      v.counts.length === 3 &&
      v.counts.every(count) &&
      Array.isArray(v.seen) &&
      [v.best, v.earned, v.cash, v.yards, v.trim, v.scene].every(count) &&
      v.trim <= Math.max(0, stats(v).max - 599) &&
      v.scene <= 8 &&
      Number.isFinite(v.seconds) &&
      typeof v.done === "boolean")
  );
}
let drag;
ui.addEventListener("pointerdown", (e) => {
  let m = e.target.closest(".map");
  if (m && e.pointerType === "mouse")
    drag = [m, e.clientX + m.scrollLeft, e.clientY + m.scrollTop];
});
window.onpointermove = (e) => {
  if (drag && e.buttons)
    drag[0].scrollTo(drag[1] - e.clientX, drag[2] - e.clientY);
};
window.onpointerup = () => (drag = null);
window.onkeydown = (e) => {
  if (e.code !== "Space" || mode !== "play" || overlay) return;
  e.preventDefault();
  if (!e.repeat) {
    if (phase === "ready") act("swing");
    else if (phase === "result") act("reset");
    else if (!r.win) act("fast");
  }
};
function finish() {
  record = r.total > s.best;
  settle(s, r);
  phase = "result";
  age = 0;
  message = "";
  for (let [d, str] of Object.entries(milestones))
    if (r.total >= +d && !s.seen.includes(d)) {
      message = str;
      s.seen.push(d);
    }
  if (s.scene === 6) s.scene = 7;
  if (r.win) {
    mode = "prize";
    sound("cheer");
  } else sound(record ? "best" : "cash");
  save();
  render();
}
function fly(dt) {
  age +=
    dt *
    (r.win && age > r.duration * 0.75
      ? timing.slow
      : fast && !r.win
        ? timing.fast
        : 1);
  const sample = trajectory(r, age),
    i = sample.stage;
  ball = { x: sample.x, h: sample.h };
  if (i !== stage) {
    stage = i;
    if (i) {
      sound("land");
      if (i === 3) sound("roll");
      for (let j = 0; j < 7; j++)
        particles.push({
          x: ball.x,
          h: 0,
          vx: j * 2 - 6,
          vy: 18 + 4 * j,
          color: j % 2 ? "#ffee83" : "#39813a",
        });
    }
  }
  if (sample.finished) {
    ball.x = r.total;
    if (!r.win) {
      trail = [];
      finish();
    } else {
      ball.h = -Math.min(6, (age - r.duration) * 22);
      if (stage === 3 && !r.dropped) {
        sound("cup");
        r.dropped = true;
      }
      if (age > r.duration + timing.drop) finish();
    }
  }
}
let last = performance.now();
function frame(now) {
  let dt = Math.max(0, Math.min(0.08, (now - last) / 1000));
  last = now;
  requestAnimationFrame(frame);
  if (document.hidden || innerHeight > innerWidth) return;
  ambient();
  if (!options.reduced) time += dt;
  if (mode === "play" && overlay !== "settings") {
    if (now - lastInput < 30000) s.seconds += dt;
    if (!overlay) {
      if (phase === "ready") {
        meter += dt * (s.scene === 6 ? 6.7 : stats(s).speed);
        p = 1 - Math.abs((meter % 2) - 1);
        $(".meter b").style.left = p * 100 + "%";
      } else if (phase === "swing") {
        age += dt;
        if (age >= timing.windup) {
          phase = "flight";
          age = 0;
          sound("hit");
          sound(labels[r.q].toLowerCase());
          if (r.win) volume(options, true);
        }
      } else if (phase === "flight") {
        if (!options.reduced) {
          trail.unshift({ ...ball });
          trail.length = Math.min(6, trail.length);
        }
        fly(dt);
      } else {
        age += dt;
        if (s.scene === 7 && age > 2) {
          mode = "story";
          render();
        }
      }
    }
    if ($("#distance")) {
      $("#distance").textContent = Math.floor(ball.x) + " yd";
      $("#left").textContent =
        Math.abs(650 - Math.floor(ball.x)) + (ball.x > 650 ? " past" : " left");
    }
  }
  particles = particles.filter((p) => {
    p.x += p.vx * dt;
    p.h += p.vy * dt;
    p.vy -= 155 * dt;
    return p.h > 0;
  });
  draw({
    t: time,
    mode,
    scene: s?.scene,
    phase,
    age,
    q: r?.q,
    ball,
    trail,
    particles: options.reduced ? [] : particles,
    shake:
      options.shake &&
      !options.reduced &&
      phase === "flight" &&
      age < 0.11 &&
      r.q === 2,
  });
}
document.addEventListener("gesturestart", (e) => e.preventDefault(), {
  passive: false,
});
window.onpagehide = save;
document.onvisibilitychange = () => {
  if (document.hidden) save();
  last = performance.now();
};
render();
requestAnimationFrame(frame);
if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js");
