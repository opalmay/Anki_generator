# Anki German

Generate, edit and export B2–C1 German Anki flashcards with Claude.

Describe what you want to learn — *"synonyms for unintentional"*, *"verbs that take the
dative case"*, *"Konjunktiv II in wishes — cloze"* — and the app writes a set of Basic and
Cloze cards, which you can edit in place and export as a tab-separated `.txt` that Anki
imports directly.

**Live:** https://opalmay.github.io/Anki_generator/

It is a static single-page app with no backend. Your cards live in this browser's local
storage, and your Anthropic API key is sent only to `api.anthropic.com`.

## Using it

1. Open the site and click **Add API key**. Keys come from
   [console.anthropic.com](https://console.anthropic.com/settings/keys).
2. Type what you want cards for and press **Generate cards** (or ⌘/Ctrl+Enter).
3. Edit anything that's off — click the pencil on a card.
4. Click **Basic .txt** or **Cloze .txt**, download, then in Anki: **File → Import**.

Basic and Cloze notes must be imported as separate files, because a `.txt` import carries
one note type. The header lines in the export set the note type and tags column for you.

### Install it as an app

The site is a PWA. Chrome and Edge show an **Install** button in the header; on iOS use
Safari's **Share → Add to Home Screen**. Installed, it opens in its own window and the
interface works offline — your saved cards and the export are all local. Generating new
cards still needs a connection, since that calls the Claude API.

## About the API key

The key is stored in `localStorage` in your browser and never leaves it except as the
auth header on requests to Anthropic. Two consequences worth knowing:

- Anyone with access to your browser profile can read it. Treat it like a saved password.
- Browser-side keys can't be scoped per site, so use a key you're willing to rotate, and
  set a spend limit on it in the Anthropic console.

The deployed site contains no key of its own — every visitor supplies their own.

## Models and cost

Pick a model in Settings:

| Model | When |
|---|---|
| `claude-opus-5-5` (default) | Best nuance on synonym sets and register distinctions |
| `claude-sonnet-5-5` | Good balance, noticeably cheaper |
| `claude-haiku-5-5` | Straight vocabulary lists, cheapest |

Requests run with adaptive thinking at `high` effort and stream the response, so cards
appear as they're written. For Opus and Sonnet the request also enables Anthropic's
server-side refusal fallback, so a false-positive policy decline is retried on another
model instead of failing.

## Theme

The interface uses [Catppuccin Macchiato](https://github.com/catppuccin/catppuccin). The
full palette is declared once as Tailwind theme tokens in `src/index.css`, so every colour
in the app is a `ctp-*` utility (`bg-ctp-base`, `text-ctp-subtext0`, `border-ctp-surface0`)
and no raw hex appears in a component.

Surfaces go `mantle` (page) → `base` (cards) → `surface0`/`surface1` (borders, hover).
Mauve is the accent; Basic cards are tagged yellow, Cloze blue, destructive actions red.
To switch flavour, replace the hex values in the `@theme` block with another Catppuccin
flavour — nothing else needs to change.

## Development

```bash
npm install
npm run dev      # http://localhost:5173/Anki_generator/
npm test         # parser + export unit tests
npm run build    # production build into dist/
npm run preview  # serve the built site
```

Requires Node 22+.

The base path defaults to `/Anki_generator/` to match GitHub Pages. For a custom domain
or a different repo name, override it:

```bash
BASE_PATH=/ npm run build
```

### Layout

```
src/
  App.tsx                 top-level state: cards, settings, generation, export
  types.ts                Card / Settings types
  components/
    CardRow.tsx           one card, display and edit modes
    ClozeText.tsx         renders {{c1::…}} deletions as React nodes, never innerHTML
    ExportModal.tsx       export preview, copy and download
    SettingsPanel.tsx     API key and model
    UpdatePrompt.tsx      service-worker "new version available" bar
  lib/
    prompt.ts             the system prompt that defines the card format
    generate.ts           Claude call (streaming), error mapping, model list
    parse.ts              model output -> card objects
    anki.ts               card objects -> Anki tab-separated import
    storage.ts            localStorage for cards and settings
    download.ts           file download and clipboard
    useInstallPrompt.ts   PWA install prompt
```

The model is asked for plain-text `FIELD: value` blocks separated by `---`, not JSON.
German cards are full of quotation marks („ " « ») and newlines, which make JSON output
fragile; with line-delimited fields nothing needs escaping. `parse.ts` is the other half
of that contract and is the most-tested file in the project.

### Deployment

`.github/workflows/deploy.yml` builds and publishes to GitHub Pages on every push to
`main`, and can be run by hand from the Actions tab. Pages must be set to deploy from
**GitHub Actions** (Settings → Pages → Source).

`.github/workflows/ci.yml` runs typecheck, tests and a build on other branches and pull
requests.

## License

MIT
