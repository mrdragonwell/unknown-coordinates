// High-Detail Smooth Illustrated 2D Character Sprites (96x144 native anti-aliased canvas)
// Head-to-body ratio ~1:1.8 (head ~44px, body ~84px), structured limbs/hands/shoes/socks,
// facial highlights, brows, nose, mouth, blush/stubble, layered hair strands, fabric folds,
// athletic chest/arm definition (Jason/Ethan/Leon), lifted Molong with cool rim light,
// smooth 4-frame walk cycles + 3-frame idle (calm / breathe / blink) across all 11 appearances.
// Zero barefoot characters: justin_dojo wears ribbed white mid-calf crew socks.

export const SPRITE_W = 96;
export const SPRITE_H = 144;

export const CHARACTER_STYLES = {
  justin_molong: {
    skin: '#e0ba9a', skinShade: '#b88d6e',
    hair: '#222430', hairHi: '#5a6884', hairStyle: 'swept',
    mask: '#2a3345', maskHi: '#4a5c7a', maskDeep: '#1a202c', maskEtch: '#cde2f7',
    top: '#323e54', topShade: '#1d2534', topLight: '#495a78', topAccent: '#6980a3',
    pants: '#252d3d', pantsShade: '#171d28', shoes: '#1b212e', rim: '#92c8f7',
    eyeCol: '#cde2f7', jaw: 'refined',
    heightOff: -2, broad: 2, legW: 12.5, armW: 10.5,
    isMasked: true, coatTail: true, keyRing: true, standCollar: true, laceBoots: true
  },
  justin_surface: {
    skin: '#e8c1a0', skinShade: '#c29270', blush: 'rgba(218, 128, 114, 0.20)',
    hair: '#2e221b', hairHi: '#735641', hairStyle: 'sidepart',
    top: '#28456e', topShade: '#182b47', topLight: '#3c6196', topAccent: '#f2ece1',
    lapel: '#3f68a1', tie: '#b02e35', pocketSq: '#f5ebd6',
    pants: '#1e2c44', pantsShade: '#121c2d', shoes: '#422819', rim: '#84b1e6',
    eyeCol: '#422718', jaw: 'refined',
    heightOff: -2, broad: 1, legW: 12, armW: 10,
    glasses: '#181c24', glassesStyle: 'rect', suit: true, oxfords: true
  },
  justin_dojo: {
    skin: '#e8c1a0', skinShade: '#c29270', blush: 'rgba(218, 128, 114, 0.20)',
    hair: '#2e221b', hairHi: '#735641', hairStyle: 'sidepart',
    top: '#eae4d7', topShade: '#c4bcae', topLight: '#f6f2e9', topAccent: '#d6cfc0', belt: '#1d2028',
    pants: '#e2dcd0', pantsShade: '#bab3a5', shoes: '#f5f9ff', rim: '#ffffff',
    eyeCol: '#422718', jaw: 'refined',
    heightOff: -2, broad: 2, legW: 13.5, armW: 11,
    glasses: '#181c24', glassesStyle: 'rect', isDojoGi: true, crewSocks: true
  },
  jason: {
    skin: '#e4b289', skinShade: '#b8805a', blush: 'rgba(214, 112, 96, 0.24)',
    hair: '#3b2417', hairHi: '#7d5438', hairStyle: 'short_textured',
    top: '#c43230', topShade: '#7d1b1b', topLight: '#e3554e', topAccent: '#ede6d8',
    pants: '#2b3444', pantsShade: '#19202b', shoes: '#ebe6dc', rim: '#f28c85',
    eyeCol: '#4c2e1c', jaw: 'athletic',
    heightOff: -3, broad: 4, legW: 13, armW: 12,
    glasses: '#1c212b', glassesStyle: 'rect', athletic: true,
    vitalsBand: '#54e0d8', shoeAccent: '#c43230', sneakers: true, muscular: true
  },
  leon: {
    skin: '#d5a47e', skinShade: '#a67452', blush: 'rgba(194, 108, 92, 0.16)', stubble: true,
    hair: '#1e222b', hairHi: '#525a6c', hairStyle: 'buzzcut',
    top: '#2e3543', topShade: '#1a1f29', topLight: '#454f63', topAccent: '#3f495c',
    pants: '#222836', pantsShade: '#141822', shoes: '#1b202b', rim: '#8aa0bf',
    eyeCol: '#1f1c1c', jaw: 'square',
    heightOff: -5, broad: 6, legW: 14, armW: 13.5,
    vest: true, browScar: true, keycard: '#7fd0f0', combatBoots: true, muscular: true, laceBoots: true
  },
  marco: {
    skin: '#e8c2a4', skinShade: '#be9172', blush: 'rgba(220, 124, 118, 0.22)', stubble: true,
    hair: '#4a3122', hairHi: '#946a4d', hairStyle: 'waves',
    top: '#3c3150', topShade: '#20192c', topLight: '#574873', topAccent: '#f2ece2',
    lapel: '#5a4b75', pants: '#272035', pantsShade: '#161221', shoes: '#361c19', rim: '#aa92cc',
    eyeCol: '#694e2c', jaw: 'refined',
    heightOff: -4, broad: 1, legW: 11.8, armW: 10,
    openCollar: true, signetRing: '#f5ca5a', pocketSq: '#e8dceb', oxfords: true
  },
  dennis: {
    skin: '#ecc8ab', skinShade: '#c29978', blush: 'rgba(226, 130, 124, 0.24)',
    hair: '#222936', hairHi: '#53627d', hairStreak: '#78e6ff', hairStyle: 'layered_street',
    top: '#315682', topShade: '#1d3452', topLight: '#4978b0', topAccent: '#d44541',
    pants: '#2b3444', pantsShade: '#1a202c', shoes: '#edf1f6', rim: '#7ed0f5',
    eyeCol: '#242020', jaw: 'slim',
    heightOff: 1, broad: 0, legW: 11.2, armW: 9.8,
    collarGlow: '#5ce2ff', gloves: '#1f2834', hood: true, whiteSocks: true, shoeAccent: '#3a78bf', sneakers: true
  },
  joe: {
    skin: '#e5be9e', skinShade: '#b88d6c', blush: 'rgba(214, 126, 110, 0.16)',
    hair: '#20232d', hairHi: '#535c73', hairStyle: 'neat_part',
    top: '#3a516b', topShade: '#223144', topLight: '#547396', topAccent: '#a8bdd4',
    pants: '#242b38', pantsShade: '#141923', shoes: '#42281a', rim: '#8fb2d4',
    eyeCol: '#231f1e', jaw: 'refined',
    heightOff: -2, broad: 1, legW: 11.8, armW: 10,
    rolledSleeves: true, watch: '#dce6f2', pen: '#eef4fa', tablet: true, dressBelt: '#2a1c14', oxfords: true
  },
  felix: {
    skin: '#ecc6a8', skinShade: '#c49776', blush: 'rgba(228, 134, 112, 0.24)',
    hair: '#96613a', hairHi: '#d99a64', hairStyle: 'curly',
    top: '#4c7847', topShade: '#2d4c2a', topLight: '#699e63', topAccent: '#eba944',
    pants: '#5c5040', pantsShade: '#3a3228', shoes: '#ded5c5', rim: '#96cc8a',
    eyeCol: '#34613b', jaw: 'slim',
    heightOff: 0, broad: 0, legW: 11.5, armW: 9.8,
    headphones: '#e65540', mismatchedSocks: true, hood: true, freckles: true, snackCorner: true, sneakers: true
  },
  ethan: {
    // Muted warm cotton-ivory jersey so bright Angel Grove / containment lights never blow out to glare!
    skin: '#f0d3bb', skinShade: '#c7a084', blush: 'rgba(222, 128, 114, 0.22)',
    hair: '#e0b852', hairHi: '#f7e18b', hairStyle: 'short_blond',
    cap: '#ebe7dc', capShade: '#cbc4b6', capBrim: '#c4312d',
    top: '#e6e1d5', topShade: '#b8b1a2', topLight: '#f3efe6', topAccent: '#c4312d',
    pants: '#dfd9cc', pantsShade: '#b2aa9a', shoes: '#ebe7dc', rim: '#f8f5ec',
    eyeCol: '#4584bd', jaw: 'athletic',
    heightOff: -5, broad: 5, legW: 13.2, armW: 12,
    belt: '#c4312d', wristband: '#1b1f26', collarGlow: '#9aa8f0',
    jersey18: true, pitcherArm: true, shoeAccent: '#c4312d', sneakers: true, muscular: true
  },
  nolan: {
    skin: '#eccbb1', skinShade: '#c2997c', blush: 'rgba(218, 122, 108, 0.20)',
    hair: '#523828', hairHi: '#91684e', hairStyle: 'messy',
    top: '#8c4c3a', topShade: '#542a20', topLight: '#b3664f', topAccent: '#d68c54',
    pants: '#2e3b4e', pantsShade: '#1a2330', shoes: '#262b36', rim: '#d99573',
    eyeCol: '#57442c', jaw: 'slim',
    heightOff: -4, broad: 0, legW: 11.6, armW: 9.8,
    glasses: '#b8cadc', glassesStyle: 'wire', notebook: '#f2e3c0',
    plaid: true, rolledSleeves: true, emberSpark: '#ff9640', oxfords: true
  }
};

