const c = document.querySelector("canvas"),
  ink = "#19354a",
  cream = "#fff8d9",
  red = "#ec4443";
let g = c.getContext("2d");
const sin = Math.sin,
  rand = (i) => Math.abs(sin(i * 124.33) * 4342) % 1;
function box(x, y, w, h, color) {
  g.fillStyle = color;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function oval(x, y, w, h, color) {
  for (let j = -h; j <= h; j++) {
    let r = Math.round(w * Math.sqrt(1 - (j / (h + 0.4)) ** 2));
    box(x - r, y + j, 2 * r + 1, 1, color);
  }
}
function line(x, y, X, Y, color) {
  let n = Math.max(Math.abs(X - x), Math.abs(Y - y), 1);
  for (let i = 0; i <= n; i++)
    box(x + ((X - x) * i) / n, y + ((Y - y) * i) / n, 1, 1, color);
}
// Rasterize foliage once per size so a moving camera only composites sprites.
const foliage = new Map();
function crown(x, y, r) {
  if (!foliage.has(r)) {
    const layer = document.createElement("canvas"),
      screen = g;
    layer.width = layer.height = 4 * r + 1;
    g = layer.getContext("2d");
    paintCrown(2 * r, 2 * r, r);
    g = screen;
    foliage.set(r, layer);
  }
  g.drawImage(foliage.get(r), Math.round(x) - 2 * r, Math.round(y) - 2 * r);
}
function paintCrown(x, y, r) {
  oval(x, y, r, r, "#164c44");
  for (let i = 0; i < 26; i++) {
    let u = x + (rand(i) - 0.5) * r * 1.65,
      v = y + (0.5 - i / 25) * r * 1.65,
      k = Math.ceil(r * (0.27 + rand(i + 78) * 0.29));
    oval(
      u,
      v,
      k,
      k,
      ["#176041", "#218047", "#469d3b", "#86bf37"][Math.floor(i / 7)],
    );
    if (i > 13)
      oval(u - 1, v - k + 1, k * 0.55, 1, i > 20 ? "#bee74d" : "#72bd3a");
  }
}
function tree(x, y, h) {
  oval(x, y, h * 0.46, 3, "#469444");
  box(x - 3, y - h * 0.69, 7, h * 0.69, "#503740");
  box(x - 2, y - h * 0.65, 2, h * 0.65, "#af6439");
  for (let i of [-1, 1]) {
    line(x, y - h * 0.28, x + i * h * 0.22, y - h * 0.55, "#503740");
    crown(x + i * h * 0.19, y - h * 0.59, Math.ceil(h * 0.22));
  }
  crown(x, y - h * 0.76, Math.ceil(h * 0.28));
}
function flag(x, y, t) {
  oval(x, y, 5, 1, ink);
  box(x, y - 43, 2, 43, ink);
  box(x, y - 43, 1, 42, cream);
  for (let i = 0; i < 20; i++) {
    let v = y - 43 + sin(i * 0.32 - t * 4) * 1.5;
    box(x + 2 + i, v, 1, 13 - i * 0.5, "#a82c42");
    box(x + 2 + i, v, 1, 11 - i * 0.5, red);
  }
}
const sprite = [
  "....kkkkkk....",
  "...krrrrrrk...",
  "..krhrrrrrrk..",
  "..kwwwwwwwwwkk",
  "..kbbbspppk...",
  "..kbbppppik...",
  "...kbpsppipk..",
  "....kpppppk...",
  "....kksppk....",
  "...kwwkskwk...",
  "..kwwwwkwwk...",
  "..kwttwwwwk...",
  "...kttwwwwk...",
  "...kbbbbbyk...",
  "...knnnknnk...",
  "...knanknnk...",
  "...knak.knnk..",
  "..knnk..knnk..",
  "..knnk..knnk..",
  "..kwwwk.kwwwk.",
  "..kkkkk.kkkkkk",
];
function golfer(x, y, t, phase, age, q, scale) {
  g.save();
  g.translate(Math.round(x), y);
  g.scale(scale, scale);
  let win = phase === "result" && q === 2,
    sad = phase === "result" && !q;
  oval(-6, 0, 10, 1, "#47843d");
  if (win) g.translate(0, -Math.abs(sin(t * 6)) * 3);
  const colors = {
    k: ink,
    i: ink,
    r: red,
    h: "#ffad65",
    w: cream,
    p: "#ffcc91",
    s: "#dc8054",
    n: "#35476a",
    a: "#506691",
    t: "#65c9bc",
    b: "#643a34",
    y: "#ffc738",
  };
  sprite.forEach((row, j) =>
    [...row].forEach((p, i) => {
      if (colors[p])
        box(
          i - 13 + (sad && j < 9 ? 2 : 0),
          j - 21 + (j < 10 ? (sad ? 2 : Math.round(sin(t * 2) * 0.6)) : 0),
          1,
          1,
          colors[p],
        );
    }),
  );
  let angle =
    phase === "swing"
      ? age < 0.23
        ? 1.18 + (2.6 * age) / 0.23
        : 3.78 - ((age - 0.23) * 2.6) / 0.09
      : phase === "flight" || win
        ? -0.94
        : 1.18;
  let X = -6 + Math.cos(angle) * 16,
    Y = -12 + Math.sin(angle) * 13;
  line(-7, -10, X, Y, ink);
  line(-6, -10, X, Y, "#c0d6d8");
  box(X - 1, Y - 1, 4, 2, ink);
  for (let j = 0; j < 3; j++)
    line(
      -9,
      -11 + j,
      -6 + Math.cos(angle) * 5,
      -12 + j + Math.sin(angle) * 4,
      j === 0 ? ink : "#ffbd83",
    );
  if (win) line(-10, -10, -14, -16, cream);
  g.restore();
}
function house(x) {
  box(x - 42, 84, 84, 52, "#8b4837");
  box(x - 40, 85, 80, 50, "#ffd594");
  box(x + 21, 52, 10, 32, "#983948");
  for (let j = 0; j < 34; j++)
    box(x - 17 - j, 54 + j, 34 + j * 2, 1, j % 5 === 0 ? "#933544" : "#d74c40");
  for (let i of [-28, 28]) {
    box(x + i - 9, 96, 18, 22, ink);
    box(x + i - 7, 98, 14, 18, "#7acfd5");
    box(x + i, 98, 1, 18, cream);
    box(x + i - 7, 107, 14, 1, cream);
    crown(x + i, 133, 9);
  }
  box(x - 10, 98, 20, 37, "#824539");
  box(x + 5, 117, 2, 2, "gold");
  oval(x, 119, 7, 8, cream);
  oval(x, 111, 4, 4, cream);
  oval(x, 120, 5, 5, "#ffba87");
  for (let i of [-3, 2]) box(x + i, 119, 2, 2, ink);
  box(x - 5, 126, 11, 12, "#9f5181");
  box(x - 6, 138, 13, 2, ink);
}
export function draw({
  t,
  mode,
  scene,
  phase,
  age,
  q,
  ball,
  trail,
  particles,
  shake,
}) {
  let W = Math.round((innerWidth / innerHeight) * 216);
  if (c.width !== W) {
    c.width = W;
    c.height = 216;
  }
  let menu = mode === "menu",
    cam = menu ? -W * 0.69 : Math.max(0, ball.x * 5 - W * 0.37) - W * 0.22;
  g.save();
  if (shake) g.translate(Math.round(sin(t * 110) * 2), 0);
  for (let i = 0; i < 16; i++)
    box(-3, i * 8, W + 6, 9, `rgb(${72 + i * 9},${176 + i * 5},${230 + i})`);
  oval(W * 0.79, 37, 15, 15, "#fff7bc");
  for (let i = 0; i < 9; i++) {
    let x =
        ((((i * 131 + t * 3 - cam * 0.06) % (W + 140)) + W + 140) % (W + 140)) -
        70,
      y = 19 + rand(i) * 56;
    for (let j = 0; j < 6; j++) {
      let h = 3 + Math.floor(rand(i + j) * 9);
      oval(x + j * 8, y - h, 13, h, "#d0f3fe");
      oval(x + j * 8, y - h - 3, 12, h, "#fffef2");
    }
  }
  for (let x = -2; x < W + 2; x++) {
    let u = x + cam * 0.14,
      h =
        Math.abs(((u + 500) % 136) - 68) * 0.57 +
        sin(u * 0.28) * 2 +
        sin(u * 0.1) * 3;
    box(x, 66 + h, 1, 70, (u + 500) % 136 < 68 ? "#80accc" : "#669abe");
    if (h < 10 + sin(u) * 3) box(x, 66 + h, 1, 11 - h, "#e8ffff");
    for (let j = 0; j < 3; j++) {
      let v = x + cam * (0.24 + j * 0.14),
        y = 96 + j * 13 + sin(v * 0.025 + j * 2) * 10 + sin(v * 0.047) * 4;
      box(x, y, 1, 50, ["#459890", "#61b45b", "#99cf4d"][j]);
      box(x, y, 1, 2, ["#7abbb0", "#a2d550", "#cced63"][j]);
    }
  }
  for (let i = 0; i < 4; i++) {
    let x = ((t * 23 + i * 8) % (W + 500)) - 50,
      y = 44 + sin(t + i) * 3 + i * 2;
    for (let k of [-1, 1]) line(x, y, x + k * 3, y + sin(t * 8 + i) * 2, ink);
  }
  box(-3, 134, W + 6, 85, "#89cc41");
  for (
    let i = Math.floor((cam * 0.72) / 52) - 1;
    i < (cam * 0.72 + W) / 52 + 1;
    i++
  ) {
    let x = i * 52 - cam * 0.72,
      y = 135 + rand(i) * 5;
    if (rand(i + 12) > 0.36) tree(x, y, 28 + rand(i) * 45);
    crown(x + 22, y - 6, 6);
  }
  const at = (d) => d * 5 - cam;
  if (at(150) < W && at(300) > 0) {
    oval(at(225), 142, 375, 10, "#39a8c3");
    for (let i = 0; i < 90; i++)
      box(
        at(160 + i * 1.4),
        137 + rand(i) * 10,
        6 + sin(i + t) * 4,
        1,
        "#89eded",
      );
    for (let i = -54; i <= 54; i++) {
      let y = 125 + i * i * 0.005;
      box(at(220) + i, y, 1, 5, "#814636");
      if (i % 12 === 0) box(at(220) + i, y - 9, 3, 20, "#613b33");
      box(at(220) + i, y - 8, 1, 2, "#cd8248");
    }
  }
  for (let d of [467, 530, 580])
    if (Math.abs(at(d)) < W + 100) oval(at(d), 146, 71, 7, "#ffe299");
  for (
    let d = Math.max(450, Math.floor(cam / 5));
    d < Math.min(667, (cam + W) / 5);
    d++
  ) {
    let x = at(d);
    if (d % 40 < 15) {
      box(x, 128 + rand(d) * 4, 4, 10, [red, cream, ink, "#edac35"][d % 4]);
      box(x, 125 + rand(d) * 4, 4, 4, "#ffc590");
    }
    if (d % 40 === 0) {
      box(x, 114, 2, 27, ink);
      box(x, 113, 40, 8, red);
      for (let k = 0; k < 8; k++)
        box(x + k * 5, 113 + (k % 2) * 4, 5, 4, cream);
    }
  }
  box(-3, 153, W + 6, 65, "#65b43d");
  for (let i = 0; i < W + 32; i += 16)
    for (let j = 0; j < 64; j++)
      box(i - j * 0.5 - (cam % 32), 153 + j, 8, 1, "#70bc3e");
  box(-3, 154, W + 6, 4, "#baeb55");
  if (at(650) < W + 300) oval(at(650), 158, 250, 7, "#a8dc54");
  for (let i = 0; i < W * 1.3; i++) {
    let x = (rand(i) * W - (cam % W) + W) % W,
      y = 163 + rand(i + 5) * 54;
    box(x, y, 3, 1, i % 2 ? "#97d943" : "#45983f");
    if (y > 186) {
      line(x, y, x + sin(t * 2 + i) * 2, y - 3, "#328843");
      if (i % 7 === 0) box(x, y - 4, 2, 2, i % 3 ? cream : "#ffbd38");
    }
  }
  if (menu) {
    flag(W * 0.9, 151, t);
    tree(W * 0.98, 144, 100);
  } else if (Math.abs(at(650)) < W + 40) flag(at(650), 157, t);
  if ((mode === "story" && scene < 2) || mode === "home") house(W / 2);
  else if (mode === "story" && scene < 5) {
    box(W / 2 - 64, 51, 128, 71, ink);
    box(W / 2 - 61, 54, 122, 65, "#ffdf72");
    g.fillStyle = ink;
    g.textAlign = "center";
    g.font = "bold 15px Pixel";
    g.fillText("650 YD OPEN", W / 2, 78);
    g.font = "bold 11px Pixel";
    g.fillText("$1,000,000,000,000", W / 2, 102);
  } else if (at(0) > -5) golfer(at(0), 157, t, phase, age, q, menu ? 3 : 2);
  if (ball.h >= 0)
    for (let p of trail) box(at(p.x), 153 - p.h, 2, 2, "#ffffff99");
  for (let p of particles) box(at(p.x), 155 - p.h, 2, 2, p.color);
  if (mode === "play" || menu) {
    let x = at(ball.x),
      y = 154 - ball.h;
    if (ball.h >= 0) oval(x, 157, 3, 1, "#397241");
    if (ball.h > -4) {
      oval(x, y, 2, 2, ink);
      oval(x, y - 1, 2, 2, "white");
    }
  }
  if (mode === "prize")
    for (let i = 0; i < 140; i++)
      box(
        rand(i) * W,
        (t * 60 + rand(i + 4) * 216) % 216,
        2,
        4,
        [red, cream, "gold"][i % 3],
      );
  g.restore();
}
