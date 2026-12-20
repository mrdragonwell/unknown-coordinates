// Unified Crisp 32x32 Pixel-Art Character Portraits (rendered on integer grid, upscaled x4 to 128x128 PNG)
// Clean hard edges, distinct pixel grain, unmistakable silhouettes at 18px map chip & 72px dialogue box,
// 4 clearly differentiated moods: calm (平静) | happy (开心) | embarrassed (羞耻) | angry (愤怒)

import { CHARACTER_STYLES } from './sprites.js';

const GRID = 32;
const SCALE = 4; // 32 * 4 = 128x128 crisp integer-scaled PNG
const OUT = '#15100d';

const PORTRAIT_META = {
  justin_molong: { bg: '#151c27', bg2: '#27344a', rim: '#6f87ab', eye: '#bfd3eb', mouth: '#4e5d73', spark: '#9bb8db' },
  justin_surface: { bg: '#213c54', bg2: '#396182', rim: '#88b9db', eye: '#422718', mouth: '#9e6450' },
  justin_dojo: { bg: '#5a3f22', bg2: '#8a643b', rim: '#e0b775', eye: '#422718', mouth: '#9e6450' },
  jason: { bg: '#521e1e', bg2: '#803230', rim: '#d96b64', eye: '#4c2e1c', mouth: '#a65e4c' },
  leon: { bg: '#1c222c', bg2: '#323c4c', rim: '#70829c', eye: '#1a1818', mouth: '#8c5a49', browScar: true },
  marco: { bg: '#382236', bg2: '#5e3b5c', rim: '#b882ad', eye: '#694e2c', mouth: '#ad6557' },
  dennis: { bg: '#16384c', bg2: '#296080', rim: '#68dcff', eye: '#242020', mouth: '#b36f5e', sparks: '#62e5ff' },
  joe: { bg: '#1f303c', bg2: '#375266', rim: '#82a7bf', eye: '#201d1c', mouth: '#9c6452' },
  felix: { bg: '#294226', bg2: '#466e41', rim: '#92c484', eye: '#34613b', mouth: '#ba735c', freckles: true },
  ethan: { bg: '#243c5c', bg2: '#3e6291', rim: '#8cb8e6', eye: '#4584bd', mouth: '#b57462' },
  nolan: { bg: '#4a281d', bg2: '#754132', rim: '#db8c58', eye: '#544028', mouth: '#a86958', sparks: '#ff963d' }
};

export const MOOD_LABELS = {
  calm: '平静',
  happy: '开心',
  embarrassed: '羞耻',
  angry: '愤怒'
};

function makePx(ctx) {
  return (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x) * SCALE, Math.floor(y) * SCALE, Math.floor(w) * SCALE, Math.floor(h) * SCALE);
  };
}

function drawBackdrop(px, meta, mood) {
  px(0, 0, GRID, GRID, meta.bg);
  // Crisp stepped pixel studio vignette + subtle checkerboard dither corners
  px(2, 2, 28, 28, meta.bg2);
  px(4, 3, 24, 24, meta.bg2);
  px(2, 2, 1, 1, meta.bg);
  px(29, 2, 1, 1, meta.bg);
  px(2, 29, 1, 1, meta.bg);
  px(29, 29, 1, 1, meta.bg);
  for (let y = 3; y < 29; y += 2) {
    px(2, y, 1, 1, meta.bg);
    px(29, y + 1, 1, 1, meta.bg);
  }
  // Upper-left pixel light band
  px(4, 3, 10, 1, 'rgba(255,255,255,0.08)');
  px(3, 4, 6, 1, 'rgba(255,255,255,0.06)');

  // Mood-tinted backdrop accent
  if (mood === 'angry') {
    px(2, 2, 28, 2, 'rgba(218, 52, 48, 0.35)');
    px(2, 2, 2, 26, 'rgba(218, 52, 48, 0.25)');
    px(28, 2, 2, 26, 'rgba(218, 52, 48, 0.25)');
  } else if (mood === 'embarrassed') {
    px(2, 2, 28, 2, 'rgba(240, 112, 134, 0.26)');
    px(2, 2, 2, 26, 'rgba(240, 112, 134, 0.16)');
    px(28, 2, 2, 26, 'rgba(240, 112, 134, 0.16)');
  } else if (mood === 'happy') {
    px(4, 3, 24, 3, 'rgba(255, 226, 146, 0.16)');
  }
}

