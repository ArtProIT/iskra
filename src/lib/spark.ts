import ingredients from "@/data/ingredients.json";
import structures from "@/data/structures.json";
import elaborateBank from "@/data/elaborate.json";
import { enLabel, ruLabel } from "@/lib/ru";

export const LIMIT = 1000;
export const ELABORATE_CHARS = 500;

export const LISTS = {
  genre: ingredients.genres,
  mood: ingredients.moods,
  theme: ingredients.themes,
  vocal: ingredients.vocals,
  instrument: ingredients.instruments,
  production: ingredients.production,
  tempo: ingredients.tempos,
  era: ingredients.eras,
  keySig: ingredients.keys,
} as const;

export type Slot = keyof typeof LISTS;
export type Lang = "en" | "ru";

export const SLOTS: { id: Slot; label: string; hint: string }[] = [
  { id: "genre", label: "Жанр", hint: "Семья звука" },
  { id: "mood", label: "Настроение", hint: "Как это чувствуется" },
  { id: "theme", label: "Тема", hint: "О чём трек" },
  { id: "vocal", label: "Вокал", hint: "Кто и как поёт" },
  { id: "instrument", label: "Инструмент", hint: "Главный тембр" },
  { id: "production", label: "Продакшн", hint: "Характер записи" },
  { id: "tempo", label: "Темп", hint: "Скорость и грув" },
  { id: "era", label: "Эпоха", hint: "В каком времени звук" },
  { id: "keySig", label: "Тональность", hint: "Лад и центр" },
];

export type Idea = {
  title: string;
  genre: string;
  mood: string;
  theme: string;
  vocal: string;
  instrument: string;
  production: string;
  tempo: string;
  era: string;
  keySig: string;
  structureName: string;
  extras: string[];
};

const RULES: [RegExp, string][] = [
  [/ballad/i, "Ballad"],
  [/edm|dance|club|house|techno/i, "EDM / Dance"],
  [/hip hop|rap|trap|drill/i, "Hip Hop"],
  [/stor(y|ies)|tale/i, "Storyteller"],
  [/anthem/i, "Anthem"],
  [/ambient|chill|meditat/i, "Ambient Journey"],
  [/short|punchy/i, "Short & Punchy"],
  [/epic/i, "Epic Build"],
];

export function structureByName(name: string) {
  return structures.find((item) => item.name === name) ?? structures[0];
}

export function structureForGenre(genre: string) {
  const hay = genre.toLowerCase();
  for (const [rule, name] of RULES) {
    if (rule.test(hay)) return structureByName(name);
  }
  return structures[0];
}

export function capPrompt(text: string, limit = LIMIT) {
  if (text.length <= limit) return text;
  const cut = text.lastIndexOf(",", limit);
  return (cut > 0 ? text.slice(0, cut) : text.slice(0, limit)).trim().replace(/,+$/, "");
}

function roll<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

function rollOther(list: readonly string[], current: string) {
  if (list.length <= 1) return current;
  let next = roll(list);
  while (next === current) next = roll(list);
  return next;
}

export function makeTitle() {
  return `${roll(ingredients.titleA)} ${roll(ingredients.titleB)}`;
}

export function defaultIdea(): Idea {
  const genre = LISTS.genre[0];
  return {
    title: `${ingredients.titleA[0]} ${ingredients.titleB[0]}`,
    genre,
    mood: LISTS.mood[0],
    theme: LISTS.theme[0],
    vocal: LISTS.vocal[0],
    instrument: LISTS.instrument[0],
    production: LISTS.production[0],
    tempo: LISTS.tempo[0],
    era: LISTS.era[0],
    keySig: LISTS.keySig[0],
    structureName: structureForGenre(genre).name,
    extras: [],
  };
}

