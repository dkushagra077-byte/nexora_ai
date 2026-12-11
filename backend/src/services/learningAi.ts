import { z } from 'zod';
import type {
  conceptExpandInput,
  debateTurnInput,
  quizInput,
  researchSynthesizeInput,
  roadmapInput,
  tutorAskInput,
} from '../validators/workspace.js';

export type AiMode = 'gemini' | 'structured';

const synthesisSchema = z.object({
  summary: z.string(),
  themes: z.array(z.string()).min(1).max(6),
  openQuestions: z.array(z.string()).min(1).max(5),
  suggestedConcepts: z.array(z.object({
    label: z.string(),
    notes: z.string(),
    relation: z.string(),
  })).min(1).max(5),
});

const expansionSchema = z.object({
  suggestions: z.array(z.object({
    label: z.string(),
    notes: z.string(),
    relation: z.string(),
  })).min(1).max(5),
});

const tutorSchema = z.object({
  answer: z.string(),
  example: z.string(),
  pitfall: z.string(),
  followUp: z.string(),
  flashcard: z.object({
    question: z.string(),
    answer: z.string(),
  }),
});

const debateSchema = z.object({
  reply: z.string(),
  question: z.string(),
  rubric: z.object({
    clarity: z.number().int().min(1).max(10),
    evidence: z.number().int().min(1).max(10),
    reasoning: z.number().int().min(1).max(10),
  }),
  coachTip: z.string(),
});

const roadmapSchema = z.object({
  overview: z.string(),
  stages: z.array(z.object({
    title: z.string(),
    focus: z.string(),
    actions: z.array(z.string()).min(2).max(4),
    checkpoint: z.string(),
  })).min(3).max(5),
});

const quizSchema = z.object({
  questions: z.array(z.object({
    prompt: z.string(),
    options: z.array(z.string()).length(4),
    correctIndex: z.number().int().min(0).max(3),
    explanation: z.string(),
  })).min(1).max(6),
});

async function callGemini<T>(
  prompt: string,
  schema: z.ZodType<T>,
  signal: AbortSignal,
  apiKey?: string,
): Promise<T | null> {
  const key = apiKey || process.env.GEMINI_API_KEY;
  if (!key) return null;
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      signal: AbortSignal.any([signal, AbortSignal.timeout(12_000)]),
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': key,
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: 'application/json',
        },
      }),
    });
    if (!response.ok) {
      console.warn('Gemini request failed', { model, status: response.status });
      return null;
    }
    const payload = await response.json() as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      console.warn('Gemini response contained no text', { model });
      return null;
    }
    return schema.parse(JSON.parse(text));
  } catch (error) {
    if (!signal.aborted) {
      console.warn('Gemini response could not be used', { model, error: error instanceof Error ? error.name : 'UnknownError' });
    }
    return null;
  }
}

export async function synthesizeResearch(
  input: z.infer<typeof researchSynthesizeInput>,
  signal: AbortSignal,
  apiKey?: string,
) {
  const sourceLines = input.sources
    .map((s, i) => `${i + 1}. "${s.title}" (${s.year ?? 'n.d.'}, ${s.publication ?? 'Unknown venue'}) [${s.doi}]`)
    .join('\n');
  const ai = await callGemini(
    `You are an academic research synthesis assistant. Given ONLY the publication metadata below for topic "${input.topic}", return strict JSON with keys: summary (string), themes (array of 3 concise theme strings), openQuestions (array of 3 verification/research questions), suggestedConcepts (array of 3 objects with label, notes, relation). Do not invent empirical claims not supported by the titles/metadata.\n\nSources:\n${sourceLines}`,
    synthesisSchema,
    signal,
    apiKey,
  );
  if (ai) return { mode: 'gemini' as AiMode, ...ai };

  const years = input.sources.map(s => s.year).filter((y): y is number => typeof y === 'number');
  const yearSpan = years.length ? `${Math.min(...years)}–${Math.max(...years)}` : 'multiple publication dates';
  const venues = [...new Set(input.sources.map(s => s.publication).filter(Boolean))].slice(0, 3);
  const topTitles = input.sources.slice(0, 3).map(s => s.title);

  return {
    mode: 'structured' as AiMode,
    summary: `Synthesized ${input.sources.length} Crossref records on "${input.topic}" spanning ${yearSpan}${venues.length ? ` across ${venues.join(', ')}` : ''}. Treat this as a structural map of metadata—verify full-text methodology and sample claims before citing.`,
    themes: [
      `Core framing around ${input.topic} (seen in "${topTitles[0] ?? input.topic}")`,
      venues.length ? `Disciplinary perspectives from ${venues.join(' & ')}` : `Methodological and applied variations of ${input.topic}`,
      years.length > 1 ? `Evolution of approaches between ${Math.min(...years)} and ${Math.max(...years)}` : 'Empirical validation and conceptual foundations',
    ],
    openQuestions: [
      `What datasets, assumptions, or boundary conditions do these ${input.sources.length} publications rely on?`,
      `Where do the newer works (${years.length ? Math.max(...years) : 'recent'}) refine or challenge earlier claims?`,
      `Which specific DOI should you read in full first to anchor your "${input.topic}" notes?`,
    ],
    suggestedConcepts: [
      {
        label: `${input.topic} foundations`,
        notes: `Key definitions and core literature anchor (${input.sources[0]?.doi ?? ''}).`,
        relation: 'grounds',
      },
      {
        label: `Empirical evidence (${input.topic})`,
        notes: `Primary findings to verify from ${topTitles[0] ?? 'retrieved papers'}.`,
        relation: 'evaluates',
      },
      {
        label: `Open limitations`,
        notes: `Boundary cases and assumptions requiring primary-source checking.`,
        relation: 'challenges',
      },
    ],
  };
}

