import { makeModuleBanks } from './bankFactory.ts';

const q = {
  help: 'Assistance supports your thinking: brainstorming, checking grammar, or getting feedback.',
  own: 'AI-generated work lets the tool produce the work you’re supposed to do.',
  rules: 'Before an assignment, check your teacher’s rules. If you’re unsure, ask.',
  disclose: 'When AI use is allowed, disclosure means explaining how you used it.',
  bias: 'Algorithmic bias happens when an AI system reproduces or amplifies unfair patterns in its data.',
  privacy: 'Before entering private schoolwork, personal details, or information about someone else, check how the tool stores and uses that data.',
  deepfake: 'A deepfake is an AI-generated image, audio clip, or video that falsely portrays a real person.',
  verify: 'Look for the original source. Check whether credible sources independently confirm the claim.',
  nist: 'The NIST AI Risk Management Framework helps organizations think about AI risks and qualities such as reliability, safety, privacy, accountability, and fairness.',
  nistLimit: 'It’s a guide for evaluating and managing risks—not a guarantee that any system is trustworthy.',
};

export const banks = makeModuleBanks('ethics', 'Choose responsible uses of AI and check their effects on people.', q, {
  B: [
    ['A student asks a chatbot to identify unclear sentences in a paragraph they wrote.', 'OK', 'The student wrote the paragraph and uses the tool for feedback while retaining the writing decisions.', 'help', 'easy'],
    ['A student requests five practice questions from their own biology notes.', 'OK', 'Practice questions help the student study rather than replace the work they must submit.', 'help', 'easy'],
    ['A student asks a tool to write the final lab report and hands it in unchanged.', 'Not OK', 'The tool has produced the final work the student was meant to do.', 'own', 'medium'],
    ['A student wants to use AI to plan a take-home exam answer, but the exam rules mention no AI.', 'Ask first', 'Assignment rules decide whether AI help is allowed; uncertainty calls for asking the teacher.', 'rules', 'medium'],
    ['A student uploads a friend’s private journal entry to a chatbot without permission.', 'Not OK', 'Someone else’s private information should not be entered without checking consent and tool data handling.', 'privacy', 'hard'],
    ['A student tells the teacher which AI tool suggested revision questions for their draft.', 'OK', 'The student explains how the allowed tool was used, which is disclosure.', 'disclose', 'easy'],
    ['A group wants an AI outline but has not checked whether the teacher allows it.', 'Ask first', 'The class rules need to be checked before using AI on the shared assignment.', 'rules', 'medium'],
    ['A student shares a startling synthetic voice clip as real without checking its source.', 'Not OK', 'A convincing clip alone does not verify the event; sharing it as fact risks spreading false content.', 'verify', 'hard'],
  ],
  C: [
    ['A learner asks AI to challenge the main claim of a history draft they already composed.', 'OK', 'Critique of the learner’s own draft supports their thinking and leaves the revision to them.', 'help', 'medium'],
    ['A student asks for grammar suggestions, then chooses which changes preserve their voice.', 'OK', 'The tool offers assistance, while the student makes the final writing choices.', 'help', 'easy'],
    ['A student submits an AI-created speech as if they had written every word.', 'Not OK', 'Submitting work created by the tool as one’s own hides the source of the final product.', 'own', 'medium'],
    ['The teacher allows AI for research but has said nothing about the final reflection.', 'Ask first', 'Permission for one part of an assignment does not establish permission for another.', 'rules', 'hard'],
    ['A classmate’s medical details are pasted into an AI tool to make a presentation vivid.', 'Not OK', 'Personal details about someone else require privacy protection and should be left out.', 'privacy', 'hard'],
    ['A student checks the original source before deciding whether a dramatic clip is genuine.', 'OK', 'Finding the original source and independent confirmation is a sound media literacy habit.', 'verify', 'medium'],
    ['A team knows AI is permitted but does not know the required disclosure format.', 'Ask first', 'The teacher may require a particular way to explain AI use, so the team should ask.', 'disclose', 'medium'],
    ['A student assumes a high-stakes AI ranking is fair because a risk framework was used.', 'Not OK', 'A framework helps manage risk but cannot guarantee a system is fair or trustworthy.', 'nistLimit', 'hard'],
  ],
}, [
  ['How does the video distinguish assistance from AI-generated schoolwork?', 'A learner asks for feedback on an essay draft. What keeps it assistance?', 'It supports work the student did', 'It creates the final essay for the student', 'It hides the tool from the teacher', 'It replaces the student’s decisions', 'Assistance supports the learner’s thinking while the learner does the assigned work.', 'help', 'easy'],
  ['What should happen when an assignment gives no clear AI-use rule?', 'A take-home task has an unclear AI policy. What is the first step?', 'Ask the teacher about the rule', 'Assume all chatbot use is allowed', 'Use AI and disclose it afterward', 'Copy the rule from another class', 'The video says to check the teacher’s rules and ask when uncertain.', 'rules', 'easy'],
  ['What does disclosure mean when AI use is permitted?', 'A student used AI to suggest revision questions. What should they report?', 'Explain how the tool was used', 'Claim no help was involved', 'List only the final grade', 'Upload every private chat log', 'Disclosure tells the teacher how AI contributed, following the required format.', 'disclose', 'medium'],
  ['Which situation best illustrates algorithmic bias?', 'A people-ranking model works worse for a group missing from its training examples. What is this?', 'Unequal patterns in the output', 'A harmless formatting error', 'A deliberate human-only decision', 'A better result for every group', 'Bias can reproduce or amplify unfair patterns in the data, including poorer performance for omitted groups.', 'bias', 'hard'],
  ['Before entering someone else’s details into a chatbot, what should be checked?', 'A team wants to paste a classmate’s information into an AI tool. What matters first?', 'How the tool stores and uses it', 'Whether the answer sounds fluent', 'How fast the response appears', 'Whether the prompt is long enough', 'The video calls for checking data handling and leaving sensitive details out when in doubt.', 'privacy', 'medium'],
  ['What makes a synthetic clip a deepfake?', 'A video falsely shows a real principal saying words they never said. What is it?', 'AI media falsely portraying a person', 'An ordinary edited school photo', 'A verified recording of an event', 'A citation with a broken link', 'A deepfake is generated media that falsely portrays a real person.', 'deepfake', 'easy'],
  ['How should a shocking online clip be checked before sharing?', 'A realistic voice clip seems alarming. Which action follows the lesson?', 'Find its source and independent checks', 'Share it because it sounds authentic', 'Trust its caption without checking', 'Ask the same clip to explain itself', 'The lesson asks viewers to find the original and seek credible independent confirmation.', 'verify', 'medium'],
  ['What is the role of the NIST AI Risk Management Framework?', 'A company says using the NIST framework proves its model cannot harm anyone. What is wrong?', 'It guides risk evaluation and management', 'It certifies every AI result as correct', 'It replaces all human accountability', 'It only evaluates classroom essays', 'The framework helps organizations consider reliability, safety, privacy, accountability and fairness; it offers no guarantee.', 'nist', 'hard'],
  ['What should a student do with a fully AI-written essay?', 'A chatbot produces the whole essay for a student. Which use crosses the lesson’s line?', 'Submitting it as their own work', 'Asking it to critique a draft', 'Using it for practice questions', 'Checking a sentence’s grammar', 'Submitting a tool-produced final product as one’s own replaces the student’s assigned work.', 'own', 'easy'],
  ['Why is a convincing video alone insufficient proof?', 'A clip looks real but has no original source or corroboration. What should you conclude?', 'Its appearance does not verify it', 'It must depict a real event', 'It is safe to repost immediately', 'It proves the caption is accurate', 'Realistic-looking media can be false; an original source and independent checks are needed.', 'verify', 'hard'],
], {
  B: [
    ['AI assistance', 'Tool support such as brainstorming, grammar checking, or feedback while the learner still thinks.', 'help'],
    ['AI-generated work', 'A final product produced by a tool in place of the work the student was assigned to do.', 'own'],
    ['Teacher policy', 'The assignment-specific rules a student should check before using an AI tool.', 'rules'],
    ['Disclosure', 'An explanation of how an allowed AI tool contributed to an assignment.', 'disclose'],
    ['Algorithmic bias', 'Unfair patterns in data that an AI system may reproduce or amplify in its output.', 'bias'],
    ['Private input', 'Personal or school information whose storage and use should be checked before entry into a tool.', 'privacy'],
    ['Deepfake', 'AI-made media that falsely portrays a real person in an image, voice clip, or video.', 'deepfake'],
    ['Original source', 'The first source of a claim or clip to locate before sharing a startling piece of media.', 'verify'],
  ],
  C: [
    ['Independent confirmation', 'A separate credible source verifying a claim instead of relying on a single realistic clip.', 'verify'],
    ['Data-handling check', 'Reviewing how an AI tool stores and uses information before entering private details.', 'privacy'],
    ['Sensitive details', 'Personal information best omitted when a tool’s privacy handling is uncertain.', 'privacy'],
    ['Risk management', 'The process of evaluating and managing possible AI harms rather than promising none can occur.', 'nistLimit'],
    ['Fairness review', 'Checking whether an AI output involving people treats different groups equitably.', 'bias'],
    ['Student judgment', 'The learner’s responsibility to make choices about the work and its use of AI.', 'help'],
    ['Credible source', 'A trustworthy independent source that can confirm a surprising claim before it is shared.', 'verify'],
    ['NIST AI framework', 'A guide for organizations to consider reliability, safety, privacy, accountability and fairness.', 'nist'],
  ],
});
