"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, X } from "lucide-react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useBoardAuth, type BoardStrings } from "@/components/board-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { BODY_MAX, MAX_POST_IMAGES, TITLE_MAX } from "@/lib/board";
import {
  BOARD_QUERY_ROOT,
  BoardError,
  boardPostQuery,
  createPost,
  updatePost,
  uploadImage,
} from "@/lib/board-queries";
import { refreshBoard } from "@/lib/board-actions";
import { boardPostHref } from "@/lib/links";
import type { Locale } from "@/lib/locales";
import { fill } from "@/lib/template";

type Props = {
  api: string;
  programId: string;
  locale: Locale;
  strings: BoardStrings;
};

/**
 * 글쓰기와 고치기. 주소에 `?edit=글번호` 가 있으면 그 글을 불러와 고친다. 로그인·닉네임이
 * 없으면 들어오자마자 그 창을 연다 — 쓰기 화면은 정적이라 서버가 사람을 모른다.
 */
export function BoardWrite({ api, programId, locale, strings }: Props) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const editId = Number(useSearchParams().get("edit")) || undefined;
  const { token, me, requireMember } = useBoardAuth();

  const editing = useQuery({
    ...boardPostQuery(api, editId ?? 0),
    enabled: editId !== undefined,
  }).data;

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const loaded = useRef(false);

  // 고칠 글을 처음 한 번만 채운다 — 다시 읽혀도 쓰던 내용을 덮지 않게.
  useEffect(() => {
    if (!editing || loaded.current) return;
    loaded.current = true;
    setTitle(editing.title);
    setBody(editing.body);
    setImages(editing.images);
  }, [editing]);

  // 들어왔는데 쓸 수 없는 상태면 바로 창을 연다. `me` 가 오기 전에는 기다린다.
  const asked = useRef(false);
  useEffect(() => {
    if (asked.current || (token && !me)) return;
    asked.current = true;
    requireMember();
  }, [token, me, requireMember]);

  async function addImages(files: FileList | null) {
    if (!files || !token) return;
    const room = MAX_POST_IMAGES - images.length;
    if (files.length > room) setError(fill(strings.photoLimit, { count: MAX_POST_IMAGES }));
    setUploading(true);
    try {
      for (const file of Array.from(files).slice(0, room)) {
        const { url } = await uploadImage(api, token, file);
        setImages((current) => [...current, url]);
      }
    } catch (failure) {
      setError(failure instanceof BoardError && failure.message ? failure.message : strings.error);
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!requireMember() || !token) return;
    setSaving(true);
    setError("");
    const input = { title: title.trim(), body: body.trim(), images };
    try {
      const id = editId ?? (await createPost(api, token, programId, input)).id;
      if (editId !== undefined) await updatePost(api, token, editId, input);
      await refreshBoard(id);
      await queryClient.invalidateQueries({ queryKey: [BOARD_QUERY_ROOT] });
      router.replace(boardPostHref(locale, programId, id));
    } catch (failure) {
      setError(failure instanceof BoardError && failure.message ? failure.message : strings.error);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="gutter pb-10 lg:pb-6">
      <Input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder={strings.titlePlaceholder}
        aria-label={strings.titlePlaceholder}
        maxLength={TITLE_MAX}
        required
        className="h-auto rounded-none border-0 border-b px-0 py-3 text-[20px] font-bold tracking-[-0.02em] shadow-none focus-visible:ring-0 md:text-[20px] dark:bg-transparent"
      />
      <Textarea
        value={body}
        onChange={(event) => setBody(event.target.value)}
        placeholder={strings.bodyPlaceholder}
        aria-label={strings.bodyPlaceholder}
        maxLength={BODY_MAX}
        required
        className="mt-3 min-h-64 resize-none rounded-none border-0 px-0 text-[15.5px] leading-[1.75] shadow-none focus-visible:ring-0 md:text-[15.5px] dark:bg-transparent"
      />

      {images.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2.5">
          {images.map((src) => (
            <li key={src} className="relative">
              <Image src={src} alt="" width={88} height={88} className="size-[88px] rounded-[10px] object-cover" />
              <button
                type="button"
                onClick={() => setImages((current) => current.filter((image) => image !== src))}
                aria-label={strings.removePhoto}
                className="focus-ring absolute -top-1.5 -right-1.5 rounded-full bg-foreground p-0.5 text-background"
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p role="alert" className="mt-3 text-[13px] text-destructive">
          {error}
        </p>
      )}

      <div className="mt-5 flex items-center justify-between border-t pt-4">
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          hidden
          onChange={(event) => addImages(event.target.files)}
        />
        <Button
          type="button"
          variant="ghost"
          onClick={() => requireMember() && fileInput.current?.click()}
          disabled={uploading || images.length >= MAX_POST_IMAGES}
          className="gap-1.5 px-2 text-muted-foreground"
        >
          <ImagePlus className="size-5" />
          {uploading ? strings.uploading : `${strings.addPhoto} ${images.length}/${MAX_POST_IMAGES}`}
        </Button>
        <Button
          type="submit"
          disabled={saving || uploading || !title.trim() || !body.trim()}
          className="h-11 rounded-full px-6 text-[15px] font-bold"
        >
          {editId === undefined ? strings.publish : strings.save}
        </Button>
      </div>
    </form>
  );
}
