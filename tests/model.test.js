import test from "node:test";
import assert from "node:assert/strict";
import {
  nodes,
  fresh,
  stats,
  shot,
  quality,
  buy,
  price,
  settle,
} from "../public/model.js";
test("meter, distance and payouts", () => {
  let s = fresh();
  for (let [p, q] of [
    [0, 0],
    [0.3, 1],
    [0.5, 2],
    [0.66, 1],
    [1, 0],
  ]) {
    assert.equal(quality(p, stats(s)), q);
    let r = shot(s, q);
    assert.equal(r.total, q + 1);
    assert.equal(r.pay, r.total);
    settle(s, r);
  }
  assert.equal(s.cash, 9);
});
test("all levels, prices, dependencies, effects, cap and final cup", () => {
  let s = fresh();
  s.cash = 1e10;
  for (let n of nodes) {
    if (n.gate) {
      s.best = 0;
      assert(!buy(s, n));
    }
    s.best = 900;
    let cost = 0;
    for (let i = 0; i < n.max; i++) {
      let before = stats(s),
        next = price(s, n);
      assert(next > cost, n.name + " " + i);
      cost = next;
      assert(buy(s, n));
      assert.notDeepEqual(stats(s), before);
    }
    assert(!buy(s, n));
  }
  assert(!shot(s, 2).win);
  s.trim = stats(s).max - 650;
  assert(shot(s, 2).win);
  assert(!shot(s, 1).win);
  s.trim++;
  assert.equal(shot(s, 2).total, 649);
  assert(!shot(s, 2).win);
  assert.equal(shot(s, 2).pay, 649 * stats(s).rate);
});
import { trajectory } from "../public/model.js";
test("power alone reaches the cup and all sampled paths stop on target", () => {
  let s = fresh();
  s.cash = 1e10;
  for (let n of nodes.filter((n) => n.b === 0)) {
    for (let l = 0; l < n.max; l++) {
      let r = shot(s, 2);
      s.best = r.total;
      assert(buy(s, n));
      let last = 0;
      for (let j = 0; j <= 100; j++) {
        let pt = trajectory(r, j * 0.01 * r.duration);
        assert(pt.x >= last - 1e-8 && pt.h >= -1e-8);
        last = pt.x;
      }
      assert.equal(trajectory(r, r.duration + 1).x, r.total);
    }
  }
  assert(shot(s, 2).win);
});
test("unaffordable purchases and missing prerequisites leave saves intact", () => {
  let s = fresh();
  assert(!buy(s, nodes[0]));
  s.best = 650;
  s.cash = 1e9;
  let before = structuredClone(s);
  assert(!buy(s, nodes[1]));
  assert.deepEqual(s, before);
});
