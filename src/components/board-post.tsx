"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart, ImagePlus, MessageCircle, MoreHorizontal, Share, X } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useBoardAuth, type BoardStrings } from "@/components/board-auth";
import { Avatar } from "@/components/board-list";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { COMMENT_MAX, formatBoardTime, formatCount, threadComments } from "@/lib/board";
import {
  BOARD_QUERY_ROOT,
  BoardError,
  boardMyStateQuery,
  boardPostQuery,
  countView,
  createComment,
  deleteComment,
  deletePost,
  report,
  setLike,
  uploadImage,
} from "@/lib/board-queries";
import { refreshBoard } from "@/lib/board-actions";
import { boardHref, boardWriteHref } from "@/lib/links";
import type { Locale } from "@/lib/locales";
import { fill } from "@/lib/template";
import type { BoardComment, BoardPost as Post, BoardReportReason } from "@/lib/types";

type Props = {
  api: string;
  locale: Locale;
  strings: BoardStrings;
  /** 서버가 그린 글. 캐시라 몇 분 늦을 수 있어 브라우저가 곧바로 새로 읽는다. */
  initialPost: Post;
};

/** 본문 사진의 기준 크기. 실제로는 화면 폭에 맞춰 줄고 비율은 사진을 따른다. */
const BODY_IMAGE_WIDTH = 720;

type ReportTarget = { postId: number } | { commentId: number };

/**
 * 글 읽기 — 작성자 줄 · 제목 · 본문 · 사진 · 좋아요, 굵은 띠 아래 댓글, 맨 아래 고정 입력창
 * (시안 d, 2026-12-11). 글 내용은 서버가 그려 검색엔진도 받고, 좋아요를 눌렀는지·내 글인지처럼
 * 사람마다 다른 것만 브라우저가 읽는다.
 */
