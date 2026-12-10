import type { Card, CardType } from '../types';

/**
 * Anki's tab-separated import format. Tabs separate fields, so a literal tab
 * inside a field would shift every following column; newlines become <br>
 * because one note must occupy exactly one line.
 */
export function escapeField(s: string | undefined | null): string {
  if (!s) return '';
  return s.replace(/\t/g, ' ').replace(/\r?\n/g, '<br>');
}

export function buildExport(cards: Card[], type: CardType): string {
  const subset = cards.filter((c) => c.type === type);

  const header =
    [
      '#separator:tab',
      '#html:true',
      `#notetype:${type === 'basic' ? 'Basic' : 'Cloze'}`,
      '#tags column:3',
      '',
    ].join('\n');

  const rows = subset
    .map((c) => {
      const tags = (c.tags || []).join(' ');
      return c.type === 'basic'
        ? `${escapeField(c.front)}\t${escapeField(c.back)}\t${tags}`
        : `${escapeField(c.text)}\t${escapeField(c.extra)}\t${tags}`;
    })
    .join('\n');

  return header + rows;
}

export function exportFilename(type: CardType, date = new Date()): string {
  return `german-${type}-${date.toISOString().split('T')[0]}.txt`;
}
