# Bunny Tools Voice Settings + Text-to-Speech

## Goal

Add a bunny-tools-scoped voice configuration page (browser SpeechSynthesis) and reusable text-to-speech utilities, then wire read-aloud controls into Job Posting interview questions, Music & Poem, and Article outputs.

## Scope and Boundaries

- Everything lives under `src/modules/bunny-tools` plus one App Router page route.
- Use the browser Web Speech API (`window.speechSynthesis` / `SpeechSynthesisUtterance`); no server calls, API keys, or new dependencies.
- Persist configuration in the existing `BunnyToolsDB` Dexie database so it is local to Bunny Tools and reactive via `dexie-react-hooks`.
- Speech is client-only. All speech code must guard against SSR and unsupported browsers.
- Do not add audio/TTS outside bunny-tools (bunny-dev, bunny-studio, shared modules stay untouched).

## Data Model and Persistence

Add a singleton `voiceSettings` table to `BunnyToolsDB`:

- `src/modules/bunny-tools/src/modules/voice/BTVoice.Types.ts`
  - `BT_VOICE_SETTINGS_KEY = "global"`
  - `BTVoiceSettings`: `{ key: string; voiceURI?: string; rate: number; pitch: number; favoriteVoiceURIs: string[]; updatedAt: string }`
  - Defaults: `rate = 1`, `pitch = 1`, `favoriteVoiceURIs = []`, no selected voice (browser default).
  - Bounds: rate `0.5–2`, pitch `0–2`; helpers to clamp/normalize values and dedupe favorite URIs.
- `src/modules/bunny-tools/src/BTDatabase.ts`
  - Add `voiceSettings!: Table<BTVoiceSettings, string>` and assign it in the constructor.
- `src/modules/bunny-tools/src/BTMigration.ts`
  - Add `db.version(3).stores({ voiceSettings: "key" })`. Do not modify earlier versions so existing local data upgrades in place.
- `src/modules/bunny-tools/src/modules/voice/BTVoiceSettings.Context.tsx`
  - `BTVoiceSettingsProvider` uses `useLiveQuery(() => btDB.voiceSettings.get(BT_VOICE_SETTINGS_KEY))`, merges with defaults, exposes `{ voiceSettings, loading, updateVoiceSettings(patch), resetVoiceSettings() }`.
  - Writes are read-modify-write safe (or Dexie `update`), always normalized/clamped and stamped with `updatedAt`.
  - Export `useBTVoiceSettings()` throwing outside the provider, matching `BTAISettings.Context.tsx`.
  - Wrap the app in `src/app/modules/bunny-tools/layout.tsx` with `BTVoiceSettingsProvider` alongside `BTAISettingsProvider`.

## Voice Utilities

Directory: `src/modules/bunny-tools/src/modules/voice/`

### `BTVoice.Speech.ts` — reusable, React-free speech utilities

- `btSpeechPlainText(input: string): string` — pure sanitizer that converts markdown/AI output into plain prose before speaking:
  - Strip fenced-code markers while keeping readable code text; strip inline backticks.
  - Convert markdown links/images to their labels/alt text; drop bare URLs.
  - Remove heading hashes, blockquote markers, list bullet markers, horizontal rules (`---`, `***`, `___`), emphasis markers (`*`, `_`, `~`), table separator rows/pipes, HTML tags, and zero-width characters.
  - Keep sentence punctuation (`. ! ? , ; :`) for natural prosody; collapse excess whitespace/blank lines.
  - Must be safe on server (no DOM APIs) and return `""` for empty/symbol-only input.
- `btSpeechChunks(text: string): string[]` — split sanitized text into sequential chunks of roughly ≤180–200 chars at sentence/clause boundaries so long articles do not hit browser utterance cutoffs.
- Browser voice helpers:
  - `btListVoices()`: safe wrapper around `speechSynthesis.getVoices()`.
  - `btResolveVoice(settings, voices)`: resolve selected `voiceURI`; fall back to first available starred voice, then a voice matching browser language, then browser default; never throw when the selected voice disappeared.
