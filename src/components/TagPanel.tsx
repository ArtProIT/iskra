import { useMemo, useState } from "react";
import { Check, ChevronDown, Copy, Search, Sparkles, Trash2 } from "lucide-react";
import { ruLabel } from "@/lib/ru";
import type { Lang } from "@/lib/spark";
import {
  KIND_LABEL,
  TAG_CATEGORIES,
  TAG_TOTAL,
  tagMatches,
  tagSelected,
  type TagKind,
} from "@/lib/tags";

type Boxes = { style: string; meta: string; exclude: string; complete: string };

type Props = {
  boxes: Boxes;
  lang: Lang;
  copied: string | null;
  onBox: (kind: TagKind, value: string) => void;
  onComplete: (value: string) => void;
  onToggle: (tag: string, kind: TagKind) => void;
  onElaborate: (kind: TagKind) => void;
  onElaborateAll: () => void;
  onSync: () => void;
  onClear: (kind?: TagKind) => void;
  onCopy: (id: string, text: string) => void;
};

const FILTERS: { id: "all" | TagKind; label: string }[] = [
  { id: "all", label: "Все" },
  { id: "style", label: "Стиль" },
  { id: "meta", label: "Текст" },
  { id: "exclude", label: "Исключить" },
];

function MiniCopy({
  id,
  text,
  copied,
  onCopy,
}: {
  id: string;
  text: string;
  copied: string | null;
  onCopy: (id: string, text: string) => void;
}) {
  const done = copied === id;
  return (
    <button
      type="button"
      onClick={() => onCopy(id, text)}
      className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-3 text-sm font-bold text-ink"
    >
      {done ? <Check className="size-4" /> : <Copy className="size-4" />}
      {done ? "Скопировано" : "Копировать"}
    </button>
  );
}