function drawShoulders(px, key, style) {
  const isBroad = style.broad >= 3;
  const x0 = isBroad ? 2 : 4;
  const w = isBroad ? 28 : 24;

  // Outline shoulder block
  px(x0, 24, w, 8, OUT);
  px(x0 + 2, 23, w - 4, 9, OUT);

  // Base torso fill + left/right shade bands
  px(x0 + 1, 25, w - 2, 7, style.top);
  px(x0 + 3, 24, w - 6, 8, style.top);
  px(x0 + 1, 25, 2, 7, style.topShade);
  px(x0 + w - 3, 25, 2, 7, style.topShade);
  // Crisp shoulder highlight line for legibility in dark UI/maps
  if (style.rim) {
    px(x0 + 3, 24, 5, 1, style.rim);
    px(x0 + w - 8, 24, 5, 1, style.rim);
  }

  // Neck
  if (style.isMasked) {
    px(12, 21, 8, 4, OUT);
    px(13, 21, 6, 4, '#1b222e');
    px(13, 21, 1, 4, '#39465c');
  } else {
    px(12, 21, 8, 5, OUT);
    px(13, 21, 6, 5, style.skinShade);
    px(14, 22, 4, 4, style.skin);
  }

  // Character-specific outfit collar details
  if (key === 'justin_molong') {
    // High stand-collar coat + dark placket + brass buttons
    px(11, 23, 2, 3, style.topAccent);
    px(19, 23, 2, 3, style.topAccent);
    px(15, 25, 2, 7, '#11151d');
    px(13, 27, 1, 1, '#b8cae0');
    px(18, 27, 1, 1, '#b8cae0');
  } else if (style.suit) {
    // Justin tailored navy suit, white V-shirt, crimson silk tie, pocket square
    px(12, 24, 8, 8, style.topAccent);
    px(11, 24, 2, 5, style.lapel);
    px(19, 24, 2, 5, style.lapel);
    px(13, 28, 2, 4, style.lapel);
    px(17, 28, 2, 4, style.lapel);
    px(15, 25, 2, 7, style.tie);
    px(15, 25, 2, 1, '#e6555a');
    px(21, 27, 3, 1, style.pocketSq);
  } else if (style.isDojoGi) {
    // White dojo gi crossed lapels
    px(13, 24, 6, 3, style.skin);
    px(11, 24, 2, 3, '#c7bfb0');
    px(12, 26, 2, 3, '#c7bfb0');
    px(13, 28, 2, 4, '#c7bfb0');
    px(19, 24, 2, 3, '#c7bfb0');
    px(18, 26, 2, 3, '#c7bfb0');
    px(16, 28, 2, 4, '#b0a796');
  } else if (style.openCollar) {
    // Marco Italian plum suit + open extra collar button
    px(12, 24, 8, 8, style.topAccent);
    px(13, 24, 6, 5, style.skin);
    px(14, 28, 4, 1, style.skinShade);
    px(10, 24, 3, 6, style.lapel);
    px(19, 24, 3, 6, style.lapel);
    px(21, 27, 2, 1, style.pocketSq);
  } else if (style.vest) {
    // Leon tactical vest + straps + cyan keycard badge
    px(7, 24, 18, 8, style.topAccent);
    px(15, 24, 2, 8, style.topShade);
    px(9, 24, 2, 3, '#63738a');
    px(21, 24, 2, 3, '#63738a');
    px(8, 28, 5, 3, '#252c38');
    px(19, 28, 5, 3, '#252c38');
    px(20, 25, 3, 2, '#e8f1f8');
    px(20, 25, 3, 1, style.keycard);
  } else if (style.athletic) {
    // Jason red athletic top + white chest stripe & collar V
    px(13, 24, 6, 2, style.topAccent);
    px(6, 27, 20, 2, style.topAccent);
    px(15, 25, 2, 7, style.topShade);
    px(15, 27, 2, 2, '#e8dfd1');
  } else if (style.jersey18) {
    // Ethan crisp white baseball uniform + red trim + red placket
    px(13, 24, 6, 1, style.topAccent);
    px(15, 24, 2, 8, style.topAccent);
    px(9, 27, 14, 2, style.topAccent);
    px(15, 27, 2, 2, '#ffffff');
    px(11, 29, 3, 1, style.topAccent);
    px(18, 29, 3, 1, style.topAccent);
  } else if (style.plaid) {
    // Nolan warm terracotta flannel plaid checks
    px(8, 24, 2, 8, style.topAccent);
    px(22, 24, 2, 8, style.topAccent);
    px(6, 27, 20, 1, style.topAccent);
    px(6, 30, 20, 1, style.topAccent);
    px(11, 24, 1, 8, '#3d1f18');
    px(15, 24, 2, 8, '#3d1f18');
    px(20, 24, 1, 8, '#3d1f18');
  } else if (key === 'dennis') {
    // Dennis slate-blue hoodie + crimson chest stripe + white drawstrings
    px(6, 26, 20, 3, style.topAccent);
    px(13, 24, 1, 5, '#f5f8fc');
    px(18, 24, 1, 5, '#f5f8fc');
    px(15, 25, 2, 7, '#203854');
  } else if (key === 'felix') {
    // Felix olive hoodie + amber drawstrings + coral over-ear headphones
    px(13, 24, 1, 4, style.topAccent);
    px(18, 24, 1, 4, style.topAccent);
    px(12, 29, 8, 3, style.topShade);
    // Coral headphones resting on neck/shoulders
    px(7, 23, 4, 6, OUT);
    px(21, 23, 4, 6, OUT);
    px(8, 24, 2, 4, style.headphones);
    px(22, 24, 2, 4, style.headphones);
    px(8, 24, 1, 2, '#ffa494');
    px(22, 24, 1, 2, '#ffa494');
    px(11, 26, 10, 1, '#262b33');
  } else {
    // Joe crisp rolled steel-blue dress shirt
    px(12, 24, 8, 2, style.topShade);
    px(13, 24, 6, 3, style.skin);
    px(15, 26, 2, 6, style.topShade);
    px(15, 27, 1, 1, '#d9e3f0');
    px(15, 30, 1, 1, '#d9e3f0');
  }

  // Suppressor collar for Dennis (cyan) & Ethan (rune violet)
  if (style.collarGlow) {
    px(10, 22, 12, 3, OUT);
    px(11, 23, 10, 1, '#242d3b');
    px(13, 23, 6, 1, style.collarGlow);
  }
}

