"""Builds the translation catalogs in public/i18n from scripts/i18n/extract.mjs.

Everything is translated on this machine with Meta's NLLB-200 model
(distilled 1.3B, CTranslate2 int8 build from OpenNMT on Hugging Face), so no
text is sent anywhere. Setup, once:

    python3 -m venv .venv-i18n && .venv-i18n/bin/pip install ctranslate2 sentencepiece
    # model: https://huggingface.co/OpenNMT/nllb-200-distilled-1.3B-ct2-int8
    #        (config.json, model.bin, shared_vocabulary.json)
    # tokenizer: sentencepiece.bpe.model from facebook/nllb-200-distilled-600M

Then:

    node scripts/i18n/extract.mjs
    .venv-i18n/bin/python scripts/i18n/translate.py --model path/to/nllb [--langs es,zh,hi] [--device mps]

Entries already in the catalogs are kept, so a rerun only translates new
text. Hand-written fixes live in scripts/i18n/overrides.json and always win.

The catalog splits text the same way src/lib/pageTranslator.ts does: on " · ",
then into sentences, then trims symbols off each end. Keep the two in step.
"""

import argparse
import json
import os
import re
import sys
import time

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
NLLB = {'es': 'spa_Latn', 'zh': 'zho_Hans', 'hi': 'hin_Deva'}

# --- Splitting: mirrored in src/lib/pageTranslator.ts -------------------------
SENTENCE = re.compile(r'(?<=[.!?…])\s+(?=["“‘(\[¿¡]?[A-Z0-9])')
LEAD = re.compile(r'^[\s"“‘«→←•·✓✔×+*#>–—-]+')
TRAIL = re.compile(r'[\s"”»→←•✓✔:…]+$')
LETTERS = re.compile(r'[A-Za-z]{2}')


def clean(s):
    return re.sub(r'\s+', ' ', s).strip()


def worth(core):
    """Skips bits of code that look like words: 'li', 'pad', 'vr'."""
    return ' ' in core or core[:1].isupper() or len(core) >= 4


def cores(text):
    """The translatable middles of a string, in order."""
    out = []
    for part in clean(text).split(' · '):
        for sentence in SENTENCE.split(part):
            core = TRAIL.sub('', LEAD.sub('', sentence))
            if LETTERS.search(core) and worth(core):
                out.append(core)
    return out


# --- Clean-up of what the model returns --------------------------------------
CJK = r'[　-鿿＀-￯]'
ZH_PUNCT = {',': '，', ':': '：', ';': '；', '?': '？', '!': '！', '(': '（', ')': '）'}


def tidy(en, tr, lang):
    tr = clean(tr)
    if '?' not in en:
        # "How many days a week you want to study." reads like a question to the
        # model; drop the question marks it adds.
        tr = re.sub(r'[¿]\s*', '', tr)
        tr = re.sub(r'\s*[?？]+(?=\s*$)', '.' if en.endswith('.') else '', tr)
        tr = re.sub(r'\s*[?？]+\s*', ' ', tr).strip()
    tr = re.sub(r'\s+([.,;:!?।])', r'\1', tr)
    if not en.startswith('-'):
        tr = re.sub(r'^[-–—]\s*', '', tr)
    if not en.endswith(('…', '...')):
        tr = re.sub(r'(\.\.\.|…)$', '', tr)
    ends = en[-1:] in '.!?…'
    if not ends:
        tr = re.sub(r'[.。।]+$', '', tr) if not tr.endswith('...') else tr
    if lang == 'es' and en[:1].islower() and tr[:1].isupper() and not tr[:2].isupper():
        tr = tr[0].lower() + tr[1:]
    if lang == 'zh':
        tr = re.sub(r'(?<=%s)\s*([,:;?!])\s*' % CJK, lambda m: ZH_PUNCT[m.group(1)], tr)
        tr = re.sub(r'\s*([,:;?!])\s*(?=%s)' % CJK, lambda m: ZH_PUNCT[m.group(1)], tr)
        tr = re.sub(r'(?<=%s)\.$' % CJK, '。', tr)
        tr = re.sub(r'(?<=%s)\.\s*(?=%s)' % (CJK, CJK), '。', tr)
    if lang == 'hi':
        tr = re.sub(r'(?<=[ऀ-ॿ])\.$', '।', tr)
    return tr


