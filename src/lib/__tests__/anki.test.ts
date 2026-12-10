import { describe, expect, it } from 'vitest';
import { buildExport, escapeField, exportFilename } from '../anki';
import type { Card } from '../../types';

const cards: Card[] = [
  { id: '1', type: 'basic', front: 'to let in', back: 'reinlassen\nLass rein.', tags: ['verbs'] },
  { id: '2', type: 'cloze', text: '{{c1::auf}} dich', extra: 'hint', tags: ['a', 'b'] },
  { id: '3', type: 'basic', front: 'tab\there', back: 'x', tags: [] },
];

describe('escapeField', () => {
  it('turns newlines into <br> and tabs into spaces', () => {
    expect(escapeField('a\nb\tc')).toBe('a<br>b c');
  });

  it('handles CRLF', () => {
    expect(escapeField('a\r\nb')).toBe('a<br>b');
  });

  it('returns an empty string for empty input', () => {
    expect(escapeField(undefined)).toBe('');
    expect(escapeField('')).toBe('');
  });
});

describe('buildExport', () => {
  it('writes the Anki header and one tab-separated row per card', () => {
    const lines = buildExport(cards, 'basic').split('\n');
    expect(lines.slice(0, 4)).toEqual([
      '#separator:tab',
      '#html:true',
      '#notetype:Basic',
      '#tags column:3',
    ]);
    expect(lines[4]).toBe('to let in\treinlassen<br>Lass rein.\tverbs');
    expect(lines[5]).toBe('tab here\tx\t');
  });

  it('exports cloze cards with text, extra and tags', () => {
    const lines = buildExport(cards, 'cloze').split('\n');
    expect(lines[2]).toBe('#notetype:Cloze');
    expect(lines[4]).toBe('{{c1::auf}} dich\thint\ta b');
  });

  it('keeps every row at exactly three columns', () => {
    for (const type of ['basic', 'cloze'] as const) {
      for (const row of buildExport(cards, type).split('\n').slice(4)) {
        expect(row.split('\t')).toHaveLength(3);
      }
    }
  });
});

describe('exportFilename', () => {
  it('stamps the date', () => {
    expect(exportFilename('cloze', new Date('2026-01-02T10:00:00Z'))).toBe(
      'german-cloze-2026-01-02.txt',
    );
  });
});