function rr(ctx, x, y, w, h, rad, fill, stroke = null, lw = 1.6) {
  const r = Math.max(0, Math.min(rad, w / 2, h / 2));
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

function drawLayeredHairFront(ctx, style, cx, hy, cy, outline) {
  ctx.fillStyle = style.hair;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.9;
  ctx.lineJoin = 'round';

  if (style.hairStyle === 'buzzcut') {
    ctx.beginPath();
    ctx.moveTo(cx - 16.5, cy - 3);
    ctx.quadraticCurveTo(cx - 17, hy + 2, cx, hy + 0.5);
    ctx.quadraticCurveTo(cx + 17, hy + 2, cx + 16.5, cy - 3);
    ctx.quadraticCurveTo(cx + 9, hy + 9, cx, hy + 8);
    ctx.quadraticCurveTo(cx - 9, hy + 9, cx - 16.5, cy - 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Subtle buzz fade & crisp hair grain highlights
    ctx.strokeStyle = style.hairHi;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(cx, hy + 15, 10, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    for (let hx = -10; hx <= 10; hx += 4) ctx.fillRect(cx + hx, hy + 4.5, 1.5, 2.2);
    return;
  }

  if (style.hairStyle === 'curly') {
    const puffs = [
      [cx - 14, hy + 9, 7.2], [cx - 8, hy + 4, 8.2], [cx + 0, hy + 2.5, 8.5],
      [cx + 8.5, hy + 4.5, 8], [cx + 14.5, hy + 10, 7], [cx - 16.5, hy + 16.5, 5.5],
      [cx + 16.5, hy + 16.5, 5.5], [cx - 4, hy + 10.5, 6.2], [cx + 5, hy + 11, 6]
    ];
    for (const [px, py, r] of puffs) { ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    for (const [px, py, r] of puffs) { ctx.beginPath(); ctx.arc(px, py, r - 1.1, 0, Math.PI * 2); ctx.fill(); }
    // Glossy curl strands
    ctx.strokeStyle = style.hairHi; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx - 6, hy + 5.5, 4.5, Math.PI * 1.1, Math.PI * 1.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 4.5, hy + 6, 4.2, Math.PI * 1.15, Math.PI * 1.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 11.5, hy + 11, 3, Math.PI * 1.0, Math.PI * 1.7); ctx.stroke();
    return;
  }

  if (style.hairStyle === 'waves') {
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy + 3);
    ctx.quadraticCurveTo(cx - 21, hy + 2, cx - 5, hy);
    ctx.quadraticCurveTo(cx + 10, hy - 2.5, cx + 20, hy + 6);
    ctx.quadraticCurveTo(cx + 21, cy, cx + 17.5, cy + 3);
    ctx.quadraticCurveTo(cx + 14, hy + 12, cx + 7, hy + 10.5);
    ctx.quadraticCurveTo(cx + 0, hy + 15.5, cx - 7, hy + 10.5);
    ctx.quadraticCurveTo(cx - 14, hy + 16, cx - 18, cy + 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = style.hairHi; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 11, hy + 7.5); ctx.quadraticCurveTo(cx + 2, hy + 1, cx + 14, hy + 8); ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(cx - 6, hy + 11); ctx.quadraticCurveTo(cx + 4, hy + 6, cx + 11, hy + 11); ctx.stroke();
    return;
  }

  if (style.hairStyle === 'messy') {
    ctx.beginPath();
    ctx.moveTo(cx - 17.5, cy + 3);
    ctx.lineTo(cx - 20.5, hy + 9);
    ctx.lineTo(cx - 14, hy + 4.5);
    ctx.lineTo(cx - 10, hy + 0);
    ctx.lineTo(cx - 4, hy + 4);
    ctx.lineTo(cx + 2, hy - 2);
    ctx.lineTo(cx + 9, hy + 3.5);
    ctx.lineTo(cx + 16, hy + 1);
    ctx.lineTo(cx + 20, hy + 10);
    ctx.lineTo(cx + 17.5, cy + 3);
    ctx.quadraticCurveTo(cx + 13, hy + 14, cx + 6, hy + 12.5);
    ctx.lineTo(cx + 1, hy + 17);
    ctx.lineTo(cx - 5, hy + 12);
    ctx.lineTo(cx - 11, hy + 16.5);
    ctx.quadraticCurveTo(cx - 15, hy + 13, cx - 17.5, cy + 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = style.hairHi; ctx.lineWidth = 2.1; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx - 1, hy + 14, 11.5, Math.PI * 1.18, Math.PI * 1.72); ctx.stroke();
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(cx + 2, hy + 1); ctx.lineTo(cx + 5, hy + 7); ctx.stroke();
    return;
  }

  if (style.hairStyle === 'sidepart' || style.hairStyle === 'neat_part') {
    ctx.beginPath();
    ctx.moveTo(cx - 17.5, cy + 2);
    ctx.quadraticCurveTo(cx - 19, hy + 1, cx - 5, hy);
    ctx.quadraticCurveTo(cx + 17, hy - 0.5, cx + 17.5, cy + 2);
    ctx.quadraticCurveTo(cx + 14, hy + 13.5, cx + 7, hy + 12);
    ctx.quadraticCurveTo(cx - 2, hy + 15, cx - 9, hy + 9.5);
    ctx.quadraticCurveTo(cx - 14, hy + 14, cx - 17.5, cy + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = style.hairHi; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 7.5, hy + 3.5); ctx.quadraticCurveTo(cx + 2, hy + 2.5, cx + 11.5, hy + 7.5); ctx.stroke();
    ctx.strokeStyle = outline; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(cx - 8, hy + 2); ctx.lineTo(cx - 9.5, hy + 9); ctx.stroke();
    return;
  }

  // short_textured / short_blond / layered_street
  ctx.beginPath();
  ctx.moveTo(cx - 17.5, cy + 2);
  ctx.quadraticCurveTo(cx - 19, hy + 1, cx, hy);
  ctx.quadraticCurveTo(cx + 19, hy + 1, cx + 17.5, cy + 2);
  ctx.quadraticCurveTo(cx + 13.5, hy + 14, cx + 7.5, hy + 12);
  ctx.quadraticCurveTo(cx + 1, hy + 17, cx - 5, hy + 12);
  ctx.quadraticCurveTo(cx - 11.5, hy + 16.5, cx - 17.5, cy + 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = style.hairHi; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, hy + 15, 11, Math.PI * 1.18, Math.PI * 1.8); ctx.stroke();
  ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(cx - 8, hy + 8); ctx.lineTo(cx - 5, hy + 13); ctx.moveTo(cx + 4, hy + 7.5); ctx.lineTo(cx + 7, hy + 12.5); ctx.stroke();

  if (style.hairStreak) {
    // Dennis iconic silver-cyan dyed front streak on his left forehead (viewer right)
    ctx.fillStyle = style.hairStreak;
    ctx.beginPath();
    ctx.moveTo(cx + 14.5, hy + 6.5);
    ctx.quadraticCurveTo(cx + 6.5, hy + 11, cx + 9.5, hy + 24);
    ctx.quadraticCurveTo(cx + 16.5, hy + 17.5, cx + 14.5, hy + 6.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#14202c'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = '#dcf9ff'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(cx + 12.5, hy + 9); ctx.quadraticCurveTo(cx + 9.5, hy + 15, cx + 11, hy + 20); ctx.stroke();
  }
}

function drawShoe(ctx, x, y, w, h, style, isSide, faceLeft = false) {
  const outline = '#17110d';
  if (style.crewSocks) {
    rr(ctx, x, y, w, h - 1, 4.2, '#f6faff', outline, 1.8);
    // Cool-gray knitted heel/sole shading so unmistakably a white crew sock (not shoe, not bare skin)
    ctx.fillStyle = '#c4cfde';
    ctx.fillRect(x + 2, y + h - 4.2, w - 4, 2.4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 3, y + 1.4, w * 0.45, 2.0);
    return;
  }

  const sg = ctx.createLinearGradient(x, y, x, y + h);
  sg.addColorStop(0, style.shoes);
  sg.addColorStop(0.75, style.shoes);
  sg.addColorStop(1, '#12151c');
  rr(ctx, x, y, w, h, 4.2, sg, outline, 1.8);

  // Rubber/leather sole step
  ctx.fillStyle = style.sneakers ? '#d8d2c6' : '#16110e';
  ctx.fillRect(x + 1.5, y + h - 3.2, w - 3, 2.6);
  ctx.strokeStyle = outline; ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.moveTo(x + 1, y + h - 3.2); ctx.lineTo(x + w - 1, y + h - 3.2); ctx.stroke();

  if (style.shoeAccent) {
    ctx.fillStyle = style.shoeAccent;
    ctx.fillRect(x + 2, y + h - 6.2, w - 4, 2.4);
  }
  // Laces detail
  if (style.sneakers || style.laceBoots || style.oxfords) {
    ctx.strokeStyle = style.sneakers ? '#f8f6f0' : 'rgba(210, 222, 236, 0.55)';
    ctx.lineWidth = 1.2;
    const lx0 = isSide ? (faceLeft ? x + 4 : x + w - 10) : x + 4;
    const lx1 = isSide ? lx0 + 6 : x + w - 4;
    ctx.beginPath();
    ctx.moveTo(lx0, y + 2.4); ctx.lineTo(lx1, y + 2.4);
    ctx.moveTo(lx0 + 0.5, y + 4.6); ctx.lineTo(lx1 - 0.5, y + 4.6);
    ctx.stroke();
  }
  // Specular leather/toe highlight
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(x + 3, y + 1.5, Math.max(4, w * 0.35), 1.8);
}

function drawCharacterFrame(style, dir, phase, idleMode = 0) {
  // idleMode: 0 = calm, 1 = gentle breathe, 2 = natural eye blink
  const c = document.createElement('canvas');
  c.width = SPRITE_W;
  c.height = SPRITE_H;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const outline = '#16110e';
  const bw = style.broad || 0;
  const hOff = style.heightOff || 0;
  const legW = style.legW || 12;
  const armW = style.armW || 10.5;
  const isBlinking = idleMode === 2;
  const walkBob = (phase === 1 || phase === 3) ? -3.0 : 0;
  const idleBob = (phase === 0 && idleMode === 1) ? 1.5 : 0;
  const bob = walkBob + idleBob;

  const leftLegOff = phase === 1 ? -6 : phase === 3 ? 3 : 0;
  const rightLegOff = phase === 3 ? -6 : phase === 1 ? 3 : 0;
  const armSwing = phase === 1 ? 7.5 : phase === 3 ? -7.5 : 0;
  const cx = SPRITE_W / 2; // 48

  // --- STRUCTURED LEGS, KNEES, SOCKS & SHOES (long 1:1.8 proportions: y=92..136) ---
  const legTop = 92 + hOff * 0.45 + (phase === 0 ? idleBob * 0.35 : 0);
  const legH = 42 - hOff * 0.45;
  const drawSockDetail = (sx, sy, lw, lh, isBackLeg = false) => {
    if (style.jersey18) {
      // Ethan double red-striped white stirrup baseball socks
      ctx.fillStyle = '#c4312d';
      ctx.fillRect(sx + 1.5, sy + 6, 2.2, lh - 18);
      rr(ctx, sx + 0.8, sy + lh - 16, lw - 1.6, 15.5, 2, isBackLeg ? '#d8d2c6' : '#f1ede4');
      ctx.fillStyle = '#c4312d';
      ctx.fillRect(sx + 0.8, sy + lh - 13.5, lw - 1.6, 2.6);
      ctx.fillRect(sx + 0.8, sy + lh - 8.2, lw - 1.6, 2.6);
      // subtle calf shadow
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(sx + lw - 3, sy + lh - 15.5, 2, 14);
    } else if (style.mismatchedSocks) {
      // Felix signature mismatched patterned socks (teal stripe / coral dot)
      const isLeft = sx < cx;
      rr(ctx, sx + 0.8, sy + lh - 11.5, lw - 1.6, 10.5, 2, isLeft ? '#3cb5a7' : '#e66c4d');
      if (isLeft) {
        ctx.fillStyle = '#e8fcf9';
        ctx.fillRect(sx + 1, sy + lh - 9, lw - 2, 2);
        ctx.fillRect(sx + 1, sy + lh - 5, lw - 2, 1.5);
      } else {
        ctx.fillStyle = '#ffe0a3';
        ctx.beginPath(); ctx.arc(sx + 4, sy + lh - 7.5, 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(sx + lw - 3.8, sy + lh - 4.5, 1.4, 0, Math.PI * 2); ctx.fill();
      }
    } else if (style.whiteSocks) {
      rr(ctx, sx + 0.8, sy + lh - 10, lw - 1.6, 9, 1.8, '#eff3f8');
      ctx.fillStyle = '#bac6d6';
      ctx.fillRect(sx + 1.5, sy + lh - 8.8, lw - 3, 1.3);
    } else if (style.crewSocks) {
      // Justin dojo crisp white mid-calf ribbed crew socks clearly separated from warm ivory gi trousers
      ctx.fillStyle = '#9e9585';
      ctx.fillRect(sx + 0.5, sy + lh - 18.5, lw - 1, 2.2);
      rr(ctx, sx + 0.9, sy + lh - 16.5, lw - 1.8, 16.5, 2.2, isBackLeg ? '#dce4ee' : '#f6faff', outline, 1.2);
      // Elastic ribbed knit stripes
      ctx.fillStyle = isBackLeg ? '#8190a4' : '#96a6ba';
      ctx.fillRect(sx + 1.8, sy + lh - 14.8, lw - 3.6, 1.8);
      ctx.fillStyle = '#c8d3e2';
      ctx.fillRect(sx + 1.8, sy + lh - 11.5, lw - 3.6, 1.6);
      ctx.fillStyle = '#e0e7f0';
      ctx.fillRect(sx + 3.2, sy + lh - 15.2, 1.1, 12);
      ctx.fillRect(sx + lw - 4.5, sy + lh - 15.2, 1.1, 12);
    } else if (style.combatBoots) {
      rr(ctx, sx + 0.4, sy + lh - 15, lw - 0.8, 14.5, 2.5, '#191e28', outline, 1.3);
      ctx.fillStyle = '#5c6b82';
      ctx.fillRect(sx + 2, sy + lh - 13, lw - 4, 1.8);
      ctx.fillRect(sx + 2, sy + lh - 9.5, lw - 4, 1.8);
    }
  };

  if (dir === 'down' || dir === 'up') {
    const ly = legTop + Math.min(0, leftLegOff);
    const ry = legTop + Math.min(0, rightLegOff);
    const lx = cx - legW - 2.6;
    const rx = cx + 2.6;

    const legGradL = ctx.createLinearGradient(lx, 0, lx + legW, 0);
    legGradL.addColorStop(0, style.pantsShade); legGradL.addColorStop(0.32, style.pants); legGradL.addColorStop(1, style.pantsShade);
    const legGradR = ctx.createLinearGradient(rx, 0, rx + legW, 0);
    legGradR.addColorStop(0, style.pantsShade); legGradR.addColorStop(0.68, style.pants); legGradR.addColorStop(1, style.pantsShade);

    rr(ctx, lx, ly, legW, legH, 4.5, legGradL, outline, 1.9);
    rr(ctx, rx, ry, legW, legH, 4.5, legGradR, outline, 1.9);
    // Knee crease fold & subtle vertical highlight
    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(lx + 2.5, ly + legH * 0.46); ctx.quadraticCurveTo(lx + legW / 2, ly + legH * 0.49, lx + legW - 2.5, ly + legH * 0.46);
    ctx.moveTo(rx + 2.5, ry + legH * 0.46); ctx.quadraticCurveTo(rx + legW / 2, ry + legH * 0.49, rx + legW - 2.5, ry + legH * 0.46);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(lx + 2.5, ly + 4, 2.5, legH * 0.36);
    ctx.fillRect(rx + 2.5, ry + 4, 2.5, legH * 0.36);

    // Side cargo pockets on Leon/Felix/Dennis
    if (style.combatBoots || style.mismatchedSocks) {
      rr(ctx, lx + 1, ly + 11, 3.8, 8.5, 1, style.pantsShade);
      rr(ctx, rx + legW - 4.8, ry + 11, 3.8, 8.5, 1, style.pantsShade);
    }

    drawSockDetail(lx, ly, legW, legH, false);
    drawSockDetail(rx, ry, legW, legH, false);

    drawShoe(ctx, lx - 1.5, ly + legH - 4.5, legW + 3.2, 10.5, style, false);
    drawShoe(ctx, rx - 1.5, ry + legH - 4.5, legW + 3.2, 10.5, style, false);
  } else {
    const faceLeft = dir === 'left';
    const baseStagger = faceLeft ? -2.4 : 2.4;
    const stride = phase === 1 ? -9.5 : phase === 3 ? 9.5 : baseStagger;
    const backStride = phase === 1 || phase === 3 ? -Math.round(stride * 0.72) : -baseStagger;
    const drawSideLeg = (ox, isFront) => {
      const lx = cx - legW / 2 + ox;
      const ly = legTop + (isFront ? Math.min(0, -Math.abs(stride) * 0.14) : 0);
      rr(ctx, lx, ly, legW + 0.5, legH, 4.5, isFront ? style.pants : style.pantsShade, outline, 1.8);
      ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(lx + 2.5, ly + legH * 0.48); ctx.lineTo(lx + legW - 1.5, ly + legH * 0.48); ctx.stroke();
      drawSockDetail(lx, ly, legW + 0.5, legH, !isFront);
      drawShoe(ctx, lx - (faceLeft ? 3.2 : 1.0), 129, legW + 4.8, 10.5, style, true, faceLeft);
    };
    drawSideLeg(backStride, false);
    drawSideLeg(stride, true);
  }

  // --- TORSO, SHOULDERS & ATHLETIC V-TAPER (y=55..96) ---
  const ty = 55 + hOff + bob;
  const th = 41 - hOff * 0.45;
  const shoulderW = 36 + bw * 2.6;
  const waistW = style.muscular ? shoulderW - 7 : shoulderW - 3;

  const torsoG = ctx.createLinearGradient(cx - shoulderW / 2, ty, cx + shoulderW / 2, ty);
  torsoG.addColorStop(0, style.topShade);
  torsoG.addColorStop(0.24, style.top);
  torsoG.addColorStop(0.50, style.topLight || style.top);
  torsoG.addColorStop(0.76, style.top);
  torsoG.addColorStop(1, style.topShade);

  // Subtle sculpted V-taper torso polygon
  ctx.fillStyle = torsoG;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(cx - shoulderW / 2 + 6, ty);
  ctx.lineTo(cx + shoulderW / 2 - 6, ty);
  ctx.quadraticCurveTo(cx + shoulderW / 2 + 1, ty + 2, cx + shoulderW / 2, ty + 11);
  ctx.lineTo(cx + waistW / 2, ty + th - 4);
  ctx.quadraticCurveTo(cx + waistW / 2 - 1, ty + th, cx + waistW / 2 - 6, ty + th);
  ctx.lineTo(cx - waistW / 2 + 6, ty + th);
  ctx.quadraticCurveTo(cx - waistW / 2 + 1, ty + th, cx - waistW / 2, ty + th - 4);
  ctx.lineTo(cx - shoulderW / 2, ty + 11);
  ctx.quadraticCurveTo(cx - shoulderW / 2 - 1, ty + 2, cx - shoulderW / 2 + 6, ty);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Fabric fold shadows & athletic chest contour
  ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx - waistW / 2 + 5, ty + th - 11); ctx.quadraticCurveTo(cx - 5, ty + th - 9, cx - 2, ty + th - 13);
  ctx.moveTo(cx + waistW / 2 - 5, ty + th - 11); ctx.quadraticCurveTo(cx + 5, ty + th - 9, cx + 2, ty + th - 13);
  ctx.stroke();
  if (style.muscular && dir === 'down') {
    ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - 11, ty + 14); ctx.quadraticCurveTo(cx - 5, ty + 17.5, cx - 1, ty + 15);
    ctx.moveTo(cx + 11, ty + 14); ctx.quadraticCurveTo(cx + 5, ty + 17.5, cx + 1, ty + 15);
    ctx.stroke();
  }

  // Crisp upper-shoulder cool/warm rim highlight (keeps Molong & Leon razor-clear!)
  if (style.rim) {
    ctx.strokeStyle = style.rim;
    ctx.globalAlpha = style.isMasked ? 0.72 : 0.45;
    ctx.lineWidth = style.isMasked ? 2.2 : 1.7;
    ctx.beginPath();
    ctx.moveTo(cx - shoulderW / 2 + 5, ty + 2);
    ctx.lineTo(cx + shoulderW / 2 - 5, ty + 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Coat tails (Molong trench coat with animated swing & cool slate hem trim)
  if (style.coatTail) {
    const tailSwing = phase === 1 ? -3.0 : phase === 3 ? 3.0 : 0;
    const drawTail = (tx0, flip) => {
      ctx.fillStyle = style.top;
      ctx.strokeStyle = outline; ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(tx0, ty + th - 5);
      ctx.lineTo(tx0 + 16, ty + th - 5);
      ctx.lineTo(tx0 + 17 + tailSwing + flip, ty + th + 20);
      ctx.lineTo(tx0 - 1 + tailSwing, ty + th + 20);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = style.rim; ctx.globalAlpha = 0.55; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(tx0 + 1 + tailSwing, ty + th + 18.5); ctx.lineTo(tx0 + 15 + tailSwing + flip, ty + th + 18.5); ctx.stroke();
      ctx.globalAlpha = 1;
    };
    drawTail(cx - waistW / 2 - 1, -1.5);
    drawTail(cx + 1, 1.5);
  }

  // Belts
  if (style.belt) {
    rr(ctx, cx - waistW / 2 + 1, ty + th - 8, waistW - 2, 6.2, 1.6, style.belt, outline, 1.1);
    if (style.isDojoGi) {
      rr(ctx, cx - 4.5, ty + th - 9, 9, 8.2, 2, '#14171e', outline, 1.1);
      ctx.fillStyle = '#1f232c';
      ctx.beginPath(); ctx.moveTo(cx - 2, ty + th - 1.5); ctx.lineTo(cx - 10, ty + th + 13); ctx.lineTo(cx - 3.5, ty + th + 13); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 2, ty + th - 1.5); ctx.lineTo(cx + 10, ty + th + 13); ctx.lineTo(cx + 3.5, ty + th + 13); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      rr(ctx, cx - 4.8, ty + th - 8.2, 9.6, 6.6, 1.2, '#f0ce70', '#5c4110', 1);
    }
  } else if (style.dressBelt && dir === 'down') {
    rr(ctx, cx - waistW / 2 + 1, ty + th - 7, waistW - 2, 5, 1.2, style.dressBelt);
    rr(ctx, cx - 4.2, ty + th - 7.2, 8.4, 5.4, 1, '#cfd9e6', '#2a333f', 0.9);
  }

  // --- OUTFIT DETAILS BY DIRECTION ---
  if (dir === 'down') {
    if (style.isMasked && style.standCollar) {
      // Molong lifted stand-collar long trench coat + silver clasps + double lapels + bright gold key ring
      rr(ctx, cx - 12, ty - 6, 24, 9, 3, style.topLight, outline, 1.5);
      ctx.fillStyle = style.topAccent;
      ctx.beginPath(); ctx.moveTo(cx - 13, ty + 2); ctx.lineTo(cx - 1.5, ty + 22); ctx.lineTo(cx - 15, ty + 18); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 13, ty + 2); ctx.lineTo(cx + 1.5, ty + 22); ctx.lineTo(cx + 15, ty + 18); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#18202c'; ctx.fillRect(cx - 2, ty + 2, 4, th - 4);
      // Brushed steel trench buttons & belt cinch
      for (const by of [ty + 18, ty + 26, ty + 33]) {
        ctx.fillStyle = '#bdd0e8';
        ctx.beginPath(); ctx.arc(cx - 5.5, by, 1.7, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + 5.5, by, 1.7, 0, Math.PI * 2); ctx.fill();
      }
      // Subtle diagonal shoulder harness seam
      ctx.strokeStyle = '#6c85ab'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(cx - 15, ty + 3); ctx.lineTo(cx - 9, ty + 18); ctx.moveTo(cx + 15, ty + 3); ctx.lineTo(cx + 9, ty + 18); ctx.stroke();
      // Gleaming brass facility master key ring on hip
      if (style.keyRing) {
        ctx.strokeStyle = '#f2ca62'; ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.arc(cx - 12, ty + th - 6, 4.2, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#fce398';
        ctx.fillRect(cx - 14, ty + th - 2, 2.2, 6.5);
        ctx.fillRect(cx - 10.5, ty + th - 1.5, 2.0, 5.2);
      }
    } else if (style.suit) {
      ctx.fillStyle = style.topAccent;
      ctx.beginPath(); ctx.moveTo(cx - 9, ty + 1); ctx.lineTo(cx + 9, ty + 1); ctx.lineTo(cx, ty + 26); ctx.closePath(); ctx.fill();
      ctx.fillStyle = style.lapel;
      ctx.beginPath(); ctx.moveTo(cx - 13, ty + 1); ctx.lineTo(cx - 8, ty + 1); ctx.lineTo(cx - 1, ty + 25); ctx.lineTo(cx - 12, ty + 18); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx + 13, ty + 1); ctx.lineTo(cx + 8, ty + 1); ctx.lineTo(cx + 1, ty + 25); ctx.lineTo(cx + 12, ty + 18); ctx.closePath(); ctx.fill();
      ctx.fillStyle = style.tie;
      ctx.beginPath(); ctx.moveTo(cx - 2.6, ty + 2.5); ctx.lineTo(cx + 2.6, ty + 2.5); ctx.lineTo(cx + 3.4, ty + 22); ctx.lineTo(cx, ty + 26.5); ctx.lineTo(cx - 3.4, ty + 22); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d9dee6'; ctx.fillRect(cx - 3.2, ty + 12, 6.4, 1.3); // tie clip
      rr(ctx, cx + 8, ty + 11, 7.5, 3.6, 1, style.pocketSq);
      ctx.fillStyle = '#121b2b'; ctx.beginPath(); ctx.arc(cx, ty + 30, 1.9, 0, Math.PI * 2); ctx.fill();
    } else if (style.openCollar) {
      ctx.fillStyle = style.topAccent;
      ctx.beginPath(); ctx.moveTo(cx - 10, ty + 1); ctx.lineTo(cx + 10, ty + 1); ctx.lineTo(cx, ty + 24); ctx.closePath(); ctx.fill();
      ctx.fillStyle = style.skin;
      ctx.beginPath(); ctx.moveTo(cx - 5.5, ty + 1); ctx.lineTo(cx + 5.5, ty + 1); ctx.lineTo(cx, ty + 16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = style.lapel;
      ctx.beginPath(); ctx.moveTo(cx - 13, ty + 1); ctx.lineTo(cx - 9, ty + 1); ctx.lineTo(cx - 1, ty + 25); ctx.lineTo(cx - 12, ty + 18); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx + 13, ty + 1); ctx.lineTo(cx + 9, ty + 1); ctx.lineTo(cx + 1, ty + 25); ctx.lineTo(cx + 12, ty + 18); ctx.closePath(); ctx.fill();
      if (style.pocketSq) rr(ctx, cx + 8.5, ty + 11, 6.8, 3.2, 1, style.pocketSq);
    } else if (style.vest) {
      // Leon detailed plate-carrier tactical vest with MOLLE webbing, chest pouches & cyan keycard
      rr(ctx, cx - shoulderW / 2 + 5, ty + 2, shoulderW - 10, th - 5, 4, style.topAccent, '#11161f', 1.6);
      ctx.fillStyle = '#1b212b'; ctx.fillRect(cx - 2, ty + 2, 4, th - 5);
      // Shoulder strap webbing & metal buckles
      ctx.fillStyle = '#62738c';
      ctx.fillRect(cx - 15, ty + 1, 5.5, 9);
      ctx.fillRect(cx + 9.5, ty + 1, 5.5, 9);
      rr(ctx, cx - 15.5, ty + 9, 6.5, 3, 1, '#98aac4');
      rr(ctx, cx + 9, ty + 9, 6.5, 3, 1, '#98aac4');
      // MOLLE loops & dual cargo pouches
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      for (let wy = ty + 16; wy < ty + 24; wy += 4) ctx.fillRect(cx - 16, wy, 32, 1.4);
      rr(ctx, cx - 16, ty + 20, 11.5, 11, 2, '#2a3240', '#607087', 1.1);
      rr(ctx, cx + 4.5, ty + 20, 11.5, 11, 2, '#2a3240', '#607087', 1.1);
      // Cyan containment keycard badge
      if (style.keycard) {
        rr(ctx, cx + 6, ty + 7.5, 8.5, 6, 1.2, '#e8f1f8', outline, 0.9);
        ctx.fillStyle = style.keycard; ctx.fillRect(cx + 7, ty + 8.6, 6.5, 2.2);
      }
    } else if (style.athletic) {
      // Jason red athletic track jacket: collar stand, white chest stripe, metallic zipper, zip pockets
      rr(ctx, cx - 9, ty - 2, 18, 5, 2, '#9e2322', outline, 1.2);
      ctx.fillStyle = style.topAccent;
      ctx.fillRect(cx - shoulderW / 2 + 2.5, ty + 9.5, shoulderW - 5, 5.5);
      // Slight fabric highlight along crimson shoulders
      ctx.fillStyle = 'rgba(255,235,225,0.22)';
      ctx.fillRect(cx - shoulderW / 2 + 6, ty + 3, shoulderW - 12, 3);
      // Zipper track + silver pull
      ctx.fillStyle = '#401010'; ctx.fillRect(cx - 1.3, ty + 2, 2.6, th - 4);
      ctx.fillStyle = '#e8ecf2'; ctx.fillRect(cx - 1.8, ty + 6.5, 3.6, 4.2);
      // Diagonal zipped pockets
      ctx.strokeStyle = '#5e1414'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(cx - 14, ty + 26); ctx.lineTo(cx - 8, ty + 34); ctx.moveTo(cx + 14, ty + 26); ctx.lineTo(cx + 8, ty + 34); ctx.stroke();
    } else if (style.jersey18) {
      // Ethan muted crisp ivory baseball jersey: red piping, buttons, matte COLE wordmark
      ctx.fillStyle = style.topAccent;
      ctx.fillRect(cx - 1.5, ty + 2, 3, th - 8);
      ctx.fillRect(cx - 10, ty + 1, 20, 2.8);
      // Subtle seam folds on cotton jersey
      ctx.strokeStyle = style.topShade; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(cx - 11, ty + 19); ctx.lineTo(cx - 9, ty + 31); ctx.moveTo(cx + 11, ty + 19); ctx.lineTo(cx + 9, ty + 31); ctx.stroke();
      ctx.fillStyle = style.top; ctx.fillRect(cx - 14, ty + 9.5, 28, 9.2);
      ctx.font = '900 10.5px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#c4312d'; ctx.fillText('COLE', cx, ty + 14.3);
      ctx.textAlign = 'left';
      for (const by of [ty + 21, ty + 26.5, ty + 32]) {
        ctx.fillStyle = '#d4cdc0'; ctx.beginPath(); ctx.arc(cx, by, 1.3, 0, Math.PI * 2); ctx.fill();
      }
    } else if (style.isDojoGi) {
      ctx.fillStyle = style.skin;
      ctx.beginPath(); ctx.moveTo(cx - 8, ty + 1); ctx.lineTo(cx + 8, ty + 1); ctx.lineTo(cx, ty + 15); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#b6ae9d'; ctx.lineWidth = 4.2;
      ctx.beginPath(); ctx.moveTo(cx - 10, ty + 1); ctx.lineTo(cx + 6, ty + 29); ctx.moveTo(cx + 10, ty + 1); ctx.lineTo(cx - 6, ty + 29); ctx.stroke();
      ctx.strokeStyle = outline; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(cx - 8, ty + 1); ctx.lineTo(cx + 5, ty + 24); ctx.stroke();
    } else if (style.plaid) {
      ctx.fillStyle = 'rgba(214, 140, 84, 0.85)';
      ctx.fillRect(cx - 13, ty + 2, 4, th - 4); ctx.fillRect(cx + 9, ty + 2, 4, th - 4);
      ctx.fillRect(cx - shoulderW / 2 + 2, ty + 11, shoulderW - 4, 3.6);
      ctx.fillRect(cx - shoulderW / 2 + 3, ty + 23, shoulderW - 6, 3.6);
      ctx.fillStyle = '#381a14';
      ctx.fillRect(cx - 6, ty + 2, 2.2, th - 4); ctx.fillRect(cx + 4, ty + 2, 2.2, th - 4);
      ctx.fillRect(cx - 1.1, ty + 2, 2.2, th - 4);
      rr(ctx, cx + 6, ty + 12, 8.5, 9, 1.5, null, '#381a14', 1.1); // chest pocket
    } else if (style.hood) {
      if (style.hairStreak) {
        // Dennis streetwear hoodie: red chest panel, center zipper, drawstrings, kangaroo pocket
        rr(ctx, cx - shoulderW / 2 + 2.5, ty + 7, shoulderW - 5, 10, 2, style.topAccent);
        ctx.fillStyle = '#1b2c42'; ctx.fillRect(cx - 1, ty + 2, 2, th - 4);
        ctx.fillStyle = '#f4f7fc'; ctx.fillRect(cx - 5, ty + 2, 2, 13); ctx.fillRect(cx + 3, ty + 2, 2, 13);
        rr(ctx, cx - 12, ty + 22, 24, 12, 3, style.topShade, '#5680b0', 1.2);
      } else {
        // Felix olive hoodie: pouch pocket, data cable loop, orange chip packet corner
        ctx.fillStyle = style.topAccent; ctx.fillRect(cx - 5, ty + 2, 2.2, 13); ctx.fillRect(cx + 2.8, ty + 2, 2.2, 13);
        rr(ctx, cx - 13, ty + 21, 26, 13, 3.5, style.topShade, '#79ad70', 1.2);
        if (style.snackCorner) {
          rr(ctx, cx + 6.5, ty + 17.5, 7, 6.5, 1, '#f0a23c', outline, 1);
          ctx.strokeStyle = '#62d1eb'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(cx - 10, ty + 22); ctx.quadraticCurveTo(cx - 12, ty + 14, cx - 7, ty + 17); ctx.stroke();
        }
      }
    } else {
      // Joe sleek steel-blue button-down shirt
      ctx.fillStyle = style.skin;
      ctx.beginPath(); ctx.moveTo(cx - 5, ty + 1); ctx.lineTo(cx + 5, ty + 1); ctx.lineTo(cx, ty + 9); ctx.closePath(); ctx.fill();
      ctx.fillStyle = style.topShade; ctx.fillRect(cx - 1.5, ty + 8, 3, th - 9);
      for (const by of [ty + 14, ty + 22, ty + 30]) {
        ctx.fillStyle = '#dce6f2'; ctx.beginPath(); ctx.arc(cx, by, 1.3, 0, Math.PI * 2); ctx.fill();
      }
      rr(ctx, cx + 6, ty + 12, 8.5, 8.5, 1.2, null, style.topShade, 1.1);
    }

    if (style.headphones) {
      ctx.strokeStyle = '#242933'; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(cx, ty + 3, 14, 0.14 * Math.PI, 0.86 * Math.PI); ctx.stroke();
      rr(ctx, cx - 18, ty + 2, 8.5, 12, 3.2, style.headphones, outline, 1.5);
      rr(ctx, cx + 9.5, ty + 2, 8.5, 12, 3.2, style.headphones, outline, 1.5);
      ctx.fillStyle = '#ffaba0'; ctx.fillRect(cx - 15.5, ty + 4, 2.5, 6.5); ctx.fillRect(cx + 12, ty + 4, 2.5, 6.5);
    }
    if (style.collarGlow) {
      rr(ctx, cx - 14, ty - 3.5, 28, 7.5, 3.2, '#1b222e', outline, 1.4);
      rr(ctx, cx - 8, ty - 1, 16, 3, 1.2, style.collarGlow);
    }
  } else if (dir === 'up') {
    if (style.jersey18) {
      ctx.fillStyle = style.topAccent; ctx.fillRect(cx - 10, ty + 1, 20, 2.8);
      ctx.font = '900 20px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = style.topAccent; ctx.fillText('18', cx, ty + 20);
      ctx.textAlign = 'left';
    } else if (style.vest) {
      rr(ctx, cx - shoulderW / 2 + 5, ty + 2, shoulderW - 10, th - 5, 4, style.topAccent, '#11161f', 1.4);
      ctx.fillStyle = '#5f7087'; ctx.fillRect(cx - 13, ty + 10, 26, 3); ctx.fillRect(cx - 13, ty + 21, 26, 3);
    } else if (style.plaid) {
      ctx.fillStyle = 'rgba(214, 140, 84, 0.8)';
      ctx.fillRect(cx - 12, ty + 2, 4, th - 4); ctx.fillRect(cx + 8, ty + 2, 4, th - 4);
      ctx.fillRect(cx - shoulderW / 2 + 2, ty + 12, shoulderW - 4, 3.6);
      ctx.fillRect(cx - shoulderW / 2 + 3, ty + 24, shoulderW - 6, 3.6);
    } else if (style.hood) {
      rr(ctx, cx - 14, ty - 1, 28, 12, 5, style.topShade, outline, 1.5);
      if (style.hairStreak) { ctx.fillStyle = style.topAccent; ctx.fillRect(cx - shoulderW / 2 + 3, ty + 11, shoulderW - 6, 6); }
    } else if (style.athletic) {
      ctx.fillStyle = style.topAccent; ctx.fillRect(cx - shoulderW / 2 + 3, ty + 10, shoulderW - 6, 5.5);
    }
    if (style.collarGlow) {
      rr(ctx, cx - 13, ty - 3, 26, 6.5, 3, '#1b222e', outline, 1.3);
      ctx.fillStyle = style.collarGlow; ctx.fillRect(cx - 6, ty - 0.8, 12, 2.4);
    }
  } else {
    if (style.jersey18) { ctx.fillStyle = style.topAccent; ctx.fillRect(cx - 1.5, ty + 1, 3.2, th - 6); }
    else if (style.plaid) {
      ctx.fillStyle = 'rgba(214, 140, 84, 0.85)';
      ctx.fillRect(cx - shoulderW / 2 + 4, ty + 12, shoulderW - 8, 3.5);
      ctx.fillRect(cx - shoulderW / 2 + 4, ty + 24, shoulderW - 8, 3.5);
    } else if (style.vest) {
      rr(ctx, cx - shoulderW / 2 + 6, ty + 3, shoulderW - 12, th - 7, 3, style.topAccent, '#11161f', 1.3);
    } else if (style.athletic) {
      ctx.fillStyle = style.topAccent; ctx.fillRect(cx - shoulderW / 2 + 4, ty + 9.5, shoulderW - 8, 5);
    } else if (style.hairStreak) {
      ctx.fillStyle = style.topAccent; ctx.fillRect(cx - shoulderW / 2 + 4, ty + 7.5, shoulderW - 8, 8);
    }
    if (style.headphones) rr(ctx, cx - 4.5, ty + 2, 9, 12, 3, style.headphones, outline, 1.4);
    if (style.collarGlow) {
      rr(ctx, cx - 10, ty - 3, 20, 6.5, 2.8, '#1b222e', outline, 1.2);
      ctx.fillStyle = style.collarGlow; ctx.fillRect(cx - 5, ty - 0.8, 10, 2.4);
    }
  }

  // --- STRUCTURED ARMS, FOREARMS, HANDS & HELD PROPS ---
  const handCol = style.gloves || style.skin;
  const drawHand = (hx, hy0, r = 4.6) => {
    ctx.fillStyle = handCol; ctx.strokeStyle = outline; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(hx, hy0, r, r * 1.15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(hx + (hx < cx ? 3.2 : -3.2), hy0 - 1.5, 2, 2.6, hx < cx ? 0.5 : -0.5, 0, Math.PI * 2); ctx.fill();
  };

  if (dir === 'down' || dir === 'up') {
    const leftArmW = style.pitcherArm ? armW + 2.4 : armW; // viewer left = Ethan's thicker RIGHT throwing arm!
    const rightArmW = armW;
    const lax = cx - shoulderW / 2 - leftArmW + 3;
    const rax = cx + shoulderW / 2 - 3;
    const laY = ty + 3 + armSwing * 0.65;
    const raY = ty + 3 - armSwing * 0.65;

    rr(ctx, lax, laY, leftArmW, 31, 5, style.top, outline, 1.8);
    rr(ctx, rax, raY, rightArmW, 31, 5, style.top, outline, 1.8);
    // Elbow crease lines
    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(lax + 2, laY + 15); ctx.lineTo(lax + leftArmW - 2, laY + 15); ctx.moveTo(rax + 2, raY + 15); ctx.lineTo(rax + rightArmW - 2, raY + 15); ctx.stroke();

    if (style.jersey18) {
      ctx.fillStyle = style.topAccent;
      ctx.fillRect(lax + 1, laY + 12, leftArmW - 2, 3);
      ctx.fillRect(rax + 1, raY + 12, rightArmW - 2, 3);
      rr(ctx, lax + 1.2, laY + 15, leftArmW - 2.4, 15, 3, style.skin);
      rr(ctx, rax + 1.2, raY + 15, rightArmW - 2.4, 15, 3, style.skin);
    } else if (style.rolledSleeves) {
      rr(ctx, lax + 1.2, laY + 14, leftArmW - 2.4, 16, 3, style.skin);
      rr(ctx, rax + 1.2, raY + 14, rightArmW - 2.4, 16, 3, style.skin);
      if (style.watch) { ctx.fillStyle = style.watch; ctx.fillRect(rax + 1.2, raY + 23.5, rightArmW - 2.4, 3.2); }
    } else if (style.suit && dir === 'down') {
      ctx.fillStyle = '#f5f0e6';
      ctx.fillRect(lax + 1.5, laY + 24.5, leftArmW - 3, 3.5);
      ctx.fillRect(rax + 1.5, raY + 24.5, rightArmW - 3, 3.5);
    }
    if (style.wristband && dir === 'down') { ctx.fillStyle = style.wristband; ctx.fillRect(rax + 1, raY + 22.5, rightArmW - 2, 4.5); }
    if (style.vitalsBand && dir === 'down') {
      ctx.fillStyle = '#1b222e'; ctx.fillRect(lax + 0.8, laY + 23, leftArmW - 1.6, 4.2);
      ctx.fillStyle = style.vitalsBand; ctx.fillRect(lax + 3, laY + 24.2, 3.8, 2);
    }

    drawHand(lax + leftArmW / 2, laY + 32, style.muscular ? 5.2 : 4.5);
    drawHand(rax + rightArmW / 2, raY + 32, style.muscular ? 5.0 : 4.5);

    if (style.signetRing && dir === 'down') {
      ctx.fillStyle = style.signetRing; ctx.beginPath(); ctx.arc(rax + rightArmW / 2 + 1.5, raY + 33.5, 2.3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#5c4110'; ctx.lineWidth = 0.9; ctx.stroke();
    }
    if (style.pen && dir === 'down') {
      ctx.strokeStyle = style.pen; ctx.lineWidth = 2.1;
      ctx.beginPath(); ctx.moveTo(lax + 1, laY + 37); ctx.lineTo(lax + 11, laY + 27); ctx.stroke();
    }
    if (style.tablet && dir === 'down') {
      rr(ctx, cx + 10, ty + 16, 13, 18, 2, '#1e2632', '#7d96b8', 1.4);
      ctx.fillStyle = '#6bd6f2'; ctx.fillRect(cx + 12, ty + 18.5, 9, 12);
    }
    if (style.notebook && dir === 'down') {
      rr(ctx, cx + 11, ty + 15, 16, 20, 2.2, style.notebook, '#4c321d', 1.6);
      ctx.fillStyle = '#9c3e32'; ctx.fillRect(cx + 12.2, ty + 15, 2.8, 20);
      ctx.fillStyle = '#4c321d'; ctx.fillRect(cx + 17, ty + 21, 7.5, 1.5); ctx.fillRect(cx + 17, ty + 26, 6.5, 1.5);
    }
    if (style.emberSpark && dir === 'down') {
      const eg = ctx.createRadialGradient(lax + 3, laY + 29, 0.5, lax + 3, laY + 29, 6);
      eg.addColorStop(0, '#fff2b8'); eg.addColorStop(0.5, '#ff8e36'); eg.addColorStop(1, 'rgba(255,140,40,0)');
      ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(lax + 3, laY + 29, 6, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    const faceLeft = dir === 'left';
    const ax = cx - (style.pitcherArm ? armW + 2 : armW) / 2;
    const swA = style.pitcherArm ? armW + 2 : armW;
    rr(ctx, ax, ty + 5 + armSwing * 0.7, swA, 30, 5, style.top, outline, 1.8);
    if (style.jersey18) {
      ctx.fillStyle = style.topAccent; ctx.fillRect(ax + 1, ty + 15 + armSwing * 0.7, swA - 2, 2.8);
      rr(ctx, ax + 1.2, ty + 18 + armSwing * 0.7, swA - 2.4, 14, 3, style.skin);
    } else if (style.rolledSleeves) {
      rr(ctx, ax + 1.2, ty + 17 + armSwing * 0.7, swA - 2.4, 15, 3, style.skin);
    }
    drawHand(ax + swA / 2, ty + 36 + armSwing * 0.7, 4.8);
    if (style.notebook) {
      rr(ctx, ax + (faceLeft ? -7 : swA - 5), ty + 19 + armSwing * 0.7, 11, 15, 1.8, style.notebook, '#4c321d', 1.4);
    }
  }

  // --- NECK & THROAT SHADOW (y=46..58) ---
  if (!style.isMasked) {
    rr(ctx, cx - 6, 46 + hOff + bob, 12, 12, 4, style.skinShade, outline, 1.5);
    ctx.fillStyle = style.skin; ctx.fillRect(cx - 3.5, 48 + hOff + bob, 7, 9);
  } else {
    rr(ctx, cx - 6.5, 46 + hOff + bob, 13, 11, 3, '#1f2736', outline, 1.4);
  }

  // --- SCULPTED HEAD (y=7..50, ~43px tall -> 1:1.83 ratio!) ---
  const hy = 7 + hOff + bob;
  const cy = hy + 22;
  const faceW = style.jaw === 'square' ? 17.5 : style.jaw === 'athletic' ? 17 : style.jaw === 'slim' ? 15.8 : 16.4;

  if (style.isMasked) {
    const mg = ctx.createRadialGradient(cx - 4, cy - 5, 4, cx, cy, 22);
    mg.addColorStop(0, style.maskHi); mg.addColorStop(0.55, style.mask); mg.addColorStop(1, style.maskDeep);
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.ellipse(cx, cy, 17, 20.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 2.1; ctx.stroke();
    // Strong icy rim light along mask perimeter so Molong never merges into dark walls
    ctx.strokeStyle = style.rim; ctx.globalAlpha = 0.72; ctx.lineWidth = 1.9;
    ctx.beginPath(); ctx.ellipse(cx, cy, 16, 19.3, 0, Math.PI * 0.85, Math.PI * 2.15); ctx.stroke();
    ctx.globalAlpha = 1;
    // Hair swept over mask
    ctx.fillStyle = style.hair;
    ctx.beginPath(); ctx.ellipse(cx, hy + 10.5, 18, 9.5, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 1.7; ctx.stroke();
    ctx.strokeStyle = style.hairHi; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, hy + 13, 12, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    if (dir !== 'up') {
      const offX = dir === 'left' ? -4.5 : dir === 'right' ? 4.5 : 0;
      // Engraved dragon vertical ridge & brow crests
      ctx.strokeStyle = style.maskEtch; ctx.lineWidth = 1.9;
      ctx.beginPath(); ctx.moveTo(cx + offX, cy - 12); ctx.lineTo(cx + offX, cy + 16); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 11 + offX, cy - 3.5); ctx.lineTo(cx - 3.5 + offX, cy - 0.5); ctx.moveTo(cx + 11 + offX, cy - 3.5); ctx.lineTo(cx + 3.5 + offX, cy - 0.5); ctx.stroke();
      // Glowing pale ice-silver carved eye slits
      ctx.fillStyle = '#e0efff';
      ctx.beginPath(); ctx.ellipse(cx - 7 + offX, cy + 2, 4.2, 1.8, 0.16, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 7 + offX, cy + 2, 4.2, 1.8, -0.16, 0, Math.PI * 2); ctx.fill();
      // Coiled cheek dragon filigree
      ctx.strokeStyle = 'rgba(205, 226, 247, 0.82)'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(cx - 10 + offX, cy + 9); ctx.quadraticCurveTo(cx + offX, cy + 15, cx + 10 + offX, cy + 9); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 8 + offX, cy + 13); ctx.lineTo(cx + 8 + offX, cy + 13); ctx.stroke();
    }
  } else {
    if (dir === 'down' || dir === 'up') {
      ctx.fillStyle = style.skinShade; ctx.strokeStyle = outline; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.ellipse(cx - faceW - 1, cy + 2.5, 3.0, 5.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx + faceW + 1, cy + 2.5, 3.0, 5.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // Sculpted adult face oval with tapered jawline
    const fg = ctx.createRadialGradient(cx - 4, cy - 6, 4, cx, cy + 2, 24);
    fg.addColorStop(0, style.skin); fg.addColorStop(0.76, style.skin); fg.addColorStop(1, style.skinShade);
    ctx.fillStyle = fg; ctx.strokeStyle = outline; ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(cx - faceW, cy - 6);
    ctx.quadraticCurveTo(cx - faceW, hy + 2, cx, hy + 2);
    ctx.quadraticCurveTo(cx + faceW, hy + 2, cx + faceW, cy - 6);
    ctx.quadraticCurveTo(cx + faceW, cy + 13, cx + (style.jaw === 'square' ? 11 : 7), cy + 19.5);
    ctx.quadraticCurveTo(cx, cy + 22, cx - (style.jaw === 'square' ? 11 : 7), cy + 19.5);
    ctx.quadraticCurveTo(cx - faceW, cy + 13, cx - faceW, cy - 6);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    if (dir === 'up') {
      ctx.fillStyle = style.hair;
      ctx.beginPath(); ctx.ellipse(cx, cy - 2, faceW + 1.8, 19.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = outline; ctx.lineWidth = 1.9; ctx.stroke();
      ctx.strokeStyle = style.hairHi; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx, cy - 4, 11.5, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      if (style.hairStreak) {
        ctx.fillStyle = style.hairStreak;
        ctx.beginPath(); ctx.moveTo(cx + 9, cy - 10); ctx.quadraticCurveTo(cx + 17.5, cy - 2, cx + 15, cy + 9); ctx.quadraticCurveTo(cx + 11, cy + 2, cx + 9, cy - 10); ctx.closePath(); ctx.fill();
      }
    } else if (dir === 'down') {
      // Subtle cheek blush + adult stubble (Leon / Marco)
      if (style.blush) {
        ctx.fillStyle = style.blush;
        ctx.beginPath(); ctx.ellipse(cx - 10.5, cy + 8.5, 4.2, 2.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(cx + 10.5, cy + 8.5, 4.2, 2.4, 0, 0, Math.PI * 2); ctx.fill();
      }
      if (style.stubble) {
        ctx.fillStyle = 'rgba(46, 36, 30, 0.16)';
        ctx.beginPath(); ctx.ellipse(cx, cy + 15, 10.5, 5.5, 0, 0, Math.PI); ctx.fill();
      }

      drawLayeredHairFront(ctx, style, cx, hy, cy, outline);

      // Eyes (with natural blink idle state!)
      for (const ex of [cx - 6.8, cx + 6.8]) {
        if (isBlinking) {
          ctx.strokeStyle = '#211510'; ctx.lineWidth = 2.0; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(ex - 3.6, cy + 2.5); ctx.quadraticCurveTo(ex, cy + 4.2, ex + 3.6, cy + 2.5); ctx.stroke();
        } else {
          ctx.fillStyle = '#faf8f4';
          ctx.beginPath(); ctx.ellipse(ex, cy + 2.2, 3.8, 3.1, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = outline; ctx.lineWidth = 1.0; ctx.stroke();
          ctx.fillStyle = style.eyeCol || '#291a12';
          ctx.beginPath(); ctx.arc(ex, cy + 2.2, 2.35, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#0f0b09';
          ctx.beginPath(); ctx.arc(ex, cy + 2.2, 1.15, 0, Math.PI * 2); ctx.fill();
          // Double catchlights
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(ex - 1.0, cy + 1.2, 0.95, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(ex + 0.9, cy + 3.1, 0.45, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Eyebrows + Leon left-brow tail scar
      ctx.strokeStyle = style.hair; ctx.lineWidth = style.jaw === 'square' ? 2.1 : 1.7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - 10.5, cy - 3.2); ctx.lineTo(cx - 3.5, cy - 3.7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 3.5, cy - 3.7); ctx.lineTo(cx + 10.5, cy - 3.2); ctx.stroke();
      if (style.browScar) {
        ctx.strokeStyle = '#f5dac2'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(cx + 9.4, cy - 6.0); ctx.lineTo(cx + 7.9, cy - 0.8); ctx.stroke();
      }
      if (style.freckles) {
        ctx.fillStyle = 'rgba(170, 108, 72, 0.72)';
        for (const [fx, fy] of [[cx - 9, cy + 7.2], [cx - 6, cy + 8.1], [cx + 6, cy + 8.1], [cx + 9, cy + 7.2]]) {
          ctx.beginPath(); ctx.arc(fx, fy, 1.0, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Subtle nose bridge & nostril shade
      ctx.strokeStyle = style.skinShade; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(cx, cy + 3.5); ctx.lineTo(cx - 0.8, cy + 8.0); ctx.lineTo(cx + 1.5, cy + 8.5); ctx.stroke();

      // Expressive mouth
      ctx.strokeStyle = '#8b5946'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      ctx.beginPath();
      if (style.openCollar || style.freckles) ctx.arc(cx, cy + 10.8, 4.4, 0.14 * Math.PI, 0.86 * Math.PI);
      else { ctx.moveTo(cx - 3.8, cy + 13.0); ctx.quadraticCurveTo(cx, cy + 13.8, cx + 4.2, cy + 12.6); }
      ctx.stroke();

      // Glasses (slim crisp frame + light translucent lens so eyes & catchlights read cleanly)
      if (style.glasses) {
        const gw = style.glassesStyle === 'wire' ? 11.2 : 11.6;
        const glw = style.glassesStyle === 'wire' ? 1.15 : 1.45;
        rr(ctx, cx - 13.1, cy - 1.5, gw, 8.2, style.glassesStyle === 'wire' ? 3.2 : 1.8, 'rgba(220, 245, 255, 0.14)', style.glasses, glw);
        rr(ctx, cx + 1.9, cy - 1.5, gw, 8.2, style.glassesStyle === 'wire' ? 3.2 : 1.8, 'rgba(220, 245, 255, 0.14)', style.glasses, glw);
        ctx.strokeStyle = style.glasses; ctx.lineWidth = glw;
        ctx.beginPath(); ctx.moveTo(cx - 1.9, cy + 1.8); ctx.lineTo(cx + 1.9, cy + 1.8); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.52)'; ctx.lineWidth = 1.0;
        ctx.beginPath(); ctx.moveTo(cx - 11.0, cy + 0.4); ctx.lineTo(cx - 8.6, cy + 3.0); ctx.moveTo(cx + 4.0, cy + 0.4); ctx.lineTo(cx + 6.4, cy + 3.0); ctx.stroke();
      }
    } else {
      // Sculpted natural 3/4-ish side profile (prevents stiff cardboard Nolan/Leon look!)
      const faceLeft = dir === 'left';
      const sgn = faceLeft ? -1 : 1;
      ctx.fillStyle = style.hair; ctx.strokeStyle = outline; ctx.lineWidth = 1.8;
      if (style.hairStyle === 'buzzcut') {
        ctx.beginPath();
        ctx.moveTo(cx - sgn * 15, cy - 4);
        ctx.quadraticCurveTo(cx - sgn * 16, hy + 2, cx, hy + 1);
        ctx.quadraticCurveTo(cx + sgn * 13, hy + 2, cx + sgn * 14, cy - 5);
        ctx.quadraticCurveTo(cx + sgn * 4, cy - 8, cx - sgn * 7, cy - 2);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (style.hairStyle === 'curly') {
        const puffs = [[cx - sgn * 12, cy - 6, 6.5], [cx - sgn * 6, hy + 6, 7.6], [cx + sgn * 2, hy + 5, 7.4], [cx + sgn * 9, hy + 8.5, 6], [cx - sgn * 12.5, cy + 3, 5.2]];
        for (const [px0, py0, r] of puffs) { ctx.beginPath(); ctx.arc(px0, py0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
        for (const [px0, py0, r] of puffs) { ctx.beginPath(); ctx.arc(px0, py0, r - 1.0, 0, Math.PI * 2); ctx.fill(); }
      } else if (style.hairStyle === 'messy') {
        ctx.beginPath();
        ctx.moveTo(cx - sgn * 15, cy + 5);
        ctx.lineTo(cx - sgn * 18.5, hy + 12);
        ctx.lineTo(cx - sgn * 13, hy + 4.5);
        ctx.lineTo(cx - sgn * 5, hy + 1);
        ctx.lineTo(cx + sgn * 4, hy + 4);
        ctx.lineTo(cx + sgn * 12, hy + 1);
        ctx.lineTo(cx + sgn * 14.5, hy + 12);
        ctx.quadraticCurveTo(cx + sgn * 3, cy - 7, cx - sgn * 6, cy + 2);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(cx - sgn * 16, cy + 3);
        ctx.quadraticCurveTo(cx - sgn * 17, hy + 2, cx - sgn * 2, hy + 0.5);
        ctx.quadraticCurveTo(cx + sgn * (style.hairStyle === 'waves' ? 16 : 13.5), hy + 1.5, cx + sgn * 13.5, hy + 12);
        ctx.quadraticCurveTo(cx + sgn * 4, cy - 7.5, cx - sgn * 5, cy + 3);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.strokeStyle = style.hairHi; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx - sgn * 2, hy + 13, 9.5, Math.PI * 1.2, Math.PI * 1.78); ctx.stroke();

      if (style.hairStreak) {
        ctx.fillStyle = style.hairStreak;
        ctx.beginPath(); ctx.moveTo(cx + sgn * 4.5, hy + 7); ctx.quadraticCurveTo(cx + sgn * 14, hy + 11, cx + sgn * 11, hy + 20); ctx.quadraticCurveTo(cx + sgn * 5, hy + 15, cx + sgn * 4.5, hy + 7); ctx.closePath(); ctx.fill();
      }

      // Ear + jawline stubble
      ctx.fillStyle = style.skinShade; ctx.strokeStyle = outline; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.ellipse(cx - sgn * 4.5, cy + 3.5, 3.0, 4.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (style.stubble) {
        ctx.fillStyle = 'rgba(46, 36, 30, 0.16)';
        ctx.beginPath(); ctx.ellipse(cx + sgn * 7, cy + 14.5, 8.5, 5, 0, 0, Math.PI); ctx.fill();
      }

      // Subtle nose curve + eye (with blink!) + brow + mouth
      const ex = cx + sgn * 8.2;
      ctx.strokeStyle = style.skinShade; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(cx + sgn * 14.5, cy + 3); ctx.lineTo(cx + sgn * 17.5, cy + 7.5); ctx.lineTo(cx + sgn * 14.5, cy + 9.2); ctx.stroke();
      if (isBlinking) {
        ctx.strokeStyle = '#211510'; ctx.lineWidth = 1.9;
        ctx.beginPath(); ctx.moveTo(ex - 3, cy + 2.5); ctx.lineTo(ex + 3, cy + 2.5); ctx.stroke();
      } else {
        ctx.fillStyle = '#faf8f4';
        ctx.beginPath(); ctx.ellipse(ex, cy + 2.2, 3.2, 2.8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = style.eyeCol || '#241812';
        ctx.beginPath(); ctx.arc(ex + sgn * 0.8, cy + 2.2, 2.0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex + sgn * 0.2, cy + 1.3, 0.75, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = style.hair; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(ex - sgn * 3.5, cy - 3); ctx.lineTo(ex + sgn * 3.8, cy - 3.3); ctx.stroke();
      ctx.strokeStyle = '#8b5946'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(cx + sgn * 8.5, cy + 12.6); ctx.lineTo(cx + sgn * 13.8, cy + 12.0); ctx.stroke();

      if (style.browScar && faceLeft) {
        ctx.strokeStyle = '#f5dac2'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(ex - 1.5, cy - 5.2); ctx.lineTo(ex - 2.8, cy - 0.8); ctx.stroke();
      }
      if (style.glasses) {
        const glw = style.glassesStyle === 'wire' ? 1.1 : 1.35;
        rr(ctx, ex - 5.2, cy - 1.5, 10.2, 8.0, style.glassesStyle === 'wire' ? 3.0 : 1.8, 'rgba(220,245,255,0.14)', style.glasses, glw);
        ctx.strokeStyle = style.glasses; ctx.lineWidth = glw;
        ctx.beginPath(); ctx.moveTo(ex - sgn * 5.2, cy + 1.8); ctx.lineTo(cx - sgn * 4.2, cy + 1.7); ctx.stroke();
      }
    }

    // Ethan baseball cap with curved crown, seam & matte red brim
    if (style.cap) {
      ctx.fillStyle = style.cap;
      ctx.beginPath(); ctx.ellipse(cx, hy + 10.5, 18.2, 10.5, 0, Math.PI, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = outline; ctx.lineWidth = 1.9; ctx.stroke();
      ctx.strokeStyle = style.capShade; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(cx, hy); ctx.lineTo(cx - 5, hy + 9); ctx.moveTo(cx, hy); ctx.lineTo(cx + 5, hy + 9); ctx.stroke();
      ctx.fillStyle = style.capBrim;
      ctx.beginPath(); ctx.arc(cx, hy + 0.5, 2.3, 0, Math.PI * 2); ctx.fill();
      if (dir === 'down') { ctx.fillStyle = '#c4312d'; ctx.fillRect(cx - 3, hy + 3, 6, 5); }
      const bx = dir === 'left' ? cx - 25.5 : dir === 'right' ? cx - 6.5 : cx - 19;
      const bwCap = dir === 'down' || dir === 'up' ? 38 : 32;
      rr(ctx, bx, hy + 9, bwCap, 6.8, 3, style.capBrim, outline, 1.7);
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
        idle: [
          drawCharacterFrame(style, dir, 0, 0),
          drawCharacterFrame(style, dir, 0, 1),
          drawCharacterFrame(style, dir, 0, 2) // natural eye blink frame
        ],
        walk: [
          drawCharacterFrame(style, dir, 0, 0),
          drawCharacterFrame(style, dir, 1, 0),
          drawCharacterFrame(style, dir, 2, 0),
          drawCharacterFrame(style, dir, 3, 0)
        ]
      };
    }
  }
  return sheets;
}
