import { useMemo, useState } from 'react';
import { Braces, CheckCircle2, Eye, EyeOff, Sparkles } from 'lucide-react';
import { decode, decodeGenerator, encode } from 'gpt-tokenizer';

type TokenizerVisualizerProps = {
  onComplete?: () => void;
};

type Preset = {
  label: string;
  text: string;
  note: string;
};

const PRESETS: Preset[] = [
  {
    label: 'Rare words',
    text: 'Antidisestablishmentarianism and pneumonoultramicroscopicsilicovolcanoconiosis.',
    note: 'Rare or newly coined words are often split into several subword pieces. That lets a finite vocabulary handle unfamiliar language, but the pieces are not always intuitive.',
  },
  {
    label: 'Numbers',
    text: 'Invoice #004281 costs $1,234.56; 17 × 29 = 493.',
    note: 'Numbers, commas, decimals, and symbols can break apart in surprising places. This is one reason arithmetic from language models can be fragile.',
  },
  {
    label: 'Emoji',
    text: 'A tiny robot 🤖 writes a haiku about pizza 🍕✨',
    note: 'Emoji and other Unicode sequences may require several tokens. What looks like one character to us is not necessarily one discrete unit to a tokenizer.',
  },
  {
    label: 'Code',
    text: 'const total = prices.reduce((sum, price) => sum + price, 0);',
    note: 'Code includes repeated punctuation and naming patterns. Tokenizers that see those patterns often can represent code efficiently, which matters for context and cost.',
  },
  {
    label: 'Non-English',
    text: 'La inteligencia artificial puede ayudar a las personas a aprender.',
    note: 'Token counts vary by language and script because the vocabulary was learned from uneven source data. A “word” is not a consistent billing or context unit.',
  },
];

const TOKEN_COLORS = [
  '#58a6ff', '#3fb950', '#d29922', '#f778ba', '#a371f7', '#39c5cf', '#ff9b68', '#79c0ff', '#7ee787', '#ffa657',
];

function visibleWhitespace(value: string) {
  return value.replace(/ /g, '·').replace(/\t/g, '⇥').replace(/\n/g, '↵\n');
}

