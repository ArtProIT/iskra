import lexicon from "@/data/lexicon.json";
import ingredients from "@/data/ingredients.json";
import categories from "@/data/categories.json";
import elaborate from "@/data/elaborate.json";
import structures from "@/data/structures.json";

const exact = new Map<string, string>();
const reverse = new Map<string, string>();
for (const [en, ru] of Object.entries(lexicon.exact)) {
  exact.set(en, ru);
  if (!reverse.has(ru.toLowerCase())) reverse.set(ru.toLowerCase(), en);
}

const words = new Map<string, string>(Object.entries(lexicon.words));
const wordReverse = new Map<string, string>();
for (const [en, ru] of words) {
  if (ru && !wordReverse.has(ru.toLowerCase())) wordReverse.set(ru.toLowerCase(), en);
}

const canon = new Map<string, string>();
function remember(values: readonly string[]) {
  for (const value of values) {
    const key = value.toLowerCase();
    if (!canon.has(key)) canon.set(key, value);
  }
}

remember(Object.values(ingredients).flat());
remember(elaborate);
remember(structures.map((item) => item.name));
remember(structures.map((item) => item.tags));
for (const category of categories) remember(category.tags);

function canonOf(lower: string) {
  return canon.get(lower) ?? lower;
}

function lookupSlice(slice: string, table: Map<string, string>) {
  return table.get(slice.toLowerCase());
}

/** Russian label for an English music tag or phrase. Unknown words stay as-is. */
export function ruLabel(input: string): string {
  const raw = input.trim();
  if (!raw) return raw;
  const whole = exact.get(raw.toLowerCase());
  if (whole) return whole;
  const bracket = raw.match(/^\[(.+)\]$/);
  if (bracket) return `[${ruLabel(bracket[1])}]`;
  const parts = raw.split(/\s+/);
  const out: string[] = [];
  for (let i = 0; i < parts.length; ) {
    let taken = 0;
    let hit = "";
    const max = Math.min(6, parts.length - i);
    for (let size = max; size >= 1; size -= 1) {
      const slice = parts.slice(i, i + size).join(" ");
      const phrase = size > 1 ? lookupSlice(slice, exact) : lookupSlice(slice, exact) ?? lookupSlice(slice, words);
      if (phrase) {
        hit = phrase;
        taken = size;
        break;
      }
    }
    if (taken) {
      if (hit) out.push(hit);
      i += taken;
    } else {
      out.push(parts[i]);
      i += 1;
    }
  }
  return out.join(" ").replace(/\s+/g, " ").trim();
}

/** Best-effort English token for a Russian label, used when the prompt language flips. */
export function enLabel(input: string): string {
  const raw = input.trim();
  if (!raw) return raw;
  const known = canon.get(raw.toLowerCase());
  if (known) return known;
  const bracket = raw.match(/^\[(.+)\]$/);
  if (bracket) return `[${enLabel(bracket[1])}]`;
  const whole = reverse.get(raw.toLowerCase());
  if (whole) return canonOf(whole);
  const parts = raw.split(/\s+/);
  const out: string[] = [];
  for (let i = 0; i < parts.length; ) {
    let taken = 0;
    let hit = "";
    const max = Math.min(6, parts.length - i);
    for (let size = max; size >= 1; size -= 1) {
      const slice = parts.slice(i, i + size).join(" ");
      const phrase = reverse.get(slice.toLowerCase()) ?? (size === 1 ? wordReverse.get(slice.toLowerCase()) : undefined);
      if (phrase) {
        hit = canonOf(phrase);
        taken = size;
        break;
      }
    }
    if (taken) {
      if (hit) out.push(hit);
      i += taken;
    } else {
      out.push(parts[i]);
      i += 1;
    }
  }
  return out.join(" ").replace(/\s+/g, " ").trim();
}

export function sameTag(a: string, b: string) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}
