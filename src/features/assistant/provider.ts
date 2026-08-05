import { QUESTIONS, QUESTION_ORDER } from "./catalog";
import { runRuleEngine } from "./rule-engine";
import type {
  AssistantAnswers,
  AssistantProvider,
  AssistantQuestion,
  AssistantTurn,
  ChatMessage,
  QuestionId,
  QrRecommendation,
} from "./types";
import { createMessageId } from "./types";

function questionById(id: QuestionId): AssistantQuestion {
  const q = QUESTIONS[id];
  return {
    id: q.id,
    prompt: q.prompt,
    helper: q.helper,
    options: q.options.map((o) => ({
      id: o.id,
      label: o.label,
      description: o.description,
    })),
  };
}

function labelFor(questionId: QuestionId, optionId: string): string {
  const opt = QUESTIONS[questionId].options.find((o) => o.id === optionId);
  return opt?.label ?? optionId;
}

function assistantText(text: string, questionId?: QuestionId): ChatMessage {
  return {
    id: createMessageId("a"),
    role: "assistant",
    text,
    questionId,
  };
}

function userText(text: string): ChatMessage {
  return {
    id: createMessageId("u"),
    role: "user",
    text,
  };
}

function nextQuestionId(answers: AssistantAnswers): QuestionId | null {
  for (const id of QUESTION_ORDER) {
    if (answers[id] == null) return id;
  }
  return null;
}

function buildRecommendationsMessage(
  recommendations: QrRecommendation[],
): ChatMessage {
  const titles = recommendations.map((r) => r.shortTitle).join(", ");
  return {
    id: createMessageId("a"),
    role: "assistant",
    text: `Based on what you shared, I’d start with these: ${titles}. I’ve explained why each one fits — pick any to open the generator.`,
    recommendations,
  };
}

/**
 * Deterministic conversational provider.
 * Replace with an LLM provider that returns the same AssistantTurn shape.
 */
export class RuleEngineAssistantProvider implements AssistantProvider {
  readonly id = "rules" as const;

  start(): AssistantTurn {
    const first = questionById("business");
    return {
      messages: [
        assistantText(
          "Hi — I’ll ask a few quick questions and recommend the right QR codes for you. No need to know QR types up front.",
        ),
        assistantText(first.prompt, first.id),
      ],
      nextQuestion: first,
      recommendations: [],
      done: false,
    };
  }

  answer(
    answers: AssistantAnswers,
    questionId: QuestionId,
    optionId: string,
  ): AssistantTurn {
    const nextAnswers: AssistantAnswers = {
      ...answers,
      [questionId]: optionId,
    };

    const messages: ChatMessage[] = [
      userText(labelFor(questionId, optionId)),
    ];

    const upcoming = nextQuestionId(nextAnswers);
    if (!upcoming) {
      const recommendations = this.recommend(nextAnswers);
      messages.push(buildRecommendationsMessage(recommendations));
      return {
        messages,
        nextQuestion: null,
        recommendations,
        done: true,
      };
    }

    const q = questionById(upcoming);
    // Light bridging copy between questions
    const bridges: Partial<Record<QuestionId, string>> = {
      action: "Got it.",
      goal: "Nice.",
      location: "Almost there.",
      reviews: "Two more.",
      whatsapp: "Last one.",
    };
    const bridge = bridges[upcoming];
    if (bridge) {
      messages.push(assistantText(bridge));
    }
    messages.push(assistantText(q.prompt, q.id));

    return {
      messages,
      nextQuestion: q,
      recommendations: [],
      done: false,
    };
  }

  recommend(answers: AssistantAnswers): QrRecommendation[] {
    return runRuleEngine(answers);
  }
}

/** Factory — swap implementation when LLM lands without touching UI. */
export function createAssistantProvider(
  kind: "rules" | "llm" = "rules",
): AssistantProvider {
  if (kind === "llm") {
    // Placeholder: fall back to rules until an LLM provider is implemented.
    return new RuleEngineAssistantProvider();
  }
  return new RuleEngineAssistantProvider();
}