export async function expandConcept(
  input: z.infer<typeof conceptExpandInput>,
  signal: AbortSignal,
  apiKey?: string,
) {
  const existing = (input.existingConcepts ?? []).join(', ');
  const ai = await callGemini(
    `You help learners expand a knowledge graph. Concept: "${input.concept}". Notes: "${input.notes ?? ''}". Level: "${input.level ?? 'beginner'}". Existing concepts to avoid duplicating: [${existing}]. Return strict JSON { "suggestions": [ { "label": string, "notes": string, "relation": string } ] } with 3 distinct, non-duplicate concepts and concise relationship verbs (e.g. "requires", "optimizes", "contrasts with").`,
    expansionSchema,
    signal,
    apiKey,
  );
  if (ai) return { mode: 'gemini' as AiMode, ...ai };

  const existingSet = new Set((input.existingConcepts ?? []).map(c => c.toLowerCase()));
  const base = input.concept;
  const candidates = [
    {
      label: `Core assumptions of ${base}`,
      notes: `Conditions under which ${base} holds reliably and when it breaks down.`,
      relation: 'depends on',
    },
    {
      label: `Evaluating ${base}`,
      notes: `Metrics, diagnostics, and error checks used to test ${base} in practice.`,
      relation: 'measured by',
    },
    {
      label: `Applied ${base} case study`,
      notes: `Concrete worked example showing how ${base} solves a real problem.`,
      relation: 'applied in',
    },
    {
      label: `Alternatives to ${base}`,
      notes: `Competing or complementary approaches when ${base} is insufficient.`,
      relation: 'contrasts with',
    },
  ].filter(item => !existingSet.has(item.label.toLowerCase())).slice(0, 3);

  return {
    mode: 'structured' as AiMode,
    suggestions: candidates.length ? candidates : [
      { label: `${base} synthesis`, notes: `Summary and key takeaways for ${base}.`, relation: 'summarizes' },
    ],
  };
}

export async function askTutor(
  input: z.infer<typeof tutorAskInput>,
  signal: AbortSignal,
  apiKey?: string,
) {
  const context = [
    input.concept ? `Focus concept: ${input.concept}.` : '',
    input.goal ? `Learner goal: ${input.goal}.` : '',
    `Learner level: ${input.level}.`,
    input.history.length ? `Recent turns:\n${input.history.map(h => `${h.role}: ${h.content}`).join('\n')}` : '',
  ].filter(Boolean).join(' ');

  const ai = await callGemini(
    `You are Nexora's Socratic AI Tutor. ${context}\nLearner question: "${input.question}"\nReturn strict JSON with keys: answer (clear explanation tailored to ${input.level}), example (concrete example), pitfall (common misconception to avoid), followUp (thought-provoking next question for the learner), flashcard ({ question, answer }).`,
    tutorSchema,
    signal,
    apiKey,
  );
  if (ai) return { mode: 'gemini' as AiMode, ...ai };

  const focus = input.concept || input.question.replace(/[?]+$/, '');
  const depthMap = {
    beginner: `At a foundational level, think of "${focus}" as a structured way to turn messy observations into repeatable decisions. Start with the core intuition before worrying about edge-case notation.`,
    intermediate: `At an intermediate level, "${focus}" balances representational expressiveness against generalization and stability. Pay attention to how inputs, assumptions, and objective metrics interact.`,
    advanced: `At an advanced level, examine "${focus}" through its formal assumptions, failure modes under distribution shift, and trade-offs relative to alternative formulations.`,
  };

  return {
    mode: 'structured' as AiMode,
    answer: `${depthMap[input.level]} Regarding your question ("${input.question}"), break it into three checks: (1) what inputs or premises are given, (2) what transformation or rule applies, and (3) how you verify the output against evidence.`,
    example: `Concrete check for ${focus}: pick a tiny 3-point or 1-variable test case you can calculate by hand, predict the direction of change, and verify that your mental model matches the outcome.`,
    pitfall: `Common misconception: treating "${focus}" as a black box without checking its assumptions or confusing correlation/fit on known examples with generalization to unseen cases.`,
    followUp: `In your own words, what would happen to ${focus} if your input data doubled in noise or violated its main assumption?`,
    flashcard: {
      question: `What is the primary purpose and key assumption of ${focus}?`,
      answer: `${focus} structures understanding around explicit inputs and verifiable outcomes; its reliability depends on validating its underlying assumptions on unseen examples.`,
    },
  };
}

