export type CharacterKey = 'pookie' | 'buubuu' | 'baby' | 'alfred' | 'aj' | 'po';
export type CharacterPose = 'idle' | 'flip' | 'peek' | 'left' | 'right';

export interface CharacterTheme {
  key: CharacterKey;
  name: string;
  pastelBg: string;
  accent: string;
  badgeBg: string;
  badgeText: string;
}

export const CHARACTER_THEMES: Record<CharacterKey, CharacterTheme> = {
  pookie: {
    key: 'pookie',
    name: 'Pookie',
    pastelBg: '#fbcfe8',
    accent: '#f472b6',
    badgeBg: 'rgba(244, 114, 182, 0.2)',
    badgeText: '#fbcfe8'
  },
  buubuu: {
    key: 'buubuu',
    name: 'Buu Buu',
    pastelBg: '#ddd6fe',
    accent: '#a78bfa',
    badgeBg: 'rgba(167, 139, 250, 0.2)',
    badgeText: '#ddd6fe'
  },
  baby: {
    key: 'baby',
    name: 'Baby',
    pastelBg: '#bae6fd',
    accent: '#38bdf8',
    badgeBg: 'rgba(56, 189, 248, 0.2)',
    badgeText: '#bae6fd'
  },
  alfred: {
    key: 'alfred',
    name: 'Alfred',
    pastelBg: '#fef08a',
    accent: '#facc15',
    badgeBg: 'rgba(250, 204, 21, 0.2)',
    badgeText: '#fef08a'
  },
  aj: {
    key: 'aj',
    name: 'AJ',
    pastelBg: '#fed7aa',
    accent: '#fb923c',
    badgeBg: 'rgba(251, 146, 60, 0.2)',
    badgeText: '#fed7aa'
  },
  po: {
    key: 'po',
    name: 'Po',
    pastelBg: '#bbf7d0',
    accent: '#4ade80',
    badgeBg: 'rgba(74, 222, 128, 0.2)',
    badgeText: '#bbf7d0'
  }
};

const COLOR_TO_CHARACTER: Record<string, CharacterKey> = {
  pink: 'pookie',
  magenta: 'pookie',
  red: 'pookie',
  purple: 'buubuu',
  grey: 'buubuu',
  gray: 'buubuu',
  blue: 'baby',
  navy: 'baby',
  yellow: 'alfred',
  brown: 'alfred',
  orange: 'aj',
  black: 'aj',
  green: 'po',
  teal: 'po'
};

export function getCharacterForPage(page: string): CharacterTheme {
  const colorWord = page.split(/[—–-]/)[0]?.trim().toLowerCase() ?? '';
  const charKey = COLOR_TO_CHARACTER[colorWord] ?? 'pookie';
  return CHARACTER_THEMES[charKey];
}

export function getCharacterPoseSrc(key: CharacterKey, pose: CharacterPose): string {
  return `/characters/${key}-${pose}.svg`;
}
