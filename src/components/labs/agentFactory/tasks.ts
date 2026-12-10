// The jobs a student can hand the agent. Each draft hides one made-up claim
// that the Checker catches by comparing it with what the tools returned.

export type AgentTask = {
  id: string;
  label: string;
  request: string;
  /** Short line printed on the packet. */
  short: string;
  plan: string[];
  tools: { call: string; result: string }[];
  draft: { before: string; claim: string; after: string };
  /** What replaces the made-up claim after the Checker sends it back. */
  fixed: string;
  /** Claims the Checker confirms against the tool results. */
  checks: string[];
  /** Why the made-up claim fails the check. */
  why: string;
};

export const AGENT_TASKS: AgentTask[] = [
  {
    id: 'chicago',
    label: 'Plan a 3-day trip to Chicago on $300',
    request: 'Plan a 3-day trip to Chicago on a $300 budget.',
    short: 'Chicago trip, $300',
    plan: ['Find a cheap place to stay', 'Find free or cheap things to do', 'Add up food and transit', 'Write the plan'],
    tools: [
      { call: 'search("Chicago hostel price per night")', result: 'Hostel beds from about $35 a night' },
      { call: 'search("free things to do in Chicago")', result: 'Lincoln Park Zoo and Millennium Park are free' },
      { call: 'calc(3×35 + 3×30 + 3×5)', result: '$210 for beds, food and the train' },
    ],
    draft: {
      before: 'Stay in a hostel (about $35 a night) and plan on $30 a day for food and $5 a day for the train. See Lincoln Park Zoo and Millennium Park for free, and ',
      claim: 'visit the Art Institute, which is free for everyone every day. Total: $210.',
      after: '',
    },
    fixed: "visit the Art Institute (budget about $35 for a ticket; it isn't free for most visitors). Total: about $245, still under $300.",
    checks: ['Hostel ≈ $35 a night: matches search', 'Zoo and Millennium Park free: matches search', 'Math: 105 + 90 + 15 = 210'],
    why: 'No tool result says the Art Institute is free. The Writer filled a gap with a confident guess.',
  },
  {
    id: 'cookie-dough',
    label: 'Is it safe to eat raw cookie dough?',
    request: 'Is it safe to eat raw cookie dough?',
    short: 'Raw cookie dough?',
    plan: ['Find what health experts say', 'Find out why', 'Find a safe option', 'Write a short answer'],
    tools: [
      { call: 'search("CDC raw cookie dough")', result: "CDC: don't taste or eat raw dough or batter" },
      { call: 'search("why is raw flour risky")', result: 'Raw flour and raw eggs can carry E. coli or Salmonella' },
      { call: 'search("edible cookie dough")', result: 'Made with heat-treated flour and no raw eggs' },
    ],
    draft: {
      before: 'Health experts like the CDC say not to eat raw cookie dough, because raw flour and raw eggs can carry germs like E. coli and Salmonella. ',
      claim: 'A 2019 study found that 1 in 3 bags of flour contains E. coli.',
      after: ' If you want dough you can eat, use edible dough made with heat-treated flour and no raw eggs.',
    },
    fixed: "One bite won't always make you sick, but the risk isn't worth it.",
    checks: ["CDC says don't eat raw dough: matches search", 'Flour and eggs can carry germs: matches search', 'Edible dough uses heat-treated flour: matches search'],
    why: "None of the sources mention a '1 in 3' figure or a 2019 study. The number and the study were invented.",
  },
  {
    id: 'weather',
    label: "Check today's weather and pick an outfit",
    request: "Check today's weather and pick an outfit for school.",
    short: 'Weather + outfit',
    plan: ["Get today's forecast", 'Work out what it feels like', 'Pick clothes for the whole day'],
    tools: [
      { call: 'weather("today")', result: 'High 54°F, low 41°F, 70% chance of rain after 3 pm' },
      { call: 'code: feels_like(54°F, wind 12 mph)', result: 'Feels like about 50°F' },
    ],
    draft: {
      before: "It'll feel like about 50°F, so wear a hoodie with a light jacket over it. ",
      claim: "It's sunny all day, so you can leave the umbrella at home.",
      after: ' Jeans and sneakers work fine.',
    },
    fixed: 'Rain is likely after 3 pm, so pack an umbrella or a rain jacket for the walk home.',
    checks: ['Feels like ≈ 50°F: matches code result', 'Layers for 41–54°F: matches forecast'],
    why: "The weather tool said 70% chance of rain after 3 pm. The draft contradicts the agent's own tool result.",
  },
];