export function freshIdea(): Idea {
  const genre = roll(LISTS.genre);
  return {
    title: makeTitle(),
    genre,
    mood: roll(LISTS.mood),
    theme: roll(LISTS.theme),
    vocal: roll(LISTS.vocal),
    instrument: roll(LISTS.instrument),
    production: roll(LISTS.production),
    tempo: roll(LISTS.tempo),
    era: roll(LISTS.era),
    keySig: roll(LISTS.keySig),
    structureName: structureForGenre(genre).name,
    extras: [],
  };
}

export function styleOf(idea: Idea, lang: Lang) {
  const t = (value: string) => (lang === "ru" ? ruLabel(value) : value);
  const parts = [
    t(idea.genre),
    t(idea.era),
    t(idea.mood),
    lang === "ru" ? `в ${t(idea.keySig)}` : `in ${idea.keySig}`,
    t(idea.vocal),
    t(idea.instrument),
    t(idea.production),
    t(idea.tempo),
    ...idea.extras.map(t),
  ];
  return capPrompt(parts.join(", "));
}

export function conceptOf(idea: Idea, lang: Lang) {
  if (lang === "ru") {
    return `${ruLabel(idea.mood)} ${ruLabel(idea.genre)} — про «${ruLabel(idea.theme)}». Основа: ${ruLabel(idea.instrument)}. Вокал: ${ruLabel(idea.vocal)}.`;
  }
  return `A ${idea.mood} ${idea.genre} track about ${idea.theme}, built on ${idea.instrument} with ${idea.vocal}.`;
}

export function setSlot(idea: Idea, slot: Slot, value: string): Idea {
  const next: Idea = { ...idea, [slot]: value };
  if (slot === "genre") next.structureName = structureForGenre(value).name;
  return next;
}

export function rerollSlot(idea: Idea, slot: Slot): Idea {
  return setSlot(idea, slot, rollOther(LISTS[slot], idea[slot]));
}

export function shuffleUnlocked(idea: Idea, locks: Partial<Record<Slot, boolean>>): Idea {
  let next = idea;
  for (const slot of SLOTS) {
    if (locks[slot.id]) continue;
    next = rerollSlot(next, slot.id);
  }
  return next;
}

function shuffle<T>(list: T[]) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function elaborateIdea(idea: Idea, lang: Lang): { idea: Idea; added: number } {
  const before = styleOf(idea, lang);
  const target = Math.min(before.length + ELABORATE_CHARS, LIMIT);
  const hay = `${styleOf(idea, "en")}\n${before}`.toLowerCase();
  const have = new Set(idea.extras.map((item) => item.toLowerCase()));
  const pool = elaborateBank.filter((item) => !have.has(item.toLowerCase()) && !hay.includes(item.toLowerCase()));
  const spare = ingredients.instruments.filter((item) => item !== idea.instrument && !hay.includes(item.toLowerCase()));
  for (let i = 0; i < 3 && spare.length > 0; i += 1) {
    const index = Math.floor(Math.random() * spare.length);
    pool.push(spare.splice(index, 1)[0]);
  }
  let next = idea;
  for (const phrase of shuffle(pool)) {
    const trial = { ...next, extras: [...next.extras, phrase] };
    const text = styleOf(trial, lang);
    if (text.length <= styleOf(next, lang).length) break;
    next = trial;
    if (text.length >= target) break;
  }
  return { idea: next, added: styleOf(next, lang).length - before.length };
}

export function elaborateFreeText(text: string, lang: Lang) {
  const base = text.trim().replace(/[,\s]+$/, "");
  const target = Math.min(base.length + ELABORATE_CHARS, LIMIT);
  const hay = base.toLowerCase();
  const pool = elaborateBank.filter((item) => !hay.includes(item.toLowerCase()) && !hay.includes(ruLabel(item).toLowerCase()));
  const spare = ingredients.instruments.filter(
    (item) => !hay.includes(item.toLowerCase()) && !hay.includes(ruLabel(item).toLowerCase()),
  );
  for (let i = 0; i < 3 && spare.length > 0; i += 1) {
    const index = Math.floor(Math.random() * spare.length);
    pool.push(spare.splice(index, 1)[0]);
  }
  let next = base;
  for (const phrase of shuffle(pool)) {
    const spoken = lang === "ru" ? ruLabel(phrase) : phrase;
    const candidate = next ? `${next}, ${spoken}` : spoken;
    if (candidate.length > LIMIT) break;
    next = candidate;
    if (next.length >= target) break;
  }
  return { text: capPrompt(next), added: next.length - base.length };
}

