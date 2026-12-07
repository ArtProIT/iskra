import categories from "@/data/categories.json";
import hints from "@/data/hints.json";
import { enLabel, ruLabel, sameTag } from "@/lib/ru";
import type { Lang } from "@/lib/spark";

export type TagKind = "style" | "meta" | "exclude";

export type TagCategory = {
  id: number;
  name: string;
  desc: string;
  kind: TagKind;
  tags: string[];
  ordered?: boolean;
};

const HINTS: Record<string, string> = hints;

export function tagHint(tag: string): string | undefined {
  return HINTS[tag.toLowerCase()];
}

const ORDERED_NAMES = new Set([
  "Темп и ритм",
  "Размер и грув",
  "Эпохи",
  "Структура",
  "Структура, глубже",
]);

const COPY: { name: string; desc: string }[] = [
  { name: "Основные жанры", desc: "Крупные семьи музыки." },
  { name: "Электроника и танцы", desc: "Клуб, рейв и синтетика." },
  { name: "Клубные микрожанры", desc: "Новая клубная и интернет-сцена." },
  { name: "Сеть и эксперимент", desc: "Очень онлайновые и «эстетик»-стили." },
  { name: "Хип-хоп, рэп и R&B", desc: "Биты, флоу и соул." },
  { name: "Рок, метал и панк", desc: "Гитары, риффы и тяжесть." },
  { name: "Тяжёлый метал", desc: "Самый тяжёлый край спектра." },
  { name: "Поп и инди", desc: "Хуки, мелодии и современный поп." },
  { name: "Фолк, кантри, американа", desc: "Корни, истории и акустика." },
  { name: "Шансон и Барды", desc: "Русский шансон, авторская песня, городской романс и кабаре." },
  { name: "Джаз, блюз и госпел", desc: "Свинг, душа и дух." },
  { name: "Классика и кино", desc: "Оркестр, саундтрек, партитура." },
  { name: "Мир и регионы", desc: "Ритмы и традиции разных стран." },
  { name: "Латинский урбан", desc: "Корридо, банда и латинский клуб." },
  { name: "Африканские сцены", desc: "Конкретные сцены континента." },
  { name: "Настроение", desc: "Каким должно быть чувство." },
  { name: "Энергия", desc: "Насколько сильно трек бьёт." },
  { name: "Темп и ритм", desc: "Скорость и ощущение грува." },
  { name: "Размер и грув", desc: "Метр и качание." },
  { name: "Лады и гаммы", desc: "Тональность для поля стиля." },
  { name: "Эпохи", desc: "Привязать звук ко времени." },
  { name: "Языки", desc: "На каком языке текст." },
  { name: "Кто поёт", desc: "Чей это голос." },
  { name: "Диапазон и традиция", desc: "Регистр и вокальная школа." },
  { name: "Подача", desc: "Как голос исполнен." },
  { name: "Тембр", desc: "Слова, которые красят голос." },
  { name: "Эффекты голоса", desc: "Обработка вокала." },
  { name: "Гитары и струнные", desc: "Щипковые и смычковые." },
  { name: "Клавиши и синты", desc: "Пианино, орган, синтезатор." },
  { name: "Ударные", desc: "Ритм-секция и перкуссия." },
  { name: "Духовые и народные", desc: "Медь, дерево, традиционные инструменты." },
  { name: "Продакшн и микс", desc: "Качество, фактура, характер микса." },
  { name: "Сведение и мастер", desc: "Термины сведения и пространства." },
  { name: "Усилители промпта", desc: "Фразы, которыми сообщество добивает результат." },
  { name: "Аранжировка", desc: "Как трек собран." },
  { name: "Сцена и задача", desc: "Где этот трек звучит." },
  { name: "Структура", desc: "В поле текста: каркас песни." },
  { name: "Структура, глубже", desc: "В поле текста: тонкие команды формы." },
  { name: "Исполнение", desc: "В поле текста: динамика и подача." },
  { name: "Эффекты и фон", desc: "В поле текста: скобки со звуками, каждая с новой строки." },
  { name: "Исключить", desc: "Что увести в поле исключений." },
];

export const TAG_CATEGORIES: TagCategory[] = categories.map((category, id) => {
  const name = COPY[id]?.name ?? category.n.replace(/^\p{Extended_Pictographic}\s*/u, "");
  return {
    id,
    name,
    desc: COPY[id]?.desc ?? category.d,
    kind: category.t === "meta" || category.t === "exclude" ? category.t : "style",
    tags: category.tags,
    ordered: ORDERED_NAMES.has(name),
  };
});

