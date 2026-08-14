// The scene engine. The canvas renders the pixel world at a fixed virtual
// resolution and CSS scales it up; dialogue lives in a DOM overlay so the text
// stays crisp and wraps by itself instead of needing a bitmap font.

import {
  SPRITE_WIDTH,
  SPRITE_HEIGHT,
  WALK_CYCLE,
  WALK_BOB,
  CLOUD,
  CLOUD_PALETTE,
  PALM,
  PALM_PALETTE,
  drawHero,
  drawNpc,
  drawSprite,
  drawSuitcase,
} from './sprites.js';

export const VIRTUAL_WIDTH = 320;
export const VIRTUAL_HEIGHT = 180;

const GROUND_Y = 140;
const CHAR_TOP = GROUND_Y - SPRITE_HEIGHT;
const WALK_SPEED = 40; // world pixels per second
const FRAME_TIME = 0.12;
const FIRST_NPC_X = 230;
const NPC_SPACING = 170;
const TALK_DISTANCE = 40; // gap kept between hero and npc while talking
const SIGN_GAP = 230;
const SIGN_STOP = 58;
const BEACH_LEAD = 300; // how far before the sign the coast starts showing
const BEACH_BLEND = 110; // world px over which inland turns into coast
const WORLD_TAIL = 170;
const CAMERA_OFFSET = 100;
const CLOUD_PARALLAX = 0.3;
const FADE_TIME = 0.6;
const JUMP_SPEED = 95;
const PARTY_HOP_SPEED = 52;
const GRAVITY = 280;
const RAMP_STEPS = 48; // fine enough that the dune blend reads as a gradient, not stripes
const HORIZON_Y = 112; // the sea line is flat, unlike the hills
const GROUND_BAND = 5; // depth of each ground band, in pixels
const GROUND_SEAM = [7, 1, 4, -2, 5, -4, 2, -6]; // per-band offset of the grass/sand seam

// Two parallax silhouettes. In the beach stretch the near one turns into dunes
// and the far one sinks, so the sea opens up between them.
const HILL_FAR = { speed: 0.4, base: 120, beachBase: 122, amp: 16, freq: 47, phase: 0 };
const HILL_NEAR = { speed: 0.62, base: 132, beachBase: 134, amp: 11, freq: 29, phase: 2.1 };

const COLORS = {
  skyTop: '#4fbdf0',
  skyBottom: '#c6f0ff',
  sun: '#ffe680',
  hillFar: '#3d7f5c',
  hillNear: '#4f9c63',
  duneFar: '#c9b47c',
  duneNear: '#e4cd92',
  sea: '#2f7fc4',
  seaLight: '#54a3dd',
  foam: '#dff2ff',
  grass: '#4aa03c',
  dirt: '#8b5a2b',
  dirtLine: '#6f4520',
  sand: '#f0dda6',
  sandDeep: '#dcc389',
  sandSpeck: '#c9ae74',
  post: '#7a4b22',
  board: '#c98b4b',
  boardEdge: '#8a5a2b',
};