export function retargetCommaText(text: string, to: Lang) {
  return text
    .split(",")
    .map((part) => {
      const trimmed = part.trim();
      if (!trimmed) return "";
      return to === "ru" ? ruLabel(trimmed) : enLabel(trimmed);
    })
    .filter(Boolean)
    .join(", ");
}

export type SparkExport = {
  app: string;
  version: number;
  exportedAt: string;
  idea: {
    title: string;
    genre: string;
    mood: string;
    theme: string;
    vocal: string;
    instrument: string;
    production: string;
    tempo: string;
    era: string;
    keySig: string;
    structure: string;
    extras: string[];
  };
  lockedSlots: string[];
  customInput: string;
  lang: Lang;
};

export function exportPayload(
  idea: Idea,
  locks: Partial<Record<Slot, boolean>>,
  customInput: string,
  lang: Lang,
): SparkExport {
  return {
    app: "iskra",
    version: 1,
    exportedAt: new Date().toISOString(),
    idea: {
      title: idea.title,
      genre: idea.genre,
      mood: idea.mood,
      theme: idea.theme,
      vocal: idea.vocal,
      instrument: idea.instrument,
      production: idea.production,
      tempo: idea.tempo,
      era: idea.era,
      keySig: idea.keySig,
      structure: idea.structureName,
      extras: idea.extras,
    },
    lockedSlots: SLOTS.filter((slot) => locks[slot.id]).map((slot) => slot.id),
    customInput,
    lang,
  };
}

function asText(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

export function importPayload(raw: string):
  | { ok: true; idea: Idea; locks: Partial<Record<Slot, boolean>>; customInput: string; lang: Lang }
  | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: "Это не JSON." };
  }
  if (!parsed || typeof parsed !== "object") return { ok: false, error: "Пустой файл." };
  const data = parsed as {
    app?: string;
    idea?: Record<string, unknown>;
    lockedSlots?: unknown;
    customInput?: unknown;
    lang?: unknown;
  };
  if ((data.app !== "iskra" && data.app !== "promptspark" && data.app !== "trackspark") || !data.idea) {
    return { ok: false, error: "Это не файл настройки Искры." };
  }
  const seed = freshIdea();
  const genre = asText(data.idea.genre, seed.genre);
  const structureName =
    structures.find((item) => item.name === data.idea?.structure)?.name ?? structureForGenre(genre).name;
  const extras = Array.isArray(data.idea.extras)
    ? data.idea.extras.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : [];
  const idea: Idea = {
    title: asText(data.idea.title, seed.title),
    genre,
    mood: asText(data.idea.mood, seed.mood),
    theme: asText(data.idea.theme, seed.theme),
    vocal: asText(data.idea.vocal, seed.vocal),
    instrument: asText(data.idea.instrument, seed.instrument),
    production: asText(data.idea.production, seed.production),
    tempo: asText(data.idea.tempo, seed.tempo),
    era: asText(data.idea.era, seed.era),
    keySig: asText(data.idea.keySig, seed.keySig),
    structureName,
    extras,
  };
  const locks: Partial<Record<Slot, boolean>> = {};
  if (Array.isArray(data.lockedSlots)) {
    for (const slot of data.lockedSlots) {
      if (SLOTS.some((item) => item.id === slot)) locks[slot as Slot] = true;
    }
  }
  const lang: Lang = data.lang === "ru" ? "ru" : "en";
  return {
    ok: true,
    idea,
    locks,
    customInput: typeof data.customInput === "string" ? data.customInput : "",
    lang,
  };
}

export function downloadName(title: string) {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return `iskra-${slug || "idea"}.json`;
}

export const STRUCTURES = structures;