export function sortTagList(tags: string[], lang: Lang): string[] {
  const locale = lang === "ru" ? "ru" : "en";
  return [...tags].sort((a, b) => {
    const la = lang === "ru" ? ruLabel(a) : a;
    const lb = lang === "ru" ? ruLabel(b) : b;
    return la.localeCompare(lb, locale, { sensitivity: "base" });
  });
}

export const TAG_TOTAL = TAG_CATEGORIES.reduce((sum, category) => sum + category.tags.length, 0);

export const KIND_LABEL: Record<TagKind, string> = {
  style: "Стиль",
  meta: "Текст",
  exclude: "Исключить",
};

const STYLE_MIX = [
  "wide stereo image with spacious separation",
  "punchy upfront low end with controlled sub bass",
  "airy high-end sheen on the top",
  "warm analog-style saturation",
  "glue compression holding the mix together",
  "deep three-dimensional mix space",
  "crisp transient detail on every hit",
  "balanced mids with nothing buried",
];
const STYLE_DYN = [
  "dynamic build from verse into chorus",
  "explosive lift when the chorus lands",
  "tension-and-release arrangement throughout",
  "subtle swells leading into each section",
  "cinematic dynamic arcs",
  "drops that hit with real impact",
  "quiet-loud contrast for maximum punch",
  "driving momentum from start to finish",
];
const STYLE_VOC = [
  "expressive lead vocal with an airy reverb tail",
  "intimate close-mic vocal texture",
  "rich layered harmonies stacking the hooks",
  "soulful adlibs answering the lead",
  "emotive vocal delivery front and centre",
  "silky vocal doubles thickening the chorus",
];
const STYLE_POL = [
  "studio-quality production from top to bottom",
  "radio-ready polish",
  "professional mix and master",
  "high-fidelity chart-ready finish",
  "pristine modern master with loudness intact",
  "every element sitting perfectly in its own space",
];
const META_STRUCT = [
  "[Extended Intro]",
  "[Pre-Chorus]",
  "[Post-Chorus]",
  "[Bridge]",
  "[Breakdown]",
  "[Instrumental Break]",
  "[Interlude]",
  "[Final Chorus]",
  "[Extended Outro]",
];
const META_PERF = ["[Build]", "[Drop]", "[Adlibs]", "[Harmonies]", "[Call and Response]", "[Gang Vocals]", "[Key Change Up]", "[Tempo Up]"];
const META_FINISH = ["[Riser]", "[Impact]", "[Silent Pause]", "[Big Finish]", "[Fade Out]"];
const EX_QUAL = [
  "muddy mix",
  "clipping",
  "harsh sibilance",
  "thin vocals",
  "off-key vocals",
  "overcompressed",
  "distorted low end",
  "amateur demo quality",
];
const EX_GEN = [
  "generic stock music",
  "repetitive loop",
  "abrupt ending",
  "AI artifacts",
  "glitching vocals",
  "uneven volume",
  "background hiss",
  "timing issues",
];

function pickFrom(bank: string[], count: number, have: string[]) {
  const pool = bank.filter((item) => !have.includes(item.toLowerCase()));
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

export function splitItems(kind: TagKind, value: string) {
  const sep = kind === "meta" ? /\n/ : /[,\n]/;
  return value.split(sep).map((item) => item.trim()).filter(Boolean);
}

export function joinItems(kind: TagKind, items: string[]) {
  return items.join(kind === "meta" ? "\n" : ", ").slice(0, 1000);
}

export function promptToken(tag: string, kind: TagKind, lang: Lang) {
  if (kind === "meta" || /^\[[^\]]+\]$/.test(tag)) return tag;
  return lang === "ru" ? ruLabel(tag) : tag;
}

export function tagSelected(tag: string, kind: TagKind, value: string) {
  const items = splitItems(kind, value);
  const ru = ruLabel(tag);
  if (items.some((item) => sameTag(item, tag) || sameTag(item, ru) || sameTag(enLabel(item), tag))) {
    return true;
  }
  const parts = splitItems(kind, tag);
  if (parts.length > 1) {
    return parts.every((part) => {
      const partRu = ruLabel(part);
      return items.some((item) => sameTag(item, part) || sameTag(item, partRu) || sameTag(enLabel(item), part));
    });
  }
  return false;
}