function hexToRgb(hex) {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function mixHex(from, to, amount) {
  const a = hexToRgb(from);
  const b = hexToRgb(to);
  const channel = (index) => Math.round(a[index] + (b[index] - a[index]) * amount);
  return `rgb(${channel(0)},${channel(1)},${channel(2)})`;
}

// Precomputed colour ramp so the inland/beach blend costs a lookup per column.
function makeRamp(from, to) {
  return Array.from({ length: RAMP_STEPS }, (_, i) => mixHex(from, to, i / (RAMP_STEPS - 1)));
}

const CONFETTI_COLORS = ['#f7d34a', '#e23b2e', '#2f5fd0', '#2fa84f', '#e0608e', '#ffffff'];

// Deterministic scenery placement, so the world looks the same on every reload.
function makeRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export function createScene({ canvas, overlay, elements, config }) {
  return new Scene({ canvas, overlay, elements, config });
}

class Scene {
  constructor({ canvas, overlay, elements, config }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.overlay = overlay;
    this.elements = elements;
    this.config = config;

    this.encounters = config.encounters;
    this.textSpeed = config.hero.textSpeed;
    this.bubbleHold = config.hero.bubbleHold;
    this.endingHold = config.ending.hold;

    this.npcs = this.encounters.map((encounter, index) => ({
      ...encounter,
      x: FIRST_NPC_X + index * NPC_SPACING,
    }));

    const lastNpcX = this.npcs.length > 0 ? this.npcs[this.npcs.length - 1].x : FIRST_NPC_X;
    this.signX = lastNpcX + SIGN_GAP;
    this.beachX = this.signX - BEACH_LEAD;
    this.worldWidth = this.signX + WORLD_TAIL;

    this.sky = this.ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    this.sky.addColorStop(0, COLORS.skyTop);
    this.sky.addColorStop(1, COLORS.skyBottom);

    this.clouds = this.buildClouds();
    this.palms = this.buildPalms();
    this.nearRamp = makeRamp(COLORS.hillNear, COLORS.duneNear);
    this.bandSplits = new Int16Array(GROUND_SEAM.length);

    this.scale = 1;
    this.confetti = [];
    this.frame = this.frame.bind(this);

    new ResizeObserver(() => this.measure()).observe(canvas);
    this.measure();
    this.reset();
  }

  buildClouds() {
    const rng = makeRng(20260814);
    const span = (this.worldWidth - VIRTUAL_WIDTH) * CLOUD_PARALLAX + VIRTUAL_WIDTH;
    const count = Math.max(4, Math.round(span / 64));
    return Array.from({ length: count }, (_, index) => ({
      x: Math.round((index + rng() * 0.8) * (span / count)),
      y: 8 + Math.round(rng() * 42),
    }));
  }

  buildPalms() {
    const rng = makeRng(90210);
    const palms = [];
    // Start past the blend so no palm ends up standing on grass or in the sea.
    for (let x = this.beachX + BEACH_BLEND + 10; x < this.worldWidth; x += 46 + Math.round(rng() * 26)) {
      if (Math.abs(x - this.signX) < 46) continue; // keep the sign clear
      palms.push(x);
    }
    return palms;
  }

  measure() {
    this.scale = this.canvas.clientWidth / VIRTUAL_WIDTH || 1;
    this.overlay.style.fontSize = `${Math.max(11, this.scale * 4.6).toFixed(1)}px`;
  }

  reset() {
    this.hero = { x: 40, y: 0, vy: 0, animTime: 0 };
    this.index = 0;
    this.state = 'walk';
    this.typed = 0;
    this.hold = 0;
    this.hops = 0;
    this.confetti = [];
    this.confettiFired = false;
    this.fade = 0;
    this.camX = 0;
  }

  start() {
    this.last = 0;
    requestAnimationFrame(this.frame);
  }

  frame(now) {
    const delta = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0;
    this.last = now;
    this.update(delta);
    this.render();
    this.syncOverlay();
    requestAnimationFrame(this.frame);
  }

  // --- state machine ---------------------------------------------------------

  stopTarget() {
    return this.index < this.npcs.length
      ? this.npcs[this.index].x - TALK_DISTANCE
      : this.signX - SIGN_STOP;
  }

  update(delta) {
    if (delta === 0) return;

    switch (this.state) {
      case 'walk':
        this.updateWalk(delta);
        break;
      case 'ask':
      case 'answer':
        this.updateTalk(delta);
        break;
      case 'jump':
        this.updateJump(delta);
        break;
      case 'party':
        this.updateParty(delta);
        break;
      case 'fadeOut':
        this.fade += delta / FADE_TIME;
        if (this.fade >= 1) {
          this.reset();
          this.fade = 1;
          this.state = 'fadeIn';
        }
        break;
      case 'fadeIn':
        this.fade -= delta / FADE_TIME;
        if (this.fade <= 0) {
          this.fade = 0;
          this.state = 'walk';
        }
        break;
    }

    this.updateConfetti(delta);
    // Snapped to whole pixels: sub-pixel camera movement makes the pixel art
    // shimmer and the ragged coastline crawl.
    this.camX = Math.round(clamp(this.hero.x - CAMERA_OFFSET, 0, Math.max(0, this.worldWidth - VIRTUAL_WIDTH)));
  }

  updateWalk(delta) {
    const target = this.stopTarget();
    this.hero.x = Math.min(this.hero.x + WALK_SPEED * delta, target);
    this.hero.animTime += delta;

    if (this.hero.x < target) return;

    if (this.index < this.npcs.length) {
      this.state = 'ask';
    } else {
      this.state = 'jump';
      this.hero.vy = -JUMP_SPEED;
    }
    this.typed = 0;
    this.hold = 0;
  }

  updateTalk(delta) {
    const encounter = this.npcs[this.index];
    const text = this.state === 'ask' ? encounter.question : encounter.answer;

    this.typed = Math.min(text.length, this.typed + this.textSpeed * delta);
    if (this.typed < text.length) return;

    this.hold += delta;
    if (this.hold < this.bubbleHold) return;

    if (this.state === 'ask') {
      this.state = 'answer';
    } else {
      this.index += 1;
      this.state = 'walk';
    }
    this.typed = 0;
    this.hold = 0;
  }

  updateJump(delta) {
    this.hero.vy += GRAVITY * delta;
    this.hero.y += this.hero.vy * delta;

    if (this.hero.y < -8 && !this.confettiFired) {
      this.spawnConfetti();
      this.confettiFired = true;
    }

    if (this.hero.y < 0) return;

    this.hero.y = 0;
    this.hops += 1;
    if (this.hops < 2) {
      this.hero.vy = -JUMP_SPEED;
      return;
    }

    this.hero.vy = 0;
    this.state = 'party';
    this.typed = 0;
    this.hold = 0;
  }

  updateParty(delta) {
    // Keep celebrating with small hops while the closing message types out.
    this.hero.vy += GRAVITY * delta;
    this.hero.y = Math.min(0, this.hero.y + this.hero.vy * delta);
    if (this.hero.y === 0) {
      this.hero.vy = this.hold % 1.1 < delta ? -PARTY_HOP_SPEED : 0;
    }

    const text = this.config.ending.message;
    this.typed = Math.min(text.length, this.typed + this.textSpeed * delta);
    this.hold += delta;

    if (this.typed >= text.length && this.hold >= this.endingHold) {
      this.state = 'fadeOut';
    }
  }

  spawnConfetti() {
    const rng = makeRng(Math.round(this.hero.x * 1000) + this.confetti.length);
    for (let i = 0; i < 110; i++) {
      this.confetti.push({
        x: this.hero.x + SPRITE_WIDTH / 2,
        y: CHAR_TOP + 4,
        vx: (rng() - 0.5) * 130,
        vy: -40 - rng() * 110,
        life: 3.5 + rng() * 2.5,
        color: CONFETTI_COLORS[Math.floor(rng() * CONFETTI_COLORS.length)],
      });
    }
  }

  updateConfetti(delta) {
    for (const piece of this.confetti) {
      piece.vy += 90 * delta;
      piece.x += piece.vx * delta;
      piece.y += piece.vy * delta;
      piece.life -= delta;
    }
    this.confetti = this.confetti.filter((piece) => piece.life > 0 && piece.y < VIRTUAL_HEIGHT);
  }

  // --- rendering -------------------------------------------------------------

  render() {
    const ctx = this.ctx;
    ctx.fillStyle = this.sky;
    ctx.fillRect(0, 0, VIRTUAL_WIDTH, GROUND_Y);

    this.drawSun(ctx);
    this.drawClouds(ctx);
    this.drawHorizon(ctx);
    this.drawGround(ctx);
    this.drawPalms(ctx);
    this.drawSign(ctx);
    this.drawCharacters(ctx);
    this.drawConfetti(ctx);

    if (this.fade > 0) {
      ctx.fillStyle = `rgba(6, 8, 16, ${this.fade})`;
      ctx.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    }
  }

  drawSun(ctx) {
    ctx.fillStyle = COLORS.sun;
    ctx.beginPath();
    ctx.arc(268, 32, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  drawClouds(ctx) {
    for (const cloud of this.clouds) {
      const x = Math.round(cloud.x - this.camX * CLOUD_PARALLAX);
      if (x < -CLOUD[0].length || x > VIRTUAL_WIDTH) continue;
      drawSprite(ctx, CLOUD, CLOUD_PALETTE, x, cloud.y);
    }
  }

  // How far into the coast a given world column is: 0 inland, 1 fully beach.
  beachAmount(worldX) {
    return clamp((worldX - this.beachX) / BEACH_BLEND, 0, 1);
  }

  layerTop(layer, screenX, base) {
    const wx = screenX + this.camX * layer.speed;
    const bump =
      Math.sin(wx / layer.freq + layer.phase) * layer.amp * 0.5 +
      Math.sin(wx / (layer.freq * 0.37) + layer.phase) * layer.amp * 0.25;
    return Math.round(base - bump);
  }

  drawHorizon(ctx) {
    for (let sx = 0; sx < VIRTUAL_WIDTH; sx++) {
      const worldX = sx + this.camX;
      const step = Math.round(this.beachAmount(worldX) * (RAMP_STEPS - 1));
      const amount = step / (RAMP_STEPS - 1);

      const farTop = this.layerTop(HILL_FAR, sx, HILL_FAR.base + (HILL_FAR.beachBase - HILL_FAR.base) * amount);
      const nearTop = this.layerTop(HILL_NEAR, sx, HILL_NEAR.base + (HILL_NEAR.beachBase - HILL_NEAR.base) * amount);

      ctx.fillStyle = COLORS.hillFar;
      ctx.fillRect(sx, farTop, 1, GROUND_Y - farTop);

      // The sea rises from behind the dunes up to a flat horizon as the coast
      // arrives, so it widens into view instead of appearing as a blue wall.
      // Far hills below the waterline get covered; the ones that poke through
      // read as small islands.
      const seaTop = Math.round(nearTop - (nearTop - HORIZON_Y) * amount);
      if (amount > 0 && seaTop < nearTop) {
        ctx.fillStyle = COLORS.sea;
        ctx.fillRect(sx, seaTop, 1, nearTop - seaTop);
        ctx.fillStyle = COLORS.seaLight;
        ctx.fillRect(sx, seaTop, 1, 1);

        // Three-pixel glints: the y is constant across each run, so they read
        // as horizontal dashes rather than snow.
        const band = nearTop - seaTop - 4;
        if (band > 2 && worldX % 17 < 3) {
          ctx.fillStyle = COLORS.foam;
          ctx.fillRect(sx, seaTop + 3 + ((Math.floor(worldX / 17) * 11) % band), 1, 1);
        }
      }

      ctx.fillStyle = this.nearRamp[step];
      ctx.fillRect(sx, nearTop, 1, GROUND_Y - nearTop);
    }
  }

  drawGround(ctx) {
    const bands = this.bandSplits.length;
    const edge = this.beachX + BEACH_BLEND * 0.5 - this.camX;

    // One split per depth band, offset by a fixed sawtooth: the grass gives way
    // to sand along an interlocking seam instead of a razor-straight cut, and
    // because each band has exactly one split there are no detached patches.
    for (let band = 0; band < bands; band++) {
      const y = GROUND_Y + band * GROUND_BAND;
      const height = Math.min(GROUND_BAND, VIRTUAL_HEIGHT - y);
      const split = clamp(Math.round(edge + GROUND_SEAM[band]), 0, VIRTUAL_WIDTH);
      this.bandSplits[band] = split;

      ctx.fillStyle = band === 0 ? COLORS.grass : COLORS.dirt;
      ctx.fillRect(0, y, split, height);
      ctx.fillStyle = band === 0 ? COLORS.sand : COLORS.sandDeep;
      ctx.fillRect(split, y, VIRTUAL_WIDTH - split, height);
    }

    ctx.fillStyle = COLORS.dirtLine;
    for (let wx = Math.floor(this.camX / 16) * 16; wx < this.camX + VIRTUAL_WIDTH; wx += 16) {
      const sx = wx - this.camX;
      if (sx < 0 || sx >= VIRTUAL_WIDTH) continue;
      for (let band = 1; band < bands; band++) {
        const y = GROUND_Y + band * GROUND_BAND;
        if (sx < this.bandSplits[band]) {
          ctx.fillRect(sx, y, 1, Math.min(GROUND_BAND, VIRTUAL_HEIGHT - y));
        }
      }
    }
    for (let y = GROUND_Y + 13; y < VIRTUAL_HEIGHT; y += 8) {
      ctx.fillRect(0, y, this.bandSplits[Math.floor((y - GROUND_Y) / GROUND_BAND)], 1);
    }

    ctx.fillStyle = COLORS.sandSpeck;
    for (let wx = Math.floor(this.camX / 7) * 7; wx < this.camX + VIRTUAL_WIDTH; wx += 7) {
      const sx = wx - this.camX;
      if (sx < 0 || sx >= VIRTUAL_WIDTH) continue;
      const y = GROUND_Y + 8 + ((wx * 37) % 5) * 6;
      if (sx >= this.bandSplits[Math.floor((y - GROUND_Y) / GROUND_BAND)]) ctx.fillRect(sx, y, 2, 1);
    }
  }

  drawPalms(ctx) {
    for (const worldX of this.palms) {
      const sx = Math.round(worldX - this.camX);
      if (sx < -PALM[0].length || sx > VIRTUAL_WIDTH) continue;
      drawSprite(ctx, PALM, PALM_PALETTE, sx, GROUND_Y - PALM.length + 1);
    }
  }

  drawSign(ctx) {
    const sx = Math.round(this.signX - this.camX);
    if (sx < -40 || sx > VIRTUAL_WIDTH + 40) return;

    ctx.fillStyle = COLORS.post;
    ctx.fillRect(sx - 14, 96, 4, GROUND_Y - 96);
    ctx.fillRect(sx + 10, 96, 4, GROUND_Y - 96);

    ctx.fillStyle = COLORS.board;
    ctx.fillRect(sx - 34, 82, 68, 28);
    ctx.fillStyle = COLORS.boardEdge;
    ctx.fillRect(sx - 34, 82, 68, 2);
    ctx.fillRect(sx - 34, 108, 68, 2);
  }

  drawCharacters(ctx) {
    for (const npc of this.npcs) {
      const sx = Math.round(npc.x - this.camX);
      if (sx < -SPRITE_WIDTH || sx > VIRTUAL_WIDTH) continue;
      drawNpc(ctx, sx, CHAR_TOP, npc.style);
    }

    const heroScreenX = Math.round(this.hero.x - this.camX);
    const walking = this.state === 'walk';
    const airborne = this.hero.y < -0.5;
    const frame = Math.floor(this.hero.animTime / FRAME_TIME) % WALK_CYCLE.length;
    const bob = walking ? WALK_BOB[frame] : 0;
    const heroY = Math.round(CHAR_TOP + this.hero.y + bob);
    const pose = airborne ? 'jump' : walking ? WALK_CYCLE[frame] : 'stand';

    drawSuitcase(ctx, heroScreenX, heroY);
    drawHero(ctx, heroScreenX, heroY, pose);
  }

  drawConfetti(ctx) {
    for (const piece of this.confetti) {
      ctx.fillStyle = piece.color;
      ctx.fillRect(Math.round(piece.x - this.camX), Math.round(piece.y), 2, 2);
    }
  }

  // --- DOM overlay -----------------------------------------------------------

  syncOverlay() {
    const { bubbleNpc, bubbleHero, signLabel, finale } = this.elements;
    const hidden = this.fade > 0.25;

    const talkingNpc = this.state === 'ask';
    const talkingHero = this.state === 'answer';
    const encounter = this.npcs[this.index];

    if (encounter && talkingNpc && !hidden) {
      this.showBubble(bubbleNpc, encounter.npc, encounter.question.slice(0, Math.floor(this.typed)), encounter.x);
    } else {
      bubbleNpc.hidden = true;
    }

    if (encounter && talkingHero && !hidden) {
      this.showBubble(bubbleHero, this.config.hero.name, encounter.answer.slice(0, Math.floor(this.typed)), this.hero.x);
    } else {
      bubbleHero.hidden = true;
    }

    const signVisible = !hidden && this.signX - this.camX > -30 && this.signX - this.camX < VIRTUAL_WIDTH + 30;
    signLabel.hidden = !signVisible;
    if (signVisible) {
      signLabel.style.left = `${(this.signX + SPRITE_WIDTH / 2 - this.camX) * this.scale}px`;
      signLabel.style.top = `${96 * this.scale}px`;
    }

    const partying = this.state === 'party' || this.state === 'fadeOut';
    finale.hidden = !partying || hidden;
    if (!finale.hidden) {
      finale.textContent = this.config.ending.message.slice(0, Math.floor(this.typed));
    }
  }

  showBubble(element, speaker, text, worldX) {
    element.hidden = false;

    // A blank name drops the label entirely rather than leaving a gap above.
    const name = element.querySelector('.bubble__name');
    name.textContent = speaker;
    name.hidden = speaker === '';

    element.querySelector('.bubble__text').textContent = text;
    element.style.left = `${(worldX + SPRITE_WIDTH / 2 - this.camX) * this.scale}px`;
    element.style.top = `${(CHAR_TOP - 3) * this.scale}px`;
  }
}
