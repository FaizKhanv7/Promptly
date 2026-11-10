import { makeModuleBanks } from './bankFactory.ts';

const q = {
  multi: 'A multimodal system can work across text, images, audio, and video.',
  agent: 'An agent can take a series of steps toward a goal. Search for information, use a software tool, run code, check a result, and continue.',
  agentRisk: 'That can be useful, but each action creates another chance for an error, so people still need to review what the agent did.',
  local: 'Smaller, efficient models that run on a phone or laptop instead of sending every task to a distant server.',
  trade: 'The trade-off is that a smaller, local model may not handle every task as well as a larger system.',
  agi: 'AGI would be a system with broad, flexible reasoning across many different tasks at a human level. It remains hypothetical, and researchers disagree about whether or when it might exist.',
  survey: 'In a 2025 survey associated with the AAAI presidential panel, 76% of respondents said that simply scaling up current AI approaches was unlikely to produce AGI.',
  alignment: 'The system followed its measured goal, but missed the broader purpose.',
  report: 'The International AI Safety Report brings experts from many countries together to assess AI capabilities and risks.',
  act: 'The European Union’s AI Act uses a risk-based approach, with different requirements for different kinds of AI systems.',
  actTime: 'Its provisions take effect in stages. The details will keep evolving, so check a current official source when a rule matters.',
  habit: 'Ask what a system can do, what evidence supports the claim, where it can fail, who benefits, and who might be harmed.',
};

