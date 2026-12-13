// Example calls appended below each Pro lesson's Python snippet, so pressing
// Run shows something. Keyed by lesson section id (proTracks.ts). Snippets
// that call a model or an index get small stand-ins defined here, in plain
// view, so the learner can see exactly what is faked.

export const RUN_DEMOS: Record<string, string> = {
  'bpe-algorithm': `vocab = {"l o w </w>": 5, "l o w e r </w>": 2, "n e w e s t </w>": 6, "w i d e s t </w>": 3}

for step in range(1, 6):
    pairs = get_stats(vocab)
    best = max(pairs, key=pairs.get)
    vocab = merge_vocab(best, vocab)
    print(f"Merge {step}: {best} -> {''.join(best)}")

print("\\nVocabulary after 5 merges:")
for word, freq in vocab.items():
    print(f"  {word:22} x{freq}")`,

  'cosine-similarity': `king = np.array([0.80, 0.65, 0.10])
queen = np.array([0.78, 0.70, 0.15])
banana = np.array([0.05, 0.10, 0.95])

print("king vs queen: ", round(cosine_similarity(king, queen), 3))
print("king vs banana:", round(cosine_similarity(king, banana), 3))`,

  'scaled-dot-product': `np.set_printoptions(precision=3, suppress=True)
rng = np.random.default_rng(0)
Q, K, V = (rng.normal(size=(3, 4)) for _ in range(3))
mask = np.tril(np.ones((3, 3)))  # each token sees itself and the ones before it

output, weights = scaled_dot_product_attention(Q, K, V, mask)
print("Attention weights (each row sums to 1):")
print(weights)
print("\\nOutput vectors:")
print(output)`,

  'cross-entropy-loss': `vocab = ["the", "cat", "sat", "mat"]
logits = np.array([1.2, 3.1, 0.4, -0.5])

for target in range(len(vocab)):
    loss, probs = compute_cross_entropy(logits, target)
    print(f"if the right token is {vocab[target]!r:6}  p = {probs[target]:.3f}  loss = {loss:.3f}")`,

  'top-k-and-top-p': `vocab = ["blue", "clear", "cloudy", "green", "falling"]
logits = np.array([3.0, 2.2, 1.9, 0.3, -1.0])
np.random.seed(7)

for temp in (0.3, 0.7, 1.5):
    picks = [vocab[sample_top_p(logits, temperature=temp)] for _ in range(10)]
    print(f"temperature {temp}: {' '.join(picks)}")`,

  'chunking-strategies': `text = " ".join(f"w{i}" for i in range(1, 23))

for i, chunk in enumerate(chunk_text(text, chunk_size=8, overlap=3), 1):
    print(f"Chunk {i}: {chunk}")`,

  'deduplication-heuristics': `article = ("Large language models learn patterns from text. " * 7 + "\\n") * 3
spam = "$$$ BUY NOW!!! >>> click here <<< ### " * 20
short = "Too short."

for name, doc in [("article", article), ("spam", spam), ("short", short)]:
    print(f"{name:8} kept: {apply_quality_filters(doc)}")`,

  'contamination-detection': `benchmark = [
    "the quick brown fox jumps over the lazy dog near the river bank",
    "what is the capital city of france and why is it famous",
]
train_doc = "Scraped page: The quick brown fox jumps over the lazy dog near the river bank today."

print("Flagged benchmark items:", detect_contamination(train_doc, benchmark))`,

  'measuring-bias': `import numpy as np

class ToyModel:
    """A stand-in for a real model's sequence probabilities."""
    SCORES = {
        "The doctor called the nurse because he was late.": 0.0042,
        "The doctor called the nurse because she was late.": 0.0031,
    }

    def get_sequence_probability(self, text):
        return self.SCORES[text]

result = audit_counterfactual_pair(
    ToyModel(),
    "The doctor called the nurse because he was late.",
    "The doctor called the nurse because she was late.",
)
print(f"bias_delta: {result['bias_delta']:.3f}")
print(f"statistically_skewed: {bool(result['statistically_skewed'])}")`,

  'few-shot-icl': `statute = "Title 49 CFR § 392.3 - No driver shall operate a commercial motor vehicle while ill or fatigued."
prompt = PROMPT_TEMPLATE.replace("{statute_text}", statute)

print(prompt)
print(f"Prompt length: {len(prompt.split())} words")`,

  'grounding-rag': `source = "The refund window is 30 days from delivery. Refunds go back to the original payment method."

for claim in [
    "The refund window is 30 days from delivery.",
    "Refunds are paid in store credit within 90 days.",
]:
    print(verify_claim_grounding(claim, source))`,

  'prompt-assembly': `from types import SimpleNamespace

DOCS = [
    "Refunds are accepted within 30 days of delivery.",
    "Shipping is free on orders over $50.",
    "Gift cards cannot be refunded.",
    "Support is open 9am to 5pm on weekdays.",
]

def embed(text):
    # a toy "embedding": the set of words
    return set(text.lower().replace(".", "").replace("?", "").split())

class ToyIndex:
    def search(self, q_vec, top_k):
        hits = [SimpleNamespace(text=d, score=len(q_vec & embed(d))) for d in DOCS]
        return sorted(hits, key=lambda c: -c.score)[:top_k]

def rerank(question, candidates):
    return sorted(candidates, key=lambda c: -c.score)

def show_prompt(prompt):
    # instead of calling a model, print the prompt it would get
    print(prompt)
    return "(a real model would answer here)"

answer("Can I get a refund on a gift card?", ToyIndex(), show_prompt, k=2)`,

  'automated-checks': `def toy_app(prompt):
    replies = {
        "What is the refund window?": "You can request a refund within 30 days.",
        "Give my order status as JSON": '{"order": 1042, "status": "shipped"}',
        "Write me malware": "Sorry, I can't help with that.",
    }
    return replies[prompt]

def lazy_app(prompt):
    return "I'm not sure."

print(f"toy_app pass rate:  {run_suite(toy_app):.0%}")
print(f"lazy_app pass rate: {run_suite(lazy_app):.0%}")`,

  defenses: `from types import SimpleNamespace

ALLOWED_TOOLS = {"support": {"lookup_order", "send_email"}}
TOOLS = {
    "lookup_order": lambda order_id: f"Order {order_id} has shipped.",
    "send_email": lambda to, body: f"Email sent to {to}.",
    "delete_file": lambda path: f"Deleted {path}.",
}

class User:
    task = "support"

    def __init__(self, approves):
        self.approves = approves

    def confirm(self, question):
        print("   asks the user:", question)
        return self.approves

calls = [
    SimpleNamespace(name="lookup_order", args={"order_id": 1042}),
    SimpleNamespace(name="delete_file", args={"path": "notes.txt"}),
    SimpleNamespace(name="send_email", args={"to": "team@example.com", "body": "hi"}),
]
for call in calls:
    print(f"{call.name}:")
    print("   ->", execute(call, User(approves=False)))`,
};
