// Client side of the AI news strip: pulls the last few days of popular
// AI stories from the Hacker News search API (public, no key, and it
// allows browser requests), keeps the ones from established news outlets,
// caches the result in localStorage for an hour so a page full of visitors
// doesn't hammer the API on every load, and falls back to a small set of
// real, verified headlines if the API is ever unreachable. Every headline
// links to the outlet's own article; nothing is generated.

import { MODULES } from '../data/modules';

export type Headline = { title: string; link: string; pubDate: string; source: string };

const CACHE_KEY = 'neuron-news-cache-v2';
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const LOOKBACK_DAYS = 4;
const MAX_HEADLINES = 6;

// Verified directly (fetched, not generated). Only used if the live
// source is unreachable.
const FALLBACK_HEADLINES: Headline[] = [
  {
    title: 'Situational Awareness, star AI hedge fund that nearly imploded, now being probed by the SEC',
    link: 'https://techcrunch.com/2026/08/24/situational-awareness-star-ai-hedge-fund-that-nearly-imploded-now-being-probed-by-the-sec/',
    pubDate: 'Tue, 25 Aug 2026 00:23:12 +0000',
    source: 'TechCrunch',
  },
  {
    title: "Instinct's powerful AI assistant is raising privacy and security concerns",
    link: 'https://techcrunch.com/2026/08/24/instincts-powerful-ai-assistant-is-raising-privacy-and-security-concerns/',
    pubDate: 'Mon, 24 Aug 2026 18:03:55 +0000',
    source: 'TechCrunch',
  },
  {
    title: 'Valor, Point72 back General Intuition at $6B valuation as AI startup pushes into robotics',
    link: 'https://techcrunch.com/2026/08/24/valor-point72-back-general-intuition-at-6b-valuation-as-ai-startup-pushes-into-robotics/',
    pubDate: 'Mon, 24 Aug 2026 15:24:18 +0000',
    source: 'TechCrunch',
  },
];

// Headlines come from a third-party API and are cached in localStorage, so treat links as untrusted:
// only plain http(s) URLs are ever rendered (blocks javascript:, data:, etc.).
export function isHttpUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const { protocol } = new URL(value);
    return protocol === 'https:' || protocol === 'http:';
  } catch {
    return false;
  }
}
const withSafeLinks = (headlines: Headline[]) => headlines.filter((h) => isHttpUrl(h?.link));

// Newsrooms with editors, so a student clicking through lands on reporting
// rather than someone's repo or personal blog. Other sites only fill in
// when there aren't enough of these.
const OUTLETS: Record<string, string> = {
  'techcrunch.com': 'TechCrunch',
  'arstechnica.com': 'Ars Technica',
  'theverge.com': 'The Verge',
  'wired.com': 'Wired',
  'reuters.com': 'Reuters',
  'apnews.com': 'AP News',
  'bbc.com': 'BBC',
  'bbc.co.uk': 'BBC',
  'npr.org': 'NPR',
  'nytimes.com': 'The New York Times',
  'washingtonpost.com': 'The Washington Post',
  'theguardian.com': 'The Guardian',
  'theatlantic.com': 'The Atlantic',
  'economist.com': 'The Economist',
  'ft.com': 'Financial Times',
  'wsj.com': 'The Wall Street Journal',
  'bloomberg.com': 'Bloomberg',
  'axios.com': 'Axios',
  'cnbc.com': 'CNBC',
  'cnn.com': 'CNN',
  'businessinsider.com': 'Business Insider',
  'technologyreview.com': 'MIT Technology Review',
  'spectrum.ieee.org': 'IEEE Spectrum',
  'nature.com': 'Nature',
  'science.org': 'Science',
  'scientificamerican.com': 'Scientific American',
  '404media.co': '404 Media',
  'restofworld.org': 'Rest of World',
  'niemanlab.org': 'Nieman Lab',
  'engadget.com': 'Engadget',
  'gizmodo.com': 'Gizmodo',
  'futurism.com': 'Futurism',
  'theregister.com': 'The Register',
  'zdnet.com': 'ZDNET',
  'venturebeat.com': 'VentureBeat',
  'fortune.com': 'Fortune',
  'time.com': 'TIME',
  'vox.com': 'Vox',
  'politico.com': 'Politico',
  'tomshardware.com': "Tom's Hardware",
  'semafor.com': 'Semafor',
};

const AI_TITLE = /\b(AI|A\.I\.|AGI|LLMs?|GPT[\w.-]*|ChatGPT|OpenAI|Anthropic|Claude|Gemini|DeepMind|Copilot|chatbots?|machine learning|neural|deepfakes?|artificial intelligence)\b/i;

type HnHit = { title?: string; url?: string; created_at?: string; points?: number };

function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

function outletName(host: string): string | null {
  const match = Object.keys(OUTLETS).find((domain) => host === domain || host.endsWith(`.${domain}`));
  return match ? OUTLETS[match] : null;
}

