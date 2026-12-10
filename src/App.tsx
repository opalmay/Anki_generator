import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Download,
  Loader2,
  Settings as SettingsIcon,
  Sparkles,
  Trash2,
  DownloadCloud,
} from 'lucide-react';
import type { Card, CardType, Settings } from './types';
import { GenerationError, generateCards } from './lib/generate';
import { buildExport, exportFilename } from './lib/anki';
import { copyText } from './lib/download';
import {
  DEFAULT_SETTINGS,
  loadCards,
  loadSettings,
  saveCards,
  saveSettings,
} from './lib/storage';
import { CardRow } from './components/CardRow';
import { ExportModal } from './components/ExportModal';
import { SettingsPanel } from './components/SettingsPanel';
import { UpdatePrompt } from './components/UpdatePrompt';
import { useInstallPrompt } from './lib/useInstallPrompt';

type Filter = 'all' | CardType;

interface ExportState {
  type: CardType;
  content: string;
  filename: string;
  count: number;
}

const PLACEHOLDER = `Describe what you want. Examples:
• "synonyms for unintentional"
• "verbs that take the dative case"
• "vocabulary: kitchen and cooking"
• "Konjunktiv II in wishes — cloze"
• "false friends English/German"`;

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [cards, setCards] = useState<Card[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rawOutput, setRawOutput] = useState<string | null>(null);
  const [streamed, setStreamed] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [exportState, setExportState] = useState<ExportState | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const { canInstall, install } = useInstallPrompt();

  useEffect(() => {
    setCards(loadCards());
    setSettings(loadSettings());
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) saveCards(cards);
  }, [cards, ready]);

  const counts = useMemo(
    () => ({
      basic: cards.filter((c) => c.type === 'basic').length,
      cloze: cards.filter((c) => c.type === 'cloze').length,
    }),
    [cards],
  );

  const filtered = filter === 'all' ? cards : cards.filter((c) => c.type === filter);

  const generate = async () => {
    if (!prompt.trim() || loading) return;
    if (!settings.apiKey) {
      setError('No API key set. Open Settings and add one.');
      setShowSettings(true);
      return;
    }

    setLoading(true);
    setError(null);
    setRawOutput(null);
    setStreamed('');

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const { cards: fresh } = await generateCards({
        apiKey: settings.apiKey,
        model: settings.model,
        prompt,
        onText: setStreamed,
        signal: controller.signal,
      });
      setCards((prev) => [...fresh, ...prev]);
      setPrompt('');
    } catch (e) {
      const err = e as GenerationError;
      setError(err.message ?? 'Failed to generate cards');
      if (err.raw) setRawOutput(err.raw);
    } finally {
      abortRef.current = null;
      setLoading(false);
      setStreamed('');
    }
  };

  const cancel = () => abortRef.current?.abort();

  const openExport = (type: CardType) => {
    const count = counts[type];
    if (!count) return;
    setExportState({
      type,
      count,
      content: buildExport(cards, type),
      filename: exportFilename(type),
    });
  };

  // Two-click clear, so one stray tap cannot wipe a deck.
  const clearAll = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      setTimeout(() => setConfirmClear(false), 3000);
      return;
    }
    setCards([]);
    setConfirmClear(false);
  };

  const updateCard = (next: Card) =>
    setCards((prev) => prev.map((c) => (c.id === next.id ? next : c)));
  const deleteCard = (id: string) => setCards((prev) => prev.filter((c) => c.id !== id));

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <header className="mb-8 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold tracking-tight">Anki German</h1>
            <p className="text-sm text-stone-600 mt-1">B2–C1 cards — generate, edit, export.</p>
          </div>
          <div className="flex items-center gap-2">
            {canInstall && (
              <button
                onClick={() => void install()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-stone-200 rounded-md hover:bg-stone-50"
              >
                <DownloadCloud className="w-3.5 h-3.5" /> Install
              </button>
            )}
            <button
              onClick={() => setShowSettings((s) => !s)}
              aria-label="Settings"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border rounded-md ${
                settings.apiKey
                  ? 'bg-white border-stone-200 hover:bg-stone-50'
                  : 'bg-amber-100 border-amber-300 text-amber-900 hover:bg-amber-200'
              }`}
            >
              <SettingsIcon className="w-3.5 h-3.5" />
              {settings.apiKey ? 'Settings' : 'Add API key'}
            </button>
          </div>
        </header>

        {showSettings && (
          <SettingsPanel
            settings={settings}
            onSave={(next) => {
              setSettings(next);
              saveSettings(next);
            }}
            onClose={() => setShowSettings(false)}
          />
        )}

        <div className="bg-white rounded-lg border border-stone-200 p-4 mb-6 shadow-sm">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={PLACEHOLDER}
            aria-label="Card request"
            className="w-full min-h-[150px] p-3 border border-stone-200 rounded-md text-sm font-mono resize-y focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
            disabled={loading}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void generate();
            }}
          />
          <div className="flex items-center justify-between gap-3 mt-3">
            <div className="text-xs text-stone-500">
              {cards.length} card{cards.length !== 1 ? 's' : ''} saved · ⌘/Ctrl+Enter to generate
            </div>
            <div className="flex gap-2">
              {loading && (
                <button
                  onClick={cancel}
                  className="px-3 py-2 text-sm font-medium border border-stone-200 rounded-md hover:bg-stone-50"
                >
                  Cancel
                </button>
              )}
              <button
                onClick={() => void generate()}
                disabled={loading || !prompt.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-stone-900 text-white text-sm font-medium rounded-md hover:bg-stone-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                {loading ? 'Generating…' : 'Generate cards'}
              </button>
            </div>
          </div>

          {loading && streamed && (
            <pre className="mt-3 p-3 bg-stone-100 border border-stone-200 rounded text-xs font-mono whitespace-pre-wrap max-h-48 overflow-auto text-stone-600">
              {streamed.slice(-1200)}
            </pre>
          )}

          {error && (
            <div className="mt-3 px-3 py-2 bg-red-50 border border-red-200 rounded text-sm text-red-800">
              {error}
            </div>
          )}

          {rawOutput && (
            <div className="mt-3 border border-stone-300 rounded">
              <div className="flex items-center justify-between px-3 py-2 bg-stone-100 border-b border-stone-300">
                <span className="text-xs font-medium text-stone-600">
                  Raw model output ({rawOutput.length} chars) — parse failed here
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => void copyText(rawOutput)}
                    className="text-xs px-2 py-0.5 bg-white border border-stone-300 rounded hover:bg-stone-50"
                  >
                    Copy
                  </button>
                  <button
                    onClick={() => setRawOutput(null)}
                    className="text-xs px-2 py-0.5 text-stone-500 hover:text-stone-900"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
              <pre className="p-3 text-xs font-mono whitespace-pre-wrap overflow-auto max-h-72 text-stone-800">
                {rawOutput}
              </pre>
            </div>
          )}
        </div>

        {cards.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <div className="flex bg-white border border-stone-200 rounded-md overflow-hidden">
              {(
                [
                  ['all', `All (${cards.length})`],
                  ['basic', `Basic (${counts.basic})`],
                  ['cloze', `Cloze (${counts.cloze})`],
                ] as [Filter, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setFilter(key)}
                  className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                    filter === key ? 'bg-stone-900 text-white' : 'text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex-1" />
            {counts.basic > 0 && (
              <button
                onClick={() => openExport('basic')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-stone-200 rounded-md hover:bg-stone-50"
              >
                <Download className="w-3.5 h-3.5" /> Basic .txt
              </button>
            )}
            {counts.cloze > 0 && (
              <button
                onClick={() => openExport('cloze')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-stone-200 rounded-md hover:bg-stone-50"
              >
                <Download className="w-3.5 h-3.5" /> Cloze .txt
              </button>
            )}
            <button
              onClick={clearAll}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                confirmClear
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : 'text-stone-500 hover:text-red-600'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              {confirmClear ? 'Click again to confirm' : 'Clear'}
            </button>
          </div>
        )}

        {cards.length === 0 ? (
          <div className="text-center py-16 text-stone-500">
            <BookOpen className="w-10 h-10 mx-auto mb-3 text-stone-300" />
            <p className="text-sm">No cards yet. Describe what you want to learn above.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((card) => (
              <CardRow
                key={card.id}
                card={card}
                onChange={updateCard}
                onDelete={() => deleteCard(card.id)}
              />
            ))}
          </div>
        )}

        <footer className="mt-12 pt-6 border-t border-stone-200 text-xs text-stone-500 space-y-1">
          <p>
            <strong>Import to Anki:</strong> File → Import → select the .txt file. Header lines
            auto-configure note type and tags column.
          </p>
          <p>Basic and Cloze must be imported separately. Newlines are preserved as &lt;br&gt;.</p>
        </footer>
      </div>

      {exportState && (
        <ExportModal
          filename={exportState.filename}
          content={exportState.content}
          count={exportState.count}
          onClose={() => setExportState(null)}
        />
      )}

      <UpdatePrompt />
    </div>
  );
}
