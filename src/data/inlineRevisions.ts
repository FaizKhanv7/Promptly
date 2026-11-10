// Article checkpoints use comparable alternatives so answer length and extreme wording
// do not reveal the right choice. The first choice is correct in source data;
// InlineCheck shuffles the choices when it renders.
export const INLINE_REVISIONS: Record<string, { prompt?: string; choices: [string, string, string, string]; explanation?: string }> = {
  'check-narrow-ai': { prompt: "A system sorts incoming email into spam and regular mail. What does this show?", choices: [
    "Narrow AI doing one specific task",
    "General AI reasoning across tasks",
    "A system setting its own goals",
    "A model that understands every email",
  ] },
  'check-hallucination': { choices: [
    "Likely text was generated without checking the date",
    "The model searched a verified archive but found an error",
    "The model discovered a new date in a primary source",
    "The model used a rule that every date must be current",
  ] },
  'check-five-ideas': { choices: [
    "Natural Interaction",
    "Perception",
    "Representation & Reasoning",
    "Societal Impact",
  ] },
  'check-prompt': { prompt: "A seventh grader needs four sentences on evaporation and condensation. Which prompt fits?", choices: [
    "Explain evaporation and condensation to a seventh grader in four sentences",
    "Explain precipitation and runoff to a seventh grader in four sentences",
    "I have a blue notebook and science after lunch; tell me lots about the water cycle",
    "Explain evaporation and condensation to a seventh grader in four paragraphs",
  ], explanation: "The first prompt matches the topic, audience, and length without filler. The others change the topic or length, or add irrelevant details." },
  'check-verify': { choices: [
    "Find the source and confirm it supports the claim",
    "Check that its title sounds relevant to the claim",
    "Ask the chatbot to repeat the same citation",
    "Use it if the source has a familiar publisher",
  ] },
  'check-bias': { choices: [
    "Error rates varied sharply across demographic groups",
    "Error rates varied mainly with image resolution",
    "Error rates were nearly equal after more training",
    "Error rates differed only between vendors, not groups",
  ] },
  'check-deepfake': { choices: [
    "Find the original and check independent coverage",
    "Inspect the face for glitches and trust it if none appear",
    "Ask the posting account whether the video is authentic",
    "Wait for the clip to receive many shares before deciding",
  ] },
  'check-alphafold': { choices: [
    "Chemistry, shared by Hassabis and Jumper for this work",
    "Physics, shared by Hassabis and Jumper for this work",
    "Chemistry, awarded to Baker alone for this work",
    "Medicine, awarded to Google DeepMind for this work",
  ] },
  'check-levels': { choices: [
    "Level 2, combining steering and speed assistance",
    "Level 1, combining steering and speed assistance",
    "Level 3, requiring full driver attention at all times",
    "Level 4, operating only on certain roads without a driver",
  ] },
  'check-diffusion': { choices: [
    "It reverses noise using patterns learned during training",
    "It retrieves a whole training image that matches the prompt",
    "It paints pixels from a fixed catalog of hand-drawn shapes",
    "It searches live web images and combines matching fragments",
  ] },
  'check-copyright': { choices: [
    "A prompt alone lacks sufficient human expressive control",
    "A prompt always gives its author copyright in the output",
    "Copyright depends only on whether the tool was paid for",
    "Copyright applies when the image is unlike training images",
  ] },
  'check-agi': { choices: [
    "Most doubted scaling current methods alone would yield AGI",
    "Most expected scaling current methods alone to yield AGI",
    "Most agreed AGI had already appeared in current products",
    "Most said no new approach could ever lead to AGI",
  ] },
  'check-training-cost': { choices: [
    "Emissions comparable to several cars' lifetimes",
    "Emissions comparable to one car's daily commute",
    "Emissions comparable to one office's monthly use",
    "Emissions too small for the study to estimate",
  ] },
  'check-ai-share': { choices: [
    "From roughly 5–15% to a projected 35–50%",
    "From roughly 5–15% to a projected 5–15%",
    "From roughly 35–50% to a projected 5–15%",
    "From roughly 35–50% to a projected 35–50%",
  ] },
  'check-neuromorphic': { choices: [
    "Hardware modeled on neurons and synapses",
    "Software that encrypts training examples",
    "A network that routes prompts between models",
    "A method for shrinking model input data",
  ] },
};
