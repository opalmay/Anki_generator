import type { ReactNode } from 'react';

const CLOZE_RE = /\{\{c(\d+)::([^}]+?)(?:::([^}]+))?\}\}/g;

/**
 * Render {{c1::word}} deletions as highlighted chips. Built from React nodes
 * rather than innerHTML — card text comes from the model and from free-form
 * edits, so it must never be interpreted as markup.
 */
export function ClozeText({ text }: { text: string }) {
  const nodes: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  CLOZE_RE.lastIndex = 0;

  while ((m = CLOZE_RE.exec(text)) !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    nodes.push(
      <span
        key={`${m.index}-${m[1]}`}
        className="bg-ctp-blue/20 text-ctp-blue px-1 rounded font-medium"
        title={m[3] ? `hint: ${m[3]}` : `c${m[1]}`}
      >
        [{m[2]}]
      </span>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));

  return <span className="whitespace-pre-wrap">{nodes}</span>;
}
