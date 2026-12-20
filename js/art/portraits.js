// High-Resolution Smooth Painterly 128x128 Character Portraits with 4 Expressive Moods:
// calm (平静) | happy (开心) | embarrassed (羞耻/窘迫) | angry (愤怒/戒备)

import { CHARACTER_STYLES } from './sprites.js';

const PORTRAIT_META = {
  justin_molong: { bg: '#161c26', bg2: '#273142', rim: '#5b6d8a', eye: '#a6bad4', mouth: '#4e5a6b' },
  justin_surface: { bg: '#28455c', bg2: '#426b8c', rim: '#88b8d9', eye: '#3d2517', mouth: '#a66d5a' },
  justin_dojo: { bg: '#5c4226', bg2: '#8a663d', rim: '#dbb072', eye: '#3d2517', mouth: '#a66d5a' },
  jason: { bg: '#4f2020', bg2: '#7a3434', rim: '#c75c56', eye: '#4c301e', mouth: '#ab6654' },
  leon: { bg: '#1d222b', bg2: '#333c4a', rim: '#627187', eye: '#1c1a1a', mouth: '#915e4d', browScar: true },
  marco: { bg: '#382230', bg2: '#5e3a52', rim: '#a87092', eye: '#59472b', mouth: '#b36e60' },
  dennis: { bg: '#18374a', bg2: '#2b5e7a', rim: '#64d2f5', eye: '#262120', mouth: '#b87665', sparks: '#58deff' },
  joe: { bg: '#22313b', bg2: '#3a5261', rim: '#7496aa', eye: '#211e1d', mouth: '#a36a5a' },
  felix: { bg: '#2c4429', bg2: '#486e43', rim: '#87b57c', eye: '#3a613c', mouth: '#bd7962', freckles: true },
  ethan: { bg: '#273d57', bg2: '#42648c', rim: '#82add9', eye: '#4f83b0', mouth: '#ba7c6a' },
  nolan: { bg: '#472a21', bg2: '#704435', rim: '#cc8254', eye: '#4d3f2c', mouth: '#af7260', sparks: '#ff9642' }
};

export const MOOD_LABELS = {
  calm: '平静',
  happy: '开心',
  embarrassed: '羞耻',
  angry: '愤怒'
};

