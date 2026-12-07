import { useMemo, useState } from "react";
import {
  ArrowDownAZ,
  ArrowUp,
  Check,
  ChevronDown,
  Copy,
  Link2,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { ruLabel } from "@/lib/ru";
import type { Lang } from "@/lib/spark";
import type { Boxes } from "@/lib/share";
import {
  KIND_LABEL,
  TAG_CATEGORIES,
  TAG_TOTAL,
  sortTagList,
  splitItems,
  tagHint,
  tagMatches,
  tagSelected,
  type TagKind,
} from "@/lib/tags";

type Props = {
  boxes: Boxes;
  lang: Lang;
  copied: string | null;
  favorites: string[];
  onBox: (kind: TagKind, value: string) => void;
  onComplete: (value: string) => void;
  onToggle: (tag: string, kind: TagKind) => void;
  onToggleFavorite: (tag: string, kind: TagKind) => void;
  onElaborate: (kind: TagKind) => void;
  onElaborateAll: () => void;
  onSync: () => void;
  onClear: (kind?: TagKind) => void;
  onCopy: (id: string, text: string) => void;
  onShare: () => void;
};

type FilterId = "all" | TagKind | "selected" | "favorites";

const FILTERS: { id: FilterId; label: string }[] = [
  { id: "all", label: "Все" },
  { id: "style", label: "Стиль" },
  { id: "meta", label: "Текст" },
  { id: "exclude", label: "Исключить" },
  { id: "selected", label: "Выбранные" },
  { id: "favorites", label: "★ Избранное" },
];

function favKey(kind: TagKind, tag: string) {
  return `${kind}:${tag}`;
}

function parseFavKey(entry: string): { kind: TagKind; tag: string } | null {
  const idx = entry.indexOf(":");
  if (idx <= 0) return null;
  const kind = entry.slice(0, idx);
  const tag = entry.slice(idx + 1);
  if ((kind === "style" || kind === "meta" || kind === "exclude") && tag) {
    return { kind, tag };
  }
  return null;
}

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
  const [filter, setFilter] = useState<FilterId>("all");
  const [sortAlpha, setSortAlpha] = useState(false);
  const [open, setOpen] = useState<Record<number, boolean>>({});

  const favSet = useMemo(() => new Set(props.favorites), [props.favorites]);

  const favoriteItems = useMemo(() => {
    const items = props.favorites
      .map(parseFavKey)
      .filter((item): item is { kind: TagKind; tag: string } => Boolean(item))
      .filter((item) => tagMatches(item.tag, query));
    if (!sortAlpha) return items;
    return [...items].sort((a, b) => ruLabel(a.tag).localeCompare(ruLabel(b.tag), "ru", { sensitivity: "base" }));
  }, [props.favorites, query, sortAlpha]);

  const visible = useMemo(() => {
    if (filter === "favorites") return [];
    return TAG_CATEGORIES.filter(
      (category) => filter === "all" || filter === "selected" || category.kind === filter,
    )
      .map((category) => {
        let tags = category.tags.filter((tag) => tagMatches(tag, query));
        if (filter === "selected") {
          tags = tags.filter((tag) => tagSelected(tag, category.kind, props.boxes[category.kind]));
        }
        if (sortAlpha && !category.ordered) {
          tags = sortTagList(tags, "ru");
        }
        return { ...category, tags };
      })
      .filter((category) => category.tags.length > 0);
  }, [filter, query, sortAlpha, props.boxes]);

  const styleCount = useMemo(() => splitItems("style", props.boxes.style).length, [props.boxes.style]);
  const metaCount = useMemo(() => splitItems("meta", props.boxes.meta).length, [props.boxes.meta]);
  const excludeCount = useMemo(() => splitItems("exclude", props.boxes.exclude).length, [props.boxes.exclude]);
  const totalSelected = styleCount + metaCount + excludeCount;

  function selectedCount(id: number, kind: TagKind) {
    const category = TAG_CATEGORIES[id];
    return category.tags.filter((tag) => tagSelected(tag, kind, props.boxes[kind])).length;
  }

  function renderChip(tag: string, kind: TagKind) {
    const on = tagSelected(tag, kind, props.boxes[kind]);
    const fav = favSet.has(favKey(kind, tag));
    const label = ruLabel(tag);
    const hint = tagHint(tag);
    return (
      <div
        key={`${kind}:${tag}`}
        title={hint}
        className={`inline-flex items-center rounded-full border text-sm transition-colors ${
          on ? "border-accent bg-accent text-ink" : "border-line bg-bg text-fg"
        }`}
      >
        <button
          type="button"
          onClick={() => props.onToggle(tag, kind)}
          className="py-2 pl-3 pr-1.5 text-left"
        >
          <span>{label === tag ? tag : label}</span>
          {label.toLowerCase() !== tag.toLowerCase() && (
            <span className={`ml-2 ${on ? "text-ink/70" : "text-muted"}`}>{tag}</span>
          )}
          {hint && (
            <span
              className={`ml-1.5 inline-block size-1.5 rounded-full align-middle ${on ? "bg-ink/50" : "bg-brass/70"}`}
              aria-hidden="true"
            />
          )}
        </button>
        <button
          type="button"
          title={fav ? "Убрать из избранного" : "В избранное"}
          aria-label={fav ? `Убрать ${label} из избранного` : `Добавить ${label} в избранное`}
          aria-pressed={fav}
          onClick={(event) => {
            event.stopPropagation();
            props.onToggleFavorite(tag, kind);
          }}
          className={`inline-flex items-center justify-center rounded-r-full py-2 pr-2.5 pl-1 ${
            fav
              ? on
                ? "text-ink"
                : "text-brass"
              : on
                ? "text-ink/40 hover:text-ink"
                : "text-muted/40 hover:text-brass"
          }`}
        >
          <Star className={`size-3.5 ${fav ? "fill-current" : ""}`} />
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 pb-28 sm:px-6">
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
          <button
            type="button"
            onClick={props.onShare}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold"
          >
            <Link2 className="size-4" />
            Ссылка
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
            className="w-full rounded-xl border border-line bg-surface py-3 pr-10 pl-10 text-base outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              title="Очистить поиск"
              aria-label="Очистить поиск"
              className="absolute top-1/2 right-2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:text-fg"
            >
              <X className="size-4" />
            </button>
          )}
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSortAlpha((prev) => !prev)}
            aria-pressed={sortAlpha}
            title="Сортировать теги по алфавиту (кроме темпа, эпох, размеров и структуры)"
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 text-sm font-semibold ${
              sortAlpha ? "border-accent bg-accent text-ink" : "border-line text-fg"
            }`}
          >
            <ArrowDownAZ className="size-4" />
            А–Я
          </button>
          <button type="button" onClick={() => setOpen(Object.fromEntries(TAG_CATEGORIES.map((item) => [item.id, true])))} className="min-h-11 rounded-xl border border-line px-3 text-sm font-semibold">
            Раскрыть
          </button>
          <button type="button" onClick={() => setOpen({})} className="min-h-11 rounded-xl border border-line px-3 text-sm font-semibold">
            Свернуть
          </button>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((item) => {
          const badge =
            item.id === "selected" && totalSelected > 0
              ? ` (${totalSelected})`
              : item.id === "favorites" && props.favorites.length > 0
                ? ` (${props.favorites.length})`
                : "";
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`shrink-0 rounded-full border px-3 py-2 text-sm font-semibold ${
                filter === item.id ? "border-accent bg-accent text-ink" : "border-line text-muted"
              }`}
            >
              {item.label}
              {badge}
            </button>
          );
        })}
      </div>

      {visible.length > 0 && (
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
      )}

      {(filter === "favorites" || (filter === "all" && favoriteItems.length > 0)) && (
        <section className="rounded-card border border-brass/40 bg-surface p-4">
          <div className="flex items-center gap-2">
            <Star className="size-4 fill-brass text-brass" />
            <span className="font-semibold">Избранные теги</span>
            <span className="text-sm text-muted">{favoriteItems.length}</span>
          </div>
          {favoriteItems.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {favoriteItems.map((item) => renderChip(item.tag, item.kind))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted">Нажмите ★ на любом теге в каталоге, чтобы закрепить его здесь.</p>
          )}
        </section>
      )}

      <div className="flex flex-col gap-2">
        {visible.map((category) => {
          const expanded = Boolean(query) || filter === "selected" || Boolean(open[category.id]);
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
                    {category.tags.map((tag) => renderChip(tag, category.kind))}
                  </div>
                </div>
              )}
            </section>
          );
        })}
        {filter === "selected" && visible.length === 0 && (
          <p className="rounded-card border border-line bg-surface p-4 text-sm text-muted">
            Пока ничего не выбрано. Переключитесь на «Все» и отметьте нужные теги.
          </p>
        )}
      </div>

      <p className="text-sm leading-relaxed text-muted">
        Suno лучше всего слышит 3–8 тегов стиля: жанр, настроение, вокал, эпоха, инструмент, продакшн. Скобки [Verse], [Drop], [Thunder] — только в тексте, каждая с новой строки. Точка на теге означает, что при наведении есть подсказка.
      </p>

      {totalSelected > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface/95 backdrop-blur">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-2 px-4 py-2.5 sm:px-6">
            <div className="mr-auto flex flex-wrap items-center gap-2 text-xs font-semibold text-muted">
              <span className="text-fg">Выбрано: {totalSelected}</span>
              {styleCount > 0 && <span>Стиль: {styleCount}</span>}
              {metaCount > 0 && <span className="text-brass">Текст: {metaCount}</span>}
              {excludeCount > 0 && <span className="text-accent">Исключить: {excludeCount}</span>}
            </div>
            {styleCount > 0 && (
              <button
                type="button"
                onClick={() => props.onCopy("sticky-style", props.boxes.style)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-bold text-ink"
              >
                {props.copied === "sticky-style" ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {props.copied === "sticky-style" ? "Скопировано" : "Стиль"}
              </button>
            )}
            <button
              type="button"
              onClick={() => props.onCopy("sticky-complete", props.boxes.complete)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-semibold"
            >
              {props.copied === "sticky-complete" ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              Всё
            </button>
            <button
              type="button"
              onClick={props.onShare}
              title="Скопировать ссылку на промпт"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-semibold"
            >
              <Link2 className="size-3.5" />
              Ссылка
            </button>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              title="Наверх"
              aria-label="Наверх"
              className="inline-flex size-9 items-center justify-center rounded-lg border border-line text-muted hover:text-fg"
            >
              <ArrowUp className="size-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
