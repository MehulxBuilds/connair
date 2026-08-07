"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  Code2,
  Copy,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PasteStore } from "@/store/paste";

export default function HomePage() {
  const pastes = PasteStore((state) => state.allPaste);
  const getAllPaste = PasteStore((state) => state.getAllPaste);
  const createPaste = PasteStore((state) => state.createPaste);
  const deletePaste = PasteStore((state) => state.deletePaste);

  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [deletingToken, setDeletingToken] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refreshPastes = useCallback(async () => {
    setError(null);
    try {
      await getAllPaste();
    } catch {
      setError("We couldn't load your pastes. Try again.");
    } finally {
      setLoading(false);
    }
  }, [getAllPaste]);

  useEffect(() => {
    getAllPaste()
      .catch(() => setError("We couldn't load your pastes. Try again."))
      .finally(() => setLoading(false));
  }, [getAllPaste]);

  async function handleCreate() {
    const value = content.trim();
    if (!value) return;

    setCreating(true);
    setError(null);
    try {
      await createPaste({ content: value });
      setContent("");
      await refreshPastes();
    } catch {
      setError("We couldn't create this paste. Try again.");
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(token: string) {
    setDeletingToken(token);
    setError(null);
    try {
      await deletePaste({ token });
      await refreshPastes();
    } catch {
      setError("We couldn't delete this paste. Try again.");
    } finally {
      setDeletingToken(null);
    }
  }

  async function handleCopy(token: string, value: string) {
    await navigator.clipboard.writeText(value);
    setCopiedToken(token);
    window.setTimeout(() => setCopiedToken(null), 1600);
  }

  return (
    <main className="min-h-svh bg-black font-mono text-[#EDEDED] flex items-center justify-center w-full">
      <div className="w-[1240px] px-6 py-12 sm:py-16">
        <section className="mb-10 max-w-2xl">
          <div className="mb-3 flex items-center gap-2 text-sm text-[#A1A1A1]">
            <span className="size-2.5 rounded-full bg-[#8F8F8F]" />
            Ready to share with connair!
          </div>
          <h1 className="text-[40px] font-semibold leading-[1.05] tracking-[-1.9px] sm:text-5xl">
            Share text seamlessly.
          </h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-[#A1A1A1]">
            Create a paste, copy its link, and manage everything from one focused workspace.
          </p>
        </section>

        {error && (
          <div role="alert" className="mb-6 flex items-center gap-3 rounded-lg bg-[#0A0A0A] px-4 py-3 text-sm shadow-[0_0_0_1px_rgba(255,255,255,0.16)]">
            <span className="size-2.5 shrink-0 rounded-full bg-[#8F8F8F]" />
            <span className="flex-1">{error}</span>
            <button type="button" onClick={() => setError(null)} className="focus-ring rounded text-[#A1A1A1] hover:text-white">Dismiss</button>
          </div>
        )}

        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)]">
          <section className="overflow-hidden rounded-xl bg-[#0A0A0A] shadow-[0_0_0_1px_rgba(255,255,255,0.14)]">
            <div className="flex items-center justify-between px-5 py-4 shadow-[0_1px_0_0_rgba(255,255,255,0.12)]">
              <div>
                <h2 className="text-sm font-medium tracking-[-0.28px]">New paste</h2>
                <p className="mt-0.5 text-xs leading-4 text-[#8F8F8F]">Plain text and code supported</p>
              </div>
              <span className="font-mono text-xs text-[#8F8F8F]">{content.trim().length.toLocaleString()} chars</span>
            </div>

            <div className="relative">
              <Textarea
                value={content}
                onChange={(event) => setContent(event.target.value)}
                onKeyDown={(event) => {
                  if ((event.metaKey || event.ctrlKey) && event.key === "Enter") void handleCreate();
                }}
                placeholder="Paste your code or text here..."
                aria-label="Paste content"
                className="min-h-[360px] resize-y rounded-none border-0 bg-transparent px-5 py-5 font-mono text-[13px] font-medium leading-5 text-[#EDEDED] shadow-none placeholder:text-[#8F8F8F] focus-visible:ring-0"
              />
            </div>

            <div className="flex items-center justify-between gap-4 px-5 py-4 shadow-[0_-1px_0_0_rgba(255,255,255,0.12)]">
              <p className="hidden text-xs text-[#8F8F8F] sm:block">
                <kbd className="rounded bg-[#1A1A1A] px-1.5 py-0.5 font-mono text-[11px] text-[#4D4D4D]">Ctrl + Enter</kbd> to create
              </p>
              <Button
                type="button"
                onClick={() => void handleCreate()}
                disabled={!content.trim() || creating}
                className="focus-ring ml-auto h-10 rounded-md bg-white px-4 text-sm font-medium text-black hover:bg-[#EDEDED] disabled:bg-[#262626] disabled:text-[#737373]"
              >
                {creating ? <RefreshCw className="size-4 animate-spin" /> : <Plus className="size-4" />}
                {creating ? "Creating..." : "Create paste"}
              </Button>
            </div>
          </section>

          <section aria-labelledby="pastes-title">
            <div className="mb-4 flex h-8 items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 id="pastes-title" className="text-sm font-medium tracking-[-0.28px]">All pastes</h2>
                <span className="rounded-full bg-[#1A1A1A] px-2 py-0.5 text-xs text-[#A1A1A1]">{pastes.length}</span>
              </div>
              <span className="text-xs text-[#8F8F8F]">Newest first</span>
            </div>

            {loading && pastes.length === 0 ? (
              <div className="rounded-xl bg-[#0A0A0A] p-8 text-center shadow-[0_0_0_1px_rgba(255,255,255,0.14)]">
                <RefreshCw className="mx-auto size-5 animate-spin text-[#8F8F8F]" />
                <p className="mt-3 text-sm text-[#A1A1A1]">Loading pastes...</p>
              </div>
            ) : pastes.length === 0 ? (
              <div className="rounded-xl bg-[#0A0A0A] p-8 text-center shadow-[0_0_0_1px_rgba(255,255,255,0.14)]">
                <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-[#1A1A1A]">
                  <Code2 className="size-4 text-[#A1A1A1]" />
                </span>
                <h3 className="mt-4 text-sm font-medium">No pastes yet</h3>
                <p className="mt-1 text-xs leading-5 text-[#8F8F8F]">Your newly created pastes will appear here.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pastes.map((paste) => (
                  <article key={paste.token} className="group rounded-xl bg-[#0A0A0A] p-4 shadow-[0_0_0_1px_rgba(255,255,255,0.14)] hover:shadow-[0_0_0_1px_rgba(255,255,255,0.28)]">
                    <div className="flex items-start justify-between gap-3">
                      <div className="w-full flex justify-between">
                        <div className="flex items-center gap-2">
                          <span className="size-2.5 shrink-0 rounded-full bg-[#8F8F8F]" />
                          <code className="truncate font-mono text-[13px] font-medium">{paste.token}</code>
                        </div>
                        <Link href={`/paste/${paste.token}`} aria-label={`Open paste ${paste.token}`} className="focus-ring rounded-md p-1.5 text-[#8F8F8F] hover:bg-[#1A1A1A] hover:text-white">
                          <ArrowUpRight className="size-4" />
                        </Link>
                      </div>
                    </div>
                    <p className="mt-2 mr-1 line-clamp-1 whitespace-pre-wrap break-all font-mono text-xs leading-5 text-[#A1A1A1] bg-neutral-800 px-2">Content: {paste.content}</p>
                    <div className="mt-3 flex items-center gap-2">
                      <Button type="button" variant="ghost" size="sm" onClick={() => void handleCopy(paste.token, paste.content)} className="focus-ring h-8 rounded-md px-2.5 text-xs font-normal text-[#A1A1A1] hover:bg-[#1A1A1A] hover:text-white">
                        {copiedToken === paste.token ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                        {copiedToken === paste.token ? "Copied" : "Copy"}
                      </Button>
                      <Button type="button" variant="ghost" size="sm" onClick={() => void handleDelete(paste.token)} disabled={deletingToken === paste.token} className="focus-ring ml-auto h-8 rounded-md px-2.5 text-xs font-normal text-[#A1A1A1] hover:bg-[#1A1A1A] hover:text-white">
                        {deletingToken === paste.token ? <RefreshCw className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
                        Delete
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <style jsx global>{`
        ::selection { background: #fff; color: #000; }
        .focus-ring:focus-visible {
          outline: none;
          box-shadow: 0 0 0 2px #000, 0 0 0 4px #a1a1a1;
        }
      `}</style>
    </main>
  );
}
