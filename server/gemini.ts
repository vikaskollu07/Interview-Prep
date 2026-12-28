import { GoogleGenAI } from "@google/genai";

let cachedAi: GoogleGenAI | null = null;
let cachedApiKey: string | undefined;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the server. Please set it in Settings > Secrets.");
  }
  if (!cachedAi || cachedApiKey !== apiKey) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
    cachedApiKey = apiKey;
  }
  return cachedAi;
}

const DEFAULT_MODEL = "gemini-4-hydrogen";
const FAST_MODEL = "gemini-3.5-flash-lite";

export async function generateInterviewQuestion(role: string, topic: string): Promise<string> {
  const ai = getAiClient();
  const interaction = await ai.interactions.create({
    model: DEFAULT_MODEL,
    input: `You are a senior technical interviewer for a ${role} position. Ask a challenging technical question about ${topic}. Keep it concise.`,
    generation_config: { thinking_level: "low" },
    store: false,
  });
  return interaction.output_text ?? "";
}

export async function getInterviewFeedback(question: string, answer: string): Promise<unknown> {
  const ai = getAiClient();
  const interaction = await ai.interactions.create({
    model: DEFAULT_MODEL,
    input: `Question: ${question}\nUser Answer: ${answer}\n\nAnalyze this answer for technical correctness, clarity, and confidence. Provide a score out of 100 for each and 3 specific suggestions for improvement. Return in JSON format.`,
    generation_config: { thinking_level: "low" },
    response_format: {
      type: "text",
      mime_type: "application/json",
    },
    store: false,
  });
  const jsonStr = interaction.output_text?.trim() || "{}";
  return JSON.parse(jsonStr);
}

export interface InterviewChatMessage {
  role: "user" | "ai";
  text: string;
}

export interface InterviewTurnResponse {
  interviewerMessage: string;
  questionTopic: string;
  hint?: string;
  isComplete: boolean;
}

export async function conductMockInterviewTurn(params: {
  type: string;
  role: string;
  difficulty: string;
  history: InterviewChatMessage[];
  questionNumber: number;
  maxQuestions: number;
}): Promise<InterviewTurnResponse> {
  const ai = getAiClient();
  const { type, role, difficulty, history, questionNumber, maxQuestions } = params;
  const isOpening = history.length === 0;
  const shouldWrapUp = questionNumber >= maxQuestions && history.some((m) => m.role === "user");

  const transcript = history
    .slice(-16)
    .map((m) => `${m.role === "ai" ? "Interviewer" : "Candidate"}: ${m.text}`)
    .join("\n\n");

  const systemInstruction = [
    `You are a realistic, supportive senior hiring interviewer conducting a ${difficulty} ${role} ${type}.`,
    "Keep each response concise (2 to 4 sentences max) and natural for spoken or chat conversation.",
    "Ask only ONE focused question per turn.",
    "Do not give away full answers or detailed grading during the interview.",
    shouldWrapUp
      ? "The candidate just answered the final question. Thank them warmly, briefly acknowledge their final answer, let them know the interview is complete and they can click 'End & Get Feedback' for their detailed scorecard, and set isComplete=true."
      : isOpening
      ? `This is the opening turn (Question 1 of ${maxQuestions}). Briefly welcome the candidate and ask the first strong, role-appropriate question. Set isComplete=false.`
      : `Acknowledge the candidate's last answer in one natural sentence, then ask Question ${questionNumber + 1} of ${maxQuestions} (either a smart follow-up or a new core topic). Set isComplete=false.`,
  ].join(" ");

  const input = isOpening
    ? `Start the ${difficulty} ${role} ${type}. Total questions planned: ${maxQuestions}.`
    : `Interview Transcript so far:\n${transcript}\n\nRespond as the interviewer.`;

  const interaction = await ai.interactions.create({
    model: FAST_MODEL,
    system_instruction: systemInstruction,
    input,
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: {
        type: "object",
        properties: {
          interviewerMessage: { type: "string" },
          questionTopic: { type: "string" },
          hint: { type: "string" },
          isComplete: { type: "boolean" },
        },
        required: ["interviewerMessage", "questionTopic", "isComplete"],
      },
    },
    store: false,
  });

  const jsonStr = interaction.output_text?.trim() || "{}";
  const parsed = JSON.parse(jsonStr) as Partial<InterviewTurnResponse>;
  return {
    interviewerMessage:
      typeof parsed.interviewerMessage === "string" && parsed.interviewerMessage.trim()
        ? parsed.interviewerMessage.trim()
        : "Thanks for sharing that. Can you walk me through a challenging trade-off you made in a recent project?",
    questionTopic:
      typeof parsed.questionTopic === "string" && parsed.questionTopic.trim()
        ? parsed.questionTopic.trim()
        : type,
    hint: typeof parsed.hint === "string" && parsed.hint.trim() ? parsed.hint.trim() : undefined,
    isComplete: Boolean(shouldWrapUp || parsed.isComplete),
  };
}