function rr(ctx, x, y, w, h, rad, fill, stroke = null, lw = 2) {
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

function renderPortraitCanvas(spriteKey, mood = 'calm') {
  const style = CHARACTER_STYLES[spriteKey] || CHARACTER_STYLES.justin_molong;
  const meta = PORTRAIT_META[spriteKey] || PORTRAIT_META.justin_molong;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const outline = '#1b1410';

  // Soft painterly radial studio backdrop
  const bgG = ctx.createRadialGradient(54, 42, 10, 64, 64, 86);
  bgG.addColorStop(0, meta.bg2);
  bgG.addColorStop(1, meta.bg);
  ctx.fillStyle = bgG;
  ctx.fillRect(0, 0, 128, 128);

  if (mood === 'angry') {
    const ag = ctx.createRadialGradient(64, 64, 16, 64, 64, 80);
    ag.addColorStop(0, 'rgba(200, 42, 42, 0.24)'); ag.addColorStop(1, 'rgba(200, 42, 42, 0)');
    ctx.fillStyle = ag; ctx.fillRect(0, 0, 128, 128);
  } else if (mood === 'embarrassed') {
    const eg = ctx.createRadialGradient(64, 64, 16, 64, 64, 80);
    eg.addColorStop(0, 'rgba(240, 104, 124, 0.18)'); eg.addColorStop(1, 'rgba(240, 104, 124, 0)');
    ctx.fillStyle = eg; ctx.fillRect(0, 0, 128, 128);
  }

  // --- SHOULDERS & TAILORED COLLAR ---
  const bw = style.broad ? 8 : 0;
  const shG = ctx.createLinearGradient(16 - bw, 94, 112 + bw, 128);
  shG.addColorStop(0, style.topShade); shG.addColorStop(0.5, style.top); shG.addColorStop(1, style.topShade);
  ctx.fillStyle = shG;
  ctx.beginPath();
  ctx.moveTo(14 - bw, 128);
  ctx.quadraticCurveTo(18 - bw, 94, 46, 90);
  ctx.lineTo(82, 90);
  ctx.quadraticCurveTo(110 + bw, 94, 114 + bw, 128);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = outline; ctx.lineWidth = 2.8; ctx.stroke();

  if (style.suit) {
    ctx.fillStyle = style.topAccent;
    ctx.beginPath(); ctx.moveTo(48, 92); ctx.lineTo(80, 92); ctx.lineTo(64, 126); ctx.closePath(); ctx.fill();
    ctx.fillStyle = style.lapel;
    ctx.beginPath(); ctx.moveTo(42, 92); ctx.lineTo(50, 92); ctx.lineTo(62, 124); ctx.lineTo(46, 114); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(86, 92); ctx.lineTo(78, 92); ctx.lineTo(66, 124); ctx.lineTo(82, 114); ctx.closePath(); ctx.fill();
    ctx.fillStyle = style.tie;
    ctx.beginPath(); ctx.moveTo(59, 96); ctx.lineTo(69, 96); ctx.lineTo(70, 128); ctx.lineTo(58, 128); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#db4e52';
    rr(ctx, 59, 95, 10, 7, 2, '#c94347');
  } else if (style.openCollar) {
    ctx.fillStyle = style.topAccent;
    ctx.beginPath(); ctx.moveTo(46, 92); ctx.lineTo(82, 92); ctx.lineTo(64, 124); ctx.closePath(); ctx.fill();
    ctx.fillStyle = style.skin;
    ctx.beginPath(); ctx.moveTo(54, 92); ctx.lineTo(74, 92); ctx.lineTo(64, 114); ctx.closePath(); ctx.fill();
  } else if (style.vest) {
    rr(ctx, 34, 94, 60, 34, 8, style.topAccent, '#1b1f26', 2);
    ctx.fillStyle = style.top; ctx.fillRect(60, 94, 8, 34);
  } else if (style.jersey18) {
    ctx.fillStyle = style.topAccent;
    ctx.fillRect(61, 94, 6, 34);
    ctx.fillRect(40, 106, 48, 5);
  } else if (style.isDojoGi) {
    ctx.strokeStyle = '#c4bdb0'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(46, 92); ctx.lineTo(74, 128); ctx.moveTo(82, 92); ctx.lineTo(54, 128); ctx.stroke();
  } else {
    ctx.fillStyle = style.topAccent;
    ctx.beginPath(); ctx.moveTo(50, 93); ctx.lineTo(78, 93); ctx.lineTo(64, 122); ctx.closePath(); ctx.fill();
  }

  if (style.headphones) {
    rr(ctx, 29, 93, 15, 21, 6, style.headphones, outline, 2.2);
    rr(ctx, 84, 93, 15, 21, 6, style.headphones, outline, 2.2);
  }

  // --- NECK & COLLAR ---
  const neckG = ctx.createLinearGradient(52, 78, 76, 98);
  neckG.addColorStop(0, style.isMasked ? '#141820' : style.skinShade);
  neckG.addColorStop(1, style.isMasked ? '#222836' : style.skin);
  rr(ctx, 52, 76, 24, 24, 8, neckG, outline, 2.4);
  if (style.collarGlow) {
    rr(ctx, 48, 86, 32, 9, 4, '#1b222c', outline, 1.8);
    rr(ctx, 54, 88.5, 20, 4, 2, style.collarGlow);
  }

  // --- HEAD ---
  const cx = 64;
  const cy = 54;

  if (style.isMasked) {
    const mg = ctx.createRadialGradient(54, 42, 6, 64, 54, 38);
    mg.addColorStop(0, style.maskHi); mg.addColorStop(0.55, style.mask); mg.addColorStop(1, '#0d1016');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.ellipse(cx, cy, 30, 34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 3; ctx.stroke();
    // Hair sweep above mask
    ctx.fillStyle = style.hair;
    ctx.beginPath(); ctx.ellipse(cx, 24, 32, 14, 0, Math.PI, Math.PI * 2); ctx.fill();
    // Etched silver-slate dragon pattern on mask
    const etch = mood === 'angry' ? '#e6655c' : mood === 'happy' ? '#f2d080' : style.maskEtch;
    ctx.strokeStyle = etch; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(42, 44); ctx.quadraticCurveTo(50, 40, 58, 45); ctx.moveTo(86, 44); ctx.quadraticCurveTo(78, 40, 70, 45); ctx.stroke();
    ctx.fillStyle = mood === 'angry' ? '#e35650' : etch;
    ctx.beginPath(); ctx.ellipse(50, 52, 7, 3, 0.14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(78, 52, 7, 3, -0.14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(167,186,212,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(64, 34); ctx.lineTo(64, 72); ctx.moveTo(50, 68); ctx.quadraticCurveTo(64, 75, 78, 68); ctx.stroke();
  } else {
    // Ears
    ctx.fillStyle = style.skinShade;
    ctx.beginPath(); ctx.ellipse(32, 56, 5.5, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(96, 56, 5.5, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Sculpted face oval with soft cheekbone & jaw shading
    const fg = ctx.createRadialGradient(56, 44, 8, 64, 56, 38);
    fg.addColorStop(0, style.skin); fg.addColorStop(0.74, style.skin); fg.addColorStop(1, style.skinShade);
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(35, 48);
    ctx.quadraticCurveTo(35, 22, 64, 22);
    ctx.quadraticCurveTo(93, 22, 93, 48);
    ctx.quadraticCurveTo(93, 74, 74, 84);
    ctx.quadraticCurveTo(64, 88, 54, 84);
    ctx.quadraticCurveTo(35, 74, 35, 48);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 2.8; ctx.stroke();

    // Subtle nose bridge shadow
    ctx.strokeStyle = style.skinShade; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(64, 52); ctx.lineTo(63, 62); ctx.lineTo(66, 63); ctx.stroke();

    // Layered hand-painted hair & bangs with glossy highlight arc
    ctx.fillStyle = style.hair;
    ctx.beginPath();
    ctx.moveTo(32, 52);
    ctx.quadraticCurveTo(28, 16, 64, 14);
    ctx.quadraticCurveTo(100, 16, 96, 52);
    ctx.quadraticCurveTo(90, 36, 80, 34);
    ctx.quadraticCurveTo(70, 42, 60, 33);
    ctx.quadraticCurveTo(48, 42, 32, 52);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 2.4; ctx.stroke();

    ctx.strokeStyle = style.hairHi; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(64, 38, 20, Math.PI * 1.18, Math.PI * 1.82); ctx.stroke();

    if (style.hairStreak) {
      ctx.fillStyle = style.hairStreak;
      ctx.beginPath();
      ctx.moveTo(38, 26); ctx.quadraticCurveTo(50, 34, 44, 54); ctx.quadraticCurveTo(34, 44, 38, 26);
      ctx.fill();
    }

    if (style.cap) {
      ctx.fillStyle = style.cap;
      ctx.beginPath(); ctx.ellipse(64, 28, 34, 18, 0, Math.PI, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = outline; ctx.lineWidth = 2.6; ctx.stroke();
      rr(ctx, 24, 24, 80, 10, 5, style.capBrim, outline, 2.2);
    }

    // --- EXPRESSIVE EYEBROWS ---
    ctx.strokeStyle = style.hair; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    if (mood === 'angry') {
      ctx.beginPath(); ctx.moveTo(41, 44); ctx.lineTo(57, 49); ctx.moveTo(87, 44); ctx.lineTo(71, 49); ctx.stroke();
    } else if (mood === 'embarrassed') {
      ctx.beginPath(); ctx.moveTo(41, 49); ctx.lineTo(56, 45); ctx.moveTo(87, 49); ctx.lineTo(72, 45); ctx.stroke();
    } else if (mood === 'happy') {
      ctx.beginPath(); ctx.moveTo(42, 44); ctx.quadraticCurveTo(50, 41, 57, 44); ctx.moveTo(71, 44); ctx.quadraticCurveTo(78, 41, 86, 44); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(42, 46); ctx.lineTo(57, 46); ctx.moveTo(71, 46); ctx.lineTo(86, 46); ctx.stroke();
    }

    // Leon left brow scar
    if (meta.browScar) {
      ctx.strokeStyle = '#efd2bc'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(83, 40); ctx.lineTo(80, 51); ctx.stroke();
    }

    // --- EXPRESSIVE EYES ---
    const eyeH = mood === 'angry' ? 4.8 : 6.2;
    const eyeY = mood === 'angry' ? 54 : 53;
    const pShift = mood === 'embarrassed' ? 2.6 : 0;
    for (const ex of [50, 78]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(ex, eyeY, 7.6, eyeH, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = outline; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = meta.eye;
      ctx.beginPath(); ctx.arc(ex + pShift, eyeY, 4.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#120e0d';
      ctx.beginPath(); ctx.arc(ex + pShift, eyeY, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(ex + pShift - 1.5, eyeY - 1.6, 1.5, 0, Math.PI * 2); ctx.fill();
      if (mood === 'happy') {
        ctx.beginPath(); ctx.arc(ex + 2, eyeY + 2, 1.0, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Crisp translucent glasses with specular gleam
    if (style.glasses) {
      rr(ctx, 39, 46, 22, 15, 3.5, 'rgba(205, 238, 255, 0.22)', style.glasses, 2.5);
      rr(ctx, 67, 46, 22, 15, 3.5, 'rgba(205, 238, 255, 0.22)', style.glasses, 2.5);
      ctx.strokeStyle = style.glasses; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(61, 52); ctx.lineTo(67, 52); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.62)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(43, 49); ctx.lineTo(48, 54); ctx.moveTo(71, 49); ctx.lineTo(76, 54); ctx.stroke();
    }

    // Soft cheek blush gradient on embarrassed mood
    if (mood === 'embarrassed') {
      for (const bx of [45, 83]) {
        const bg = ctx.createRadialGradient(bx, 64, 2, bx, 64, 12);
        bg.addColorStop(0, 'rgba(235, 86, 102, 0.62)'); bg.addColorStop(1, 'rgba(235, 86, 102, 0)');
        ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(bx, 64, 12, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Freckles (Felix)
    if (meta.freckles) {
      ctx.fillStyle = 'rgba(176, 118, 84, 0.72)';
      for (const [fx, fy] of [[44, 63], [49, 65], [79, 65], [84, 63]]) {
        ctx.beginPath(); ctx.arc(fx, fy, 1.3, 0, Math.PI * 2); ctx.fill();
      }
    }

    // --- EXPRESSIVE MOUTH ---
    ctx.strokeStyle = meta.mouth; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    if (mood === 'happy') {
      ctx.beginPath(); ctx.moveTo(54, 71); ctx.quadraticCurveTo(64, 79, 74, 71); ctx.stroke();
    } else if (mood === 'angry') {
      ctx.strokeStyle = '#6e322a';
      ctx.beginPath(); ctx.moveTo(55, 74); ctx.quadraticCurveTo(64, 69, 73, 74); ctx.stroke();
    } else if (mood === 'embarrassed') {
      ctx.beginPath(); ctx.moveTo(58, 72); ctx.quadraticCurveTo(64, 70, 70, 73); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(55, 72); ctx.quadraticCurveTo(64, 74, 73, 71); ctx.stroke();
    }
  }

  // Signature kinetic sparks (Dennis electric, Nolan ember)
  if (meta.sparks && (mood === 'embarrassed' || mood === 'angry')) {
    ctx.fillStyle = meta.sparks;
    for (const [sx, sy, sr] of [[18, 28, 3.2], [108, 38, 3], [22, 82, 2.8], [104, 78, 3.2]]) {
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Subtle brass vignette border
  ctx.strokeStyle = 'rgba(38, 22, 12, 0.85)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 124, 124);
  ctx.strokeStyle = meta.rim;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(5, 5, 118, 118);

  return c;
}

export function buildPortraits() {
  const portraits = {};
  const moods = ['calm', 'happy', 'embarrassed', 'angry'];
  for (const key of Object.keys(CHARACTER_STYLES)) {
    portraits[key] = {};
    for (const mood of moods) {
      portraits[key][mood] = renderPortraitCanvas(key, mood).toDataURL('image/png');
    }
    portraits[key].neutral = portraits[key].calm;
    portraits[key].warm = portraits[key].happy;
    portraits[key].tense = portraits[key].angry;
    portraits[key].flustered = portraits[key].embarrassed;
  }
  return portraits;
}
