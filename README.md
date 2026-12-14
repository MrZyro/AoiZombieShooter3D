# 🧟 Aoi Zombie Shooter 3D

**Survive the night. Headshots pay double.**

A free 3D zombie shooter that runs entirely in your browser — no download, no install, no sign-up. Open the link and start shooting.

![Genre](https://img.shields.io/badge/genre-3D%20FPS-7ee83d) ![Platform](https://img.shields.io/badge/platform-browser-blue) ![License](https://img.shields.io/badge/license-MIT-green)

## Play

**https://mrzyro.github.io/AoiZombieShooter3D/**

## How to play

- Zombies come in waves. Each wave is bigger, faster and tougher.
- **Headshots deal triple damage and score double.**
- Chain kills without missing to build a combo bonus.
- Clear a wave for a +250 bonus. Survive as long as you can.
- After the game, tap **Challenge a Friend** to send a link with your score. Your friend has to beat it.

### Controls

| Action | Desktop | Mobile |
| --- | --- | --- |
| Aim | Mouse | Drag on screen |
| Shoot | Click / Space | FIRE button or tap |
| Move | WASD / Arrow keys | Left joystick |
| Reload | R | ↻ button |
| Sprint | Shift | — |
| Pause | Esc | ❚❚ button |

## Tech

- [Three.js](https://threejs.org/) for real-time 3D rendering
- Low-poly procedural zombies, city, lighting and fog — no external model or texture files
- Synthesized gunshot and zombie sounds with the Web Audio API — no audio files
- Pure HTML/CSS/JS, no build step. Hosted free on GitHub Pages

## Run locally

```bash
git clone https://github.com/MrZyro/AoiZombieShooter3D.git
cd AoiZombieShooter3D
python3 -m http.server 8000
# open http://localhost:8000
```

## Tests

```bash
node --test tests/*.test.mjs
```

## Roadmap

- [ ] Global leaderboard
- [ ] Gun skins and unlockable weapons
- [ ] Boss zombie every 5 waves
- [ ] Daily challenge mode

## License

MIT — see [LICENSE](LICENSE).

Built by [MrZyro](https://github.com/MrZyro).