- `btLoadVoiceSettings(): Promise<BTVoiceSettings>` — reads and normalizes the Dexie singleton for non-React callers.
- Module-level playback controller (single active sequence, subscriber state for React via `useSyncExternalStore`):
  - Snapshot shape includes `status: "idle" | "playing" | "paused"`, `activeId`, `activeLabel?`, and optional error/unavailable-voice note.
  - API: `btSpeak({ id, text, settings? })` (sanitizes/chunks automatically), `btPauseSpeech()`, `btResumeSpeech()`, `btStopSpeech()`, `btSubscribeSpeech(listener)`, `btGetSpeechSnapshot()`.
  - Starting a new `id` cancels the current utterance/queue; same `id` behaves as toggle/resume where the control chooses.
  - Speak chunks one at a time via `onend`; publish `idle` on completion/cancel/error.
  - `pause()`/`resume()` use the browser API, but track the current chunk index; if resume is stuck/not speaking, cancel and restart from the current chunk (known Chrome pause/resume quirk).
  - Apply voice, rate, and pitch to each utterance. Use the settings snapshot captured at speak start; later setting changes affect subsequent playback, not the in-flight sequence.
  - Guard `typeof window === "undefined"` and missing `speechSynthesis`; expose `btSpeechSupported()`.
- `BTVoice.Voices.ts` — `useBTVoices()` hook that loads `btListVoices()` after mount, re-reads on `voiceschanged`, and cleans up the listener. Do not call `getVoices()` during render/SSR.

### `BTVoice.Controls.tsx` — reusable UI control

- `BTReadAloudButton` props: `text: string`, optional `id`, `label`, `compact?: boolean`, `showStop?: boolean`, `className`.
  - Uses `useId()` for a stable id when none is supplied, `useBTVoiceSettings()` for config, and the speech controller snapshot.
  - Renders a play icon when idle, pause icon while playing, play/resume icon while paused; accessible `aria-label`/`title` (e.g. “Read question aloud”, “Pause reading”, “Resume reading”).
  - `compact` renders an icon-only button (for question lists). Non-compact renders icon + text label.
  - When `showStop` is true and this control is active, render a separate stop button.
  - Disabled with explanatory tooltip when speech is unsupported or sanitized text is empty.
  - On unmount, if this control's id is the active sequence, stop speech so switching tabs/views/saved outputs does not leave orphaned audio.
  - Surface no-voice/unavailable-selected-voice state without blocking playback.

## Voice Settings UI

- Add route `src/app/modules/bunny-tools/voice/page.tsx` rendering `BTVoiceSettingsComponent` (mirror `ai-settings/page.tsx`).
- Add sidebar nav item under the existing `configure` section in `src/modules/bunny-tools/src/modules/shell/BTShell.config.ts`: `{ href: "/modules/bunny-tools/voice", label: "Voice", icon: Volume2 }` (use a lucide icon such as `Volume2`/`AudioLines`).
- `BTVoiceSettings.Component.tsx`:
  - Header “Voice Settings” with short explanation that voices come from the browser and settings apply only to Bunny Tools.
  - Unsupported-browser banner if `btSpeechSupported()` is false; controls disabled.
  - Voice selector populated from `useBTVoices()`; show voice name, language, and “Local”/“Online” if available. Sort starred voices first and mark them with a star. Empty voice list falls back to “Browser default” and explains voices may load asynchronously.
  - Star toggle for the currently selected voice (adds/removes its `voiceURI` in `favoriteVoiceURIs`); also allow unstarring from a compact starred-voices list/chips. Keep selection independent of starring.
  - If the saved selected voice is not in the current browser list, show a small notice that it is unavailable and playback will use a fallback.
  - Sample sentence input (default e.g. “Hello! This is how I sound in Bunny Tools.”), with Preview Play/Pause and Stop controls using the reusable controller/button. Preview uses current draft values.
  - Speed (rate) and Pitch (tone) sliders with numeric readouts and defaults reset (`0.5–2.0` rate, `0–2.0` pitch). Keep local draft values; persist via debounced `updateVoiceSettings` for slider drags and immediately for select/star actions. Stop any active preview when the draft changes or the page unmounts.
  - Reset-to-defaults button.
  - Settings are stored locally in IndexedDB note, consistent with AI settings page.