function drawMolongMask(px, style, meta, mood) {
  // Hair top sweeping over mask
  px(8, 4, 16, 4, OUT);
  px(9, 5, 14, 3, style.hair);
  px(11, 5, 8, 1, style.hairHi);

  // Full-face matte black mask silhouette
  px(8, 7, 16, 13, OUT);
  px(10, 20, 12, 2, OUT);
  px(12, 22, 8, 1, OUT);
  px(9, 8, 14, 11, style.mask);
  px(11, 19, 10, 2, style.mask);
  px(13, 21, 6, 1, '#10141c');

  // Bevel highlight on left side of mask + central vertical dragon ridge
  px(9, 9, 2, 9, style.maskHi);
  px(10, 8, 4, 1, style.maskHi);

  const etch = mood === 'angry' ? '#ff645a'
    : mood === 'happy' ? '#f7d882'
    : mood === 'embarrassed' ? '#a7bdff'
    : '#d6e6f7';

  // Vertical dragon ridge line
  px(15, 8, 2, 11, '#39475e');
  px(15, 9, 1, 9, mood === 'angry' ? '#ff7c73' : '#89a2c7');

  // Carved eye slits & mood shift
  const slitY = mood === 'angry' ? 13 : 12;
  const pShift = mood === 'embarrassed' ? 1 : 0;
  px(10, slitY, 4, 1, etch);
  px(11 + pShift, slitY + 1, 3, 1, mood === 'angry' ? '#ff3f38' : etch);
  px(18, slitY, 4, 1, etch);
  px(18 + pShift, slitY + 1, 3, 1, mood === 'angry' ? '#ff3f38' : etch);
  if (mood === 'happy') {
    // Subtle upturned dragon gleam
    px(10, slitY + 1, 1, 1, etch);
    px(21, slitY + 1, 1, 1, etch);
  }
  if (mood === 'angry') {
    px(10, slitY - 1, 2, 1, etch);
    px(20, slitY - 1, 2, 1, etch);
  }

  // Coiled engraved dragon cheek lines
  px(11, 16, 2, 1, etch);
  px(19, 16, 2, 1, etch);
  px(13, 17, 6, 1, etch);
  px(12, 18, 1, 1, 'rgba(191,211,235,0.6)');
  px(19, 18, 1, 1, 'rgba(191,211,235,0.6)');

  // Embarrassed subtle tension/sweat pixel
  if (mood === 'embarrassed') {
    px(23, 9, 1, 2, '#9bd6ff');
    px(23, 11, 1, 1, '#e8f7ff');
  }
}

