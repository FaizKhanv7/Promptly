import { makeModuleBanks } from './bankFactory.ts';

const q = {
  diffusion: 'When generating, it begins with random noise and changes it step by step, guided by the prompt, until an image emerges.',
  notPaste: 'It isn’t simply searching the internet for a matching picture or pasting together pieces of photos.',
  latent: 'A refinement called latent diffusion makes this process more efficient by working in a compressed representation of an image.',
  errors: 'Because image generators learn visual patterns rather than anatomy or spelling rules, they can struggle with details like hands and text inside an image.',
  collab: 'In human-AI collaboration, a person chooses what to keep, what to change, and what the finished work should express.',
  music: 'A songwriter might try several suggested chord progressions, then write their own melody over the one that sparks an idea.',
  training: 'These systems learn patterns from training data: collections of existing images, music, and text.',
  contested: 'Whether training on copyrighted work is legal is still an actively contested question.',
  prompt: 'According to the U.S. Copyright Office, a prompt alone generally does not give a person enough control over the resulting image to make them its author.',
  human: 'A work can qualify for protection when a human determines enough of its creative expression.',
  law: 'This connects to the human authorship requirement: U.S. copyright law requires a human author.',
  school: 'So if you use AI in a school or competition project, check the rules, explain your use when required, and make the meaningful creative decisions yourself.',
};