export interface MockInterviewEvaluation {
  confidence: number;
  clarity: number;
  grammar: number;
  technical: number;
  overallSummary: string;
  strengths: string[];
  suggestions: string[];
}

function clampScore(value: unknown, fallback = 60): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export async function evaluateMockInterview(params: {
  type: string;
  role: string;
  difficulty: string;
  transcript: InterviewChatMessage[];
}): Promise<MockInterviewEvaluation> {
  const ai = getAiClient();
  const { type, role, difficulty, transcript } = params;

  const formattedTranscript = transcript
    .slice(-24)
    .map((m) => `${m.role === "ai" ? "Interviewer" : "Candidate"}: ${m.text}`)
    .join("\n\n");

  const interaction = await ai.interactions.create({
    model: FAST_MODEL,
    system_instruction: [
      `You are an objective hiring bar-raiser evaluating a ${difficulty} ${role} ${type}.`,
      "Score strictly and honestly based ONLY on what the candidate actually said in the transcript (0 to 100).",
      "Very brief, vague, or off-topic answers must receive low technical/clarity scores (20-55).",
      "Strong structured answers with concrete details, trade-offs, and accurate concepts earn higher scores (75-95).",
      "Provide a concise overallSummary (2 sentences), 2 to 3 specific strengths referencing the candidate's actual points, and 3 concrete actionable suggestions.",
    ].join(" "),
    input: `Full Interview Transcript:\n${formattedTranscript}`,
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: {
        type: "object",
        properties: {
          confidence: { type: "number" },
          clarity: { type: "number" },
          grammar: { type: "number" },
          technical: { type: "number" },
          overallSummary: { type: "string" },
          strengths: {
            type: "array",
            items: { type: "string" },
          },
          suggestions: {
            type: "array",
            items: { type: "string" },
          },
        },
        required: [
          "confidence",
          "clarity",
          "grammar",
          "technical",
          "overallSummary",
          "strengths",
          "suggestions",
        ],
      },
    },
    store: false,
  });

  const jsonStr = interaction.output_text?.trim() || "{}";
  const parsed = JSON.parse(jsonStr) as Partial<MockInterviewEvaluation>;
  const strengths = Array.isArray(parsed.strengths)
    ? parsed.strengths.filter((s): s is string => typeof s === "string" && s.trim().length > 0).slice(0, 4)
    : [];
  const suggestions = Array.isArray(parsed.suggestions)
    ? parsed.suggestions.filter((s): s is string => typeof s === "string" && s.trim().length > 0).slice(0, 5)
    : [];

  return {
    confidence: clampScore(parsed.confidence),
    clarity: clampScore(parsed.clarity),
    grammar: clampScore(parsed.grammar),
    technical: clampScore(parsed.technical),
    overallSummary:
      typeof parsed.overallSummary === "string" && parsed.overallSummary.trim()
        ? parsed.overallSummary.trim()
        : "Evaluation completed based on your interview responses.",
    strengths: strengths.length > 0 ? strengths : ["Completed the interview session."],
    suggestions:
      suggestions.length > 0
        ? suggestions
        : ["Give more concrete examples and explain the reasoning behind your trade-offs."],
  };
}

export interface DoubtHistoryMessage {
  role: "user" | "ai";
  text: string;
}

export interface SolveDoubtOptions {
  context?: string;
  topic?: string;
  codeSnippet?: string;
  history?: DoubtHistoryMessage[];
  mode?: "fast" | "deep";
}

