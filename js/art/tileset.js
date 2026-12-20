// High-Resolution Smooth Hand-Drawn 2D Tileset (64x64 tiles) & Painterly Architectural Props
// Smooth anti-aliased curves, soft gradients, subtle brushwork, rich botanical & roof-tile textures.

import { PALETTE } from './palette.js';

export const TILE_SIZE = 64;

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return { c, ctx };
}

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

function fillRoundRect(ctx, x, y, w, h, r, fill, stroke = null, lw = 1) {
  roundRectPath(ctx, x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

export function tileVariantIndex(tx, ty, count = 8) {
  const n = Math.abs((tx * 73856093) ^ (ty * 19349663));
  return n % count;
}

/**
 * Pre-render 64x64 smooth painterly multi-variant floor tiles and architectural walls
 */
export function buildTileset() {
  const tiles = {};

  // 1. Atrium Warm Hand-Cut Flagstones (4 variants, 64x64)
  tiles.stone_warm = [0, 1, 2, 3].map((v) => {
    const { c, ctx } = makeCanvas(64, 64);
    ctx.fillStyle = '#5b5248';
    ctx.fillRect(0, 0, 64, 64);
    const stones = [
      [2, 2, 28, 28], [32, 2, 30, 28],
      [2, 32, 34, 30], [38, 32, 24, 30]
    ];
    const tints = ['#948675', '#8c7e6e', '#9b8d7c', '#857768'];
    stones.forEach(([sx, sy, sw, sh], i) => {
      const grad = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh);
      grad.addColorStop(0, '#aba08e');
      grad.addColorStop(0.25, tints[(i + v) % 4]);
      grad.addColorStop(1, '#706559');
      fillRoundRect(ctx, sx, sy, sw, sh, 4, grad, 'rgba(42,35,28,0.4)', 1);
    });
    // Subtle mineral grain flecks
    ctx.fillStyle = 'rgba(255,248,232,0.14)';
    ctx.beginPath(); ctx.arc(14 + v * 5, 16, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(40,32,26,0.12)';
    ctx.beginPath(); ctx.arc(46 - v * 4, 48, 2.5, 0, Math.PI * 2); ctx.fill();
    return c;
  });

  // 2. Facility Warm Brushed Timber Planks (4 variants, 64x64)
  tiles.wood_warm = [0, 1, 2, 3].map((v) => {
    const { c, ctx } = makeCanvas(64, 64);
    ctx.fillStyle = '#4e311d';
    ctx.fillRect(0, 0, 64, 64);
    for (let row = 0; row < 4; row++) {
      const y = row * 16;
      const g = ctx.createLinearGradient(0, y, 0, y + 15);
      g.addColorStop(0, (row + v) % 2 === 0 ? '#a37146' : '#96653d');
      g.addColorStop(0.5, (row + v) % 2 === 0 ? '#8a5b36' : '#7f5230');
      g.addColorStop(1, '#684124');
      ctx.fillStyle = g;
      ctx.fillRect(0, y + 0.5, 64, 14.5);
      // Soft woodgrain wave
      ctx.strokeStyle = 'rgba(255, 224, 180, 0.14)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, y + 6 + (row % 2));
      ctx.bezierCurveTo(20, y + 4, 42, y + 10, 64, y + 7);
      ctx.stroke();
      // Plank end seam + subtle brass peg
      const seam = ((row * 19 + v * 13 + 10) % 52) + 6;
      ctx.fillStyle = 'rgba(42,24,12,0.65)';
      ctx.fillRect(seam, y, 1.5, 15);
      ctx.fillStyle = 'rgba(42,24,12,0.45)';
      ctx.beginPath(); ctx.arc(seam + 5, y + 7.5, 1.3, 0, Math.PI * 2); ctx.fill();
    }
    return c;
  });

  // 3. Dark Walnut Planks (Library / Deep Study)
  tiles.wood_dark = [0, 1, 2, 3].map((v) => {
    const { c, ctx } = makeCanvas(64, 64);
    ctx.fillStyle = '#24160e';
    ctx.fillRect(0, 0, 64, 64);
    for (let row = 0; row < 4; row++) {
      const y = row * 16;
      const g = ctx.createLinearGradient(0, y, 0, y + 15);
      g.addColorStop(0, (row + v) % 2 === 0 ? '#65442e' : '#5b3c28');
      g.addColorStop(0.6, '#482e1e');
      g.addColorStop(1, '#332014');
      ctx.fillStyle = g;
      ctx.fillRect(0, y + 0.5, 64, 14.5);
      ctx.strokeStyle = 'rgba(210, 160, 118, 0.12)';
      ctx.beginPath();
      ctx.moveTo(0, y + 7);
      ctx.bezierCurveTo(22, y + 5, 44, y + 10, 64, y + 6);
      ctx.stroke();
      const seam = ((row * 23 + v * 11 + 8) % 50) + 7;
      ctx.fillStyle = 'rgba(24,13,8,0.75)';
      ctx.fillRect(seam, y, 1.5, 15);
    }
    return c;
  });

  // 4. Sunlit Honey-Oak Dojo Planks (Angel Grove Dojo)
  tiles.wood_dojo = [0, 1, 2, 3].map((v) => {
    const { c, ctx } = makeCanvas(64, 64);
    ctx.fillStyle = '#7e5528';
    ctx.fillRect(0, 0, 64, 64);
    for (let row = 0; row < 4; row++) {
      const y = row * 16;
      const g = ctx.createLinearGradient(0, y, 0, y + 15);
      g.addColorStop(0, (row + v) % 2 === 0 ? '#e3b472' : '#d8a664');
      g.addColorStop(0.5, (row + v) % 2 === 0 ? '#c7904e' : '#bc8545');
      g.addColorStop(1, '#9b6a34');
      ctx.fillStyle = g;
      ctx.fillRect(0, y + 0.5, 64, 14.5);
      ctx.strokeStyle = 'rgba(255, 244, 212, 0.22)';
      ctx.beginPath();
      ctx.moveTo(0, y + 5);
      ctx.bezierCurveTo(24, y + 8, 40, y + 4, 64, y + 7);
      ctx.stroke();
      const seam = ((row * 17 + v * 15 + 6) % 50) + 6;
      ctx.fillStyle = 'rgba(92,58,24,0.55)';
      ctx.fillRect(seam, y, 1.4, 15);
    }
    return c;
  });

  // 5. Kitchen Warm Glazed Checkered Tile
  tiles.tile_check = [0, 1, 2, 3].map((v) => {
    const { c, ctx } = makeCanvas(64, 64);
    ctx.fillStyle = '#63594d';
    ctx.fillRect(0, 0, 64, 64);
    const drawQuad = (qx, qy, light) => {
      const g = ctx.createLinearGradient(qx, qy, qx + 30, qy + 30);
      if (light) {
        g.addColorStop(0, '#f2ead7');
        g.addColorStop(1, '#cfc2a8');
      } else {
        g.addColorStop(0, '#968b7c');
        g.addColorStop(1, '#73695c');
      }
      fillRoundRect(ctx, qx + 1, qy + 1, 30, 30, 3, g);
      if (v % 2 === 0 && light) {
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(qx + 4, qy + 4, 12, 3);
      }
    };
    drawQuad(0, 0, true); drawQuad(32, 0, false);
    drawQuad(0, 32, false); drawQuad(32, 32, true);
    return c;
  });

  // 6. Containment Cold Industrial Concrete & Brushed Steel Decking (noticeably colder/darker than Living Layer)
  tiles.stone_slate = [0, 1, 2, 3].map((v) => {
    const { c, ctx } = makeCanvas(64, 64);
    ctx.fillStyle = '#141a22';
    ctx.fillRect(0, 0, 64, 64);
    const g = ctx.createLinearGradient(0, 0, 64, 64);
    g.addColorStop(0, v % 2 === 0 ? '#364352' : '#323f4d');
    g.addColorStop(0.55, '#293340');
    g.addColorStop(1, '#202833');
    fillRoundRect(ctx, 1.5, 1.5, 61, 61, 3, g, 'rgba(120,148,178,0.18)', 1);

    // Recessed floor panel seam & subtle concrete texture grain
    ctx.strokeStyle = 'rgba(14, 20, 28, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(5.5, 5.5, 53, 53);

    // Machined corner anchor bolts
    for (const [rx, ry] of [[9, 9], [55, 9], [9, 55], [55, 55]]) {
      ctx.fillStyle = '#181f28';
      ctx.beginPath(); ctx.arc(rx, ry, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#62768c';
      ctx.beginPath(); ctx.arc(rx - 0.5, ry - 0.5, 1.0, 0, Math.PI * 2); ctx.fill();
    }

    // Subtle overhead cold light reflection sheen + occasional boot scuff
    const sheen = ctx.createLinearGradient(0, 8, 64, 48);
    sheen.addColorStop(0, 'rgba(176, 214, 245, 0)');
    sheen.addColorStop(0.5, v % 2 === 0 ? 'rgba(176, 214, 245, 0.08)' : 'rgba(176, 214, 245, 0.04)');
    sheen.addColorStop(1, 'rgba(176, 214, 245, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(3, 3, 58, 58);

    if (v === 2) {
      ctx.strokeStyle = 'rgba(18, 22, 28, 0.35)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(18, 36); ctx.quadraticCurveTo(30, 32, 42, 41); ctx.stroke();
    }
    return c;
  });

  // 7. Lab & Collection Bay Sterile Epoxy-Ceramic Sealed Tiles (glossy cold reflections)
  tiles.tile_lab = [0, 1, 2, 3].map((v) => {
    const { c, ctx } = makeCanvas(64, 64);
    ctx.fillStyle = '#222f3c';
    ctx.fillRect(0, 0, 64, 64);
    for (let cy = 0; cy < 2; cy++) {
      for (let cx = 0; cx < 2; cx++) {
        const g = ctx.createLinearGradient(cx * 32, cy * 32, cx * 32 + 30, cy * 32 + 30);
        g.addColorStop(0, (cx + cy + v) % 2 === 0 ? '#576f82' : '#4f6678');
        g.addColorStop(0.55, '#435869');
        g.addColorStop(1, '#364857');
        fillRoundRect(ctx, cx * 32 + 1.2, cy * 32 + 1.2, 29.6, 29.6, 2.5, g, 'rgba(165,205,232,0.14)', 0.8);
        // Glossy cleanroom specular streak
        if ((cx + cy + v) % 3 === 0) {
          ctx.fillStyle = 'rgba(210, 240, 255, 0.12)';
          ctx.beginPath();
          ctx.moveTo(cx * 32 + 4, cy * 32 + 12);
          ctx.lineTo(cx * 32 + 14, cy * 32 + 4);
          ctx.lineTo(cx * 32 + 21, cy * 32 + 4);
          ctx.lineTo(cx * 32 + 4, cy * 32 + 20);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    return c;
  });

  // 8. Angel Grove Painterly Meadow Grass (8 seamless organic variants with zero grid stepping!)
  tiles.grass_town = [0, 1, 2, 3, 4, 5, 6, 7].map((v) => {
    const { c, ctx } = makeCanvas(64, 64);
    // Uniform edge-matched meadow green base so neighboring tiles blend seamlessly
    ctx.fillStyle = '#5ca148';
    ctx.fillRect(0, 0, 64, 64);

    // Soft interior painterly sunlit / shaded dapple (fades fully to 0 before tile edges)
    const lx = 24 + (v % 3) * 8;
    const ly = 24 + Math.floor(v / 3) * 7;
    const blob1 = ctx.createRadialGradient(lx, ly, 2, lx, ly, 22);
    blob1.addColorStop(0, v % 2 === 0 ? 'rgba(138, 206, 98, 0.24)' : 'rgba(122, 194, 88, 0.18)');
    blob1.addColorStop(1, 'rgba(138, 206, 98, 0)');
    ctx.fillStyle = blob1;
    ctx.fillRect(0, 0, 64, 64);

    const dx = 40 - (v % 3) * 7;
    const dy = 40 - (v % 2) * 8;
    const blob2 = ctx.createRadialGradient(dx, dy, 2, dx, dy, 19);
    blob2.addColorStop(0, 'rgba(46, 98, 36, 0.16)');
    blob2.addColorStop(1, 'rgba(46, 98, 36, 0)');
    ctx.fillStyle = blob2;
    ctx.fillRect(0, 0, 64, 64);

    // Delicate hand-drawn curved grass blade clusters
    const count = v % 2 === 0 ? 5 : 4;
    for (let i = 0; i < count; i++) {
      const gx = ((v * 17 + i * 23 + 9) % 48) + 8;
      const gy = ((v * 13 + i * 19 + 11) % 44) + 12;
      // Soft tiny root shadow
      ctx.fillStyle = 'rgba(34, 72, 28, 0.32)';
      ctx.beginPath(); ctx.ellipse(gx, gy + 1, 5, 2, 0, 0, Math.PI * 2); ctx.fill();
      // 3 curved blades
      ctx.lineCap = 'round';
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#3f7c33';
      ctx.beginPath(); ctx.moveTo(gx - 2, gy); ctx.quadraticCurveTo(gx - 5, gy - 5, gx - 4, gy - 7); ctx.stroke();
      ctx.strokeStyle = '#87cd66';
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx, gy - 6, gx + 1, gy - 9); ctx.stroke();
      ctx.strokeStyle = '#6db852';
      ctx.beginPath(); ctx.moveTo(gx + 2, gy); ctx.quadraticCurveTo(gx + 5, gy - 4, gx + 5, gy - 6); ctx.stroke();
    }

    // Multi-petal wildflowers & clover patches on half the variants
    const drawFlower = (fx, fy, petalCol, centerCol) => {
      ctx.fillStyle = 'rgba(32, 68, 26, 0.35)';
      ctx.beginPath(); ctx.ellipse(fx, fy + 3, 4.5, 2.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = petalCol;
      for (let a = 0; a < 5; a++) {
        const ang = (a * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(ang) * 2.5, fy + Math.sin(ang) * 2.2, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = centerCol;
      ctx.beginPath(); ctx.arc(fx, fy, 1.6, 0, Math.PI * 2); ctx.fill();
    };

    if (v === 1) drawFlower(44, 24, '#fff7cc', '#f2b838');
    if (v === 3) { drawFlower(20, 38, '#ffd4ce', '#f27266'); drawFlower(27, 43, '#fff9e6', '#f2b838'); }
    if (v === 5) drawFlower(36, 18, '#e3f4ff', '#f7cf54');
    if (v === 6) {
      // Smooth tiny meadow pebbles
      ctx.fillStyle = 'rgba(35, 65, 30, 0.3)';
      ctx.beginPath(); ctx.ellipse(42, 46, 5, 2.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#aba08e';
      ctx.beginPath(); ctx.ellipse(41, 45, 4, 2.4, -0.2, 0, Math.PI * 2); ctx.fill();
    }
    if (v === 7) drawFlower(24, 24, '#ffe98c', '#d98a26');

    return c;
  });

  // --- SMOOTH 64x64 TWO-ROW ARCHITECTURAL WALL TILES ---
  // A. Living Layer Concrete & Acoustic Steel Panel Wall (Atrium / Kitchen / Staff / Ops)
  tiles.wall_facility_panel_top = (() => {
    const { c, ctx } = makeCanvas(64, 64);
    // Deep recessed bunker concrete ceiling soffit + shadow lip
    const g = ctx.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, '#0d1117'); g.addColorStop(0.20, '#181f29'); g.addColorStop(0.24, '#2f3a4a'); g.addColorStop(1, '#3c485a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
    // Overhead architectural steel beam rib & subtle recessed light cove
    ctx.fillStyle = '#11161d'; ctx.fillRect(0, 12, 64, 4);
    ctx.fillStyle = 'rgba(182, 214, 240, 0.22)'; ctx.fillRect(6, 15, 52, 2.5);
    // Vertical architectural concrete structural pilaster seams
    ctx.fillStyle = '#202733'; ctx.fillRect(0, 16, 4, 48); ctx.fillRect(60, 16, 4, 48);
    // Recessed matte acoustic sound-baffle panel
    fillRoundRect(ctx, 7, 21, 50, 38, 3, 'rgba(66, 80, 100, 0.45)', 'rgba(18, 24, 32, 0.55)', 1.4);
    ctx.strokeStyle = 'rgba(20, 26, 36, 0.25)'; ctx.lineWidth = 1;
    for (let sy = 27; sy < 56; sy += 6) {
      ctx.beginPath(); ctx.moveTo(11, sy); ctx.lineTo(53, sy); ctx.stroke();
    }
    return c;
  })();
  tiles.wall_facility_panel_bot = (() => {
    const { c, ctx } = makeCanvas(64, 64);
    const g = ctx.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, '#3a4657'); g.addColorStop(0.68, '#465468'); g.addColorStop(0.71, '#7a8da6'); g.addColorStop(0.76, '#232b36'); g.addColorStop(1, '#161b23');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
    // Vertical concrete seam ribs + brushed steel dado rail + bottom kickplate shadow
    ctx.fillStyle = '#202733'; ctx.fillRect(0, 0, 4, 52); ctx.fillRect(60, 0, 4, 52);
    fillRoundRect(ctx, 7, 5, 50, 36, 2.5, 'rgba(30, 38, 49, 0.24)', 'rgba(16, 22, 30, 0.45)', 1.2);
    // Subtle corner fasteners
    ctx.fillStyle = '#6f829c';
    for (const [rx, ry] of [[11, 9], [53, 9], [11, 37], [53, 37]]) {
      ctx.beginPath(); ctx.arc(rx, ry, 1.3, 0, Math.PI * 2); ctx.fill();
    }
    return c;
  })();

  // B. Living Quarters Subterranean Concrete & Acoustic Wood-Slat Wall (cozy yet unmistakably windowless bunker!)
  tiles.wall_facility_acoustic_top = (() => {
    const { c, ctx } = makeCanvas(64, 64);
    // Heavy dark concrete ceiling slab overhang
    const cg = ctx.createLinearGradient(0, 0, 0, 22);
    cg.addColorStop(0, '#0e1116'); cg.addColorStop(0.75, '#202630'); cg.addColorStop(1, '#13171f');
    ctx.fillStyle = cg; ctx.fillRect(0, 0, 64, 22);
    // Warm recessed ceiling cove glow strip
    ctx.fillStyle = 'rgba(255, 206, 134, 0.28)'; ctx.fillRect(4, 21, 56, 2.5);
    // Charcoal acoustic backing felt
    ctx.fillStyle = '#24272e'; ctx.fillRect(0, 23, 64, 41);
    // Vertical walnut acoustic slats with soft shading
    for (let sx = 4; sx < 62; sx += 9) {
      const sg = ctx.createLinearGradient(sx, 24, sx + 5.5, 24);
      sg.addColorStop(0, '#6e492e'); sg.addColorStop(0.55, '#583822'); sg.addColorStop(1, '#3d2515');
      fillRoundRect(ctx, sx, 24, 5.5, 39, 1.2, sg);
    }
    return c;
  })();
  tiles.wall_facility_acoustic_bot = (() => {
    const { c, ctx } = makeCanvas(64, 64);
    // Upper acoustic wood slats continuing down to bronze rail
    ctx.fillStyle = '#24272e'; ctx.fillRect(0, 0, 64, 28);
    for (let sx = 4; sx < 62; sx += 9) {
      const sg = ctx.createLinearGradient(sx, 0, sx + 5.5, 0);
      sg.addColorStop(0, '#6b462c'); sg.addColorStop(0.55, '#543520'); sg.addColorStop(1, '#3b2414');
      ctx.fillStyle = sg; ctx.fillRect(sx, 0, 5.5, 27);
    }
    // Brushed bronze dado trim + lower reinforced concrete wainscot + dark steel baseboard
    const bg = ctx.createLinearGradient(0, 27, 0, 64);
    bg.addColorStop(0, '#a88154'); bg.addColorStop(0.10, '#4a3628'); bg.addColorStop(0.16, '#353d4a'); bg.addColorStop(0.76, '#2b323d'); bg.addColorStop(0.80, '#181c23'); bg.addColorStop(1, '#12151a');
    ctx.fillStyle = bg; ctx.fillRect(0, 27, 64, 37);
    ctx.fillStyle = '#222832'; ctx.fillRect(0, 32, 3, 24); ctx.fillRect(61, 32, 3, 24);
    return c;
  })();

  // C. Bunker Walnut Paneling (Library Corner & Deep Underground Study)
  tiles.wall_facility_wood_top = (() => {
    const { c, ctx } = makeCanvas(64, 64);
    // Concrete structural ceiling slab above mahogany trim
    const g = ctx.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, '#110d0b'); g.addColorStop(0.20, '#261a14'); g.addColorStop(0.24, '#472c1b'); g.addColorStop(1, '#5c3a24');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#8c6238'; ctx.fillRect(0, 14, 64, 2.5);
    fillRoundRect(ctx, 5, 20, 24, 40, 3, 'rgba(116, 76, 46, 0.36)', 'rgba(34, 19, 10, 0.72)', 1.5);
    fillRoundRect(ctx, 35, 20, 24, 40, 3, 'rgba(116, 76, 46, 0.36)', 'rgba(34, 19, 10, 0.72)', 1.5);
    return c;
  })();
  tiles.wall_facility_wood_bot = (() => {
    const { c, ctx } = makeCanvas(64, 64);
    const g = ctx.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, '#573621'); g.addColorStop(0.72, '#644028'); g.addColorStop(0.76, '#9c6e46'); g.addColorStop(0.83, '#2f1c11'); g.addColorStop(1, '#1d110a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
    fillRoundRect(ctx, 5, 6, 24, 38, 2.5, 'rgba(42, 24, 12, 0.25)', 'rgba(34, 19, 10, 0.65)', 1.3);
    fillRoundRect(ctx, 35, 6, 24, 38, 2.5, 'rgba(42, 24, 12, 0.25)', 'rgba(34, 19, 10, 0.65)', 1.3);
    return c;
  })();

  // D. Containment Layer Heavy Cold Riveted Steel & Stone Bulkhead Wall (cracks, rust drips, armor rivets)
  tiles.wall_facility_steel_top = (() => {
    const { c, ctx } = makeCanvas(64, 64);
    const g = ctx.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, '#090d13'); g.addColorStop(0.22, '#141b24'); g.addColorStop(0.26, '#232e3b'); g.addColorStop(1, '#2d3a4a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
    // Heavy overhead ceiling I-beam lip + recessed cold ice-white linear light troffer
    ctx.fillStyle = '#0c1118'; ctx.fillRect(0, 12, 64, 5);
    fillRoundRect(ctx, 14, 15, 36, 3.5, 1.5, 'rgba(176, 224, 255, 0.65)');
    // Subtle concrete stone block seams & hairline cracks
    ctx.strokeStyle = 'rgba(10, 14, 20, 0.42)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 48); ctx.lineTo(64, 48); ctx.moveTo(22, 18); ctx.lineTo(22, 31); ctx.stroke();
    ctx.strokeStyle = 'rgba(12, 16, 22, 0.52)'; ctx.lineWidth = 0.85;
    ctx.beginPath(); ctx.moveTo(41, 43); ctx.lineTo(44, 50); ctx.lineTo(41, 57); ctx.lineTo(43, 62); ctx.stroke();
    // Vertical riveted bulkhead steel flange + damp rust streak
    ctx.fillStyle = '#18202b'; ctx.fillRect(0, 17, 5, 47); ctx.fillRect(59, 17, 5, 47);
    const rust = ctx.createLinearGradient(0, 41, 0, 63);
    rust.addColorStop(0, 'rgba(138, 72, 38, 0.34)'); rust.addColorStop(1, 'rgba(110, 56, 30, 0)');
    ctx.fillStyle = rust; ctx.fillRect(14, 41, 4, 22); ctx.fillRect(46, 41, 3.5, 18);
    // Brushed horizontal main steel conduit pipe
    const pg = ctx.createLinearGradient(0, 32, 0, 42);
    pg.addColorStop(0, '#8aa2ba'); pg.addColorStop(0.45, '#415163'); pg.addColorStop(1, '#1a222c');
    ctx.fillStyle = pg; ctx.fillRect(0, 32, 64, 9);
    // Pipe clamp straps + tiny specular rivets
    ctx.fillStyle = '#141a22'; ctx.fillRect(14, 31, 4, 11); ctx.fillRect(46, 31, 4, 11);
    ctx.fillStyle = '#7e96ad';
    ctx.fillRect(15, 33, 2, 1.5); ctx.fillRect(47, 33, 2, 1.5);
    return c;
  })();
  tiles.wall_facility_steel_bot = (() => {
    const { c, ctx } = makeCanvas(64, 64);
    const g = ctx.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, '#2c3948'); g.addColorStop(0.72, '#344354'); g.addColorStop(0.76, '#5c728a'); g.addColorStop(0.81, '#171f29'); g.addColorStop(1, '#0f141b');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
    // Heavy bolted steel armor plate with weathered edge highlight
    ctx.fillStyle = '#18202b'; ctx.fillRect(0, 0, 5, 50); ctx.fillRect(59, 0, 5, 50);
    fillRoundRect(ctx, 7, 5, 50, 39, 3, 'rgba(30, 40, 52, 0.44)', 'rgba(14, 20, 28, 0.72)', 1.5);
    ctx.strokeStyle = 'rgba(155, 184, 212, 0.14)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(9, 6.5); ctx.lineTo(55, 6.5); ctx.stroke();
    // Hairline stone/concrete fracture & subtle bottom rust/damp staining
    ctx.strokeStyle = 'rgba(12, 16, 22, 0.56)'; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(18, 16); ctx.lineTo(24, 24); ctx.lineTo(21, 32); ctx.lineTo(26, 38); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(24, 24); ctx.lineTo(31, 27); ctx.stroke();
    const stain = ctx.createLinearGradient(0, 36, 0, 52);
    stain.addColorStop(0, 'rgba(122, 66, 34, 0)'); stain.addColorStop(1, 'rgba(104, 52, 26, 0.28)');
    ctx.fillStyle = stain; ctx.fillRect(8, 36, 48, 14);
    // Machined corner rivets with dark halo & specular glint
    for (const [rx, ry] of [[12, 10], [52, 10], [12, 39], [52, 39]]) {
      ctx.fillStyle = '#121820'; ctx.beginPath(); ctx.arc(rx, ry, 2.1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7e95ad'; ctx.beginPath(); ctx.arc(rx - 0.4, ry - 0.4, 1.15, 0, Math.PI * 2); ctx.fill();
    }
    return c;
  })();

  tiles.wall_dojo_wall_top = (() => {
    const { c, ctx } = makeCanvas(64, 64);
    ctx.fillStyle = '#efe2c7'; ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#5e391e'; ctx.fillRect(0, 0, 64, 10);
    ctx.fillStyle = '#855530'; ctx.fillRect(0, 10, 8, 54); ctx.fillRect(56, 10, 8, 54);
    ctx.fillStyle = '#a36e42'; ctx.fillRect(8, 36, 48, 6);
    return c;
  })();
  tiles.wall_dojo_wall_bot = (() => {
    const { c, ctx } = makeCanvas(64, 64);
    ctx.fillStyle = '#e8d7b6'; ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#855530'; ctx.fillRect(0, 0, 8, 64); ctx.fillRect(56, 0, 8, 64);
    const wg = ctx.createLinearGradient(0, 24, 0, 56);
    wg.addColorStop(0, '#c79259'); wg.addColorStop(1, '#9c6838');
    ctx.fillStyle = wg; ctx.fillRect(8, 24, 48, 30);
    ctx.fillStyle = '#5c381d'; ctx.fillRect(0, 54, 64, 10);
    return c;
  })();

  tiles.wall_office_wall_top = (() => {
    const { c, ctx } = makeCanvas(64, 64);
    const g = ctx.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, '#4f3826'); g.addColorStop(0.18, '#dcd2bf'); g.addColorStop(1, '#d1c6b0');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
    return c;
  })();
  tiles.wall_office_wall_bot = (() => {
    const { c, ctx } = makeCanvas(64, 64);
    ctx.fillStyle = '#d1c6b0'; ctx.fillRect(0, 0, 64, 30);
    const wg = ctx.createLinearGradient(0, 30, 0, 64);
    wg.addColorStop(0, '#a87b52'); wg.addColorStop(0.12, '#7d5434'); wg.addColorStop(0.88, '#664327'); wg.addColorStop(1, '#472c18');
    ctx.fillStyle = wg; ctx.fillRect(0, 30, 64, 34);
    fillRoundRect(ctx, 6, 36, 22, 20, 2, 'rgba(160,112,72,0.35)', 'rgba(62,36,18,0.5)', 1);
    fillRoundRect(ctx, 36, 36, 22, 20, 2, 'rgba(160,112,72,0.35)', 'rgba(62,36,18,0.5)', 1);
    return c;
  })();

  // California Painterly Coastal Sky + Fluffy Volumetric Clouds + Foothills & Painted Picket Hedge!
  tiles.wall_sky_facade_top = (() => {
    const { c, ctx } = makeCanvas(64, 64);
    const sg = ctx.createLinearGradient(0, 0, 0, 64);
    sg.addColorStop(0, '#4d96d8');
    sg.addColorStop(0.55, '#76bae9');
    sg.addColorStop(1, '#a6daf7');
    ctx.fillStyle = sg; ctx.fillRect(0, 0, 64, 64);
    // Soft painted cumulus cloud puffs
    const drawCloud = (cx, cy, r) => {
      const cg = ctx.createRadialGradient(cx, cy - r * 0.2, 2, cx, cy, r * 1.4);
      cg.addColorStop(0, 'rgba(255,255,255,0.92)');
      cg.addColorStop(0.65, 'rgba(240,249,255,0.72)');
      cg.addColorStop(1, 'rgba(220,242,255,0)');
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(cx, cy, r * 1.4, 0, Math.PI * 2); ctx.fill();
    };
    drawCloud(18, 28, 11); drawCloud(29, 25, 13); drawCloud(40, 29, 9);
    return c;
  })();
  tiles.wall_sky_facade_bot = (() => {
    const { c, ctx } = makeCanvas(64, 64);
    const sg = ctx.createLinearGradient(0, 0, 0, 32);
    sg.addColorStop(0, '#a6daf7'); sg.addColorStop(1, '#ccebfd');
    ctx.fillStyle = sg; ctx.fillRect(0, 0, 64, 34);
    // Distant California misty foothills
    ctx.fillStyle = '#7bb283';
    ctx.beginPath(); ctx.moveTo(0, 30); ctx.quadraticCurveTo(22, 10, 44, 24); ctx.quadraticCurveTo(56, 14, 64, 22); ctx.lineTo(64, 42); ctx.lineTo(0, 42); ctx.closePath(); ctx.fill();
    // Lush rounded park hedge treeline
    const hedgeGrad = ctx.createLinearGradient(0, 22, 0, 56);
    hedgeGrad.addColorStop(0, '#59a14e'); hedgeGrad.addColorStop(0.55, '#3b7837'); hedgeGrad.addColorStop(1, '#265226');
    ctx.fillStyle = hedgeGrad;
    for (const [hx, hy, hr] of [[8, 36, 13], [24, 34, 15], [42, 35, 14], [58, 36, 13]]) {
      ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillRect(0, 38, 64, 26);
    // Sunlit leaf highlights on hedge crown
    ctx.fillStyle = 'rgba(164, 226, 114, 0.42)';
    for (const [hx, hy, hr] of [[10, 31, 6], [26, 28, 7], [44, 30, 6], [56, 31, 5]]) {
      ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.fill();
    }
    // Crisp painted white garden fence along base
    ctx.fillStyle = 'rgba(20, 42, 18, 0.35)';
    ctx.fillRect(0, 58, 64, 6);
    ctx.fillStyle = '#e9e0cc';
    ctx.fillRect(0, 52, 64, 3.5);
    ctx.fillRect(0, 57.5, 64, 3);
    for (let fx = 6; fx < 64; fx += 16) {
      fillRoundRect(ctx, fx, 46, 6, 16, 2, '#f8f2e4', '#9e927c', 1);
    }
    return c;
  })();

  return tiles;
}

/**
 * Draw high-resolution smooth hand-drawn 2D furniture, hero buildings, trees, stalls & ground props
 */
export function drawProp(ctx, prop, tilePx, timeSec, animState = {}) {
  const x = prop.x * tilePx;
  const y = prop.y * tilePx;
  const w = prop.w * tilePx;
  const h = prop.h * tilePx;
  const s = tilePx / 48; // normalized scale relative to 48px tile

  ctx.save();
  ctx.translate(x, y);

  const softShadow = (sx, sy, sw, sh, rad = 6) => {
    ctx.fillStyle = 'rgba(14, 20, 18, 0.28)';
    fillRoundRect(ctx, sx, sy, sw, sh, rad, 'rgba(14, 20, 18, 0.28)');
  };

  // Draw a hanging chain with elliptical steel links that sways gently
  const drawChain = (ax, ay, links, linkLen, swayAmp, swaySpeed, phase = 0, shackle = false) => {
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(Math.sin(timeSec * swaySpeed + phase) * swayAmp);
    for (let i = 0; i < links; i++) {
      const ly = i * linkLen;
      ctx.strokeStyle = i % 2 === 0 ? '#8fa4ba' : '#586a7e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, ly + linkLen * 0.5, i % 2 === 0 ? 1.8 : 2.3, linkLen * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (shackle) {
      const endY = links * linkLen + 2.5;
      ctx.strokeStyle = '#9cb1c7';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, endY, 3.6, 0.2, Math.PI * 2 - 0.2);
      ctx.stroke();
      ctx.fillStyle = '#2b3440';
      ctx.fillRect(-1.8, endY - 4.8, 3.6, 2.8);
    }
    ctx.restore();
  };

  // Small analog pressure dial with oscillating needle
  const drawDial = (dx, dy, r, baseAngle, oscAmp, speed, hot = false) => {
    ctx.fillStyle = '#202933';
    ctx.beginPath(); ctx.arc(dx, dy, r + 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e7eff7';
    ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = hot ? '#d44842' : '#40566b';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(dx, dy, r - 1.5, -Math.PI * 0.25, Math.PI * 0.15); ctx.stroke();
    const ang = baseAngle + Math.sin(timeSec * speed + dx * 0.1) * oscAmp;
    ctx.strokeStyle = '#cf3935';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(dx, dy);
    ctx.lineTo(dx + Math.cos(ang) * (r - 1.3), dy + Math.sin(ang) * (r - 1.3));
    ctx.stroke();
    ctx.fillStyle = '#1b222b';
    ctx.beginPath(); ctx.arc(dx, dy, 1.1, 0, Math.PI * 2); ctx.fill();
  };

  switch (prop.type) {
    case 'skylight_floor': {
      // Architectural artificial skylight dome reflection & mullion frame projection
      const g = ctx.createRadialGradient(w / 2, h / 2, 12, w / 2, h / 2, Math.max(w, h) * 0.62);
      g.addColorStop(0, 'rgba(218, 240, 255, 0.30)');
      g.addColorStop(0.6, 'rgba(195, 228, 252, 0.14)');
      g.addColorStop(1, 'rgba(195, 228, 252, 0.02)');
      ctx.fillStyle = g;
      fillRoundRect(ctx, 4, 4, w - 8, h - 8, 8, g, 'rgba(180, 218, 245, 0.25)', 1.5);
      ctx.strokeStyle = 'rgba(22, 34, 48, 0.24)';
      ctx.lineWidth = 2.5;
      for (let gx = tilePx * 2; gx < w; gx += tilePx * 2) {
        ctx.beginPath(); ctx.moveTo(gx, 6); ctx.lineTo(gx, h - 6); ctx.stroke();
      }
      for (let gy = tilePx * 1.5; gy < h; gy += tilePx * 2) {
        ctx.beginPath(); ctx.moveTo(6, gy); ctx.lineTo(w - 6, gy); ctx.stroke();
      }
      break;
    }

    case 'rug_amber':
    case 'rug_crimson':
    case 'rug_teal': {
      const pal = {
        rug_amber: ['#5e381a', '#a46530', '#c78543', '#ebd08a'],
        rug_crimson: ['#4a181a', '#822b2e', '#a33c40', '#e3b268'],
        rug_teal: ['#19393c', '#2b6166', '#3c8085', '#a6d2c2']
      }[prop.type];
      softShadow(3, 5, w - 4, h - 4, 6);
      fillRoundRect(ctx, 2, 2, w - 4, h - 4, 6, pal[0]);
      fillRoundRect(ctx, 5, 5, w - 10, h - 10, 4, pal[1]);
      fillRoundRect(ctx, 11, 11, w - 22, h - 22, 3, pal[2], pal[3], 1.8);
      // Center woven medallion
      ctx.fillStyle = pal[1];
      ctx.beginPath();
      ctx.moveTo(w / 2, h / 2 - 14); ctx.lineTo(w / 2 + 22, h / 2);
      ctx.lineTo(w / 2, h / 2 + 14); ctx.lineTo(w / 2 - 22, h / 2); ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = pal[3]; ctx.lineWidth = 1.5; ctx.stroke();
      break;
    }

    case 'tatami_mat': {
      softShadow(3, 6, w, h, 6);
      if (prop.w < 9) {
        // Underground Containment Training Ground: heavy dark-slate padded vinyl combat mat + crimson ring
        fillRoundRect(ctx, 0, 0, w, h, 6, '#1a212b', '#0d1218', 2);
        const pad = 6;
        for (let ty = pad; ty < h - pad; ty += tilePx) {
          for (let tx = pad; tx < w - pad; tx += tilePx) {
            const mw = Math.min(tilePx - 3, w - pad - tx);
            const mh = Math.min(tilePx - 3, h - pad - ty);
            const odd = ((Math.round(tx / tilePx) + Math.round(ty / tilePx)) % 2) === 0;
            const g = ctx.createLinearGradient(tx, ty, tx + mw, ty + mh);
            g.addColorStop(0, odd ? '#3a4654' : '#333e4c');
            g.addColorStop(1, odd ? '#2c3542' : '#262f3b');
            fillRoundRect(ctx, tx, ty, mw, mh, 3, g, '#1a2029', 1.2);
          }
        }
        // Crimson tactical sparring perimeter & center ring
        fillRoundRect(ctx, 16, 16, w - 32, h - 32, 4, null, 'rgba(186, 58, 54, 0.72)', 2.4);
        ctx.strokeStyle = 'rgba(186, 58, 54, 0.55)';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(w / 2, h / 2, Math.min(w, h) * 0.25, 0, Math.PI * 2); ctx.stroke();
        // Subtle grappling mat wear scuffs
        ctx.strokeStyle = 'rgba(200, 215, 232, 0.08)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(w * 0.32, h * 0.42); ctx.quadraticCurveTo(w * 0.44, h * 0.48, w * 0.52, h * 0.40); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(w * 0.56, h * 0.62); ctx.quadraticCurveTo(w * 0.66, h * 0.58, w * 0.72, h * 0.66); ctx.stroke();
      } else {
        // Angel Grove Dojo: classic warm woven tatami
        fillRoundRect(ctx, 0, 0, w, h, 4, '#3a5032');
        for (let ty = 4; ty < h - 4; ty += tilePx) {
          for (let tx = 4; tx < w - 4; tx += tilePx) {
            const mw = Math.min(tilePx - 4, w - 4 - tx);
            const mh = Math.min(tilePx - 4, h - 4 - ty);
            const odd = ((Math.round(tx / tilePx) + Math.round(ty / tilePx)) % 2) === 0;
            const g = ctx.createLinearGradient(tx, ty, tx + mw, ty + mh);
            g.addColorStop(0, odd ? '#c3c882' : '#b2b871');
            g.addColorStop(1, odd ? '#a8ad68' : '#969c58');
            fillRoundRect(ctx, tx, ty, mw, mh, 2, g, '#3e5435', 1.2);
            ctx.strokeStyle = 'rgba(255,255,220,0.16)';
            ctx.lineWidth = 1;
            for (let ly = ty + 6; ly < ty + mh - 3; ly += 6) {
              ctx.beginPath(); ctx.moveTo(tx + 3, ly); ctx.lineTo(tx + mw - 3, ly); ctx.stroke();
            }
          }
        }
      }
      break;
    }

    case 'road_cobble': {
      // Soft feathered grass-to-soil curb edge + smooth hand-laid rounded limestone cobblestones!
      fillRoundRect(ctx, -4, -3, w + 8, h + 6, 8, 'rgba(54, 86, 38, 0.36)');
      fillRoundRect(ctx, -1, -1, w + 2, h + 2, 5, '#6e604c');
      fillRoundRect(ctx, 2, 2, w - 4, h - 4, 4, '#887b68');

      const stoneCols = ['#c2b6a0', '#b4a792', '#cabfa9', '#a69a86', '#bdb099'];
      let row = 0;
      for (let gy = 5; gy < h - 6; gy += 13) {
        let gx = (row % 2 === 0) ? 5 : 14;
        let col = row * 5;
        while (gx < w - 8) {
          const hash = Math.abs((gx * 19 + gy * 31 + col * 11) % 7);
          const sw = Math.min(w - 5 - gx, 16 + (hash % 4) * 4);
          const sh = Math.min(h - 5 - gy, 9 + (hash % 2) * 2);
          const sg = ctx.createLinearGradient(gx, gy, gx, gy + sh);
          sg.addColorStop(0, '#dfd6c3');
          sg.addColorStop(0.28, stoneCols[(col + hash) % stoneCols.length]);
          sg.addColorStop(1, '#8c806d');
          fillRoundRect(ctx, gx, gy, sw, sh, 3.5, sg, 'rgba(66,57,46,0.55)', 0.9);
          // Occasional soft grass wisp at edge cracks
          if ((gy <= 10 || gy >= h - 18) && hash === 1) {
            ctx.fillStyle = '#5da148';
            ctx.beginPath(); ctx.ellipse(gx + sw + 1, gy + sh / 2, 2.2, 3.2, 0.3, 0, Math.PI * 2); ctx.fill();
          }
          gx += sw + 3;
          col++;
        }
        row++;
      }
      break;
    }

    case 'road_plaza': {
      // Hand-drawn Stardew town square stone plaza with smooth radial medallion
      fillRoundRect(ctx, -3, -3, w + 6, h + 6, 12, 'rgba(48, 80, 36, 0.36)');
      fillRoundRect(ctx, 0, 0, w, h, 10, '#6b5e4c');
      const pg = ctx.createRadialGradient(w / 2, h / 2, 12, w / 2, h / 2, w * 0.65);
      pg.addColorStop(0, '#d8ccb2');
      pg.addColorStop(0.65, '#bfb299');
      pg.addColorStop(1, '#9f927d');
      fillRoundRect(ctx, 4, 4, w - 8, h - 8, 8, pg, '#7a6d5a', 1.5);

      // Smooth outer stone rim tiles
      ctx.strokeStyle = 'rgba(92, 80, 64, 0.45)';
      ctx.lineWidth = 1.4;
      fillRoundRect(ctx, 14, 14, w - 28, h - 28, 6, null, 'rgba(92,80,64,0.5)', 1.5);
      for (let bx = 18; bx < w - 18; bx += 24) {
        ctx.beginPath(); ctx.moveTo(bx, 4); ctx.lineTo(bx, 14); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(bx, h - 14); ctx.lineTo(bx, h - 4); ctx.stroke();
      }
      for (let by = 18; by < h - 18; by += 24) {
        ctx.beginPath(); ctx.moveTo(4, by); ctx.lineTo(14, by); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(w - 14, by); ctx.lineTo(w - 4, by); ctx.stroke();
      }

      // Decorative compass medallion in center of town plaza
      const cx = w / 2; const cy = h / 2;
      ctx.fillStyle = '#a89a82';
      ctx.beginPath(); ctx.arc(cx, cy, 34 * s, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7c6e5b'; ctx.lineWidth = 1.6; ctx.stroke();

      const mg = ctx.createRadialGradient(cx - 5, cy - 5, 2, cx, cy, 26 * s);
      mg.addColorStop(0, '#f5e8ca');
      mg.addColorStop(0.6, '#d8be89');
      mg.addColorStop(1, '#b6955a');
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.arc(cx, cy, 24 * s, 0, Math.PI * 2); ctx.fill();

      // Compass star engraving
      ctx.fillStyle = '#fff5dc';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? 15 * s : 6 * s;
        if (i === 0) ctx.moveTo(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
        else ctx.lineTo(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
      }
      ctx.closePath(); ctx.fill();
      break;
    }

    case 'tree_oak': {
      // Painterly lush Stardew shade tree (2x3 tiles) with dappled oval shadow & multi-layer leaf clusters
      const shg = ctx.createRadialGradient(w * 0.5, h * 0.87, 4, w * 0.5, h * 0.87, w * 0.52);
      shg.addColorStop(0, 'rgba(16, 42, 16, 0.45)');
      shg.addColorStop(1, 'rgba(16, 42, 16, 0)');
      ctx.fillStyle = shg;
      ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.87, w * 0.50, h * 0.13, 0, 0, Math.PI * 2); ctx.fill();

      // Sculpted bark trunk with flared roots
      const tg = ctx.createLinearGradient(w * 0.35, 0, w * 0.65, 0);
      tg.addColorStop(0, '#4f301a'); tg.addColorStop(0.35, '#8c5c36'); tg.addColorStop(1, '#3d2413');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(w * 0.38, h * 0.52);
      ctx.quadraticCurveTo(w * 0.39, h * 0.78, w * 0.31, h * 0.88);
      ctx.lineTo(w * 0.69, h * 0.88);
      ctx.quadraticCurveTo(w * 0.61, h * 0.78, w * 0.62, h * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#29170b'; ctx.lineWidth = 1.6; ctx.stroke();

      // Multi-layered lush watercolor leaf canopy clusters
      const clusters = [
        [0.50, 0.46, 0.38, '#1e4e22'],
        [0.28, 0.43, 0.26, '#265f2a'],
        [0.72, 0.43, 0.26, '#235927'],
        [0.50, 0.32, 0.36, '#367d36'],
        [0.32, 0.33, 0.24, '#469440'],
        [0.68, 0.34, 0.23, '#3c8639'],
        [0.50, 0.22, 0.27, '#58ab4b'],
        [0.42, 0.20, 0.17, '#7cc95f'],
        [0.60, 0.26, 0.15, '#6eb954']
      ];
      for (const [cx, cy, rad, col] of clusters) {
        const cg = ctx.createRadialGradient(w * cx - 4, h * cy - 4, 2, w * cx, h * cy, w * rad);
        cg.addColorStop(0, col);
        cg.addColorStop(1, col);
        ctx.fillStyle = cg;
        ctx.beginPath(); ctx.arc(w * cx, h * cy, w * rad, 0, Math.PI * 2); ctx.fill();
      }
      // Sunlit canopy edge sparkles
      ctx.fillStyle = 'rgba(218, 248, 148, 0.48)';
      ctx.beginPath(); ctx.arc(w * 0.42, h * 0.16, 5 * s, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(w * 0.31, h * 0.28, 4 * s, 0, Math.PI * 2); ctx.fill();
      break;
    }

    case 'palm_tree': {
      // Smooth curved California Palm Tree (2x2 tiles) with arched Bezier fronds & dappled shadow
      const shg = ctx.createRadialGradient(w * 0.5, h * 0.85, 3, w * 0.5, h * 0.85, w * 0.46);
      shg.addColorStop(0, 'rgba(14, 38, 16, 0.40)'); shg.addColorStop(1, 'rgba(14, 38, 16, 0)');
      ctx.fillStyle = shg;
      ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.85, w * 0.45, h * 0.15, 0, 0, Math.PI * 2); ctx.fill();

      // Gracefully curved ringed trunk
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#3b2413'; ctx.lineWidth = 14 * s;
      ctx.beginPath(); ctx.moveTo(w * 0.52, h * 0.84); ctx.quadraticCurveTo(w * 0.44, h * 0.56, w * 0.50, h * 0.34); ctx.stroke();
      ctx.strokeStyle = '#8b5e39'; ctx.lineWidth = 10 * s;
      ctx.beginPath(); ctx.moveTo(w * 0.52, h * 0.84); ctx.quadraticCurveTo(w * 0.44, h * 0.56, w * 0.50, h * 0.34); ctx.stroke();
      // Bark rings
      ctx.strokeStyle = 'rgba(58,34,16,0.5)'; ctx.lineWidth = 1.5;
      for (let ry = 0.44; ry <= 0.78; ry += 0.08) {
        ctx.beginPath(); ctx.moveTo(w * 0.43, h * ry); ctx.lineTo(w * 0.54, h * ry + 1); ctx.stroke();
      }
      // Coconuts
      ctx.fillStyle = '#5c381c';
      ctx.beginPath(); ctx.arc(w * 0.46, h * 0.36, 4 * s, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(w * 0.54, h * 0.36, 4 * s, 0, Math.PI * 2); ctx.fill();

      // Smooth arching palm fronds
      const fronds = [
        [-0.44, 0.14, '#27612a'], [0.44, 0.14, '#27612a'],
        [-0.38, -0.06, '#3e8c3b'], [0.38, -0.06, '#3e8c3b'],
        [-0.22, -0.22, '#5cb24b'], [0.22, -0.22, '#5cb24b'],
        [0, -0.26, '#7dd163']
      ];
      for (const [dx, dy, col] of fronds) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(w * 0.50, h * 0.32);
        ctx.quadraticCurveTo(w * (0.50 + dx * 0.65), h * (0.20 + dy * 0.8), w * (0.50 + dx), h * (0.36 + dy));
        ctx.quadraticCurveTo(w * (0.50 + dx * 0.55), h * (0.30 + dy * 0.5), w * 0.50, h * 0.36);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'flower_bed': {
      softShadow(2, 6, w - 4, h - 8, 6);
      const boxG = ctx.createLinearGradient(0, 6, 0, h - 4);
      boxG.addColorStop(0, '#8f5e36'); boxG.addColorStop(1, '#59371d');
      fillRoundRect(ctx, 2, 6, w - 4, h - 10, 5, boxG, '#331e0f', 1.6);
      fillRoundRect(ctx, 6, 10, w - 12, h - 18, 4, '#2f6a31');
      for (let fx = 14; fx < w - 12; fx += 18) {
        ctx.fillStyle = '#479443';
        ctx.beginPath(); ctx.arc(fx, h / 2, 7 * s, 0, Math.PI * 2); ctx.fill();
        const fcol = (Math.round(fx / 18) % 2 === 0) ? '#ffd659' : '#f2746b';
        ctx.fillStyle = fcol;
        for (let a = 0; a < 5; a++) {
          const ang = (a * Math.PI * 2) / 5;
          ctx.beginPath(); ctx.arc(fx + Math.cos(ang) * 3, h / 2 - 1 + Math.sin(ang) * 2.6, 2.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#fff9df';
        ctx.beginPath(); ctx.arc(fx, h / 2 - 1, 1.8, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }

    case 'building_dojo': {
      // HERO BUILDING 1: Angel Grove Dojo — smooth hand-drawn California Spanish Mission style!
      // Soft grounded shadow under steps & eaves
      const bsh = ctx.createLinearGradient(0, h - 8, 0, h + 10);
      bsh.addColorStop(0, 'rgba(14, 34, 16, 0.42)'); bsh.addColorStop(1, 'rgba(14, 34, 16, 0)');
      ctx.fillStyle = bsh; ctx.fillRect(4, h - 6, w - 6, 14);

      // Stone plinth foundation
      const fnd = ctx.createLinearGradient(0, h - 22, 0, h - 2);
      fnd.addColorStop(0, '#a39786'); fnd.addColorStop(1, '#6e6457');
      fillRoundRect(ctx, 6, h - 22, w - 12, 20, 3, fnd, '#3a3228', 1.5);

      // Warm cream stucco walls with walnut timber framing & eave cast shadow
      const wg = ctx.createLinearGradient(0, h * 0.36, 0, h - 20);
      wg.addColorStop(0, '#d8c5a0'); wg.addColorStop(0.14, '#f3e5c6'); wg.addColorStop(1, '#e3d0ab');
      fillRoundRect(ctx, 8, h * 0.36, w - 16, h * 0.64 - 18, 3, wg, '#4a2c16', 1.8);
      // Exposed timber corner pillars & mid-beam
      fillRoundRect(ctx, 8, h * 0.36, 10, h * 0.64 - 18, 2, '#6e4424', '#38200f', 1.2);
      fillRoundRect(ctx, w - 18, h * 0.36, 10, h * 0.64 - 18, 2, '#6e4424', '#38200f', 1.2);

      // Curved Scalloped Spanish Terracotta Tile Roof!
      const rg = ctx.createLinearGradient(0, h * 0.10, 0, h * 0.39);
      rg.addColorStop(0, '#d46048'); rg.addColorStop(0.5, '#b3412e'); rg.addColorStop(1, '#7c271b');
      fillRoundRect(ctx, 1, h * 0.11, w - 2, h * 0.27, 6, rg, '#4a1710', 2);
      // Curved barrel-tile scalloped rows
      ctx.strokeStyle = 'rgba(255, 198, 165, 0.38)';
      ctx.lineWidth = 1.4;
      for (let ry = h * 0.16; ry < h * 0.35; ry += 10) {
        for (let rx = 7; rx < w - 10; rx += 14) {
          ctx.beginPath(); ctx.arc(rx + 6, ry, 6.5, 0, Math.PI); ctx.stroke();
        }
      }
      // Timber eave fascia board + deep shadow under overhang
      fillRoundRect(ctx, 0, h * 0.35, w, 7, 2, '#5e371b', '#2b1609', 1.4);
      ctx.fillStyle = 'rgba(28, 16, 8, 0.28)';
      ctx.fillRect(8, h * 0.35 + 7, w - 16, 7);

      // Sculpted Triangular Timber Gable Peak + Martial Arts Emblem
      ctx.beginPath();
      ctx.moveTo(w * 0.25, h * 0.24);
      ctx.lineTo(w * 0.50, h * 0.03);
      ctx.lineTo(w * 0.75, h * 0.24);
      ctx.closePath();
      ctx.fillStyle = '#f6ead0'; ctx.fill();
      ctx.strokeStyle = '#5c351a'; ctx.lineWidth = 4; ctx.stroke();
      // Crimson-and-gold martial arts crest circle inside gable
      const crg = ctx.createRadialGradient(w * 0.5, h * 0.15, 2, w * 0.5, h * 0.15, 11);
      crg.addColorStop(0, '#ffd86b'); crg.addColorStop(0.45, '#d9483b'); crg.addColorStop(1, '#8c221b');
      ctx.fillStyle = crg;
      ctx.beginPath(); ctx.arc(w * 0.5, h * 0.16, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4f2814'; ctx.lineWidth = 1.4; ctx.stroke();

      // Carved Hanging Wooden Signboard ("AG DOJO")
      fillRoundRect(ctx, w * 0.22, h * 0.40, w * 0.56, 20, 4, '#6e4322', '#2e180b', 1.6);
      fillRoundRect(ctx, w * 0.24, h * 0.40 + 2.5, w * 0.52, 15, 2.5, '#f7e9c8');
      ctx.fillStyle = '#8c2920';
      ctx.font = `900 ${Math.round(8.5 * s)}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('AG DOJO', w * 0.5, h * 0.40 + 10.5);
      ctx.textAlign = 'left';

      // Left & Right Mullioned Windows with Sky Glint, Warm Dojo Interior Glow & Lush Flower Boxes
      for (const wx of [w * 0.11, w * 0.70]) {
        const ww = w * 0.19; const wh = 34 * s; const wy = h * 0.47;
        fillRoundRect(ctx, wx, wy, ww, wh, 3, '#4e2e18', '#261409', 1.5);
        const glassG = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
        glassG.addColorStop(0, '#72b8e0'); glassG.addColorStop(0.55, '#4c86ad'); glassG.addColorStop(1, '#e8be74');
        fillRoundRect(ctx, wx + 3, wy + 3, ww - 6, wh - 6, 2, glassG);
        // Diagonal glass reflection shine
        ctx.fillStyle = 'rgba(255,255,255,0.34)';
        ctx.beginPath(); ctx.moveTo(wx + 4, wy + 4); ctx.lineTo(wx + 14, wy + 4); ctx.lineTo(wx + 4, wy + 18); ctx.closePath(); ctx.fill();
        // Mullion crossbars
        ctx.fillStyle = '#5e381d';
        ctx.fillRect(wx + ww / 2 - 1.2, wy + 2, 2.4, wh - 4);
        ctx.fillRect(wx + 2, wy + wh / 2 - 1.2, ww - 4, 2.4);
        // Blooming terracotta window flower box
        fillRoundRect(ctx, wx - 2, wy + wh - 1, ww + 4, 11, 2.5, '#9e5332', '#472212', 1.2);
        ctx.fillStyle = '#3b8238';
        ctx.beginPath(); ctx.ellipse(wx + ww / 2, wy + wh - 2, ww * 0.52, 5.5, 0, 0, Math.PI * 2); ctx.fill();
        for (const [fx, fc] of [[0.25, '#ffd454'], [0.5, '#f06760'], [0.75, '#ffd454']]) {
          ctx.fillStyle = fc;
          ctx.beginPath(); ctx.arc(wx + ww * fx, wy + wh - 3, 2.8, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Red-and-Cream Striped Fabric Awning + Double Timber Doors + Stone Steps & Welcome Mat
      const awX = w * 0.34; const awW = w * 0.32; const awY = h * 0.54;
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.fillRect(awX, awY + 13, awW, 6);
      const stripes = 6;
      const stW = awW / stripes;
      for (let i = 0; i < stripes; i++) {
        const sg = ctx.createLinearGradient(0, awY, 0, awY + 14);
        sg.addColorStop(0, i % 2 === 0 ? '#de5248' : '#ffffff');
        sg.addColorStop(1, i % 2 === 0 ? '#a82d25' : '#e6d8be');
        ctx.fillStyle = sg;
        ctx.fillRect(awX + i * stW, awY, stW + 0.5, 13);
        ctx.beginPath(); ctx.arc(awX + i * stW + stW / 2, awY + 13, stW / 2, 0, Math.PI); ctx.fill();
      }
      // Double wooden doors
      const drX = w * 0.37; const drW = w * 0.26; const drY = h * 0.62; const drH = h * 0.30;
      fillRoundRect(ctx, drX, drY, drW, drH, 3, '#3b2110', '#211107', 1.5);
      fillRoundRect(ctx, drX + 3, drY + 3, drW / 2 - 4, drH - 4, 2, '#8c5a32');
      fillRoundRect(ctx, drX + drW / 2 + 1, drY + 3, drW / 2 - 4, drH - 4, 2, '#8c5a32');
      fillRoundRect(ctx, drX + 5, drY + 6, drW / 2 - 8, 16, 1.5, '#9ed6f0');
      fillRoundRect(ctx, drX + drW / 2 + 3, drY + 6, drW / 2 - 8, 16, 1.5, '#9ed6f0');
      ctx.fillStyle = '#f0cb68';
      ctx.beginPath(); ctx.arc(drX + drW / 2 - 3, drY + drH * 0.58, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(drX + drW / 2 + 3, drY + drH * 0.58, 1.8, 0, Math.PI * 2); ctx.fill();
      // Stone steps + crimson welcome mat
      fillRoundRect(ctx, drX - 4, h - 15, drW + 8, 8, 2, '#c7bdab', '#695f50', 1.2);
      fillRoundRect(ctx, drX - 8, h - 8, drW + 16, 8, 2, '#b5aa98', '#695f50', 1.2);
      fillRoundRect(ctx, drX + 4, h - 7, drW - 8, 5, 1.5, '#b84336');
      break;
    }

    case 'building_office': {
      // HERO BUILDING 2: Justin's Tech/IP Law Office — smooth slate-blue mansard roof, limestone pilasters & brass plaque!
      const bsh = ctx.createLinearGradient(0, h - 8, 0, h + 10);
      bsh.addColorStop(0, 'rgba(14, 30, 22, 0.42)'); bsh.addColorStop(1, 'rgba(14, 30, 22, 0)');
      ctx.fillStyle = bsh; ctx.fillRect(4, h - 6, w - 6, 14);

      // Granite foundation plinth
      const fg = ctx.createLinearGradient(0, h - 24, 0, h - 2);
      fg.addColorStop(0, '#99a3b0'); fg.addColorStop(1, '#5d6570');
      fillRoundRect(ctx, 6, h - 24, w - 12, 22, 3, fg, '#2b323b', 1.5);

      // Ashlar warm-limestone facade
      const wg = ctx.createLinearGradient(0, h * 0.35, 0, h - 22);
      wg.addColorStop(0, '#bdb5a6'); wg.addColorStop(0.12, '#e8e2d5'); wg.addColorStop(1, '#d4cdc0');
      fillRoundRect(ctx, 8, h * 0.35, w - 16, h * 0.65 - 20, 3, wg, '#38404a', 1.8);
      // Subtle ashlar horizontal masonry joints
      ctx.strokeStyle = 'rgba(120, 112, 98, 0.22)';
      ctx.lineWidth = 1;
      for (let sy = h * 0.44; sy < h - 26; sy += 14) {
        ctx.beginPath(); ctx.moveTo(10, sy); ctx.lineTo(w - 10, sy); ctx.stroke();
      }
      // Vertical classical limestone pilasters
      for (const px0 of [8, w * 0.31, w * 0.66, w - 17]) {
        fillRoundRect(ctx, px0, h * 0.35, 9, h * 0.65 - 20, 1.5, '#f2ede2', 'rgba(110,104,92,0.45)', 1);
      }

      // Slate-Blue Mansard Roof with Smooth Molded Cornice & Arched Dormer Window
      const rg = ctx.createLinearGradient(0, h * 0.06, 0, h * 0.35);
      rg.addColorStop(0, '#506a87'); rg.addColorStop(0.45, '#364a61'); rg.addColorStop(1, '#1e2b38');
      ctx.beginPath();
      ctx.moveTo(w * 0.08, h * 0.07);
      ctx.lineTo(w * 0.92, h * 0.07);
      ctx.lineTo(w - 2, h * 0.34);
      ctx.lineTo(2, h * 0.34);
      ctx.closePath();
      ctx.fillStyle = rg; ctx.fill();
      ctx.strokeStyle = '#18212b'; ctx.lineWidth = 2; ctx.stroke();
      // Slate shingle subtle ribs
      ctx.strokeStyle = 'rgba(148, 178, 212, 0.22)';
      ctx.lineWidth = 1.2;
      for (let ry = h * 0.14; ry < h * 0.31; ry += 9) {
        ctx.beginPath(); ctx.moveTo(10, ry); ctx.lineTo(w - 10, ry); ctx.stroke();
      }
      // Roof dormer with curved arch & glass reflection
      fillRoundRect(ctx, w * 0.39, h * 0.11, w * 0.22, 32 * s, 6, '#263445', '#151d26', 1.6);
      const dg = ctx.createLinearGradient(0, h * 0.13, 0, h * 0.27);
      dg.addColorStop(0, '#9bd6f7'); dg.addColorStop(1, '#4c86ad');
      fillRoundRect(ctx, w * 0.42, h * 0.14, w * 0.16, 22 * s, 4, dg);
      // Molded limestone cornice ledge
      fillRoundRect(ctx, 0, h * 0.32, w, 9, 2.5, '#f2ede2', '#525963', 1.5);
      ctx.fillStyle = 'rgba(20, 26, 36, 0.24)';
      ctx.fillRect(8, h * 0.32 + 9, w - 16, 6);

      // Tall Attorney Windows with Venetian Blinds & Warm Desk Lamp Glow
      for (const wx of [w * 0.11, w * 0.72]) {
        const ww = w * 0.17; const wh = 48 * s; const wy = h * 0.43;
        fillRoundRect(ctx, wx, wy, ww, wh, 3, '#28323d', '#161c24', 1.5);
        const gl = ctx.createLinearGradient(wx, wy, wx, wy + wh);
        gl.addColorStop(0, '#4d7c9e'); gl.addColorStop(0.55, '#3a5d78'); gl.addColorStop(0.6, '#e8bf72'); gl.addColorStop(1, '#fff0c4');
        fillRoundRect(ctx, wx + 2.5, wy + 2.5, ww - 5, wh - 5, 2, gl);
        // Crisp horizontal Venetian blind slats across top half
        ctx.fillStyle = 'rgba(232, 226, 212, 0.85)';
        for (let by = wy + 5; by < wy + wh * 0.55; by += 4.5) {
          ctx.fillRect(wx + 3, by, ww - 6, 2);
        }
        // Limestone window sill
        fillRoundRect(ctx, wx - 2, wy + wh - 1, ww + 4, 5, 1.5, '#f2ede2', '#6e6a61', 1);
      }

      // Slate & Gold Sign Plaque ("JUSTIN · IP LAW")
      fillRoundRect(ctx, w * 0.33, h * 0.42, w * 0.34, 17, 3, '#253445', '#151e29', 1.5);
      ctx.fillStyle = '#f2d37c';
      ctx.font = `900 ${Math.round(7.5 * s)}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('IP LAW', w * 0.5, h * 0.42 + 9);
      ctx.textAlign = 'left';

      // Mahogany Doorway + Brass Wall Plaque + Granite Steps & Handrails + Rounded Boxwood Shrubs
      const drX = w * 0.37; const drW = w * 0.26; const drY = h * 0.54; const drH = h * 0.36;
      fillRoundRect(ctx, drX, drY, drW, drH, 3, '#2b190d', '#160c06', 1.5);
      const dmg = ctx.createLinearGradient(drX, drY, drX + drW, drY + drH);
      dmg.addColorStop(0, '#784729'); dmg.addColorStop(1, '#4d2b16');
      fillRoundRect(ctx, drX + 3, drY + 3, drW - 6, drH - 4, 2, dmg);
      fillRoundRect(ctx, drX + 7, drY + 7, drW - 14, 20 * s, 2, '#8ac7e8', '#3d2210', 1);
      ctx.fillStyle = '#f5d273';
      ctx.beginPath(); ctx.arc(drX + drW - 9, drY + drH * 0.62, 2.3, 0, Math.PI * 2); ctx.fill();
      // Gleaming brass office plaque beside door
      fillRoundRect(ctx, drX + drW + 3, drY + 18, 9, 13, 1.5, '#f0cc69', '#6e5019', 1.2);
      // Granite entrance steps & iron rails
      fillRoundRect(ctx, drX - 5, h - 18, drW + 10, 9, 2, '#c5ccd4', '#4d5661', 1.2);
      fillRoundRect(ctx, drX - 9, h - 10, drW + 18, 10, 2, '#aeb7c2', '#4d5661', 1.2);
      ctx.strokeStyle = '#1f262e'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(drX - 6, h - 22); ctx.lineTo(drX - 6, h - 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(drX + drW + 6, h - 22); ctx.lineTo(drX + drW + 6, h - 2); ctx.stroke();
      // Smoothly shaded spherical boxwood hedges flanking steps
      for (const bx of [w * 0.21, w * 0.79]) {
        const bg = ctx.createRadialGradient(bx - 3, h - 24, 2, bx, h - 18, 14);
        bg.addColorStop(0, '#62b354'); bg.addColorStop(0.6, '#397d38'); bg.addColorStop(1, '#1f4f22');
        ctx.fillStyle = bg;
        ctx.beginPath(); ctx.ellipse(bx, h - 18, 13 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#1b401d'; ctx.lineWidth = 1.2; ctx.stroke();
      }
      break;
    }

    case 'newsstand': {
      // Smooth 3D Volumetric Street Newsstand with scalloped canvas awning, magazines & cast shadow
      softShadow(4, h - 10, w - 4, 14, 6);
      // Main wooden stall body & side counter
      const bodyG = ctx.createLinearGradient(0, 26, 0, h - 4);
      bodyG.addColorStop(0, '#875731'); bodyG.addColorStop(1, '#4f301a');
      fillRoundRect(ctx, 5, 24, w - 10, h - 28, 4, bodyG, '#29160b', 1.8);
      // Shaded display cavity
      fillRoundRect(ctx, 11, 28, w - 22, 30 * s, 3, '#382213');
      // Colorful stacked papers & magazines
      const papers = [
        [15, '#f7ecd6', '#c93c34'], [43, '#dcebf7', '#356ea1'],
        [71, '#fae7a8', '#d47c2a'], [99, '#f5ebd8', '#524940']
      ];
      for (const [px0, bg, hdr] of papers) {
        if (px0 + 20 > w - 12) continue;
        fillRoundRect(ctx, px0, 32, 22 * s, 24 * s, 2, bg, '#4a3524', 1);
        ctx.fillStyle = hdr; ctx.fillRect(px0 + 3, 35, 16 * s, 5 * s);
        ctx.fillStyle = '#75685a'; ctx.fillRect(px0 + 3, 43, 14 * s, 2); ctx.fillRect(px0 + 3, 48, 11 * s, 2);
      }
      // Polished counter shelf lip
      const shelfG = ctx.createLinearGradient(0, 56, 0, 64);
      shelfG.addColorStop(0, '#dea970'); shelfG.addColorStop(1, '#9e6a3a');
      fillRoundRect(ctx, 4, 56, w - 8, 8, 2.5, shelfG, '#331c0e', 1.4);
      // Sloped striped scalloped awning with cast shadow
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(2, 25, w - 4, 7);
      const count = 8;
      const sw = (w - 4) / count;
      for (let i = 0; i < count; i++) {
        const ag = ctx.createLinearGradient(0, 3, 0, 26);
        ag.addColorStop(0, i % 2 === 0 ? '#e3574d' : '#ffffff');
        ag.addColorStop(1, i % 2 === 0 ? '#a82b23' : '#e6d8be');
        ctx.fillStyle = ag;
        ctx.fillRect(2 + i * sw, 3, sw + 0.6, 21);
        ctx.beginPath(); ctx.arc(2 + i * sw + sw / 2, 24, sw / 2, 0, Math.PI); ctx.fill();
      }
      ctx.strokeStyle = '#3d1b12'; ctx.lineWidth = 1.5;
      ctx.strokeRect(2, 3, w - 4, 21);
      break;
    }

    case 'notice_board': {
      // Smooth Stardew Wooden Town Bulletin Board (2x2 tiles) with shingle mini-roof, corkboard & pinned flyers
      const shg = ctx.createRadialGradient(w / 2, h - 8, 4, w / 2, h - 8, w * 0.45);
      shg.addColorStop(0, 'rgba(14, 34, 16, 0.42)'); shg.addColorStop(1, 'rgba(14, 34, 16, 0)');
      ctx.fillStyle = shg;
      ctx.beginPath(); ctx.ellipse(w / 2, h - 8, w * 0.44, 9, 0, 0, Math.PI * 2); ctx.fill();

      // Sturdy timber posts
      fillRoundRect(ctx, 16, h * 0.56, 11, h * 0.36, 2, '#7a4d28', '#2b180c', 1.6);
      fillRoundRect(ctx, w - 27, h * 0.56, 11, h * 0.36, 2, '#7a4d28', '#2b180c', 1.6);
      // Framed corkboard
      fillRoundRect(ctx, 8, 19, w - 16, 44 * s, 4, '#8c5a32', '#2e190b', 1.8);
      const cg = ctx.createLinearGradient(12, 23, w - 12, 58);
      cg.addColorStop(0, '#c99860'); cg.addColorStop(1, '#a67642');
      fillRoundRect(ctx, 13, 24, w - 26, 34 * s, 2.5, cg);
      // 3 Pinned flyers with soft tiny paper shadows & colored pins
      const flyers = [
        [17, 27, 19, 23, '#fbf4e1', '#d94540', '#a6332e'],
        [41, 29, 17, 21, '#e8f3fc', '#3b7eb8', '#3b7eb8'],
        [62, 27, 17, 20, '#fcecc0', '#48964e', '#755c3c']
      ];
      for (const [fx, fy, fw, fh, bg, pin, line] of flyers) {
        ctx.fillStyle = 'rgba(42,24,10,0.22)'; ctx.fillRect(fx + 1.5, fy + 2, fw, fh);
        fillRoundRect(ctx, fx, fy, fw, fh, 1.5, bg, 'rgba(80,60,40,0.35)', 0.8);
        ctx.fillStyle = line; ctx.fillRect(fx + 3, fy + 7, fw - 6, 2.5); ctx.fillRect(fx + 3, fy + 12, fw - 8, 2);
        ctx.fillStyle = pin; ctx.beginPath(); ctx.arc(fx + fw / 2, fy + 2.5, 2.2, 0, Math.PI * 2); ctx.fill();
      }
      // Mini pitched shingle cap roof
      const capG = ctx.createLinearGradient(0, 4, 0, 21);
      capG.addColorStop(0, '#cf654c'); capG.addColorStop(1, '#8c3728');
      fillRoundRect(ctx, 3, 5, w - 6, 16, 4, capG, '#3d1911', 1.8);
      ctx.fillStyle = 'rgba(0,0,0,0.24)'; ctx.fillRect(8, 21, w - 16, 4);
      break;
    }

    case 'bench_h': {
      softShadow(3, 14, w - 4, h - 10, 5);
      fillRoundRect(ctx, 8, h - 14, 9, 12, 2, '#3d2413');
      fillRoundRect(ctx, w - 17, h - 14, 9, 12, 2, '#3d2413');
      const bg = ctx.createLinearGradient(0, 8, 0, h - 12);
      bg.addColorStop(0, '#c7905a'); bg.addColorStop(0.55, '#996537'); bg.addColorStop(1, '#694121');
      fillRoundRect(ctx, 3, 10, w - 6, h - 22, 4, bg, '#2b170b', 1.6);
      ctx.strokeStyle = 'rgba(54,30,14,0.45)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(6, h / 2); ctx.lineTo(w - 6, h / 2); ctx.stroke();
      break;
    }

    case 'fountain_planter': {
      softShadow(4, 14, w - 4, h - 10, 12);
      const pg = ctx.createLinearGradient(0, 18, 0, h - 4);
      pg.addColorStop(0, '#9e8f7d'); pg.addColorStop(0.6, '#756859'); pg.addColorStop(1, '#4f453b');
      fillRoundRect(ctx, 4, 18, w - 8, h - 22, 10, pg, '#2e251e', 1.8);
      fillRoundRect(ctx, 12, 24, w - 24, h - 38, 6, '#3d2b1d');
      // Lush indoor ficus tree
      ctx.fillStyle = '#6e4527'; ctx.fillRect(w / 2 - 5, 26, 10, 20);
      for (const [cx, cy, r0, col] of [
        [0.5, 0.34, 0.34, '#245929'], [0.36, 0.30, 0.24, '#3a843d'],
        [0.64, 0.32, 0.22, '#347837'], [0.50, 0.22, 0.24, '#59ab50'], [0.46, 0.18, 0.14, '#7fd16b']
      ]) {
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(w * cx, h * cy, w * r0, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }

    case 'plant_tall': {
      softShadow(8, h - 16, w - 16, 14, 8);
      const potG = ctx.createLinearGradient(10, 26, w - 10, h - 4);
      potG.addColorStop(0, '#c4724a'); potG.addColorStop(1, '#7a3c21');
      fillRoundRect(ctx, 11, 26, w - 22, h - 30, 4, potG, '#3b1d10', 1.5);
      fillRoundRect(ctx, 8, 22, w - 16, 7, 2.5, '#d48259', '#3b1d10', 1.3);
      for (const [cx, cy, r0, col] of [[0.5, 0.36, 0.32, '#275e2b'], [0.38, 0.28, 0.22, '#428e42'], [0.60, 0.30, 0.20, '#3a803b'], [0.50, 0.20, 0.20, '#69b859']]) {
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(w * cx, h * cy, w * r0, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }

    case 'street_lamp':
    case 'lamp_floor': {
      ctx.fillStyle = 'rgba(14, 24, 14, 0.34)';
      ctx.beginPath(); ctx.ellipse(w / 2, h - 6, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
      fillRoundRect(ctx, w / 2 - 4, 20, 8, h - 25, 2, '#3d3630', '#1c1815', 1.4);
      const lg = ctx.createRadialGradient(w / 2, 14, 2, w / 2, 14, 13);
      lg.addColorStop(0, '#fff9db'); lg.addColorStop(0.65, '#f6cf74'); lg.addColorStop(1, '#c9933c');
      fillRoundRect(ctx, w / 2 - 12, 4, 24, 18, 5, lg, '#332418', 1.6);
      break;
    }

    case 'wall_lamp': {
      // Wrought-iron caged bunker sconce with glass reflection & subtle warm filament flicker
      const flick = 0.90 + 0.10 * Math.sin(timeSec * 5.2 + prop.x * 1.7);
      fillRoundRect(ctx, w / 2 - 10, h / 2 - 12, 20, 24, 4, '#24201e', '#0e0b0a', 1.5);
      const lg = ctx.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, 10);
      lg.addColorStop(0, `rgba(255, 251, 224, ${flick.toFixed(2)})`);
      lg.addColorStop(0.65, '#f2be5c');
      lg.addColorStop(1, '#a86b24');
      fillRoundRect(ctx, w / 2 - 6.5, h / 2 - 8, 13, 16, 3, lg, '#4a321c', 1);
      // Protective iron cage crossbars
      ctx.strokeStyle = 'rgba(28, 22, 18, 0.72)'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(w / 2 - 7, h / 2); ctx.lineTo(w / 2 + 7, h / 2);
      ctx.moveTo(w / 2, h / 2 - 9); ctx.lineTo(w / 2, h / 2 + 9);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(w / 2 - 4, h / 2 - 6, 2.2, 4);
      break;
    }

    case 'wall_sign': {
      // Brushed dark-steel bolted underground sector nameplate with breathing status dot
      const text = prop.text || 'B2 · SEC';
      const sg = ctx.createLinearGradient(0, 12, 0, h - 10);
      sg.addColorStop(0, '#364252'); sg.addColorStop(1, '#1a212b');
      fillRoundRect(ctx, 6, 13, w - 12, 22, 4, sg, '#7488a1', 1.3);
      fillRoundRect(ctx, 9, 16, w - 18, 16, 2.5, '#0f151d');
      const ledA = 0.65 + 0.35 * Math.sin(timeSec * 2.8 + prop.x);
      ctx.fillStyle = text.startsWith('B2')
        ? `rgba(88, 222, 255, ${ledA.toFixed(2)})`
        : `rgba(242, 193, 90, ${ledA.toFixed(2)})`;
      ctx.beginPath(); ctx.arc(15, 24, 2.4, 0, Math.PI * 2); ctx.fill();
      // Corner rivets
      ctx.fillStyle = '#8fa4ba';
      for (const [rx, ry] of [[8.5, 15.5], [w - 8.5, 15.5], [8.5, 32.5], [w - 8.5, 32.5]]) {
        ctx.beginPath(); ctx.arc(rx, ry, 1.0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#dde8f5';
      ctx.font = `800 ${Math.max(9, Math.round(9.5 * s))}px ui-monospace, Menlo, monospace`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(text, w / 2 + 4, 24.5);
      ctx.textAlign = 'left';
      break;
    }

    case 'wall_vent': {
      // Recessed industrial HVAC wall exhaust grille with corner screws & drifting mist cue
      fillRoundRect(ctx, 8, 11, w - 16, 26, 3, '#1f2732', '#0f141b', 1.5);
      fillRoundRect(ctx, 11, 14, w - 22, 20, 2, '#0c1117');
      ctx.strokeStyle = '#5e728a'; ctx.lineWidth = 1.6;
      for (let vy = 17; vy <= 31; vy += 4.5) {
        ctx.beginPath(); ctx.moveTo(12, vy); ctx.lineTo(w - 12, vy); ctx.stroke();
      }
      const drift = (timeSec * 8) % 10;
      ctx.strokeStyle = `rgba(182, 224, 250, ${(0.20 * (1 - drift / 10)).toFixed(2)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(17, 36 + drift * 0.4); ctx.quadraticCurveTo(20, 40 + drift * 0.5, 18, 43 + drift * 0.6);
      ctx.moveTo(w - 17, 35 + ((drift + 4) % 10) * 0.4); ctx.lineTo(w - 16, 42 + ((drift + 4) % 10) * 0.5);
      ctx.stroke();
      break;
    }

    case 'wall_pipes': {
      // Continuous overhead brushed-stainless & iron manifold conduits with rust streaks, valves & oscillating pressure dials
      const pg1 = ctx.createLinearGradient(0, 6, 0, 14);
      pg1.addColorStop(0, '#9cb4cc'); pg1.addColorStop(0.42, '#53677c'); pg1.addColorStop(1, '#1d2631');
      ctx.fillStyle = pg1; ctx.fillRect(0, 6, w, 8);

      const pg2 = ctx.createLinearGradient(0, 17, 0, 23);
      pg2.addColorStop(0, '#6e8399'); pg2.addColorStop(0.45, '#3b4b5e'); pg2.addColorStop(1, '#171f28');
      ctx.fillStyle = pg2; ctx.fillRect(0, 17, w, 6);

      // Subtle glossy specular streak along main upper pipe
      ctx.fillStyle = 'rgba(232, 245, 255, 0.28)';
      ctx.fillRect(0, 7.5, w, 1.5);

      const activeFlow = animState.isCollecting || animState.isMonitoring;
      if (activeFlow) {
        ctx.strokeStyle = 'rgba(104, 224, 255, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([8, 12]);
        ctx.lineDashOffset = -timeSec * 22;
        ctx.beginPath(); ctx.moveTo(0, 20); ctx.lineTo(w, 20); ctx.stroke();
        ctx.setLineDash([]);
      }

      for (let px = tilePx * 0.8; px < w - tilePx * 0.6; px += tilePx * 2.5) {
        // Flanged pipe collar clamp + tiny rust drip underneath
        const rg = ctx.createLinearGradient(0, 22, 0, 34);
        rg.addColorStop(0, 'rgba(142, 72, 36, 0.42)'); rg.addColorStop(1, 'rgba(120, 60, 28, 0)');
        ctx.fillStyle = rg; ctx.fillRect(px - 2, 22, 4, 12);
        fillRoundRect(ctx, px - 3.5, 4, 7, 21, 1.5, '#1d2530', '#697d94', 1);
        ctx.fillStyle = '#8fa6bd';
        ctx.fillRect(px - 1.5, 6, 3, 1.4); ctx.fillRect(px - 1.5, 21, 3, 1.4);

        // Alternating red spoke valve wheel or live oscillating pressure dial
        if (Math.round(px / tilePx) % 2 === 0) {
          ctx.fillStyle = '#c43d39';
          ctx.beginPath(); ctx.arc(px + 14, 15, 5.8, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#471513'; ctx.lineWidth = 1.2; ctx.stroke();
          ctx.strokeStyle = '#751c19'; ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(px + 10, 15); ctx.lineTo(px + 18, 15);
          ctx.moveTo(px + 14, 11); ctx.lineTo(px + 14, 19);
          ctx.stroke();
          ctx.fillStyle = '#e8ecf2'; ctx.beginPath(); ctx.arc(px + 14, 15, 1.7, 0, Math.PI * 2); ctx.fill();
        } else {
          drawDial(
            px + 14, 15, 5.8,
            activeFlow ? -0.35 : -1.15,
            activeFlow ? 0.55 : 0.08,
            activeFlow ? 3.8 : 0.9,
            animState.hasSessionOverload || (animState.dennisTension || 0) >= 65
          );
        }
      }
      break;
    }

    case 'monitor_wall': {
      // Living Quarters 4-screen wall-mounted facility CCTV surveillance wall
      softShadow(4, 10, w - 6, h - 8, 5);
      fillRoundRect(ctx, 4, 4, w - 8, h - 8, 5, '#1b222c', '#0d1117', 1.8);
      const count = 4;
      const gap = 5;
      const sw = (w - 20 - gap * (count - 1)) / count;
      const sh = h - 18;
      const camLabels = ['C-01', 'C-02', 'BAY', 'LOCK'];
      for (let i = 0; i < count; i++) {
        const mx = 10 + i * (sw + gap);
        const sg = ctx.createLinearGradient(mx, 9, mx, 9 + sh);
        sg.addColorStop(0, '#183f54'); sg.addColorStop(1, '#0d2230');
        fillRoundRect(ctx, mx, 9, sw, sh, 2.5, sg, '#3b586e', 1);
        ctx.fillStyle = 'rgba(126, 224, 248, 0.22)';
        ctx.fillRect(mx + 4, 18, sw - 8, sh - 12);
        const scanY = 11 + ((timeSec * 14 + i * 7) % (sh - 4));
        ctx.fillStyle = 'rgba(152, 240, 255, 0.34)';
        ctx.fillRect(mx + 2, scanY, sw - 4, 1.5);
        ctx.fillStyle = '#9be8ff';
        ctx.font = `700 ${Math.max(7, Math.round(7.5 * s))}px monospace`;
        ctx.fillText(camLabels[i], mx + 3, 16);
        if ((Math.floor(timeSec * 2) + i) % 2 === 0) {
          ctx.fillStyle = '#ff4d4d';
          ctx.beginPath(); ctx.arc(mx + sw - 5, 13, 1.8, 0, Math.PI * 2); ctx.fill();
        }
      }
      break;
    }

    case 'range_hood': {
      // Commercial brushed-stainless kitchen exhaust hood
      const hg = ctx.createLinearGradient(0, 6, 0, h - 4);
      hg.addColorStop(0, '#9db0c2'); hg.addColorStop(0.55, '#68798a'); hg.addColorStop(1, '#394552');
      fillRoundRect(ctx, 4, 6, w - 8, h - 10, 4, hg, '#1e262f', 1.6);
      ctx.fillStyle = 'rgba(255, 228, 165, 0.65)';
      ctx.fillRect(10, h - 8, w - 20, 3);
      break;
    }

    case 'wall_timer': {
      // Training Ground LED round timer linked to active training state (idle = dim STBY)
      const active = !!animState.isTraining;
      fillRoundRect(ctx, 6, 8, w - 12, h - 14, 5, '#151a22', '#4f6075', 1.6);
      fillRoundRect(ctx, 10, 12, w - 20, h - 22, 3, '#080c11');
      if (active) {
        const sec = 59 - (Math.floor(timeSec) % 60);
        const disp = `02:${String(sec).padStart(2, '0')}`;
        ctx.fillStyle = '#ff5449';
        ctx.font = `900 ${Math.max(12, Math.round(13 * s))}px ui-monospace, Menlo, monospace`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(disp, w * 0.42, h / 2 + 1);
        ctx.fillStyle = '#f5b841';
        ctx.font = `800 ${Math.max(9, Math.round(9 * s))}px monospace`;
        ctx.fillText('R4', w * 0.78, h / 2 + 1);
      } else {
        const dimA = 0.42 + 0.25 * Math.sin(timeSec * 1.8);
        ctx.fillStyle = `rgba(245, 184, 65, ${dimA.toFixed(2)})`;
        ctx.font = `800 ${Math.max(10, Math.round(10.5 * s))}px ui-monospace, Menlo, monospace`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('--:--', w * 0.42, h / 2 + 1);
        ctx.fillStyle = 'rgba(130, 152, 178, 0.7)';
        ctx.font = `700 ${Math.max(7.5, Math.round(7.5 * s))}px monospace`;
        ctx.fillText('IDLE', w * 0.77, h / 2 + 1);
      }
      ctx.textAlign = 'left';
      break;
    }

    case 'corridor_guide': {
      // Containment Wing recessed central steel walkway with specular reflections, scuffs & amber trim
      const cg = ctx.createLinearGradient(0, 0, w, 0);
      cg.addColorStop(0, '#18202b'); cg.addColorStop(0.14, '#2a3645');
      cg.addColorStop(0.5, '#374659'); cg.addColorStop(0.86, '#2a3645'); cg.addColorStop(1, '#18202b');
      fillRoundRect(ctx, 2, 0, w - 4, h, 4, cg);
      ctx.fillStyle = 'rgba(214, 158, 62, 0.45)';
      ctx.fillRect(5, 4, 3, h - 8);
      ctx.fillRect(w - 8, 4, 3, h - 8);
      // Hairline floor plate joints + corner bolts
      for (let ry = tilePx * 0.8; ry < h - 12; ry += tilePx * 2.1) {
        const rg = ctx.createRadialGradient(w / 2, ry, 4, w / 2, ry, w * 0.72);
        rg.addColorStop(0, 'rgba(182, 224, 255, 0.16)');
        rg.addColorStop(1, 'rgba(182, 224, 255, 0)');
        ctx.fillStyle = rg;
        ctx.fillRect(6, ry - 24, w - 12, 48);
        ctx.strokeStyle = 'rgba(14, 20, 28, 0.62)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(8, ry + 26); ctx.lineTo(w - 8, ry + 26); ctx.stroke();
        ctx.fillStyle = '#5c718a';
        ctx.fillRect(10, ry + 22, 2.5, 2.5); ctx.fillRect(w - 12.5, ry + 22, 2.5, 2.5);
      }
      break;
    }

    case 'hazard_stripe': {
      // Worn diagonal industrial yellow-and-black caution floor marking with boot scuff marks
      ctx.save();
      roundRectPath(ctx, 2, h * 0.34, w - 4, h * 0.32, 3);
      ctx.clip();
      ctx.fillStyle = '#1b2026';
      ctx.fillRect(2, h * 0.34, w - 4, h * 0.32);
      ctx.fillStyle = 'rgba(224, 172, 48, 0.80)';
      for (let sx = -h; sx < w + h; sx += 18) {
        ctx.beginPath();
        ctx.moveTo(sx, h * 0.34); ctx.lineTo(sx + 9, h * 0.34);
        ctx.lineTo(sx + 1, h * 0.66); ctx.lineTo(sx - 8, h * 0.66);
        ctx.closePath(); ctx.fill();
      }
      // Subtle distressed scuff patches
      ctx.fillStyle = 'rgba(22, 28, 34, 0.38)';
      ctx.fillRect(w * 0.22, h * 0.38, 12, 5);
      ctx.fillRect(w * 0.66, h * 0.50, 18, 6);
      ctx.restore();
      fillRoundRect(ctx, 2, h * 0.34, w - 4, h * 0.32, 3, null, 'rgba(14, 18, 24, 0.72)', 1.2);
      break;
    }

    case 'floor_drain': {
      fillRoundRect(ctx, 11, 11, w - 22, h - 22, 4, '#242e3a', '#596d82', 1.4);
      ctx.fillStyle = '#0d1218';
      for (let dy = 15; dy < h - 15; dy += 5) {
        ctx.fillRect(15, dy, w - 30, 2.5);
      }
      // Faint damp ring around drain
      ctx.strokeStyle = 'rgba(92, 130, 158, 0.25)'; ctx.lineWidth = 1.5;
      ctx.strokeRect(9.5, 9.5, w - 19, h - 19);
      break;
    }

    case 'floor_wear': {
      const wg = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, Math.max(w, h) * 0.48);
      wg.addColorStop(0, 'rgba(16, 20, 26, 0.26)');
      wg.addColorStop(1, 'rgba(16, 20, 26, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath(); ctx.ellipse(w / 2, h / 2, w * 0.46, h * 0.38, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(14, 18, 24, 0.28)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(w * 0.22, h * 0.42); ctx.quadraticCurveTo(w * 0.48, h * 0.34, w * 0.72, h * 0.56); ctx.stroke();
      ctx.strokeStyle = 'rgba(155, 178, 204, 0.14)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(w * 0.32, h * 0.62); ctx.lineTo(w * 0.58, h * 0.48); ctx.stroke();
      break;
    }

    case 'floor_conduit': {
      // Heavy ribbed floor cable/tubing channel with animated glowing fluid tracer when active
      const midY = h * 0.52;
      const midX = w * 0.46;
      const active = !!animState.isCollecting || !!animState.isMonitoring;
      ctx.strokeStyle = '#18202a'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(w * 0.14, midY); ctx.lineTo(w * 0.86, midY);
      ctx.moveTo(midX, 8); ctx.lineTo(midX, h - 10);
      ctx.stroke();
      ctx.strokeStyle = '#53677d'; ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(w * 0.14, midY); ctx.lineTo(w * 0.86, midY);
      ctx.moveTo(midX, 8); ctx.lineTo(midX, h - 10);
      ctx.stroke();
      // Transparent cyan telemetry conduit line
      ctx.strokeStyle = active ? 'rgba(98, 232, 255, 0.85)' : 'rgba(88, 198, 228, 0.40)';
      ctx.lineWidth = 2.2;
      if (active) {
        ctx.setLineDash([7, 8]);
        ctx.lineDashOffset = -timeSec * 34;
      }
      ctx.beginPath();
      ctx.moveTo(w * 0.14, midY - 3); ctx.lineTo(w * 0.86, midY - 3);
      ctx.moveTo(midX - 3, 8); ctx.lineTo(midX - 3, h - 10);
      ctx.stroke();
      // Golden essence return conduit line (chair -> tanks)
      ctx.strokeStyle = animState.isCollecting ? 'rgba(255, 206, 98, 0.92)' : 'rgba(220, 168, 68, 0.36)';
      ctx.lineWidth = 2.2;
      if (animState.isCollecting) {
        ctx.setLineDash([6, 7]);
        ctx.lineDashOffset = -timeSec * 40;
      }
      ctx.beginPath();
      ctx.moveTo(w * 0.42, midY + 3); ctx.lineTo(w * 0.86, midY + 3);
      ctx.stroke();
      ctx.setLineDash([]);
      for (const [cx, cy] of [[w * 0.28, midY], [w * 0.68, midY], [midX, h * 0.25]]) {
        fillRoundRect(ctx, cx - 5.5, cy - 6.5, 11, 13, 2, '#323e4d', '#141a22', 1.2);
        ctx.fillStyle = '#8fa4ba';
        ctx.fillRect(cx - 3.5, cy - 4.5, 1.8, 1.8); ctx.fillRect(cx + 1.8, cy + 2.8, 1.8, 1.8);
      }
      break;
    }

    case 'insulation_mat': {
      // Dennis's Cell: heavy black ribbed dielectric rubber floor mat + yellow high-voltage edge + GND symbol
      softShadow(2, 4, w - 4, h - 4, 6);
      fillRoundRect(ctx, 2, 2, w - 4, h - 4, 6, '#1c2129', '#e5b832', 2.4);
      fillRoundRect(ctx, 7, 7, w - 14, h - 14, 4, '#242b35', '#12161c', 1.2);
      // Ribbed rubber tread texture
      ctx.strokeStyle = 'rgba(130, 152, 178, 0.14)'; ctx.lineWidth = 1.5;
      for (let ry = 14; ry < h - 12; ry += 8) {
        ctx.beginPath(); ctx.moveTo(11, ry); ctx.lineTo(w - 11, ry); ctx.stroke();
      }
      // Crisp yellow grounding & high-voltage insignia
      ctx.strokeStyle = 'rgba(242, 198, 68, 0.72)'; ctx.lineWidth = 2;
      const gx = w * 0.50; const gy = h * 0.56;
      ctx.beginPath();
      ctx.moveTo(gx, gy - 11); ctx.lineTo(gx, gy);
      ctx.moveTo(gx - 10, gy); ctx.lineTo(gx + 10, gy);
      ctx.moveTo(gx - 6, gy + 5); ctx.lineTo(gx + 6, gy + 5);
      ctx.moveTo(gx - 3, gy + 10); ctx.lineTo(gx + 3, gy + 10);
      ctx.stroke();
      break;
    }

    case 'cell_zone_jason':
    case 'cell_zone_dennis':
    case 'cell_zone_ethan':
    case 'cell_zone_nolan': {
      const cfg = {
        cell_zone_jason: ['rgba(184, 56, 56, 0.14)', '#cf5151', '01 · JASON · 加固', true, 'C-01'],
        cell_zone_dennis: ['rgba(58, 206, 240, 0.14)', '#50d8f8', '02 · DENNIS · 绝缘', false, 'C-02'],
        cell_zone_ethan: ['rgba(132, 150, 224, 0.15)', '#9aa8e6', '03 · ETHAN · 符文', true, 'C-03'],
        cell_zone_nolan: ['rgba(232, 148, 84, 0.16)', '#ed9047', '04 · NOLAN · 防火', false, 'C-04']
      }[prop.type];

      if (prop.type === 'cell_zone_nolan') {
        fillRoundRect(ctx, 2, 2, w - 4, h - 4, 6, 'rgba(134, 128, 122, 0.24)', cfg[1], 1.8);
        ctx.strokeStyle = 'rgba(210, 195, 178, 0.18)'; ctx.lineWidth = 1;
        for (let tx = tilePx; tx < w - 4; tx += tilePx * 0.5) {
          ctx.beginPath(); ctx.moveTo(tx, 4); ctx.lineTo(tx, h - 4); ctx.stroke();
        }
        for (let ty = tilePx * 0.5; ty < h - 4; ty += tilePx * 0.5) {
          ctx.beginPath(); ctx.moveTo(4, ty); ctx.lineTo(w - 4, ty); ctx.stroke();
        }
        // Subtle heat scorch + crack near center
        const sc = ctx.createRadialGradient(w * 0.42, h * 0.65, 2, w * 0.42, h * 0.65, 24);
        sc.addColorStop(0, 'rgba(28, 18, 14, 0.40)'); sc.addColorStop(1, 'rgba(28, 18, 14, 0)');
        ctx.fillStyle = sc; ctx.beginPath(); ctx.arc(w * 0.42, h * 0.65, 24, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(20, 16, 14, 0.50)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(w * 0.34, h * 0.56); ctx.lineTo(w * 0.41, h * 0.64); ctx.lineTo(w * 0.48, h * 0.61); ctx.stroke();
      } else {
        fillRoundRect(ctx, 2, 2, w - 4, h - 4, 6, cfg[0], cfg[1], 1.8);
      }

      // Subtle dungeon stone/concrete hairline fractures inside every cell
      ctx.strokeStyle = 'rgba(12, 16, 22, 0.42)'; ctx.lineWidth = 1;
      const fx = cfg[3] ? w * 0.52 : w * 0.48;
      ctx.beginPath();
      ctx.moveTo(fx, 10); ctx.lineTo(fx + 9, 26); ctx.lineTo(fx + 3, 40);
      ctx.moveTo(fx + 9, 26); ctx.lineTo(fx + 22, 30);
      ctx.stroke();

      // Wall/floor iron mounting ring + gently swaying restraint chain & shackle near inner wall
      const ringX = cfg[3] ? 16 : w - 16;
      const ringY = 14;
      fillRoundRect(ctx, ringX - 6, ringY - 6, 12, 12, 2.5, '#2b3542', '#64768c', 1.1);
      ctx.strokeStyle = '#9db1c7'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(ringX, ringY, 3.6, 0, Math.PI * 2); ctx.stroke();
      const tens = animState.cellTension?.[cfg[4]] ?? 0;
      const swaySpeed = tens >= 60 ? 2.4 : 1.1;
      const swayAmp = tens >= 60 ? 0.14 : 0.06;
      drawChain(ringX, ringY + 3, 4, 5.5, swayAmp, swaySpeed, prop.y, true);

      if (prop.type === 'cell_zone_ethan') {
        // Pulsing etched silver-indigo arcane suppression rune circle
        const rcx = w * 0.74; const rcy = h * 0.56; const rr = tilePx * 0.82;
        const rPulse = 0.42 + 0.18 * Math.sin(timeSec * 2.2);
        ctx.strokeStyle = `rgba(164, 182, 248, ${rPulse.toFixed(2)})`; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(rcx, rcy, rr, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = `rgba(164, 182, 248, ${(rPulse * 0.7).toFixed(2)})`; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(rcx, rcy, rr * 0.72, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a1 = (k * Math.PI) / 3;
          const a2 = ((k + 2) * Math.PI) / 3;
          ctx.moveTo(rcx + Math.cos(a1) * rr * 0.72, rcy + Math.sin(a1) * rr * 0.72);
          ctx.lineTo(rcx + Math.cos(a2) * rr * 0.72, rcy + Math.sin(a2) * rr * 0.72);
        }
        ctx.stroke();
        ctx.fillStyle = `rgba(195, 212, 255, ${(0.55 + 0.25 * Math.sin(timeSec * 3.1)).toFixed(2)})`;
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4;
          ctx.beginPath(); ctx.arc(rcx + Math.cos(a) * rr * 0.86, rcy + Math.sin(a) * rr * 0.86, 2, 0, Math.PI * 2); ctx.fill();
        }
      }

      if (prop.type === 'cell_zone_jason') {
        // Reinforced bolted steel floor tie-down anchor plates with short shackle chain
        for (const [ax, ay] of [[w * 0.72, h * 0.34], [w * 0.72, h * 0.76]]) {
          fillRoundRect(ctx, ax - 7.5, ay - 7.5, 15, 15, 2.5, '#2b3543', '#6e8199', 1.2);
          ctx.fillStyle = '#8aa0b8';
          ctx.fillRect(ax - 5.5, ay - 5.5, 1.8, 1.8); ctx.fillRect(ax + 3.8, ay + 3.8, 1.8, 1.8);
          ctx.strokeStyle = '#a8bdd4'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(ax, ay, 3.8, 0, Math.PI * 2); ctx.stroke();
        }
        drawChain(w * 0.72, h * 0.34 + 3, 2, 5, 0.08, 1.2, 1.1, true);
      }

      if (prop.type === 'cell_zone_nolan') {
        // Second subtle thermal restraint ring along far right wall
        drawChain(w - 16, h * 0.42, 3, 5, 0.07, 1.0, 2.1, true);
      }

      // Corridor-facing cell sector badge at unobstructed bottom corner
      const bw = 114 * s;
      const bx = cfg[3] ? w - bw - 8 : 8;
      const by = h - 25;
      fillRoundRect(ctx, bx, by, bw, 19, 4, 'rgba(14, 20, 29, 0.92)', cfg[1], 1.3);
      ctx.fillStyle = '#ebf2fa';
      ctx.font = `800 ${Math.max(9.5, Math.round(9.5 * s))}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(cfg[2], bx + bw / 2, by + 10);
      ctx.textAlign = 'left';
      break;
    }

    case 'glass_wall_v': {
      // Sleeker bolted steel observation bulkhead (never swallows corridor NPCs), rust drips & state-linked lock LED
      softShadow(17, 4, 16, h, 3);
      fillRoundRect(ctx, 14, 0, 20, h, 3, '#222c38', '#0e131a', 1.6);
      // Slight rust streaks along bulkhead seams
      const rGrad = ctx.createLinearGradient(0, 18, 0, 42);
      rGrad.addColorStop(0, 'rgba(145, 76, 38, 0.36)'); rGrad.addColorStop(1, 'rgba(120, 62, 30, 0)');
      ctx.fillStyle = rGrad; ctx.fillRect(15, 18, 3, 24);
      // Tinted armored glass viewing window
      const gg = ctx.createLinearGradient(18, 0, 30, 0);
      gg.addColorStop(0, '#2a4559'); gg.addColorStop(0.35, '#72c2e8'); gg.addColorStop(0.62, '#d4f4ff'); gg.addColorStop(1, '#263c4f');
      fillRoundRect(ctx, 18, 6, 12, h - 12, 2, gg, '#141e29', 1.2);
      // Double diagonal glass glare reflections + armored wire mesh hints
      ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
      ctx.beginPath(); ctx.moveTo(19, 24); ctx.lineTo(29, 14); ctx.lineTo(29, 20); ctx.lineTo(19, 30); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.beginPath(); ctx.moveTo(19, h - 28); ctx.lineTo(29, h - 38); ctx.lineTo(29, h - 33); ctx.lineTo(19, h - 23); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1b2430';
      for (let my = tilePx; my < h - 8; my += tilePx) {
        ctx.fillRect(14, my - 3, 20, 6);
        ctx.fillStyle = '#7e93ab';
        ctx.fillRect(15.5, my - 1.5, 2, 2); ctx.fillRect(30.5, my - 1.5, 2, 2);
        ctx.fillStyle = '#1b2430';
      }
      // Numbered cell code plaque
      if (prop.code) {
        fillRoundRect(ctx, 11, 4, 26, 14, 2.5, '#151c26', '#72879e', 1.1);
        ctx.fillStyle = '#ebf3fc';
        ctx.font = `800 ${Math.max(8, Math.round(8 * s))}px monospace`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(prop.code, 24, 11.5);
        ctx.textAlign = 'left';
      }
      // State-linked electronic access LED (green aftercare, cyan idle, pulsing amber engaged, crimson high tension/overload)
      const tens = animState.cellTension?.[prop.code] ?? 0;
      const lockSt = animState.cellLockState?.[prop.code] || 'IDLE';
      const blinkFast = Math.sin(timeSec * 6.5) > 0;
      const ledCol = (lockSt === 'OVERLOAD' || tens >= 65)
        ? (blinkFast ? '#ff4a44' : '#7a1c19')
        : lockSt === 'AFTERCARE' ? '#58e396'
        : (lockSt === 'ENGAGED' || lockSt === 'PEAK') ? (Math.sin(timeSec * 3.5) > 0 ? '#f5b841' : '#8a621c')
        : (Math.sin(timeSec * 1.4 + prop.y) > 0 ? '#58deff' : '#2a6f8a');
      ctx.fillStyle = ledCol;
      ctx.beginPath(); ctx.arc(24, h - 10, 2.9, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.7; ctx.stroke();
      break;
    }

    case 'cell_door_v': {
      // Heavy sliding steel cell doorway with iron grating bars, deadbolt lock & color-changing access keypad
      fillRoundRect(ctx, 13, 2, 22, h - 4, 3, '#283340', '#11171f', 1.4);
      ctx.fillStyle = '#141a22'; ctx.fillRect(19, 6, 10, h - 12);
      // Horizontal iron security bars inside door frame
      ctx.strokeStyle = '#6f849c'; ctx.lineWidth = 1.5;
      for (let by = 12; by < h - 10; by += 7) {
        ctx.beginPath(); ctx.moveTo(18, by); ctx.lineTo(30, by); ctx.stroke();
      }
      // Top/bottom steel jambs + heavy brass/iron padlock body
      fillRoundRect(ctx, 11, 2, 26, 8, 2, '#3e4e61', '#141a22', 1.2);
      fillRoundRect(ctx, 11, h - 10, 26, 8, 2, '#3e4e61', '#141a22', 1.2);
      fillRoundRect(ctx, 21, h / 2 - 4, 6, 8, 1.5, '#c7a24f', '#382a10', 1);
      // Access keypad LED linked to cell tension
      const dTens = animState.cellTension?.[prop.code] ?? 0;
      const keyCol = dTens >= 70
        ? (Math.sin(timeSec * 6) > 0 ? '#ff4a44' : '#7a1c19')
        : dTens >= 45 ? '#f5b841' : '#5ee39a';
      ctx.fillStyle = keyCol;
      ctx.beginPath(); ctx.arc(31.5, 6, 2.3, 0, Math.PI * 2); ctx.fill();
      break;
    }

    case 'cell_sink': {
      // Containment stainless steel wall-mounted basin, damp drip stain & safety mirror glint
      softShadow(8, 12, w - 16, h - 14, 5);
      fillRoundRect(ctx, 13, 3, w - 26, 12, 2, '#a4bace', '#2b3642', 1.2);
      ctx.fillStyle = 'rgba(255,255,255,0.52)'; ctx.fillRect(15, 5, 8, 2.8);
      const bg = ctx.createLinearGradient(0, 16, 0, h - 6);
      bg.addColorStop(0, '#c0cedb'); bg.addColorStop(1, '#58697a');
      fillRoundRect(ctx, 9, 16, w - 18, h - 22, 5, bg, '#1e2730', 1.5);
      fillRoundRect(ctx, 14, 21, w - 28, h - 32, 4, '#2f3d4a', '#1a222c', 1);
      // Drain + tiny animated drip glint
      ctx.fillStyle = '#0e141a'; ctx.beginPath(); ctx.arc(w / 2, 29, 2.1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e4edf6'; ctx.fillRect(w / 2 - 2, 16, 4, 8);
      const drip = (timeSec * 1.1 + prop.x) % 2.4;
      if (drip < 0.7) {
        ctx.fillStyle = 'rgba(130, 218, 255, 0.7)';
        ctx.beginPath(); ctx.arc(w / 2, 24 + drip * 7, 1.3, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }

    case 'grounding_panel': {
      // Dennis's Cell: copper grounding busbar, bolted steel plate, braided cable & tension-linked cyan arc pulse
      const dT = animState.dennisTension ?? 0;
      softShadow(6, 10, w - 12, h - 10, 4);
      fillRoundRect(ctx, 7, 5, w - 14, h - 12, 4, '#2b3542', '#131920', 1.6);
      // Corner rivets
      ctx.fillStyle = '#7e93aa';
      for (const [rx, ry] of [[10, 8], [w - 10, 8], [10, h - 10], [w - 10, h - 10]]) {
        ctx.beginPath(); ctx.arc(rx, ry, 1.1, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#f2c138';
      ctx.beginPath(); ctx.moveTo(w / 2, 9); ctx.lineTo(w - 13, 25); ctx.lineTo(13, 25); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#1d1c18'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#1d1c18'; ctx.font = '900 10px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('⚡', w / 2, 23); ctx.textAlign = 'left';
      fillRoundRect(ctx, 12, 28, w - 24, 5, 1.5, '#d1824b', '#5c3114', 1);
      ctx.strokeStyle = '#52c468'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(w / 2, 33); ctx.lineTo(w / 2, h - 2); ctx.stroke();
      // Live animated cyan static arc when Dennis tension >= 40
      const arcRate = dT >= 60 ? 11 : dT >= 40 ? 5 : 1.5;
      if (dT >= 35 && Math.sin(timeSec * arcRate) > 0.35) {
        ctx.strokeStyle = '#8ef0ff'; ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(14, 30.5);
        ctx.lineTo(w * 0.38, 28 + Math.sin(timeSec * 31) * 2.5);
        ctx.lineTo(w * 0.62, 33 - Math.cos(timeSec * 27) * 2.5);
        ctx.lineTo(w - 14, 30.5);
        ctx.stroke();
      }
      break;
    }

    case 'fire_suppressor': {
      // Nolan's Cell: bright red wall-mounted CO2 extinguisher, pressure dial, thermal LED & bracket rust
      softShadow(12, 14, w - 24, h - 14, 5);
      ctx.strokeStyle = '#8fa4b8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(6, 7); ctx.lineTo(w - 6, 7); ctx.stroke();
      const nHot = (animState.nolanTension ?? 0) >= 55;
      ctx.fillStyle = nHot ? (Math.sin(timeSec * 6) > 0 ? '#ff5442' : '#942019') : '#e04f4a';
      ctx.beginPath(); ctx.arc(w / 2, 7, 3.2, 0, Math.PI * 2); ctx.fill();
      const fg = ctx.createLinearGradient(14, 14, w - 14, 14);
      fg.addColorStop(0, '#f2625a'); fg.addColorStop(0.35, '#cc322b'); fg.addColorStop(0.75, '#7e1a17'); fg.addColorStop(1, '#4a0f0d');
      fillRoundRect(ctx, 15, 16, w - 30, h - 22, 6, fg, '#380b0a', 1.6);
      // Specular vertical cylinder gleam
      ctx.fillStyle = 'rgba(255, 224, 218, 0.30)'; ctx.fillRect(18, 19, 2.5, h - 29);
      fillRoundRect(ctx, w / 2 - 5, 12, 10, 5, 1.5, '#252b34');
      drawDial(w / 2, 14, 3.2, nHot ? -0.15 : -1.2, nHot ? 0.45 : 0.08, nHot ? 4 : 1, nHot);
      ctx.strokeStyle = '#1a1e24'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(w / 2 + 4, 15); ctx.quadraticCurveTo(w - 9, 19, w - 11, 31); ctx.stroke();
      fillRoundRect(ctx, 17, 25, w - 34, 8, 1.5, '#f2eee4');
      break;
    }

    case 'extraction_chair': {
      // Collection Bay centerpiece: reclining hydraulic steel-and-leather extraction chair
      // Active mode adds micro-vibration, tightening straps, progress glow halo & flowing tube fluid beads!
      const active = !!animState.isCollecting;
      const vibX = active ? Math.sin(timeSec * 48) * 0.65 : 0;
      const vibY = active ? Math.cos(timeSec * 43) * 0.45 : 0;
      ctx.save();
      ctx.translate(vibX, vibY);

      if (active) {
        // Spinning progress halo ring around chair base during active collection
        const prog = (timeSec * 0.35) % 1;
        ctx.strokeStyle = 'rgba(88, 222, 255, 0.25)';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(w / 2, h / 2, w * 0.50, h * 0.54, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(116, 238, 255, 0.85)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(w / 2, h / 2, w * 0.50, h * 0.54, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (0.22 + 0.72 * prog));
        ctx.stroke();
      }

      softShadow(8, 14, w - 12, h - 12, 10);
      // Heavy brushed-steel hydraulic floor pedestal + base mounting bolts + subtle rust edge
      const baseG = ctx.createLinearGradient(10, 12, w - 10, h - 8);
      baseG.addColorStop(0, '#788ca3'); baseG.addColorStop(0.5, '#435364'); baseG.addColorStop(1, '#202933');
      fillRoundRect(ctx, 12, 10, w - 24, h - 16, 8, baseG, '#141a22', 2);
      ctx.fillStyle = '#9db2c7';
      for (const [bx, by] of [[16, 14], [w - 16, 14], [16, h - 10], [w - 16, h - 10]]) {
        ctx.beginPath(); ctx.arc(bx, by, 1.8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(138, 72, 34, 0.28)';
      ctx.fillRect(14, h - 11, 14, 3);
      // Side chrome hydraulic rails
      fillRoundRect(ctx, 18, 14, w - 36, 6, 2, '#a4bad1', '#25313e', 1);
      fillRoundRect(ctx, 18, h - 24, w - 36, 6, 2, '#a4bad1', '#25313e', 1);

      // Contoured dark charcoal-leather cushions with stitched seam sheen
      const cushG = ctx.createLinearGradient(0, 18, 0, h - 22);
      cushG.addColorStop(0, '#495466'); cushG.addColorStop(0.45, '#2b3340'); cushG.addColorStop(1, '#191f28');
      fillRoundRect(ctx, 18, 22, 24, h - 44, 6, cushG, '#11161d', 1.6);
      fillRoundRect(ctx, 45, 18, w - 92, h - 36, 7, cushG, '#11161d', 1.8);
      fillRoundRect(ctx, w - 44, 19, 24, (h - 44) / 2 - 2, 5, cushG, '#11161d', 1.4);
      fillRoundRect(ctx, w - 44, h / 2 + 3, 24, (h - 44) / 2 - 2, 5, cushG, '#11161d', 1.4);
      // Leather stitch ribs & soft sheen
      ctx.strokeStyle = 'rgba(176, 198, 222, 0.16)'; ctx.lineWidth = 1;
      for (const lx of [53, 72, 91]) {
        if (lx < w - 52) {
          ctx.beginPath(); ctx.moveTo(lx, 22); ctx.lineTo(lx, h - 22); ctx.stroke();
        }
      }

      // Leather & brushed-steel restraint straps (visibly tighten/pulse inward when collecting!)
      const tighten = active ? (1.2 + 0.8 * Math.sin(timeSec * 3.8)) : 0;
      for (const sx of [56, w - 58]) {
        fillRoundRect(ctx, sx, 16 + tighten, 9, h - 32 - tighten * 2, 2.5, '#3b3634', '#141a22', 1.2);
        fillRoundRect(ctx, sx + 1.5, h / 2 - 6, 6, 12, 1.5, active ? '#dcecff' : '#b8c8d8', '#2a3440', 1);
      }
      for (const cy of [12, h - 22]) {
        fillRoundRect(ctx, 64, cy, 18, 10, 3.5, '#8fa4b8', '#1f2833', 1.3);
        ctx.fillStyle = active ? '#58deff' : '#242d38'; ctx.fillRect(69, cy + 2.5, 8, 5);
      }
      fillRoundRect(ctx, w - 34, 24, 9, 10, 2.5, '#9ab0c7', '#1f2833', 1.2);
      fillRoundRect(ctx, w - 34, h - 34, 9, 10, 2.5, '#9ab0c7', '#1f2833', 1.2);

      // Articulated chrome sensor boom arm + state-linked pulsing cyan light
      ctx.strokeStyle = '#a8bed4'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(w * 0.48, 8); ctx.lineTo(w * 0.56, h * 0.44); ctx.stroke();
      ctx.fillStyle = '#202a36';
      ctx.beginPath(); ctx.arc(w * 0.56, h * 0.44, 7.8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#8fa6bd'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = active
        ? (Math.sin(timeSec * 8) > 0 ? '#7cf2ff' : '#40d0f5')
        : (Math.sin(timeSec * 1.4) > 0 ? '#3b7e94' : '#224754');
      ctx.beginPath(); ctx.arc(w * 0.56, h * 0.44, active ? 4.0 : 3.0, 0, Math.PI * 2); ctx.fill();

      // Transparent outlet conduit curving to right-hand storage tanks + animated flowing fluid beads when active
      ctx.strokeStyle = 'rgba(200, 232, 250, 0.45)'; ctx.lineWidth = 4.2;
      ctx.beginPath(); ctx.moveTo(w * 0.60, h * 0.50); ctx.quadraticCurveTo(w * 0.84, h * 0.54, w - 1, h * 0.52); ctx.stroke();
      ctx.strokeStyle = active ? '#ffcb5c' : '#8f723e'; ctx.lineWidth = 2.0;
      if (active) {
        ctx.setLineDash([5, 5]);
        ctx.lineDashOffset = -timeSec * 36;
      }
      ctx.beginPath(); ctx.moveTo(w * 0.60, h * 0.50); ctx.quadraticCurveTo(w * 0.84, h * 0.54, w - 1, h * 0.52); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      break;
    }

    case 'storage_tanks': {
      // Twin vertical pressurized glass-and-steel storage tanks synced to live essenceRatio / refinedRatio!
      const active = !!animState.isCollecting;
      const essenceFill = Math.max(0.08, Math.min(0.95, animState.essenceRatio ?? 0.45));
      const refinedFill = Math.max(0.08, Math.min(0.95, animState.refinedRatio ?? 0.25));
      softShadow(6, 12, w - 10, h - 10, 8);
      const platG = ctx.createLinearGradient(0, 6, 0, h - 4);
      platG.addColorStop(0, '#5f748a'); platG.addColorStop(1, '#25303c');
      fillRoundRect(ctx, 4, 8, w - 8, h - 12, 6, platG, '#131920', 1.8);
      // Base rust streak & anchor bolts
      ctx.fillStyle = 'rgba(136, 70, 34, 0.34)'; ctx.fillRect(8, h - 10, w - 16, 3.5);
      ctx.fillStyle = '#99aec4';
      for (const [bx, by] of [[8, 12], [w - 8, 12], [8, h - 8], [w - 8, h - 8]]) {
        ctx.beginPath(); ctx.arc(bx, by, 1.5, 0, Math.PI * 2); ctx.fill();
      }

      const drawTank = (tx, fillPct, fluidTop, fluidBot, phase) => {
        const tw = w * 0.38;
        const th = h - 26;
        // Steel caps
        fillRoundRect(ctx, tx - 2, 11, tw + 4, 9, 3, '#94abc2', '#1a222b', 1.3);
        fillRoundRect(ctx, tx - 2, h - 18, tw + 4, 9, 3, '#63768a', '#1a222b', 1.3);
        // Glass cylinder cavity
        fillRoundRect(ctx, tx, 19, tw, th - 14, 4, '#14222e', '#526c82', 1.4);
        // Clipped fluid column with rippling meniscus & rising bubbles
        const maxFh = th - 18;
        const fh = Math.max(6, Math.round(maxFh * fillPct));
        const fy = 19 + (th - 16) - fh;
        const fg = ctx.createLinearGradient(tx, fy, tx + tw, fy + fh);
        fg.addColorStop(0, fluidTop); fg.addColorStop(1, fluidBot);
        ctx.save();
        roundRectPath(ctx, tx + 2, 20, tw - 4, th - 16, 3);
        ctx.clip();
        const wave = Math.sin(timeSec * (active ? 4.8 : 1.5) + phase) * (active ? 2.2 : 0.7);
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.moveTo(tx + 2, fy + wave);
        ctx.quadraticCurveTo(tx + tw * 0.5, fy - wave, tx + tw - 2, fy + wave);
        ctx.lineTo(tx + tw - 2, fy + fh + 6);
        ctx.lineTo(tx + 2, fy + fh + 6);
        ctx.closePath(); ctx.fill();
        // Bright curved meniscus rim
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(tx + 3, fy + wave);
        ctx.quadraticCurveTo(tx + tw * 0.5, fy - wave, tx + tw - 3, fy + wave);
        ctx.stroke();
        // Rising bubbles (3 when active, 1 slow bubble at standby)
        const bCount = active ? 3 : 1;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
        for (let bi = 0; bi < bCount; bi++) {
          const speed = active ? 22 + bi * 5 : 9;
          const by = fy + fh - ((timeSec * speed + bi * 13 + tx) % Math.max(8, fh - 2));
          const bx = tx + tw * (0.28 + ((bi * 0.25) % 0.5));
          ctx.beginPath(); ctx.arc(bx, by, bi === 0 ? 1.8 : 1.3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        // Graduated ml ticks + vertical glass reflection
        ctx.strokeStyle = 'rgba(230, 245, 255, 0.62)'; ctx.lineWidth = 1;
        for (let gy = 26; gy < h - 22; gy += 8) {
          ctx.beginPath(); ctx.moveTo(tx + tw - 8, gy); ctx.lineTo(tx + tw - 2, gy); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
        ctx.fillRect(tx + 4, 21, 3.2, th - 18);
        // Brass shutoff valve wheel on lower rim
        ctx.fillStyle = '#cf9e46';
        ctx.beginPath(); ctx.arc(tx + tw / 2, h - 14, 3.1, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#3b2b0e'; ctx.lineWidth = 0.9; ctx.stroke();
        // Live oscillating top pressure gauge dial
        drawDial(tx + tw / 2, 13, 4.4, active ? -0.4 : -1.25, active ? 0.52 : 0.08, active ? 4.2 : 0.8, active);
      };
      drawTank(10, essenceFill, '#ffd978', '#c97e24', 0);
      drawTank(w * 0.52, refinedFill, '#7ceeff', '#268cb3', 1.7);
      break;
    }

    case 'operator_console': {
      // Collection Bay control desk with scrolling oscilloscope waveform, live tank readouts & E-stop
      const active = !!animState.isCollecting || !!animState.isMonitoring;
      softShadow(4, 8, w - 6, h - 4, 5);
      const dg = ctx.createLinearGradient(0, 2, 0, h - 4);
      dg.addColorStop(0, '#5f7288'); dg.addColorStop(0.55, '#344252'); dg.addColorStop(1, '#1b232e');
      fillRoundRect(ctx, 3, 2, w - 6, h - 6, 5, dg, '#10161d', 1.8);
      const sw = (w - 30) / 3;
      for (let i = 0; i < 3; i++) {
        const sx = 9 + i * (sw + 6);
        fillRoundRect(ctx, sx, 6, sw, 20, 3, '#0b2230', '#486c82', 1.2);
        if (i === 0) {
          // Scrolling sinusoidal/pulse waveform
          ctx.strokeStyle = active ? '#6ef2d6' : 'rgba(110, 242, 214, 0.55)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          const steps = 10;
          for (let k = 0; k <= steps; k++) {
            const wx = sx + 3 + ((sw - 6) * k) / steps;
            const amp = active ? 5.2 : 1.4;
            const wy = 16 + Math.sin(k * 1.15 - timeSec * (active ? 7.5 : 1.8)) * amp;
            if (k === 0) ctx.moveTo(wx, wy);
            else ctx.lineTo(wx, wy);
          }
          ctx.stroke();
        } else if (i === 1) {
          for (let b = 0; b < 4; b++) {
            const bh = active
              ? 6 + Math.abs(Math.sin(timeSec * 3.8 + b * 1.3)) * 11
              : 4 + (b % 2) * 3;
            ctx.fillStyle = b === 3 && active ? '#f5b841' : '#58deff';
            ctx.fillRect(sx + 6 + b * 10, 22 - bh, 6, bh);
          }
        } else {
          // Live tank capacity readout bars synced to economy ratios
          const er = Math.max(0.08, animState.essenceRatio ?? 0.5);
          const rr = Math.max(0.08, animState.refinedRatio ?? 0.3);
          ctx.fillStyle = '#193545';
          ctx.fillRect(sx + 5, 10, sw - 10, 4);
          ctx.fillRect(sx + 5, 17, sw - 10, 4);
          ctx.fillStyle = '#f5c156'; ctx.fillRect(sx + 5, 10, (sw - 10) * er, 4);
          ctx.fillStyle = '#58deff'; ctx.fillRect(sx + 5, 17, (sw - 10) * rr, 4);
        }
      }
      // Tactile button strip with breathing status LEDs + guarded red E-stop mushroom
      for (let bx = 14; bx < w - 34; bx += 12) {
        const blink = active ? (Math.sin(timeSec * 5 + bx) > -0.2) : (Math.sin(timeSec * 1.2 + bx) > 0.4);
        ctx.fillStyle = (bx / 12) % 3 === 0 ? (blink ? '#58e396' : '#2a6645') : (blink ? '#f2c15a' : '#7a6029');
        ctx.fillRect(bx, h - 13, 6, 4);
      }
      ctx.fillStyle = '#e5b832';
      ctx.beginPath(); ctx.arc(w - 18, h - 11, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e0423d';
      ctx.beginPath(); ctx.arc(w - 18, h - 11, 3.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,220,210,0.45)';
      ctx.beginPath(); ctx.arc(w - 19, h - 12.2, 1.3, 0, Math.PI * 2); ctx.fill();
      break;
    }

    case 'med_cart': {
      // Rolling brushed-steel instrument cart with specular glass vials & coiled leather restraint straps
      softShadow(6, 12, w - 10, h - 10, 5);
      const cg = ctx.createLinearGradient(6, 4, w - 6, h - 6);
      cg.addColorStop(0, '#c8d6e3'); cg.addColorStop(0.5, '#899cad'); cg.addColorStop(1, '#4c5b6b');
      fillRoundRect(ctx, 6, 6, w - 12, h - 12, 5, cg, '#1e2730', 1.6);
      fillRoundRect(ctx, 10, 10, w - 20, h * 0.44, 3, '#e0eaf2', '#5a6c7d', 1);
      for (let vy = 15; vy < h * 0.45; vy += 9) {
        fillRoundRect(ctx, 13, vy, w - 26, 5, 2, '#6bdcff', '#284a5e', 0.9);
        ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.fillRect(15, vy + 1, 8, 1.4);
      }
      // Coiled dark leather cuffs & steel buckles on lower tray
      fillRoundRect(ctx, 10, h * 0.60, w - 20, h * 0.28, 3, '#2d292a', '#151920', 1);
      ctx.strokeStyle = '#9db1c7'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(w * 0.36, h * 0.74, 4.2, 0, Math.PI * 2); ctx.arc(w * 0.64, h * 0.74, 4.2, 0, Math.PI * 2); ctx.stroke();
      break;
    }

    case 'pullup_rig': {
      // Bolted matte-black steel power cage & restraint frame with swaying hanging rings & chains
      const active = !!animState.isTraining;
      softShadow(4, 10, w - 6, h - 8, 4);
      // Rust-flecked bolted base plates
      ctx.fillStyle = 'rgba(130, 68, 34, 0.34)';
      ctx.fillRect(4, h - 6, 12, 3); ctx.fillRect(w - 16, h - 6, 12, 3);
      fillRoundRect(ctx, 6, 4, 8, h - 8, 2, '#2d3540', '#0e1217', 1.5);
      fillRoundRect(ctx, w - 14, 4, 8, h - 8, 2, '#2d3540', '#0e1217', 1.5);
      // Anchor strap loops on stanchions
      fillRoundRect(ctx, 5, h * 0.56, 10, 4, 1, '#5e3d28', '#141920', 0.9);
      fillRoundRect(ctx, w - 15, h * 0.56, 10, 4, 1, '#5e3d28', '#141920', 0.9);
      // Top crossbeam & knurled chrome bar
      fillRoundRect(ctx, 6, 4, w - 12, 7.5, 2, '#3a4554', '#10151c', 1.4);
      fillRoundRect(ctx, 12, 16, w - 24, 4.5, 2, '#d4e2f0', '#303b47', 1.1);
      // Swaying steel chains + brass/wood gymnastic rings
      const rAmp = active ? 0.16 : 0.04;
      const rSpd = active ? 3.2 : 1.0;
      drawChain(w * 0.34, 19, 3, 4.5, rAmp, rSpd, 0, true);
      drawChain(w * 0.66, 19, 3, 4.5, rAmp, rSpd, 1.4, true);
      break;
    }

    case 'gym_gear': {
      // Cast-iron kettlebells, white magnesium chalk bowl with powder scuff & folded grey towel
      softShadow(6, 14, w - 10, h - 12, 6);
      // Light magnesium chalk dusting on floor around stand
      ctx.fillStyle = 'rgba(235, 242, 248, 0.16)';
      ctx.beginPath(); ctx.ellipse(17, 22, 13, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#333d4a'; ctx.beginPath(); ctx.arc(16, 18, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f2f5f8'; ctx.beginPath(); ctx.arc(16, 18, 6.2, 0, Math.PI * 2); ctx.fill();
      // Heavy black kettlebell with metallic sheen
      ctx.strokeStyle = '#5f6f82'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(33, 22, 5, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = '#1b222c'; ctx.beginPath(); ctx.arc(33, 30, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#5c6c80'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = 'rgba(200, 220, 240, 0.25)'; ctx.beginPath(); ctx.arc(30.5, 27.5, 2.2, 0, Math.PI * 2); ctx.fill();
      fillRoundRect(ctx, 8, 30, 16, 11, 2.5, '#8b99a8', '#2a333d', 1.2);
      ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(10, 32, 12, 2.5);
      break;
    }

    case 'tactical_rack': {
      // Leon's corner: matte-black tactical plate carrier vest, baton & neatly aligned combat boots
      softShadow(6, 10, w - 10, h - 8, 4);
      fillRoundRect(ctx, 7, 4, w - 14, h - 10, 4, '#272f3b', '#11161d', 1.6);
      // Black tactical vest silhouette with MOLLE straps
      fillRoundRect(ctx, 13, 8, w - 26, 20, 3, '#171c24', '#4a5769', 1.2);
      ctx.fillStyle = '#3c4757'; ctx.fillRect(16, 15, w - 32, 3); ctx.fillRect(16, 21, w - 32, 3);
      // Combat boots neatly paired on bottom tray
      fillRoundRect(ctx, 12, 31, 9, 7, 2, '#14171c', '#45505e', 1);
      fillRoundRect(ctx, w - 21, 31, 9, 7, 2, '#14171c', '#45505e', 1);
      break;
    }

    case 'wardrobe_suit': {
      // Marco's corner: mahogany valet coat rack with tailored dark suit jacket, burgundy tie & espresso cup
      softShadow(6, 10, w - 10, h - 8, 4);
      fillRoundRect(ctx, 7, 4, w - 14, h - 10, 4, '#593622', '#22130b', 1.6);
      // Pressed dark charcoal/plum jacket on hanger
      fillRoundRect(ctx, 12, 9, w - 24, 21, 4, '#2c2638', '#15121c', 1.2);
      ctx.fillStyle = '#faf5eb'; ctx.beginPath(); ctx.moveTo(w / 2 - 4, 10); ctx.lineTo(w / 2 + 4, 10); ctx.lineTo(w / 2, 19); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#a83238'; ctx.fillRect(w / 2 - 1.2, 11, 2.4, 8);
      // Tiny white espresso cup on valet tray
      ctx.fillStyle = '#f5efe2'; ctx.beginPath(); ctx.arc(w / 2, 35, 3.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3d2214'; ctx.beginPath(); ctx.arc(w / 2, 35, 2.2, 0, Math.PI * 2); ctx.fill();
      break;
    }

    case 'desk_hacker': {
      // Felix's corner: dual-monitor modded tech desk with code screens & glowing keyboard
      softShadow(4, 10, w - 6, h - 8, 5);
      fillRoundRect(ctx, 4, 5, w - 8, h - 10, 4, '#2b3440', '#12171f', 1.6);
      // Dual glowing cyan/green monitors
      fillRoundRect(ctx, 10, 8, w * 0.38, 17, 2.5, '#112c38', '#4a6b7d', 1.2);
      fillRoundRect(ctx, w * 0.52, 8, w * 0.38, 17, 2.5, '#132e26', '#4a7a68', 1.2);
      ctx.fillStyle = '#58deff'; ctx.fillRect(14, 12, w * 0.24, 2); ctx.fillRect(14, 17, w * 0.18, 2);
      ctx.fillStyle = '#63eb9c'; ctx.fillRect(w * 0.56, 12, w * 0.22, 2); ctx.fillRect(w * 0.56, 17, w * 0.26, 2);
      // Glowing mechanical keyboard
      fillRoundRect(ctx, w * 0.26, 29, w * 0.48, 8, 2, '#181e26', '#6982a0', 1);
      break;
    }

    case 'chess_table': {
      // Study: inlaid walnut chessboard with ivory/obsidian pieces + porcelain teapot & teacups
      softShadow(4, 10, w - 6, h - 8, 8);
      const cg = ctx.createLinearGradient(0, 6, 0, h - 6);
      cg.addColorStop(0, '#784c2e'); cg.addColorStop(1, '#452816');
      fillRoundRect(ctx, 4, 6, w - 8, h - 12, 7, cg, '#21120a', 1.8);
      // Inlaid 4x4 visual chessboard square on left half
      const bx = 12; const by = 16; const cs = 9;
      fillRoundRect(ctx, bx - 2, by - 2, cs * 4 + 4, cs * 4 + 4, 2, '#2b190d');
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#f0dfbe' : '#4a301e';
          ctx.fillRect(bx + c * cs, by + r * cs, cs, cs);
        }
      }
      // Chess pieces
      for (const [px, py, col] of [[bx + 5, by + 5, '#faf3e3'], [bx + 22, by + 13, '#faf3e3'], [bx + 13, by + 23, '#1a1c22'], [bx + 31, by + 31, '#1a1c22']]) {
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, 2.8, 0, Math.PI * 2); ctx.fill();
      }
      // Porcelain tea tray, teapot & 2 teacups on right half
      fillRoundRect(ctx, w - 38, 18, 26, h - 38, 4, '#362115', '#8f633d', 1);
      ctx.fillStyle = '#dce8e3'; ctx.beginPath(); ctx.arc(w - 25, 30, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#536e66'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#f2f7f4';
      ctx.beginPath(); ctx.arc(w - 29, h - 28, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(w - 19, h - 28, 3.2, 0, Math.PI * 2); ctx.fill();
      break;
    }

    case 'armchair': {
      // Plush tufted leather club armchair with rounded arms & soft shadow
      softShadow(5, 10, w - 8, h - 8, 8);
      const ag = ctx.createLinearGradient(0, 4, 0, h - 4);
      ag.addColorStop(0, '#85463b'); ag.addColorStop(0.6, '#612f26'); ag.addColorStop(1, '#3d1b15');
      fillRoundRect(ctx, 4, 4, w - 8, h - 8, 9, ag, '#24100d', 1.8);
      fillRoundRect(ctx, 11, 14, w - 22, h - 20, 5, '#965245', '#47211a', 1.2);
      break;
    }

    case 'counter_prep': {
      // Commercial kitchen stainless prep station with walnut cutting board, fresh veggies/steak, knife block & stacked dishes
      softShadow(2, 8, w - 4, h - 4, 4);
      const cg = ctx.createLinearGradient(0, 4, 0, h - 4);
      cg.addColorStop(0, '#a3b3c4'); cg.addColorStop(0.65, '#728294'); cg.addColorStop(1, '#465361');
      fillRoundRect(ctx, 2, 4, w - 4, h - 8, 4, cg, '#202830', 1.8);
      // Cutting board + fresh ingredients (greens & protein)
      fillRoundRect(ctx, 8, 10, 34, 22, 3, '#c48d56', '#694321', 1.2);
      ctx.fillStyle = '#5da84e'; ctx.beginPath(); ctx.arc(18, 19, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d9534f'; ctx.beginPath(); ctx.ellipse(30, 22, 7, 4.5, 0.2, 0, Math.PI * 2); ctx.fill();
      // Stacked ceramic plates + upright knife block
      ctx.fillStyle = '#faf4e6'; ctx.beginPath(); ctx.arc(w - 22, 22, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#9ca7b0'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(w - 22, 21, 7.5, 0, Math.PI * 2); ctx.fill();
      fillRoundRect(ctx, w - 44, 9, 12, 14, 2, '#7d4f2a', '#3b210e', 1.1);
      break;
    }

    case 'bio_scanner': {
      // Access Airlock sleek biometric scanner pedestal + animated horizontal cyan scan beam across floor
      softShadow(6, 12, w - 10, h - 10, 5);
      const sg = ctx.createLinearGradient(6, 4, w - 6, h - 6);
      sg.addColorStop(0, '#4e6073'); sg.addColorStop(1, '#232e3b');
      fillRoundRect(ctx, 8, 8, w - 16, h - 14, 5, sg, '#10161e', 1.8);
      // Glowing cyan palm-print pad
      fillRoundRect(ctx, 13, 18, w - 26, 26, 4, '#0c2636', '#58deff', 1.3);
      ctx.fillStyle = 'rgba(88, 222, 255, 0.72)';
      ctx.beginPath(); ctx.arc(w / 2, 32, 6, 0, Math.PI * 2); ctx.fill();
      // Animated horizontal laser beam projecting left across the airlock runway
      const scanOff = Math.sin(timeSec * 3.2) * 14;
      const beamG = ctx.createLinearGradient(-tilePx * 3.2, 0, 8, 0);
      beamG.addColorStop(0, 'rgba(88, 222, 255, 0.06)');
      beamG.addColorStop(0.5, 'rgba(88, 222, 255, 0.42)');
      beamG.addColorStop(1, 'rgba(130, 240, 255, 0.78)');
      ctx.strokeStyle = beamG; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(8, h * 0.5 + scanOff); ctx.lineTo(-tilePx * 3.1, h * 0.5 + scanOff); ctx.stroke();
      break;
    }

    // --- LIVED-IN PERSONAL CLUTTER TRACES (non-solid, soft grounded shadows) ---
    case 'clutter_felix': {
      // Felix's crinkled snack chip bag, energy drink can & looping tangled USB/data cables
      ctx.strokeStyle = '#181e28'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(6, 32); ctx.bezierCurveTo(18, 12, 28, 42, 42, 24); ctx.stroke();
      ctx.strokeStyle = '#4ad2f5'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(10, 38); ctx.bezierCurveTo(22, 26, 34, 42, 44, 30); ctx.stroke();
      // Crinkled red-orange chip bag
      softShadow(12, 16, 16, 18, 3);
      fillRoundRect(ctx, 12, 14, 15, 18, 3, '#e0583c', '#5e1d10', 1.2);
      ctx.fillStyle = '#ffd559'; ctx.fillRect(14, 19, 11, 6);
      // Energy drink can
      fillRoundRect(ctx, 31, 14, 8, 13, 2, '#52cf7c', '#184729', 1.1);
      ctx.fillStyle = '#dce6ef'; ctx.fillRect(32, 14, 6, 2.5);
      break;
    }

    case 'clutter_nolan': {
      // Nolan's open chemistry notebook with tiny graph notes, faint charred corner & brass pen
      softShadow(10, 14, 28, 22, 3);
      fillRoundRect(ctx, 9, 12, 28, 21, 2.5, '#3b2c22', '#1a120d', 1.3);
      fillRoundRect(ctx, 11, 14, 11, 17, 1, '#f7edd6');
      fillRoundRect(ctx, 24, 14, 11, 17, 1, '#f7edd6');
      // Tiny notes & tiny scorched upper-right corner
      ctx.fillStyle = '#6b5e50'; ctx.fillRect(13, 18, 7, 1.5); ctx.fillRect(13, 22, 6, 1.5); ctx.fillRect(26, 19, 7, 1.5);
      ctx.fillStyle = 'rgba(42, 24, 14, 0.72)'; ctx.beginPath(); ctx.arc(34, 15, 3.2, 0, Math.PI * 2); ctx.fill();
      // Brass pen resting diagonally
      ctx.strokeStyle = '#d9a848'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(31, 34); ctx.lineTo(41, 24); ctx.stroke();
      break;
    }

    case 'clutter_ethan': {
      // Ethan's worn chestnut leather baseball glove cradling a stitched white baseball
      ctx.fillStyle = 'rgba(12, 16, 20, 0.34)';
      ctx.beginPath(); ctx.ellipse(24, 29, 14, 9, 0, 0, Math.PI * 2); ctx.fill();
      const lg = ctx.createRadialGradient(20, 21, 2, 23, 25, 14);
      lg.addColorStop(0, '#b57242'); lg.addColorStop(0.7, '#804924'); lg.addColorStop(1, '#4f2a13');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.ellipse(23, 25, 13, 10, -0.25, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#331a0b'; ctx.lineWidth = 1.4; ctx.stroke();
      // White baseball tucked inside pocket with red stitch arc
      ctx.fillStyle = '#faf7f0'; ctx.beginPath(); ctx.arc(26, 24, 5.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c93a36'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(25, 24, 3.2, -0.8, 0.8); ctx.stroke();
      break;
    }

    case 'clutter_dennis': {
      // Dennis's folded cobalt/red streetwear hoodie & crisp white high-top sneakers
      softShadow(6, 18, 22, 16, 4);
      fillRoundRect(ctx, 6, 15, 20, 16, 4, '#2d5078', '#152538', 1.3);
      ctx.fillStyle = '#e04e48'; ctx.fillRect(8, 21, 16, 4);
      // Pair of crisp white sneakers
      fillRoundRect(ctx, 29, 16, 11, 7, 3, '#f2f6fa', '#283240', 1.1);
      fillRoundRect(ctx, 30, 26, 11, 7, 3, '#f2f6fa', '#283240', 1.1);
      ctx.fillStyle = '#58deff'; ctx.fillRect(32, 19, 5, 2); ctx.fillRect(33, 29, 5, 2);
      break;
    }

    case 'clutter_jason': {
      // Jason's folded crimson workout jersey & coiled white boxing hand-wraps
      softShadow(8, 16, 22, 16, 4);
      fillRoundRect(ctx, 8, 14, 21, 16, 4, '#bd3636', '#541515', 1.3);
      ctx.fillStyle = '#f2ede2'; ctx.fillRect(14, 16, 9, 3);
      // Coiled white athletic wrist wraps
      ctx.fillStyle = '#ece6da'; ctx.beginPath(); ctx.arc(34, 28, 6.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#999082'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.beginPath(); ctx.arc(34, 28, 3, 0, Math.PI * 2); ctx.stroke();
      break;
    }

    case 'sofa_h': {
      // Deep tufted dark-leather bunker sofa with stitched cushions, throw blanket & wide shadow
      softShadow(4, 12, w - 6, h - 6, 9);
      const sg = ctx.createLinearGradient(0, 3, 0, h - 4);
      sg.addColorStop(0, '#784237'); sg.addColorStop(0.55, '#592e25'); sg.addColorStop(1, '#3b1c16');
      fillRoundRect(ctx, 2, 3, w - 4, h - 7, 8, sg, '#21100c', 1.8);
      // Three stitched seat cushions
      const cw = (w - 28) / 3;
      for (let i = 0; i < 3; i++) {
        const cx = 12 + i * (cw + 2);
        fillRoundRect(ctx, cx, 15, cw, h - 22, 4, '#874c3f', '#422019', 1.2);
      }
      // Ochre throw pillow + draped charcoal blanket on armrest
      fillRoundRect(ctx, 16, 9, 19, 13, 4, '#e0b05e', '#664319', 1.2);
      fillRoundRect(ctx, w - 28, 6, 16, h - 14, 3, '#3b4a5e', '#1a222e', 1.1);
      break;
    }

    case 'sofa_v': {
      softShadow(6, 6, w - 6, h - 6, 7);
      const sg = ctx.createLinearGradient(4, 0, w - 4, 0);
      sg.addColorStop(0, '#6e3b31'); sg.addColorStop(0.65, '#85493d'); sg.addColorStop(1, '#4a251e');
      fillRoundRect(ctx, 4, 4, w - 8, h - 8, 7, sg, '#21100c', 1.8);
      for (let cy = 12; cy < h - 18; cy += (h - 24) / 2) {
        fillRoundRect(ctx, 12, cy, w - 20, (h - 28) / 2, 4, '#8c5042', '#422019', 1.1);
      }
      break;
    }

    case 'coffee_table':
    case 'desk_small': {
      softShadow(4, 10, w - 6, h - 8, 6);
      const tg = ctx.createLinearGradient(0, 6, 0, h - 6);
      tg.addColorStop(0, '#b57e4d'); tg.addColorStop(0.7, '#875833'); tg.addColorStop(1, '#54341b');
      fillRoundRect(ctx, 4, 6, w - 8, h - 12, 5, tg, '#26150b', 1.6);
      // Coaster mug & open folded dossier/notebook
      ctx.fillStyle = '#f5ebd6'; ctx.beginPath(); ctx.arc(17, 19, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5c3822'; ctx.beginPath(); ctx.arc(17, 19, 3, 0, Math.PI * 2); ctx.fill();
      if (w > 60) {
        fillRoundRect(ctx, w - 36, 13, 22, 16, 2, '#f2e6cc', '#786956', 1);
        ctx.fillStyle = '#8c7a64'; ctx.fillRect(w - 33, 17, 14, 2); ctx.fillRect(w - 33, 22, 11, 2);
      }
      break;
    }

    case 'desk_wood':
    case 'desk_exec': {
      softShadow(4, 10, w - 6, h - 6, 6);
      const dg = ctx.createLinearGradient(0, 4, 0, h - 6);
      dg.addColorStop(0, '#9e683d'); dg.addColorStop(0.7, '#704626'); dg.addColorStop(1, '#452814');
      fillRoundRect(ctx, 4, 4, w - 8, h - 10, 5, dg, '#21120a', 1.8);
      // Leather desk blotter & dossier papers
      fillRoundRect(ctx, 14, 13, 30, 20, 2, '#283630', '#16201c', 1);
      fillRoundRect(ctx, 18, 16, 22, 14, 1.5, '#f5ead0', '#8c7e6a', 0.9);
      // Green-shade brass banker's lamp (left/top)
      ctx.fillStyle = '#d9b052'; ctx.beginPath(); ctx.arc(w * 0.44, 14, 5, 0, Math.PI * 2); ctx.fill();
      fillRoundRect(ctx, w * 0.44 - 7, 7, 14, 7, 3, '#3b8c57', '#1d4a2d', 1.1);
      // Encrypted terminal laptop (right)
      fillRoundRect(ctx, w - 44, 10, 30, 22, 3, '#1e2733', '#10151c', 1.4);
      fillRoundRect(ctx, w - 41, 13, 24, 15, 2, '#347a96');
      break;
    }

    case 'dining_table': {
      softShadow(6, 12, w - 8, h - 8, 8);
      const dg = ctx.createLinearGradient(0, 6, 0, h - 6);
      dg.addColorStop(0, '#ba8550'); dg.addColorStop(0.75, '#8f5f35'); dg.addColorStop(1, '#5e3b1e');
      fillRoundRect(ctx, 4, 6, w - 8, h - 12, 6, dg, '#26150b', 1.8);
      // Center table runner
      ctx.fillStyle = 'rgba(130, 44, 42, 0.35)';
      ctx.fillRect(10, h / 2 - 7, w - 20, 14);
      // Ceramic plates, warm meal bowls & cutlery
      for (let px0 = 24; px0 < w - 30; px0 += 46) {
        ctx.fillStyle = '#f5edd8';
        ctx.beginPath(); ctx.ellipse(px0 + 10, h * 0.34, 12, 8.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#bd4f3a';
        ctx.beginPath(); ctx.ellipse(px0 + 10, h * 0.34, 7, 4.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f5edd8';
        ctx.beginPath(); ctx.ellipse(px0 + 10, h * 0.68, 12, 8.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#689c52';
        ctx.beginPath(); ctx.ellipse(px0 + 10, h * 0.68, 6.5, 4, 0, 0, Math.PI * 2); ctx.fill();
        // Silverware glints
        ctx.fillStyle = '#dce4ec'; ctx.fillRect(px0 + 24, h * 0.28, 2, 10); ctx.fillRect(px0 + 24, h * 0.62, 2, 10);
      }
      break;
    }

    case 'chair': {
      softShadow(12, 14, 24, 24, 6);
      fillRoundRect(ctx, 10, 10, 28, 28, 5, '#805330', '#26150b', 1.5);
      fillRoundRect(ctx, 13, 13, 22, 19, 3, '#9c683e');
      break;
    }

    case 'bookshelf':
    case 'trophy_shelf': {
      softShadow(4, 6, w - 6, h - 4, 4);
      fillRoundRect(ctx, 3, 2, w - 6, h - 6, 4, '#54331d', '#21120a', 1.8);
      const cols = prop.type === 'trophy_shelf'
        ? ['#f2c852', '#dce4ed', '#f2c852', '#d98942']
        : ['#ba3f3a', '#3d7299', '#4a8c56', '#dea949', '#7d5280'];
      for (let row = 0; row < 2; row++) {
        const by = 6 + row * 19;
        ctx.fillStyle = '#301b0e'; ctx.fillRect(6, by + 13, w - 12, 3);
        for (let bx = 8; bx < w - 14; bx += 11) {
          fillRoundRect(ctx, bx, by, 8, 13, 1.5, cols[(bx + row) % cols.length], 'rgba(0,0,0,0.28)', 0.8);
        }
      }
      break;
    }

    case 'counter_stove':
    case 'counter_coffee':
    case 'juice_bar': {
      softShadow(2, 8, w - 4, h - 4, 4);
      const isStove = prop.type === 'counter_stove';
      const cg = ctx.createLinearGradient(0, 4, 0, h - 4);
      cg.addColorStop(0, isStove ? '#97a4b5' : '#cfa06e');
      cg.addColorStop(0.65, isStove ? '#697585' : '#9c6c3e');
      cg.addColorStop(1, isStove ? '#3f4854' : '#634022');
      fillRoundRect(ctx, 2, 4, w - 4, h - 8, 4, cg, '#241812', 1.8);
      if (isStove) {
        const f = Math.sin(timeSec * 8) > 0;
        ctx.fillStyle = '#1f252e';
        ctx.beginPath(); ctx.arc(28, 20, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = f ? '#ffa33b' : '#ff6b2b';
        ctx.beginPath(); ctx.arc(28, 20, 5.5, 0, Math.PI * 2); ctx.fill();
        // Simmering stockpot + iron skillet
        ctx.fillStyle = '#3b4654';
        ctx.beginPath(); ctx.arc(76, 18, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#c97b3e';
        ctx.beginPath(); ctx.arc(76, 18, 8.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#252d38';
        ctx.beginPath(); ctx.arc(114, 21, 9, 0, Math.PI * 2); ctx.fill();
      } else {
        fillRoundRect(ctx, 12, 6, 28, 24, 4, '#262e38', '#14181f', 1.4);
        fillRoundRect(ctx, 18, 11, 14, 8, 2, '#5ce1ff');
        // Donut platter
        ctx.fillStyle = '#f5ecd6'; ctx.beginPath(); ctx.ellipse(84, 19, 18, 11, 0, 0, Math.PI * 2); ctx.fill();
        for (const dx of [76, 92]) {
          ctx.fillStyle = '#cf914e'; ctx.beginPath(); ctx.arc(dx, 19, 6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#f5ecd6'; ctx.beginPath(); ctx.arc(dx, 19, 2.2, 0, Math.PI * 2); ctx.fill();
        }
      }
      break;
    }

    case 'fridge': {
      softShadow(6, 6, w - 10, h - 4, 5);
      const fg = ctx.createLinearGradient(6, 2, w - 6, h - 2);
      fg.addColorStop(0, '#e3edf5'); fg.addColorStop(0.55, '#b8c8d6'); fg.addColorStop(1, '#8496a6');
      fillRoundRect(ctx, 6, 2, w - 12, h - 6, 5, fg, '#2c3845', 1.6);
      ctx.fillStyle = '#607282'; ctx.fillRect(w / 2 - 1, 4, 2, h - 10);
      // Chrome handles & digital temp LED
      ctx.fillStyle = '#384654'; ctx.fillRect(w / 2 - 6, 12, 2.5, 16); ctx.fillRect(w / 2 + 3.5, 12, 2.5, 16);
      ctx.fillStyle = '#58deff'; ctx.fillRect(14, 8, 12, 4);
      break;
    }

    case 'bed_dark':
    case 'bed_red':
    case 'bed_blue':
    case 'bed_green':
    case 'bed_med':
    case 'bed_cyan':
    case 'bed_white':
    case 'bed_amber': {
      const sheets = {
        bed_dark: ['#455163', '#2e3642'], bed_red: ['#a83c40', '#7a282b'],
        bed_blue: ['#43709e', '#2c4c6e'], bed_green: ['#45825d', '#2d593e'],
        bed_med: ['#768b9e', '#4c5e70'], bed_cyan: ['#388fab', '#1f5a6e'],
        bed_white: ['#cdd6e0', '#96a3b3'], bed_amber: ['#bd6c37', '#84451f']
      }[prop.type];
      const isCellBed = prop.type === 'bed_med' || prop.type === 'bed_cyan' || prop.type === 'bed_white' || prop.type === 'bed_amber';
      softShadow(4, 8, w - 6, h - 4, 6);
      // Bolted steel cot frame (with slight rust patina & anchor rivets) inside containment cells, walnut wood in staff quarters
      fillRoundRect(ctx, 3, 2, w - 6, h - 6, 5, isCellBed ? '#364352' : '#573a26', '#141920', 1.8);
      if (isCellBed) {
        ctx.fillStyle = '#8fa4ba';
        for (const [rx, ry] of [[6.5, 5.5], [w - 6.5, 5.5], [6.5, h - 7.5], [w - 6.5, h - 7.5]]) {
          ctx.beginPath(); ctx.arc(rx, ry, 1.3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = 'rgba(136, 70, 34, 0.30)';
        ctx.fillRect(5, h - 9, 14, 3);
      }
      fillRoundRect(ctx, 7, 10, w - 14, h - 18, 4, '#e3dcd0');
      // Pillow with subtle head indentation crease
      fillRoundRect(ctx, 12, 13, w - 24, 18, 5, '#faf6ee', '#c2b7a2', 1);
      ctx.strokeStyle = 'rgba(130, 118, 98, 0.32)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(w * 0.32, 22); ctx.quadraticCurveTo(w * 0.5, 25, w * 0.68, 22); ctx.stroke();
      // Blanket with realistic shaded fold ridges & turned-down top lip
      const bg = ctx.createLinearGradient(0, 33, 0, h - 8);
      bg.addColorStop(0, sheets[0]); bg.addColorStop(1, sheets[1]);
      fillRoundRect(ctx, 7, 33, w - 14, h - 41, 4, bg);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(9, 34, w - 18, 5);
      ctx.strokeStyle = 'rgba(16, 22, 28, 0.28)'; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(10, 48); ctx.quadraticCurveTo(w * 0.35, 53, w * 0.62, 46); ctx.quadraticCurveTo(w * 0.80, 43, w - 10, 50);
      ctx.moveTo(12, h - 22); ctx.quadraticCurveTo(w * 0.52, h - 17, w - 14, h - 25);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)'; ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(11, 46.5); ctx.quadraticCurveTo(w * 0.35, 51.5, w * 0.62, 44.5);
      ctx.stroke();
      // Containment beds: buckled leather & brushed-steel restraint straps across lower/middle edge
      if (isCellBed) {
        for (const sy of [43, h - 20]) {
          fillRoundRect(ctx, 5, sy, w - 10, 5.5, 1.5, '#332d2b', '#12161c', 1);
          fillRoundRect(ctx, w * 0.5 - 4, sy - 0.5, 8, 6.5, 1, '#b8c8d8', '#232d38', 0.9);
        }
      }
      break;
    }

    case 'monitor_bank':
    case 'tv_console': {
      softShadow(3, 6, w - 4, h - 4, 4);
      fillRoundRect(ctx, 3, 2, w - 6, h - 6, 4, '#222b36', '#0e131a', 1.8);
      for (let mx = 10; mx < w - 34; mx += 42) {
        fillRoundRect(ctx, mx, 6, 34, 24, 3, '#113242', '#0a1c26', 1.2);
        ctx.strokeStyle = '#6ef2d6'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        const off = Math.sin(timeSec * 4 + mx) * 4;
        ctx.moveTo(mx + 4, 18); ctx.lineTo(mx + 12, 18 - off); ctx.lineTo(mx + 22, 18 + off); ctx.lineTo(mx + 30, 18);
        ctx.stroke();
      }
      break;
    }

    case 'lab_bench':
    case 'cryo_cabinet': {
      softShadow(4, 8, w - 6, h - 4, 5);
      const isCryo = prop.type === 'cryo_cabinet';
      const lg = ctx.createLinearGradient(0, 4, 0, h - 4);
      lg.addColorStop(0, isCryo ? '#9db6c9' : '#7e93a8');
      lg.addColorStop(0.65, isCryo ? '#647d91' : '#536578');
      lg.addColorStop(1, '#2f3d4a');
      fillRoundRect(ctx, 3, 4, w - 6, h - 8, 5, lg, '#161e26', 1.8);
      if (isCryo) {
        // Frosted illuminated sample cold-chain chamber with glowing vial rows & temp display
        fillRoundRect(ctx, 9, 8, w - 18, h - 18, 4, '#133142', '#7fd8f5', 1.3);
        for (let vx = 14; vx < w - 18; vx += 14) {
          fillRoundRect(ctx, vx, 12, 8, Math.max(12, h - 28), 3, '#7ceeff', '#266982', 1);
          ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(vx + 2, 14, 2, 6);
        }
        fillRoundRect(ctx, w - 34, 5, 24, 9, 2, '#0c151c');
        ctx.fillStyle = '#58deff'; ctx.font = 'bold 7.5px monospace'; ctx.fillText('-80C', w - 32, 12);
      } else {
        // Lab instruments: centrifuge, glowing glass beakers & oscilloscope
        fillRoundRect(ctx, 12, 10, 22, 20, 4, '#163547', '#4a6e82', 1.2);
        ctx.strokeStyle = '#6ef2d6'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(15, 20); ctx.lineTo(22, 15); ctx.lineTo(28, 24); ctx.lineTo(32, 19); ctx.stroke();
        // Glowing beakers
        fillRoundRect(ctx, 42, 12, 14, 18, 4, '#ffb357', '#263847', 1.2);
        fillRoundRect(ctx, 62, 12, 14, 18, 4, '#6be4ff', '#263847', 1.2);
        if (w > 110) {
          // Centrifuge dome
          ctx.fillStyle = '#dce6f0'; ctx.beginPath(); ctx.arc(w - 28, 22, 11, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#2b3845'; ctx.lineWidth = 1.4; ctx.stroke();
          ctx.fillStyle = '#58deff'; ctx.beginPath(); ctx.arc(w - 28, 22, 3.5, 0, Math.PI * 2); ctx.fill();
        }
      }
      break;
    }

    case 'safe_vault':
    case 'locker':
    case 'server_rack': {
      softShadow(4, 6, w - 6, h - 4, 4);
      const vg = ctx.createLinearGradient(4, 2, w - 4, h - 2);
      vg.addColorStop(0, '#5a6b7e'); vg.addColorStop(1, '#26303d');
      fillRoundRect(ctx, 3, 2, w - 6, h - 6, 4, vg, '#121820', 1.8);
      if (prop.type === 'safe_vault') {
        ctx.fillStyle = '#dfb85c';
        ctx.beginPath(); ctx.arc(w / 2, h / 2, 12, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#3b2e14'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.strokeStyle = '#241b0b'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(w / 2 - 7, h / 2); ctx.lineTo(w / 2 + 7, h / 2); ctx.moveTo(w / 2, h / 2 - 7); ctx.lineTo(w / 2, h / 2 + 7); ctx.stroke();
      } else if (prop.type === 'server_rack') {
        const pulse = Math.floor(timeSec * 3) % 3;
        for (let sy = 12; sy < h - 12; sy += 14) {
          fillRoundRect(ctx, 10, sy, w - 20, 8, 2, '#141b24');
          ctx.fillStyle = (sy + pulse) % 2 === 0 ? '#58deff' : '#58d68d';
          ctx.beginPath(); ctx.arc(w - 16, sy + 4, 2.5, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        // Locker ventilation louvers & steel handles
        ctx.strokeStyle = 'rgba(18, 24, 32, 0.55)'; ctx.lineWidth = 1.4;
        for (let lx = 10; lx < w - 12; lx += Math.max(24, (w - 16) / 2)) {
          ctx.strokeRect(lx, 7, Math.min(22, w - 20), h - 16);
        }
      }
      break;
    }

    case 'punching_bag': {
      // Heavy stitched crimson-leather punching bag suspended from swaying steel link chain (energetic when training!)
      const active = !!animState.isTraining;
      const sway = Math.sin(timeSec * (active ? 3.8 : 1.1) + prop.x * 0.9) * (active ? 0.14 : 0.035);
      const shOffX = Math.sin(sway) * h * 0.72;
      ctx.fillStyle = 'rgba(8, 12, 18, 0.44)';
      ctx.beginPath(); ctx.ellipse(w / 2 + shOffX, h - 3.5, 14, 5.5, 0, 0, Math.PI * 2); ctx.fill();

      ctx.save();
      ctx.translate(w / 2, 0);
      ctx.rotate(sway);
      // Heavy steel swivel bracket + linked chain + dual harness straps
      fillRoundRect(ctx, -4, -1, 8, 4, 1, '#586a7e', '#141a22', 1);
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = i % 2 === 0 ? '#a8bcd1' : '#6c8199';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(0, 4 + i * 2.5, 1.8, 2.1, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.strokeStyle = '#cfdbe8'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-6, 12); ctx.lineTo(0, 8); ctx.lineTo(6, 12); ctx.stroke();
      // Stitched crimson leather cylinder with specular sheen & taped center target band
      const bw = w - 22;
      const pg = ctx.createLinearGradient(-bw / 2, 10, bw / 2, 10);
      pg.addColorStop(0, '#d85b55'); pg.addColorStop(0.32, '#a82d2b'); pg.addColorStop(0.76, '#6e1918'); pg.addColorStop(1, '#3f0e0e');
      fillRoundRect(ctx, -bw / 2, 10, bw, h - 17, 10, pg, '#2b0a0a', 1.6);
      fillRoundRect(ctx, -bw / 2 + 1, h * 0.42, bw - 2, 7.5, 1, '#232830', '#4f5d6e', 0.8);
      // Subtle leather stitch seam + scuff specular highlight
      ctx.strokeStyle = 'rgba(255, 224, 212, 0.25)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-bw / 2 + 4, 14); ctx.lineTo(-bw / 2 + 4, h - 12); ctx.stroke();
      ctx.fillStyle = 'rgba(255, 220, 210, 0.22)';
      ctx.fillRect(-bw / 2 + 6, 13, 3.0, h - 25);
      ctx.restore();
      break;
    }

    case 'weight_rack': {
      // Cast-iron barbell & graduated plate rack with scuffed rubber mat shadow, knurling & faint rust rims
      ctx.fillStyle = 'rgba(12, 16, 22, 0.34)';
      fillRoundRect(ctx, 1, h - 10, w - 2, 14, 4, 'rgba(12, 16, 22, 0.34)');
      softShadow(4, 12, w - 6, h - 10, 5);
      fillRoundRect(ctx, 5, 6, w - 10, h - 12, 4, '#242c36', '#10151c', 1.7);
      // Subtle metallic floor scuffs / rust fleck along lower frame
      ctx.fillStyle = 'rgba(130, 68, 34, 0.26)'; ctx.fillRect(8, h - 9, 18, 2.5);
      // Knurled chrome barbell shaft + specular reflection
      const bg = ctx.createLinearGradient(0, h * 0.36, 0, h * 0.48);
      bg.addColorStop(0, '#f2f7fc'); bg.addColorStop(1, '#718499');
      ctx.fillStyle = bg; ctx.fillRect(9, h * 0.38, w - 18, 4.8);
      ctx.strokeStyle = 'rgba(30, 38, 48, 0.16)'; ctx.lineWidth = 0.7;
      for (let kx = 44; kx < w - 44; kx += 3.5) {
        ctx.beginPath(); ctx.moveTo(kx, h * 0.38); ctx.lineTo(kx + 1.5, h * 0.38 + 4.8); ctx.stroke();
      }
      // Heavy 45lb cast-iron plates with specular rims + graduated lower dumbbells
      for (const wx of [18, 28, w - 36, w - 26]) {
        fillRoundRect(ctx, wx, 9, 7.5, h - 22, 2.5, '#191f28', '#687b91', 1.2);
        ctx.fillStyle = 'rgba(200, 220, 240, 0.22)'; ctx.fillRect(wx + 1.5, 11, 1.5, h - 26);
      }
      for (let dx = 44; dx < w - 48; dx += 18) {
        fillRoundRect(ctx, dx, h - 18, 12, 7, 2, '#3a4654', '#141a22', 1);
        ctx.fillStyle = '#8fa4ba'; ctx.fillRect(dx + 2, h - 16.5, 8, 1.2);
      }
      break;
    }

    case 'water_cooler': {
      softShadow(10, 12, w - 20, h - 12, 4);
      fillRoundRect(ctx, 10, 24, w - 20, h - 28, 4, '#d8e3ec', '#3e4c59', 1.5);
      const wg = ctx.createLinearGradient(12, 4, w - 12, 24);
      wg.addColorStop(0, '#b5f0ff'); wg.addColorStop(1, '#61c4e3');
      fillRoundRect(ctx, 12, 4, w - 24, 22, 6, wg, '#2a5569', 1.4);
      ctx.fillStyle = '#e04f4a'; ctx.fillRect(16, 28, 4, 4);
      ctx.fillStyle = '#4aa8e0'; ctx.fillRect(w - 20, 28, 4, 4);
      break;
    }

    case 'cam_node': {
      // Articulated wall-mounted CCTV dome/housing camera with dark lens & blinking red REC dot
      fillRoundRect(ctx, 10, 9, 26, 15, 4, '#242e3b', '#0d1218', 1.5);
      ctx.fillStyle = '#0e151f'; ctx.beginPath(); ctx.arc(19, 16.5, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5898b8'; ctx.beginPath(); ctx.arc(18, 15.5, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = Math.floor(timeSec * 1.8) % 2 === 0 ? '#ff4d4d' : '#6e1e1e';
      ctx.beginPath(); ctx.arc(30, 16.5, 2.5, 0, Math.PI * 2); ctx.fill();
      break;
    }

    case 'window_sun': {
      fillRoundRect(ctx, 2, 4, w - 4, h - 8, 4, '#593920', '#2b180b', 1.6);
      const wg = ctx.createLinearGradient(0, 8, 0, h - 8);
      wg.addColorStop(0, '#c7ecff'); wg.addColorStop(1, '#7fc5eb');
      fillRoundRect(ctx, 7, 9, w - 14, h - 18, 2, wg);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      for (let by = 13; by < h - 12; by += 6) ctx.fillRect(7, by, w - 14, 2);
      break;
    }

    case 'dojo_banner': {
      fillRoundRect(ctx, 6, 6, w - 12, h - 12, 4, '#f5e7ca', '#472914', 2);
      ctx.fillStyle = '#a83430'; ctx.fillRect(24, 16, w - 48, 6);
      ctx.fillStyle = '#5e3c22'; ctx.fillRect(36, 28, w - 72, 3);
      break;
    }

    case 'airlock_gate_inner': {
      // Inner secondary pressurized security door frame (double airlock depth!)
      fillRoundRect(ctx, 2, 4, w - 4, h - 8, 4, '#2a3544', '#10151c', 1.8);
      ctx.fillStyle = '#141a22'; ctx.fillRect(w / 2 - 2, 6, 4, h - 12);
      ctx.fillStyle = '#58deff'; ctx.fillRect(12, h / 2 - 2, w / 2 - 20, 4);
      ctx.fillStyle = '#58deff'; ctx.fillRect(w / 2 + 8, h / 2 - 2, w / 2 - 20, 4);
      break;
    }

    case 'secret_door':
    case 'airlock_gate': {
      // Heavy reinforced blast airlock gate with interlocking steel teeth, hydraulic rams & beacon lights
      const ag = ctx.createLinearGradient(0, 2, 0, h - 2);
      ag.addColorStop(0, '#4c5e73'); ag.addColorStop(0.5, '#313e4f'); ag.addColorStop(1, '#1d2530');
      fillRoundRect(ctx, 2, 2, w - 4, h - 4, 5, ag, '#0e131a', 2);
      // Heavy center blast seam + interlocking locking bolts
      ctx.fillStyle = '#141a22'; ctx.fillRect(w / 2 - 3, 4, 6, h - 8);
      for (let by = 12; by < h - 10; by += 16) {
        fillRoundRect(ctx, w / 2 - 14, by, 28, 7, 2, '#697e96', '#161d26', 1.2);
      }
      // Side hydraulic pistons & status beacons
      fillRoundRect(ctx, 8, 8, 12, h - 16, 3, '#232d38', '#5e738a', 1);
      fillRoundRect(ctx, w - 20, 8, 12, h - 16, 3, '#232d38', '#5e738a', 1);
      ctx.fillStyle = '#f2b84b'; ctx.beginPath(); ctx.arc(14, 15, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#58deff'; ctx.beginPath(); ctx.arc(w - 14, 15, 3.6, 0, Math.PI * 2); ctx.fill();
      break;
    }

    default: {
      softShadow(4, 8, w - 6, h - 6, 4);
      fillRoundRect(ctx, 3, 3, w - 6, h - 6, 4, '#6b5542', '#2e2015', 1.5);
    }
  }

  ctx.restore();
}
