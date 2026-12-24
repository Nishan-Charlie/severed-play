// Title screen interactive effects:
// - Live wind ribbons, swirling ash/dust motes & drifting cel-shaded clouds
// - Cursor-reactive parallax, wind gusts, and watching eyes tracking the pointer
// - Dark Souls bonfire ember burst easter egg -> click eyes -> glitch to green cyber server room
import { vol } from '../effects/fx.js';

const MATRIX_CHARS = '01ABCDEF∑λΨΩアイウエオカキクケコ010110';

export function initTitleFx() {
  const titleEl = document.getElementById('title');
  const canvas = document.getElementById('title-wind');
  const bonfire = document.getElementById('bonfire');
  const exitBtn = document.getElementById('cyber-exit');
  const eyes = [...titleEl.querySelectorAll('.t-eyes')];
  const clouds = [...titleEl.querySelectorAll('.t-cloud')].map((el, i) => ({
    el,
    x: -220 + i * 320,
    speed: [18, 12, 24, 15][i % 4],
    width: [260, 330, 210, 230][i % 4],
  }));

  if (!titleEl || !canvas) return;
  const ctx = canvas.getContext('2d');

  // State
  let W = innerWidth;
  let H = innerHeight;
  let dpr = Math.min(devicePixelRatio || 1, 2);
  let bonfireLit = false;
  let cyber = false;
  let glitching = false;
  let flare = 0;

  // Pointer & wind state
  let mx = 0;
  let my = 0;
  let px = innerWidth * 0.5;
  let py = innerHeight * 0.5;
  let vx = 0;
  let wind = 0.35;
  let windTarget = 0.35;
  let gustT = 0;

  // Particles
  const embers = [];
  const burst = [];
  const dust = [];
  const ribbons = [];
  const matrixCols = [];

  const resize = () => {
    W = innerWidth;
    H = innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    rebuildMatrix();
  };

  function rebuildMatrix() {
    matrixCols.length = 0;
    const step = 22;
    const count = Math.ceil(W / step);
    for (let i = 0; i < count; i++) {
      matrixCols.push({
        x: i * step + Math.random() * 6,
        y: Math.random() * H * -1.2,
        speed: 85 + Math.random() * 190,
        len: 8 + ((Math.random() * 16) | 0),
        seed: Math.random() * 100,
      });
    }
  }

  function seedAtmosphere() {
    dust.length = 0;
    for (let i = 0; i < 42; i++) {
      dust.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 0.8 + Math.random() * 2.2,
        vx: 16 + Math.random() * 34,
        vy: -8 + Math.random() * 16,
        a: 0.14 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
      });
    }
    ribbons.length = 0;
    for (let i = 0; i < 7; i++) {
      ribbons.push({
        x: Math.random() * W,
        y: H * (0.1 + Math.random() * 0.78),
        len: 120 + Math.random() * 220,
        speed: 110 + Math.random() * 150,
        amp: 6 + Math.random() * 14,
        a: 0.08 + Math.random() * 0.14,
        phase: Math.random() * Math.PI * 2,
      });
    }
    embers.length = 0;
    for (let i = 0; i < 28; i++) embers.push(makeEmber(true));
  }

  function makeEmber(spreadY = false) {
    return {
      x: W * 0.5 + (Math.random() - 0.5) * 48,
      y: spreadY ? H - 40 - Math.random() * (H * 0.6) : H - 42 - Math.random() * 24,
      vx: (Math.random() - 0.5) * 28,
      vy: -(36 + Math.random() * 68),
      life: spreadY ? Math.random() : 0,
      maxLife: 2.2 + Math.random() * 3.4,
      size: 1.4 + Math.random() * 2.8,
      hue: Math.random(),
    };
  }

  function spawnEmberBurst(count = 72) {
    const cx = W * 0.5;
    const cy = H - 62;
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * 0.12 - Math.random() * Math.PI * 0.76;
      const spd = 120 + Math.random() * 340;
      burst.push({
        x: cx + (Math.random() - 0.5) * 26,
        y: cy + (Math.random() - 0.5) * 16,
        vx: Math.cos(ang) * spd + wind * 90,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 1.1 + Math.random() * 2.1,
        size: 1.8 + Math.random() * 3.8,
        cyber,
      });
    }
  }

  // Synthesized Web Audio feedback (respects SFX volume, safe if blocked)
  let actx = null;
  function getAudio() {
    if (actx) {
      if (actx.state === 'suspended') actx.resume().catch(() => {});
      return actx;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    actx = new Ctx();
    return actx;
  }

  function playEmberSound() {
    const ctxA = getAudio();
    if (!ctxA || (vol && vol.sfx <= 0.01)) return;
    const now = ctxA.currentTime;
    const g = (vol ? vol.sfx : 0.6) * 0.22;

    // Warm noise whoosh + crackle
    const len = ctxA.sampleRate * 0.65;
    const buf = ctxA.createBuffer(1, len, ctxA.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, 1.8);
      data[i] = (Math.random() * 2 - 1) * env * (Math.random() > 0.985 ? 2.4 : 0.6);
    }
    const src = ctxA.createBufferSource();
    src.buffer = buf;

    const filter = ctxA.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(380, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 0.18);
    filter.frequency.exponentialRampToValueAtTime(260, now + 0.65);
    filter.Q.value = 0.85;

    const gain = ctxA.createGain();
    gain.gain.setValueAtTime(g, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    src.connect(filter).connect(gain).connect(ctxA.destination);
    src.start(now);
  }

  function playGlitchSound() {
    const ctxA = getAudio();
    if (!ctxA || (vol && vol.sfx <= 0.01)) return;
    const now = ctxA.currentTime;
    const g = (vol ? vol.sfx : 0.6) * 0.16;

    for (let i = 0; i < 6; i++) {
      const osc = ctxA.createOscillator();
      const gain = ctxA.createGain();
      osc.type = i % 2 === 0 ? 'sawtooth' : 'square';
      const t = now + i * 0.08;
      osc.frequency.setValueAtTime(110 + Math.random() * 1400, t);
      osc.frequency.exponentialRampToValueAtTime(48 + Math.random() * 620, t + 0.075);
      gain.gain.setValueAtTime(g, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
      osc.connect(gain).connect(ctxA.destination);
      osc.start(t);
      osc.stop(t + 0.09);
    }
  }

  // ---- Interactions ----
  function updateEyePupils() {
    for (const el of eyes) {
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      const ecx = r.left + r.width * 0.5;
      const ecy = r.top + r.height * 0.5;
      const dx = px - ecx;
      const dy = py - ecy;
      const ang = Math.atan2(dy, dx);
      const dist = Math.min(1, Math.hypot(dx, dy) / 260);
      el.style.setProperty('--px', (Math.cos(ang) * 4.5 * dist).toFixed(2) + 'px');
      el.style.setProperty('--py', (Math.sin(ang) * 2.2 * dist).toFixed(2) + 'px');
    }
  }

  addEventListener('pointermove', (e) => {
    if (!titleEl.classList.contains('on')) return;
    const nx = (e.clientX / Math.max(1, W)) * 2 - 1;
    const ny = (e.clientY / Math.max(1, H)) * 2 - 1;
    vx = (e.clientX - px) * 0.04;
    px = e.clientX;
    py = e.clientY;
    mx = nx;
    my = ny;
    titleEl.style.setProperty('--mx', mx.toFixed(3));
    titleEl.style.setProperty('--my', my.toFixed(3));
    windTarget = Math.max(-1, Math.min(1, windTarget + vx * 0.03));
    updateEyePupils();
  });

  // Bonfire click -> spread embers & awaken eyes
  if (bonfire) {
    bonfire.addEventListener('click', (e) => {
      e.stopPropagation();
      bonfireLit = true;
      flare = 1;
      titleEl.dataset.bonfire = 'lit';
      bonfire.classList.remove('burst');
      void bonfire.offsetWidth;
      bonfire.classList.add('burst');
      spawnEmberBurst(cyber ? 64 : 84);
      playEmberSound();
      // Gently nudge wind upward/outward on flare
      windTarget = Math.max(-1, Math.min(1, windTarget + (Math.random() > 0.5 ? 0.35 : -0.35)));
    });
  }

  // Trigger cyber server room glitch transition
  function toggleCyber(on) {
    if (glitching || cyber === on) return;
    glitching = true;
    playGlitchSound();
    titleEl.classList.add('glitching');
    setTimeout(() => {
      cyber = on;
      titleEl.classList.toggle('cyber', on);
      if (on) {
        spawnEmberBurst(56);
      } else {
        bonfireLit = false;
        delete titleEl.dataset.bonfire;
      }
    }, 360);
    setTimeout(() => {
      titleEl.classList.remove('glitching');
      glitching = false;
    }, 980);
  }

  // Eyes click -> if bonfire was pressed, glitch into green cyber server room!
  for (const el of eyes) {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (cyber) {
        // Subtle blink in cyber mode
        el.classList.add('blink');
        setTimeout(() => el.classList.remove('blink'), 180);
        return;
      }
      if (bonfireLit) {
        toggleCyber(true);
      } else {
        // Hint reaction: flinch & quick blink
        el.classList.remove('flinch');
        void el.offsetWidth;
        el.classList.add('flinch', 'blink');
        setTimeout(() => el.classList.remove('blink'), 220);
      }
    });
  }

  if (exitBtn) {
    exitBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleCyber(false);
    });
  }

  // Organic blinking for each pair of eyes
  function scheduleBlink(el) {
    const delay = 2200 + Math.random() * 4800;
    setTimeout(() => {
      if (titleEl.classList.contains('on')) {
        el.classList.add('blink');
        setTimeout(() => el.classList.remove('blink'), 140 + Math.random() * 90);
      }
      scheduleBlink(el);
    }, delay);
  }
  eyes.forEach(scheduleBlink);

  // ---- Main Render Loop (runs only while #title.on) ----
  let last = performance.now();
  function draw(now) {
    requestAnimationFrame(draw);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    if (!titleEl.classList.contains('on')) return;

    // Periodic wind gusts
    gustT += dt;
    const baseGust = 0.28 + Math.sin(gustT * 0.42) * 0.34 + Math.sin(gustT * 1.17) * 0.16;
    windTarget += (baseGust - windTarget) * dt * 0.9;
    wind += (windTarget - wind) * dt * 2.8;
    flare = Math.max(0, flare - dt * 1.2);
    vx *= 0.9;

    titleEl.style.setProperty('--wind', wind.toFixed(3));
    titleEl.style.setProperty('--wind-abs', Math.abs(wind).toFixed(3));
    titleEl.style.setProperty('--flare', flare.toFixed(3));

    // Move drifting cel-shaded clouds with wind speed
    if (!cyber) {
      const gustMul = 1 + wind * 2.2;
      for (const c of clouds) {
        c.x += c.speed * gustMul * dt;
        if (c.x > W + 80) c.x = -c.width - 40;
        if (c.x < -c.width - 80) c.x = W + 40;
        c.el.style.setProperty('--cx', c.x.toFixed(1) + 'px');
      }
    }

    ctx.clearRect(0, 0, W, H);

    if (cyber) {
      drawCyberCanvas(dt, now);
    } else {
      drawDarkWindCanvas(dt, now);
    }
    drawBurstParticles(dt);
  }

  function drawDarkWindCanvas(dt, now) {
    const t = now * 0.001;

    // 1. Wind ribbons sweeping across the dark
    ctx.save();
    ctx.lineCap = 'round';
    for (const r of ribbons) {
      const dir = wind >= 0 ? 1 : -1;
      r.x += r.speed * (0.45 + Math.abs(wind) * 1.4) * dir * dt;
      r.y += Math.sin(t * 1.5 + r.phase) * 14 * dt;
      if (dir > 0 && r.x - r.len > W) {
        r.x = -r.len - Math.random() * 120;
        r.y = H * (0.1 + Math.random() * 0.78);
      } else if (dir < 0 && r.x + r.len < 0) {
        r.x = W + r.len + Math.random() * 120;
        r.y = H * (0.1 + Math.random() * 0.78);
      }

      const grad = ctx.createLinearGradient(r.x - r.len * dir, r.y, r.x, r.y);
      grad.addColorStop(0, 'rgba(235, 224, 198, 0)');
      grad.addColorStop(
        0.55,
        `rgba(240, 226, 196, ${(r.a * (0.55 + Math.abs(wind) * 0.9)).toFixed(3)})`,
      );
      grad.addColorStop(1, 'rgba(235, 224, 198, 0)');

      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(r.x - r.len * dir, r.y);
      ctx.bezierCurveTo(
        r.x - r.len * 0.66 * dir,
        r.y - r.amp,
        r.x - r.len * 0.33 * dir,
        r.y + r.amp,
        r.x,
        r.y,
      );
      ctx.stroke();
    }
    ctx.restore();

    // 2. Ash & dust motes caught in the wind
    for (const d of dust) {
      d.x += d.vx * (0.4 + wind * 2.1) * dt;
      d.y += (d.vy + Math.sin(t * 1.2 + d.phase) * 12) * dt;
      if (d.x > W + 12) d.x = -12;
      if (d.x < -12) d.x = W + 12;
      if (d.y > H + 12) d.y = -12;
      if (d.y < -12) d.y = H + 12;

      ctx.fillStyle = `rgba(232, 214, 184, ${d.a})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Ambient rising bonfire embers swirling with wind
    for (let i = 0; i < embers.length; i++) {
      const e = embers[i];
      e.life += dt;
      if (e.life >= e.maxLife) {
        embers[i] = makeEmber(false);
        continue;
      }
      const p = e.life / e.maxLife;
      e.vx += (wind * 85 + Math.sin(t * 4 + i) * 28) * dt;
      e.vx *= 0.96;
      e.x += e.vx * dt;
      e.y += e.vy * dt;

      const alpha = (1 - p) * Math.min(1, p * 4) * (0.85 + flare * 0.25);
      const r = e.size * (1 - p * 0.55);
      ctx.fillStyle =
        e.hue > 0.5
          ? `rgba(255, 214, 102, ${alpha.toFixed(3)})`
          : `rgba(255, 118, 28, ${alpha.toFixed(3)})`;
      ctx.shadowColor = '#ff7b1c';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(e.x, e.y, Math.max(0.6, r), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  function drawCyberCanvas(dt, now) {
    // Matrix-style falling green server data streams
    ctx.save();
    ctx.font = '600 13px Grenze, Georgia, serif';
    for (const col of matrixCols) {
      col.y += col.speed * dt;
      if (col.y - col.len * 16 > H) {
        col.y = -Math.random() * 180;
        col.speed = 90 + Math.random() * 185;
      }
      for (let j = 0; j < col.len; j++) {
        const cy = col.y - j * 16;
        if (cy < -20 || cy > H + 20) continue;
        const ch = MATRIX_CHARS[Math.floor(now * 0.008 + col.seed + j * 3) % MATRIX_CHARS.length];
        const fade = 1 - j / col.len;
        ctx.fillStyle =
          j === 0 ? 'rgba(220, 255, 232, 0.72)' : `rgba(42, 255, 128, ${(fade * 0.28).toFixed(3)})`;
        ctx.fillText(ch, col.x + wind * 6, cy);
      }
    }
    ctx.restore();

    // Subtle rising green cooling-fan sparks from server core
    for (let i = 0; i < embers.length; i++) {
      const e = embers[i];
      e.life += dt;
      if (e.life >= e.maxLife) {
        embers[i] = makeEmber(false);
        continue;
      }
      const p = e.life / e.maxLife;
      e.vx += (wind * 55 + Math.sin(now * 0.004 + i) * 20) * dt;
      e.vx *= 0.96;
      e.x += e.vx * dt;
      e.y += e.vy * 1.1 * dt;
      const alpha = (1 - p) * Math.min(1, p * 4) * 0.85;
      ctx.fillStyle = `rgba(74, 255, 152, ${alpha.toFixed(3)})`;
      ctx.fillRect(e.x, e.y, e.size * 1.1, e.size * 2.2);
    }
  }

  function drawBurstParticles(dt) {
    if (!burst.length) return;
    ctx.save();
    for (let i = burst.length - 1; i >= 0; i--) {
      const b = burst[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        burst.splice(i, 1);
        continue;
      }
      const p = b.life / b.maxLife;
      b.vx += wind * 110 * dt;
      b.vx *= 0.985;
      b.vy += 65 * dt; // subtle gravity before catching updraft
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      const alpha = Math.pow(1 - p, 1.3);
      if (b.cyber) {
        ctx.fillStyle = `rgba(92, 255, 156, ${alpha.toFixed(3)})`;
        ctx.shadowColor = '#00ff6a';
        ctx.shadowBlur = 10;
        ctx.fillRect(b.x, b.y, b.size * 1.4, b.size * 1.4);
      } else {
        const g = Math.floor(230 - p * 140);
        ctx.fillStyle = `rgba(255, ${g}, 65, ${alpha.toFixed(3)})`;
        ctx.shadowColor = '#ff7b1c';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(b.x, b.y, Math.max(0.8, b.size * (1 - p * 0.45)), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  addEventListener('resize', resize);
  resize();
  seedAtmosphere();
  requestAnimationFrame(draw);
}