export function BoardPostView({ api, locale, strings, initialPost }: Props) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { token, requireMember } = useBoardAuth();
  const post = useQuery({
    ...boardPostQuery(api, initialPost.id),
    // 서버가 그린 글(최대 5분 묵은 것)을 먼저 보여 주고 곧바로 새로 읽는다 — 댓글·좋아요가 실시간이다.
    initialData: initialPost,
    initialDataUpdatedAt: 0,
  }).data;
  const mine = useQuery(boardMyStateQuery(api, post.id, token)).data;
  const [replyTo, setReplyTo] = useState<BoardComment>();
  const [reportTarget, setReportTarget] = useState<ReportTarget>();
  const [notice, setNotice] = useState("");

  // 조회수는 글을 연 브라우저가 올린다 — 서버가 그린 페이지는 캐시라 몇 명이 봤는지 모른다.
  useEffect(() => {
    countView(api, initialPost.id);
  }, [api, initialPost.id]);

  function refresh() {
    return queryClient.invalidateQueries({ queryKey: [BOARD_QUERY_ROOT] });
  }

  function say(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2500);
  }

  async function toggleLike(target: "posts" | "comments", id: number, liked: boolean) {
    if (!requireMember() || !token) return;
    try {
      await setLike(api, token, target, id, !liked);
      await refresh();
    } catch (failure) {
      say(errorText(failure, strings));
    }
  }

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: post.title, url }).catch(() => undefined);
      return;
    }
    await navigator.clipboard.writeText(url);
    say(strings.copied);
  }

  async function removePost() {
    if (!token || !window.confirm(strings.deletePost)) return;
    try {
      await deletePost(api, token, post.id);
      await refreshBoard(post.id);
      await refresh();
      router.replace(boardHref(locale, post.programId));
    } catch (failure) {
      say(errorText(failure, strings));
    }
  }

  async function removeComment(id: number) {
    if (!token || !window.confirm(strings.deleteComment)) return;
    try {
      await deleteComment(api, token, id);
      await refreshBoard(post.id);
      await refresh();
    } catch (failure) {
      say(errorText(failure, strings));
    }
  }

  function startReport(target: ReportTarget) {
    if (requireMember()) setReportTarget(target);
  }

  const liked = mine?.liked ?? false;
  const comments = threadComments(post.comments);
  const visibleCount = post.comments.filter((comment) => !comment.deleted).length;

  return (
    // 넓은 화면에서는 글과 댓글을 판 하나에 담는다 — 오른쪽 사이드바 판과 나란히 선다.
    <div className="lg:overflow-hidden lg:rounded-2xl lg:bg-card lg:pt-4 lg:shadow-soft">
      <article className="gutter pt-3">
        <div className="flex items-center gap-2.5">
          <Avatar nickname={post.nickname} size="md" />
          <div className="min-w-0 flex-1 text-[14px]">
            <p className="font-bold">{post.nickname}</p>
            <p className="text-[12px] text-muted-foreground">
              <time dateTime={post.createdAt} suppressHydrationWarning>
                {formatBoardTime(post.createdAt, locale)}
              </time>
              {post.updatedAt !== post.createdAt && ` · ${strings.edited}`}
              {` · ${strings.views} ${formatCount(post.viewCount, locale)}`}
            </p>
          </div>
          <Button variant="ghost" size="icon" className="size-9 rounded-full" onClick={share} aria-label={strings.share}>
            <Share />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" size="icon" className="size-9 rounded-full" aria-label={strings.more}>
                  <MoreHorizontal />
                </Button>
              }
            />
            <DropdownMenuContent align="end">
              {mine?.mine ? (
                <>
                  <DropdownMenuItem onClick={() => router.push(boardWriteHref(locale, post.programId, post.id))}>
                    {strings.edit}
                  </DropdownMenuItem>
                  <DropdownMenuItem variant="destructive" onClick={removePost}>
                    {strings.delete}
                  </DropdownMenuItem>
                </>
              ) : (
                <DropdownMenuItem onClick={() => startReport({ postId: post.id })}>{strings.report}</DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <h1 className="mt-4 mb-3 text-[22px] leading-[1.35] font-bold tracking-[-0.03em] break-keep lg:mt-6 lg:text-[28px]">
          {post.title}
        </h1>
        <div className="text-[15.5px] leading-[1.75] break-keep whitespace-pre-line lg:text-[16px] lg:leading-[1.8]">{post.body}</div>
        {post.images.map((src) => (
          <Image
            key={src}
            src={src}
            alt=""
            width={BODY_IMAGE_WIDTH}
            height={BODY_IMAGE_WIDTH}
            sizes={`(min-width: ${BODY_IMAGE_WIDTH}px) ${BODY_IMAGE_WIDTH}px, 100vw`}
            className="mt-4 h-auto w-full max-w-[720px] rounded-xl"
          />
        ))}

        <div className="mt-5 flex items-center gap-5 border-t py-3.5 text-[14px] font-semibold text-muted-foreground">
          <button
            type="button"
            onClick={() => toggleLike("posts", post.id, liked)}
            aria-pressed={liked}
            className={`focus-ring press inline-flex items-center gap-1.5 rounded-md ${liked ? "text-foreground" : ""}`}
          >
            <Heart aria-hidden className={`size-5 ${liked ? "fill-current" : ""}`} strokeWidth={1.8} />
            {strings.likes} {formatCount(post.likeCount, locale)}
          </button>
          <span className="inline-flex items-center gap-1.5">
            <MessageCircle aria-hidden className="size-5" strokeWidth={1.8} />
            <span className="sr-only">{strings.commentsLabel}</span>
            {formatCount(visibleCount, locale)}
          </span>
        </div>
      </article>

      {/* 본문과 댓글을 가르는 굵은 띠 — 시안 그대로. */}
      <div aria-hidden className="h-2 bg-muted/60" />

      <section aria-labelledby="comments-heading" className="pb-4">
        <div className="gutter flex items-baseline justify-between pt-5 pb-1.5">
          <h2 id="comments-heading" className="text-[16px] font-bold">
            {fill(strings.commentsHeading, { count: formatCount(visibleCount, locale) })}
          </h2>
          <span className="text-[13px] font-semibold text-muted-foreground">{strings.commentOrder}</span>
        </div>
        {comments.length === 0 ? (
          <p className="gutter py-8 text-[14px] text-muted-foreground">{strings.noComments}</p>
        ) : (
          <ul>
            {comments.map((comment) => (
              <CommentItem
                key={comment.id}
                comment={comment}
                locale={locale}
                strings={strings}
                liked={mine?.likedComments.includes(comment.id) ?? false}
                isMine={mine?.myComments.includes(comment.id) ?? false}
                onLike={(isLiked) => toggleLike("comments", comment.id, isLiked)}
                onReply={() => requireMember() && setReplyTo(comment)}
                onDelete={() => removeComment(comment.id)}
                onReport={() => startReport({ commentId: comment.id })}
              />
            ))}
          </ul>
        )}
      </section>

      <CommentComposer
        api={api}
        postId={post.id}
        strings={strings}
        replyTo={replyTo}
        onCancelReply={() => setReplyTo(undefined)}
        onPosted={async () => {
          setReplyTo(undefined);
          await refresh();
        }}
        onError={(failure) => say(errorText(failure, strings))}
      />

      <ReportDialog
        api={api}
        target={reportTarget}
        strings={strings}
        onClose={() => setReportTarget(undefined)}
        onDone={() => say(strings.reported)}
      />

      {/* 잠깐 떴다 사라지는 안내(복사됨·신고됨·오류). 화면 읽기 프로그램에도 읽힌다. */}
      <p
        role="status"
        className={`pointer-events-none fixed inset-x-0 bottom-24 z-50 mx-auto w-fit rounded-full bg-foreground px-4 py-2 text-[13px] font-semibold text-background transition-opacity duration-200 ${
          notice ? "opacity-100" : "opacity-0"
        }`}
      >
        {notice}
      </p>
    </div>
  );
}

