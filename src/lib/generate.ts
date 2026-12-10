import type AnthropicNS from '@anthropic-ai/sdk';
import { SYSTEM_PROMPT } from './prompt';
import { parseCardBlocks } from './parse';
import type { Card, ParsedCard } from '../types';

export interface ModelOption {
  id: string;
  label: string;
  note: string;
}

export const MODELS: ModelOption[] = [
  { id: 'claude-opus-5-5', label: 'Opus 5.5', note: 'best cards, highest cost' },
  { id: 'claude-sonnet-5-5', label: 'Sonnet 5.5', note: 'good balance' },
  { id: 'claude-haiku-5-5', label: 'Haiku 5.5', note: 'fastest and cheapest' },
];

export const DEFAULT_MODEL = MODELS[0].id;

// Server-side refusal fallback: on a policy decline the API transparently
// re-runs the request on another model. Not offered for Haiku.
const SUPPORTS_FALLBACK = new Set(['claude-opus-5-5', 'claude-sonnet-5-5']);

export interface GenerateOptions {
  apiKey: string;
  model: string;
  prompt: string;
  /** Called with the running raw text as it streams in. */
  onText?: (fullText: string) => void;
  signal?: AbortSignal;
}

export interface GenerateResult {
  cards: Card[];
  raw: string;
}

/** Thrown for anything the UI should show as a readable message. */
export class GenerationError extends Error {
  readonly raw?: string;
  constructor(message: string, raw?: string) {
    super(message);
    this.name = 'GenerationError';
    this.raw = raw;
  }
}

// The SDK is ~450 kB of the bundle and is only needed once the user actually
// generates, so it loads on first use rather than at startup.
let sdk: Promise<typeof AnthropicNS> | null = null;
function loadSdk(): Promise<typeof AnthropicNS> {
  sdk ??= import('@anthropic-ai/sdk').then((m) => m.default);
  return sdk;
}

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `card-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function withIds(parsed: ParsedCard[]): Card[] {
  return parsed.map((c) => ({ ...c, id: newId() }) as Card);
}

export async function generateCards({
  apiKey,
  model,
  prompt,
  onText,
  signal,
}: GenerateOptions): Promise<GenerateResult> {
  if (!apiKey) throw new GenerationError('No API key set. Open Settings and add one.');

  const Anthropic = await loadSdk();
  // The key lives only in this browser; the SDK refuses browser use without
  // this flag because a key shipped by a server would leak to every visitor.
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });

  const fallback = SUPPORTS_FALLBACK.has(model)
    ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }
    : {};

  let text = '';

  try {
    const stream = client.beta.messages.stream(
      {
        model,
        max_tokens: 16000,
        thinking: { type: 'adaptive' },
        output_config: { effort: 'high' },
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: prompt }],
        ...fallback,
      },
      { signal },
    );

    stream.on('text', (_delta, snapshot) => {
      text = snapshot;
      onText?.(snapshot);
    });

    const message = await stream.finalMessage();

    if (message.stop_reason === 'refusal') {
      const detail =
        message.stop_details && 'explanation' in message.stop_details
          ? ` (${message.stop_details.explanation})`
          : '';
      throw new GenerationError(`The model declined this request${detail}.`);
    }

    const parsed = parseCardBlocks(text);
    if (!parsed.length) {
      throw new GenerationError(
        message.stop_reason === 'max_tokens'
          ? 'Output hit the length limit before a full card block was formed. Ask for fewer cards.'
          : 'No cards could be parsed from the output. Raw output is shown below.',
        text,
      );
    }

    return { cards: withIds(parsed), raw: text };
  } catch (e) {
    throw toGenerationError(Anthropic, e, text);
  }
}

function toGenerationError(
  Anthropic: typeof AnthropicNS,
  e: unknown,
  raw: string,
): GenerationError {
  if (e instanceof GenerationError) return e;
  if (e instanceof Anthropic.AuthenticationError) {
    return new GenerationError('API key rejected (401). Check the key in Settings.');
  }
  if (e instanceof Anthropic.PermissionDeniedError) {
    return new GenerationError('This key is not allowed to call the Messages API (403).');
  }
  if (e instanceof Anthropic.RateLimitError) {
    return new GenerationError('Rate limited (429). Wait a moment and try again.');
  }
  if (e instanceof Anthropic.BadRequestError) {
    return new GenerationError(`Request rejected: ${e.message}`, raw || undefined);
  }
  if (e instanceof Anthropic.APIConnectionError) {
    return new GenerationError(
      'Could not reach the Claude API. Check your connection — and note that a browser extension blocking requests to api.anthropic.com will cause this too.',
    );
  }
  if (e instanceof Anthropic.APIError) {
    return new GenerationError(`API error ${e.status ?? ''}: ${e.message}`.trim(), raw || undefined);
  }
  if (e instanceof Error && e.name === 'AbortError') {
    return new GenerationError('Generation cancelled.');
  }
  return new GenerationError(e instanceof Error ? e.message : 'Failed to generate cards');
}
