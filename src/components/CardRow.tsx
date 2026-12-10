import { useState } from 'react';
import { Edit2, Check, X, Trash2, Tag } from 'lucide-react';
import type { Card } from '../types';
import { ClozeText } from './ClozeText';

const TYPE_COLORS: Record<Card['type'], string> = {
  basic: 'bg-amber-100 text-amber-900 border-amber-200',
  cloze: 'bg-blue-100 text-blue-900 border-blue-200',
};

interface Props {
  card: Card;
  onChange: (card: Card) => void;
  onDelete: () => void;
}

interface Draft {
  front: string;
  back: string;
  text: string;
  extra: string;
  tags: string;
}

function toDraft(card: Card): Draft {
  return {
    front: card.type === 'basic' ? card.front : '',
    back: card.type === 'basic' ? card.back : '',
    text: card.type === 'cloze' ? card.text : '',
    extra: card.type === 'cloze' ? card.extra : '',
    tags: card.tags.join(' '),
  };
}

function fromDraft(card: Card, draft: Draft): Card {
  const tags = draft.tags.split(/\s+/).filter(Boolean);
  return card.type === 'basic'
    ? { ...card, front: draft.front, back: draft.back, tags }
    : { ...card, text: draft.text, extra: draft.extra, tags };
}

const field =
  'w-full mt-1 mb-3 p-2 border border-stone-200 rounded text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500';
const label = 'text-xs text-stone-500 font-medium';

export function CardRow({ card, onChange, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => toDraft(card));

  const startEdit = () => {
    setDraft(toDraft(card));
    setEditing(true);
  };

  const save = () => {
    onChange(fromDraft(card, draft));
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="bg-white rounded-lg border-2 border-amber-400 p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <span className={`text-xs font-mono px-2 py-0.5 rounded border ${TYPE_COLORS[card.type]}`}>
            {card.type}
          </span>
          <div className="flex gap-1">
            <button
              onClick={save}
              aria-label="Save card"
              className="p-1.5 text-green-700 hover:bg-green-50 rounded"
            >
              <Check className="w-4 h-4" />
            </button>
            <button
              onClick={() => setEditing(false)}
              aria-label="Cancel editing"
              className="p-1.5 text-stone-500 hover:bg-stone-100 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {card.type === 'basic' ? (
          <>
            <label className={label} htmlFor={`front-${card.id}`}>Front</label>
            <textarea
              id={`front-${card.id}`}
              value={draft.front}
              onChange={(e) => setDraft({ ...draft, front: e.target.value })}
              className={field}
              rows={2}
            />
            <label className={label} htmlFor={`back-${card.id}`}>Back</label>
            <textarea
              id={`back-${card.id}`}
              value={draft.back}
              onChange={(e) => setDraft({ ...draft, back: e.target.value })}
              className={field}
              rows={4}
            />
          </>
        ) : (
          <>
            <label className={label} htmlFor={`text-${card.id}`}>
              {'Text (use {{c1::word}})'}
            </label>
            <textarea
              id={`text-${card.id}`}
              value={draft.text}
              onChange={(e) => setDraft({ ...draft, text: e.target.value })}
              className={field}
              rows={3}
            />
            <label className={label} htmlFor={`extra-${card.id}`}>Extra</label>
            <textarea
              id={`extra-${card.id}`}
              value={draft.extra}
              onChange={(e) => setDraft({ ...draft, extra: e.target.value })}
              className={field}
              rows={2}
            />
          </>
        )}

        <label className={label} htmlFor={`tags-${card.id}`}>Tags (space-separated)</label>
        <input
          id={`tags-${card.id}`}
          type="text"
          value={draft.tags}
          onChange={(e) => setDraft({ ...draft, tags: e.target.value })}
          className="w-full mt-1 p-2 border border-stone-200 rounded text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
        />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-stone-200 p-4 shadow-sm hover:border-stone-300 transition-colors group">
      <div className="flex items-start justify-between mb-2">
        <span className={`text-xs font-mono px-2 py-0.5 rounded border ${TYPE_COLORS[card.type]}`}>
          {card.type}
        </span>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
          <button
            onClick={startEdit}
            aria-label="Edit card"
            className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onDelete}
            aria-label="Delete card"
            className="p-1.5 text-stone-500 hover:text-red-600 hover:bg-red-50 rounded"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {card.type === 'basic' ? (
        <div className="space-y-2">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-stone-400 font-medium mb-0.5">Front</div>
            <div className="text-sm whitespace-pre-wrap">{card.front}</div>
          </div>
          <div className="border-t border-stone-100 pt-2">
            <div className="text-[10px] uppercase tracking-wider text-stone-400 font-medium mb-0.5">Back</div>
            <div className="text-sm whitespace-pre-wrap font-medium">{card.back}</div>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-stone-400 font-medium mb-0.5">Text</div>
            <div className="text-sm font-medium">
              <ClozeText text={card.text} />
            </div>
          </div>
          {card.extra && (
            <div className="border-t border-stone-100 pt-2">
              <div className="text-[10px] uppercase tracking-wider text-stone-400 font-medium mb-0.5">Extra</div>
              <div className="text-sm whitespace-pre-wrap text-stone-600">{card.extra}</div>
            </div>
          )}
        </div>
      )}

      {card.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-3 pt-2 border-t border-stone-100">
          {card.tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 text-[11px] text-stone-600 bg-stone-100 px-1.5 py-0.5 rounded font-mono"
            >
              <Tag className="w-2.5 h-2.5" />
              {tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
