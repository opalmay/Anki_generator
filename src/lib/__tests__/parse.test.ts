import { describe, expect, it } from 'vitest';
import { parseCardBlocks } from '../parse';

describe('parseCardBlocks', () => {
  it('parses a basic card', () => {
    const cards = parseCardBlocks(
      ['TYPE: basic', 'FRONT: to let in', 'BACK: reinlassen', 'TAGS: vocab::verbs'].join('\n'),
    );
    expect(cards).toEqual([
      { type: 'basic', front: 'to let in', back: 'reinlassen', tags: ['vocab::verbs'] },
    ]);
  });

  it('parses a cloze card and defaults extra to an empty string', () => {
    const cards = parseCardBlocks('TYPE: cloze\nTEXT: Ich freue mich {{c1::auf}} dich.');
    expect(cards).toEqual([
      { type: 'cloze', text: 'Ich freue mich {{c1::auf}} dich.', extra: '', tags: [] },
    ]);
  });

  it('splits multiple cards on a --- line', () => {
    const cards = parseCardBlocks(
      ['TYPE: basic', 'FRONT: a', 'BACK: b', '---', 'TYPE: cloze', 'TEXT: c'].join('\n'),
    );
    expect(cards.map((c) => c.type)).toEqual(['basic', 'cloze']);
  });

  it('keeps multi-line values, including quotation marks', () => {
    const cards = parseCardBlocks(
      ['TYPE: basic', 'FRONT: idiom', 'BACK: line one', '„zweite Zeile" — second', 'TAGS: x'].join(
        '\n',
      ),
    );
    expect(cards[0]).toMatchObject({ back: 'line one\n„zweite Zeile" — second' });
  });

  it('strips markdown code fences', () => {
    const cards = parseCardBlocks('```\nTYPE: basic\nFRONT: a\nBACK: b\n```');
    expect(cards).toHaveLength(1);
    expect(cards[0]).toMatchObject({ front: 'a', back: 'b' });
  });

  it('splits tags on any whitespace run', () => {
    const cards = parseCardBlocks('TYPE: basic\nFRONT: a\nBACK: b\nTAGS:  one   two\tthree ');
    expect(cards[0].tags).toEqual(['one', 'two', 'three']);
  });

  it('skips unknown types and blocks with no TYPE', () => {
    const cards = parseCardBlocks(
      ['TYPE: reversed', 'FRONT: a', '---', 'FRONT: orphan', '---', 'TYPE: basic', 'FRONT: ok'].join(
        '\n',
      ),
    );
    expect(cards).toHaveLength(1);
    expect(cards[0]).toMatchObject({ type: 'basic', front: 'ok' });
  });

  it('returns nothing for prose that holds no card blocks', () => {
    expect(parseCardBlocks("Sure! Here are some cards you'll like.")).toEqual([]);
  });

  it('tolerates a trailing separator and blank blocks', () => {
    expect(parseCardBlocks('TYPE: basic\nFRONT: a\nBACK: b\n---\n')).toHaveLength(1);
  });
});
