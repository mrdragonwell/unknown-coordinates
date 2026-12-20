// High-Resolution Smooth Hand-Drawn 2D Canvas Town Renderer
// Features: smooth anti-aliased rendering, 64x64 painterly tiles, 96x144 illustrated 4-frame walk
// + 3-frame idle (calm/breathe/blink) sprites, state-linked prop animations, volumetric lighting,
// occlusion-safe z-sorting, and viewport-clamped overhead bubbles.

import { buildTileset, drawProp, tileVariantIndex } from './tileset.js';
import { buildSpriteSheets, SPRITE_W, SPRITE_H } from './sprites.js';
import { getLightingState } from './palette.js';

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export class TownRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tileset = buildTileset();
    this.sprites = buildSpriteSheets();
    this.tilePx = 48; // smooth 48px tiles on mobile portrait, 64px native on desktop
    this.camX = 0;
    this.camY = 0;
    this.manualPanX = 0;
    this.manualPanY = 0;
    this.particles = [];
    this.tapRipple = null;
    this.lastRenderEntities = [];
    this.lastRenderExits = [];
    this.lastAnimState = {};
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect.width));
    const h = Math.max(320, Math.floor(rect.height));
    this.viewW = w;
    this.viewH = h;
    this.dpr = dpr;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'high';
    this.tilePx = w < 720 ? 48 : 64;
  }

  triggerTapRipple(worldX, worldY) {
    this.tapRipple = { x: worldX, y: worldY, t: 0 };
  }

  screenToWorldTile(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx + this.camX) / this.tilePx,
      y: (sy + this.camY) / this.tilePx
    };
  }

  hitTest(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;

    let bestEntity = null;
    let bestDist = 48;
    for (const ent of this.lastRenderEntities) {
      const dx = sx - ent.screenX;
      const dy = sy - (ent.screenY - this.tilePx * 0.62);
      const dist = Math.hypot(dx, dy);
      if (dist < bestDist) {
        bestDist = dist;
        bestEntity = ent;
      }
    }
    if (bestEntity) return { type: 'character', id: bestEntity.id };

    for (const ex of this.lastRenderExits) {
      if (Math.hypot(sx - ex.screenX, sy - ex.screenY) < 36) {
        return { type: 'exit', exit: ex.exit };
      }
    }

    const tile = this.screenToWorldTile(clientX, clientY);
    return { type: 'floor', tx: tile.x, ty: tile.y };
  }

  spawnAmbientParticles(zone, residentsInZone, dt, animState = {}) {
    if (this.particles.length < 40 && Math.random() < dt * (animState.isCollecting || animState.isTraining ? 6.5 : 4.2)) {
      if (zone.lighting === 'atrium_skylight' || zone.lighting === 'surface_sunlight') {
        this.particles.push({
          x: (2 + Math.random() * (zone.width - 4)) * this.tilePx,
          y: (2 + Math.random() * (zone.height - 4)) * this.tilePx,
          vx: (Math.random() - 0.5) * 5,
          vy: -3 - Math.random() * 5,
          life: 2.4 + Math.random() * 1.4,
          maxLife: 3.8,
          size: 3,
          color: zone.lighting === 'surface_sunlight' ? 'rgba(255, 248, 200, 0.55)' : 'rgba(210, 236, 255, 0.48)'
        });
      } else if (zone.id === 'kitchen') {
        // Gentle cooking steam above stove
        this.particles.push({
          x: (3.8 + Math.random() * 1.5) * this.tilePx,
          y: 2.3 * this.tilePx,
          vx: (Math.random() - 0.5) * 4,
          vy: -12 - Math.random() * 8,
          life: 1.2,
          maxLife: 1.2,
          size: 3,
          color: 'rgba(245, 240, 228, 0.42)'
        });
      } else if (zone.id === 'collection_bay' || zone.id === 'laboratory') {
        // Subtle cryo-vent cold vapor near cryo cabinet + fluid vapor near tanks when collecting
        const fromTanks = zone.id === 'collection_bay' && animState.isCollecting && Math.random() < 0.55;
        this.particles.push({
          x: fromTanks
            ? (10.3 + Math.random() * 1.4) * this.tilePx
            : (2.5 + Math.random() * 2.2) * this.tilePx,
          y: fromTanks ? 6.1 * this.tilePx : 2.7 * this.tilePx,
          vx: (Math.random() - 0.5) * 7,
          vy: fromTanks ? -8 - Math.random() * 7 : 5 + Math.random() * 6,
          life: fromTanks ? 1.25 : 1.15,
          maxLife: fromTanks ? 1.25 : 1.15,
          size: fromTanks ? 3.5 : 3.2,
          color: fromTanks ? 'rgba(255, 224, 148, 0.34)' : 'rgba(130, 226, 255, 0.34)'
        });
      } else if (zone.id === 'containment') {
        // Cool damp HVAC vapor drifting down from corridor pipes
        this.particles.push({
          x: (3.2 + Math.random() * 11.5) * this.tilePx,
          y: 1.65 * this.tilePx,
          vx: (Math.random() - 0.5) * 6,
          vy: 5 + Math.random() * 5,
          life: 1.35,
          maxLife: 1.35,
          size: 3.4,
          color: 'rgba(176, 214, 240, 0.24)'
        });
      } else if (zone.id === 'training_ground' && animState.isTraining) {
        // Light magnesium chalk dust drifting near punching bags / kettlebell stand
        this.particles.push({
          x: (5.4 + Math.random() * 2.2) * this.tilePx,
          y: (3.6 + Math.random() * 0.8) * this.tilePx,
          vx: (Math.random() - 0.5) * 10,
          vy: -4 - Math.random() * 5,
          life: 0.9,
          maxLife: 0.9,
          size: 3,
          color: 'rgba(238, 244, 250, 0.32)'
        });
      }
    }

    // Grounding panel faint cyan arc cue inside Dennis's cell when tension rises
    if (zone.id === 'containment' && (animState.dennisTension || 0) >= 50 && this.particles.length < 40 && Math.random() < dt * 2.8) {
      this.particles.push({
        x: 12.5 * this.tilePx + (Math.random() - 0.5) * 16,
        y: 2.5 * this.tilePx + (Math.random() - 0.5) * 12,
        vx: (Math.random() - 0.5) * 24,
        vy: -8 - Math.random() * 10,
        life: 0.32,
        maxLife: 0.32,
        size: 2.4,
        color: '#6ce8ff'
      });
    }

    // Character signature kinetic cues (Dennis cyan sparks, Nolan embers)
    for (const r of residentsInZone) {
      if (this.particles.length >= 40) break;
      if (r.id === 'dennis' && !r.sleeping && Math.random() < dt * (r.tension >= 55 ? 5.5 : 1.8)) {
        this.particles.push({
          x: r.x * this.tilePx + (Math.random() - 0.5) * 20,
          y: (r.y - 0.55) * this.tilePx + (Math.random() - 0.5) * 16,
          vx: (Math.random() - 0.5) * 28,
          vy: -12 - Math.random() * 16,
          life: 0.42,
          maxLife: 0.42,
          size: 2.8,
          color: '#58deff'
        });
      }
      if (r.id === 'nolan' && !r.sleeping && Math.random() < dt * (r.tension >= 50 ? 5.0 : 1.6)) {
        this.particles.push({
          x: r.x * this.tilePx + (Math.random() - 0.5) * 16,
          y: (r.y - 0.45) * this.tilePx,
          vx: (Math.random() - 0.5) * 14,
          vy: -16 - Math.random() * 18,
          life: 0.58,
          maxLife: 0.58,
          size: 2.8,
          color: '#ff9642'
        });
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
  }

  render(zone, state, residentsInZone, timeSec, dt) {
    const ctx = this.ctx;
    const tp = this.tilePx;
    const mapW = zone.width * tp;
    const mapH = zone.height * tp;

    const justin = state.npcs.justin;
    let targetCamX = justin.zone === zone.id ? justin.x * tp - this.viewW / 2 : mapW / 2 - this.viewW / 2;
    let targetCamY = justin.zone === zone.id ? justin.y * tp - this.viewH / 2 : mapH / 2 - this.viewH / 2;

    if (state.controlMode === 'observe') {
      targetCamX = mapW / 2 - this.viewW / 2 + this.manualPanX;
      targetCamY = mapH / 2 - this.viewH / 2 + this.manualPanY;
    }

    if (mapW <= this.viewW) targetCamX = -(this.viewW - mapW) / 2;
    else targetCamX = Math.max(0, Math.min(mapW - this.viewW, targetCamX));

    if (mapH <= this.viewH) targetCamY = -(this.viewH - mapH) / 2 - 16;
    else targetCamY = Math.max(-110, Math.min(mapH - this.viewH + 92, targetCamY));

    const lerp = Math.min(1, dt * 8);
    this.camX += (targetCamX - this.camX) * lerp;
    this.camY += (targetCamY - this.camY) * lerp;

    // Cohesive world void backdrop
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = zone.group === 'surface_angel_grove' ? '#3d6e39' : '#0e1116';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    ctx.save();
    ctx.translate(Math.round(-this.camX), Math.round(-this.camY));

    // 1. Multi-variant smooth painterly floor & 2-row architectural walls
    const floorVariants = this.tileset[zone.floor] || this.tileset.stone_warm;
    const wallTop = this.tileset[`wall_${zone.wall}_top`] || this.tileset.wall_facility_panel_top;
    const wallBot = this.tileset[`wall_${zone.wall}_bot`] || this.tileset.wall_facility_panel_bot;
    const isOutdoor = zone.group === 'surface_angel_grove' && zone.id === 'ag_street';

    if (isOutdoor) {
      this.drawOutdoorSkyBackdrop(ctx, mapW, tp, timeSec);
    }

    for (let ty = 0; ty < zone.height; ty++) {
      for (let tx = 0; tx < zone.width; tx++) {
        const isBorder = !isOutdoor && (tx === 0 || tx === zone.width - 1 || ty === zone.height - 1);
        if (ty === 0) {
          if (!isOutdoor) ctx.drawImage(wallTop, tx * tp, ty * tp, tp + 0.5, tp + 0.5);
        } else if (ty === 1) {
          if (!isOutdoor) ctx.drawImage(wallBot, tx * tp, ty * tp, tp + 0.5, tp + 0.5);
        } else if (isBorder) {
          // Smooth architectural bulkhead border wall
          ctx.fillStyle = '#141920';
          ctx.fillRect(tx * tp, ty * tp, tp + 0.5, tp + 0.5);
          const bg = ctx.createLinearGradient(0, ty * tp, 0, (ty + 1) * tp);
          bg.addColorStop(0, '#323c4c');
          bg.addColorStop(0.25, '#252d39');
          bg.addColorStop(1, '#1b212b');
          roundRectPath(ctx, tx * tp + 3, ty * tp + 3, tp - 6, tp - 6, 4);
          ctx.fillStyle = bg;
          ctx.fill();
          ctx.strokeStyle = 'rgba(130, 152, 180, 0.25)';
          ctx.lineWidth = 1;
          ctx.stroke();
        } else {
          const variant = floorVariants[tileVariantIndex(tx, ty, floorVariants.length)];
          ctx.drawImage(variant, tx * tp, ty * tp, tp + 0.5, tp + 0.5);
        }
      }
    }

    // Broad organic sunlit meadow washes outdoors, or wall ambient-occlusion indoors
    if (isOutdoor) {
      const pools = [
        [mapW * 0.28, tp * 5.2, tp * 3.8, 'rgba(164, 224, 110, 0.14)'],
        [mapW * 0.72, tp * 6.4, tp * 4.0, 'rgba(164, 224, 110, 0.12)'],
        [mapW * 0.50, tp * 10.6, tp * 4.5, 'rgba(176, 232, 120, 0.12)'],
        [mapW * 0.22, tp * 13.8, tp * 3.4, 'rgba(46, 98, 36, 0.10)'],
        [mapW * 0.80, tp * 13.2, tp * 3.6, 'rgba(46, 98, 36, 0.10)']
      ];
      for (const [px, py, rad, col] of pools) {
        const g = ctx.createRadialGradient(px, py, tp * 0.4, px, py, rad);
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(92, 161, 72, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
      }
    } else {
      // Deep enclosed underground wall-to-floor ambient occlusion & side bulkhead shadows
      const isContainment = zone.group === 'facility_containment';
      const gradTop = ctx.createLinearGradient(0, 2 * tp, 0, 2.65 * tp);
      gradTop.addColorStop(0, isContainment ? 'rgba(4, 7, 12, 0.58)' : 'rgba(6, 9, 14, 0.46)');
      gradTop.addColorStop(1, 'rgba(6, 9, 14, 0)');
      ctx.fillStyle = gradTop;
      ctx.fillRect(tp, 2 * tp, (zone.width - 2) * tp, Math.round(tp * 0.65));

      // Side & south bulkhead cast shadows for genuine enclosed bunker depth
      const sideAlpha = isContainment ? 0.34 : 0.24;
      ctx.fillStyle = `rgba(5, 8, 13, ${sideAlpha})`;
      ctx.fillRect(tp, 2 * tp, Math.round(tp * 0.28), (zone.height - 3) * tp);
      ctx.fillRect((zone.width - 1) * tp - Math.round(tp * 0.28), 2 * tp, Math.round(tp * 0.28), (zone.height - 3) * tp);

      const gradBot = ctx.createLinearGradient(0, (zone.height - 1.55) * tp, 0, (zone.height - 1) * tp);
      gradBot.addColorStop(0, 'rgba(5, 8, 13, 0)');
      gradBot.addColorStop(1, isContainment ? 'rgba(5, 8, 13, 0.44)' : 'rgba(5, 8, 13, 0.28)');
      ctx.fillStyle = gradBot;
      ctx.fillRect(tp, (zone.height - 1.55) * tp, (zone.width - 2) * tp, Math.round(tp * 0.55));

      // Subtle glossy overhead ceiling-light reflections on industrial steel / clinical epoxy floors
      if (zone.floor === 'stone_slate' || zone.floor === 'tile_lab') {
        const reflCols = [mapW * 0.32, mapW * 0.5, mapW * 0.68];
        for (const rx of reflCols) {
          const rg = ctx.createRadialGradient(rx, mapH * 0.48, 8, rx, mapH * 0.48, tp * 2.8);
          rg.addColorStop(0, zone.floor === 'tile_lab' ? 'rgba(182, 232, 255, 0.13)' : 'rgba(155, 198, 235, 0.09)');
          rg.addColorStop(1, 'rgba(155, 198, 235, 0)');
          ctx.fillStyle = rg;
          ctx.fillRect(rx - tp * 2.8, mapH * 0.48 - tp * 2.8, tp * 5.6, tp * 5.6);
        }
      }
    }

    // 2. Compute live game-state animation hooks (idle/standby vs active machinery)
    const eco = state.economy || {};
    const cap = Math.max(1, Number(eco.vesselCapacityDeciml) || 1);
    const essenceRatio = Math.max(0.06, Math.min(1, (Number(eco.essenceDeciml) || 0) / cap));
    const refinedRatio = Math.max(0.06, Math.min(1, (Number(eco.refinedDeciml) || 0) / cap));
    const exposure = Number(state.metrics?.exposure ?? 0);
    const sessions = state.dungeon?.sessions || {};
    const hasSessionActive = Object.values(sessions).some((s) =>
      s && (s.sessionState === 'PREPARED' || s.sessionState === 'ENGAGED' || s.sessionState === 'PEAK' || s.sessionState === 'AFTERCARE')
    );
    const hasSessionOverload = Object.values(sessions).some((s) => s && s.sessionState === 'OVERLOAD');
    const isCollecting = zone.id === 'collection_bay' && residentsInZone.some((r) =>
      r.id !== 'justin' && !r.sleeping && (
        /采|提取|约束|维护|结算/.test(r.activity || '') ||
        sessions[r.id]?.sessionState === 'ENGAGED' ||
        sessions[r.id]?.sessionState === 'PEAK' ||
        (r.x >= 5.8 && r.x <= 9.2 && r.y >= 5.8 && r.y <= 8.2)
      )
    );
    const isTraining = zone.id === 'training_ground' && residentsInZone.some((r) =>
      r.id !== 'justin' && !r.sleeping && (
        /训|沙袋|拳|体能|杠铃|卧推|引体|搏击|热身|纪律/.test(r.activity || '') ||
        sessions[r.id]?.sessionState === 'ENGAGED' ||
        sessions[r.id]?.sessionState === 'PEAK'
      )
    );
    const isMonitoring = residentsInZone.some((r) =>
      !r.sleeping && /监控|实验|数据|演算/.test(r.activity || '')
    );
    const dennisTension = Number(state.npcs?.dennis?.tension ?? 0);
    const nolanTension = Number(state.npcs?.nolan?.tension ?? 0);
    const cellTension = {
      '01': Number(state.npcs?.jason?.tension ?? 0),
      'C-01': Number(state.npcs?.jason?.tension ?? 0),
      '02': dennisTension,
      'C-02': dennisTension,
      '03': Number(state.npcs?.ethan?.tension ?? 0),
      'C-03': Number(state.npcs?.ethan?.tension ?? 0),
      '04': nolanTension,
      'C-04': nolanTension
    };
    const cellLockState = {
      'C-01': sessions.jason?.sessionState || 'IDLE',
      'C-02': sessions.dennis?.sessionState || 'IDLE',
      'C-03': sessions.ethan?.sessionState || 'IDLE',
      'C-04': sessions.nolan?.sessionState || 'IDLE'
    };
    const animState = {
      zoneId: zone.id,
      essenceRatio,
      refinedRatio,
      exposure,
      isCollecting,
      isTraining,
      isMonitoring,
      hasSessionActive,
      hasSessionOverload,
      dennisTension,
      nolanTension,
      cellTension,
      cellLockState
    };
    this.lastAnimState = animState;

    // Ground layer props (rugs, tatami, roads, containment cell floor plates, conduits, personal clutter)
    const WALL_MOUNT_TYPES = new Set([
      'wall_lamp', 'cam_node', 'window_sun', 'dojo_banner',
      'wall_sign', 'wall_pipes', 'wall_vent', 'monitor_wall', 'range_hood', 'wall_timer'
    ]);
    const wallMounted = [];
    const foregroundProps = [];
    const overhangProps = [];

    for (const prop of zone.props) {
      if (WALL_MOUNT_TYPES.has(prop.type) || prop.y < 2) {
        wallMounted.push(prop);
      } else if (!prop.solid) {
        drawProp(ctx, prop, tp, timeSec, animState);
      } else {
        foregroundProps.push(prop);
        if (prop.type === 'palm_tree' || prop.type === 'tree_oak' || prop.type === 'building_dojo' || prop.type === 'building_office') {
          overhangProps.push(prop);
        }
      }
    }

    // Ensure pipes render behind wall signs/monitors/cameras mounted on top of them
    wallMounted.sort((a, b) => (a.type === 'wall_pipes' ? -1 : b.type === 'wall_pipes' ? 1 : 0));
    for (const prop of wallMounted) drawProp(ctx, prop, tp, timeSec, animState);

    // 3. Diegetic in-game exit signage (wooden Stardew signposts outdoors, brass threshold plaques indoors)
    this.lastRenderExits = [];
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.5);
    for (const ex of zone.exits) {
      const exX = (ex.x + 0.5) * tp;
      const exY = (ex.y + 0.5) * tp;
      this.drawDiegeticExitSign(ctx, zone, ex, exX, exY, tp, pulse);
      this.lastRenderExits.push({ exit: ex, screenX: exX - this.camX, screenY: exY - this.camY });
    }

    // Tap destination ripple
    if (this.tapRipple) {
      this.tapRipple.t += dt;
      if (this.tapRipple.t > 0.55) this.tapRipple = null;
      else {
        const k = this.tapRipple.t / 0.55;
        ctx.strokeStyle = `rgba(248, 214, 132, ${(1 - k) * 0.9})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.tapRipple.x * tp, this.tapRipple.y * tp, 6 + k * 20, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 4. Y-sorted foreground props + 96x144 illustrated residents (with glass_wall_v occlusion guard)
    const drawList = [];
    for (const prop of foregroundProps) {
      const isBehindGlass = prop.type === 'glass_wall_v' && residentsInZone.some((npc) =>
        npc.x > prop.x - 0.5 && npc.x < prop.x + prop.w + 0.85 &&
        npc.y > prop.y - 0.3 && npc.y < prop.y + prop.h + 0.25
      );
      drawList.push({
        sortY: isBehindGlass ? prop.y * tp : (prop.y + prop.h) * tp,
        draw: () => {
          if (isBehindGlass) {
            ctx.save();
            ctx.globalAlpha = 0.72;
          }
          drawProp(ctx, prop, tp, timeSec, animState);
          if (isBehindGlass) ctx.restore();
        }
      });
    }

    this.lastRenderEntities = [];
    for (const npc of residentsInZone) {
      let spriteKey = npc.id;
      if (npc.id === 'justin') {
        if (zone.id === 'ag_dojo') spriteKey = 'justin_dojo';
        else spriteKey = zone.persona === 'justin' ? 'justin_surface' : 'justin_molong';
      }
      const pxX = npc.x * tp;
      const pxY = npc.y * tp;
      this.lastRenderEntities.push({
        id: npc.id,
        screenX: pxX - this.camX,
        screenY: pxY - this.camY
      });
      drawList.push({
        sortY: pxY,
        draw: () => this.drawResident(ctx, npc, spriteKey, pxX, pxY, tp, timeSec, state)
      });
    }

    drawList.sort((a, b) => a.sortY - b.sortY);
    for (const item of drawList) item.draw();

    // 5. Foreground depth occlusion pass (soft translucent overhang fade when Justin walks behind tall canopies/roof eaves)
    for (const ov of overhangProps) {
      const ox = ov.x * tp;
      const oy = ov.y * tp;
      const ow = ov.w * tp;
      const oh = Math.round(ov.h * tp * 0.45);
      const playerBehind = justin.zone === zone.id &&
        justin.x * tp > ox - 8 && justin.x * tp < ox + ow + 8 &&
        justin.y * tp > oy && justin.y * tp < oy + oh + 18;
      if (playerBehind) {
        ctx.save();
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.rect(ox, oy, ow, oh);
        ctx.clip();
        drawProp(ctx, ov, tp, timeSec, animState);
        ctx.restore();
      }
    }

    // Underground enclosed foreground ceiling-beam shadow framing along top & south doorway
    if (!isOutdoor) {
      ctx.fillStyle = 'rgba(8, 11, 16, 0.42)';
      ctx.fillRect(0, (zone.height - 1) * tp, mapW, 8);
      if (zone.group !== 'surface_angel_grove') {
        const ceilGrad = ctx.createLinearGradient(0, 0, 0, tp * 0.72);
        ceilGrad.addColorStop(0, 'rgba(6, 9, 14, 0.62)');
        ceilGrad.addColorStop(1, 'rgba(6, 9, 14, 0)');
        ctx.fillStyle = ceilGrad;
        ctx.fillRect(0, 0, mapW, Math.round(tp * 0.72));
      }
    }

    // 6. Soft anti-aliased ambient particles (sunlit motes, steam wisps, cryo/tank vapor, chalk, sparks)
    this.spawnAmbientParticles(zone, residentsInZone, dt, animState);
    for (const pt of this.particles) {
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = a * 0.85;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(1.4, pt.size * 0.62), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 7. Zone-specific volumetric lighting, color temperature & cast sunbeams/spotlights
    const hourFloat = state.clock.hour + state.clock.minute / 60;
    const light = getLightingState(zone.lighting, hourFloat);

    // Ambient color-temperature wash
    if (light.darkness > 0.01 || zone.lighting === 'surface_sunlight' || zone.group !== 'surface_angel_grove') {
      ctx.fillStyle = light.tint;
      ctx.fillRect(0, 0, mapW, mapH);
    }

    // Diagonal shafts in Atrium (cool artificial skylight) & Angel Grove interiors (warm California sun)
    if (light.sunbeamAlpha > 0.04 && (zone.id === 'atrium' || zone.id === 'ag_dojo' || zone.id === 'ag_office')) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const beamCol = zone.id === 'atrium'
        ? `rgba(206, 232, 255, ${(light.sunbeamAlpha * 0.28).toFixed(3)})`
        : `rgba(255, 236, 178, ${(light.sunbeamAlpha * 0.32).toFixed(3)})`;
      ctx.fillStyle = beamCol;
      for (let b = 0; b < 3; b++) {
        const bx = (3.5 + b * 3.8) * tp;
        ctx.beginPath();
        ctx.moveTo(bx, 2 * tp);
        ctx.lineTo(bx + 1.9 * tp, 2 * tp);
        ctx.lineTo(bx + 3.4 * tp, 7.6 * tp);
        ctx.lineTo(bx + 1.5 * tp, 7.6 * tp);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Localized light cones (lamps, clinical overhead spotlights, surveillance screens, fluid tanks, timers)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const prop of zone.props) {
      if (prop.type === 'wall_lamp' || prop.type === 'lamp_floor' || prop.type === 'street_lamp' || prop.type === 'skylight_floor') {
        if (light.lampAlpha <= 0.04) continue;
        const lx = (prop.x + prop.w / 2) * tp;
        const ly = (prop.y + prop.h / 2) * tp;
        const rad = prop.type === 'skylight_floor' ? tp * 5.0 : tp * 2.9;
        const grad = ctx.createRadialGradient(lx, ly, 4, lx, ly, rad);
        if (prop.type === 'skylight_floor') {
          grad.addColorStop(0, `rgba(210, 236, 255, ${(0.32 * light.lampAlpha + 0.14).toFixed(3)})`);
          grad.addColorStop(0.55, `rgba(182, 220, 250, ${(0.12 * light.lampAlpha + 0.05).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(182, 220, 250, 0)');
        } else {
          grad.addColorStop(0, `rgba(255, 212, 134, ${(0.38 * light.lampAlpha).toFixed(3)})`);
          grad.addColorStop(0.55, `rgba(255, 192, 102, ${(0.14 * light.lampAlpha).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(255, 192, 102, 0)');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(lx - rad, ly - rad, rad * 2, rad * 2);
      } else if (prop.type === 'monitor_bank' || prop.type === 'monitor_wall' || prop.type === 'operator_console' || prop.type === 'cryo_cabinet' || prop.type === 'desk_hacker' || prop.type === 'bio_scanner') {
        const lx = (prop.x + prop.w / 2) * tp;
        const ly = (prop.y + prop.h) * tp;
        const activeBoost = (prop.type === 'operator_console' && animState.isCollecting) || animState.isMonitoring ? 1.25 : 0.85;
        const rad = prop.type === 'monitor_wall' || prop.type === 'operator_console' ? tp * 2.9 : tp * 2.3;
        const grad = ctx.createRadialGradient(lx, ly, 4, lx, ly, rad);
        grad.addColorStop(0, `rgba(84, 218, 255, ${(0.24 * activeBoost).toFixed(3)})`);
        grad.addColorStop(0.55, `rgba(64, 182, 228, ${(0.08 * activeBoost).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(84, 218, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(lx - rad, ly - rad, rad * 2, rad * 2);
      } else if (prop.type === 'extraction_chair') {
        // Surgical spotlight + pulsing energy halo only while active collection is running
        const lx = (prop.x + prop.w / 2) * tp;
        const ly = (prop.y + prop.h / 2) * tp;
        const rad = tp * (animState.isCollecting ? 3.5 : 2.8);
        const pulseBoost = animState.isCollecting ? (0.34 + 0.1 * Math.sin(timeSec * 4.5)) : 0.22;
        const grad = ctx.createRadialGradient(lx, ly, 6, lx, ly, rad);
        grad.addColorStop(0, animState.isCollecting ? `rgba(128, 232, 255, ${pulseBoost.toFixed(3)})` : `rgba(208, 236, 255, ${pulseBoost.toFixed(3)})`);
        grad.addColorStop(0.52, animState.isCollecting ? 'rgba(255, 206, 118, 0.14)' : 'rgba(148, 212, 245, 0.09)');
        grad.addColorStop(1, 'rgba(148, 212, 245, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(lx - rad, ly - rad, rad * 2, rad * 2);
      } else if (prop.type === 'storage_tanks') {
        // Warm golden-amber + cyan bioluminescent glow scaled by live essence level
        const lx = (prop.x + prop.w / 2) * tp;
        const ly = (prop.y + prop.h / 2) * tp;
        const rad = tp * 2.4;
        const lvlBoost = 0.72 + animState.essenceRatio * 0.45 + (animState.isCollecting ? 0.18 : 0);
        const grad = ctx.createRadialGradient(lx, ly, 4, lx, ly, rad);
        grad.addColorStop(0, `rgba(255, 214, 118, ${(0.24 * lvlBoost).toFixed(3)})`);
        grad.addColorStop(0.55, `rgba(110, 224, 255, ${(0.1 * lvlBoost).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(110, 224, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(lx - rad, ly - rad, rad * 2, rad * 2);
      } else if (prop.type === 'wall_timer') {
        const lx = (prop.x + prop.w / 2) * tp;
        const ly = (prop.y + prop.h / 2) * tp;
        const rad = tp * (animState.isTraining ? 2.2 : 1.5);
        const grad = ctx.createRadialGradient(lx, ly, 2, lx, ly, rad);
        grad.addColorStop(0, animState.isTraining ? 'rgba(255, 92, 74, 0.28)' : 'rgba(255, 92, 74, 0.09)');
        grad.addColorStop(1, 'rgba(255, 92, 74, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(lx - rad, ly - rad, rad * 2, rad * 2);
      } else if ((prop.type === 'desk_wood' || prop.type === 'desk_exec') && (zone.id === 'library_corner' || zone.id === 'study')) {
        // Warm green-gold banker's desk lamp pool
        const lx = (prop.x + prop.w * 0.44) * tp;
        const ly = (prop.y + prop.h * 0.45) * tp;
        const rad = tp * 2.4;
        const grad = ctx.createRadialGradient(lx, ly, 4, lx, ly, rad);
        grad.addColorStop(0, 'rgba(255, 216, 132, 0.30)');
        grad.addColorStop(1, 'rgba(255, 216, 132, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(lx - rad, ly - rad, rad * 2, rad * 2);
      } else if (prop.type.startsWith('cell_zone_')) {
        // Oppressive cold overhead containment spotlight centered on each cell
        const lx = (prop.x + prop.w / 2) * tp;
        const ly = (prop.y + prop.h / 2) * tp;
        const rad = tp * 2.9;
        const cellRGB = prop.type === 'cell_zone_dennis' ? '92, 222, 255'
          : prop.type === 'cell_zone_nolan' ? '255, 168, 96'
          : prop.type === 'cell_zone_jason' ? '235, 172, 168'
          : '176, 198, 248';
        const grad = ctx.createRadialGradient(lx, ly, 6, lx, ly, rad);
        grad.addColorStop(0, `rgba(${cellRGB}, 0.20)`);
        grad.addColorStop(1, `rgba(${cellRGB}, 0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(lx - rad, ly - rad, rad * 2, rad * 2);
      }
    }

    // Stark overhead industrial downlights in Containment Corridor & Training Hall
    if (zone.id === 'containment') {
      for (const cy of [4.2, 8.6]) {
        const lx = 9 * tp; const ly = cy * tp; const rad = tp * 2.5;
        const grad = ctx.createRadialGradient(lx, ly, 4, lx, ly, rad);
        grad.addColorStop(0, 'rgba(186, 226, 255, 0.22)');
        grad.addColorStop(1, 'rgba(186, 226, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(lx - rad, ly - rad, rad * 2, rad * 2);
      }
    } else if (zone.id === 'training_ground') {
      for (const cx of [6.0, 9.5]) {
        const lx = cx * tp; const ly = 6.8 * tp; const rad = tp * 3.1;
        const grad = ctx.createRadialGradient(lx, ly, 6, lx, ly, rad);
        grad.addColorStop(0, 'rgba(196, 228, 252, 0.24)');
        grad.addColorStop(0.55, 'rgba(160, 200, 232, 0.08)');
        grad.addColorStop(1, 'rgba(160, 200, 232, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(lx - rad, ly - rad, rad * 2, rad * 2);
      }
    }
    ctx.restore();

    // Oppressive moody edge vignette inside underground facility (Containment Layer deeper & colder than Living Layer!)
    if (zone.group !== 'surface_angel_grove') {
      const isDeep = zone.group === 'facility_containment';
      const innerR = isDeep ? mapW * 0.21 : mapW * 0.26;
      const outerA = zone.id === 'study' ? 0.56 : (isDeep ? 0.50 : 0.36);
      const vig = ctx.createRadialGradient(mapW / 2, mapH / 2, innerR, mapW / 2, mapH / 2, mapW * 0.66);
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, isDeep ? `rgba(4, 9, 18, ${outerA})` : `rgba(8, 10, 16, ${outerA})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, mapW, mapH);
    }

    // 8. Viewport-clamped, anti-overlap overhead parchment bubbles above lighting
    const placedBubbleRects = [];
    const sprW = Math.round(tp * 1.06);
    const sprH = Math.round(sprW * (SPRITE_H / SPRITE_W));
    const charRects = residentsInZone.map((r) => ({
      id: r.id,
      x: r.x * tp - sprW * 0.40,
      y: r.y * tp - sprH + tp * 0.22,
      w: sprW * 0.80,
      h: sprH + 18
    }));
    const sortedBubbles = [...residentsInZone].sort((a, b) => a.y - b.y);
    for (const npc of sortedBubbles) {
      this.drawBubble(ctx, npc, npc.x * tp, npc.y * tp, tp, placedBubbleRects, charRects);
    }

    ctx.restore();
  }

  drawOutdoorSkyBackdrop(ctx, mapW, tp, timeSec) {
    // 1. Continuous panoramic California coastal sky gradient (extends above row 0 behind HUD)
    const skyTop = -tp * 3;
    const skyBot = tp * 1.58;
    const sg = ctx.createLinearGradient(0, skyTop, 0, skyBot);
    sg.addColorStop(0, '#3a84cc');
    sg.addColorStop(0.58, '#5ea4e0');
    sg.addColorStop(0.82, '#8ac8f2');
    sg.addColorStop(1, '#c7eafc');
    ctx.fillStyle = sg;
    ctx.fillRect(-tp, skyTop, mapW + tp * 2, skyBot - skyTop);

    // 2. Varied multi-scale soft cumulus clouds drifting slowly across the sky
    const drawCloudBank = (baseX, cy, scale) => {
      const drift = ((baseX + timeSec * (2.2 * scale)) % (mapW + tp * 4)) - tp * 2;
      const puffs = [
        [-22, 5, 13], [-8, -2, 17], [9, -4, 19], [25, 3, 14], [4, 7, 15]
      ];
      for (const [ox, oy, r] of puffs) {
        const px = drift + ox * scale;
        const py = cy + oy * scale;
        const rad = r * scale;
        const cg = ctx.createRadialGradient(px - rad * 0.2, py - rad * 0.3, rad * 0.1, px, py, rad);
        cg.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
        cg.addColorStop(0.62, 'rgba(244, 250, 255, 0.80)');
        cg.addColorStop(1, 'rgba(215, 238, 255, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    drawCloudBank(mapW * 0.18, tp * 0.52, 1.05);
    drawCloudBank(mapW * 0.48, tp * 0.36, 0.78);
    drawCloudBank(mapW * 0.74, tp * 0.62, 1.18);
    drawCloudBank(mapW * 0.96, tp * 0.42, 0.85);

    // 3. Sweeping distant misty foothills (two atmospheric depth layers)
    ctx.fillStyle = '#89be9a';
    ctx.beginPath();
    ctx.moveTo(-tp, tp * 1.56);
    ctx.quadraticCurveTo(mapW * 0.16, tp * 1.06, mapW * 0.36, tp * 1.36);
    ctx.quadraticCurveTo(mapW * 0.58, tp * 1.02, mapW * 0.82, tp * 1.32);
    ctx.quadraticCurveTo(mapW * 0.96, tp * 1.14, mapW + tp, tp * 1.40);
    ctx.lineTo(mapW + tp, tp * 1.70);
    ctx.lineTo(-tp, tp * 1.70);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#6da876';
    ctx.beginPath();
    ctx.moveTo(-tp, tp * 1.62);
    ctx.quadraticCurveTo(mapW * 0.22, tp * 1.24, mapW * 0.46, tp * 1.46);
    ctx.quadraticCurveTo(mapW * 0.72, tp * 1.18, mapW + tp, tp * 1.48);
    ctx.lineTo(mapW + tp, tp * 1.75);
    ctx.lineTo(-tp, tp * 1.75);
    ctx.closePath();
    ctx.fill();

    // 4. Continuous lush rounded park hedge treeline
    const hedgeY = tp * 1.56;
    const hedgeGrad = ctx.createLinearGradient(0, tp * 1.28, 0, tp * 2.02);
    hedgeGrad.addColorStop(0, '#5ca550');
    hedgeGrad.addColorStop(0.55, '#3b7b37');
    hedgeGrad.addColorStop(1, '#275426');
    ctx.fillStyle = hedgeGrad;
    let hx = -10;
    let idx = 0;
    while (hx < mapW + 24) {
      const hr = tp * (0.21 + ((idx * 37) % 5) * 0.018);
      const hy = hedgeY - ((idx * 17) % 3) * 2;
      ctx.beginPath();
      ctx.arc(hx, hy, hr, 0, Math.PI * 2);
      ctx.fill();
      hx += tp * 0.27;
      idx++;
    }
    ctx.fillRect(-tp, hedgeY, mapW + tp * 2, tp * 0.48);

    // Sunlit crown highlights along top of hedge
    ctx.fillStyle = 'rgba(170, 232, 118, 0.36)';
    hx = -4;
    idx = 0;
    while (hx < mapW + 24) {
      const hr = tp * (0.10 + ((idx * 23) % 4) * 0.014);
      ctx.beginPath();
      ctx.arc(hx, hedgeY - tp * 0.11, hr, 0, Math.PI * 2);
      ctx.fill();
      hx += tp * 0.29;
      idx++;
    }

    // 5. Continuous crisp painted white garden picket fence with soft grass shadow
    const fenceBase = tp * 2.0;
    ctx.fillStyle = 'rgba(20, 44, 18, 0.30)';
    ctx.fillRect(-tp, fenceBase - 4, mapW + tp * 2, 7);

    // Horizontal rails
    ctx.fillStyle = '#e7dec9';
    ctx.fillRect(-tp, fenceBase - tp * 0.21, mapW + tp * 2, 3.2);
    ctx.fillRect(-tp, fenceBase - tp * 0.10, mapW + tp * 2, 2.8);

    // Individual rounded pickets
    const step = Math.round(tp * 0.25);
    for (let fx = 4; fx < mapW; fx += step) {
      roundRectPath(ctx, fx, fenceBase - tp * 0.29, 5.2, tp * 0.28, 2);
      ctx.fillStyle = '#faf5e8';
      ctx.fill();
      ctx.strokeStyle = '#9c9079';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
  }

  drawDiegeticExitSign(ctx, zone, ex, exX, exY, tp, pulse) {
    const isSurface = zone.group === 'surface_angel_grove';
    const fontSize = Math.max(10, Math.round(tp * 0.21));
    ctx.font = `800 ${fontSize}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
    const label = ex.label;
    const textW = Math.ceil(ctx.measureText(label).width);

    if (isSurface) {
      // Smooth hand-painted wooden signpost on rounded timber post
      const boardW = Math.max(58, textW + 22);
      const boardH = 22;
      const bx = exX - boardW / 2;
      const by = exY - 15;

      // Soft warm radial sunlight glow on stepping tile beneath signpost
      const glow = ctx.createRadialGradient(exX, exY + 8, 2, exX, exY + 8, tp * 0.48);
      glow.addColorStop(0, ex.crossDomain
        ? `rgba(235, 192, 92, ${0.28 + pulse * 0.14})`
        : `rgba(255, 245, 205, ${0.26 + pulse * 0.14})`);
      glow.addColorStop(1, 'rgba(255, 245, 205, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(exX, exY + 8, tp * 0.48, 0, Math.PI * 2);
      ctx.fill();

      // Soft elliptical cast ground shadow
      ctx.fillStyle = 'rgba(18, 38, 20, 0.30)';
      ctx.beginPath();
      ctx.ellipse(exX + 1, exY + 14, 12, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Smooth cylindrical timber post
      const postG = ctx.createLinearGradient(exX - 3, 0, exX + 3, 0);
      postG.addColorStop(0, '#4f2d14');
      postG.addColorStop(0.45, '#915c31');
      postG.addColorStop(1, '#4c2b12');
      roundRectPath(ctx, exX - 3, by + boardH - 3, 6, 15, 2);
      ctx.fillStyle = postG;
      ctx.fill();
      ctx.strokeStyle = '#291509';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Soft drop shadow behind wooden sign board
      roundRectPath(ctx, bx + 1.5, by + 2.5, boardW, boardH, 5.5);
      ctx.fillStyle = 'rgba(20, 14, 8, 0.28)';
      ctx.fill();

      // Outer carved timber or slate-iron frame
      const frameG = ctx.createLinearGradient(0, by, 0, by + boardH);
      if (ex.crossDomain) {
        frameG.addColorStop(0, '#6a788d');
        frameG.addColorStop(1, '#3b4452');
      } else {
        frameG.addColorStop(0, '#cc9254');
        frameG.addColorStop(1, '#8c592b');
      }
      roundRectPath(ctx, bx, by, boardW, boardH, 5.5);
      ctx.fillStyle = frameG;
      ctx.fill();
      ctx.strokeStyle = '#26140a';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Inner painted parchment / brushed slate panel
      const innerG = ctx.createLinearGradient(0, by + 2.5, 0, by + boardH - 2.5);
      if (ex.crossDomain) {
        innerG.addColorStop(0, '#333b48');
        innerG.addColorStop(1, '#232933');
      } else {
        innerG.addColorStop(0, '#fcf3dc');
        innerG.addColorStop(1, '#edd8ae');
      }
      roundRectPath(ctx, bx + 2.5, by + 2.5, boardW - 5, boardH - 5, 3.5);
      ctx.fillStyle = innerG;
      ctx.fill();

      // Tiny corner rivets tucked into outer wooden frame corners (never crowd label text)
      ctx.fillStyle = ex.crossDomain ? '#f0ca6e' : '#5e3618';
      for (const [rx, ry] of [
        [bx + 3.8, by + 3.8], [bx + boardW - 3.8, by + 3.8],
        [bx + 3.8, by + boardH - 3.8], [bx + boardW - 3.8, by + boardH - 3.8]
      ]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 0.95, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crisp anti-aliased signboard text
      ctx.fillStyle = ex.crossDomain ? '#f8e2a4' : '#301c0e';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, exX, by + boardH / 2 + 0.5);
      ctx.textAlign = 'left';
    } else {
      // Underground Facility: smooth brushed-steel doorway threshold plate & riveted metal plaque
      const matW = tp - 6;
      const matH = tp - 10;
      const mx = ex.x * tp + 3;
      const my = ex.y * tp + 5;
      roundRectPath(ctx, mx, my, matW, matH, 5);
      ctx.fillStyle = ex.crossDomain ? '#473a22' : '#2d3745';
      ctx.fill();
      ctx.strokeStyle = '#171d25';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Pulsing recessed indicator light strip
      roundRectPath(ctx, mx + 5, my + 4, matW - 10, 3.2, 1.6);
      ctx.fillStyle = ex.crossDomain
        ? `rgba(245, 200, 92, ${0.58 + pulse * 0.36})`
        : `rgba(170, 206, 238, ${0.38 + pulse * 0.34})`;
      ctx.fill();

      // Smooth riveted plaque
      const pw = Math.max(48, textW + 14);
      const ph = 19;
      const px0 = exX - pw / 2;
      const py0 = exY - 6;
      roundRectPath(ctx, px0, py0, pw, ph, 4.5);
      const pg = ctx.createLinearGradient(0, py0, 0, py0 + ph);
      if (ex.crossDomain) {
        pg.addColorStop(0, '#735a2b');
        pg.addColorStop(1, '#4c3a19');
      } else {
        pg.addColorStop(0, '#465466');
        pg.addColorStop(1, '#2f3a48');
      }
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.strokeStyle = '#161b22';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = ex.crossDomain ? '#f7d57e' : '#e8f0f9';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, exX, py0 + ph / 2 + 0.5);
      ctx.textAlign = 'left';
    }
  }

  drawResident(ctx, npc, spriteKey, pxX, pxY, tp, timeSec, state) {
    const sheet = this.sprites[spriteKey] || this.sprites.justin_molong;
    const dirSet = sheet[npc.dir || 'down'] || sheet.down;

    const seed = (npc.id.charCodeAt(0) * 1.73 + npc.id.charCodeAt(npc.id.length - 1) * 0.91);
    let sprite;
    if (npc.moving) {
      const walkIdx = Math.floor(timeSec * 8.5) % 4;
      sprite = dirSet.walk[walkIdx];
    } else if (!npc.sleeping && ((timeSec + seed) % 4.3) > 4.12 && dirSet.idle[2]) {
      sprite = dirSet.idle[2];
    } else {
      const idleIdx = Math.floor(timeSec * 1.5 + seed) % 2;
      sprite = dirSet.idle[idleIdx];
    }

    // Smooth high-res downscaling from 96x144 illustrated sprite canvas (~1:1.8 head-to-body ratio)
    const sw = Math.round(tp * 1.06);
    const sh = Math.round(sw * (SPRITE_H / SPRITE_W));
    const drawX = Math.round(pxX - sw / 2);
    const drawY = Math.round(pxY - sh + tp * 0.22);

    // Soft feathered painterly elliptical ground shadow
    ctx.save();
    ctx.translate(pxX, pxY + tp * 0.14);
    ctx.scale(1, 0.40);
    const shRad = tp * 0.44;
    const shGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, shRad);
    shGrad.addColorStop(0, 'rgba(10, 14, 18, 0.48)');
    shGrad.addColorStop(0.6, 'rgba(10, 14, 18, 0.26)');
    shGrad.addColorStop(1, 'rgba(10, 14, 18, 0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.arc(0, 0, shRad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Soft golden selection halo under player-controlled Justin
    if (npc.id === 'justin' && state.controlMode === 'control') {
      ctx.strokeStyle = 'rgba(255, 226, 142, 0.38)';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.ellipse(pxX, pxY + tp * 0.15, tp * 0.45, tp * 0.18, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(248, 210, 108, 0.92)';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.ellipse(pxX, pxY + tp * 0.15, tp * 0.45, tp * 0.18, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const sleepShift = npc.sleeping ? 3 : 0;
    ctx.drawImage(sprite, drawX, drawY + sleepShift, sw, sh);

    // Smooth rounded timber pill nameplate below feet
    const displayName = npc.id === 'justin'
      ? (state.currentPersona === 'justin' ? 'Justin' : '墨龙')
      : npc.shortName;
    ctx.font = `800 ${Math.max(9.5, Math.round(tp * 0.20))}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
    const nw = Math.ceil(ctx.measureText(displayName).width + 11);
    const nh = 15;
    const nx = pxX - nw / 2;
    const ny = pxY + tp * 0.22;

    roundRectPath(ctx, nx + 0.8, ny + 1.5, nw, nh, 7);
    ctx.fillStyle = 'rgba(12, 10, 8, 0.36)';
    ctx.fill();

    const ng = ctx.createLinearGradient(0, ny, 0, ny + nh);
    if (npc.id === 'justin') {
      ng.addColorStop(0, '#623f20');
      ng.addColorStop(1, '#3d2511');
    } else {
      ng.addColorStop(0, '#2e3645');
      ng.addColorStop(1, '#1b202a');
    }
    roundRectPath(ctx, nx, ny, nw, nh, 7);
    ctx.fillStyle = ng;
    ctx.fill();
    ctx.strokeStyle = npc.id === 'justin' ? '#c99754' : '#161921';
    ctx.lineWidth = 1.15;
    ctx.stroke();

    ctx.fillStyle = npc.id === 'justin' ? '#fce6b0' : '#f4ebda';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(displayName, pxX, ny + nh / 2 + 0.4);
    ctx.textAlign = 'left';
  }

  drawBubble(ctx, npc, pxX, pxY, tp, placedRects = [], charRects = []) {
    const label = npc.chatBubble
      ? `💬 ${npc.chatBubble}`
      : (npc.activityIcon ? `${npc.activityIcon} ${npc.activity}` : npc.activity);
    if (!label) return;

    const maxLen = npc.chatBubble ? 16 : 10;
    const shortText = label.length > maxLen ? label.slice(0, maxLen - 1) + '…' : label;
    const fontSize = Math.max(9.5, Math.round(tp * 0.195));
    ctx.font = `700 ${fontSize}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
    const padX = 7.5;
    const tw = Math.ceil(ctx.measureText(shortText).width + padX * 2 + 5);
    const bh = 20;
    const sw = Math.round(tp * 1.06);
    const sh = Math.round(sw * (SPRITE_H / SPRITE_W));

    const minX = this.camX + 8;
    const maxX = Math.max(minX, this.camX + this.viewW - tw - 8);
    let bx = Math.max(minX, Math.min(maxX, Math.round(pxX - tw / 2)));
    let by = Math.round(pxY - sh - 12);

    const overlaps = (ax, ay, aw, ah, b) => (
      ax < b.x + b.w + 3 && ax + aw + 3 > b.x && ay < b.y + b.h + 2 && ay + ah + 2 > b.y
    );
    const minY = this.camY + 58;
    for (let attempt = 0; attempt < 3; attempt++) {
      const hitBubble = placedRects.some((r) => overlaps(bx, by, tw, bh, r));
      const hitOtherChar = charRects.some((r) => r.id !== npc.id && overlaps(bx, by, tw, bh, r));
      if (!hitBubble && !hitOtherChar) break;
      const nextY = by - (bh + 4);
      if (nextY >= minY) {
        by = nextY;
      } else {
        // If near top HUD bar, nudge horizontally away from screen center overlap
        bx = bx + tw * 0.5 < this.camX + this.viewW * 0.5
          ? Math.max(minX, bx - 12)
          : Math.min(maxX, bx + 12);
        break;
      }
    }
    by = Math.max(minY, by);
    placedRects.push({ x: bx, y: by, w: tw, h: bh });

    // Soft feathered drop shadow behind bubble
    roundRectPath(ctx, bx + 1.2, by + 2, tw, bh, 7);
    ctx.fillStyle = 'rgba(14, 12, 10, 0.24)';
    ctx.fill();

    // Smooth storybook parchment fill gradient
    const bg = ctx.createLinearGradient(0, by, 0, by + bh);
    if (npc.chatBubble) {
      bg.addColorStop(0, '#fffdf4');
      bg.addColorStop(1, '#f9ebd0');
    } else if (npc.sleeping) {
      bg.addColorStop(0, '#ebf0f7');
      bg.addColorStop(1, '#d5e0ee');
    } else {
      bg.addColorStop(0, '#fdf5e4');
      bg.addColorStop(1, '#f0deb9');
    }

    roundRectPath(ctx, bx, by, tw, bh, 7);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = '#6c4423';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Subtle inner parchment top sheen
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
    ctx.lineWidth = 0.9;
    roundRectPath(ctx, bx + 1.1, by + 1.1, tw - 2.2, bh - 2.2, 6);
    ctx.stroke();

    // Smooth triangular pointer tail clamped cleanly to bubble bottom edge
    const tailX = Math.max(bx + 9, Math.min(bx + tw - 9, pxX));
    const tailFill = npc.chatBubble ? '#f9ebd0' : (npc.sleeping ? '#d5e0ee' : '#f0deb9');
    ctx.beginPath();
    ctx.moveTo(tailX - 4.2, by + bh - 0.5);
    ctx.lineTo(tailX, by + bh + 4.8);
    ctx.lineTo(tailX + 4.2, by + bh - 0.5);
    ctx.closePath();
    ctx.fillStyle = tailFill;
    ctx.fill();
    ctx.strokeStyle = '#6c4423';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(tailX - 4.2, by + bh);
    ctx.lineTo(tailX, by + bh + 4.8);
    ctx.lineTo(tailX + 4.2, by + bh);
    ctx.stroke();

    // Rounded vertical category accent pill on left edge
    const stripeCol = npc.chatBubble ? '#d99b38'
      : npc.sleeping ? '#637ea6'
      : (npc.activity.includes('训') || npc.activity.includes('沙袋') || npc.activity.includes('纪律')) ? '#b8423c'
      : (npc.activity.includes('监控') || npc.activity.includes('实验')) ? '#3c8ea8'
      : '#5e914d';
    roundRectPath(ctx, bx + 3, by + 3.5, 3, bh - 7, 1.5);
    ctx.fillStyle = stripeCol;
    ctx.fill();

    // Critical tension circular indicator dot
    if (npc.tension >= 85 && npc.id !== 'justin') {
      ctx.fillStyle = '#d94848';
      ctx.beginPath();
      ctx.arc(bx + tw - 5.5, by + 5.5, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#2c1b10';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(shortText, bx + tw / 2 + 2, by + bh / 2 + 0.5);
    ctx.textAlign = 'left';
  }
}