function buildDoubtPromptPayload(doubt: string, opts: SolveDoubtOptions) {
  const historyBlock =
    opts.history && opts.history.length > 0
      ? `Previous Conversation:\n${opts.history
          .slice(-6)
          .map((m) => `${m.role === "user" ? "Student" : "Mentor"}: ${m.text}`)
          .join("\n\n")}\n\n`
      : "";

  const topicLine = opts.topic && opts.topic !== "Auto" ? `Focus Area: ${opts.topic}\n` : "";
  const contextLine = opts.context ? `Additional Context: ${opts.context}\n` : "";
  const codeBlock = opts.codeSnippet?.trim()
    ? `\nAttached Code / Error Log:\n\`\`\`\n${opts.codeSnippet.trim()}\n\`\`\`\n`
    : "";

  const systemInstruction = [
    "You are a principal software engineer and technical interview mentor known for crystal-clear, 100% accurate answers.",
    "Follow these rules on every answer:",
    "1. Start with a concise, direct answer or exact root cause.",
    "2. Explain the 'why' step by step with concrete examples and edge cases.",
    "3. For code or debugging doubts, provide verified, runnable code in fenced markdown blocks with the exact language tag (e.g. ```tsx, ```python, ```sql). Double-check all quotes, imports, brackets, and variable names so the snippet executes with zero syntax errors.",
    "4. For algorithm / DSA doubts, always include exact Time and Space Complexity and the optimal approach.",
    "5. Format Big-O and math expressions inside inline backticks (e.g. `O(log n)`, `O(n^2)`) rather than LaTeX $...$ delimiters.",
    "6. Never invent non-existent APIs or syntax; state clear assumptions if a prompt is ambiguous.",
  ].join("\n");

  const input = `${historyBlock}${topicLine}${contextLine}Current Doubt:\n${doubt.trim()}${codeBlock}`;
  const isDeep = opts.mode === "deep";

  return {
    model: isDeep ? DEFAULT_MODEL : FAST_MODEL,
    systemInstruction,
    input,
    isDeep,
  };
}

export async function solveDoubt(
  doubt: string,
  contextOrOptions?: string | SolveDoubtOptions
): Promise<string> {
  const ai = getAiClient();
  const opts: SolveDoubtOptions =
    typeof contextOrOptions === "string"
      ? { context: contextOrOptions }
      : contextOrOptions || {};

  const { model, systemInstruction, input, isDeep } = buildDoubtPromptPayload(doubt, opts);

  const interaction = await ai.interactions.create({
    model,
    system_instruction: systemInstruction,
    input,
    ...(isDeep ? { generation_config: { thinking_level: "low" } } : {}),
    store: false,
  });
  return interaction.output_text ?? "";
}

export async function* solveDoubtStream(
  doubt: string,
  opts: SolveDoubtOptions = {}
): AsyncGenerator<string> {
  const ai = getAiClient();
  const { model, systemInstruction, input, isDeep } = buildDoubtPromptPayload(doubt, opts);

  if (isDeep) {
    const interaction = await ai.interactions.create({
      model,
      system_instruction: systemInstruction,
      input,
      generation_config: { thinking_level: "low" },
      store: false,
    });
    const text = interaction.output_text ?? "";
    if (text) yield text;
    return;
  }

  const stream = await ai.interactions.create({
    model,
    system_instruction: systemInstruction,
    input,
    stream: true,
    store: false,
  });

  for await (const event of stream) {
    if (event.event_type === "step.delta" && event.delta.type === "text" && event.delta.text) {
      yield event.delta.text;
    }
  }
}

export async function reviewCode(code: string, problem: string): Promise<string> {
  const ai = getAiClient();
  const interaction = await ai.interactions.create({
    model: FAST_MODEL,
    system_instruction:
      "You are a senior coding interview coach. Review the candidate's code concisely in markdown: highlight (1) correctness & edge cases, (2) time/space complexity, and (3) concrete optimization or bug fixes with minimal runnable snippets.",
    input: `Problem:\n${problem}\n\nCandidate Code:\n\`\`\`\n${code}\n\`\`\``,
    store: false,
  });
  return interaction.output_text ?? "";
}

export interface JavaTestCaseInput {
  index: number;
  args: unknown[];
  expected: unknown;
}

