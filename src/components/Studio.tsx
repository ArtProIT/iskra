import { useEffect, useRef, useState } from "react";
import { SparkPanel } from "@/components/SparkPanel";
import { TagPanel } from "@/components/TagPanel";
import { ruLabel } from "@/lib/ru";
import {
  buildShareUrl,
  loadDrafts,
  loadFavorites,
  parseShareHash,
  saveDrafts,
  saveFavorites,
  type Boxes,
  type SavedDraft,
} from "@/lib/share";
import {
  buildComplete,
  elaborateKind,
  parseComplete,
  TAG_TOTAL,
  toggleTag,
  type TagKind,
} from "@/lib/tags";
import {
  defaultIdea,
  downloadName,
  elaborateFreeText,
  elaborateIdea,
  exportPayload,
  importPayload,
  makeTitle,
  rerollSlot,
  retargetCommaText,
  setSlot,
  shuffleUnlocked,
  styleOf,
  type Idea,
  type Lang,
  type Slot,
} from "@/lib/spark";

const STORE_KEY = "iskra-studio-v1";

const EMPTY_BOXES: Boxes = {
  style: "",
  meta: "",
  exclude: "",
  complete: buildComplete("", "", ""),
};

function pushUndo(stack: string[], value: string) {
  stack.push(value);
  if (stack.length > 30) stack.shift();
}

