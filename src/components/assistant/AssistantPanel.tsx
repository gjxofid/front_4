"use client";

import { ArrowUp, Check, CircleAlert, LoaderCircle, RotateCcw, Square, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Exchange } from "@/lib/agent/client";
import { useAssistant } from "@/store/assistant";
import { RecommendationCard } from "./RecommendationCard";

const MAX_CHARS = 500;
const EXAMPLES = ["15만 원 이하로 조용한 키보드 추천해줘", "텐키리스 키보드 중에 가장 싼 조합은?", "5만 원 이하 데스크 매트 보여줘"];

function statusText(ex: Exchange | undefined): string {
  if (!ex) return "";
  if (ex.status === "streaming") {
    const running = ex.steps.findLast((s) => s.status === "running");
    return running ? `${running.label} 중` : "답변을 만드는 중";
  }
  if (ex.status === "done") return ex.cards.length > 0 ? `답변 완료, 추천 ${ex.cards.length}개` : "답변 완료";
  return ex.notice ?? "";
}

function Steps({ ex }: { ex: Exchange }) {
  if (ex.steps.length === 0) return null;
  return (
    <ol className="mb-2 space-y-1" aria-label="도우미가 한 일">
      {ex.steps.map((s) => (
        <li key={s.id} className="flex items-center gap-2 text-[13px] text-muted">
          {s.status === "running" ? (
            <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />
          ) : s.status === "ok" ? (
            <Check size={14} className="text-ok" aria-hidden="true" />
          ) : (
            <CircleAlert size={14} className="text-danger" aria-hidden="true" />
          )}
          <span>
            {s.label}
            {s.status === "running" ? " 중…" : s.summary ? ` · ${s.summary}` : ""}
            {s.status === "error" && <span className="sr-only"> (실패, 도우미가 다시 시도함)</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Shopping assistant in a native <dialog> drawer, like the mini cart. */
export function AssistantPanel() {
  const ref = useRef<HTMLDialogElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { open, setOpen, exchanges, busy, ask, stop, retry, reset } = useAssistant();
  const [draft, setDraft] = useState("");
  const close = () => setOpen(false);
  const last = exchanges.at(-1);
  const test = exchanges.some((ex) => ex.test);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      inputRef.current?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);

  // follow the answer as it streams, unless the shopper scrolled up to read
  const lastAnswerLength = last ? last.answer.length + last.steps.length + last.cards.length : 0;
  const stick = useRef(true);
  useEffect(() => {
    const el = logRef.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [lastAnswerLength, exchanges.length]);

  function submit(text: string) {
    if (busy || !text.trim()) return;
    stick.current = true;
    setDraft("");
    void ask(text.slice(0, MAX_CHARS));
  }

  return (
    <dialog
      ref={ref}
      className="drawer assistant-drawer"
      aria-labelledby="assistant-title"
      onClose={close}
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-start gap-2 border-b border-line px-5 py-4">
          <div className="min-w-0 flex-1">
            <h2 id="assistant-title" className="flex items-center gap-2 text-lg font-semibold">
              쇼핑 도우미
              {test && (
                <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[12px] font-medium text-muted">테스트 모델</span>
              )}
            </h2>
            <p className="text-[13px] text-muted">타건소 상품 데이터로만 답해요. 결제·주문은 하지 않아요.</p>
          </div>
          {exchanges.length > 0 && (
            <button
              type="button"
              onClick={reset}
              className="grid h-10 w-10 place-items-center rounded-full hover:bg-surface-2"
              aria-label="새 대화 시작"
            >
              <RotateCcw size={18} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={close}
            className="grid h-10 w-10 place-items-center rounded-full hover:bg-surface-2"
            aria-label="도우미 닫기"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div
          ref={logRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
          }}
          className="flex-1 space-y-6 overflow-y-auto px-5 py-5"
        >
          {exchanges.length === 0 ? (
            <div>
              <p className="font-medium">원하는 조건을 말해 주세요</p>
              <p className="mt-1 text-[14px] text-muted">
                예산, 배열(65%·75%·텐키리스), 소리 같은 조건으로 상품과 옵션 조합을 골라 드려요. 장바구니에는 직접 담으시면 돼요.
              </p>
              <ul className="mt-4 flex flex-col items-start gap-2" aria-label="예시 질문">
                {EXAMPLES.map((q) => (
                  <li key={q}>
                    <button
                      type="button"
                      onClick={() => submit(q)}
                      className="rounded-full border border-line-strong px-4 py-2 text-left text-[14px] hover:bg-surface-2"
                    >
                      {q}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            exchanges.map((ex) => (
              <section key={ex.id} aria-label={`질문: ${ex.question}`}>
                <p className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-fg px-4 py-2.5 text-[15px] text-white">
                  {ex.question}
                </p>
                <div className="mt-3">
                  <Steps ex={ex} />
                  {ex.answer && <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{ex.answer}</p>}
                  {ex.status === "streaming" && !ex.answer && ex.steps.length === 0 && (
                    <p className="flex items-center gap-2 text-[14px] text-muted">
                      <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />
                      생각하는 중…
                    </p>
                  )}
                  {ex.cards.length > 0 && (
                    <div className="mt-3 space-y-3">
                      {ex.cards.map((c) => (
                        <RecommendationCard key={`${c.slug}-${c.description}`} card={c} onNavigate={close} />
                      ))}
                    </div>
                  )}
                  {ex.notice && (
                    <p className={`mt-2 text-[13px] ${ex.status === "error" ? "text-danger" : "text-muted"}`}>{ex.notice}</p>
                  )}
                  {ex.status === "error" && ex === last && (
                    <button
                      type="button"
                      onClick={retry}
                      className="mt-2 rounded-full border border-line-strong px-4 py-2 text-[14px] hover:bg-surface-2"
                    >
                      다시 시도
                    </button>
                  )}
                </div>
              </section>
            ))
          )}
        </div>

        {/* one short announcement per change instead of reading every streamed word */}
        <p className="sr-only" role="status">
          {statusText(last)}
        </p>

        <form
          className="border-t border-line px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))]"
          onSubmit={(e) => {
            e.preventDefault();
            submit(draft);
          }}
        >
          <div className="flex items-end gap-2 rounded-2xl border border-line-strong bg-surface px-3 py-2 focus-within:border-fg focus-within:ring-1 focus-within:ring-fg">
            <label htmlFor="assistant-input" className="sr-only">
              도우미에게 질문
            </label>
            <textarea
              id="assistant-input"
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value.slice(0, MAX_CHARS))}
              onKeyDown={(e) => {
                // Enter sends, Shift+Enter adds a line; ignore Enter while composing Korean
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  submit(draft);
                }
              }}
              rows={1}
              maxLength={MAX_CHARS}
              placeholder="예: 20만 원 이하 텐키리스 키보드"
              className="max-h-32 min-h-10 flex-1 resize-none bg-transparent py-2 text-[16px] outline-none focus-visible:outline-none"
              aria-describedby="assistant-count"
            />
            {busy ? (
              <button
                type="button"
                onClick={stop}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-fg text-white"
                aria-label="답변 중지"
              >
                <Square size={14} fill="currentColor" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!draft.trim()}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent text-white disabled:bg-line-strong"
                aria-label="보내기"
              >
                <ArrowUp size={18} aria-hidden="true" />
              </button>
            )}
          </div>
          <p id="assistant-count" className="mt-1 text-right text-[12px] text-muted tabular">
            {draft.length}/{MAX_CHARS}
          </p>
        </form>
      </div>
    </dialog>
  );
}