export interface JavaEvalResultItem {
  index: number;
  passed: boolean;
  actual: string;
  stdout: string;
  error?: string;
}

export interface JavaEvalResponse {
  compileError?: string;
  results: JavaEvalResultItem[];
}

export async function evaluateJavaCode(params: {
  problemTitle: string;
  problemDescription: string;
  functionName: string;
  code: string;
  tests: JavaTestCaseInput[];
}): Promise<JavaEvalResponse> {
  const ai = getAiClient();
  const { problemTitle, problemDescription, functionName, code, tests } = params;

  const interaction = await ai.interactions.create({
    model: FAST_MODEL,
    system_instruction:
      "You are a strict Java 17 compiler and JUnit test runner. Trace the submitted Java Solution class line-by-line without assuming fixes. If there is any syntax, type, or missing-return compile error, set compileError and return empty results. Otherwise trace each test input strictly, capture System.out output, compute exact actual return value as a compact JSON string, and mark passed=true ONLY if actual matches expected (for Two Sum, any valid pair [i, j] with i != j and nums[i] + nums[j] == target passes).",
    input: JSON.stringify({
      problemTitle,
      problemDescription,
      expectedMethod: functionName,
      javaCode: code,
      testCases: tests,
    }),
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: {
        type: "object",
        properties: {
          compileError: { type: "string" },
          results: {
            type: "array",
            items: {
              type: "object",
              properties: {
                index: { type: "number" },
                passed: { type: "boolean" },
                actual: { type: "string" },
                stdout: { type: "string" },
                error: { type: "string" },
              },
              required: ["index", "passed", "actual", "stdout"],
            },
          },
        },
        required: ["results"],
      },
    },
    store: false,
  });

  const jsonStr = interaction.output_text?.trim() || '{"results":[]}';
  return JSON.parse(jsonStr) as JavaEvalResponse;
}

export interface JobPrepGuideResponse {
  matchSummary: string;
  keySkillsToHighlight: string[];
  likelyInterviewQuestions: {
    question: string;
    focusArea: string;
    tip: string;
  }[];
  studyChecklist: string[];
}

export async function generateJobPrepGuide(params: {
  title: string;
  company: string;
  skills: string[];
  excerpt: string;
}): Promise<JobPrepGuideResponse> {
  const ai = getAiClient();
  const { title, company, skills, excerpt } = params;
  const interaction = await ai.interactions.create({
    model: FAST_MODEL,
    system_instruction:
      "You are a technical interview coach. Given a real live job posting, return a concise, actionable JSON interview prep plan with 3 realistic technical/behavioral questions, key skills to emphasize, and a 4-step preparation checklist.",
    input: [
      `Role: ${title}`,
      `Company: ${company}`,
      `Skills: ${skills.join(", ") || "General Engineering"}`,
      `Summary: ${excerpt.slice(0, 600)}`,
    ].join("\n"),
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: {
        type: "object",
        properties: {
          matchSummary: { type: "string" },
          keySkillsToHighlight: {
            type: "array",
            items: { type: "string" },
          },
          likelyInterviewQuestions: {
            type: "array",
            items: {
              type: "object",
              properties: {
                question: { type: "string" },
                focusArea: { type: "string" },
                tip: { type: "string" },
              },
              required: ["question", "focusArea", "tip"],
            },
          },
          studyChecklist: {
            type: "array",
            items: { type: "string" },
          },
        },
        required: [
          "matchSummary",
          "keySkillsToHighlight",
          "likelyInterviewQuestions",
          "studyChecklist",
        ],
      },
    },
    store: false,
  });

  const jsonStr = interaction.output_text?.trim() || "{}";
  return JSON.parse(jsonStr) as JobPrepGuideResponse;
}

export async function generateMarketingContent(params: {
  brandName: string;
  topic: string;
  format: string;
  tone: string;
  audience: string;
}): Promise<string> {
  const ai = getAiClient();
  const { brandName, topic, format, tone, audience } = params;
  const interaction = await ai.interactions.create({
    model: DEFAULT_MODEL,
    system_instruction:
      "You are an expert SaaS copywriter. Return clean, ready-to-publish marketing copy tailored to the requested format, tone, and audience. Do not include meta commentary.",
    input: `Brand: ${brandName}\nFormat: ${format}\nTone: ${tone}\nTarget Audience: ${audience}\nCampaign Brief: ${topic}`,
    generation_config: { thinking_level: "low" },
    store: false,
  });
  return interaction.output_text ?? "";
}

