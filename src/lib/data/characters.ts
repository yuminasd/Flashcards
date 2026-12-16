export type CharacterKey =
  | 'pookie'
  | 'buubuu'
  | 'baby'
  | 'alfred'
  | 'aj'
  | 'po'
  | 'bomo'
  | 'daniel'
  | 'foopy'
  | 'gamgam'
  | 'dddd'
  | 'shwek'
  | 'oink';
export type CharacterPose = 'idle' | 'flip' | 'peek' | 'left' | 'right';

export interface ColorTheme {
  colourName: string;
  character: CharacterKey | null;
  characterName: string | null;
  pastelBg: string;
  accent: string;
  circleColor: string;
  badgeBg: string;
  badgeText: string;
}

const THEMES_BY_COLOR: Record<string, ColorTheme> = {
  pink: {
    colourName: 'Pink',
    character: 'pookie',
    characterName: 'Pookie',
    pastelBg: '#fbcfe8',
    accent: '#f472b6',
    circleColor: '#db2777',
    badgeBg: 'rgba(244, 114, 182, 0.2)',
    badgeText: '#fbcfe8'
  },
  violet: {
    colourName: 'Violet',
    character: 'buubuu',
    characterName: 'Buu Buu',
    pastelBg: '#ddd6fe',
    accent: '#a78bfa',
    circleColor: '#7c3aed',
    badgeBg: 'rgba(167, 139, 250, 0.2)',
    badgeText: '#ddd6fe'
  },
  purple: {
    colourName: 'Purple',
    character: 'buubuu',
    characterName: 'Buu Buu',
    pastelBg: '#ddd6fe',
    accent: '#a78bfa',
    circleColor: '#7c3aed',
    badgeBg: 'rgba(167, 139, 250, 0.2)',
    badgeText: '#ddd6fe'
  },
  sky: {
    colourName: 'Sky',
    character: 'baby',
    characterName: 'Baby',
    pastelBg: '#bae6fd',
    accent: '#38bdf8',
    circleColor: '#0284c7',
    badgeBg: 'rgba(56, 189, 248, 0.2)',
    badgeText: '#bae6fd'
  },
  yellow: {
    colourName: 'Yellow',
    character: 'alfred',
    characterName: 'Alfred',
    pastelBg: '#fef08a',
    accent: '#facc15',
    circleColor: '#ca8a04',
    badgeBg: 'rgba(250, 204, 21, 0.2)',
    badgeText: '#fef08a'
  },
  orange: {
    colourName: 'Orange',
    character: 'aj',
    characterName: 'AJ',
    pastelBg: '#fed7aa',
    accent: '#fb923c',
    circleColor: '#ea580c',
    badgeBg: 'rgba(251, 146, 60, 0.2)',
    badgeText: '#fed7aa'
  },
  green: {
    colourName: 'Green',
    character: 'po',
    characterName: 'Po',
    pastelBg: '#bbf7d0',
    accent: '#4ade80',
    circleColor: '#16a34a',
    badgeBg: 'rgba(74, 222, 128, 0.2)',
    badgeText: '#bbf7d0'
  },
  red: {
    colourName: 'Red',
    character: 'bomo',
    characterName: 'Bomo',
    pastelBg: '#fecaca',
    accent: '#f87171',
    circleColor: '#dc2626',
    badgeBg: 'rgba(248, 113, 113, 0.2)',
    badgeText: '#fecaca'
  },
  blue: {
    colourName: 'Blue',
    character: 'daniel',
    characterName: 'Daniel',
    pastelBg: '#bfdbfe',
    accent: '#60a5fa',
    circleColor: '#2563eb',
    badgeBg: 'rgba(96, 165, 250, 0.2)',
    badgeText: '#bfdbfe'
  },
  teal: {
    colourName: 'Teal',
    character: 'gamgam',
    characterName: 'Gam Gam',
    pastelBg: '#99f6e4',
    accent: '#2dd4bf',
    circleColor: '#0d9488',
    badgeBg: 'rgba(45, 212, 191, 0.2)',
    badgeText: '#99f6e4'
  },
  black: {
    colourName: 'Black',
    character: 'dddd',
    characterName: 'DDDDDDDDDDD',
    pastelBg: '#e7e5e4',
    accent: '#a8a29e',
    circleColor: '#1c1917',
    badgeBg: 'rgba(168, 162, 158, 0.22)',
    badgeText: '#e7e5e4'
  },
  fuchsia: {
    colourName: 'Fuchsia',
    character: 'foopy',
    characterName: 'Foopy',
    pastelBg: '#f5d0fe',
    accent: '#e879f9',
    circleColor: '#c026d3',
    badgeBg: 'rgba(232, 121, 249, 0.2)',
    badgeText: '#f5d0fe'
  },
  lime: {
    colourName: 'Lime',
    character: 'shwek',
    characterName: 'Shwek',
    pastelBg: '#d9f99d',
    accent: '#a3e635',
    circleColor: '#65a30d',
    badgeBg: 'rgba(163, 230, 53, 0.2)',
    badgeText: '#d9f99d'
  },
  brown: {
    colourName: 'Brown',
    character: 'oink',
    characterName: 'Oink',
    pastelBg: '#f2d8be',
    accent: '#d97706',
    circleColor: '#78350f',
    badgeBg: 'rgba(217, 119, 6, 0.2)',
    badgeText: '#fde68a'
  },
  gray: {
    colourName: 'Gray',
    character: null,
    characterName: null,
    pastelBg: '#e4e4e7',
    accent: '#9ca3af',
    circleColor: '#52525b',
    badgeBg: 'rgba(156, 163, 175, 0.22)',
    badgeText: '#e4e4e7'
  },
  indigo: {
    colourName: 'Indigo',
    character: null,
    characterName: null,
    pastelBg: '#e0e7ff',
    accent: '#818cf8',
    circleColor: '#4338ca',
    badgeBg: 'rgba(129, 140, 248, 0.22)',
    badgeText: '#e0e7ff'
  },
  white: {
    colourName: 'White',
    character: null,
    characterName: null,
    pastelBg: '#cbd5e1',
    accent: '#f8fafc',
    circleColor: '#ffffff',
    badgeBg: 'rgba(248, 250, 252, 0.2)',
    badgeText: '#f8fafc'
  }
};

export function getThemeForColour(colourOrPage: string): ColorTheme {
  const colorWord = colourOrPage.split(/[—–-]/)[0]?.trim().toLowerCase() ?? '';
  const normalized = colorWord === 'grey' ? 'gray' : colorWord;
  return THEMES_BY_COLOR[normalized] ?? THEMES_BY_COLOR.pink;
}

export function getCharacterPoseSrc(key: CharacterKey, pose: CharacterPose): string {
  return `/characters/${key}-${pose}.svg`;
}


