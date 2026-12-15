let ctx,
  music,
  fx,
  next = 0,
  index = 0;
export function start(o) {
  if (!window.AudioContext) return;
  if (!ctx) {
    ctx = new AudioContext();
    music = ctx.createGain();
    fx = ctx.createGain();
    music.connect(ctx.destination);
    fx.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume();
  volume(o);
}
export function volume(o, fade = false) {
  if (!ctx) return;
  music.gain.setTargetAtTime(
    fade ? 0 : o.master * o.music,
    ctx.currentTime,
    0.25,
  );
  fx.gain.value = o.master * o.effects;
}
function note(hz, time, length, level, bus = fx, type = "sine", end = hz) {
  let osc = ctx.createOscillator(),
    v = ctx.createGain(),
    at = ctx.currentTime + time;
  osc.type = type;
  osc.frequency.value = hz;
  osc.frequency.exponentialRampToValueAtTime(end, at + length);
  v.gain.setValueAtTime(0.0001, at);
  v.gain.linearRampToValueAtTime(level, at + 0.012);
  v.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(v).connect(bus);
  osc.start(at);
  osc.stop(at + length);
}
export function ambient() {
  if (!ctx || ctx.currentTime < next) return;
  next = ctx.currentTime + 0.72;
  let n = [
    262, 330, 392, 494, 440, 392, 330, 0, 220, 294, 349, 440, 392, 330, 294, 0,
  ][index++ % 16];
  if (n) note(n, 0, 2, 0.11, music);
  if (index % 4 === 1) note(n / 2, 0, 3, 0.1, music);
}
export function sound(name) {
  if (!ctx) return;
  const tunes = {
    bad: [196, 130],
    good: [392, 523],
    perfect: [523, 659, 784],
    cash: [880, 1175],
    buy: [440, 554, 659, 880],
    best: [659, 784, 988, 1318],
    cup: [920, 460, 230],
    cheer: [523, 659, 784, 1046, 784, 1046, 1318],
  };
  if (tunes[name])
    tunes[name].forEach((n, i) =>
      note(n, i * 0.085, 0.38, 0.16, fx, "triangle"),
    );
  if (name === "cheer")
    for (let i = 0; i < 65; i++)
      note(
        280 + Math.random() * 300,
        Math.random(),
        1,
        0.018,
        fx,
        "sawtooth",
        550 + Math.random() * 480,
      );
  if (name === "club") note(125, 0.12, 0.21, 0.075, fx, "sawtooth", 960);
  if (name === "hit") note(850, 0, 0.1, 0.35, fx, "triangle", 85);
  if (name === "land") note(180, 0, 0.12, 0.18, fx, "triangle", 55);
  if (name === "roll")
    for (let i = 0; i < 7; i++) note(90 + i * 4, i * 0.05, 0.04, 0.04);
}
