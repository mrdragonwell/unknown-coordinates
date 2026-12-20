// High-Resolution Smooth Hand-Drawn 2D Character Sprites (64x84 native anti-aliased canvas)
// Soft gradients, curved layered hair, crisp glasses with lens glint, tailored suit lapels & ties,
// smooth 4-frame walk cycles + 2-frame gentle idle animations across all 11 character appearances.

export const SPRITE_W = 64;
export const SPRITE_H = 84;

export const CHARACTER_STYLES = {
  justin_molong: {
    skin: '#e0ba9a', skinShade: '#bd9374',
    hair: '#1e1c23', hairHi: '#484457',
    mask: '#181c24', maskHi: '#343e4f', maskEtch: '#a7bad4',
    top: '#1e2430', topShade: '#11151d', topAccent: '#485770',
    pants: '#161a23', shoes: '#0d0f15',
    isMasked: true, coatTail: true
  },
  justin_surface: {
    skin: '#e8c2a2', skinShade: '#c69978',
    hair: '#2e221b', hairHi: '#624b3a',
    top: '#263e60', topShade: '#182840', topAccent: '#faf6ef',
    lapel: '#395a87', tie: '#a82f34', pocketSq: '#faf1df',
    pants: '#1d2b40', shoes: '#2f1f16',
    glasses: '#15171c', suit: true
  },
  justin_dojo: {
    skin: '#e8c2a2', skinShade: '#c69978',
    hair: '#2e221b', hairHi: '#624b3a',
    top: '#f4f0e6', topShade: '#d5cfc2', topAccent: '#e2dcd0', belt: '#22242a',
    pants: '#ece8dc', shoes: '#e2bc9b',
    glasses: '#15171c', isDojoGi: true
  },
  jason: {
    skin: '#e5b48e', skinShade: '#c28c65',
    hair: '#3d281c', hairHi: '#6e4d38',
    top: '#c93636', topShade: '#8c2020', topAccent: '#f5f0e7',
    pants: '#2a323e', shoes: '#e6e1d6',
    glasses: '#222630', athletic: true
  },
  leon: {
    skin: '#d6a884', skinShade: '#ae7f5e',
    hair: '#1b1d22', hairHi: '#424652',
    top: '#252932', topShade: '#14171d', topAccent: '#444d5c',
    pants: '#1c2028', shoes: '#101218',
    broad: true, vest: true, buzzcut: true
  },
  marco: {
    skin: '#e8c3a6', skinShade: '#c79b7d',
    hair: '#453023', hairHi: '#785842',
    top: '#2e293b', topShade: '#1c1824', topAccent: '#f7f3eb',
    lapel: '#453e59', pants: '#221f2c', shoes: '#1e1715',
    openCollar: true, signetRing: '#f2c657', sweptHair: true
  },
  dennis: {
    skin: '#eac8aa', skinShade: '#c79f7f',
    hair: '#212630', hairHi: '#444e63', hairStreak: '#7be3ff',
    top: '#304d70', topShade: '#1e334d', topAccent: '#e3504b',
    pants: '#28303c', shoes: '#f5f7fa',
    collarGlow: '#58deff', gloves: '#1e2530', hood: true, whiteSocks: true
  },
  joe: {
    skin: '#e5bf9f', skinShade: '#be9575',
    hair: '#1f2027', hairHi: '#454a59',
    top: '#344457', topShade: '#212c3b', topAccent: '#99acc2',
    pants: '#222832', shoes: '#302117',
    rolledSleeves: true, watch: '#ccd8e6', pen: '#e8f0f8'
  },
  felix: {
    skin: '#ecc6a8', skinShade: '#ca9e7e',
    hair: '#94643f', hairHi: '#c78f60',
    top: '#4e7349', topShade: '#345030', topAccent: '#e8a84a',
    pants: '#4d463b', shoes: '#d6ccbc',
    headphones: '#e65845', mismatchedSocks: true, curlyHair: true, hood: true
  },
  ethan: {
    skin: '#f4d8c2', skinShade: '#d1ae93',
    hair: '#e6c062', hairHi: '#fae290',
    cap: '#f7f6f1', capBrim: '#cc3531',
    top: '#f6f5ef', topShade: '#d6d4cc', topAccent: '#cc3531',
    pants: '#eeede6', shoes: '#f5f4ee',
    belt: '#cc3531', wristband: '#1a1c22', collarGlow: '#9aa8e6',
    broad: true, jersey18: true
  },
  nolan: {
    skin: '#ecccb2', skinShade: '#c9a387',
    hair: '#4f392a', hairHi: '#7d5d47',
    top: '#7d4a3e', topShade: '#543028', topAccent: '#bd7a52',
    pants: '#2d3747', shoes: '#23272e',
    glasses: '#9eb0c4', notebook: '#f2e4c2', plaid: true, messyHair: true
  }
};

