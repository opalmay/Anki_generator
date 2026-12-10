import { useState } from 'react';
import { Check, Eye, EyeOff, KeyRound, X } from 'lucide-react';
import { MODELS } from '../lib/generate';
import type { Settings } from '../types';

interface Props {
  settings: Settings;
  onSave: (settings: Settings) => void;
  onClose: () => void;
}

export function SettingsPanel({ settings, onSave, onClose }: Props) {
  const [apiKey, setApiKey] = useState(settings.apiKey);
  const [model, setModel] = useState(settings.model);
  const [reveal, setReveal] = useState(false);

  const save = () => {
    onSave({ apiKey: apiKey.trim(), model });
    onClose();
  };

  return (
    <div className="bg-ctp-base rounded-lg border border-ctp-surface0 p-4 mb-6 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-medium flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-ctp-subtext0" /> Settings
        </h2>
        <button onClick={onClose} aria-label="Close settings" className="p-1 hover:bg-ctp-surface0 rounded">
          <X className="w-4 h-4" />
        </button>
      </div>

      <label className="text-xs text-ctp-subtext0 font-medium" htmlFor="api-key">
        Anthropic API key
      </label>
      <div className="flex gap-2 mt-1 mb-1">
        <input
          id="api-key"
          type={reveal ? 'text' : 'password'}
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="sk-ant-..."
          autoComplete="off"
          spellCheck={false}
          className="flex-1 p-2 bg-ctp-mantle text-ctp-text border border-ctp-surface0 rounded text-sm font-mono focus:outline-none focus:ring-2 focus:ring-ctp-mauve/40 focus:border-ctp-mauve"
        />
        <button
          onClick={() => setReveal((r) => !r)}
          aria-label={reveal ? 'Hide key' : 'Show key'}
          className="px-2 border border-ctp-surface0 rounded text-ctp-subtext0 hover:bg-ctp-surface0 hover:text-ctp-text"
        >
          {reveal ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      <p className="text-xs text-ctp-subtext0 mb-4">
        Stored in this browser's local storage and sent only to api.anthropic.com. Nothing is
        uploaded anywhere else — this site has no backend. Get a key at{' '}
        <a
          className="text-ctp-blue underline hover:text-ctp-sapphire"
          href="https://console.anthropic.com/settings/keys"
          target="_blank"
          rel="noreferrer"
        >
          console.anthropic.com
        </a>
        .
      </p>

      <label className="text-xs text-ctp-subtext0 font-medium" htmlFor="model">
        Model
      </label>
      <select
        id="model"
        value={model}
        onChange={(e) => setModel(e.target.value)}
        className="w-full mt-1 mb-4 p-2 bg-ctp-mantle text-ctp-text border border-ctp-surface0 rounded text-sm focus:outline-none focus:ring-2 focus:ring-ctp-mauve/40 focus:border-ctp-mauve"
      >
        {MODELS.map((m) => (
          <option key={m.id} value={m.id}>
            {m.label} — {m.note}
          </option>
        ))}
      </select>

      <button
        onClick={save}
        className="inline-flex items-center gap-2 px-4 py-2 bg-ctp-mauve text-ctp-crust text-sm font-medium rounded-md hover:bg-ctp-lavender"
      >
        <Check className="w-4 h-4" /> Save
      </button>
    </div>
  );
}