function drawPixelHair(px, style) {
  const h = style.hair;
  const hi = style.hairHi;

  if (style.hairStyle === 'buzzcut') {
    px(9, 5, 14, 3, OUT);
    px(8, 7, 16, 4, OUT);
    px(10, 6, 12, 3, h);
    px(9, 8, 14, 2, h);
    px(12, 6, 6, 1, hi);
    return;
  }

  if (style.hairStyle === 'curly') {
    // Felix fluffy curly tufts
    px(8, 4, 16, 5, OUT);
    px(6, 7, 20, 6, OUT);
    px(8, 5, 16, 5, h);
    px(7, 8, 18, 4, h);
    px(9, 4, 3, 2, h);
    px(14, 3, 4, 2, h);
    px(19, 4, 3, 2, h);
    px(10, 5, 3, 1, hi);
    px(16, 5, 3, 1, hi);
    px(8, 9, 2, 1, hi);
    return;
  }

  if (style.hairStyle === 'waves') {
    // Marco Venetian swept waves
    px(7, 4, 18, 5, OUT);
    px(6, 7, 20, 5, OUT);
    px(8, 5, 16, 5, h);
    px(7, 8, 18, 3, h);
    px(16, 4, 5, 2, h);
    px(10, 6, 8, 1, hi);
    px(17, 5, 3, 1, hi);
    px(8, 10, 2, 2, h);
    px(22, 10, 2, 2, h);
    return;
  }

  if (style.hairStyle === 'messy') {
    // Nolan messy cowlick academic hair
    px(7, 5, 18, 6, OUT);
    px(10, 3, 3, 3, OUT);
    px(16, 2, 3, 3, OUT);
    px(8, 6, 16, 4, h);
    px(11, 4, 2, 2, h);
    px(17, 3, 2, 3, h);
    px(7, 8, 2, 3, h);
    px(23, 8, 2, 3, h);
    px(9, 9, 3, 2, h);
    px(14, 8, 2, 3, h);
    px(19, 9, 3, 2, h);
    px(11, 6, 5, 1, hi);
    px(18, 6, 3, 1, hi);
    return;
  }

  // Sidepart / neat_part / short_textured / short_blond / layered_street
  px(8, 4, 16, 5, OUT);
  px(7, 7, 18, 5, OUT);
  px(9, 5, 14, 5, h);
  px(8, 8, 16, 3, h);
  px(10, 9, 3, 2, h);
  px(15, 9, 2, 2, h);
  px(19, 9, 3, 2, h);
  if (style.hairStyle === 'sidepart' || style.hairStyle === 'neat_part') {
    px(10, 6, 10, 1, hi);
    px(11, 5, 1, 2, OUT); // subtle crisp part line
  } else {
    px(11, 6, 7, 1, hi);
    px(19, 7, 2, 1, hi);
  }

  // Dennis iconic silver-cyan streak on his left forehead (viewer right!)
  if (style.hairStreak) {
    px(18, 6, 4, 2, style.hairStreak);
    px(19, 8, 3, 4, style.hairStreak);
    px(20, 12, 2, 2, style.hairStreak);
    px(19, 7, 2, 1, '#c9f6ff');
  }
}

