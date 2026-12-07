import { useMemo, useRef } from "react";
import {
  BookmarkPlus,
  Check,
  Copy,
  Dices,
  Download,
  Link2,
  Lock,
  LockOpen,
  Shuffle,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
} from "lucide-react";
import { ruLabel } from "@/lib/ru";
import type { SavedDraft } from "@/lib/share";
import {
  LISTS,
  SLOTS,
  STRUCTURES,
  type Idea,
  type Lang,
  type Slot,
  structureByName,
} from "@/lib/spark";

const ORDERED_SLOTS = new Set<Slot>(["tempo", "era"]);

type Props = {
  idea: Idea;
  locks: Partial<Record<Slot, boolean>>;
  lang: Lang;
  styleText: string;
  customText: string;
  styleUndo: number;
  customUndo: number;
  copied: string | null;
  onShuffle: () => void;
  onReroll: (slot: Slot) => void;
  onChange: (slot: Slot, value: string) => void;
  onToggleLock: (slot: Slot) => void;
  onTitle: () => void;
  onStructure: (name: string) => void;
  onStyle: (value: string) => void;
  onUndoStyle: () => void;
  onElaborateStyle: () => void;
  onCustom: (value: string) => void;
  onUndoCustom: () => void;
  onElaborateCustom: () => void;
  onCopy: (id: string, text: string) => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onSendTags: () => void;
  drafts: SavedDraft[];
  onSaveDraft: () => void;
  onLoadDraft: (draft: SavedDraft) => void;
  onDeleteDraft: (id: string) => void;
  onShare: () => void;
};

function CopyButton({
  id,
  text,
  copied,
  onCopy,
  label,
  primary,
}: {
  id: string;
  text: string;
  copied: string | null;
  onCopy: (id: string, text: string) => void;
  label: string;
  primary?: boolean;
}) {
  const done = copied === id;
  return (
    <button
      type="button"
      onClick={() => onCopy(id, text)}
      className={
        primary
          ? "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-bold text-ink"
          : "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 px-4 py-2 text-sm font-semibold text-fg"
      }
    >
      {done ? <Check className="size-4" /> : <Copy className="size-4" />}
      {done ? "Скопировано" : label}
    </button>
  );
}

