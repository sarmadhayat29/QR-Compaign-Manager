import type { QrContentType } from "@/features/generator/types";

/** Stable IDs for recommended “QR products” — not raw content types. */
export type RecommendationId =
  | "menu"
  | "website"
  | "whatsapp"
  | "google_review"
  | "wifi"
  | "vcard"
  | "phone"
  | "sms"
  | "email"
  | "booking"
  | "social"
  | "store";

export type BusinessTypeId =
  | "restaurant"
  | "cafe"
  | "retail"
  | "freelancer"
  | "gym"
  | "real_estate"
  | "school"
  | "event"
  | "online"
  | "other";

export type DesiredActionId =
  | "visit_page"
  | "order_or_buy"
  | "contact_me"
  | "message_chat"
  | "join_wifi"
  | "leave_review"
  | "save_contact"
  | "book";

export type GoalId =
  | "more_sales"
  | "foot_traffic"
  | "more_reviews"
  | "more_leads"
  | "convenience"
  | "brand_awareness";

export type YesNoId = "yes" | "no";

export type QuestionId =
  | "business"
  | "action"
  | "goal"
  | "location"
  | "reviews"
  | "whatsapp";

export interface AssistantAnswers {
  business?: BusinessTypeId;
  action?: DesiredActionId;
  goal?: GoalId;
  location?: YesNoId;
  reviews?: YesNoId;
  whatsapp?: YesNoId;
}

export interface AssistantOption {
  id: string;
  label: string;
  description?: string;
}

export interface AssistantQuestion {
  id: QuestionId;
  prompt: string;
  helper?: string;
  options: AssistantOption[];
}

export interface QrRecommendation {
  id: RecommendationId;
  title: string;
  /** Human label shown in chat, e.g. “Menu QR” */
  shortTitle: string;
  summary: string;
  why: string;
  /** Underlying generator content type */
  contentType: QrContentType;
  /** Optional marketplace template to open */
  templateId?: string;
  /** Placeholder / tip for the Information step */
  tip: string;
  /** Score from the rule engine (higher = better fit) */
  score: number;
  tags: string[];
}

export type ChatRole = "assistant" | "user" | "system";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  text: string;
  /** When the assistant asks a question */
  questionId?: QuestionId;
  /** Structured recommendations (final turn) */
  recommendations?: QrRecommendation[];
}

export interface AssistantTurn {
  messages: ChatMessage[];
  /** Next question to answer, or null when complete */
  nextQuestion: AssistantQuestion | null;
  recommendations: QrRecommendation[];
  done: boolean;
}

/**
 * Provider interface — RuleEngine today, LLM later.
 * Keep all UI talking to this contract only.
 */
export interface AssistantProvider {
  readonly id: "rules" | "llm";
  /** Initial greeting + first question */
  start(): AssistantTurn | Promise<AssistantTurn>;
  /** Apply an answer and get the next turn */
  answer(
    answers: AssistantAnswers,
    questionId: QuestionId,
    optionId: string,
  ): AssistantTurn | Promise<AssistantTurn>;
  /** Re-run recommendations for current answers (e.g. after LLM upgrade) */
  recommend(answers: AssistantAnswers): QrRecommendation[] | Promise<QrRecommendation[]>;
}

export function createMessageId(prefix = "m"): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