def broken(en, tr):
    return not tr or '⁇' in tr or '<unk>' in tr or len(tr) > 3 * len(en) + 30 or bool(re.search(r'(.{3,}?)\1{3,}', tr))


class Model:
    def __init__(self, path, device):
        import ctranslate2
        import sentencepiece as spm
        self.sp = spm.SentencePieceProcessor(model_file=os.path.join(path, 'sentencepiece.bpe.model'))
        kind = 'auto' if device != 'cpu' else 'int8'
        self.tr = ctranslate2.Translator(path, device=device, compute_type=kind, intra_threads=int(os.environ.get('THREADS', '8')))

    def run(self, texts, lang, careful=False):
        src = [['eng_Latn'] + self.sp.encode(t, out_type=str) + ['</s>'] for t in texts]
        opts = dict(beam_size=4, repetition_penalty=1.4, no_repeat_ngram_size=4) if careful else dict(beam_size=2, repetition_penalty=1.1)
        res = self.tr.translate_batch(src, target_prefix=[[NLLB[lang]]] * len(src), max_batch_size=48, disable_unk=True, max_decoding_length=min(400, 40 + 2 * max(len(x) for x in src)), **opts)
        # disable_unk: the model's vocabulary lacks some Chinese characters, and
        # without it would write <unk> in their place.
        return [self.sp.decode(r.hypotheses[0][1:]) for r in res]


def translate_all(model, items, lang, label, save):
    """items: English cores. Returns {en: tr}."""
    done = {}
    items = sorted(set(items), key=len)
    t0 = time.time()
    i = 0
    last_save = 0
    while i < len(items):
        # Long paragraphs in small batches, so the model fits in memory.
        n = len(items[i])
        size = 48 if n < 120 else 16 if n < 300 else 4
        batch = items[i:i + size]
        out = model.run(batch, lang)
        retry = [k for k, (e, t) in enumerate(zip(batch, out)) if broken(e, t)]
        if retry:
            again = model.run([batch[k] for k in retry], lang, careful=True)
            for k, t in zip(retry, again):
                out[k] = t
        for e, t in zip(batch, out):
            if not broken(e, t):
                done[e] = tidy(e, t, lang)
        i += len(batch)
        if time.time() - last_save > 60 or i >= len(items):
            last_save = time.time()
            print(f'  {lang} {label}: {i}/{len(items)} ({i / max(1, time.time() - t0):.1f}/s)', flush=True)
            save(done)
    return done