export interface AnimeScene {
  sceneNumber: string;
  timeRange: string;
  title: string;
  japaneseTag: string;
  mood: "cyberpunk_tokyo" | "sakura_sunset" | "shonen_lightning" | "mecha_orbit";
  cameraMotion: "zoom_in" | "pan_left" | "speed_lines" | "float_up";
  visualDirection: string;
  caption: string;
  onScreenSuper?: string;
  ctaText?: string;
}

export interface AnimeStoryboard {
  episodeTitle: string;
  animeStyle: string;
  brandName?: string;
  ctaLabel?: string;
  scenes: AnimeScene[];
}

export interface AdHook {
  angle: string;
  headline: string;
  openingLine: string;
}

export interface PlatformAdVariant {
  platform: string;
  framework: string;
  headline: string;
  primaryText: string;
  cta: string;
}

export interface AdCampaignPackage {
  campaignTitle: string;
  tagline: string;
  strategicAngle: string;
  targetPersona: string;
  creativeDirection: {
    visualVibe: string;
    pacing: string;
    audioCue: string;
  };
  hooks: AdHook[];
  adVariants: PlatformAdVariant[];
  storyboard: AnimeStoryboard;
}

export async function generateProfessionalAdCampaign(params: {
  brandName: string;
  industry: string;
  productOffer: string;
  keyBenefit: string;
  audience: string;
  framework: string;
  tone: string;
  cta: string;
  animeTheme: string;
}): Promise<AdCampaignPackage> {
  const ai = getAiClient();
  const {
    brandName,
    industry,
    productOffer,
    keyBenefit,
    audience,
    framework,
    tone,
    cta,
    animeTheme,
  } = params;

  const interaction = await ai.interactions.create({
    model: DEFAULT_MODEL,
    system_instruction:
      "You are an award-winning Creative Director at a top commercial advertising agency. Craft a high-converting multi-channel ad campaign AND a 1-minute (4 x 15s) commercial video storyboard for the client company. Use concrete metrics, crisp human copy (zero AI clichés), and exact platform-ready deliverables. Return valid JSON matching the schema.",
    input: [
      `Company / Brand: ${brandName}`,
      `Industry: ${industry}`,
      `Product / Offer: ${productOffer}`,
      `Proof Point / Key Benefit: ${keyBenefit}`,
      `Target Customer: ${audience}`,
      `Ad Copy Framework: ${framework}`,
      `Brand Voice / Tone: ${tone}`,
      `Primary CTA: ${cta}`,
      `Video Visual Theme: ${animeTheme}`,
      "Generate: (1) campaignTitle & tagline, (2) strategicAngle & targetPersona, (3) creativeDirection, (4) 3 distinct scroll-stopping hooks, (5) 3 platform ad variants (Meta/Instagram, LinkedIn or TikTok, Google Search Responsive), and (6) a 4-act 60-second commercial storyboard covering 0:00-0:15 (Hook), 0:15-0:30 (Pain/Tension), 0:30-0:45 (Product Reveal & Proof), 0:45-1:00 (Offer & CTA).",
    ].join("\n"),
    generation_config: { thinking_level: "low" },
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: {
        type: "object",
        properties: {
          campaignTitle: { type: "string" },
          tagline: { type: "string" },
          strategicAngle: { type: "string" },
          targetPersona: { type: "string" },
          creativeDirection: {
            type: "object",
            properties: {
              visualVibe: { type: "string" },
              pacing: { type: "string" },
              audioCue: { type: "string" },
            },
            required: ["visualVibe", "pacing", "audioCue"],
          },
          hooks: {
            type: "array",
            items: {
              type: "object",
              properties: {
                angle: { type: "string" },
                headline: { type: "string" },
                openingLine: { type: "string" },
              },
              required: ["angle", "headline", "openingLine"],
            },
          },
          adVariants: {
            type: "array",
            items: {
              type: "object",
              properties: {
                platform: { type: "string" },
                framework: { type: "string" },
                headline: { type: "string" },
                primaryText: { type: "string" },
                cta: { type: "string" },
              },
              required: ["platform", "framework", "headline", "primaryText", "cta"],
            },
          },
          storyboard: {
            type: "object",
            properties: {
              episodeTitle: { type: "string" },
              animeStyle: { type: "string" },
              scenes: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    sceneNumber: { type: "string" },
                    timeRange: { type: "string" },
                    title: { type: "string" },
                    japaneseTag: { type: "string" },
                    onScreenSuper: { type: "string" },
                    mood: {
                      type: "string",
                      enum: ["cyberpunk_tokyo", "sakura_sunset", "shonen_lightning", "mecha_orbit"],
                    },
                    cameraMotion: {
                      type: "string",
                      enum: ["zoom_in", "pan_left", "speed_lines", "float_up"],
                    },
                    visualDirection: { type: "string" },
                    caption: { type: "string" },
                    ctaText: { type: "string" },
                  },
                  required: [
                    "sceneNumber",
                    "timeRange",
                    "title",
                    "japaneseTag",
                    "onScreenSuper",
                    "mood",
                    "cameraMotion",
                    "visualDirection",
                    "caption",
                  ],
                },
              },
            },
            required: ["episodeTitle", "animeStyle", "scenes"],
          },
        },
        required: [
          "campaignTitle",
          "tagline",
          "strategicAngle",
          "targetPersona",
          "creativeDirection",
          "hooks",
          "adVariants",
          "storyboard",
        ],
      },
    },
    store: false,
  });

  const jsonStr = interaction.output_text?.trim() || "{}";
  const parsed = JSON.parse(jsonStr) as AdCampaignPackage;
  parsed.storyboard = {
    ...parsed.storyboard,
    brandName,
    ctaLabel: cta,
  };
  return parsed;
}

