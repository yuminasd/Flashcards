import type { ColourLegendItem, Flashcard } from '$lib/types/flashcard';

export interface ParsedFlashcardsData {
  legend: ColourLegendItem[];
  cards: Flashcard[];
}

export interface BulletItem {
  text: string;
  isEntry: boolean;
  subItems: { text: string; orderedIndex?: number }[];
}

export type AnswerBlock =
  | { type: 'subheader'; title: string; note?: string }
  | { type: 'formula'; text: string }
  | { type: 'callout'; label?: string; text: string }
  | { type: 'image'; alt: string; src: string }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'bullets'; items: BulletItem[] }
  | { type: 'ordered'; items: string[] }
  | { type: 'line'; text: string };

export function parseFlashcardsMarkdown(md: string): ParsedFlashcardsData {
  const cleaned = md.replace(/<!--[\s\S]*?-->/g, '');
  const lines = cleaned.split(/\r?\n/);

  const legend: ColourLegendItem[] = [];
  const cards: Flashcard[] = [];

  let currentSection = '';
  let inLegend = false;
  let currentCard: {
    id: number;
    chapter: string;
    question: string;
    colour: string;
    standard: string;
    page: string;
    isBonus: boolean;
    bodyLines: string[];
  } | null = null;

  const flushCard = () => {
    if (!currentCard) return;
    cards.push({
      id: currentCard.id,
      chapter: currentCard.chapter,
      page: currentCard.page,
      colour: currentCard.colour,
      standard: currentCard.standard,
      question: currentCard.question,
      answer: currentCard.bodyLines.join('\n').trim(),
      isBonus: currentCard.isBonus
    });
    currentCard = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    const trimmed = line.trim();

    if (trimmed === '---') {
      flushCard();
      inLegend = false;
      continue;
    }

    const h2 = trimmed.match(/^##\s+(.+)$/);
    if (h2) {
      flushCard();
      currentSection = h2[1].trim();
      inLegend = currentSection.toLowerCase() === 'colour legend';
      continue;
    }

    if (inLegend) {
      if (trimmed.startsWith('|') && !trimmed.startsWith('|---')) {
        const cols = trimmed.split('|').slice(1, -1).map((c) => c.trim());
        if (cols.length >= 2 && cols[0].toLowerCase() !== 'colour') {
          const cleanTopic = cols[1].replace(/\s*\(pookie[^)]*\)\s*$/i, '').trim();
          legend.push({ colour: cols[0], topic: cleanTopic });
        }
      }
      continue;
    }

    const h3 = trimmed.match(/^###\s+(\d+)\.\s+(.+)$/);
    if (h3) {
      flushCard();
      const rawTitle = h3[2].trim();
      const bonusMatch = rawTitle.match(/^BONUS\s*[—–-]\s*(.+)$/i);
      const isBonus = Boolean(bonusMatch) || /^BONUS\b/i.test(currentSection);
      const question = bonusMatch ? bonusMatch[1].trim() : rawTitle;
      currentCard = {
        id: Number(h3[1]),
        chapter: currentSection,
        question,
        colour: '',
        standard: '',
        page: '',
        isBonus,
        bodyLines: []
      };
      continue;
    }

    if (currentCard) {
      if (!currentCard.page) {
        const colourMatch = trimmed.match(/^\*\*Colour:\*\*\s*(.+)$/);
        if (colourMatch) {
          const rawColour = colourMatch[1].trim();
          const parts = rawColour.split(/\s+[—–-]\s+/);
          currentCard.colour = parts[0]?.trim() ?? rawColour;
          currentCard.standard = parts.slice(1).join(' — ').trim();
          currentCard.page = rawColour;
          continue;
        }
      }
      currentCard.bodyLines.push(line);
    }
  }

  flushCard();
  return { legend, cards };
}

export function parseAnswerBlocks(answer: string): AnswerBlock[] {
  const lines = answer.split(/\r?\n/);
  const blocks: AnswerBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i++;
      continue;
    }

    const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      const rawSrc = imgMatch[2].trim();
      const src = rawSrc.startsWith('/') || rawSrc.startsWith('http') ? rawSrc : `/${rawSrc}`;
      blocks.push({ type: 'image', alt: imgMatch[1].trim(), src });
      i++;
      continue;
    }

    if (trimmed.startsWith('|')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }
      const parsed = tableLines
        .filter((l) => !/^\|[\s:-]+(\|[\s:-]+)*\|?$/.test(l))
        .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
      if (parsed.length > 0) {
        blocks.push({ type: 'table', headers: parsed[0], rows: parsed.slice(1) });
      }
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ordered', items });
      continue;
    }

    if (trimmed.startsWith('- ')) {
      const items: BulletItem[] = [];
      while (i < lines.length) {
        const cur = lines[i];
        const curTrim = cur.trim();
        if (cur.startsWith('- ')) {
          const text = cur.slice(2).trim();
          items.push({ text, isEntry: /^(DR|CR)\b/.test(text), subItems: [] });
          i++;
        } else if (/^\s{2,}(?:-\s+|\d+\.\s+)/.test(cur) && items.length > 0) {
          const ord = curTrim.match(/^(\d+)\.\s+(.+)$/);
          if (ord) {
            items[items.length - 1].subItems.push({
              text: ord[2].trim(),
              orderedIndex: Number(ord[1])
            });
          } else {
            items[items.length - 1].subItems.push({ text: curTrim.replace(/^-\s+/, '') });
          }
          i++;
        } else {
          break;
        }
      }
      blocks.push({ type: 'bullets', items });
      continue;
    }

    const boldMatch = trimmed.match(/^\*\*([^*]+)\*\*(.*)$/);
    if (boldMatch) {
      const boldContent = boldMatch[1].trim();
      const rest = boldMatch[2].trim();

      if (boldContent.includes(' = ')) {
        blocks.push({
          type: 'formula',
          text: rest ? `**${boldContent}**${rest.startsWith(',') ? rest : ' ' + rest}` : boldContent
        });
      } else if (boldContent === boldContent.toUpperCase() && /[A-Z]/.test(boldContent)) {
        if (rest.startsWith('→')) {
          blocks.push({ type: 'callout', label: boldContent, text: rest.replace(/^→\s*/, '') });
        } else {
          blocks.push({
            type: 'subheader',
            title: boldContent,
            note: rest ? rest.replace(/^[—–-]\s*/, '') : undefined
          });
        }
      } else {
        blocks.push({ type: 'callout', text: trimmed });
      }
      i++;
      continue;
    }

    blocks.push({ type: 'line', text: trimmed });
    i++;
  }

  return blocks;
}