export default function TokenizerVisualizer({ onComplete }: TokenizerVisualizerProps) {
  const [text, setText] = useState('Tokenizers turn text into the numbers a language model can process.');
  const [showWhitespace, setShowWhitespace] = useState(false);
  const [activePreset, setActivePreset] = useState<Preset | null>(null);
  const [completed, setCompleted] = useState(false);

  const tokens = useMemo(() => {
    try {
      return encode(text).map((id, index) => ({ id, index, value: decode([id]) }));
    } catch {
      return [];
    }
  }, [text]);

  // A BPE token may stop in the middle of a multi-byte Unicode character.
  // The generator keeps those byte fragments together for readable text.
  const displayPieces = useMemo(
    () => Array.from(decodeGenerator(tokens.map((token) => token.id))),
    [tokens],
  );

  const choosePreset = (preset: Preset) => {
    setText(preset.text);
    setActivePreset(preset);
  };

  const finishLab = () => {
    if (completed) return;
    setCompleted(true);
    onComplete?.();
  };

  return (
    <section className="not-prose rounded-xl border border-[var(--pro-border)] bg-[var(--pro-bg-secondary)] overflow-hidden shadow-sm">
      <div className="flex flex-col gap-3 border-b border-[var(--pro-border)] bg-[var(--pro-bg-tertiary)]/60 p-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[var(--pro-accent)]">
            <Braces className="h-3.5 w-3.5" /> Interactive lab 01
          </div>
          <h3 className="mt-1 text-lg font-bold text-[var(--pro-text)]">Tokenizer Visualizer</h3>
          <p className="mt-1 text-xs leading-relaxed text-[var(--pro-text-muted)]">
            Real browser-side BPE via <span className="font-mono text-[var(--pro-text)]">gpt-tokenizer</span> using its o200k_base encoding.
          </p>
        </div>
        <div className="rounded-md border border-[var(--pro-border)] bg-[var(--pro-bg)] px-3 py-2 text-center font-mono">
          <span className="block text-xl font-bold text-[var(--pro-accent)]">{tokens.length}</span>
          <span className="text-[10px] uppercase tracking-wider text-[var(--pro-text-subtle)]">tokens</span>
        </div>
      </div>

      <div className="space-y-5 p-5">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => choosePreset(preset)}
              className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                activePreset?.label === preset.label
                  ? 'border-[var(--pro-accent)] bg-[var(--pro-accent-bg)] text-[var(--pro-accent)]'
                  : 'border-[var(--pro-border)] bg-[var(--pro-bg)] text-[var(--pro-text-muted)] hover:border-[var(--pro-accent-muted)] hover:text-[var(--pro-text)]'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <label className="block space-y-2">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-[var(--pro-text-muted)]">Input text</span>
          <textarea
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setActivePreset(null);
            }}
            rows={4}
            spellCheck={false}
            className="w-full resize-y rounded-lg border border-[var(--pro-border)] bg-[var(--pro-bg)] p-3 font-mono text-sm leading-relaxed text-[var(--pro-text)] outline-none transition-colors focus:border-[var(--pro-accent)]"
            aria-label="Text to tokenize"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[var(--pro-text-muted)]">Each colored span is a tokenizer unit, not necessarily a word or character.</p>
          <button
            type="button"
            onClick={() => setShowWhitespace((value) => !value)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--pro-border)] px-2.5 py-1.5 text-xs text-[var(--pro-text-muted)] transition-colors hover:text-[var(--pro-text)]"
          >
            {showWhitespace ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {showWhitespace ? 'Hide whitespace' : 'Show whitespace'}
          </button>
        </div>

        <div className="min-h-24 rounded-lg border border-[var(--pro-border)] bg-[var(--pro-bg)] p-3 font-mono text-sm leading-7 text-[var(--pro-text)] whitespace-pre-wrap break-words">
          {tokens.length > 0 ? displayPieces.map((piece, index) => (
            <span
              key={`${index}-${piece}`}
              title="Decoded tokenizer unit"
              style={{ backgroundColor: `${TOKEN_COLORS[index % TOKEN_COLORS.length]}22`, color: TOKEN_COLORS[index % TOKEN_COLORS.length] }}
              className="rounded px-0.5 outline outline-1 outline-transparent hover:outline-current cursor-help"
            >
              {showWhitespace ? visibleWhitespace(piece) : piece}
            </span>
          )) : <span className="text-[var(--pro-text-subtle)]">Enter text to inspect its tokens.</span>}
        </div>

        <div className="overflow-x-auto rounded-lg border border-[var(--pro-border)]">
          <table className="w-full min-w-[420px] text-left text-xs">
            <thead className="bg-[var(--pro-bg-tertiary)] text-[10px] font-mono uppercase tracking-wider text-[var(--pro-text-subtle)]">
              <tr><th className="px-3 py-2">#</th><th className="px-3 py-2">Token text</th><th className="px-3 py-2">Token ID</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--pro-border-subtle)] font-mono text-[var(--pro-text-muted)]">
              {tokens.map((token) => (
                <tr key={`row-${token.index}-${token.id}`}>
                  <td className="px-3 py-2 text-[var(--pro-text-subtle)]">{token.index + 1}</td>
                  <td className="px-3 py-2 text-[var(--pro-text)] whitespace-pre-wrap">{token.value.includes('�') ? 'UTF-8 byte fragment' : showWhitespace ? visibleWhitespace(token.value) : token.value || '(empty)'}</td>
                  <td className="px-3 py-2" style={{ color: TOKEN_COLORS[token.index % TOKEN_COLORS.length] }}>{token.id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-[var(--pro-accent-muted)]/40 bg-[var(--pro-accent-bg)] p-3 text-xs leading-relaxed text-[var(--pro-text-muted)]">
            <span className="font-semibold text-[var(--pro-accent)]">Why this matters</span>
            <p className="mt-1">Token count drives API cost and the space a prompt consumes in a context window. Token boundaries also make spelling, math, and unusual Unicode behavior less human-like than “one word in, one word out.”</p>
          </div>
          <div className="rounded-lg border border-[var(--pro-border)] bg-[var(--pro-bg)] p-3 text-xs leading-relaxed text-[var(--pro-text-muted)]">
            <span className="font-semibold text-[var(--pro-text)]">{activePreset ? activePreset.label : 'Try a preset'}</span>
            <p className="mt-1">{activePreset?.note ?? 'Compare the same idea written as prose, code, a number, or emoji. The tokenizer sees byte and subword patterns, not the visual units you see.'}</p>
            {displayPieces.length !== tokens.length && <p className="mt-2 text-[11px] text-[var(--pro-text-subtle)]">Some Unicode symbols span multiple byte-level tokens. Their display is grouped here to keep the original text readable; the table still lists every token ID.</p>}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[var(--pro-border-subtle)] pt-4">
          <span className={`text-xs ${completed ? 'text-[var(--pro-success)]' : 'text-[var(--pro-text-subtle)]'}`}>
            {completed ? 'Lab progress saved.' : 'Inspect a few cases, then record this lab.'}
          </span>
          <button
            type="button"
            onClick={finishLab}
            disabled={completed}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
              completed ? 'cursor-default border border-[var(--pro-success)]/40 bg-[var(--pro-success-bg)] text-[var(--pro-success)]' : 'bg-[var(--pro-accent)] text-[#0d1117] hover:bg-[var(--pro-accent)]/90'
            }`}
          >
            {completed ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
            {completed ? 'Complete' : 'Claim lab XP'}
          </button>
        </div>
      </div>
    </section>
  );
}