async function fetchLiveHeadlines(): Promise<Headline[]> {
  const since = Math.floor(Date.now() / 1000) - LOOKBACK_DAYS * 24 * 60 * 60;
  const params = new URLSearchParams({
    query: 'AI',
    tags: 'story',
    hitsPerPage: '100',
    numericFilters: `points>20,created_at_i>${since}`,
  });
  const res = await fetch(`https://hn.algolia.com/api/v1/search_by_date?${params}`);
  if (!res.ok) throw new Error(`News request failed: ${res.status}`);
  const { hits } = (await res.json()) as { hits: HnHit[] };

  const candidates = hits
    .filter((h) => h.title && h.url && h.created_at && AI_TITLE.test(h.title) && !/^(Show|Ask|Tell) HN/i.test(h.title))
    .map((h) => {
      const host = hostOf(h.url!);
      return { hit: h, host, outlet: host ? outletName(host) : null };
    })
    .filter((c) => c.host && c.host !== 'github.com')
    // Most-discussed first, so the strip shows the stories people are talking about.
    .sort((a, b) => (b.hit.points ?? 0) - (a.hit.points ?? 0));

  const fromOutlets = candidates.filter((c) => c.outlet);
  const picked = fromOutlets.length >= 3 ? fromOutlets : [...fromOutlets, ...candidates.filter((c) => !c.outlet)];

  return withSafeLinks(
    picked.slice(0, MAX_HEADLINES).map(({ hit, host, outlet }) => ({
      title: hit.title!,
      link: hit.url!,
      pubDate: hit.created_at!,
      source: outlet ?? host!,
    })),
  );
}

type Cache = { fetchedAt: number; headlines: Headline[] };

function loadCache(): Cache | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed.fetchedAt !== 'number' || !Array.isArray(parsed.headlines)) return null;
    return { fetchedAt: parsed.fetchedAt, headlines: withSafeLinks(parsed.headlines) };
  } catch {
    return null;
  }
}

function saveCache(headlines: Headline[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify({ fetchedAt: Date.now(), headlines }));
  } catch {
    // Storage full or disabled: the next visit just fetches again.
  }
}

export async function getHeadlines(): Promise<{ headlines: Headline[]; fetchedAt: number; isFallback: boolean }> {
  const cached = loadCache();
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS && cached.headlines.length > 0) {
    return { headlines: cached.headlines, fetchedAt: cached.fetchedAt, isFallback: false };
  }

  try {
    const headlines = await fetchLiveHeadlines();
    if (headlines.length === 0) throw new Error('No headlines');
    saveCache(headlines);
    return { headlines, fetchedAt: Date.now(), isFallback: false };
  } catch {
    // An expired cache is still fresher than the hard-coded fallback.
    if (cached && cached.headlines.length > 0) {
      return { headlines: cached.headlines, fetchedAt: cached.fetchedAt, isFallback: false };
    }
    return { headlines: FALLBACK_HEADLINES, fetchedAt: Date.now(), isFallback: true };
  }
}

// Lightweight keyword match against the course's own module titles, so a
// headline can be tagged with which module it's most relevant to. No
// real classification, just a simple, transparent heuristic.
const MODULE_KEYWORDS: { moduleId: string; label: string; keywords: string[] }[] = [
  { moduleId: 'ethics', label: 'Ethics', keywords: ['ethic', 'privacy', 'bias', 'regulat', 'lawsuit', 'sec ', 'copyright', 'safety', 'misinformation'] },
  { moduleId: 'tools', label: 'Tools', keywords: ['tool', 'assistant', 'copilot', 'app', 'chatbot', 'agent', 'launch', 'release', 'update'] },
  { moduleId: 'real-world', label: 'Real World', keywords: ['job', 'industry', 'business', 'hospital', 'school', 'government', 'workforce', 'economy'] },
  { moduleId: 'creativity', label: 'Creativity', keywords: ['art', 'music', 'image', 'video', 'creative', 'design', 'generat'] },
  { moduleId: 'future', label: 'Future', keywords: ['robot', 'agi', 'future', 'research', 'breakthrough', 'valuation', 'funding', 'startup'] },
  { moduleId: 'fundamentals', label: 'Fundamentals', keywords: ['model', 'neural', 'train', 'learn', 'algorithm'] },
];

export function tagHeadline(title: string): string | null {
  const lower = title.toLowerCase();
  for (const m of MODULE_KEYWORDS) {
    if (m.keywords.some((k) => lower.includes(k))) return m.label;
  }
  return null;
}

export function moduleTitleFor(label: string): string | undefined {
  const entry = MODULE_KEYWORDS.find((m) => m.label === label);
  return entry ? MODULES.find((mod) => mod.id === entry.moduleId)?.title : undefined;
}

export function timeAgo(dateStr: string): string {
  const then = new Date(dateStr).getTime();
  if (Number.isNaN(then)) return '';
  const diffMs = Date.now() - then;
  const hours = Math.floor(diffMs / (60 * 60 * 1000));
  if (hours < 1) return 'just now';
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