export function TagPanel(props: Props) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const [open, setOpen] = useState<Record<number, boolean>>({});

  const visible = useMemo(
    () =>
      TAG_CATEGORIES.filter((category) => filter === "all" || category.kind === filter).map((category) => ({
        ...category,
        tags: category.tags.filter((tag) => tagMatches(tag, query)),
      })).filter((category) => category.tags.length > 0),
    [filter, query],
  );

  function selectedCount(id: number, kind: TagKind) {
    const category = TAG_CATEGORIES[id];
    return category.tags.filter((tag) => tagSelected(tag, kind, props.boxes[kind])).length;
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 pb-16 sm:px-6">
      <p className="text-sm leading-relaxed text-muted">
        Нажмите тег — он попадёт в нужное поле. Стиль, текст и исключения остаются связанными с общим блоком.
        Скобки вроде [Chorus] всегда уходят в текст по-английски: Suno читает именно их. Обычные теги стиля можно писать по-русски переключателем наверху.
      </p>

      <div className="grid gap-3 lg:grid-cols-3">
        {(
          [
            ["style", "Стиль музыки", "синтвейв, 80-е, мужской вокал", props.boxes.style],
            ["meta", "Текст и форма", "[Intro]\n[Verse]\n[Chorus]", props.boxes.meta],
            ["exclude", "Исключить", "spoken word, distortion", props.boxes.exclude],
          ] as const
        ).map(([kind, label, placeholder, value]) => (
          <section key={kind} className="rounded-card border border-line bg-surface p-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold tracking-widest text-muted uppercase">{label}</p>
              <p className="text-xs text-muted">{value.length} / 1000</p>
            </div>
            <textarea
              value={value}
              maxLength={1000}
              rows={4}
              spellCheck={false}
              placeholder={placeholder}
              onChange={(event) => props.onBox(kind, event.target.value)}
              className={`mt-2 w-full resize-y rounded-lg border border-line bg-bg px-3 py-2 text-sm leading-relaxed outline-none ${
                kind === "meta" ? "text-brass" : kind === "exclude" ? "text-accent" : "text-fg"
              }`}
              aria-label={label}
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => props.onElaborate(kind)}
                className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-line px-3 text-xs font-bold tracking-wide uppercase"
              >
                <Sparkles className="size-3.5" />
                Усилить
              </button>
              <MiniCopy id={kind} text={value} copied={props.copied} onCopy={props.onCopy} />
              <button
                type="button"
                onClick={() => props.onClear(kind)}
                className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-line px-3 text-xs font-semibold"
              >
                <Trash2 className="size-3.5" />
                Очистить
              </button>
            </div>
          </section>
        ))}
      </div>

      <section className="rounded-card border border-line bg-surface p-3 sm:p-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold tracking-widest text-muted uppercase">Цельный промпт</p>
          <p className="text-xs text-muted">{props.boxes.complete.length} знаков</p>
        </div>
        <textarea
          value={props.boxes.complete}
          rows={8}
          spellCheck={false}
          onChange={(event) => props.onComplete(event.target.value)}
          className="mt-2 w-full resize-y rounded-lg border border-line bg-bg px-3 py-2 font-mono text-sm leading-relaxed outline-none"
          aria-label="Цельный промпт"
        />
        <p className="mt-2 text-xs text-muted">Правки здесь возвращаются в три поля по заголовкам СТИЛЬ, ТЕКСТ и ИСКЛЮЧИТЬ.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => props.onCopy("complete", props.boxes.complete)}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-ink"
          >
            {props.copied === "complete" ? <Check className="size-4" /> : <Copy className="size-4" />}
            {props.copied === "complete" ? "Скопировано" : "Копировать всё"}
          </button>
          <button
            type="button"
            onClick={props.onElaborateAll}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 text-sm font-bold"
          >
            <Sparkles className="size-4" />
            Усилить всё
          </button>
          <button type="button" onClick={props.onSync} className="inline-flex min-h-11 items-center rounded-xl border border-line px-4 text-sm font-semibold">
            Собрать из полей
          </button>
          <button type="button" onClick={() => props.onClear()} className="inline-flex min-h-11 items-center rounded-xl border border-line px-4 text-sm font-semibold">
            Очистить всё
          </button>
        </div>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={`Поиск по ${TAG_TOTAL.toLocaleString("ru-RU")} тегам`}
            className="w-full rounded-xl border border-line bg-surface py-3 pr-3 pl-10 text-base outline-none"
          />
        </label>
        <div className="flex gap-2">
          <button type="button" onClick={() => setOpen(Object.fromEntries(TAG_CATEGORIES.map((item) => [item.id, true])))} className="min-h-11 rounded-xl border border-line px-3 text-sm font-semibold">
            Раскрыть
          </button>
          <button type="button" onClick={() => setOpen({})} className="min-h-11 rounded-xl border border-line px-3 text-sm font-semibold">
            Свернуть
          </button>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`shrink-0 rounded-full border px-3 py-2 text-sm font-semibold ${
              filter === item.id ? "border-accent bg-accent text-ink" : "border-line text-muted"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {visible.map((category) => (
          <button
            key={category.id}
            type="button"
            onClick={() => {
              setOpen((prev) => ({ ...prev, [category.id]: !prev[category.id] }));
              document.getElementById(`cat-${category.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            className="shrink-0 rounded-full border border-line px-3 py-2 text-sm text-muted"
          >
            {category.name}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        {visible.map((category) => {
          const expanded = Boolean(query) || Boolean(open[category.id]);
          const count = selectedCount(category.id, category.kind);
          return (
            <section key={category.id} id={`cat-${category.id}`} className="rounded-card border border-line bg-surface">
              <button
                type="button"
                onClick={() => setOpen((prev) => ({ ...prev, [category.id]: !expanded }))}
                className="flex w-full items-center gap-3 px-4 py-3 text-left"
              >
                <ChevronDown className={`size-4 shrink-0 text-muted ${expanded ? "" : "-rotate-90"}`} />
                <span className="font-semibold">{category.name}</span>
                <span className="text-sm text-muted">{category.tags.length}</span>
                {count > 0 && <span className="text-sm font-semibold text-accent">{count} выбрано</span>}
                <span className="ml-auto text-xs font-bold tracking-wide text-muted uppercase">{KIND_LABEL[category.kind]}</span>
              </button>
              {expanded && (
                <div className="px-4 pb-4">
                  <p className="mb-3 text-sm text-muted">{category.desc}</p>
                  <div className="flex flex-wrap gap-2">
                    {category.tags.map((tag) => {
                      const on = tagSelected(tag, category.kind, props.boxes[category.kind]);
                      const label = ruLabel(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => props.onToggle(tag, category.kind)}
                          className={`rounded-full border px-3 py-2 text-left text-sm ${
                            on ? "border-accent bg-accent text-ink" : "border-line bg-bg text-fg"
                          }`}
                        >
                          <span>{label === tag ? tag : label}</span>
                          {label.toLowerCase() !== tag.toLowerCase() && (
                            <span className={`ml-2 ${on ? "text-ink/70" : "text-muted"}`}>{tag}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>

      <p className="text-sm leading-relaxed text-muted">
        Suno лучше всего слышит 3–8 тегов стиля: жанр, настроение, вокал, эпоха, инструмент, продакшн. Скобки [Verse], [Drop], [Thunder] — только в тексте, каждая с новой строки. Свёрнутый раздел помнит выбор: смотрите счётчик «выбрано». Каждое поле обрезается на 1000 знаках.
      </p>
    </div>
  );
}
