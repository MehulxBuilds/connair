"use client";

import React, { useState, useEffect, useRef, useMemo, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { PasteStore } from "@/store/paste";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Flame,
  Copy,
  Check,
  Download,
  Plus,
  Clock3,
  ArrowLeft,
  Share2,
  Eye,
  Trash2,
} from "lucide-react";

type AlloyValue =
  | "javascript"
  | "python"
  | "typescript"
  | "css"
  | "bash"
  | "json"
  | "plaintext";

interface Alloy {
  value: AlloyValue;
  label: string;
  ext: string;
}

const ALLOYS: Alloy[] = [
  { value: "javascript", label: "JavaScript", ext: "js" },
  { value: "python", label: "Python", ext: "py" },
  { value: "typescript", label: "TypeScript", ext: "ts" },
  { value: "css", label: "CSS", ext: "css" },
  { value: "bash", label: "Bash", ext: "sh" },
  { value: "json", label: "JSON", ext: "json" },
  { value: "plaintext", label: "Plain text", ext: "txt" },
];

type CoolingValue = "never" | "10m" | "1h" | "1d";

interface CoolingOption {
  value: CoolingValue;
  label: string;
  /** demo playback speed in ms — not the real-world duration */
  demoMs: number;
}

const COOLING_OPTIONS: CoolingOption[] = [
  { value: "never", label: "Never cools", demoMs: 0 },
  { value: "10m", label: "10 minutes", demoMs: 9000 },
  { value: "1h", label: "1 hour", demoMs: 13000 },
  { value: "1d", label: "1 day", demoMs: 18000 },
];

interface Cast {
  id: string;
  title: string;
  language: AlloyValue;
  code: string;
  cooling: CoolingValue;
  createdAt: number;
  views: number;
}

type TokenType = "plain" | "keyword" | "string" | "number" | "comment";

interface Token {
  text: string;
  type: TokenType;
}

type ViewMode = "compose" | "cast";
type ViewerTab = "highlighted" | "raw";

const KEYWORDS =
  "function|const|let|var|return|if|else|elif|for|foreach|while|import|export|default|from|class|extends|new|def|try|except|catch|finally|with|as|None|True|False|null|undefined|true|false|self|pass|await|async|yield|switch|case|break|continue|public|private|static|void|struct|interface|type|print|echo";

function tokenizeLine(line: string): Token[] {
  const re = new RegExp(
    `(//.*|#.*)|("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*')|(\\b\\d+\\.?\\d*\\b)|(\\b(?:${KEYWORDS})\\b)`,
    "g"
  );
  const tokens: Token[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ text: line.slice(lastIndex, match.index), type: "plain" });
    }
    if (match[1] !== undefined) tokens.push({ text: match[1], type: "comment" });
    else if (match[2] !== undefined) tokens.push({ text: match[2], type: "string" });
    else if (match[3] !== undefined) tokens.push({ text: match[3], type: "number" });
    else if (match[4] !== undefined) tokens.push({ text: match[4], type: "keyword" });
    lastIndex = re.lastIndex;
  }
  if (lastIndex < line.length) {
    tokens.push({ text: line.slice(lastIndex), type: "plain" });
  }
  return tokens.length ? tokens : [{ text: " ", type: "plain" }];
}

const TOKEN_CLASS: Record<TokenType, string> = {
  plain: "text-[#F3E9DA]",
  keyword: "text-[#E28743] font-semibold",
  string: "text-[#F2C572]",
  number: "text-[#EA9A3E]",
  comment: "text-[#8A7B67] italic",
};

function genId(): string {
  return Math.random().toString(16).slice(2, 6) + Math.random().toString(16).slice(2, 6);
}