## Integrations

All outputs receive settings via the layout provider and speak through `BTReadAloudButton`; saved-output views reuse them automatically.

1. **Job Posting interview questions** — `src/modules/bunny-tools/src/modules/tools/job-posting/BTJobPosting.Output.tsx`
   - In `InterviewQuestionItem`, add a compact icon-only `BTReadAloudButton` next to the tip button (or question text) with `text={item.question}`.
   - Play/pause toggles that question; switching difficulty/tab or regenerating unmounts and stops it. Do not include `item.tip` in spoken text.

2. **Music & Poem** — `src/modules/bunny-tools/src/modules/tools/music-poem/BTMusicPoem.Output.tsx`
   - Add a non-compact `BTReadAloudButton` with `showStop` in the header beside `BTInlineCopyButton`.
   - Build spoken text from title + section labels + section contents; exclude `changeNotes` (AI meta).

3. **Article** — `src/modules/bunny-tools/src/modules/tools/article/BTArticle.Output.tsx`
   - Add a non-compact `BTReadAloudButton` with `showStop` in the header near the title.
   - Build spoken text from title, subtitle, and each section heading + markdown content; exclude slug, meta description, tags, and reading time. Sanitizer strips markdown markers. Read-mode generated articles use this same output view, so they work without extra changes.

## Public Exports and Docs

- Export client-safe voice types, settings context hook, sanitizer/chunk helpers, and `BTReadAloudButton` from `src/modules/bunny-tools/src/index.ts` as appropriate (do not export server-only code).
- Update `src/modules/bunny-tools/README.md`: add the `voiceSettings` table/route/module, remove “audio/TTS” from the v1 out-of-scope note, and mention read-aloud controls for the three tools.

## Failure Modes to Handle

- SSR/no `window` or unsupported browser: no crash; buttons disabled, settings page explains why.
- Voices load asynchronously or list is empty: subscribe to `voiceschanged`; allow speaking with browser default.
- Selected voice missing after browser/OS change: fallback chain, keep saved URI, show notice.
- Long article/text cutoff: sequential sentence-sized chunks, advance on `onend`, cancel all chunks on stop.
- Pause/resume quirk: track chunk index and restart current chunk if resume does not resume.
- Multiple controls/screens: one global sequence at a time; starting another stops previous; unmount active control stops speech.
- Empty/symbol-only text after sanitization: disable/no-op instead of speaking blank content.
- Mid-playback settings changes: current sequence uses its start snapshot; next playback uses updated config.

## Validation

- Run `npm run lint`, `npx tsc --noEmit`, and `npm run build`.
- Browser smoke test (Chromium/Edge, ideally Firefox too):
  - Open Configure → Voice; verify voices populate, select a voice, star/unstar favorites, reload and confirm persistence and favorites-first ordering.
  - Preview sample with speed/pitch changes; verify play/pause/resume/stop, reset defaults, and stop on navigation.
  - Confirm IndexedDB upgrade from existing v2 `BunnyToolsDB` keeps AI settings/agents/etc. intact.
  - Job Posting: play/pause each interview question, start a second question, switch difficulty tabs, regenerate questions — only one sequence plays and switching stops previous.
  - Music & Poem and Article: read aloud full output with play/pause/stop; verify markdown headings, bullets, links, emphasis, code fences, and horizontal rules are not spoken as symbols.
  - Verify a previously saved output in the Library/context Saved dropdown still renders and can read aloud.
  - Sanity-check sanitized text for each tool’s sample output (no `#`, `*`, backticks, `---`, URLs, table pipes; punctuation preserved).
- Manual unsupported/empty-voice simulation where practical (e.g. temporarily stubbing `speechSynthesis`) to confirm graceful disabled states and no runtime errors.
