import type { ParsedCard } from '../types';

// Parse the model's plain-text field-block output into card objects.
// Cards are separated by a line containing only ---. Each card is a set of
// KEY: value lines (TYPE/FRONT/BACK/TEXT/EXTRA/TAGS). Values may span multiple
// lines, so any quotation marks inside a value are safe — nothing is escaped.
const FIELD_KEY_RE = /^(TYPE|FRONT|BACK|TEXT|EXTRA|TAGS):[ \t]?(.*)$/;

export function parseCardBlocks(raw: string): ParsedCard[] {
  const cleaned = raw
    .replace(/^```[a-z]*\s*/i, '')
    .replace(/\s*```\s*$/i, '')
    .trim();
  const blocks = cleaned.split(/^[ \t]*---[ \t]*$/m);
  const cards: ParsedCard[] = [];

  for (const block of blocks) {
    if (!block.trim()) continue;
    const fields: Record<string, string> = {};
    let currentKey: string | null = null;

    for (const line of block.split('\n')) {
      const m = line.match(FIELD_KEY_RE);
      if (m) {
        currentKey = m[1].toLowerCase();
        fields[currentKey] = m[2];
      } else if (currentKey) {
        fields[currentKey] += '\n' + line;
      }
    }

    for (const k of Object.keys(fields)) fields[k] = fields[k].trim();
    if (!fields.type) continue;

    const type = fields.type.toLowerCase();
    const tags = fields.tags ? fields.tags.split(/\s+/).filter(Boolean) : [];

    if (type === 'basic') {
      cards.push({
        type: 'basic',
        front: fields.front || '',
        back: fields.back || '',
        tags,
      });
    } else if (type === 'cloze') {
      cards.push({
        type: 'cloze',
        text: fields.text || '',
        extra: fields.extra || '',
        tags,
      });
    }
    // unknown type — skip
  }

  return cards;
}