export function Studio() {
  const seed = defaultIdea();
  const [mode, setMode] = useState<"spark" | "tags">("spark");
  const [lang, setLang] = useState<Lang>("en");
  const [idea, setIdea] = useState<Idea>(seed);
  const [locks, setLocks] = useState<Partial<Record<Slot, boolean>>>({});
  const [styleText, setStyleText] = useState(() => styleOf(seed, "en"));
  const [customText, setCustomText] = useState("");
  const [boxes, setBoxes] = useState<Boxes>(EMPTY_BOXES);
  const [copied, setCopied] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [styleUndoN, setStyleUndoN] = useState(0);
  const [customUndoN, setCustomUndoN] = useState(0);
  const [drafts, setDrafts] = useState<SavedDraft[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  const styleUndo = useRef<string[]>([]);
  const customUndo = useRef<string[]>([]);
  const typingStyle = useRef(false);
  const typingCustom = useRef(false);
  const ideaRef = useRef(idea);
  const langRef = useRef(lang);
  ideaRef.current = idea;
  langRef.current = lang;

  function flash(message: string) {
    setToast(message);
    window.setTimeout(() => setToast((current) => (current === message ? null : current)), 2400);
  }

  function rememberStyle(previous: string, nextBuilt: string) {
    if (previous && previous !== nextBuilt) {
      pushUndo(styleUndo.current, previous);
      setStyleUndoN(styleUndo.current.length);
    }
  }

  function applyIdea(next: Idea, language = langRef.current) {
    const built = styleOf(next, language);
    setStyleText((previous) => {
      rememberStyle(previous, built);
      return built;
    });
    typingStyle.current = false;
    setIdea(next);
  }

  useEffect(() => {
    setDrafts(loadDrafts());
    setFavorites(loadFavorites());

    const shared = parseShareHash(window.location.hash);
    if (shared) {
      setMode(shared.mode);
      setLang(shared.lang);
      if (shared.idea?.genre && shared.idea.title) setIdea(shared.idea);
      if (shared.locks) setLocks(shared.locks);
      if (typeof shared.styleText === "string") setStyleText(shared.styleText);
      if (typeof shared.customText === "string") setCustomText(shared.customText);
      if (shared.boxes) setBoxes(shared.boxes);
      setReady(true);
      flash("Промпт загружен из ссылки");
      return;
    }

    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const data = JSON.parse(raw) as {
          mode?: "spark" | "tags";
          lang?: Lang;
          idea?: Idea;
          locks?: Partial<Record<Slot, boolean>>;
          styleText?: string;
          customText?: string;
          boxes?: Boxes;
        };
        if (data.idea?.genre && data.idea.title) setIdea(data.idea);
        if (data.locks) setLocks(data.locks);
        if (data.lang === "ru" || data.lang === "en") setLang(data.lang);
        if (typeof data.styleText === "string") setStyleText(data.styleText);
        if (typeof data.customText === "string") setCustomText(data.customText);
        if (data.boxes) setBoxes(data.boxes);
        if (data.mode === "tags" || data.mode === "spark") setMode(data.mode);
      }
    } catch {
      /* ignore broken local storage */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(
      STORE_KEY,
      JSON.stringify({ mode, lang, idea, locks, styleText, customText, boxes }),
    );
  }, [ready, mode, lang, idea, locks, styleText, customText, boxes]);

  async function onCopy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopied(id);
    window.setTimeout(() => setCopied((current) => (current === id ? null : current)), 1400);
  }

  function onStyle(value: string) {
    if (!typingStyle.current) {
      pushUndo(styleUndo.current, styleText);
      setStyleUndoN(styleUndo.current.length);
      typingStyle.current = true;
    }
    setStyleText(value.slice(0, 1000));
  }

  function onCustom(value: string) {
    if (!typingCustom.current) {
      pushUndo(customUndo.current, customText);
      setCustomUndoN(customUndo.current.length);
      typingCustom.current = true;
    }
    setCustomText(value.slice(0, 1000));
  }

  function undo(stack: string[], assign: (value: string) => void, typing: { current: boolean }, setCount: (n: number) => void) {
    const previous = stack.pop();
    setCount(stack.length);
    if (previous !== undefined) {
      typing.current = false;
      assign(previous);
    }
  }

  function changeLang(next: Lang) {
    if (next === lang) return;
    setStyleText((previous) =>
      previous === styleOf(idea, lang) ? styleOf(idea, next) : retargetCommaText(previous, next),
    );
    setCustomText((previous) => retargetCommaText(previous, next));
    setBoxes((previous) => {
      const style = retargetCommaText(previous.style, next);
      const exclude = retargetCommaText(previous.exclude, next);
      return { style, meta: previous.meta, exclude, complete: buildComplete(style, previous.meta, exclude) };
    });
    typingStyle.current = false;
    typingCustom.current = false;
    setLang(next);
  }

  function writeBox(kind: TagKind, value: string) {
    setBoxes((previous) => {
      const next = { ...previous, [kind]: value.slice(0, 1000) };
      next.complete = buildComplete(next.style, next.meta, next.exclude);
      return next;
    });
  }

  function runElaborate(kind: TagKind) {
    const result = elaborateKind(kind, boxes[kind], lang);
    flash(result.message);
    writeBox(kind, result.value);
  }

  function handleToggleFavorite(tag: string, kind: TagKind) {
    const key = `${kind}:${tag}`;
    setFavorites((prev) => {
      const next = prev.includes(key) ? prev.filter((item) => item !== key) : [key, ...prev];
      saveFavorites(next);
      return next;
    });
  }

  function handleSaveDraft() {
    const now = new Date();
    const savedAt = now.toLocaleString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
    const draft: SavedDraft = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: lang === "ru" ? ruLabel(idea.title) : idea.title,
      savedAt,
      mode,
      lang,
      idea,
      locks,
      styleText,
      customText,
      boxes,
    };
    setDrafts((prev) => {
      const next = [draft, ...prev].slice(0, 40);
      saveDrafts(next);
      return next;
    });
    flash("Сохранено в черновики");
  }

  function handleLoadDraft(draft: SavedDraft) {
    setMode(draft.mode);
    setLang(draft.lang);
    setIdea(draft.idea);
    setLocks(draft.locks);
    setStyleText(draft.styleText);
    setCustomText(draft.customText);
    setBoxes(draft.boxes);
    typingStyle.current = false;
    typingCustom.current = false;
    flash(`Загружен черновик «${draft.name}»`);
  }

  function handleDeleteDraft(id: string) {
    setDrafts((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveDrafts(next);
      return next;
    });
    flash("Черновик удалён");
  }

  async function handleShare() {
    const url = buildShareUrl({
      v: 1,
      mode,
      lang,
      idea,
      locks,
      styleText,
      customText,
      boxes,
    });
    try {
      window.history.replaceState(null, "", url);
    } catch {
      /* ignore history restrictions */
    }
    await onCopy("share", url);
    flash("Ссылка на промпт скопирована");
  }

  return (
    <div className="min-h-screen bg-bg text-fg">
      <header className="border-b border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-5 sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-baseline gap-2.5">
                <p className="font-display text-2xl tracking-tight">Искра</p>
                <span className="rounded-full border border-line px-2 py-0.5 text-xs font-semibold text-muted">
                  v{__APP_VERSION__}
                </span>
              </div>
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">
                Конструктор промптов для Suno: карточки ингредиентов и каталог из {TAG_TOTAL.toLocaleString("ru-RU")} тегов. Подписи по-русски, в генератор по умолчанию уходит английский — так модель попадает точнее.
              </p>
            </div>
            <div className="flex rounded-full border border-line p-1">
              <button
                type="button"
                onClick={() => changeLang("en")}
                className={`min-h-11 rounded-full px-4 text-sm font-bold ${lang === "en" ? "bg-accent text-ink" : "text-muted"}`}
              >
                Промпт EN
              </button>
              <button
                type="button"
                onClick={() => changeLang("ru")}
                className={`min-h-11 rounded-full px-4 text-sm font-bold ${lang === "ru" ? "bg-accent text-ink" : "text-muted"}`}
              >
                Промпт RU
              </button>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMode("spark")}
              className={`min-h-11 rounded-xl px-4 text-sm font-bold ${mode === "spark" ? "bg-fg text-bg" : "border border-line text-muted"}`}
            >
              Конструктор
            </button>
            <button
              type="button"
              onClick={() => setMode("tags")}
              className={`min-h-11 rounded-xl px-4 text-sm font-bold ${mode === "tags" ? "bg-fg text-bg" : "border border-line text-muted"}`}
            >
              Каталог тегов
            </button>
          </div>
        </div>
      </header>

      <main className="pt-6">
        {mode === "spark" ? (
          <SparkPanel
            idea={idea}
            locks={locks}
            lang={lang}
            styleText={styleText}
            customText={customText}
            styleUndo={styleUndoN}
            customUndo={customUndoN}
            copied={copied}
            onShuffle={() => applyIdea(shuffleUnlocked(idea, locks))}
            onReroll={(slot) => applyIdea(rerollSlot(idea, slot))}
            onChange={(slot, value) => applyIdea(setSlot(idea, slot, value))}
            onToggleLock={(slot) => setLocks((previous) => ({ ...previous, [slot]: !previous[slot] }))}
            onTitle={() => setIdea((previous) => ({ ...previous, title: makeTitle() }))}
            onStructure={(name) => setIdea((previous) => ({ ...previous, structureName: name }))}
            onStyle={onStyle}
            onUndoStyle={() => undo(styleUndo.current, setStyleText, typingStyle, setStyleUndoN)}
            onElaborateStyle={() => {
              const result = elaborateIdea(ideaRef.current, langRef.current);
              applyIdea(result.idea);
              flash(result.added > 0 ? `Добавлено ${result.added} знаков деталей` : "Лимит уже заполнен");
            }}
            onCustom={onCustom}
            onUndoCustom={() => undo(customUndo.current, setCustomText, typingCustom, setCustomUndoN)}
            onElaborateCustom={() => {
              const source = customText.trim();
              if (!source) {
                flash("Сначала впишите черновик");
                return;
              }
              const result = elaborateFreeText(source, langRef.current);
              if (result.added > 0) {
                pushUndo(customUndo.current, customText);
                setCustomUndoN(customUndo.current.length);
                typingCustom.current = false;
                setCustomText(result.text);
              }
              flash(result.added > 0 ? `В черновик добавлено ${result.added} знаков` : "Больше нечего добавить");
            }}
            onCopy={onCopy}
            onExport={() => {
              const payload = exportPayload(idea, locks, customText, lang);
              const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
              const url = URL.createObjectURL(blob);
              const link = document.createElement("a");
              link.href = url;
              link.download = downloadName(idea.title);
              document.body.appendChild(link);
              link.click();
              link.remove();
              URL.revokeObjectURL(url);
              flash("Файл настройки скачан");
            }}
            onImport={(file) => {
              const reader = new FileReader();
              reader.onload = () => {
                const result = importPayload(String(reader.result ?? ""));
                if (!result.ok) {
                  flash(result.error);
                  return;
                }
                setLocks(result.locks);
                setLang(result.lang);
                setCustomText(result.customInput);
                setIdea(result.idea);
                setStyleText(styleOf(result.idea, result.lang));
                typingStyle.current = false;
                typingCustom.current = false;
                flash("Настройка открыта");
              };
              reader.readAsText(file);
            }}
            onSendTags={() => {
              setBoxes((previous) => {
                const style = styleText.slice(0, 1000);
                return { ...previous, style, complete: buildComplete(style, previous.meta, previous.exclude) };
              });
              setMode("tags");
              flash("Стиль перенесён в каталог");
            }}
            drafts={drafts}
            onSaveDraft={handleSaveDraft}
            onLoadDraft={handleLoadDraft}
            onDeleteDraft={handleDeleteDraft}
            onShare={handleShare}
          />
        ) : (
          <TagPanel
            boxes={boxes}
            lang={lang}
            copied={copied}
            favorites={favorites}
            onBox={writeBox}
            onComplete={(value) => {
              const parsed = parseComplete(value);
              setBoxes({ ...parsed, complete: value });
            }}
            onToggle={(tag, kind) => writeBox(kind, toggleTag(tag, kind, boxes[kind], lang))}
            onToggleFavorite={handleToggleFavorite}
            onElaborate={runElaborate}
            onElaborateAll={() => {
              let total = 0;
              const next = { ...boxes };
              (["style", "meta", "exclude"] as const).forEach((kind) => {
                const result = elaborateKind(kind, next[kind], lang);
                total += result.added;
                next[kind] = result.value;
              });
              next.complete = buildComplete(next.style, next.meta, next.exclude);
              setBoxes(next);
              flash(total ? `Добавлено ${total} деталей во все поля` : "Уже усилено до предела");
            }}
            onSync={() => {
              setBoxes((previous) => ({
                ...previous,
                complete: buildComplete(previous.style, previous.meta, previous.exclude),
              }));
              flash("Собрано из трёх полей");
            }}
            onClear={(kind) => {
              if (!kind) {
                setBoxes(EMPTY_BOXES);
                flash("Всё очищено");
                return;
              }
              writeBox(kind, "");
            }}
            onCopy={onCopy}
            onShare={handleShare}
          />
        )}
      </main>

      {toast && (
        <p className={`fixed left-1/2 z-20 -translate-x-1/2 rounded-full border border-line bg-surface px-4 py-2 text-sm shadow-lg ${mode === "tags" ? "bottom-16" : "bottom-6"}`}>
          {toast}
        </p>
      )}
    </div>
  );
}