export async function runDebateTurn(
  input: z.infer<typeof debateTurnInput>,
  signal: AbortSignal,
  apiKey?: string,
) {
  const ai = await callGemini(
    `You are Socrates in an academic debate studio. Topic: "${input.topic}". The learner argues "${input.stance}". History: ${JSON.stringify(input.turns)}. Learner's latest argument: "${input.argument}".\nReturn strict JSON: { "reply": string (respectful, incisive counter-perspective), "question": string (one pointed Socratic question), "rubric": { "clarity": 1..10, "evidence": 1..10, "reasoning": 1..10 }, "coachTip": string }.`,
    debateSchema,
    signal,
    apiKey,
  );
  if (ai) return { mode: 'gemini' as AiMode, ...ai };

  const words = input.argument.trim().split(/\s+/).length;
  const hasEvidenceCue = /\b(because|evidence|study|data|example|therefore|shows|since|however|although)\b/i.test(input.argument);
  const hasNuance = /\b(although|however|limit|unless|tradeoff|trade-off|depends|context|except)\b/i.test(input.argument);
  const clarity = Math.min(9, Math.max(5, Math.round(words / 7) + 4));
  const evidence = Math.min(9, hasEvidenceCue ? 8 : 5);
  const reasoning = Math.min(9, hasNuance ? 8 : 6);

  const counterSide = input.stance === 'for' ? 'skeptical counter-position' : 'supportive counter-position';
  return {
    mode: 'structured' as AiMode,
    reply: `You make a clear opening from the "${input.stance}" stance on "${input.topic}". Yet from a ${counterSide}, consider where your claim could overreach: if we test the strongest counter-example to your point, does your rule still hold without qualification?`,
    question: hasEvidenceCue
      ? `Which piece of evidence in your argument would still convince a critic who disagrees with your assumptions about "${input.topic}"?`
      : `What concrete evidence, mechanism, or empirical example backs up your claim—and what condition would falsify it?`,
    rubric: { clarity, evidence, reasoning },
    coachTip: hasNuance
      ? 'Strong awareness of trade-offs. Try citing a specific mechanism or study to raise your evidence score further.'
      : 'Strengthen your next turn by naming one concrete counter-example or boundary condition before defending your stance.',
  };
}

export async function generateRoadmap(
  input: z.infer<typeof roadmapInput>,
  signal: AbortSignal,
  apiKey?: string,
) {
  const ai = await callGemini(
    `Create a practical learning roadmap. Goal: "${input.goal}". Level: "${input.level}". Known/mapped concepts: [${input.concepts.join(', ')}]. Return strict JSON { "overview": string, "stages": [ { "title": string, "focus": string, "actions": [string, string, string], "checkpoint": string } ] } with 4 progressive stages.`,
    roadmapSchema,
    signal,
    apiKey,
  );
  if (ai) return { mode: 'gemini' as AiMode, ...ai };

  const anchor = input.concepts[0] || input.goal;
  const second = input.concepts[1] || 'Core principles';
  return {
    mode: 'structured' as AiMode,
    overview: `A 4-stage adaptive path toward "${input.goal}" calibrated for a ${input.level} learner${input.concepts.length ? `, anchored to ${input.concepts.slice(0, 3).join(', ')}` : ''}.`,
    stages: [
      {
        title: '1. Map the Foundations',
        focus: `Clarify core vocabulary and intuition around ${anchor}.`,
        actions: [
          `Add or review "${anchor}" and its prerequisites in your Knowledge Graph`,
          `Ask the AI Tutor for a ${input.level}-level mental model and common pitfalls`,
          'Create 3 active-recall flashcards for key definitions',
        ],
        checkpoint: `Explain "${anchor}" cleanly in 3 sentences without looking at notes.`,
      },
      {
        title: '2. Connect & Experiment',
        focus: `Link ${second} with hands-on exploration in Interactive Labs.`,
        actions: [
          'Run an Interactive Lab simulation and observe how changing parameters shifts behavior',
          'Draw labeled relationships between at least 4 concepts in Knowledge Graph',
          'Summarize one cause-and-effect relationship in node notes',
        ],
        checkpoint: 'Predict how a parameter change alters the outcome before running the lab.',
      },
      {
        title: '3. Ground in Research',
        focus: `Verify claims against peer-reviewed literature in Research Studio.`,
        actions: [
          `Search Crossref for recent publications on "${input.goal.slice(0, 60)}"`,
          'Run Research Synthesis to extract themes and open verification questions',
          'Save at least 2 primary DOI sources to your Knowledge Vault',
        ],
        checkpoint: 'Distinguish what metadata summarizes from what full text must confirm.',
      },
      {
        title: '4. Stress-Test & Master',
        focus: 'Defend ideas under questioning and lock in long-term retention.',
        actions: [
          `Complete a 3-turn Socratic Debate defending or challenging a core claim in ${anchor}`,
          'Pass a Concept Quiz at 75%+ mastery',
          'Review due flashcards to reinforce spaced repetition streaks',
        ],
        checkpoint: 'Articulate both the strongest argument for your thesis and its key boundary condition.',
      },
    ],
  };
}