function timeAgo(ts: number): string {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function IngotMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 22" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ingotGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F2C572" />
          <stop offset="55%" stopColor="#E28743" />
          <stop offset="100%" stopColor="#B24A16" />
        </linearGradient>
      </defs>
      <path d="M5 4 L27 4 L30 18 L2 18 Z" fill="url(#ingotGrad)" />
      <path d="M5 4 L27 4 L28 8 L4 8 Z" fill="#FBE2AE" opacity="0.55" />
    </svg>
  );
}

export default function IngotCast() {
  const [casts, setCasts] = useState<Cast[]>([]);
  const getAllPaste = PasteStore((state) => state.getAllPaste);
  const createPaste = PasteStore((state) => state.createPaste);
  const deletePaste = PasteStore((state) => state.deletePaste);
  const [view, setView] = useState<ViewMode>("compose");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [pouring, setPouring] = useState(false);

  const [title, setTitle] = useState("");
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState<AlloyValue>("javascript");
  const [cooling, setCooling] = useState<CoolingValue>("never");

  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const loadPastes = React.useCallback(async () => {
    try {
      const response = await getAllPaste();
      setCasts(response.data.map((paste) => ({
        id: paste.token,
        title: paste.token,
        language: "plaintext" as const,
        code: paste.content,
        cooling: "never" as const,
        createdAt: Date.now(),
        views: 0,
      })));
    } catch {
      setApiError("Could not load casts. Please try again.");
    }
  }, [getAllPaste]);

  useEffect(() => {
    void loadPastes();
  }, [loadPastes]);

  const activeCast: Cast | null = useMemo(
    () => casts.find((c) => c.id === activeId) ?? null,
    [casts, activeId]
  );

  function resetComposer(): void {
    setTitle("");
    setCode("");
    setCooling("never");
  }

  async function handlePour(): Promise<void> {
    if (!code.trim()) return;
    setPouring(true);
    setApiError(null);
    try {
      const response = await createPaste({ content: code });
      await loadPastes();
      if (response.token) {
        setActiveId(response.token);
        setView("cast");
      }
      resetComposer();
    } catch {
      setApiError("Could not create the cast. Please try again.");
    } finally {
      setPouring(false);
    }
  }
  function openCast(id: string): void {
    setCasts((prev) =>
      prev.map((c) => (c.id === id ? { ...c, views: c.views + 1 } : c))
    );
    setActiveId(id);
    setView("cast");
    setCopiedCode(false);
    setCopiedLink(false);
  }

  async function deleteCast(id: string): Promise<void> {
    setApiError(null);
    try {
      await deletePaste({ token: id });
      setCasts((prev) => prev.filter((cast) => cast.id !== id));
      if (activeId === id) {
        setView("compose");
        setActiveId(null);
      }
    } catch {
      setApiError("Could not delete the cast. Please try again.");
    }
  }
  function copyCode(): void {
    if (!activeCast) return;
    navigator.clipboard?.writeText(activeCast.code).catch(() => { });
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1600);
  }

  function copyLink(): void {
    if (!activeCast) return;
    navigator.clipboard
      ?.writeText(`ingot.cast/${activeCast.id}`)
      .catch(() => { });
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1600);
  }

  function downloadCast(): void {
    if (!activeCast) return;
    const ext = ALLOYS.find((a) => a.value === activeCast.language)?.ext || "txt";
    const blob = new Blob([activeCast.code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeCast.title}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const alreadyBurnt: boolean =
    !!activeCast && activeCast.views > 1;

  // shadcn/ui primitives (Select, Switch, Tabs, etc.) read CSS variables
  // that only switch to their dark values inside a `.dark` ancestor — and
  // Radix portals (dropdowns, popovers) mount at the document root, outside
  // this component's own tree. Forcing `dark` on <html> is what actually
  // makes every portaled surface dark, not just the parts inside our div.
  useEffect(() => {
    document.documentElement.classList.add("dark");
    return () => document.documentElement.classList.remove("dark");
  }, []);

  return (
    <div className="dark min-h-screen w-full bg-[#15120D] text-[#F3E9DA] font-[Inter]">
      <style>{`
        :root.dark, .dark {
          --background: 20 15% 6%;
          --foreground: 36 45% 92%;
          --card: 24 18% 8%;
          --card-foreground: 36 45% 92%;
          --popover: 24 18% 9%;
          --popover-foreground: 36 45% 92%;
          --primary: 24 65% 52%;
          --primary-foreground: 24 18% 8%;
          --secondary: 24 20% 14%;
          --secondary-foreground: 36 45% 92%;
          --muted: 24 20% 14%;
          --muted-foreground: 30 15% 55%;
          --accent: 24 20% 16%;
          --accent-foreground: 36 45% 92%;
          --border: 28 20% 20%;
          --input: 28 20% 20%;
          --ring: 24 65% 52%;
        }
        @import url('https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@700;800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap');
        .font-display { font-family: 'Big Shoulders Display', sans-serif; letter-spacing: 0.02em; }
        .font-mono-ingot { font-family: 'JetBrains Mono', monospace; }
        @keyframes emberDrift {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(24px, -18px) scale(1.05); }
        }
        @keyframes pourGlow {
          0%, 100% { box-shadow: 0 0 18px 0 rgba(226,135,67,0.35); }
          50% { box-shadow: 0 0 34px 6px rgba(242,197,114,0.5); }
        }
        .ember-bg {
          position: absolute; inset: 0; overflow: hidden; pointer-events: none;
        }
        .ember-blob {
          position: absolute; width: 480px; height: 480px; border-radius: 9999px;
          background: radial-gradient(circle, rgba(226,135,67,0.16) 0%, rgba(226,135,67,0) 70%);
          animation: emberDrift 9s ease-in-out infinite;
        }
        .cooling-track { background: #241E16; }
        .cooling-fill { background: linear-gradient(90deg, #E28743, #F2C572); transition: width 0.3s linear; }
        ::selection { background: #E28743; color: #15120D; }
      `}</style>

      {/* ambient ember glow */}
      <div className="ember-bg">
        <div className="ember-blob" style={{ top: "-160px", left: "-120px" }} />
        <div
          className="ember-blob"
          style={{ bottom: "-200px", right: "-160px", animationDelay: "3s" }}
        />
      </div>

      <div className="relative max-w-6xl mx-auto px-5 sm:px-8 py-8">
        {/* header */}
        <header className="flex items-center justify-between mb-10">
          <div className="flex items-center gap-3">
            <IngotMark className="w-9 h-6" />
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-wide leading-none">
                INGOT
              </h1>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#8A7B67] mt-1">
                Pour your code. Let it cool. Share the bar.
              </p>
            </div>
          </div>
          <Button
            onClick={() => {
              setView("compose");
              setActiveId(null);
            }}
            className="bg-[#1E1912] border border-[#3A3025] text-[#F3E9DA] hover:bg-[#2A2318] hover:border-[#E28743]/50 hidden sm:inline-flex"
            variant="outline"
          >
            <Plus className="w-4 h-4 mr-1.5" /> New cast
          </Button>
        </header>

        {apiError && (
          <div role="alert" className="mb-4 rounded-lg border border-red-900/70 bg-red-950/30 p-3 text-sm text-red-200">{apiError}</div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
          {/* main panel */}
          <div>
            {view === "compose" && (
              <ComposePanel
                title={title}
                setTitle={setTitle}
                code={code}
                setCode={setCode}
                language={language}
                setLanguage={setLanguage}
                cooling={cooling}
                setCooling={setCooling}
                onPour={handlePour}
                pouring={pouring}
              />
            )}

            {view === "cast" && activeCast && (
              <CastViewer
                cast={activeCast}
                alreadyBurnt={alreadyBurnt}
                onBack={() => setView("compose")}
                onCopyCode={copyCode}
                onCopyLink={copyLink}
                onDownload={downloadCast}
                copiedCode={copiedCode}
                copiedLink={copiedLink}
              />
            )}
          </div>

          {/* sidebar: recent casts */}
          <aside>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-xl font-bold tracking-wide">
                Recent casts
              </h2>
              <Badge className="bg-[#241E16] text-[#C79A6B] border border-[#3A3025] font-mono-ingot">
                {casts.length}
              </Badge>
            </div>
            <div className="space-y-2.5">
              {casts.length === 0 && (
                <div className="text-sm text-[#8A7B67] border border-dashed border-[#3A3025] rounded-lg p-6 text-center">
                  Nothing on the rack yet. Pour your first cast.
                </div>
              )}
              {casts.map((c) => (
                <CastCard
                  key={c.id}
                  cast={c}
                  active={c.id === activeId && view === "cast"}
                  onOpen={() => openCast(c.id)}
                  onDelete={() => deleteCast(c.id)}
                />
              ))}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

interface ComposePanelProps {
  title: string;
  setTitle: (value: string) => void;
  code: string;
  setCode: (value: string) => void;
  language: AlloyValue;
  setLanguage: (value: AlloyValue) => void;
  cooling: CoolingValue;
  setCooling: (value: CoolingValue) => void;
  onPour: () => void;
  pouring: boolean;
}

function ComposePanel({
  title,
  setTitle,
  code,
  setCode,
  language,
  setLanguage,
  cooling,
  setCooling,
  onPour,
  pouring,
}: ComposePanelProps) {
  const lineCount = Math.max(code.split("\n").length, 12);

  return (
    <div className="bg-[#1B160F] border border-[#3A3025] rounded-xl overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 border-b border-[#3A3025] bg-[#1E1912]">
        <Input
          value={title}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTitle(e.target.value)}
          placeholder="Name this cast…"
          className="bg-transparent border-none text-lg font-mono-ingot placeholder:text-[#5E5140] focus-visible:ring-0 focus-visible:ring-offset-0 px-0"
        />
        <Select value={language} onValueChange={(v: string) => setLanguage(v as AlloyValue)}>
          <SelectTrigger className="w-full sm:w-44 bg-[#15120D] border-[#3A3025] text-[#F3E9DA]">
            <SelectValue placeholder="Alloy" />
          </SelectTrigger>
          <SelectContent className="bg-[#1E1912] border-[#3A3025] text-[#F3E9DA]">
            {ALLOYS.map((a) => (
              <SelectItem key={a.value} value={a.value} className="font-mono-ingot">
                {a.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex font-mono-ingot text-[13px] leading-6">
        <div className="select-none text-right pr-3 pl-4 py-4 text-[#4A4030] bg-[#191410] border-r border-[#3A3025] min-w-[3rem]">
          {Array.from({ length: lineCount }).map((_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        <Textarea
          value={code}
          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setCode(e.target.value)}
          placeholder="Paste or write your code here…"
          rows={lineCount}
          className="flex-1 bg-transparent border-none rounded-none resize-none focus-visible:ring-0 focus-visible:ring-offset-0 py-4 px-3 text-[#F3E9DA] placeholder:text-[#5E5140] font-mono-ingot leading-6 min-h-[280px]"
        />
      </div>

      <Separator className="bg-[#3A3025]" />

      <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 bg-[#1E1912]">
        <div className="flex items-center gap-2">
          <Clock3 className="w-4 h-4 text-[#8A7B67]" />
          <Select value={cooling} onValueChange={(v: string) => setCooling(v as CoolingValue)}>
            <SelectTrigger className="w-40 bg-[#15120D] border-[#3A3025] text-[#F3E9DA]">
              <SelectValue placeholder="Cooling time" />
            </SelectTrigger>
            <SelectContent className="bg-[#1E1912] border-[#3A3025] text-[#F3E9DA]">
              {COOLING_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex-1" />

        <Button
          onClick={onPour}
          disabled={!code.trim() || pouring}
          style={{ animation: !pouring && code.trim() ? "pourGlow 2.4s ease-in-out infinite" : "none" }}
          className="bg-gradient-to-r from-[#C4571A] to-[#E28743] hover:from-[#D5631F] hover:to-[#F2974E] text-[#15120D] font-semibold disabled:opacity-40 disabled:animate-none"
        >
          <Flame className="w-4 h-4 mr-1.5" />
          {pouring ? "Pouring…" : "Pour cast"}
        </Button>
      </div>
    </div>
  );
}

interface CastViewerProps {
  cast: Cast;
  alreadyBurnt: boolean;
  onBack: () => void;
  onCopyCode: () => void;
  onCopyLink: () => void;
  onDownload: () => void;
  copiedCode: boolean;
  copiedLink: boolean;
}

function CastViewer({
  cast,
  alreadyBurnt,
  onBack,
  onCopyCode,
  onCopyLink,
  onDownload,
  copiedCode,
  copiedLink,
}: CastViewerProps) {
  const [tab, setTab] = useState<ViewerTab>("highlighted");
  const opt: CoolingOption =
    COOLING_OPTIONS.find((o) => o.value === cast.cooling) ?? COOLING_OPTIONS[0];
  const [pct, setPct] = useState(100);
  const startRef = useRef<number>(Date.now());

  useEffect(() => {
    setPct(100);
    startRef.current = Date.now();
    if (opt.value === "never" || opt.demoMs === 0) return;
    const id = window.setInterval(() => {
      const elapsed = Date.now() - startRef.current;
      const remaining = Math.max(0, 100 - (elapsed / opt.demoMs) * 100);
      setPct(remaining);
      if (remaining <= 0) window.clearInterval(id);
    }, 100);
    return () => window.clearInterval(id);
  }, [cast.id, opt.value, opt.demoMs]);

  const alloy = ALLOYS.find((a) => a.value === cast.language);
  const lines = cast.code.split("\n");

  return (
    <div className="bg-[#1B160F] border border-[#3A3025] rounded-xl overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 border-b border-[#3A3025] bg-[#1E1912]">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-sm text-[#8A7B67] hover:text-[#F2C572] transition-colors shrink-0"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <Separator orientation="vertical" className="h-5 bg-[#3A3025] hidden sm:block" />
        <span className="font-mono-ingot text-lg truncate">{cast.title}</span>
        <Badge className="bg-[#241E16] border border-[#3A3025] text-[#C79A6B] font-mono-ingot">
          {alloy?.label || cast.language}
        </Badge>
        <div className="flex-1" />
        <div className="flex items-center gap-1.5 text-xs text-[#8A7B67]">
          <Eye className="w-3.5 h-3.5" /> {cast.views}
        </div>
      </div>

      {alreadyBurnt ? (
        <div className="p-14 text-center">
          <Flame className="w-8 h-8 mx-auto mb-3 text-[#5E5140]" />
          <p className="font-display text-xl font-bold text-[#C79A6B]">
            This cast already cooled.
          </p>
          <p className="text-sm text-[#8A7B67] mt-1">
            It burns after one read, and its one read is spent.
          </p>
        </div>
      ) : (
        <>
          {opt.value !== "never" && (
            <div className="px-4 pt-3 pb-1 bg-[#1E1912] border-b border-[#3A3025]">
              <div className="flex items-center justify-between text-[11px] text-[#8A7B67] mb-1.5">
                <span>Cooling · {opt.label}</span>
                <span className="text-[#5E5140]">(sped up for demo)</span>
              </div>
              <div className="h-1.5 rounded-full cooling-track overflow-hidden">
                <div className="h-full cooling-fill rounded-full" style={{ width: `${pct}%` }} />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between px-4 py-2 bg-[#1E1912] border-b border-[#3A3025]">
            <Tabs value={tab} onValueChange={(v: string) => setTab(v as ViewerTab)}>
              <TabsList className="bg-[#15120D] border border-[#3A3025]">
                <TabsTrigger
                  value="highlighted"
                  className="data-[state=active]:bg-[#2A2318] data-[state=active]:text-[#F2C572] text-[#8A7B67]"
                >
                  Highlighted
                </TabsTrigger>
                <TabsTrigger
                  value="raw"
                  className="data-[state=active]:bg-[#2A2318] data-[state=active]:text-[#F2C572] text-[#8A7B67]"
                >
                  Raw
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="ghost"
                onClick={onCopyCode}
                className="text-[#C79A6B] hover:text-[#F2C572] hover:bg-[#2A2318]"
              >
                {copiedCode ? (
                  <Check className="w-4 h-4 mr-1.5 text-[#F2C572]" />
                ) : (
                  <Copy className="w-4 h-4 mr-1.5" />
                )}
                {copiedCode ? "Copied" : "Copy"}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={onCopyLink}
                className="text-[#C79A6B] hover:text-[#F2C572] hover:bg-[#2A2318]"
              >
                {copiedLink ? (
                  <Check className="w-4 h-4 mr-1.5 text-[#F2C572]" />
                ) : (
                  <Share2 className="w-4 h-4 mr-1.5" />
                )}
                {copiedLink ? "Link copied" : "Share"}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={onDownload}
                className="text-[#C79A6B] hover:text-[#F2C572] hover:bg-[#2A2318]"
              >
                <Download className="w-4 h-4 mr-1.5" /> Download
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            {tab === "highlighted" ? (
              <div className="flex font-mono-ingot text-[13px] leading-6">
                <div className="select-none text-right pr-3 pl-4 py-4 text-[#4A4030] bg-[#191410] border-r border-[#3A3025] min-w-[3rem]">
                  {lines.map((_, i) => (
                    <div key={i}>{i + 1}</div>
                  ))}
                </div>
                <pre className="flex-1 py-4 px-3 m-0 whitespace-pre">
                  {lines.map((line, i) => (
                    <div key={i}>
                      {tokenizeLine(line).map((tok, j) => (
                        <span key={j} className={TOKEN_CLASS[tok.type]}>
                          {tok.text}
                        </span>
                      ))}
                    </div>
                  ))}
                </pre>
              </div>
            ) : (
              <pre className="font-mono-ingot text-[13px] leading-6 text-[#F3E9DA] p-4 whitespace-pre-wrap">
                {cast.code}
              </pre>
            )}
          </div>
        </>
      )}
    </div>
  );
}

interface CastCardProps {
  cast: Cast;
  active: boolean;
  onOpen: () => void;
  onDelete: () => void;
}

function CastCard({ cast, active, onOpen, onDelete }: CastCardProps) {
  const alloy = ALLOYS.find((a) => a.value === cast.language);
  return (
    <div
      onClick={onOpen}
      className={`group relative cursor-pointer rounded-lg border p-3 transition-colors ${active
          ? "border-[#E28743] bg-[#241A10]"
          : "border-[#3A3025] bg-[#1B160F] hover:border-[#5E5140] hover:bg-[#1E1912]"
        }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono-ingot text-sm truncate">{cast.title}</p>
          <div className="flex items-center gap-2 mt-1 text-[11px] text-[#8A7B67]">
            <span className="uppercase tracking-wide">{alloy?.label || cast.language}</span>
            <span>·</span>
            <span>{timeAgo(cast.createdAt)}</span>
          </div>
        </div>
        <button
          onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
            e.stopPropagation();
            onDelete();
          }}
          className="opacity-0 group-hover:opacity-100 text-[#8A7B67] hover:text-[#E28743] transition-opacity shrink-0"
          aria-label="Delete cast"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="mt-2 h-1 w-full rounded-full bg-[#241E16] overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#C4571A] to-[#F2C572]"
          style={{ width: `${Math.min(100, 20 + cast.views * 6)}%` }}
        />
      </div>
    </div>
  );
}