function renderPortraitCanvas(spriteKey, mood = 'calm') {
  const style = CHARACTER_STYLES[spriteKey] || CHARACTER_STYLES.justin_molong;
  const meta = PORTRAIT_META[spriteKey] || PORTRAIT_META.justin_molong;
  const c = document.createElement('canvas');
  c.width = GRID * SCALE;
  c.height = GRID * SCALE;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const px = makePx(ctx);

  drawBackdrop(px, meta, mood);
  drawShoulders(px, spriteKey, style);

  if (style.isMasked) {
    drawMolongMask(px, style, meta, mood);
  } else {
    // Ears
    px(6, 14, 2, 4, OUT);
    px(24, 14, 2, 4, OUT);
    px(7, 15, 1, 2, style.skinShade);
    px(24, 15, 1, 2, style.skinShade);

    // Sculpted face silhouette with jaw variation
    const wideJaw = style.jaw === 'square';
    px(8, 7, 16, 13, OUT);
    px(wideJaw ? 9 : 10, 20, wideJaw ? 14 : 12, 2, OUT);
    px(12, 22, 8, 1, OUT);

    px(9, 8, 14, 12, style.skin);
    px(wideJaw ? 10 : 11, 20, wideJaw ? 12 : 10, 1, style.skin);
    px(13, 21, 6, 1, style.skinShade);

    // Crisp cel-shaded cheek & chin shadows
    px(9, 10, 1, 9, style.skinShade);
    px(22, 10, 1, 9, style.skinShade);
    px(11, 19, 10, 1, style.skinShade);
    // Nose bridge pixel
    px(15, 15, 1, 2, style.skinShade);
    px(16, 16, 1, 1, style.skinShade);

    // Hair
    drawPixelHair(px, style);

    // Ethan crisp white baseball cap with bold red brim
    if (style.cap) {
      px(7, 3, 18, 6, OUT);
      px(8, 4, 16, 4, style.cap);
      px(14, 3, 4, 1, style.capBrim);
      px(15, 5, 2, 2, style.capBrim); // red cap emblem
      px(6, 8, 20, 2, OUT);
      px(7, 8, 18, 1, style.capBrim);
      px(8, 9, 16, 1, style.capBrim);
      px(9, 5, 4, 1, '#ffffff');
    }

    // --- MOOD-DRIVEN EYEBROWS ---
    const browCol = style.hair;
    const byOff = style.glasses ? -1 : 0; // lift brows 1px cleanly above glasses frame
    if (mood === 'angry') {
      px(10, 11 + byOff, 2, 1, browCol); px(12, 12 + byOff, 2, 1, browCol);
      px(20, 11 + byOff, 2, 1, browCol); px(18, 12 + byOff, 2, 1, browCol);
    } else if (mood === 'embarrassed') {
      px(10, 12 + byOff, 2, 1, browCol); px(12, 11 + byOff, 2, 1, browCol);
      px(20, 12 + byOff, 2, 1, browCol); px(18, 11 + byOff, 2, 1, browCol);
    } else if (mood === 'happy') {
      px(10, 11 + byOff, 4, 1, browCol); px(11, 10 + byOff, 2, 1, browCol);
      px(18, 11 + byOff, 4, 1, browCol); px(19, 10 + byOff, 2, 1, browCol);
    } else {
      px(10, 12 + byOff, 4, 1, browCol);
      px(18, 12 + byOff, 4, 1, browCol);
    }

    // Leon left brow tail scar (viewer right)
    if (meta.browScar) {
      px(21, 11, 1, 2, '#f7e0c8');
    }

    // --- EXPRESSIVE PIXEL EYES ---
    const pShift = mood === 'embarrassed' ? 1 : 0;
    const ey = 13;
    const eyeH = mood === 'angry' ? 2 : 3;
    for (const ex of [10, 18]) {
      px(ex, ey, 4, eyeH, '#ffffff');
      px(ex + 1 + pShift, ey, 2, eyeH, meta.eye);
      px(ex + 1 + pShift, ey + (eyeH === 3 ? 1 : 0), 1, 1, '#0d0908');
      px(ex + pShift, ey, 1, 1, '#ffffff'); // catchlight
      // Upper lash bar
      px(ex, ey - 1, 4, 1, OUT);
      if (mood === 'happy') {
        px(ex + 2, ey + 2, 1, 1, '#ffffff');
      }
    }

    // Crisp pixel glasses (Justin rect dark, Jason rect dark, Nolan sharp silver-steel wire)
    if (style.glasses) {
      const g = spriteKey === 'nolan' ? '#6d7f94' : style.glasses;
      const gHi = spriteKey === 'nolan' ? '#d4e4f5' : null;
      const lensTint = 'rgba(195, 236, 255, 0.25)';
      // Left lens
      px(9, 12, 6, 1, g);
      px(9, 16, 6, 1, g);
      px(9, 12, 1, 5, g);
      px(14, 12, 1, 5, g);
      px(10, 13, 4, 3, lensTint);
      px(10, 13, 1, 1, 'rgba(255,255,255,0.75)');
      // Bridge
      px(15, 13, 2, 1, g);
      // Right lens
      px(17, 12, 6, 1, g);
      px(17, 16, 6, 1, g);
      px(17, 12, 1, 5, g);
      px(22, 12, 1, 5, g);
      px(18, 13, 4, 3, lensTint);
      px(18, 13, 1, 1, 'rgba(255,255,255,0.75)');
      if (gHi) {
        px(10, 12, 2, 1, gHi);
        px(18, 12, 2, 1, gHi);
      }
    }

    // Embarrassed blush + sweat drop
    if (mood === 'embarrassed') {
      px(10, 17, 3, 2, '#f0788a');
      px(19, 17, 3, 2, '#f0788a');
      px(11, 17, 1, 1, '#ffa6b3');
      px(20, 17, 1, 1, '#ffa6b3');
      px(23, 9, 1, 2, '#8ed3ff');
      px(23, 11, 1, 1, '#e6f7ff');
    }

    // Felix nose-bridge freckles
    if (meta.freckles) {
      px(11, 17, 1, 1, '#b57452');
      px(13, 17, 1, 1, '#b57452');
      px(18, 17, 1, 1, '#b57452');
      px(20, 17, 1, 1, '#b57452');
    }

    // --- EXPRESSIVE PIXEL MOUTH ---
    if (mood === 'happy') {
      px(14, 19, 4, 1, '#fff8f0');
      px(13, 18, 1, 1, meta.mouth);
      px(18, 18, 1, 1, meta.mouth);
      px(14, 20, 4, 1, meta.mouth);
    } else if (mood === 'angry') {
      px(14, 18, 4, 1, '#6e2d26');
      px(13, 19, 1, 1, '#6e2d26');
      px(18, 19, 1, 1, '#6e2d26');
    } else if (mood === 'embarrassed') {
      px(14, 19, 1, 1, meta.mouth);
      px(15, 18, 2, 1, meta.mouth);
      px(17, 19, 1, 1, meta.mouth);
    } else {
      // Calm (Marco gets subtle charming pixel smirk)
      px(14, 19, 4, 1, meta.mouth);
      if (spriteKey === 'marco' || spriteKey === 'felix') {
        px(18, 18, 1, 1, meta.mouth);
      }
    }
  }

  // Character signature sparks (Dennis cyan bio-arcs / Nolan orange embers)
  if (meta.sparks && (mood === 'embarrassed' || mood === 'angry')) {
    px(4, 6, 1, 2, meta.sparks);
    px(3, 7, 3, 1, '#fff5db');
    px(26, 9, 1, 2, meta.sparks);
    px(25, 10, 3, 1, '#fff5db');
    px(5, 20, 2, 1, meta.sparks);
    px(25, 21, 1, 2, meta.sparks);
  }

  // Crisp pixel frame (outer dark ink + inner themed brass/metal rim)
  px(0, 0, GRID, 1, OUT);
  px(0, GRID - 1, GRID, 1, OUT);
  px(0, 0, 1, GRID, OUT);
  px(GRID - 1, 0, 1, GRID, OUT);
  px(1, 1, GRID - 2, 1, meta.rim);
  px(1, GRID - 2, GRID - 2, 1, meta.rim);
  px(1, 1, 1, GRID - 2, meta.rim);
  px(GRID - 2, 1, 1, GRID - 2, meta.rim);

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
