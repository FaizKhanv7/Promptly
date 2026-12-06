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
    if not tr or '⁇' in tr or len(tr) > 3 * len(en) + 30 or re.search(r'(.{3,}?)\1{3,}', tr):
        return True
    # A question that wasn't asked is the model guessing.
    return '?' not in en and any(q in tr for q in '?？¿')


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
        res = self.tr.translate_batch(src, target_prefix=[[NLLB[lang]]] * len(src), max_batch_size=48, max_decoding_length=400, **opts)
        return [self.sp.decode(r.hypotheses[0][1:]) for r in res]


def translate_all(model, items, lang, label, save):
    """items: English cores. Returns {en: tr}."""
    done = {}
    items = sorted(set(items), key=len)
    t0 = time.time()
    for i in range(0, len(items), 48):
        batch = items[i:i + 48]
        out = model.run(batch, lang)
        retry = [k for k, (e, t) in enumerate(zip(batch, out)) if broken(e, t)]
        if retry:
            again = model.run([batch[k] for k in retry], lang, careful=True)
            for k, t in zip(retry, again):
                out[k] = t
        for e, t in zip(batch, out):
            if not broken(e, t):
                done[e] = tidy(e, t, lang)
        if (i // 48) % 10 == 0:
            rate = (i + len(batch)) / max(1, time.time() - t0)
            print(f'  {lang} {label}: {i + len(batch)}/{len(items)} ({rate:.1f}/s)', flush=True)
            save(done)
    return done


def translate_templates(model, templates, lang):
    """Templates keep their {0}, {1}…; the model sometimes drops braces but keeps numbers."""
    out = {}
    slots = re.compile(r'\{(\d+)\}')
    todo = list(templates)
    for attempt in ('braces', 'numbers'):
        if not todo:
            break
        if attempt == 'braces':
            src = todo
        else:
            src = [slots.sub(lambda m: str(701 + int(m.group(1))), t) for t in todo]
        res = model.run(src, lang)
        left = []
        for t, r in zip(todo, res):
            if attempt == 'numbers':
                r = re.sub(r'\b70([1-9])\b', lambda m: '{%d}' % (int(m.group(1)) - 1), r)
            want = sorted(slots.findall(t))
            if sorted(slots.findall(r)) == want and not broken(t, r):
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
        machine = {k: v for k, v in old.get('m', {}).items() if worth(k) and not broken(k, v)}
        fixed = {**data['dict'].get(lang, {}), **overrides.get(lang, {})}

        def write(extra=None, templates=None):
            seg = {**machine, **(extra or {})}
            tpl = templates if templates is not None else dict(old.get('t', []))
            catalog = {
                'v': 1,
                # Whole strings written by hand, then every sentence the model translated.
                's': {**seg, **fixed},
                't': sorted(tpl.items(), key=lambda kv: -len(kv[0])),
                'm': seg,
            }
            json.dump(catalog, open(path, 'w'), ensure_ascii=False, separators=(',', ':'))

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
