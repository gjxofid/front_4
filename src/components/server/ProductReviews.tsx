"use client";

import { ImagePlus, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useId, useState } from "react";
import { uploadFile } from "@/kit/upload/client";
import { ApiError, apiFetch } from "@/kit/validation/client";

const MIN = 10;
const MAX = 1000;
const PHOTOS_MAX = 3;
const ACCEPT = "image/jpeg,image/png,image/webp";

interface Review {
  id: string;
  author: string;
  mine: boolean;
  body: string;
  images: string[];
  createdAt: string;
}
type Eligibility =
  | { canWrite: true; photos: boolean }
  | { canWrite: false; reason: "signed-out" | "not-purchased" | "already" };

/**
 * 구매 후기. 이 상품을 결제 완료한 사람만, 상품당 한 번 쓸 수 있다.
 * 별점은 받지 않고, 지어낸 예시 후기도 넣지 않는다(브리프 원칙). 그래서 처음에는 비어 있다.
 */
export function ProductReviews({ slug, productName }: { slug: string; productName: string }) {
  const [items, setItems] = useState<Review[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [elig, setElig] = useState<Eligibility | null>(null);
  const [loading, setLoading] = useState(true);

  const applyPage = useCallback((page: { items: Review[]; nextCursor: string | null; total?: number }, append: boolean) => {
    setItems((prev) => (append ? [...prev, ...page.items] : page.items));
    setCursor(page.nextCursor);
    if (page.total !== undefined) setTotal(page.total);
  }, []);

  const fetchPage = useCallback(
    (after: string | null) =>
      apiFetch<{ items: Review[]; nextCursor: string | null; total?: number }>(
        `/api/products/${slug}/reviews${after ? `?cursor=${encodeURIComponent(after)}` : ""}`,
      ),
    [slug],
  );

  const refresh = useCallback(
    () =>
      Promise.all([fetchPage(null), apiFetch<Eligibility>(`/api/products/${slug}/reviews/eligibility`)])
        .then(([page, e]) => {
          applyPage(page, false);
          setElig(e);
        })
        .catch(() => {})
        .finally(() => setLoading(false)),
    [fetchPage, applyPage, slug],
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function remove(id: string) {
    if (!window.confirm("후기를 지울까요? 사진도 함께 지워져요.")) return;
    await apiFetch(`/api/reviews/${id}`, { method: "DELETE" });
    await refresh();
  }

  return (
    <section aria-labelledby="reviews" className="mt-16 max-w-3xl">
      <h2 id="reviews" className="text-xl font-semibold">
        구매 후기 {total !== null && <span className="tabular text-muted">{total}</span>}
      </h2>

      {elig?.canWrite && <ReviewForm slug={slug} productName={productName} photos={elig.photos} onDone={refresh} />}
      {elig && !elig.canWrite && (
        <p className="mt-3 text-[14px] text-muted">
          {elig.reason === "already" ? "이 상품에 후기를 남겼어요." : "이 상품을 결제한 분만 후기를 남길 수 있어요."}
        </p>
      )}

      {loading && items.length === 0 ? (
        <div className="mt-6 h-24 animate-pulse rounded-[18px] bg-surface-2" aria-hidden="true" />
      ) : items.length === 0 ? (
        <p className="mt-6 rounded-[18px] border border-dashed border-line-strong px-5 py-10 text-center text-muted">아직 후기가 없어요.</p>
      ) : (
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {items.map((r) => (
            <li key={r.id} className="py-5">
              <div className="flex items-center justify-between gap-3 text-[13px] text-muted">
                <span>
                  <span className="font-medium text-fg">{r.author}</span> · 구매 확인 · {new Date(r.createdAt).toLocaleDateString("ko-KR")}
                </span>
                {r.mine && (
                  <button type="button" onClick={() => void remove(r.id)} className="inline-flex items-center gap-1 rounded-full px-2 py-1 hover:bg-surface-2 hover:text-fg">
                    <Trash2 size={14} aria-hidden="true" /> 삭제
                  </button>
                )}
              </div>
              <p className="mt-2 whitespace-pre-wrap leading-relaxed">{r.body}</p>
              {r.images.length > 0 && (
                <ul className="mt-3 flex gap-2">
                  {r.images.map((src, i) => (
                    <li key={src}>
                      <a href={src} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-xl border border-line">
                        {/* 사용자 사진이라 크기·비율이 제각각이어서 next/image 대신 고정 크기 썸네일 */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src} alt={`${r.author}님의 후기 사진 ${i + 1}`} loading="lazy" className="h-24 w-24 object-cover" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
      {cursor && (
        <button type="button" onClick={() => void fetchPage(cursor).then((p) => applyPage(p, true))} className="mt-4 rounded-full border border-line-strong px-5 py-2.5 text-[14px] hover:bg-surface-2">
          후기 더 보기
        </button>
      )}
    </section>
  );
}

interface Photo {
  id: string;
  preview: string;
  key?: string;
  progress: number;
  error?: string;
}

function ReviewForm({ slug, productName, photos, onDone }: { slug: string; productName: string; photos: boolean; onDone: () => Promise<void> }) {
  const uid = useId();
  const [body, setBody] = useState("");
  const [files, setFiles] = useState<Photo[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const uploading = files.some((f) => !f.key && !f.error);

  function pick(list: FileList | null) {
    if (!list) return;
    const room = PHOTOS_MAX - files.length;
    for (const file of Array.from(list).slice(0, room)) {
      const id = crypto.randomUUID();
      const photo: Photo = { id, preview: URL.createObjectURL(file), progress: 0 };
      setFiles((prev) => [...prev, photo]);
      uploadFile(file, { onProgress: (p) => setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, progress: p } : f))) })
        .then((r) => setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, key: r.key, progress: 1 } : f))))
        .catch((e: Error) => setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, error: e.message } : f))));
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = body.trim();
    if (text.length < MIN) return setError(`${MIN}자 이상 적어 주세요.`);
    setBusy(true);
    setError("");
    try {
      await apiFetch(`/api/products/${slug}/reviews`, {
        method: "POST",
        json: { body: text, images: files.filter((f) => f.key).map((f) => f.key) },
      });
      setBody("");
      setFiles([]);
      await onDone();
    } catch (err) {
      setError(err instanceof ApiError ? (Object.values(err.firstFieldErrors())[0] ?? err.message) : "후기를 저장하지 못했어요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-4 rounded-[20px] border border-line bg-surface p-5">
      <label htmlFor={`${uid}-body`} className="block font-medium">
        {productName} 후기 쓰기
      </label>
      <textarea
        id={`${uid}-body`}
        value={body}
        onChange={(e) => setBody(e.target.value.slice(0, MAX))}
        rows={4}
        aria-describedby={`${uid}-count`}
        className="mt-2 w-full rounded-xl border border-line-strong bg-surface p-3 text-[16px] focus:border-fg"
        placeholder="써 보니 어땠나요? 타건감, 소리, 마감 등"
      />
      <p id={`${uid}-count`} className="text-right text-[13px] text-muted tabular">
        {body.length}/{MAX}자 (최소 {MIN}자)
      </p>

      {photos && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {files.map((f) => (
            <div key={f.id} className="relative h-20 w-20 overflow-hidden rounded-xl border border-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.preview} alt="" className="h-full w-full object-cover" />
              {!f.key && !f.error && (
                <span className="absolute inset-x-0 bottom-0 h-1 bg-accent" style={{ width: `${Math.round(f.progress * 100)}%` }} aria-hidden="true" />
              )}
              {f.error && <span className="absolute inset-0 grid place-items-center bg-danger/80 p-1 text-center text-[11px] text-white">{f.error}</span>}
              <button
                type="button"
                onClick={() => setFiles((prev) => prev.filter((x) => x.id !== f.id))}
                aria-label="사진 빼기"
                className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-fg/70 text-white"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          ))}
          {files.length < PHOTOS_MAX && (
            <label className="grid h-20 w-20 cursor-pointer place-items-center rounded-xl border border-dashed border-line-strong text-muted hover:bg-surface-2 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-fg">
              <ImagePlus size={20} aria-hidden="true" />
              <span className="sr-only">사진 추가 (최대 {PHOTOS_MAX}장, 5MB 이하 JPG·PNG·WebP)</span>
              <input type="file" accept={ACCEPT} multiple className="sr-only" onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
            </label>
          )}
          <span className="text-[13px] text-muted">사진 {files.length}/{PHOTOS_MAX}</span>
        </div>
      )}

      {error && <p role="alert" className="mt-2 text-[14px] text-danger">{error}</p>}
      <button type="submit" disabled={busy || uploading} className="mt-4 h-11 rounded-full bg-fg px-6 font-semibold text-white hover:bg-fg/85 disabled:opacity-60">
        {uploading ? "사진 올리는 중…" : busy ? "저장 중…" : "후기 등록"}
      </button>
    </form>
  );
}