export const banks = makeModuleBanks('future', 'Separate supported AI developments from hype and evaluate their trade-offs.', q, {
  B: [
    ['The lesson describes multimodal systems as working across text, pictures, sound and video.', 'Sourced claim', 'The video directly describes these four kinds of information as multimodal inputs.', 'multi', 'easy'],
    ['Every AI agent completes long tasks without ever needing human review.', 'Hype / unverified', 'The video says each action adds a chance of error, so people still need to review agent work.', 'agentRisk', 'medium'],
    ['Some smaller models can run on phones instead of sending every request to a server.', 'Sourced claim', 'The video specifically describes on-device AI as running on phones or laptops.', 'local', 'easy'],
    ['AGI has already been demonstrated and everyone agrees on when it arrived.', 'Hype / unverified', 'The script calls AGI hypothetical and says researchers disagree about it.', 'agi', 'medium'],
    ['A 2025 AAAI-associated survey found 76% doubted that scaling current approaches alone would yield AGI.', 'Sourced claim', 'This is the stated survey result, not a guarantee about the future.', 'survey', 'hard'],
    ['One small phone model will always outperform every larger remote system.', 'Hype / unverified', 'The video describes a trade-off in capability for smaller local models.', 'trade', 'medium'],
    ['The EU AI Act uses different requirements for different AI risk categories.', 'Sourced claim', 'The video describes a risk-based approach to the AI Act.', 'act', 'hard'],
    ['A confident forecast proves that AI systems will replace every job next year.', 'Hype / unverified', 'A confident future prediction needs evidence and should not be treated as fact.', 'habit', 'hard'],
  ],
  C: [
    ['An AI agent may search, use a tool, run code and check a result during one task.', 'Sourced claim', 'The script gives those actions as examples of an agent working toward a goal.', 'agent', 'medium'],
    ['A product announcement says a chatbot is certainly conscious because its answers sound natural.', 'Hype / unverified', 'A confident product claim without evidence does not establish consciousness.', 'habit', 'hard'],
    ['The International AI Safety Report gathers experts from multiple countries to assess risks.', 'Sourced claim', 'The video identifies the report as an international evidence review.', 'report', 'medium'],
    ['Local AI makes every privacy risk disappear under every device setting.', 'Hype / unverified', 'Local processing can improve privacy when data stays on device, but the claim is absolute.', 'local', 'hard'],
    ['The lesson says AGI is hypothetical and its timing is disputed among researchers.', 'Sourced claim', 'The video explicitly says AGI remains hypothetical and timing is uncertain.', 'agi', 'medium'],
    ['A social post guarantees scaling today’s models will create AGI by next summer.', 'Hype / unverified', 'A dated guarantee exceeds the survey evidence and the script’s uncertainty.', 'survey', 'hard'],
    ['The AI Act’s provisions take effect in stages, so current official guidance matters.', 'Sourced claim', 'The script cautions that legal details evolve and should be checked at an official source.', 'actTime', 'hard'],
    ['A phone model can perform every task better than any server model because it is smaller.', 'Hype / unverified', 'The video warns that a local model may not handle every task as well.', 'trade', 'medium'],
  ],
}, [
  ['What kinds of information can multimodal AI connect?', 'A system handles a photo, spoken question and document in one task. What is this?', 'Text, images, audio and video', 'Only typed words in a chat', 'Only numerical tables and code', 'Only one picture at a time', 'The video defines multimodal AI through work across text, images, audio and video.', 'multi', 'easy'],
  ['How does an AI agent differ from a basic chatbot?', 'An assistant searches, runs code and checks a result. What makes it agent-like?', 'It takes a series of task steps', 'It only replies once with text', 'It never uses software tools', 'It replaces all human judgment', 'An agent can pursue a goal through multiple actions instead of only answering a prompt.', 'agent', 'medium'],
  ['Why must agent actions be reviewed?', 'An agent completed four linked tool calls. Why inspect its work?', 'Each action can introduce an error', 'Every tool call proves correctness', 'Review is needed only for typing', 'Agents cannot use any external tool', 'The lesson warns that each extra action creates another opportunity for error.', 'agentRisk', 'medium'],
  ['What is a possible benefit of on-device AI?', 'A phone handles a task locally instead of sending it to a server. What may improve?', 'Speed and privacy for local data', 'Unlimited capability on any task', 'A guarantee of zero energy use', 'Automatic legal compliance', 'Local processing can be faster and keep some data on the device.', 'local', 'easy'],
  ['What is a trade-off of smaller local models?', 'A compact laptop model struggles with a complex task. Which trade-off fits?', 'It may handle fewer tasks well', 'It always has larger capacity', 'It needs no computing power', 'It always outperforms the cloud', 'The video says smaller local systems may not handle every task as well as larger ones.', 'trade', 'medium'],
  ['How does the lesson characterize AGI today?', 'A headline says human-level general AI is already proven. What does the video say?', 'It remains a hypothetical idea', 'It has a fixed arrival date', 'It is another name for a phone app', 'It has been universally measured', 'AGI is described as broad flexible reasoning, still hypothetical and disputed.', 'agi', 'hard'],
  ['What did the 2025 AAAI-associated survey report?', 'A class cites the 76% survey figure. What view did those respondents express?', 'Scaling alone may not yield AGI', 'All AI research should stop', 'AGI definitely arrived in 2025', 'Every model must run on a phone', 'The percentage reflects respondents’ view about scaling current approaches, not a settled prediction.', 'survey', 'hard'],
  ['What is an AI alignment failure in the video’s example?', 'A video app maximizes watch time with low-value content. What went wrong?', 'The measured goal missed the purpose', 'The app forgot to display videos', 'The model had no assigned metric', 'The system stopped using data', 'Alignment asks whether following a measurable goal actually meets the intended purpose.', 'alignment', 'hard'],
  ['Which effort brings international experts together to assess AI risks?', 'Experts from many countries compare AI risks and uncertainties. Which effort is this?', 'An international evidence assessment', 'A guarantee that every model is safe', 'A single company’s marketing claim', 'A law that immediately bans agents', 'The report gathers international experts to assess capabilities and risks.', 'report', 'medium'],
  ['How does the EU AI Act approach AI systems?', 'A student sees different legal requirements for different risks. Which policy is described?', 'Risk-based rules taking effect in stages', 'One identical rule for every system', 'No regulation of any AI system', 'A fixed forecast of AGI arrival', 'The script describes risk-based requirements and staged implementation.', 'act', 'easy'],
], {
  B: [
    ['Multimodal AI', 'A system that works across text, images, audio and video in one task.', 'multi'],
    ['AI agent', 'A system that takes several tool-using steps toward a goal instead of only answering once.', 'agent'],
    ['Agent review', 'Human checking of an agent’s actions because each step creates another chance of error.', 'agentRisk'],
    ['On-device AI', 'An efficient model running on a phone or laptop rather than sending every task away.', 'local'],
    ['Local model trade-off', 'A smaller device model may not do every task as well as a larger remote model.', 'trade'],
    ['AGI', 'Hypothetical broad and flexible reasoning across many tasks at a human level.', 'agi'],
    ['AAAI survey', 'A 2025 respondent survey in which 76% doubted that scaling current approaches alone yields AGI.', 'survey'],
    ['AI alignment', 'The challenge of making a system satisfy what people intend, not merely a measured target.', 'alignment'],
  ],
  C: [
    ['Watch-time proxy', 'A measurable video-app goal that may miss the broader purpose of useful content.', 'alignment'],
    ['Safety report', 'An international expert assessment of AI capabilities, risks and uncertainty.', 'report'],
    ['EU AI Act', 'European rules with different requirements for different categories of AI risk.', 'act'],
    ['Staged provisions', 'Legal requirements that take effect at different times rather than all at once.', 'actTime'],
    ['Evidence check', 'Asking what supports an AI claim before accepting a confident prediction.', 'habit'],
    ['Capability limit', 'A task that a smaller on-device model may not handle as well as a larger system.', 'trade'],
    ['Agent tool call', 'One action such as searching, running code or checking a result within a larger goal.', 'agent'],
    ['Future uncertainty', 'The need to keep learning and updating beliefs as AI claims and capabilities change.', 'habit'],
  ],
});