export async function generateQuiz(
  input: z.infer<typeof quizInput>,
  signal: AbortSignal,
  apiKey?: string,
) {
  const ai = await callGemini(
    `Generate ${input.count} conceptual multiple-choice questions on "${input.topic}" for a ${input.level} learner. Return strict JSON { "questions": [ { "prompt": string, "options": [string, string, string, string], "correctIndex": 0..3, "explanation": string } ] }.`,
    quizSchema,
    signal,
    apiKey,
  );
  if (ai) return { mode: 'gemini' as AiMode, ...ai };

  const topic = input.topic;
  const bank = [
    {
      prompt: `When studying "${topic}" at a ${input.level} level, what is the strongest reason to test ideas on unseen cases rather than only familiar examples?`,
      options: [
        'To evaluate whether patterns generalize beyond memorized instances',
        'To increase the total number of stored notes regardless of accuracy',
        'To avoid defining any measurable objective or error metric',
        'To replace primary sources with unverified summaries',
      ],
      correctIndex: 0,
      explanation: `Testing on unseen cases checks true generalization and prevents confusing memorization with understanding of ${topic}.`,
    },
    {
      prompt: `How does mapping "${topic}" as connected concepts in a knowledge graph improve retention?`,
      options: [
        'It eliminates the need to verify claims with sources',
        'It makes explicit how prerequisites, mechanisms, and trade-offs depend on each other',
        'It guarantees every node has identical weight and meaning',
        'It replaces active recall with passive reading',
      ],
      correctIndex: 1,
      explanation: 'Explicit relationships expose dependencies, contrasts, and gaps in understanding rather than isolated facts.',
    },
    {
      prompt: `Suppose a peer-reviewed abstract or tool summary mentions "${topic}". What is the most rigorous next step before citing it as evidence?`,
      options: [
        'Cite the title immediately without opening the DOI',
        'Assume any publication after 2020 is universally valid',
        'Inspect the primary source via its DOI to verify methods, scope, and limitations',
        'Discard all earlier literature automatically',
      ],
      correctIndex: 2,
      explanation: 'Metadata and summaries help discover sources, but verifying methods and limitations in the full source is required before citing.',
    },
    {
      prompt: `Which practice best strengthens long-term mastery of "${topic}" after learning the initial definition?`,
      options: [
        'Re-reading the same paragraph repeatedly in one sitting',
        'Combining active recall flashcards, hands-on experimentation, and defending against counter-examples',
        'Skipping difficult questions so confidence stays high',
        'Changing topics every five minutes without synthesis',
      ],
      correctIndex: 1,
      explanation: 'Active recall, parameter intuition, and Socratic questioning work together to build durable conceptual mastery.',
    },
    {
      prompt: `When diagnosing unexpected behavior in a model or argument about "${topic}", what should you inspect first?`,
      options: [
        'Underlying assumptions, input quality, and boundary conditions',
        'Only the cosmetic layout of your notes',
        'Whether the topic name is longer than three words',
        'A random unrelated paper',
      ],
      correctIndex: 0,
      explanation: 'Most failures trace back to violated assumptions, noisy/unrepresentative inputs, or overlooked boundary conditions.',
    },
    {
      prompt: `Why is documenting both supporting evidence and limitations important when learning "${topic}"?`,
      options: [
        'It prevents over-claiming and clarifies exactly where the idea applies reliably',
        'It makes flashcards impossible to answer',
        'It removes the need for quantitative checks',
        'It ensures every experiment converges immediately',
      ],
      correctIndex: 0,
      explanation: 'Knowing where a concept breaks down is just as valuable as knowing where it works.',
    },
  ];

  return {
    mode: 'structured' as AiMode,
    questions: bank.slice(0, input.count),
  };
}