export async function generateAnimeStoryboard(params: {
  brandName: string;
  content: string;
  tone: string;
  animeTheme: string;
  ctaLabel?: string;
}): Promise<AnimeStoryboard> {
  const ai = getAiClient();
  const { brandName, content, tone, animeTheme, ctaLabel } = params;
  const interaction = await ai.interactions.create({
    model: DEFAULT_MODEL,
    system_instruction:
      "You are an anime commercial director adapting brand ad copy into a punchy 1-minute (60-second) 4-act commercial reel. Return exactly 4 scenes covering 0:00-0:15, 0:15-0:30, 0:30-0:45, and 0:45-1:00 with bold onScreenSuper text and spoken caption.",
    input: `Brand: ${brandName}\nTone: ${tone}\nCTA: ${ctaLabel || "Get Started"}\nPreferred Anime Style: ${animeTheme}\nSource Content:\n${content}`,
    generation_config: { thinking_level: "low" },
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: {
        type: "object",
        properties: {
          episodeTitle: { type: "string" },
          animeStyle: { type: "string" },
          scenes: {
            type: "array",
            items: {
              type: "object",
              properties: {
                sceneNumber: { type: "string" },
                timeRange: { type: "string" },
                title: { type: "string" },
                japaneseTag: { type: "string" },
                onScreenSuper: { type: "string" },
                mood: {
                  type: "string",
                  enum: ["cyberpunk_tokyo", "sakura_sunset", "shonen_lightning", "mecha_orbit"],
                },
                cameraMotion: {
                  type: "string",
                  enum: ["zoom_in", "pan_left", "speed_lines", "float_up"],
                },
                visualDirection: { type: "string" },
                caption: { type: "string" },
                ctaText: { type: "string" },
              },
              required: [
                "sceneNumber",
                "timeRange",
                "title",
                "japaneseTag",
                "onScreenSuper",
                "mood",
                "cameraMotion",
                "visualDirection",
                "caption",
              ],
            },
          },
        },
        required: ["episodeTitle", "animeStyle", "scenes"],
      },
    },
    store: false,
  });

  const jsonStr = interaction.output_text?.trim() || "{}";
  const parsed = JSON.parse(jsonStr) as AnimeStoryboard;
  parsed.brandName = brandName;
  parsed.ctaLabel = ctaLabel;
  return parsed;
}
