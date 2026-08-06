"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Bot, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CUSTOM_TEMPLATE_ID,
  templateHref,
} from "@/features/generator/marketplace";
import { QR_CONTENT_TYPE_LABELS } from "@/features/generator/types";
import { createAssistantProvider } from "./provider";
import type {
  AssistantAnswers,
  AssistantQuestion,
  ChatMessage,
  QrRecommendation,
} from "./types";
import { cn } from "@/lib/utils";

const provider = createAssistantProvider("rules");

export function AssistantChat({ className }: { className?: string }) {
  const router = useRouter();
  const [answers, setAnswers] = useState<AssistantAnswers>({});
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState<AssistantQuestion | null>(null);
  const [recommendations, setRecommendations] = useState<QrRecommendation[]>(
    [],
  );
  const [done, setDone] = useState(false);
  const scrollerRef = useRef<HTMLDivElement>(null);

  function applyRecommendation(rec: QrRecommendation) {
    router.push(templateHref(rec.templateId ?? CUSTOM_TEMPLATE_ID, rec.contentType));
  }

  async function bootstrap() {
    const turn = await Promise.resolve(provider.start());
    setAnswers({});
    setMessages(turn.messages);
    setQuestion(turn.nextQuestion);
    setRecommendations(turn.recommendations);
    setDone(turn.done);
  }

  useEffect(() => {
    void bootstrap();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount once
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, question, recommendations]);

  async function onPick(optionId: string) {
    if (!question || done) return;
    const turn = await Promise.resolve(
      provider.answer(answers, question.id, optionId),
    );
    setAnswers((prev) => ({ ...prev, [question.id]: optionId }));
    setMessages((prev) => [...prev, ...turn.messages]);
    setQuestion(turn.nextQuestion);
    setRecommendations(turn.recommendations);
    setDone(turn.done);
  }

  return (
    <div
      className={cn(
        "flex h-full min-h-[420px] flex-col overflow-hidden rounded-2xl border border-border bg-card vyru-shadow",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-brand/12 text-brand">
            <Bot className="size-4" aria-hidden />
          </span>
          <div>
            <p className="font-heading text-sm font-semibold tracking-tight">
              QR Strategy Assistant
            </p>
            <p className="text-[11px] text-muted-foreground">
              Rule-based guide · AI-ready
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => void bootstrap()}
          aria-label="Restart conversation"
        >
          <RotateCcw className="size-3.5" />
          Restart
        </Button>
      </div>

      <div
        ref={scrollerRef}
        className="flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-5"
        role="log"
        aria-live="polite"
        aria-relevant="additions"
      >
        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} onSelect={applyRecommendation} />
        ))}
      </div>

      <div className="border-t border-border bg-muted/20 px-4 py-3 sm:px-5">
        {question && !done ? (
          <fieldset>
            <legend className="sr-only">{question.prompt}</legend>
            {question.helper ? (
              <p className="mb-2 text-xs text-muted-foreground">{question.helper}</p>
            ) : null}
            <div className="flex flex-wrap gap-1.5">
              {question.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => void onPick(opt.id)}
                  title={opt.description}
                  className="rounded-full border border-border bg-background px-3 py-1.5 text-left text-xs font-medium transition-colors hover:border-brand/40 hover:bg-brand/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </fieldset>
        ) : done ? (
          <p className="text-xs text-muted-foreground">
            Choose a recommendation above, or restart to try different answers.
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">Loading assistant…</p>
        )}
      </div>
    </div>
  );
}

function MessageBubble({
  message,
  onSelect,
}: {
  message: ChatMessage;
  onSelect: (rec: QrRecommendation) => void;
}) {
  const isUser = message.role === "user";
  return (
    <div
      className={cn("flex", isUser ? "justify-end" : "justify-start")}
    >
      <div
        className={cn(
          "max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed sm:max-w-[85%]",
          isUser
            ? "rounded-br-md bg-foreground text-background"
            : "rounded-bl-md border border-border bg-background text-foreground",
        )}
      >
        <p className="text-pretty">{message.text}</p>
        {message.recommendations && message.recommendations.length > 0 ? (
          <ul className="mt-3 space-y-2.5">
            {message.recommendations.map((rec) => (
              <li key={rec.id}>
                <RecommendationCard rec={rec} onSelect={onSelect} />
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}

function RecommendationCard({
  rec,
  onSelect,
}: {
  rec: QrRecommendation;
  onSelect: (rec: QrRecommendation) => void;
}) {
  return (
    <article className="rounded-xl border border-border/80 bg-card/80 p-3 text-left">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Sparkles className="size-3.5 text-brand" aria-hidden />
            <h3 className="font-heading text-sm font-semibold tracking-tight">
              {rec.title}
            </h3>
            <Badge variant="outline" className="h-5 text-[0.65rem]">
              {QR_CONTENT_TYPE_LABELS[rec.contentType]}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground text-pretty">
            {rec.summary}
          </p>
        </div>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-pretty">
        <span className="font-medium text-foreground">Why: </span>
        <span className="text-muted-foreground">{rec.why}</span>
      </p>
      <p className="mt-1.5 text-[11px] text-muted-foreground text-pretty">
        Tip: {rec.tip}
      </p>
      <Button
        type="button"
        size="sm"
        className="mt-3 w-full justify-between sm:w-auto"
        onClick={() => onSelect(rec)}
      >
        Create this QR
        <ArrowRight className="size-3.5 opacity-80" aria-hidden />
      </Button>
    </article>
  );
}
