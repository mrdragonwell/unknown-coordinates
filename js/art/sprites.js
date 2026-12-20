// Detailed Cel-Shaded 2D Character Sprites (64x84 native canvas)
// All 9 adult male residents (11 appearances including Justin surface/dojo & Molong):
// Distinct height/shoulder proportions, hairstyles, face shapes, tailored outfits, signature props,
// crisp dark outlines + cool/warm-light-readable rim highlights, 4-direction smooth walk & idle cycles.

export const SPRITE_W = 64;
export const SPRITE_H = 84;

export const CHARACTER_STYLES = {
  justin_molong: {
    skin: '#e0ba9a', skinShade: '#bd9374',
    hair: '#1a1921', hairHi: '#4f4c66', hairStyle: 'swept',
    mask: '#181c26', maskHi: '#3d4a60', maskEtch: '#bfd3eb',
    top: '#252d3c', topShade: '#141923', topAccent: '#586a87',
    pants: '#1a1f2b', shoes: '#11141c', rim: '#7b92b5',
    eyeCol: '#c4d6ec', jaw: 'refined',
    heightOff: -1, broad: 1, legW: 11,
    isMasked: true, coatTail: true, keyRing: true, standCollar: true
  },
  justin_surface: {
    skin: '#e8c2a2', skinShade: '#c49674',
    hair: '#2b2019', hairHi: '#6b513e', hairStyle: 'sidepart',
    top: '#26426b', topShade: '#172844', topAccent: '#fcf8f0',
    lapel: '#3d6399', tie: '#b52f36', pocketSq: '#faf0dc',
    pants: '#1e2c44', shoes: '#3d2518', rim: '#7da4d4',
    eyeCol: '#402618', jaw: 'refined',
    heightOff: -1, broad: 0, legW: 11,
    glasses: '#15181e', glassesStyle: 'rect', suit: true
  },
  justin_dojo: {
    skin: '#e8c2a2', skinShade: '#c49674',
    hair: '#2b2019', hairHi: '#6b513e', hairStyle: 'sidepart',
    top: '#f6f2e8', topShade: '#d4ccbc', topAccent: '#e4ddd0', belt: '#1b1d23',
    pants: '#efeae0', shoes: '#f7faff', rim: '#fffaf0',
    eyeCol: '#402618', jaw: 'refined',
    heightOff: -1, broad: 1, legW: 12,
    glasses: '#15181e', glassesStyle: 'rect', isDojoGi: true, crewSocks: true
  },
  jason: {
    skin: '#e6b48c', skinShade: '#bd8660',
    hair: '#3a2417', hairHi: '#754e35', hairStyle: 'short_textured',
    top: '#cf3432', topShade: '#8a1e1d', topAccent: '#f8f3ea',
    pants: '#2b3442', shoes: '#f0ece4', rim: '#f07c74',
    eyeCol: '#4d301d', jaw: 'athletic',
    heightOff: -1, broad: 2, legW: 11.5,
    glasses: '#1e232c', glassesStyle: 'rect', athletic: true,
    vitalsBand: '#54e0d8', shoeAccent: '#cf3432'
  },
  leon: {
    skin: '#d6a682', skinShade: '#ab7a58',
    hair: '#17191e', hairHi: '#4a505e', hairStyle: 'buzzcut',
    top: '#262b35', topShade: '#15181f', topAccent: '#3c4556',
    pants: '#1e232c', shoes: '#14171f', rim: '#6f7e94',
    eyeCol: '#1b1818', jaw: 'square',
    heightOff: -3, broad: 4, legW: 12.5,
    vest: true, browScar: true, keycard: '#7fd0f0', combatBoots: true
  },
  marco: {
    skin: '#e8c3a6', skinShade: '#c39778',
    hair: '#4a3122', hairHi: '#8a6247', hairStyle: 'waves',
    top: '#362d47', topShade: '#1e1828', topAccent: '#f9f4eb',
    lapel: '#53466b', pants: '#251f31', shoes: '#2c1816', rim: '#9982b8',
    eyeCol: '#69502d', jaw: 'refined',
    heightOff: -2, broad: 0, legW: 10.5,
    openCollar: true, signetRing: '#f5ca5a', pocketSq: '#e8dce8'
  },
  dennis: {
    skin: '#ecc9ac', skinShade: '#c59d7c',
    hair: '#202632', hairHi: '#4b5770', hairStreak: '#78e6ff', hairStyle: 'layered_street',
    top: '#2e517a', topShade: '#1b314d', topAccent: '#df4a46',
    pants: '#28303d', shoes: '#f7f9fc', rim: '#70c4eb',
    eyeCol: '#242020', jaw: 'slim',
    heightOff: 1, broad: -1, legW: 10,
    collarGlow: '#5ce2ff', gloves: '#1b222c', hood: true, whiteSocks: true, shoeAccent: '#3a78bf'
  },
  joe: {
    skin: '#e5bf9f', skinShade: '#ba9070',
    hair: '#1c1e26', hairHi: '#495063', hairStyle: 'neat_part',
    top: '#374c63', topShade: '#202d3d', topAccent: '#a5bad1',
    pants: '#232934', shoes: '#3c2518', rim: '#84a4c4',
    eyeCol: '#231f1e', jaw: 'refined',
    heightOff: -1, broad: 0, legW: 10.5,
    rolledSleeves: true, watch: '#dce6f2', pen: '#eef4fa', tablet: true, dressBelt: '#241812'
  },
  felix: {
    skin: '#ecc6a8', skinShade: '#c89b79',
    hair: '#96613a', hairHi: '#d49662', hairStyle: 'curly',
    top: '#4c7847', topShade: '#2f4e2c', topAccent: '#eba944',
    pants: '#574c3d', shoes: '#dcd2c2', rim: '#8ec282',
    eyeCol: '#38633e', jaw: 'slim',
    heightOff: 0, broad: -1, legW: 10.5,
    headphones: '#e85540', mismatchedSocks: true, hood: true, freckles: true, snackCorner: true
  },
  ethan: {
    skin: '#f4d9c3', skinShade: '#cfa98d',
    hair: '#e8c15d', hairHi: '#fff0a3', hairStyle: 'short_blond',
    cap: '#f8f7f2', capBrim: '#cf3430',
    top: '#f7f6f0', topShade: '#d5d2c7', topAccent: '#cf3430',
    pants: '#f0efe8', shoes: '#f7f6f0', rim: '#ffffff',
    eyeCol: '#4782b5', jaw: 'athletic',
    heightOff: -3, broad: 3, legW: 11.5,
    belt: '#cf3430', wristband: '#181b21', collarGlow: '#9aa8f0',
    jersey18: true, pitcherArm: true, shoeAccent: '#cf3430'
  },
  nolan: {
    skin: '#ecccb2', skinShade: '#c69e80',
    hair: '#523828', hairHi: '#8a644b', hairStyle: 'messy',
    top: '#8a4c3c', topShade: '#562d24', topAccent: '#cf8753',
    pants: '#2c384a', shoes: '#22262e', rim: '#cc8868',
    eyeCol: '#57442c', jaw: 'slim',
    heightOff: -2, broad: -1, legW: 10.5,
    glasses: '#b8cadc', glassesStyle: 'wire', notebook: '#f5e7c4',
    plaid: true, rolledSleeves: true, emberSpark: '#ff9640'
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

function drawHairFront(ctx, style, cx, hy, cy, outline) {
  ctx.fillStyle = style.hair;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.7;

  if (style.hairStyle === 'buzzcut') {
    ctx.beginPath();
    ctx.moveTo(cx - 14.5, cy - 2);
    ctx.quadraticCurveTo(cx - 15.5, hy + 2.5, cx, hy + 1.5);
    ctx.quadraticCurveTo(cx + 15.5, hy + 2.5, cx + 14.5, cy - 2);
    ctx.quadraticCurveTo(cx + 8, hy + 8.5, cx, hy + 7.5);
    ctx.quadraticCurveTo(cx - 8, hy + 8.5, cx - 14.5, cy - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Buzzed side sheen
    ctx.strokeStyle = style.hairHi;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, hy + 12, 8.5, Math.PI * 1.22, Math.PI * 1.78);
    ctx.stroke();
    return;
  }

  if (style.hairStyle === 'curly') {
    const puffs = [
      [cx - 12, hy + 7, 6.2], [cx - 6, hy + 3.5, 6.8], [cx + 1, hy + 3, 7],
      [cx + 8, hy + 4.5, 6.5], [cx + 13, hy + 9, 5.6], [cx - 14, hy + 13, 4.8],
      [cx + 14, hy + 13.5, 4.6], [cx - 3, hy + 8.5, 5.5], [cx + 5, hy + 9, 5.2]
    ];
    for (const [px, py, r] of puffs) {
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Re-fill center cleanly to merge puff outlines
    for (const [px, py, r] of puffs) {
      ctx.beginPath();
      ctx.arc(px, py, r - 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = style.hairHi;
    ctx.beginPath(); ctx.arc(cx - 5, hy + 3.5, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 4, hy + 4, 2.6, 0, Math.PI * 2); ctx.fill();
    return;
  }

  if (style.hairStyle === 'waves') {
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy + 2);
    ctx.quadraticCurveTo(cx - 19, hy + 2, cx - 5, hy + 0.5);
    ctx.quadraticCurveTo(cx + 8, hy - 1, cx + 17.5, hy + 5);
    ctx.quadraticCurveTo(cx + 19, cy - 1, cx + 15.5, cy + 3);
    ctx.quadraticCurveTo(cx + 12, hy + 10, cx + 7, hy + 9);
    ctx.quadraticCurveTo(cx + 1, hy + 13, cx - 6, hy + 8.5);
    ctx.quadraticCurveTo(cx - 12, hy + 14, cx - 16, cy + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = style.hairHi;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 9, hy + 5); ctx.quadraticCurveTo(cx + 1, hy + 1.5, cx + 11, hy + 6); ctx.stroke();
    return;
  }

  if (style.hairStyle === 'messy') {
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy + 2);
    ctx.lineTo(cx - 17, hy + 7);
    ctx.lineTo(cx - 12, hy + 3);
    ctx.lineTo(cx - 8, hy + 0.5);
    ctx.lineTo(cx - 3, hy + 3.5);
    ctx.lineTo(cx + 2, hy - 1);
    ctx.lineTo(cx + 8, hy + 3);
    ctx.lineTo(cx + 14, hy + 1.5);
    ctx.lineTo(cx + 17, hy + 8);
    ctx.lineTo(cx + 16, cy + 2);
    ctx.quadraticCurveTo(cx + 11, hy + 12, cx + 5, hy + 11);
    ctx.lineTo(cx + 1, hy + 14);
    ctx.lineTo(cx - 4, hy + 10.5);
    ctx.lineTo(cx - 9, hy + 14.5);
    ctx.quadraticCurveTo(cx - 13, hy + 11, cx - 16, cy + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = style.hairHi;
    ctx.lineWidth = 2.1;
    ctx.beginPath(); ctx.arc(cx - 1, hy + 11, 9.5, Math.PI * 1.18, Math.PI * 1.72); ctx.stroke();
    return;
  }

  if (style.hairStyle === 'sidepart' || style.hairStyle === 'neat_part') {
    ctx.beginPath();
    ctx.moveTo(cx - 15.5, cy + 1);
    ctx.quadraticCurveTo(cx - 17, hy + 1.5, cx - 4, hy + 0.5);
    ctx.quadraticCurveTo(cx + 15, hy + 0.5, cx + 15.5, cy + 1);
    ctx.quadraticCurveTo(cx + 12, hy + 11, cx + 6, hy + 10);
    ctx.quadraticCurveTo(cx - 2, hy + 12, cx - 7, hy + 8.5);
    ctx.quadraticCurveTo(cx - 12, hy + 12, cx - 15.5, cy + 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Side part notch
    ctx.strokeStyle = style.hairHi;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 6.5, hy + 2.5);
    ctx.quadraticCurveTo(cx + 2, hy + 2.5, cx + 9, hy + 6);
    ctx.stroke();
    return;
  }

  // Default / short_textured / short_blond / layered_street
  ctx.beginPath();
  ctx.moveTo(cx - 16, cy + 1);
  ctx.quadraticCurveTo(cx - 17, hy + 1, cx, hy + 1);
  ctx.quadraticCurveTo(cx + 17, hy + 1, cx + 16, cy + 1);
  ctx.quadraticCurveTo(cx + 12, hy + 12, cx + 7, hy + 10.5);
  ctx.quadraticCurveTo(cx + 1, hy + 14.5, cx - 4, hy + 10.5);
  ctx.quadraticCurveTo(cx - 10, hy + 14.5, cx - 16, cy + 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = style.hairHi;
  ctx.lineWidth = 2.3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, hy + 12, 9.2, Math.PI * 1.18, Math.PI * 1.8);
  ctx.stroke();

  if (style.hairStreak) {
    // Dennis signature silver-cyan dyed front streak on his left forehead (viewer right)
    ctx.fillStyle = style.hairStreak;
    ctx.beginPath();
    ctx.moveTo(cx + 12.5, hy + 6);
    ctx.quadraticCurveTo(cx + 5.5, hy + 9.5, cx + 8.5, hy + 20);
    ctx.quadraticCurveTo(cx + 14.5, hy + 14.5, cx + 12.5, hy + 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#14202c';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
}

function drawCharacterFrame(style, dir, phase, isIdleAlt = false) {
  const c = document.createElement('canvas');
  c.width = SPRITE_W;
  c.height = SPRITE_H;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const outline = '#17110d';
  const bw = style.broad || 0;
  const hOff = style.heightOff || 0;
  const legW = style.legW || 11;
  const walkBob = (phase === 1 || phase === 3) ? -2.2 : 0;
  const idleBob = (phase === 0 && isIdleAlt) ? 1.1 : 0;
  const bob = walkBob + idleBob;

  const leftLegOff = phase === 1 ? -4.5 : phase === 3 ? 2.2 : 0;
  const rightLegOff = phase === 3 ? -4.5 : phase === 1 ? 2.2 : 0;
  const armSwing = phase === 1 ? 4.5 : phase === 3 ? -4.5 : 0;

  // --- LEGS, SOCKS & SHOES ---
  const legTop = 58 + hOff * 0.4;
  const legH = 18 - hOff * 0.4;
  if (dir === 'down' || dir === 'up') {
    const ly = legTop + Math.min(0, leftLegOff);
    const ry = legTop + Math.min(0, rightLegOff);
    const lx = Math.round(31 - legW - 2.5);
    const rx = 33.5;

    rr(ctx, lx, ly, legW, legH, 3.8, style.pants, outline, 1.8);
    rr(ctx, rx, ry, legW, legH, 3.8, style.pants, outline, 1.8);
    // Subtle pant highlight for readability in cold containment lighting
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(lx + 2.2, ly + 2, 2.2, legH - 6);
    ctx.fillRect(rx + 2.2, ry + 2, 2.2, legH - 6);

    if (style.jersey18) {
      // Ethan double red-striped white stirrup baseball socks
      ctx.fillStyle = '#cc3230';
      ctx.fillRect(lx + 1, ly + 2, 1.8, legH - 8);
      ctx.fillRect(rx + legW - 2.8, ry + 2, 1.8, legH - 8);
      rr(ctx, lx + 0.8, ly + legH - 9.5, legW - 1.6, 8.5, 1.5, '#f8f7f2');
      rr(ctx, rx + 0.8, ry + legH - 9.5, legW - 1.6, 8.5, 1.5, '#f8f7f2');
      ctx.fillStyle = '#cf3430';
      ctx.fillRect(lx + 0.8, ly + legH - 8, legW - 1.6, 1.9);
      ctx.fillRect(lx + 0.8, ly + legH - 4.5, legW - 1.6, 1.9);
      ctx.fillRect(rx + 0.8, ry + legH - 8, legW - 1.6, 1.9);
      ctx.fillRect(rx + 0.8, ry + legH - 4.5, legW - 1.6, 1.9);
    } else if (style.mismatchedSocks) {
      // Felix signature mismatched patterned socks (teal stripe vs coral dot)
      rr(ctx, lx + 0.8, ly + legH - 6, legW - 1.6, 5.2, 1.5, '#42b8ab');
      ctx.fillStyle = '#eafcf9';
      ctx.fillRect(lx + 1, ly + legH - 4.5, legW - 2, 1.2);
      rr(ctx, rx + 0.8, ry + legH - 6, legW - 1.6, 5.2, 1.5, '#eb7152');
      ctx.fillStyle = '#ffdf9e';
      ctx.beginPath(); ctx.arc(rx + 4, ry + legH - 3.5, 1.1, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(rx + 7.2, ry + legH - 2.8, 1, 0, Math.PI * 2); ctx.fill();
    } else if (style.whiteSocks) {
      rr(ctx, lx + 0.8, ly + legH - 5.8, legW - 1.6, 4.8, 1.4, '#f5f7fb');
      rr(ctx, rx + 0.8, ry + legH - 5.8, legW - 1.6, 4.8, 1.4, '#f5f7fb');
    } else if (style.combatBoots) {
      rr(ctx, lx + 0.6, ly + legH - 8, legW - 1.2, 7.5, 2, '#13161e', outline, 1.1);
      rr(ctx, rx + 0.6, ry + legH - 8, legW - 1.2, 7.5, 2, '#13161e', outline, 1.1);
      ctx.fillStyle = '#5a6678';
      ctx.fillRect(lx + 2, ly + legH - 6.5, legW - 4, 1.2);
      ctx.fillRect(rx + 2, ry + legH - 6.5, legW - 4, 1.2);
    } else if (style.crewSocks) {
      // Crisp white mid-calf crew socks clearly distinct from warm ivory gi trousers
      const drawCrewSock = (sx, sy) => {
        // Trouser hem cuff divider
        ctx.fillStyle = '#a89f90';
        ctx.fillRect(sx + 0.5, sy + legH - 10.2, legW - 1, 1.6);
        // Cool white crew sock shaft rising to mid-calf
        rr(ctx, sx + 1, sy + legH - 8.8, legW - 2, 8.8, 1.6, '#f8fbff', outline, 1.1);
        // Ribbed elastic cuff stripes at top of sock
        ctx.fillStyle = '#9aa7b8';
        ctx.fillRect(sx + 1.8, sy + legH - 7.8, legW - 3.6, 1.2);
        ctx.fillStyle = '#cdd6e3';
        ctx.fillRect(sx + 1.8, sy + legH - 5.9, legW - 3.6, 1.1);
      };
      drawCrewSock(lx, ly);
      drawCrewSock(rx, ry);
    }

    // Shoes / socked feet (zero barefoot characters)
    if (style.crewSocks) {
      const drawSockFoot = (fx, fy) => {
        rr(ctx, fx - 0.5, fy + legH - 2.6, legW + 1.5, 5.8, 2.7, '#f8fbff', outline, 1.6);
        // Soft cool-gray knitted heel/sole shading so foot unmistakably reads as a sock (not shoe, not bare skin)
        ctx.fillStyle = '#c4cedb';
        ctx.fillRect(fx + 1.2, fy + legH + 0.7, legW - 1.8, 1.5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(fx + 2, fy + legH - 1.6, 4.5, 1.4);
      };
      drawSockFoot(lx, ly);
      drawSockFoot(rx - 0.5, ry);
    } else {
      rr(ctx, lx - 1, ly + legH - 3, legW + 2.5, 7, 3.3, style.shoes, outline, 1.8);
      rr(ctx, rx - 1.2, ry + legH - 3, legW + 2.5, 7, 3.3, style.shoes, outline, 1.8);
      if (style.shoeAccent) {
        ctx.fillStyle = style.shoeAccent;
        ctx.fillRect(lx + 1, ly + legH - 1.5, legW - 1.5, 2);
        ctx.fillRect(rx + 1, ry + legH - 1.5, legW - 1.5, 2);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(lx + 2, ly + legH - 2, 4.5, 1.5);
      ctx.fillRect(rx + 2, ry + legH - 2, 4.5, 1.5);
    }
  } else {
    const stride = phase === 1 ? -6 : phase === 3 ? 6 : 0;
    const backStride = -Math.round(stride * 0.7);
    const drawSideLeg = (ox, isFront) => {
      const lx = 26 + ox;
      rr(ctx, lx, legTop, legW + 0.5, legH, 3.8, isFront ? style.pants : style.topShade, outline, 1.8);
      if (style.jersey18) {
        ctx.fillStyle = '#cf3430';
        ctx.fillRect(lx + legW / 2 - 1, legTop + 2, 2, legH - 8);
        rr(ctx, lx + 1, legTop + legH - 9, legW - 1.5, 8, 1.5, '#f8f7f2');
        ctx.fillStyle = '#cf3430';
        ctx.fillRect(lx + 1, legTop + legH - 7.5, legW - 1.5, 1.8);
        ctx.fillRect(lx + 1, legTop + legH - 4.2, legW - 1.5, 1.8);
      } else if (style.mismatchedSocks && isFront) {
        rr(ctx, lx + 1, legTop + legH - 6, legW - 1.5, 5, 1.4, dir === 'left' ? '#42b8ab' : '#eb7152');
      } else if (style.whiteSocks) {
        rr(ctx, lx + 1, legTop + legH - 5.5, legW - 1.5, 4.5, 1.4, '#f5f7fb');
      } else if (style.crewSocks) {
        const sockFill = isFront ? '#f8fbff' : '#dce4ee';
        ctx.fillStyle = '#a89f90';
        ctx.fillRect(lx + 0.5, legTop + legH - 10, legW - 0.5, 1.5);
        rr(ctx, lx + 1, legTop + legH - 8.6, legW - 1.5, 8.6, 1.5, sockFill, outline, 1.1);
        ctx.fillStyle = isFront ? '#9aa7b8' : '#8593a6';
        ctx.fillRect(lx + 1.8, legTop + legH - 7.5, legW - 3.1, 1.2);
        ctx.fillStyle = '#cdd6e3';
        ctx.fillRect(lx + 1.8, legTop + legH - 5.6, legW - 3.1, 1.1);
      }
      if (style.crewSocks) {
        const footFill = isFront ? '#f8fbff' : '#dce4ee';
        rr(ctx, lx - 1, 73.2, legW + 2.6, 5.8, 2.7, footFill, outline, 1.6);
        ctx.fillStyle = '#c4cedb';
        ctx.fillRect(lx + 1, 76.5, legW - 1.5, 1.4);
      } else {
        rr(ctx, lx - 1, 73, legW + 3, 7, 3.3, style.shoes, outline, 1.8);
        if (style.shoeAccent) {
          ctx.fillStyle = style.shoeAccent;
          ctx.fillRect(lx + 1, 74.5, legW, 2);
        }
      }
    };
    drawSideLeg(backStride, false);
    drawSideLeg(stride, true);
  }

  // --- TORSO ---
  const ty = 36 + hOff + bob;
  const th = 24 - hOff * 0.4;
  const tx = 16 - bw;
  const tw = 32 + bw * 2;
  const torsoG = ctx.createLinearGradient(tx, ty, tx + tw, ty);
  torsoG.addColorStop(0, style.topShade);
  torsoG.addColorStop(0.24, style.top);
  torsoG.addColorStop(0.76, style.top);
  torsoG.addColorStop(1, style.topShade);
  rr(ctx, tx, ty, tw, th, 6, torsoG, outline, 1.9);

  // Subtle upper-shoulder rim light so dark coats/vests pop under cold facility lights
  if (style.rim) {
    ctx.strokeStyle = style.rim;
    ctx.globalAlpha = 0.52;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tx + 5, ty + 1.5);
    ctx.lineTo(tx + tw - 5, ty + 1.5);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  if (style.coatTail) {
    const tailSwing = phase === 1 ? -1.5 : phase === 3 ? 1.5 : 0;
    rr(ctx, 15.5 + tailSwing, ty + th - 4, 12, 11, 3, style.top, outline, 1.5);
    rr(ctx, 36.5 + tailSwing, ty + th - 4, 12, 11, 3, style.top, outline, 1.5);
    ctx.fillStyle = style.topAccent;
    ctx.fillRect(17.5 + tailSwing, ty + th + 4.5, 8, 1.4);
    ctx.fillRect(38.5 + tailSwing, ty + th + 4.5, 8, 1.4);
  }
  if (style.belt) {
    rr(ctx, tx + 1, ty + th - 5.5, tw - 2, 4.5, 1.3, style.belt);
    if (style.isDojoGi) {
      // Tied karate obi knot + hanging belt ends
      rr(ctx, 29, ty + th - 6, 6, 5.5, 1.5, '#13151a', outline, 1);
      ctx.fillStyle = '#1b1d23';
      ctx.beginPath(); ctx.moveTo(30, ty + th - 1); ctx.lineTo(25.5, ty + th + 7); ctx.lineTo(29.5, ty + th + 7); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(34, ty + th - 1); ctx.lineTo(38.5, ty + th + 7); ctx.lineTo(34.5, ty + th + 7); ctx.closePath(); ctx.fill();
    } else {
      rr(ctx, 29, ty + th - 5.5, 6, 4.5, 1, '#f4d678', outline, 0.9);
    }
  } else if (style.dressBelt && dir === 'down') {
    rr(ctx, tx + 1, ty + th - 4.5, tw - 2, 3.6, 1, style.dressBelt);
    rr(ctx, 29.5, ty + th - 4.5, 5, 3.6, 0.8, '#cfd8e4');
  }

  if (dir === 'down') {
    if (style.isMasked && style.standCollar) {
      // Molong long structured coat lapels & key ring at belt
      ctx.fillStyle = style.topAccent;
      ctx.beginPath(); ctx.moveTo(24, ty + 1); ctx.lineTo(31, ty + 14); ctx.lineTo(23, ty + 12); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(40, ty + 1); ctx.lineTo(33, ty + 14); ctx.lineTo(41, ty + 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#10141c';
      ctx.fillRect(30.5, ty + 1, 3, th - 2);
      // Small brass buttons
      ctx.fillStyle = '#9db1cc';
      ctx.beginPath(); ctx.arc(28.5, ty + 13, 1.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(35.5, ty + 13, 1.3, 0, Math.PI * 2); ctx.fill();
      if (style.keyRing) {
        ctx.strokeStyle = '#e8c46b';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(22, ty + th - 4, 2.8, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#f5da8a';
        ctx.fillRect(21.2, ty + th - 1.5, 1.8, 4);
      }
    } else if (style.suit) {
      ctx.fillStyle = style.topAccent;
      ctx.beginPath(); ctx.moveTo(25, ty + 1); ctx.lineTo(39, ty + 1); ctx.lineTo(32, ty + 17); ctx.closePath(); ctx.fill();
      ctx.fillStyle = style.lapel;
      ctx.beginPath(); ctx.moveTo(22.5, ty + 1); ctx.lineTo(26, ty + 1); ctx.lineTo(31, ty + 16.5); ctx.lineTo(23.5, ty + 12); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(41.5, ty + 1); ctx.lineTo(38, ty + 1); ctx.lineTo(33, ty + 16.5); ctx.lineTo(40.5, ty + 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = style.tie;
      ctx.beginPath(); ctx.moveTo(30, ty + 2); ctx.lineTo(34, ty + 2); ctx.lineTo(34.6, ty + 14.5); ctx.lineTo(32, ty + 17.5); ctx.lineTo(29.4, ty + 14.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e04f55';
      ctx.fillRect(30.4, ty + 2.4, 3.2, 2.6);
      rr(ctx, 37.5, ty + 7.5, 5.2, 2.8, 1, style.pocketSq);
      ctx.fillStyle = '#121c2d';
      ctx.beginPath(); ctx.arc(32, ty + 19.5, 1.5, 0, Math.PI * 2); ctx.fill();
    } else if (style.openCollar) {
      // Marco Italian open-collar suit (extra button undone showing throat V)
      ctx.fillStyle = style.topAccent;
      ctx.beginPath(); ctx.moveTo(24.5, ty + 1); ctx.lineTo(39.5, ty + 1); ctx.lineTo(32, ty + 16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = style.skin;
      ctx.beginPath(); ctx.moveTo(27.5, ty + 1); ctx.lineTo(36.5, ty + 1); ctx.lineTo(32, ty + 11.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = style.lapel;
      ctx.beginPath(); ctx.moveTo(22.5, ty + 1); ctx.lineTo(25.5, ty + 1); ctx.lineTo(31.5, ty + 16.5); ctx.lineTo(23.5, ty + 12); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(41.5, ty + 1); ctx.lineTo(38.5, ty + 1); ctx.lineTo(32.5, ty + 16.5); ctx.lineTo(40.5, ty + 12); ctx.closePath(); ctx.fill();
      if (style.pocketSq) rr(ctx, 38, ty + 7.5, 4.5, 2.5, 0.8, style.pocketSq);
    } else if (style.vest) {
      // Leon plate-carrier tactical vest with dual pouches & keycard clip
      rr(ctx, 18.5 - bw, ty + 1.5, 27 + bw * 2, th - 3, 4, style.topAccent, '#11151b', 1.4);
      ctx.fillStyle = style.top;
      ctx.fillRect(30.5, ty + 1.5, 3, th - 3);
      // Shoulder strap webbing
      ctx.fillStyle = '#5c6a7d';
      ctx.fillRect(21 - bw, ty + 1.5, 4, 7);
      ctx.fillRect(39 + bw, ty + 1.5, 4, 7);
      // MOLLE chest pouches
      rr(ctx, 20.5, ty + 11, 8, 7.5, 1.5, '#28303c', '#586678', 0.9);
      rr(ctx, 35.5, ty + 11, 8, 7.5, 1.5, '#28303c', '#586678', 0.9);
      // Containment keycard badge on chest
      if (style.keycard) {
        rr(ctx, 36.5, ty + 4.5, 6.2, 4.5, 1, '#e8f0f6', outline, 0.8);
        ctx.fillStyle = style.keycard;
        ctx.fillRect(37.2, ty + 5.3, 4.8, 1.7);
      }
    } else if (style.athletic) {
      // Jason red athletic jacket/tee with bold white chest stripe & collar trim
      rr(ctx, 17.5 - bw, ty + 5.5, 29 + bw * 2, 3.6, 1, style.topAccent);
      ctx.fillStyle = '#8a1e1d';
      ctx.fillRect(31, ty + 1.5, 2, th - 3);
      ctx.fillStyle = '#f8f3ea';
      ctx.beginPath(); ctx.moveTo(26, ty + 1.2); ctx.lineTo(38, ty + 1.2); ctx.lineTo(32, ty + 5); ctx.closePath(); ctx.fill();
      // Subtle angled red-white athletic chevron
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fillRect(20, ty + 11, 6, 1.8);
    } else if (style.jersey18) {
      // Ethan crisp white baseball jersey with red piping placket & clean red COLE wordmark bar
      ctx.fillStyle = style.topAccent;
      ctx.fillRect(30.9, ty + 1.5, 2.2, th - 6);
      ctx.fillStyle = '#cf3430';
      ctx.fillRect(26, ty + 1.2, 12, 2);
      // Compact readable "COLE" red emblem with clean backing across placket
      ctx.fillStyle = style.top;
      ctx.fillRect(21, ty + 6.3, 22, 6.2);
      ctx.font = '900 7.2px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#cf3430';
      ctx.fillText('COLE', 32, ty + 9.4);
      ctx.textAlign = 'left';
      // Small red buttons down placket
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(31.4, ty + 12.5, 1.2, 1.2);
      ctx.fillRect(31.4, ty + 15.5, 1.2, 1.2);
    } else if (style.isDojoGi) {
      ctx.fillStyle = style.skin;
      ctx.beginPath(); ctx.moveTo(26.5, ty + 1); ctx.lineTo(37.5, ty + 1); ctx.lineTo(32, ty + 9.5); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#b6ae9d';
      ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(24.5, ty + 1); ctx.lineTo(35.5, ty + 17.5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(39.5, ty + 1); ctx.lineTo(28.5, ty + 17.5); ctx.stroke();
      ctx.strokeStyle = outline; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(26.5, ty + 1); ctx.lineTo(35.5, ty + 15); ctx.stroke();
    } else if (style.plaid) {
      // Nolan warm terracotta flannel plaid check grid + button strip
      ctx.fillStyle = 'rgba(207, 135, 83, 0.85)';
      ctx.fillRect(21.5, ty + 1.5, 3, th - 3);
      ctx.fillRect(39.5, ty + 1.5, 3, th - 3);
      ctx.fillRect(tx + 1.5, ty + 7.5, tw - 3, 2.4);
      ctx.fillRect(tx + 1.5, ty + 14.5, tw - 3, 2.4);
      ctx.fillStyle = '#3b1e18';
      ctx.fillRect(26, ty + 1.5, 1.8, th - 3);
      ctx.fillRect(36, ty + 1.5, 1.8, th - 3);
      ctx.fillRect(31.2, ty + 1.5, 1.6, th - 3);
    } else if (style.hood) {
      // Dennis streetwear hoodie (red chest panel + drawstrings + pocket) or Felix olive hoodie
      if (style.hairStreak) {
        rr(ctx, tx + 2, ty + 4, tw - 4, 6.5, 1.5, style.topAccent);
        ctx.fillStyle = '#f8f9fc';
        ctx.fillRect(28.5, ty + 1.5, 1.4, 8);
        ctx.fillRect(34.1, ty + 1.5, 1.4, 8);
        rr(ctx, 22, ty + 13.5, 20, 7, 2, style.topShade, '#5680b0', 0.9);
      } else {
        // Felix olive hoodie with kangaroo pocket, data cable & snack corner!
        ctx.fillStyle = style.topAccent;
        ctx.fillRect(28.5, ty + 1.5, 1.5, 9);
        ctx.fillRect(34, ty + 1.5, 1.5, 9);
        rr(ctx, 21.5, ty + 12.5, 21, 8, 2.5, style.topShade, '#6d9b65', 1);
        if (style.snackCorner) {
          rr(ctx, 36.5, ty + 10.5, 5, 4.5, 0.8, '#f0a23c', outline, 0.8);
          ctx.strokeStyle = '#62d1eb'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(24, ty + 13); ctx.quadraticCurveTo(22.5, ty + 8.5, 25.5, ty + 10); ctx.stroke();
        }
      }
    } else {
      rr(ctx, 27.5, ty + 2, 9, 17, 2, style.topAccent);
    }

    if (style.headphones) {
      ctx.strokeStyle = '#242933';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(32, ty + 2, 10.5, 0.14 * Math.PI, 0.86 * Math.PI); ctx.stroke();
      rr(ctx, 19.2, ty + 1.8, 6.2, 8.5, 2.5, style.headphones, outline, 1.2);
      rr(ctx, 38.6, ty + 1.8, 6.2, 8.5, 2.5, style.headphones, outline, 1.2);
      ctx.fillStyle = '#ff9f8f';
      ctx.fillRect(21, ty + 3.2, 1.8, 4.5);
      ctx.fillRect(40.4, ty + 3.2, 1.8, 4.5);
    }
    if (style.collarGlow) {
      rr(ctx, 22, ty - 2.2, 20, 5.2, 2.5, '#19202a', outline, 1.2);
      rr(ctx, 26.5, ty - 0.6, 11, 2.3, 1, style.collarGlow);
    }
  } else if (dir === 'up') {
    if (style.jersey18) {
      // Ethan iconic back #18 in bold red!
      ctx.fillStyle = style.topAccent;
      ctx.fillRect(26, ty + 1, 12, 2);
      ctx.font = '900 13.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = style.topAccent;
      ctx.fillText('18', 32, ty + 11.5);
      ctx.textAlign = 'left';
    } else if (style.vest) {
      ctx.fillStyle = style.topAccent;
      rr(ctx, 19 - bw, ty + 2, 26 + bw * 2, th - 4, 3, style.topAccent, '#11151b', 1.2);
      ctx.fillStyle = '#536073';
      ctx.fillRect(22, ty + 7, 20, 2);
      ctx.fillRect(22, ty + 13, 20, 2);
    } else if (style.plaid) {
      ctx.fillStyle = 'rgba(207, 135, 83, 0.78)';
      ctx.fillRect(22, ty + 1.5, 3, th - 3);
      ctx.fillRect(39, ty + 1.5, 3, th - 3);
      ctx.fillRect(tx + 1.5, ty + 8, tw - 3, 2.4);
      ctx.fillRect(tx + 1.5, ty + 15, tw - 3, 2.4);
    } else if (style.hood) {
      rr(ctx, 22, ty - 1, 20, 8, 4, style.topShade, outline, 1.3);
      if (style.hairStreak) {
        ctx.fillStyle = style.topAccent;
        ctx.fillRect(tx + 2, ty + 7, tw - 4, 3.5);
      }
    } else if (style.athletic) {
      ctx.fillStyle = style.topAccent;
      ctx.fillRect(tx + 2, ty + 6, tw - 4, 3.5);
    }
    if (style.collarGlow) {
      rr(ctx, 22, ty - 2, 20, 4.5, 2, '#19202a', outline, 1.1);
      ctx.fillStyle = style.collarGlow;
      ctx.fillRect(28, ty - 0.5, 8, 1.8);
    }
  } else {
    // Side view accents (left/right)
    if (style.jersey18) {
      ctx.fillStyle = style.topAccent;
      ctx.fillRect(tx + tw / 2 - 1, ty + 1, 2.4, th - 4);
    } else if (style.plaid) {
      ctx.fillStyle = 'rgba(207, 135, 83, 0.8)';
      ctx.fillRect(tx + 2, ty + 8, tw - 4, 2.4);
      ctx.fillRect(tx + 2, ty + 15, tw - 4, 2.4);
    } else if (style.vest) {
      rr(ctx, tx + 3, ty + 2, tw - 6, th - 5, 3, style.topAccent, '#11151b', 1.1);
    } else if (style.athletic) {
      ctx.fillStyle = style.topAccent;
      ctx.fillRect(tx + 2, ty + 6, tw - 4, 3);
    } else if (style.hairStreak) {
      ctx.fillStyle = style.topAccent;
      ctx.fillRect(tx + 2, ty + 4.5, tw - 4, 5.5);
    }
    if (style.headphones) {
      rr(ctx, 29, ty + 2, 6, 8, 2.5, style.headphones, outline, 1.1);
    }
    if (style.collarGlow) {
      rr(ctx, 25, ty - 2, 14, 4.5, 2, '#19202a', outline, 1.1);
      ctx.fillStyle = style.collarGlow;
      ctx.fillRect(28, ty - 0.5, 8, 1.8);
    }
  }

  // --- ARMS, HANDS & HELD PROPS ---
  const handCol = style.gloves || style.skin;
  if (dir === 'down' || dir === 'up') {
    const laY = ty + 2 + armSwing;
    const raY = ty + 2 - armSwing;
    const leftArmW = style.pitcherArm ? 9.6 : 8; // Viewer's left = Ethan's thicker RIGHT throwing arm!
    const rightArmW = 8;
    const lax = tx - leftArmW + 1;
    const rax = tx + tw - 1;

    rr(ctx, lax, laY, leftArmW, 18.5, 4, style.top, outline, 1.7);
    rr(ctx, rax, raY, rightArmW, 18.5, 4, style.top, outline, 1.7);

    if (style.jersey18) {
      // Red sleeve trim + bare forearm rolled to elbow
      ctx.fillStyle = style.topAccent;
      ctx.fillRect(lax + 0.8, laY + 7.5, leftArmW - 1.6, 2);
      ctx.fillRect(rax + 0.8, raY + 7.5, rightArmW - 1.6, 2);
      rr(ctx, lax + 0.9, laY + 9.5, leftArmW - 1.8, 7.5, 2, style.skin);
      rr(ctx, rax + 0.9, raY + 9.5, rightArmW - 1.8, 7.5, 2, style.skin);
    }
    if (style.suit && dir === 'down') {
      ctx.fillStyle = '#faf6ef';
      ctx.fillRect(lax + 1, laY + 12.5, leftArmW - 2, 2.5);
      ctx.fillRect(rax + 1, raY + 12.5, rightArmW - 2, 2.5);
    }
    if (style.rolledSleeves) {
      rr(ctx, lax + 0.8, laY + 8.5, leftArmW - 1.6, 8, 2, style.skin);
      rr(ctx, rax + 0.8, raY + 8.5, rightArmW - 1.6, 8, 2, style.skin);
      if (style.watch) {
        ctx.fillStyle = style.watch;
        ctx.fillRect(rax + 0.8, raY + 13, rightArmW - 1.6, 2.4);
      }
    }
    if (style.wristband && dir === 'down') {
      // Ethan left wrist (viewer's right) black wristband
      ctx.fillStyle = style.wristband;
      ctx.fillRect(rax + 0.8, raY + 12.8, rightArmW - 1.6, 3.2);
    }
    if (style.vitalsBand && dir === 'down') {
      // Jason vitals monitor wrist band with glowing teal sensor dot
      ctx.fillStyle = '#1b2029';
      ctx.fillRect(lax + 0.6, laY + 12.8, leftArmW - 1.2, 3);
      ctx.fillStyle = style.vitalsBand;
      ctx.fillRect(lax + 2.2, laY + 13.6, 2.4, 1.5);
    }

    ctx.fillStyle = handCol;
    ctx.beginPath(); ctx.arc(lax + leftArmW / 2, laY + 17.5, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.beginPath(); ctx.arc(rax + rightArmW / 2, raY + 17.5, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    if (style.signetRing && dir === 'down') {
      ctx.fillStyle = style.signetRing;
      ctx.beginPath(); ctx.arc(rax + rightArmW / 2 + 1.2, raY + 18.5, 1.7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#5c4110'; ctx.lineWidth = 0.7; ctx.stroke();
    }
    if (style.pen && dir === 'down') {
      ctx.strokeStyle = style.pen;
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(lax + 1, laY + 21); ctx.lineTo(lax + 7, laY + 14.5); ctx.stroke();
    }
    if (style.tablet && dir === 'down') {
      rr(ctx, 41, ty + 10, 9, 12, 1.5, '#1d242e', '#6f85a3', 1.2);
      ctx.fillStyle = '#6bd6f2';
      ctx.fillRect(42.5, ty + 11.8, 6, 8);
    }
    if (style.notebook && dir === 'down') {
      rr(ctx, 42, ty + 9.5, 11, 13, 1.8, style.notebook, '#4c321d', 1.4);
      ctx.fillStyle = '#9c3e32';
      ctx.fillRect(43, ty + 9.5, 1.8, 13);
      ctx.fillStyle = '#4c321d';
      ctx.fillRect(46, ty + 13, 5, 1.1);
      ctx.fillRect(46, ty + 16, 4.5, 1.1);
    }
    if (style.emberSpark && dir === 'down') {
      ctx.fillStyle = style.emberSpark;
      ctx.beginPath(); ctx.arc(lax + 2, laY + 15.5, 1.9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe29c';
      ctx.beginPath(); ctx.arc(lax + 2, laY + 15.5, 0.9, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    const ax = dir === 'left' ? 24 : 30;
    const sideArmW = style.pitcherArm ? 10 : 9;
    rr(ctx, ax, ty + 3 + armSwing, sideArmW, 18.5, 4.5, style.top, outline, 1.7);
    if (style.jersey18) {
      ctx.fillStyle = style.topAccent;
      ctx.fillRect(ax + 1, ty + 10 + armSwing, sideArmW - 2, 2);
      rr(ctx, ax + 1, ty + 12 + armSwing, sideArmW - 2, 7, 2, style.skin);
    } else if (style.rolledSleeves) {
      rr(ctx, ax + 1, ty + 11 + armSwing, sideArmW - 2, 7.5, 2, style.skin);
    }
    ctx.fillStyle = handCol;
    ctx.beginPath(); ctx.arc(ax + sideArmW / 2, ty + 21 + armSwing, 3.8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 1.4; ctx.stroke();
    if (style.notebook) {
      rr(ctx, dir === 'left' ? ax - 4 : ax + 5, ty + 12 + armSwing, 8, 10, 1.5, style.notebook, '#4c321d', 1.2);
    }
  }

  // --- HEAD ---
  const hy = 4 + hOff + bob;
  const cx = 32;
  const cy = hy + 18;
  const faceW = style.jaw === 'square' ? 15.8 : style.jaw === 'athletic' ? 15.5 : style.jaw === 'slim' ? 14.3 : 14.9;

  if (style.isMasked) {
    // Matte black dragon-carved full-face mask (crisp silver-slate ridge & dragon engraving)
    const mg = ctx.createRadialGradient(cx - 4, cy - 5, 3, cx, cy, 17);
    mg.addColorStop(0, style.maskHi);
    mg.addColorStop(0.55, style.mask);
    mg.addColorStop(1, '#0d1016');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.ellipse(cx, cy, 15.2, 16.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 2.0; ctx.stroke();
    // Subtle outer steel rim sheen so black mask stays legible against dark rooms
    ctx.strokeStyle = style.rim;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(cx, cy, 14.3, 15.6, 0, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = style.hair;
    ctx.beginPath(); ctx.ellipse(cx, hy + 8.5, 16, 8, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 1.5; ctx.stroke();
    if (dir !== 'up') {
      const offX = dir === 'left' ? -3 : dir === 'right' ? 3 : 0;
      ctx.strokeStyle = style.maskEtch;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + offX, cy - 11); ctx.lineTo(cx + offX, cy + 12);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 9 + offX, cy - 3); ctx.lineTo(cx - 3 + offX, cy - 0.5);
      ctx.moveTo(cx + 9 + offX, cy - 3); ctx.lineTo(cx + 3 + offX, cy - 0.5);
      ctx.stroke();
      ctx.fillStyle = style.maskEtch;
      ctx.beginPath(); ctx.ellipse(cx - 6 + offX, cy + 1.5, 3.3, 1.4, 0.16, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 6 + offX, cy + 1.5, 3.3, 1.4, -0.16, 0, Math.PI * 2); ctx.fill();
      // Coiled cheek dragon etchings
      ctx.strokeStyle = 'rgba(191, 211, 235, 0.72)';
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(cx - 8 + offX, cy + 6.5); ctx.quadraticCurveTo(cx + offX, cy + 11.5, cx + 8 + offX, cy + 6.5); ctx.stroke();
    }
  } else {
    if (dir === 'down' || dir === 'up') {
      ctx.fillStyle = style.skinShade;
      ctx.beginPath(); ctx.ellipse(cx - faceW - 0.5, cy + 2, 2.7, 4.1, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + faceW + 0.5, cy + 2, 2.7, 4.1, 0, 0, Math.PI * 2); ctx.fill();
    }
    const fg = ctx.createRadialGradient(cx - 3, cy - 4, 3, cx, cy + 2, 18);
    fg.addColorStop(0, style.skin);
    fg.addColorStop(0.75, style.skin);
    fg.addColorStop(1, style.skinShade);
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.ellipse(cx, cy + 1, faceW, 15.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 1.9; ctx.stroke();

    if (dir === 'up') {
      ctx.fillStyle = style.hair;
      ctx.beginPath(); ctx.ellipse(cx, cy, faceW + 0.9, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = outline; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.strokeStyle = style.hairHi; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx, cy - 2, 10, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      if (style.hairStreak) {
        ctx.fillStyle = style.hairStreak;
        ctx.beginPath();
        ctx.moveTo(cx + 8, cy - 8);
        ctx.quadraticCurveTo(cx + 15.5, cy - 2, cx + 13.5, cy + 7);
        ctx.quadraticCurveTo(cx + 9.5, cy + 2, cx + 8, cy - 8);
        ctx.closePath();
        ctx.fill();
      }
    } else if (dir === 'down') {
      drawHairFront(ctx, style, cx, hy, cy, outline);

      // Eyes with character iris color
      for (const ex of [cx - 6, cx + 6]) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.ellipse(ex, cy + 2, 3.3, 2.6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = style.eyeCol || '#291a12';
        ctx.beginPath(); ctx.arc(ex, cy + 2, 2.0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0f0b09';
        ctx.beginPath(); ctx.arc(ex, cy + 2, 1.0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(ex - 0.8, cy + 1.2, 0.85, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = style.hair;
      ctx.lineWidth = style.jaw === 'square' ? 1.8 : 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - 9, cy - 2.6); ctx.lineTo(cx - 3.3, cy - 2.9); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 3.3, cy - 2.9); ctx.lineTo(cx + 9, cy - 2.6); ctx.stroke();

      // Leon outer left brow tail scar (viewer's right)
      if (style.browScar) {
        ctx.strokeStyle = '#f2d3ba';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(cx + 8, cy - 4.8); ctx.lineTo(cx + 6.8, cy - 0.6); ctx.stroke();
      }
      // Felix nose freckles
      if (style.freckles) {
        ctx.fillStyle = 'rgba(170, 108, 72, 0.72)';
        for (const [fx, fy] of [[cx - 8, cy + 6], [cx - 5.5, cy + 6.8], [cx + 5.5, cy + 6.8], [cx + 8, cy + 6]]) {
          ctx.beginPath(); ctx.arc(fx, fy, 0.85, 0, Math.PI * 2); ctx.fill();
        }
      }

      ctx.strokeStyle = '#8f5f4c';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      if (style.openCollar || style.freckles) {
        ctx.arc(cx, cy + 7.2, 3.6, 0.12 * Math.PI, 0.88 * Math.PI);
      } else {
        ctx.moveTo(cx - 3.2, cy + 8.6); ctx.lineTo(cx + 3.2, cy + 8.3);
      }
      ctx.stroke();

      if (style.glasses) {
        const gw = style.glassesStyle === 'wire' ? 9.4 : 9.8;
        const glw = style.glassesStyle === 'wire' ? 1.2 : 1.75;
        rr(ctx, cx - 11.4, cy - 1.5, gw, 7.2, style.glassesStyle === 'wire' ? 3.2 : 1.6, 'rgba(205, 240, 255, 0.25)', style.glasses, glw);
        rr(ctx, cx + 1.8, cy - 1.5, gw, 7.2, style.glassesStyle === 'wire' ? 3.2 : 1.6, 'rgba(205, 240, 255, 0.25)', style.glasses, glw);
        ctx.strokeStyle = style.glasses;
        ctx.lineWidth = glw;
        ctx.beginPath(); ctx.moveTo(cx - 1.8, cy + 1.4); ctx.lineTo(cx + 1.8, cy + 1.4); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(cx - 9.6, cy + 0.2); ctx.lineTo(cx - 7.3, cy + 2.6); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 3.5, cy + 0.2); ctx.lineTo(cx + 5.8, cy + 2.6); ctx.stroke();
      }
    } else {
      const faceLeft = dir === 'left';
      const sgn = faceLeft ? -1 : 1;
      // Sculpted side profile: tighter hair cap over upper/back cranium so face, cheek, nape & ear breathe cleanly
      ctx.fillStyle = style.hair;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.6;
      if (style.hairStyle === 'buzzcut') {
        // High-tight military buzzcut leaving back nape & ear cleanly visible
        ctx.beginPath();
        ctx.moveTo(cx - sgn * 13.5, cy - 3);
        ctx.quadraticCurveTo(cx - sgn * 14, hy + 2, cx, hy + 1.5);
        ctx.quadraticCurveTo(cx + sgn * 11, hy + 2, cx + sgn * 12.5, cy - 4);
        ctx.quadraticCurveTo(cx + sgn * 4, cy - 7, cx - sgn * 7, cy - 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = style.hairHi; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(cx - sgn * 2, hy + 10, 7, Math.PI * 1.25, Math.PI * 1.75); ctx.stroke();
      } else if (style.hairStyle === 'curly') {
        const puffs = [
          [cx - sgn * 10, cy - 5, 5.5], [cx - sgn * 5, hy + 5, 6.2],
          [cx + sgn * 2, hy + 4.5, 6], [cx + sgn * 7.5, hy + 7.5, 5],
          [cx - sgn * 11, cy + 2, 4.5]
        ];
        for (const [px0, py0, r] of puffs) {
          ctx.beginPath(); ctx.arc(px0, py0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        for (const [px0, py0, r] of puffs) {
          ctx.beginPath(); ctx.arc(px0, py0, r - 0.8, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = style.hairHi;
        ctx.beginPath(); ctx.arc(cx - sgn * 3, hy + 5, 2.4, 0, Math.PI * 2); ctx.fill();
      } else if (style.hairStyle === 'messy') {
        ctx.beginPath();
        ctx.moveTo(cx - sgn * 14, cy + 3);
        ctx.lineTo(cx - sgn * 16, hy + 10);
        ctx.lineTo(cx - sgn * 11, hy + 4);
        ctx.lineTo(cx - sgn * 4, hy + 1);
        ctx.lineTo(cx + sgn * 3, hy + 3.5);
        ctx.lineTo(cx + sgn * 10, hy + 1);
        ctx.lineTo(cx + sgn * 13, hy + 9);
        ctx.quadraticCurveTo(cx + sgn * 3, cy - 6, cx - sgn * 6, cy + 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = style.hairHi; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(cx - sgn * 1, hy + 11, 8, Math.PI * 1.2, Math.PI * 1.75); ctx.stroke();
      } else {
        // Tapered adult male side hair (sidepart, waves, textured, blond, layered street)
        ctx.beginPath();
        ctx.moveTo(cx - sgn * 14.5, cy + 2);
        ctx.quadraticCurveTo(cx - sgn * 15.5, hy + 2.5, cx - sgn * 2, hy + 1);
        ctx.quadraticCurveTo(cx + sgn * (style.hairStyle === 'waves' ? 14 : 11.5), hy + 1.5, cx + sgn * 12, hy + 10);
        ctx.quadraticCurveTo(cx + sgn * 4, cy - 6.5, cx - sgn * 4.5, cy + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = style.hairHi; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx - sgn * 2, hy + 10.5, 8, Math.PI * 1.2, Math.PI * 1.78); ctx.stroke();
      }

      // Dennis tapered cyan streak only on his left side (visible cleanly when facing left/right)
      if (style.hairStreak) {
        ctx.fillStyle = style.hairStreak;
        ctx.beginPath();
        ctx.moveTo(cx + sgn * 4, hy + 5.5);
        ctx.quadraticCurveTo(cx + sgn * 12.5, hy + 8.5, cx + sgn * 9.5, hy + 16);
        ctx.quadraticCurveTo(cx + sgn * 4.5, hy + 12.5, cx + sgn * 4, hy + 5.5);
        ctx.closePath();
        ctx.fill();
      }

      // Visible side ear
      ctx.fillStyle = style.skinShade;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(cx - sgn * 3.8, cy + 3, 2.7, 3.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Eye + brow + subtle mouth on profile
      const ex = cx + sgn * 7.5;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(ex, cy + 2, 2.8, 2.3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = style.eyeCol || '#241812';
      ctx.beginPath(); ctx.arc(ex + sgn * 0.6, cy + 2, 1.7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = style.hair; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(ex - sgn * 3, cy - 2.3); ctx.lineTo(ex + sgn * 3, cy - 2.6); ctx.stroke();
      ctx.strokeStyle = '#8f5f4c'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(cx + sgn * 8, cy + 8.2); ctx.lineTo(cx + sgn * 12.5, cy + 7.8); ctx.stroke();

      if (style.browScar && faceLeft) {
        ctx.strokeStyle = '#f2d3ba';
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(ex - 1.5, cy - 4.2); ctx.lineTo(ex - 2.5, cy - 0.5); ctx.stroke();
      }
      if (style.glasses) {
        const glw = style.glassesStyle === 'wire' ? 1.15 : 1.55;
        rr(ctx, ex - 4.4, cy - 1.5, 8.8, 7, style.glassesStyle === 'wire' ? 3 : 1.6, 'rgba(205,240,255,0.24)', style.glasses, glw);
        ctx.strokeStyle = style.glasses; ctx.lineWidth = glw;
        ctx.beginPath(); ctx.moveTo(ex - sgn * 4.4, cy + 1.5); ctx.lineTo(cx - sgn * 3.5, cy + 1.4); ctx.stroke();
      }
    }

    if (style.cap) {
      // Ethan crisp white baseball cap with bold red brim & top button
      ctx.fillStyle = style.cap;
      ctx.beginPath(); ctx.ellipse(cx, hy + 8.5, 16, 9, 0, Math.PI, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = outline; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = style.capBrim;
      ctx.beginPath(); ctx.arc(cx, hy + 0.5, 2, 0, Math.PI * 2); ctx.fill();
      if (dir === 'down') {
        ctx.fillStyle = '#cf3430';
        ctx.fillRect(cx - 2.5, hy + 2.5, 5, 4.2);
      }
      const bx = dir === 'left' ? cx - 22.5 : dir === 'right' ? cx - 5.5 : cx - 17;
      const bwCap = dir === 'down' || dir === 'up' ? 34 : 28;
      rr(ctx, bx, hy + 7, bwCap, 5.8, 2.5, style.capBrim, outline, 1.6);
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
