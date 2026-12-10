import type { Card, Settings } from '../types';
import { DEFAULT_MODEL } from './generate';

const CARDS_KEY = 'anki_cards_v1';
const SETTINGS_KEY = 'anki_settings_v1';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error(`Could not save ${key}`, e);
  }
}

export function loadCards(): Card[] {
  const cards = read<Card[]>(CARDS_KEY, []);
  return Array.isArray(cards) ? cards.filter((c) => c && (c.type === 'basic' || c.type === 'cloze')) : [];
}

export function saveCards(cards: Card[]): void {
  write(CARDS_KEY, cards);
}

export const DEFAULT_SETTINGS: Settings = { apiKey: '', model: DEFAULT_MODEL };

export function loadSettings(): Settings {
  const s = read<Partial<Settings>>(SETTINGS_KEY, {});
  return {
    apiKey: typeof s.apiKey === 'string' ? s.apiKey : '',
    model: typeof s.model === 'string' && s.model ? s.model : DEFAULT_MODEL,
  };
}

export function saveSettings(settings: Settings): void {
  write(SETTINGS_KEY, settings);
}