function rr(ctx, x, y, w, h, rad, fill, stroke = null, lw = 1.6) {
  const r = Math.min(rad, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

function drawCharacterFrame(style, dir, phase, isIdleAlt = false) {
  const c = document.createElement('canvas');
  c.width = SPRITE_W;
  c.height = SPRITE_H;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const outline = '#1b1410';
  const bw = style.broad ? 3 : 0;
  const walkBob = (phase === 1 || phase === 3) ? -2.2 : 0;
  const idleBob = (phase === 0 && isIdleAlt) ? 1.2 : 0;
  const bob = walkBob + idleBob;

  const leftLegOff = phase === 1 ? -4 : phase === 3 ? 2 : 0;
  const rightLegOff = phase === 3 ? -4 : phase === 1 ? 2 : 0;
  const armSwing = phase === 1 ? 4 : phase === 3 ? -4 : 0;

  // --- LEGS & SHOES ---
  if (dir === 'down' || dir === 'up') {
    const ly = 58 + Math.min(0, leftLegOff);
    const ry = 58 + Math.min(0, rightLegOff);

    const legGradL = ctx.createLinearGradient(18, ly, 29, ly);
    legGradL.addColorStop(0, style.pants); legGradL.addColorStop(0.35, 'rgba(255,255,255,0.12)'); legGradL.addColorStop(1, style.pants);

    rr(ctx, 18, ly, 11, 18, 4, style.pants, outline, 1.8);
    rr(ctx, 35, ry, 11, 18, 4, style.pants, outline, 1.8);
    // Subtle crease highlight
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(21, ly + 2, 2.5, 13);
    ctx.fillRect(38, ry + 2, 2.5, 13);

    if (style.mismatchedSocks) {
      rr(ctx, 19, ly + 11, 9, 5, 1.5, '#47b8ac');
      rr(ctx, 36, ry + 11, 9, 5, 1.5, '#eb7c5b');
    } else if (style.jersey18) {
      rr(ctx, 19, ly + 7, 9, 9, 1.5, '#f7f6f1');
      rr(ctx, 36, ry + 7, 9, 9, 1.5, '#f7f6f1');
      ctx.fillStyle = '#cc3531';
      ctx.fillRect(19, ly + 8, 9, 2); ctx.fillRect(19, ly + 12, 9, 2);
      ctx.fillRect(36, ry + 8, 9, 2); ctx.fillRect(36, ry + 12, 9, 2);
    } else if (style.whiteSocks) {
      rr(ctx, 19, ly + 11, 9, 5, 1.5, '#f4f6f9');
      rr(ctx, 36, ry + 11, 9, 5, 1.5, '#f4f6f9');
    }

    // Polished rounded shoes
    rr(ctx, 17, ly + 15, 13, 7, 3.5, style.shoes, outline, 1.8);
    rr(ctx, 34, ry + 15, 13, 7, 3.5, style.shoes, outline, 1.8);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(20, ly + 16.5, 5, 1.8);
    ctx.fillRect(37, ry + 16.5, 5, 1.8);
  } else {
    const stride = phase === 1 ? -6 : phase === 3 ? 6 : 0;
    const backStride = -Math.round(stride * 0.7);
    rr(ctx, 25 + backStride, 58, 12, 18, 4, style.pants, outline, 1.8);
    rr(ctx, 24 + backStride, 73, 14, 7, 3.5, style.shoes, outline, 1.8);
    rr(ctx, 25 + stride, 58, 12, 18, 4, style.pants, outline, 1.8);
    if (style.mismatchedSocks) rr(ctx, 26 + stride, 68, 10, 5, 1.5, dir === 'left' ? '#47b8ac' : '#eb7c5b');
    rr(ctx, 24 + stride, 73, 14, 7, 3.5, style.shoes, outline, 1.8);
  }

  // --- TORSO ---
  const ty = 36 + bob;
  const torsoG = ctx.createLinearGradient(16 - bw, ty, 48 + bw, ty);
  torsoG.addColorStop(0, style.topShade);
  torsoG.addColorStop(0.28, style.top);
  torsoG.addColorStop(0.72, style.top);
  torsoG.addColorStop(1, style.topShade);
  rr(ctx, 16 - bw, ty, 32 + bw * 2, 24, 6, torsoG, outline, 1.9);

  if (style.coatTail) {
    rr(ctx, 17, ty + 20, 11, 9, 3, style.top, outline, 1.4);
    rr(ctx, 36, ty + 20, 11, 9, 3, style.top, outline, 1.4);
  }
  if (style.belt) {
    rr(ctx, 17 - bw, ty + 18, 30 + bw * 2, 4.5, 1.5, style.belt);
    rr(ctx, 29, ty + 18, 6, 4.5, 1, '#f5db8c');
  }

  if (dir === 'down') {
    if (style.suit) {
      // Smooth tailored navy suit: crisp white V-shirt, sculpted lapels, crimson silk tie, pocket square!
      ctx.fillStyle = style.topAccent;
      ctx.beginPath();
      ctx.moveTo(25, ty + 1); ctx.lineTo(39, ty + 1); ctx.lineTo(32, ty + 17); ctx.closePath();
      ctx.fill();
      // Suit lapels
      ctx.fillStyle = style.lapel;
      ctx.beginPath(); ctx.moveTo(23, ty + 1); ctx.lineTo(26, ty + 1); ctx.lineTo(31, ty + 16); ctx.lineTo(24, ty + 12); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(41, ty + 1); ctx.lineTo(38, ty + 1); ctx.lineTo(33, ty + 16); ctx.lineTo(40, ty + 12); ctx.closePath(); ctx.fill();
      // Burgundy silk tie
      ctx.fillStyle = style.tie;
      ctx.beginPath(); ctx.moveTo(30, ty + 2); ctx.lineTo(34, ty + 2); ctx.lineTo(34.5, ty + 14); ctx.lineTo(32, ty + 17); ctx.lineTo(29.5, ty + 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#db4e52';
      ctx.fillRect(30.5, ty + 2.5, 3, 2.5);
      // Pocket square & button
      rr(ctx, 38, ty + 8, 5, 2.6, 1, style.pocketSq);
      ctx.fillStyle = '#141e30'; ctx.beginPath(); ctx.arc(32, ty + 19.5, 1.6, 0, Math.PI * 2); ctx.fill();
    } else if (style.openCollar) {
      ctx.fillStyle = style.topAccent;
      ctx.beginPath(); ctx.moveTo(25, ty + 1); ctx.lineTo(39, ty + 1); ctx.lineTo(32, ty + 15); ctx.closePath(); ctx.fill();
      ctx.fillStyle = style.skin;
      ctx.beginPath(); ctx.moveTo(28, ty + 1); ctx.lineTo(36, ty + 1); ctx.lineTo(32, ty + 10); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = style.lapel; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(24, ty + 2); ctx.lineTo(32, ty + 15); ctx.lineTo(40, ty + 2); ctx.stroke();
    } else if (style.vest) {
      rr(ctx, 19 - bw, ty + 1.5, 26 + bw * 2, 21, 4, style.topAccent, '#1b1f26', 1.2);
      ctx.fillStyle = style.top; ctx.fillRect(30.5, ty + 1.5, 3, 21);
      rr(ctx, 21, ty + 12, 7, 6, 1.5, '#2b323d');
      rr(ctx, 36, ty + 12, 7, 6, 1.5, '#2b323d');
    } else if (style.jersey18) {
      ctx.fillStyle = style.topAccent;
      ctx.fillRect(30.8, ty + 2, 2.4, 17);
      rr(ctx, 22, ty + 7, 20, 2.5, 1, style.topAccent);
      rr(ctx, 25, ty + 11, 14, 2, 1, style.topAccent);
    } else if (style.isDojoGi) {
      ctx.fillStyle = style.skin;
      ctx.beginPath(); ctx.moveTo(27, ty + 1); ctx.lineTo(37, ty + 1); ctx.lineTo(32, ty + 9); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#bfb8a8'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(25, ty + 1); ctx.lineTo(35, ty + 17); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(39, ty + 1); ctx.lineTo(29, ty + 17); ctx.stroke();
    } else if (style.plaid) {
      ctx.fillStyle = style.topAccent;
      ctx.fillRect(22, ty + 2, 3, 20); ctx.fillRect(39, ty + 2, 3, 20);
      ctx.fillRect(17, ty + 9, 30, 2.5); ctx.fillRect(17, ty + 16, 30, 2.5);
    } else {
      rr(ctx, 28, ty + 2, 8, 17, 2, style.topAccent);
    }

    if (style.headphones) {
      ctx.strokeStyle = '#2a2e36'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(32, ty + 3, 10, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      rr(ctx, 20, ty + 2, 6, 8, 2.5, style.headphones, outline, 1.2);
      rr(ctx, 38, ty + 2, 6, 8, 2.5, style.headphones, outline, 1.2);
    }
    if (style.collarGlow) {
      rr(ctx, 23, ty - 2, 18, 5, 2.5, '#1d242e', outline, 1.2);
      rr(ctx, 27, ty - 0.5, 10, 2.2, 1, style.collarGlow);
    }
  } else if (dir === 'up' && style.jersey18) {
    ctx.fillStyle = style.topAccent;
    ctx.font = '900 13px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('18', 32, ty + 11);
    ctx.textAlign = 'left';
  }

  // --- ARMS & HANDS ---
  const handCol = style.gloves || style.skin;
  if (dir === 'down' || dir === 'up') {
    const laY = ty + 2 + armSwing;
    const raY = ty + 2 - armSwing;
    rr(ctx, 9 - bw, laY, 8, 19, 4, style.top, outline, 1.7);
    rr(ctx, 47 + bw, raY, 8, 19, 4, style.top, outline, 1.7);
    if (style.suit && dir === 'down') {
      ctx.fillStyle = '#faf6ef';
      ctx.fillRect(10 - bw, laY + 13, 6, 2.5);
      ctx.fillRect(48 + bw, raY + 13, 6, 2.5);
    }
    if (style.rolledSleeves) {
      rr(ctx, 10 - bw, laY + 9, 6, 7, 2, style.skin);
      rr(ctx, 48 + bw, raY + 9, 6, 7, 2, style.skin);
      if (style.watch) ctx.fillStyle = style.watch, ctx.fillRect(10 - bw, laY + 13, 6, 2.2);
    }
    if (style.wristband && dir === 'down') {
      ctx.fillStyle = style.wristband; ctx.fillRect(48 + bw, raY + 13, 6, 2.5);
    }
    ctx.fillStyle = handCol;
    ctx.beginPath(); ctx.arc(13 - bw, laY + 18, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.beginPath(); ctx.arc(51 + bw, raY + 18, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    if (style.signetRing && dir === 'down') {
      ctx.fillStyle = style.signetRing; ctx.beginPath(); ctx.arc(52 + bw, raY + 19, 1.6, 0, Math.PI * 2); ctx.fill();
    }
    if (style.notebook && dir === 'down') {
      rr(ctx, 43, ty + 10, 10, 12, 2, '#f2e4c2', '#4a321d', 1.4);
    }
  } else {
    const ax = dir === 'left' ? 25 : 30;
    rr(ctx, ax, ty + 4 + armSwing, 9, 19, 4.5, style.top, outline, 1.7);
    ctx.fillStyle = handCol;
    ctx.beginPath(); ctx.arc(ax + 4.5, ty + 22 + armSwing, 3.8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 1.4; ctx.stroke();
  }

  // --- SMOOTH HAND-DRAWN HEAD (Expressive face, layered hair, razor-crisp glasses!) ---
  const hy = 4 + bob;
  const cx = 32;
  const cy = hy + 18;

  if (style.isMasked) {
    // Sculpted matte black dragon-engraved mask
    const mg = ctx.createRadialGradient(cx - 4, cy - 5, 3, cx, cy, 17);
    mg.addColorStop(0, style.maskHi); mg.addColorStop(0.55, style.mask); mg.addColorStop(1, '#0e1117');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.ellipse(cx, cy, 15.5, 16.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 2; ctx.stroke();
    // Hair over top of mask
    ctx.fillStyle = style.hair;
    ctx.beginPath(); ctx.ellipse(cx, hy + 8, 16, 8, 0, Math.PI, Math.PI * 2); ctx.fill();
    if (dir !== 'up') {
      ctx.strokeStyle = style.maskEtch; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(cx - 9, cy - 3); ctx.lineTo(cx - 3, cy - 1); ctx.moveTo(cx + 9, cy - 3); ctx.lineTo(cx + 3, cy - 1); ctx.stroke();
      ctx.fillStyle = style.maskEtch;
      ctx.beginPath(); ctx.ellipse(cx - 6, cy + 1, 3.2, 1.4, 0.15, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 6, cy + 1, 3.2, 1.4, -0.15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(167, 186, 212, 0.65)'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(cx - 6, cy + 8); ctx.quadraticCurveTo(cx, cy + 11, cx + 6, cy + 8); ctx.stroke();
    }
  } else {
    // Soft oval ears
    if (dir === 'down' || dir === 'up') {
      ctx.fillStyle = style.skinShade;
      ctx.beginPath(); ctx.ellipse(cx - 15.5, cy + 2, 2.8, 4.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 15.5, cy + 2, 2.8, 4.2, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Smooth shaded face oval
    const fg = ctx.createRadialGradient(cx - 3, cy - 4, 3, cx, cy + 2, 18);
    fg.addColorStop(0, style.skin); fg.addColorStop(0.78, style.skin); fg.addColorStop(1, style.skinShade);
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.ellipse(cx, cy + 1, 15.2, 15.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 1.9; ctx.stroke();

    if (dir === 'up') {
      ctx.fillStyle = style.hair;
      ctx.beginPath(); ctx.ellipse(cx, cy, 16, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = outline; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.strokeStyle = style.hairHi; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx, cy - 2, 10, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    } else if (dir === 'down') {
      // Layered hand-drawn hair cap & bangs
      ctx.fillStyle = style.hair;
      ctx.beginPath();
      ctx.moveTo(cx - 16, cy + 1);
      ctx.quadraticCurveTo(cx - 17, hy + 1, cx, hy + 1);
      ctx.quadraticCurveTo(cx + 17, hy + 1, cx + 16, cy + 1);
      ctx.quadraticCurveTo(cx + 13, hy + 12, cx + 8, hy + 11);
      ctx.quadraticCurveTo(cx + 2, hy + 14, cx - 3, hy + 10);
      ctx.quadraticCurveTo(cx - 10, hy + 14, cx - 16, cy + 1);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = outline; ctx.lineWidth = 1.7; ctx.stroke();

      // Glossy hair highlight arc
      ctx.strokeStyle = style.hairHi; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx, hy + 12, 9.5, Math.PI * 1.18, Math.PI * 1.78); ctx.stroke();

      // Dennis signature silver-blue front hair lock
      if (style.hairStreak) {
        ctx.fillStyle = style.hairStreak;
        ctx.beginPath();
        ctx.moveTo(cx - 12, hy + 6);
        ctx.quadraticCurveTo(cx - 6, hy + 10, cx - 9, hy + 19);
        ctx.quadraticCurveTo(cx - 14, hy + 14, cx - 12, hy + 6);
        ctx.fill();
      }

      // Expressive anti-aliased eyes (soft sclera + shaded iris + bright catchlight)
      for (const ex of [cx - 6, cx + 6]) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.ellipse(ex, cy + 2, 3.4, 2.7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#291a12';
        ctx.beginPath(); ctx.arc(ex, cy + 2, 2.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(ex - 0.8, cy + 1.2, 0.9, 0, Math.PI * 2); ctx.fill();
      }
      // Subtle eyebrows & gentle mouth
      ctx.strokeStyle = style.hair; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - 9, cy - 2.5); ctx.lineTo(cx - 3.5, cy - 2.8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 3.5, cy - 2.8); ctx.lineTo(cx + 9, cy - 2.5); ctx.stroke();
      ctx.strokeStyle = '#996754'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(cx, cy + 8, 3.2, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();

      // Ultra-crisp anti-aliased glasses with subtle blue-white lens sheen!
      if (style.glasses) {
        rr(ctx, cx - 11.5, cy - 1.5, 9.8, 7.2, 1.8, 'rgba(205, 238, 255, 0.24)', style.glasses, 1.6);
        rr(ctx, cx + 1.7, cy - 1.5, 9.8, 7.2, 1.8, 'rgba(205, 238, 255, 0.24)', style.glasses, 1.6);
        ctx.strokeStyle = style.glasses; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(cx - 1.7, cy + 1.5); ctx.lineTo(cx + 1.7, cy + 1.5); ctx.stroke();
        // Diagonal lens reflection highlight
        ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(cx - 9.8, cy + 0.2); ctx.lineTo(cx - 7.4, cy + 2.6); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 3.4, cy + 0.2); ctx.lineTo(cx + 5.8, cy + 2.6); ctx.stroke();
      }
    } else {
      const faceLeft = dir === 'left';
      const sgn = faceLeft ? -1 : 1;
      ctx.fillStyle = style.hair;
      ctx.beginPath(); ctx.ellipse(cx - sgn * 3, cy - 2, 14, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = outline; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = style.skin;
      ctx.beginPath(); ctx.ellipse(cx + sgn * 4.5, cy + 2, 9.5, 11, 0, 0, Math.PI * 2); ctx.fill();
      const ex = cx + sgn * 7;
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(ex, cy + 2, 2.8, 2.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#241812'; ctx.beginPath(); ctx.arc(ex + sgn * 0.5, cy + 2, 1.8, 0, Math.PI * 2); ctx.fill();
      if (style.glasses) {
        rr(ctx, ex - 4.5, cy - 1.5, 9, 7, 1.8, 'rgba(205,238,255,0.22)', style.glasses, 1.5);
        ctx.strokeStyle = style.glasses; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(ex - sgn * 4.5, cy + 1.5); ctx.lineTo(ex - sgn * 10, cy + 1.2); ctx.stroke();
      }
    }

    // Smooth curved baseball cap for Ethan
    if (style.cap) {
      ctx.fillStyle = style.cap;
      ctx.beginPath(); ctx.ellipse(cx, hy + 8, 16, 9, 0, Math.PI, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = outline; ctx.lineWidth = 1.8; ctx.stroke();
      const bx = dir === 'left' ? cx - 22 : dir === 'right' ? cx - 6 : cx - 17;
      const bwCap = dir === 'down' || dir === 'up' ? 34 : 28;
      rr(ctx, bx, hy + 7, bwCap, 5.5, 2.5, style.capBrim, outline, 1.5);
    }
  }

  return c;
}

export function buildSpriteSheets() {
  const sheets = {};
  const dirs = ['down', 'up', 'left', 'right'];
  for (const [id, style] of Object.entries(CHARACTER_STYLES)) {
    sheets[id] = {};
    for (const dir of dirs) {
      sheets[id][dir] = {
        idle: [drawCharacterFrame(style, dir, 0, false), drawCharacterFrame(style, dir, 0, true)],
        walk: [
          drawCharacterFrame(style, dir, 0, false),
          drawCharacterFrame(style, dir, 1, false),
          drawCharacterFrame(style, dir, 2, false),
          drawCharacterFrame(style, dir, 3, false)
        ]
      };
    }
  }
  return sheets;
}