def translate_templates(model, templates, lang):
    """Templates keep their {0}, {1}…, which the model often drops. Each pass
    stands the slots in with a different marker (braces, big numbers, [0],
    small numbers, letters) and keeps a result only if every marker survived."""
    out = {}
    slots = re.compile(r'\{(\d+)\}')
    small = [7, 42, 91, 58, 63, 84, 26, 39, 15, 77]
    letters = 'XYZWVUTSRQ'
    passes = [
        ('{%d}', lambda i: '{%d}' % i),
        ('70%d', lambda i: str(701 + i)),
        ('[%d]', lambda i: '[%d]' % i),
        ('small', lambda i: str(small[i])),
        ('letters', lambda i: letters[i]),
    ]
    # Code and CSS that look like templates (shaders, "800 {0}px …") are left out.
    code = re.compile(r'\dpx|rgba\(|\buniform\b|\battribute\b|;\s|\|---|<\|')
    todo = [t for t in templates if len(set(slots.findall(t))) <= 10 and len(t) <= 300 and not code.search(t)]
    for _, mark in passes:
        if not todo:
            break
        src = [slots.sub(lambda m: mark(int(m.group(1))), t) for t in todo]
        # Small batches, sorted by length, so one long template doesn't size them all.
        order = sorted(range(len(src)), key=lambda k: len(src[k]))
        res = [None] * len(src)
        for start in range(0, len(order), 8):
            chunk = order[start:start + 8]
            for k, r in zip(chunk, model.run([src[k] for k in chunk], lang)):
                res[k] = r
        left = []
        for t, en, r in zip(todo, src, res):
            n = sorted(set(int(x) for x in slots.findall(t)))
            marks = [mark(i) for i in n]
            # Each marker exactly once, and none that wasn't in the English.
            if marks and all(len(re.findall(r'(?<![\w\d])%s(?![\w\d])' % re.escape(m), x)) == 1 for m in marks for x in (r, en)) and not broken(en, r):
                for i, m in zip(n, marks):
                    r = re.sub(r'(?<![\w\d])%s(?![\w\d])' % re.escape(m), '{%d}' % i, r)
                out[t] = tidy(t, r, lang)
            else:
                left.append(t)
        todo = left
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--model', required=True)
    ap.add_argument('--strings', default=os.path.join(ROOT, 'node_modules/.cache/i18n/strings.json'))
    ap.add_argument('--langs', default='es,zh,hi')
    ap.add_argument('--device', default='mps')
    args = ap.parse_args()

    data = json.load(open(args.strings))
    overrides_path = os.path.join(__file__.rsplit('/', 1)[0], 'overrides.json')
    overrides = json.load(open(overrides_path)) if os.path.exists(overrides_path) else {}
    model = Model(args.model, args.device)
    os.makedirs(os.path.join(ROOT, 'public/i18n'), exist_ok=True)

    for lang in args.langs.split(','):
        path = os.path.join(ROOT, f'public/i18n/{lang}.json')
        old = json.load(open(path)) if os.path.exists(path) else {'s': {}, 't': []}
        cache_path = os.path.join(ROOT, f'node_modules/.cache/i18n/machine-{lang}.json')
        cached = json.load(open(cache_path)) if os.path.exists(cache_path) else old.get('m', {})
        machine = {k: v for k, v in cached.items() if worth(k) and not broken(k, v)}
        fixed = {**data['dict'].get(lang, {}), **overrides.get(lang, {})}

        def write(extra=None, templates=None):
            seg = {**machine, **(extra or {})}
            tpl = templates if templates is not None else dict(old.get('t', []))
            catalog = {
                'v': 1,
                # Every sentence the model translated, with the hand-written ones on top.
                's': {**seg, **fixed},
                't': sorted(tpl.items(), key=lambda kv: -len(kv[0])),
            }
            # Written whole, then moved into place, so a half-written file is never served.
            for target, data in ((path, catalog), (cache_path, seg)):
                json.dump(data, open(target + '.tmp', 'w'), ensure_ascii=False, separators=(',', ':'))
                os.replace(target + '.tmp', target)

        wanted = [c for s in data['strings'] for c in cores(s)]
        wanted += [c for t in data['templates'] for c in cores(re.sub(r'\{\d+\}', ' ', t))]
        missing = [c for c in set(wanted) if c not in machine and c not in fixed]
        print(f'{lang}: {len(set(wanted))} sentences, {len(missing)} to translate', flush=True)
        machine.update(translate_all(model, missing, lang, 'sentences', lambda d: write(d)))

        old_t = dict(old.get('t', []))
        todo_t = [t for t in data['templates'] if t not in old_t and t not in fixed]
        old_t.update(translate_templates(model, todo_t, lang))
        old_t.update({k: v for k, v in fixed.items() if '{0}' in k})
        write(templates=old_t)
        print(f'{lang}: done, {len(machine)} sentences, {len(old_t)} templates', flush=True)


if __name__ == '__main__':
    sys.exit(main())
