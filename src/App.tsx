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
    <div className="min-h-screen bg-ctp-mantle text-ctp-text">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <header className="mb-8 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold tracking-tight">Anki German</h1>
            <p className="text-sm text-ctp-subtext0 mt-1">B2–C1 cards — generate, edit, export.</p>
          </div>
          <div className="flex items-center gap-2">
            {canInstall && (
              <button
                onClick={() => void install()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-ctp-base border border-ctp-surface0 rounded-md hover:bg-ctp-surface0"
              >
                <DownloadCloud className="w-3.5 h-3.5" /> Install
              </button>
            )}
            <button
              onClick={() => setShowSettings((s) => !s)}
              aria-label="Settings"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border rounded-md ${
                settings.apiKey
                  ? 'bg-ctp-base border-ctp-surface0 hover:bg-ctp-surface0'
                  : 'bg-ctp-yellow/15 border-ctp-yellow/40 text-ctp-yellow hover:bg-ctp-yellow/25'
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

        <div className="bg-ctp-base rounded-lg border border-ctp-surface0 p-4 mb-6 shadow-sm">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={PLACEHOLDER}
            aria-label="Card request"
            className="w-full min-h-[150px] p-3 bg-ctp-mantle text-ctp-text border border-ctp-surface0 rounded-md text-sm font-mono resize-y focus:outline-none focus:ring-2 focus:ring-ctp-mauve/40 focus:border-ctp-mauve"
            disabled={loading}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void generate();
            }}
          />
          <div className="flex items-center justify-between gap-3 mt-3">
            <div className="text-xs text-ctp-subtext0">
              {cards.length} card{cards.length !== 1 ? 's' : ''} saved · ⌘/Ctrl+Enter to generate
            </div>
            <div className="flex gap-2">
              {loading && (
                <button
                  onClick={cancel}
                  className="px-3 py-2 text-sm font-medium border border-ctp-surface0 rounded-md hover:bg-ctp-surface0"
                >
                  Cancel
                </button>
              )}
              <button
                onClick={() => void generate()}
                disabled={loading || !prompt.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-ctp-mauve text-ctp-crust text-sm font-medium rounded-md hover:bg-ctp-lavender disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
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
            <pre className="mt-3 p-3 bg-ctp-mantle border border-ctp-surface0 rounded text-xs font-mono whitespace-pre-wrap max-h-48 overflow-auto text-ctp-subtext0">
              {streamed.slice(-1200)}
            </pre>
          )}

          {error && (
            <div className="mt-3 px-3 py-2 bg-ctp-red/10 border border-ctp-red/30 rounded text-sm text-ctp-red">
              {error}
            </div>
          )}

          {rawOutput && (
            <div className="mt-3 border border-ctp-surface1 rounded">
              <div className="flex items-center justify-between px-3 py-2 bg-ctp-mantle border-b border-ctp-surface1">
                <span className="text-xs font-medium text-ctp-subtext0">
                  Raw model output ({rawOutput.length} chars) — parse failed here
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => void copyText(rawOutput)}
                    className="text-xs px-2 py-0.5 bg-ctp-base border border-ctp-surface1 rounded hover:bg-ctp-surface0"
                  >
                    Copy
                  </button>
                  <button
                    onClick={() => setRawOutput(null)}
                    className="text-xs px-2 py-0.5 text-ctp-subtext0 hover:text-ctp-text"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
              <pre className="p-3 text-xs font-mono whitespace-pre-wrap overflow-auto max-h-72 text-ctp-text">
                {rawOutput}
              </pre>
            </div>
          )}
        </div>

        {cards.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <div className="flex bg-ctp-base border border-ctp-surface0 rounded-md overflow-hidden">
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
                    filter === key ? 'bg-ctp-mauve text-ctp-crust' : 'text-ctp-subtext1 hover:bg-ctp-surface0'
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-ctp-base border border-ctp-surface0 rounded-md hover:bg-ctp-surface0"
              >
                <Download className="w-3.5 h-3.5" /> Basic .txt
              </button>
            )}
            {counts.cloze > 0 && (
              <button
                onClick={() => openExport('cloze')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-ctp-base border border-ctp-surface0 rounded-md hover:bg-ctp-surface0"
              >
                <Download className="w-3.5 h-3.5" /> Cloze .txt
              </button>
            )}
            <button
              onClick={clearAll}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                confirmClear
                  ? 'bg-ctp-red text-ctp-crust hover:bg-ctp-maroon'
                  : 'text-ctp-subtext0 hover:text-ctp-red'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              {confirmClear ? 'Click again to confirm' : 'Clear'}
            </button>
          </div>
        )}

        {cards.length === 0 ? (
          <div className="text-center py-16 text-ctp-subtext0">
            <BookOpen className="w-10 h-10 mx-auto mb-3 text-ctp-overlay0" />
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

        <footer className="mt-12 pt-6 border-t border-ctp-surface0 text-xs text-ctp-subtext0 space-y-1">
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
