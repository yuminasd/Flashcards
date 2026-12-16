export interface ColourLegendItem {
  colour: string;
  topic: string;
}

export interface Flashcard {
  id: number;
  chapter: string;
  page: string;
  colour: string;
  standard: string;
  question: string;
  answer: string;
  isBonus: boolean;
}