export function toggleTag(tag: string, kind: TagKind, value: string, lang: Lang) {
  const items = splitItems(kind, value);
  const token = promptToken(tag, kind, lang);
  const ru = ruLabel(tag);
  const index = items.findIndex(
    (item) => sameTag(item, tag) || sameTag(item, token) || sameTag(item, ru),
  );
  if (index >= 0) {
    items.splice(index, 1);
    return joinItems(kind, items);
  }
  const parts = splitItems(kind, tag);
  if (parts.length > 1 && tagSelected(tag, kind, value)) {
    const remaining = items.filter(
      (item) =>
        !parts.some((part) => sameTag(item, part) || sameTag(item, ruLabel(part)) || sameTag(enLabel(item), part)),
    );
    return joinItems(kind, remaining);
  }
  items.push(token);
  return joinItems(kind, items);
}

export function buildComplete(style: string, meta: string, exclude: string) {
  return `СТИЛЬ:\n${style.trim()}\n\nТЕКСТ:\n${meta.trim()}\n\nИСКЛЮЧИТЬ:\n${exclude.trim()}`;
}

export function parseComplete(value: string) {
  const lines = value.split("\n");
  const buckets: Record<TagKind, string[]> = { style: [], meta: [], exclude: [] };
  let current: TagKind | null = null;
  let found = false;
  for (const line of lines) {
    const match = line.match(/^\s*(style|lyrics|exclude|стиль|текст|исключить)\s*:?\s*(.*)$/i);
    if (match) {
      const header = match[1].toLowerCase();
      current = header === "lyrics" || header === "текст" ? "meta" : header === "exclude" || header === "исключить" ? "exclude" : "style";
      found = true;
      if (match[2].trim()) buckets[current].push(match[2].trim());
      continue;
    }
    if (current) buckets[current].push(line);
  }
  if (!found) buckets.style = lines;
  return {
    style: buckets.style.join("\n").trim().slice(0, 1000),
    meta: buckets.meta.join("\n").trim().slice(0, 1000),
    exclude: buckets.exclude.join("\n").trim().slice(0, 1000),
  };
}

export function elaborateKind(kind: TagKind, value: string, lang: Lang) {
  const current = splitItems(kind, value);
  if (kind === "style" && current.length === 0) {
    return { value, added: 0, message: "Сначала добавьте теги стиля, потом усиливайте." };
  }
  const have = current.map((item) => item.toLowerCase());
  const haveEn = current.map((item) => enLabel(item).toLowerCase());
  const known = [...have, ...haveEn];
  let adds: string[] = [];
  if (kind === "style") {
    const instrumental = known.some((item) => /instrumental|no vocals|beat tape|инструментал|без вокала/.test(item));
    adds = [...pickFrom(STYLE_MIX, 3, known), ...pickFrom(STYLE_DYN, 3, known)];
    if (!instrumental) adds = adds.concat(pickFrom(STYLE_VOC, 2, known));
    adds = adds.concat(pickFrom(STYLE_POL, 3, known));
  } else if (kind === "meta") {
    adds = [...pickFrom(META_STRUCT, 3, known), ...pickFrom(META_PERF, 3, known), ...pickFrom(META_FINISH, 2, known)];
  } else {
    adds = [...pickFrom(EX_QUAL, 4, known), ...pickFrom(EX_GEN, 4, known)];
  }
  const spoken = adds.map((item) => promptToken(item, kind, lang));
  if (!spoken.length) return { value, added: 0, message: "Уже усилено до предела." };
  const sep = kind === "meta" ? "\n" : ", ";
  let next = value.trim();
  let used = 0;
  for (const phrase of spoken) {
    const candidate = (next ? next + sep : "") + phrase;
    if (candidate.length > 1000) break;
    next = candidate;
    used += 1;
  }
  if (!used) return { value, added: 0, message: "Лимит 1000 символов уже заполнен." };
  const what = kind === "style" ? "студийных деталей" : kind === "meta" ? "меток формы" : "запретов";
  return { value: next, added: used, message: `Добавлено ${used} ${what}.` };
}

export function tagMatches(tag: string, query: string) {
  if (!query) return true;
  const q = query.toLowerCase();
  return tag.toLowerCase().includes(q) || ruLabel(tag).toLowerCase().includes(q);
}
