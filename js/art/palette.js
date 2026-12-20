// Unified Storytelling Master Palette:
// Underground Facility = cold desaturated slate-steel shadows + localized dramatic light cones
// Angel Grove Surface  = warm California sunlight, lush meadow greens, terracotta roofs, clear contrast

export const PALETTE = {
  // Unified UI timber, brass & parchment
  ink: '#1a120d',
  woodOutline: '#24140b',
  woodDeep: '#482a17',
  woodMid: '#7c4c28',
  woodLight: '#b37a46',
  woodHighlight: '#d9a86c',
  brassDark: '#8c6628',
  brassLight: '#e8c46b',
  parchmentLight: '#f8ecd0',
  parchmentMid: '#ead4a8',
  parchmentDark: '#c9aa74',

  // Facility cold oppressive slate & steel
  facVoid: '#0e1116',
  facSteelDeep: '#1d242e',
  facSteelMid: '#313c4a',
  facSteelLight: '#4e5d70',
  facSteelRim: '#7689a0',
  facSlateA: '#36404e',
  facSlateB: '#3e4959',
  facSlateGroove: '#252c36',
  facLabA: '#4d5f6e',
  facLabB: '#596d7e',
  facLabGroove: '#364450',
  facWoodDeep: '#3b2619',
  facWoodMid: '#593b26',
  facWoodWarm: '#7a5235',
  facStoneWarmA: '#7a6f62',
  facStoneWarmB: '#8c7f70',
  facStoneGroove: '#554c43',

  // Surface warm vibrant California Angel Grove
  agSkyTop: '#4e96d4',
  agSkyLow: '#8cc7ee',
  agGrassBase: '#5c9d49',
  agGrassShade: '#4a853a',
  agGrassLight: '#76b95c',
  agGrassTip: '#95cf6f',
  agSoilEdge: '#8b6b49',
  agCobbleBase: '#a89c87',
  agCobbleLight: '#c4b8a2',
  agCobbleShade: '#7a7060',
  agDojoWoodA: '#c48d4c',
  agDojoWoodB: '#b17c3e',
  agDojoWoodHi: '#dda864',
  agTatamiA: '#b8bd78',
  agTatamiB: '#a4aa65',
  agTatamiTrim: '#3e5435',
  agRoofRed: '#b34434',
  agRoofRedHi: '#d4624d',
  agStucco: '#efe0be',

  // Accents & light sources
  lightWarm: '#ffcf78',
  lightCyan: '#58deff',
  lightClinical: '#a6dcff',
  lightFire: '#ff8a3a',
  lightAlert: '#e04f4a',
  lightRune: '#9aa8e8'
};

/**
 * Compute ambient color temperature tint, shadow depth, lamp cone intensity, and HUD label
 */
export function getLightingState(lightingMode, hourFloat) {
  const h = ((hourFloat % 24) + 24) % 24;

  if (lightingMode === 'surface_sunlight') {
    if (h >= 5 && h < 7.5) {
      const t = (h - 5) / 2.5;
      return {
        tint: `rgba(255, 174, 102, ${(0.22 * (1 - t * 0.45)).toFixed(3)})`,
        darkness: 0.18 * (1 - t),
        lampAlpha: 0.45 * (1 - t),
        sunbeamAlpha: 0.25 + t * 0.2,
        label: '晨光'
      };
    }
    if (h >= 7.5 && h < 16.5) {
      return {
        tint: 'rgba(255, 244, 205, 0.06)',
        darkness: 0,
        lampAlpha: 0,
        sunbeamAlpha: 0.36,
        label: '晴昼'
      };
    }
    if (h >= 16.5 && h < 19.8) {
      const t = (h - 16.5) / 3.3;
      return {
        tint: `rgba(236, 122, 58, ${(0.12 + t * 0.22).toFixed(3)})`,
        darkness: t * 0.3,
        lampAlpha: 0.15 + t * 0.65,
        sunbeamAlpha: Math.max(0.08, 0.32 * (1 - t)),
        label: '金暮'
      };
    }
    return {
      tint: 'rgba(14, 24, 58, 0.50)',
      darkness: 0.48,
      lampAlpha: 0.92,
      sunbeamAlpha: 0,
      label: '夜幕'
    };
  }

  if (lightingMode === 'atrium_skylight') {
    if (h >= 6 && h < 9) {
      return {
        tint: 'rgba(170, 212, 245, 0.10)',
        darkness: 0.10,
        lampAlpha: 0.35,
        sunbeamAlpha: 0.30,
        label: '天光·晨'
      };
    }
    if (h >= 9 && h < 17.5) {
      return {
        tint: 'rgba(220, 234, 246, 0.06)',
        darkness: 0.05,
        lampAlpha: 0.25,
        sunbeamAlpha: 0.42,
        label: '天光·昼'
      };
    }
    if (h >= 17.5 && h < 21.5) {
      return {
        tint: 'rgba(218, 152, 82, 0.15)',
        darkness: 0.18,
        lampAlpha: 0.62,
        sunbeamAlpha: 0.24,
        label: '天光·暮'
      };
    }
    return {
      tint: 'rgba(10, 18, 36, 0.48)',
      darkness: 0.44,
      lampAlpha: 0.88,
      sunbeamAlpha: 0.12,
      label: '天光·夜值'
    };
  }

  if (lightingMode === 'facility_warm') {
    const night = h < 6 || h >= 22;
    return {
      tint: night ? 'rgba(12, 16, 28, 0.44)' : 'rgba(26, 32, 46, 0.16)',
      darkness: night ? 0.40 : 0.16,
      lampAlpha: night ? 0.92 : 0.68,
      sunbeamAlpha: 0,
      label: night ? '低照度·夜' : '地下暖灯'
    };
  }

  if (lightingMode === 'facility_ops') {
    const night = h < 6 || h >= 22;
    return {
      tint: night ? 'rgba(10, 18, 32, 0.46)' : 'rgba(20, 34, 52, 0.20)',
      darkness: night ? 0.42 : 0.20,
      lampAlpha: night ? 0.88 : 0.60,
      sunbeamAlpha: 0,
      label: night ? '值夜冷屏' : '战略冷光'
    };
  }

  if (lightingMode === 'facility_study') {
    const night = h < 6 || h >= 22;
    return {
      tint: night ? 'rgba(14, 10, 14, 0.46)' : 'rgba(26, 18, 16, 0.24)',
      darkness: night ? 0.44 : 0.24,
      lampAlpha: night ? 0.96 : 0.82,
      sunbeamAlpha: 0,
      label: night ? '深层暗灯' : '书房暖光'
    };
  }

  if (lightingMode === 'facility_containment') {
    // Containment Layer: distinctly one full shade colder and starker than Living Layer
    const night = h < 6 || h >= 22;
    return {
      tint: night ? 'rgba(8, 16, 32, 0.50)' : 'rgba(14, 28, 48, 0.26)',
      darkness: night ? 0.48 : 0.26,
      lampAlpha: night ? 0.88 : 0.64,
      sunbeamAlpha: 0,
      label: night ? '深冷夜巡' : '压抑冷顶光'
    };
  }

  // facility_clinical (Lab / Collection Bay / Airlock — surgical steel-blue cold light)
  const night = h < 6 || h >= 22;
  return {
    tint: night ? 'rgba(8, 20, 36, 0.48)' : 'rgba(14, 34, 56, 0.24)',
    darkness: night ? 0.46 : 0.24,
    lampAlpha: night ? 0.90 : 0.66,
    sunbeamAlpha: 0,
    label: night ? '低温冷舱' : '临床冷光'
  };
}
