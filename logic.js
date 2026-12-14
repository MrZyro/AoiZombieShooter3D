// Pure game-balance helpers, shared by the game and its tests.

export function waveConfig(wave) {
  const w = Math.max(1, Math.floor(wave));
  return {
    count: 5 + w * 3, // zombies in this wave
    maxAlive: Math.min(6 + w, 16),
    health: 60 + w * 18,
    speed: Math.min(1.5 + w * 0.16, 3.4),
    damage: 6 + w * 1.5,
    spawnEveryMs: Math.max(1600 - w * 110, 550),
  };
}

export function scoreForKill({ headshot = false, combo = 0 } = {}) {
  const base = headshot ? 200 : 100;
  const comboBonus = Math.min(combo, 10) * 10;
  return base + comboBonus;
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function parseChallenge(search) {
  const params = new URLSearchParams(search || "");
  const score = Number(params.get("challenge"));
  if (!Number.isFinite(score) || score <= 0) return null;
  const name = (params.get("by") || "A friend").slice(0, 24);
  return { score: Math.floor(score), name };
}