export const banks = makeModuleBanks('creativity', 'Distinguish human creative contribution from unshaped AI output.', q, {
  B: [
    ['An image comes straight from one text prompt and is saved without any human editing.', 'Not copyrightable', 'A prompt alone generally does not control enough expressive detail for human authorship.', 'prompt', 'easy'],
    ['A painter combines generated sketches into an original scene, redraws figures, and chooses the final composition.', 'Copyrightable', 'The painter makes substantial expressive decisions about the resulting work.', 'human', 'hard'],
    ['A tool autonomously produces a poster while the user accepts its first output unchanged.', 'Not copyrightable', 'No meaningful human determination of the poster’s creative expression is shown.', 'prompt', 'medium'],
    ['A songwriter tests suggested chords, writes a new melody and lyrics, then records their own arrangement.', 'Copyrightable', 'The songwriter contributes the melody, lyrics and arrangement as human expression.', 'music', 'medium'],
    ['A student enters a detailed prompt and submits the image exactly as generated.', 'Not copyrightable', 'Prompt length alone does not establish control over the image’s expression.', 'prompt', 'medium'],
    ['An illustrator redraws generated concepts into an original comic page with chosen panels and dialogue.', 'Copyrightable', 'The illustrator’s drawing and arrangement shape the final expressive work.', 'human', 'hard'],
    ['An AI system makes an entire song without a person choosing or shaping any creative part.', 'Not copyrightable', 'The lesson’s human authorship requirement is missing.', 'law', 'easy'],
    ['A writer uses an AI idea list but creates their own characters, scenes and final prose.', 'Copyrightable', 'The writer determines the story’s meaningful creative expression.', 'collab', 'medium'],
  ],
  C: [
    ['A single prompt yields a finished logo that the user adopts exactly as delivered.', 'Not copyrightable', 'The prompt by itself does not establish human authorship of the generated image.', 'prompt', 'easy'],
    ['A designer cuts, paints and arranges generated textures into a distinct hand-composed cover.', 'Copyrightable', 'Human choices and editing determine enough of the cover’s expression.', 'human', 'hard'],
    ['A person presses generate repeatedly, then uploads the first image with no other creative work.', 'Not copyrightable', 'Pressing generate and accepting the unaltered result does not show meaningful human shaping.', 'prompt', 'medium'],
    ['A composer hears AI chord suggestions, then creates an original tune and performance around one.', 'Copyrightable', 'The composer’s tune and performance reflect human creative choices.', 'music', 'medium'],
    ['A student copies an AI-written poem into a contest entry with no revisions.', 'Not copyrightable', 'The tool supplied the expressive poem rather than a human author.', 'law', 'easy'],
    ['A comic artist uses generated mood-board ideas, then draws every panel and writes the dialogue.', 'Copyrightable', 'The artist shapes the final comic through drawing and writing.', 'collab', 'medium'],
    ['A generator outputs a photograph-like picture without any person directing its content.', 'Not copyrightable', 'There is no human contribution to the resulting expression.', 'law', 'easy'],
    ['An artist chooses, rearranges and heavily edits AI elements to convey a personal visual idea.', 'Copyrightable', 'Substantial human selection and editing can make the finished expression human-authored.', 'human', 'hard'],
  ],
}, [
  ['What does a diffusion generator start with when making an image?', 'A picture gradually emerges from a noisy canvas. Which process fits the lesson?', 'Random noise refined step by step', 'A stored photo copied unchanged', 'A hand-coded drawing rulebook', 'A search result pasted into place', 'The generator starts from noise and changes it in steps under prompt guidance.', 'diffusion', 'easy'],
  ['Why is an image generator not just an internet collage tool?', 'A friend says generated pictures are only pasted photo fragments. Which reply fits?', 'It learns patterns to transform noise', 'It picks one matching web photo', 'It scans the user’s camera roll', 'It copies each training image intact', 'The lesson says diffusion learns to reverse noise rather than simply paste photos.', 'notPaste', 'medium'],
  ['What does latent diffusion do to improve efficiency?', 'An image model works in a compact internal representation. What benefit does that bring?', 'It processes a compressed image space', 'It ignores all text guidance', 'It stops using learned patterns', 'It guarantees every hand is correct', 'Latent diffusion works in a compressed representation, making generation more efficient.', 'latent', 'hard'],
  ['Why might generated text inside an image be garbled?', 'A generated poster misspells a simple word. What limitation from the video explains it?', 'Patterns are not spelling rules', 'The internet has no written words', 'Compression prevents all letters', 'The user must draw each character', 'Image models learn visual patterns rather than literal spelling rules.', 'errors', 'medium'],
  ['Who shapes the final work in strong human-AI collaboration?', 'A tool offers several draft designs. What should the human do next?', 'Choose and shape the final work', 'Accept every draft unchanged', 'Let the tool decide the message', 'Hide that any tool was used', 'The lesson centers the person’s choices about what to keep, change and express.', 'collab', 'easy'],
  ['What role can AI chord suggestions play for a songwriter?', 'A songwriter uses one suggested chord progression but writes a new melody. How is AI used?', 'As a starting point for human work', 'As the author of every lyric', 'As proof the song is public domain', 'As a substitute for all decisions', 'AI can suggest options; the musician contributes original creative choices.', 'music', 'medium'],
  ['What is training data for creative AI?', 'An image system learned from collections of pictures and text. What are those collections?', 'Examples used to learn patterns', 'The user’s finished artwork', 'Only the generator’s random noise', 'A legal certificate for outputs', 'Training data consists of existing media from which systems learn patterns.', 'training', 'easy'],
  ['Is AI training on copyrighted material legally settled by the lesson?', 'Someone claims all training uses of copyrighted work are definitively lawful. What is the cautious answer?', 'It remains actively contested', 'It has no legal questions left', 'It is always banned everywhere', 'It depends only on prompt length', 'The video describes the legal status of training on copyrighted material as contested.', 'contested', 'hard'],
  ['What matters more than prompt length for human authorship?', 'A user writes a very detailed prompt but edits nothing. What matters more?', 'Control over expressive elements', 'The number of prompt adjectives', 'How quickly the image renders', 'Whether the output looks realistic', 'The Copyright Office discussion focuses on actual human control, not prompt length alone.', 'prompt', 'hard'],
  ['What should a student do with an AI-assisted competition project?', 'A contest entrant used AI during ideation. Which practice follows the lesson?', 'Check rules and disclose AI use', 'Assume every contest permits it', 'Hide the tool from all reviewers', 'Let AI choose every final detail', 'The video advises checking the specific rules, disclosing use when required and making meaningful creative decisions.', 'school', 'medium'],
], {
  B: [
    ['Diffusion model', 'An image generator that learns to reverse noise and refines an image in steps.', 'diffusion'],
    ['Random noise', 'The unstructured starting point gradually changed into an image during generation.', 'diffusion'],
    ['Latent diffusion', 'A more efficient diffusion method operating in a compressed image representation.', 'latent'],
    ['Visual patterns', 'Learned image regularities that do not equal literal anatomy or spelling knowledge.', 'errors'],
    ['Human-AI collaboration', 'A person uses tool suggestions but chooses what to keep, change and express.', 'collab'],
    ['Suggested chords', 'Possible musical starting points that a songwriter may develop into an original piece.', 'music'],
    ['Training data', 'Collections of existing images, music and text used to learn patterns.', 'training'],
    ['Contested training use', 'The unresolved question of whether use of copyrighted work for training infringes rights.', 'contested'],
  ],
  C: [
    ['Copyrightability', 'Whether a resulting creative work can qualify for copyright protection.', 'human'],
    ['Prompt alone', 'Text direction that generally does not control enough expressive detail to make its writer the image author.', 'prompt'],
    ['Human expression', 'Creative elements of a work that a person actually determines and shapes.', 'human'],
    ['Human authorship', 'The requirement that a person author copyrightable expression under U.S. law.', 'law'],
    ['Creative selection', 'Choosing which generated ideas to keep as one part of shaping a final work.', 'collab'],
    ['Original melody', 'A songwriter’s own tune developed around an AI-suggested chord progression.', 'music'],
    ['Contest disclosure', 'Explaining AI use where school or competition rules require it.', 'school'],
    ['Expressive control', 'A person’s meaningful direction of the final creative result, beyond merely writing a prompt.', 'prompt'],
  ],
});