function errorText(failure: unknown, strings: BoardStrings): string {
  return failure instanceof BoardError && failure.message ? failure.message : strings.error;
}

function CommentItem({
  comment,
  locale,
  strings,
  liked,
  isMine,
  onLike,
  onReply,
  onDelete,
  onReport,
}: {
  comment: BoardComment;
  locale: Locale;
  strings: BoardStrings;
  liked: boolean;
  isMine: boolean;
  onLike: (liked: boolean) => void;
  onReply: () => void;
  onDelete: () => void;
  onReport: () => void;
}) {
  const isReply = comment.parentId !== null;
  return (
    <li className={`border-b py-3.5 pr-5 lg:pr-8 ${isReply ? "pl-11 lg:pl-14" : "gutter"}`}>
      {comment.deleted ? (
        <p className="text-[14px] text-muted-foreground">{strings.deletedComment}</p>
      ) : (
        <>
          <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <span className="font-semibold text-foreground/80">{comment.nickname}</span>·
            <time dateTime={comment.createdAt} suppressHydrationWarning>
              {formatBoardTime(comment.createdAt, locale)}
            </time>
            {comment.isPostAuthor && (
              <span className="ml-1 rounded-full border px-1.5 text-[11px] font-bold text-foreground">
                {strings.postAuthor}
              </span>
            )}
          </p>
          <p className="mt-1 text-[15px] leading-[1.6] break-keep whitespace-pre-line">{comment.body}</p>
          {comment.image && (
            <Image
              src={comment.image}
              alt=""
              width={240}
              height={240}
              className="mt-2 h-auto w-full max-w-[240px] rounded-lg"
            />
          )}
          <div className="mt-1.5 flex items-center gap-4 text-[12.5px] font-medium text-muted-foreground">
            <button
              type="button"
              onClick={() => onLike(liked)}
              aria-pressed={liked}
              className={`focus-ring inline-flex items-center gap-1 rounded-md ${liked ? "text-foreground" : ""}`}
            >
              <Heart aria-hidden className={`size-3.5 ${liked ? "fill-current" : ""}`} strokeWidth={2} />
              {strings.likes}
              {comment.likeCount > 0 && ` ${formatCount(comment.likeCount, locale)}`}
            </button>
            {!isReply && (
              <button type="button" onClick={onReply} className="focus-ring rounded-md">
                {strings.reply}
              </button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button type="button" className="focus-ring ml-auto rounded-md px-1" aria-label={strings.more}>
                    <MoreHorizontal className="size-4" />
                  </button>
                }
              />
              <DropdownMenuContent align="end">
                {isMine ? (
                  <DropdownMenuItem variant="destructive" onClick={onDelete}>
                    {strings.delete}
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem onClick={onReport}>{strings.report}</DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </>
      )}
    </li>
  );
}

/** 맨 아래 고정 입력창. 로그인 전에는 누르는 순간 로그인 창이 뜬다. */
function CommentComposer({
  api,
  postId,
  strings,
  replyTo,
  onCancelReply,
  onPosted,
  onError,
}: {
  api: string;
  postId: number;
  strings: BoardStrings;
  replyTo?: BoardComment;
  onCancelReply: () => void;
  onPosted: () => Promise<void>;
  onError: (failure: unknown) => void;
}) {
  const { token, me, requireMember } = useBoardAuth();
  const [body, setBody] = useState("");
  const [image, setImage] = useState<string>();
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const ready = token !== undefined && Boolean(me?.nickname);

  async function pickImage(file: File | undefined) {
    if (!file || !token) return;
    setBusy(true);
    try {
      setImage((await uploadImage(api, token, file)).url);
    } catch (failure) {
      onError(failure);
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!requireMember() || !token || !body.trim()) return;
    setBusy(true);
    try {
      await createComment(api, token, postId, {
        body: body.trim(),
        parentId: replyTo?.id ?? null,
        image: image ?? null,
      });
      setBody("");
      setImage(undefined);
      await refreshBoard(postId);
      await onPosted();
    } catch (failure) {
      onError(failure);
    } finally {
      setBusy(false);
    }
  }

  return (
    // 휴대폰은 화면 맨 아래에 붙는 입력창, 넓은 화면은 댓글 목록 끝에 놓인 칸이다.
    <form
      onSubmit={submit}
      className="sticky bottom-0 z-20 border-t bg-card/95 pb-[max(env(safe-area-inset-bottom),12px)] backdrop-blur lg:static lg:pb-5 lg:backdrop-blur-none"
    >
      {replyTo && (
        <p className="gutter flex items-center justify-between pt-2.5 text-[12.5px] text-muted-foreground">
          {fill(strings.replyingTo, { name: replyTo.nickname ?? "" })}
          <button type="button" onClick={onCancelReply} className="focus-ring rounded-md font-semibold">
            {strings.cancel}
          </button>
        </p>
      )}
      {image && (
        <div className="gutter relative mt-2.5 w-fit">
          <Image src={image} alt="" width={64} height={64} className="size-16 rounded-lg object-cover" />
          <button
            type="button"
            onClick={() => setImage(undefined)}
            aria-label={strings.removePhoto}
            className="focus-ring absolute -top-1.5 -right-1.5 rounded-full bg-foreground p-0.5 text-background"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}
      <div className="gutter flex items-end gap-2.5 pt-2.5">
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          hidden
          onChange={(event) => pickImage(event.target.files?.[0])}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-10 flex-none rounded-full text-muted-foreground"
          aria-label={strings.addPhoto}
          disabled={busy}
          onClick={() => requireMember() && fileInput.current?.click()}
        >
          <ImagePlus className="size-[22px]" />
        </Button>
        <Textarea
          value={body}
          onChange={(event) => setBody(event.target.value)}
          onFocus={(event) => {
            if (!ready && !requireMember()) event.currentTarget.blur();
          }}
          placeholder={strings.commentPlaceholder}
          aria-label={strings.commentPlaceholder}
          maxLength={COMMENT_MAX}
          rows={1}
          className="max-h-32 min-h-10 flex-1 resize-none rounded-[20px] border-0 bg-muted px-4 py-2.5 text-[15px] md:text-[15px] dark:bg-muted"
        />
        <Button
          type="submit"
          disabled={busy || !body.trim()}
          className="h-10 flex-none rounded-full px-4 text-[14px] font-bold"
        >
          {strings.send}
        </Button>
      </div>
    </form>
  );
}

const REPORT_REASONS: BoardReportReason[] = ["abuse", "privacy", "spam", "sexual", "other"];

function ReportDialog({
  api,
  target,
  strings,
  onClose,
  onDone,
}: {
  api: string;
  target?: ReportTarget;
  strings: BoardStrings;
  onClose: () => void;
  onDone: () => void;
}) {
  const { token } = useBoardAuth();
  const [reason, setReason] = useState<BoardReportReason>();
  const [detail, setDetail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!target || !reason || !token) return;
    setBusy(true);
    setError("");
    try {
      await report(api, token, { ...target, reason, detail: detail.trim() || undefined });
      setReason(undefined);
      setDetail("");
      onClose();
      onDone();
    } catch (failure) {
      setError(errorText(failure, strings));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={target !== undefined} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="gap-0 p-6 sm:max-w-[400px]">
        <DialogTitle className="text-[19px] font-bold tracking-[-0.03em]">{strings.reportTitle}</DialogTitle>
        <DialogDescription className="mt-1.5 text-[13.5px] leading-[1.6] break-keep">
          {strings.reportLead}
        </DialogDescription>
        <form onSubmit={submit} className="mt-4">
          <fieldset className="grid gap-1">
            <legend className="sr-only">{strings.reportTitle}</legend>
            {REPORT_REASONS.map((value) => (
              <label key={value} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-2 text-[14.5px]">
                <input
                  type="radio"
                  name="reason"
                  value={value}
                  checked={reason === value}
                  onChange={() => setReason(value)}
                  className="size-4 accent-foreground"
                />
                {strings.reportReasons[value]}
              </label>
            ))}
          </fieldset>
          <Textarea
            value={detail}
            onChange={(event) => setDetail(event.target.value)}
            placeholder={strings.reportDetail}
            aria-label={strings.reportDetail}
            maxLength={300}
            className="mt-3 min-h-20 text-[14px]"
          />
          {error && (
            <p role="alert" className="mt-2 text-[12.5px] text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy || !reason} className="mt-4 h-11 w-full rounded-xl font-bold">
            {strings.reportSubmit}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