export function SparkPanel(props: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const structure = structureByName(props.idea.structureName);
  const show = (value: string) => (props.lang === "ru" ? ruLabel(value) : value);

  const sortedLists = useMemo(() => {
    const locale = props.lang === "ru" ? "ru" : "en";
    const result = {} as Record<Slot, readonly string[]>;
    for (const slot of SLOTS) {
      const list = LISTS[slot.id];
      if (ORDERED_SLOTS.has(slot.id)) {
        result[slot.id] = list;
      } else {
        result[slot.id] = [...list].sort((a, b) => {
          const la = props.lang === "ru" ? ruLabel(a) : a;
          const lb = props.lang === "ru" ? ruLabel(b) : b;
          return la.localeCompare(lb, locale, { sensitivity: "base" });
        });
      }
    }
    return result;
  }, [props.lang]);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pb-16 sm:px-6">
      <ol className="grid gap-3 sm:grid-cols-3">
        {[
          ["1", "Соберите", "Карточки ниже: список, кубик и замок. Замок не трогает «Перемешать»."],
          ["2", "Усильте", "Кнопка добавляет около 500 знаков студийных деталей. Можно править текст руками."],
          ["3", "Скопируйте", "Вставьте в Style of Music у Suno. Каркас песни — отдельно, в текст."],
        ].map(([n, title, body]) => (
          <li key={n} className="rounded-card border border-line bg-surface p-4">
            <p className="font-display text-sm text-accent">{n}</p>
            <p className="mt-1 font-semibold">{title}</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">{body}</p>
          </li>
        ))}
      </ol>

      <section className="rounded-card border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-widest text-muted uppercase">Ингредиенты</p>
            <h2 className="font-display mt-1 text-xl">{show(props.idea.title)}</h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
              {props.lang === "ru"
                ? `${ruLabel(props.idea.mood)} ${ruLabel(props.idea.genre)} — про «${ruLabel(props.idea.theme)}».`
                : `A ${props.idea.mood} ${props.idea.genre} track about ${props.idea.theme}.`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={props.onTitle}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-3 text-sm font-semibold"
            >
              <Dices className="size-4" />
              Другое имя
            </button>
            <button
              type="button"
              onClick={props.onShuffle}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-ink"
            >
              <Shuffle className="size-4" />
              Перемешать
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SLOTS.map((slot) => {
            const value = props.idea[slot.id];
            const locked = Boolean(props.locks[slot.id]);
            const base = sortedLists[slot.id];
            const options = base.includes(value) ? base : [value, ...base];
            return (
              <article
                key={slot.id}
                className={`rounded-xl border p-3 ${locked ? "border-accent bg-surface-2" : "border-line bg-bg"}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold tracking-widest text-brass uppercase">{slot.label}</p>
                    <p className="text-xs text-muted">{slot.hint}</p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      title="Другой вариант"
                      onClick={() => props.onReroll(slot.id)}
                      className="inline-flex size-11 items-center justify-center rounded-lg border border-line"
                    >
                      <Dices className="size-4" />
                    </button>
                    <button
                      type="button"
                      title={locked ? "Снять замок" : "Закрепить при перемешивании"}
                      aria-pressed={locked}
                      onClick={() => props.onToggleLock(slot.id)}
                      className={`inline-flex size-11 items-center justify-center rounded-lg border ${locked ? "border-accent bg-accent text-ink" : "border-line"}`}
                    >
                      {locked ? <Lock className="size-4" /> : <LockOpen className="size-4" />}
                    </button>
                  </div>
                </div>
                <label className="mt-2 block">
                  <span className="sr-only">{slot.label}</span>
                  <select
                    value={value}
                    onChange={(event) => props.onChange(slot.id, event.target.value)}
                    className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-3 text-base text-fg outline-none"
                  >
                    {options.map((option) => (
                      <option key={option} value={option}>
                        {show(option)}
                      </option>
                    ))}
                  </select>
                </label>
              </article>
            );
          })}
        </div>
      </section>

      <section className="rounded-card border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-widest text-muted uppercase">Стиль музыки</p>
            <p className="mt-1 text-sm text-muted">Это поле вставляется в Style of Music. Лимит Suno — 1000 знаков.</p>
          </div>
          <p className="text-sm text-muted">{props.styleText.length} / 1000</p>
        </div>
        <textarea
          value={props.styleText}
          maxLength={1000}
          rows={5}
          spellCheck={false}
          onChange={(event) => props.onStyle(event.target.value)}
          className="mt-3 w-full resize-y rounded-xl border border-line bg-bg px-3 py-3 text-base leading-relaxed text-fg outline-none"
          aria-label="Стиль музыки"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={props.onElaborateStyle}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-ink"
          >
            <Sparkles className="size-4" />
            Усилить
          </button>
          <button
            type="button"
            onClick={props.onUndoStyle}
            disabled={props.styleUndo === 0}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold disabled:opacity-40"
          >
            <Undo2 className="size-4" />
            Назад
          </button>
          <CopyButton id="style" text={props.styleText} copied={props.copied} onCopy={props.onCopy} label="Копировать стиль" />
          <button
            type="button"
            onClick={props.onSendTags}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold"
          >
            В каталог тегов
          </button>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-card border border-line bg-surface p-4 sm:p-5">
          <p className="text-xs font-bold tracking-widest text-muted uppercase">Каркас песни</p>
          <p className="mt-1 text-sm text-muted">Подставляется по жанру. В Suno эти скобки идут в текст, не в стиль.</p>
          <label className="mt-3 block text-sm font-semibold">
            Форма
            <select
              value={props.idea.structureName}
              onChange={(event) => props.onStructure(event.target.value)}
              className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-3 text-base font-normal outline-none"
            >
              {STRUCTURES.map((item) => (
                <option key={item.name} value={item.name}>
                  {show(item.name)}
                </option>
              ))}
            </select>
          </label>
          <p className="mt-3 rounded-xl border border-line bg-bg px-3 py-3 font-mono text-sm leading-relaxed text-brass">
            {structure.tags}
          </p>
          <div className="mt-3">
            <CopyButton id="structure" text={structure.tags} copied={props.copied} onCopy={props.onCopy} label="Копировать каркас" primary />
          </div>
        </div>

        <div className="rounded-card border border-line bg-surface p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-bold tracking-widest text-muted uppercase">Свой черновик</p>
            <p className="text-sm text-muted">{props.customText.length} / 1000</p>
          </div>
          <p className="mt-1 text-sm text-muted">Вставьте сырой промпт. Усиление допишет детали и не сотрёт ваши слова.</p>
          <textarea
            value={props.customText}
            maxLength={1000}
            rows={5}
            spellCheck={false}
            onChange={(event) => props.onCustom(event.target.value)}
            placeholder="например: ночной синтвейв, женский шёпот, дождь"
            className="mt-3 w-full resize-y rounded-xl border border-line bg-bg px-3 py-3 text-base leading-relaxed outline-none placeholder:text-muted"
            aria-label="Свой черновик промпта"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={props.onElaborateCustom}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-ink"
            >
              <Sparkles className="size-4" />
              Усилить черновик
            </button>
            <button
              type="button"
              onClick={props.onUndoCustom}
              disabled={props.customUndo === 0}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold disabled:opacity-40"
            >
              <Undo2 className="size-4" />
              Назад
            </button>
            <CopyButton id="custom" text={props.customText} copied={props.copied} onCopy={props.onCopy} label="Копировать" />
          </div>
        </div>
      </section>

      <section className="rounded-card border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="mr-auto">
            <p className="text-xs font-bold tracking-widest text-muted uppercase">Библиотека и шаринг</p>
            <p className="mt-1 text-sm text-muted">Сохраняйте удачные заготовки в браузере, делитесь ссылкой или скачивайте JSON-файл.</p>
          </div>
          <button
            type="button"
            onClick={props.onSaveDraft}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-ink"
          >
            <BookmarkPlus className="size-4" />
            В черновики
          </button>
          <button
            type="button"
            onClick={props.onShare}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold"
          >
            <Link2 className="size-4" />
            Ссылка
          </button>
          <button
            type="button"
            onClick={props.onExport}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold"
          >
            <Download className="size-4" />
            Скачать
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold"
          >
            <Upload className="size-4" />
            Открыть
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) props.onImport(file);
              event.target.value = "";
            }}
          />
        </div>

        {props.drafts.length > 0 && (
          <div className="mt-4 border-t border-line pt-4">
            <p className="text-xs font-bold tracking-widest text-muted uppercase">
              Сохранённые черновики ({props.drafts.length})
            </p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {props.drafts.map((draft) => (
                <div
                  key={draft.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-line bg-bg px-3 py-2.5"
                >
                  <button
                    type="button"
                    onClick={() => props.onLoadDraft(draft)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-sm font-semibold text-fg">{draft.name}</p>
                    <p className="truncate text-xs text-muted">
                      {ruLabel(draft.idea.genre)} · {draft.savedAt}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => props.onDeleteDraft(draft.id)}
                    title="Удалить черновик"
                    aria-label={`Удалить черновик ${draft.name}`}
                    className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-line text-muted hover:text-accent"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
