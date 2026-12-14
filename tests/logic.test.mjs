import test from "node:test";
import assert from "node:assert/strict";
import { waveConfig, scoreForKill, clamp, parseChallenge } from "../logic.js";

test("waves get harder", () => {
  const w1 = waveConfig(1), w5 = waveConfig(5);
  assert.ok(w5.count > w1.count);
  assert.ok(w5.health > w1.health);
  assert.ok(w5.speed > w1.speed);
  assert.ok(w5.spawnEveryMs < w1.spawnEveryMs);
});

test("headshots pay double and combos add bonus", () => {
  assert.equal(scoreForKill({}), 100);
  assert.equal(scoreForKill({ headshot: true }), 200);
  assert.equal(scoreForKill({ headshot: true, combo: 3 }), 230);
  assert.equal(scoreForKill({ combo: 99 }), 200); // combo bonus capped
});

test("clamp and challenge parsing", () => {
  assert.equal(clamp(5, 0, 3), 3);
  assert.deepEqual(parseChallenge("?challenge=1250&by=Raj"), { score: 1250, name: "Raj" });
  assert.equal(parseChallenge(""), null);
  assert.equal(parseChallenge("?challenge=abc"), null);
});
