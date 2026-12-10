export type CharacterKey = 'pookie' | 'buubuu' | 'baby' | 'alfred' | 'aj' | 'po';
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
  blue: {
    colourName: 'Blue',
    character: 'baby',
    characterName: 'Baby',
    pastelBg: '#bae6fd',
    accent: '#38bdf8',
    circleColor: '#0284c7',
    badgeBg: 'rgba(56, 189, 248, 0.2)',
    badgeText: '#bae6fd'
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
  red: {
    colourName: 'Red',
    character: null,
    characterName: null,
    pastelBg: '#fecaca',
    accent: '#f87171',
    circleColor: '#dc2626',
    badgeBg: 'rgba(248, 113, 113, 0.2)',
    badgeText: '#fecaca'
  },
  navy: {
    colourName: 'Navy',
    character: null,
    characterName: null,
    pastelBg: '#dbeafe',
    accent: '#60a5fa',
    circleColor: '#1e3a8a',
    badgeBg: 'rgba(96, 165, 250, 0.2)',
    badgeText: '#dbeafe'
  },
  brown: {
    colourName: 'Brown',
    character: null,
    characterName: null,
    pastelBg: '#efe2d3',
    accent: '#d97706',
    circleColor: '#78350f',
    badgeBg: 'rgba(217, 119, 6, 0.2)',
    badgeText: '#fde68a'
  },
  teal: {
    colourName: 'Teal',
    character: null,
    characterName: null,
    pastelBg: '#ccfbf1',
    accent: '#2dd4bf',
    circleColor: '#0d9488',
    badgeBg: 'rgba(45, 212, 191, 0.2)',
    badgeText: '#ccfbf1'
  },
  grey: {
    colourName: 'Grey',
    character: null,
    characterName: null,
    pastelBg: '#e4e4e7',
    accent: '#a1a1aa',
    circleColor: '#52525b',
    badgeBg: 'rgba(161, 161, 170, 0.22)',
    badgeText: '#e4e4e7'
  },
  magenta: {
    colourName: 'Magenta',
    character: null,
    characterName: null,
    pastelBg: '#fae8ff',
    accent: '#e879f9',
    circleColor: '#c026d3',
    badgeBg: 'rgba(232, 121, 249, 0.2)',
    badgeText: '#fae8ff'
  },
  black: {
    colourName: 'Black',
    character: null,
    characterName: null,
    pastelBg: '#e7e5e4',
    accent: '#a8a29e',
    circleColor: '#1c1917',
    badgeBg: 'rgba(168, 162, 158, 0.22)',
    badgeText: '#e7e5e4'
  }
};

export function getThemeForColour(colourOrPage: string): ColorTheme {
  const colorWord = colourOrPage.split(/[—–-]/)[0]?.trim().toLowerCase() ?? '';
  const normalized = colorWord === 'gray' ? 'grey' : colorWord;
  return THEMES_BY_COLOR[normalized] ?? THEMES_BY_COLOR.pink;
}

export function getCharacterPoseSrc(key: CharacterKey, pose: CharacterPose): string {
  return `/characters/${key}-${pose}.svg`;
}

