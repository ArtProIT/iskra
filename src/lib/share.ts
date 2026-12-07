import type { Idea, Lang, Slot } from "@/lib/spark";

export type Boxes = { style: string; meta: string; exclude: string; complete: string };

export type SavedDraft = {
  id: string;
  name: string;
  savedAt: string;
  mode: "spark" | "tags";
  lang: Lang;
  idea: Idea;
  locks: Partial<Record<Slot, boolean>>;
  styleText: string;
  customText: string;
  boxes: Boxes;
};

export type SharePayload = {
  v: 1;
  mode: "spark" | "tags";
  lang: Lang;
  idea?: Idea;
  locks?: Partial<Record<Slot, boolean>>;
  styleText?: string;
  customText?: string;
  boxes?: Boxes;
};

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((encoded.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function buildShareUrl(payload: SharePayload): string {
  const encoded = toBase64Url(JSON.stringify(payload));
  const url = new URL(window.location.href);
  url.hash = `s=${encoded}`;
  return url.toString();
}

export function parseShareHash(hash: string): SharePayload | null {
  const match = hash.match(/^#?s=([A-Za-z0-9_-]+)$/);
  if (!match) return null;
  try {
    const parsed = JSON.parse(fromBase64Url(match[1])) as Partial<SharePayload>;
    if (!parsed || parsed.v !== 1) return null;
    return {
      v: 1,
      mode: parsed.mode === "tags" ? "tags" : "spark",
      lang: parsed.lang === "ru" ? "ru" : "en",
      idea: parsed.idea,
      locks: parsed.locks,
      styleText: typeof parsed.styleText === "string" ? parsed.styleText.slice(0, 1000) : undefined,
      customText: typeof parsed.customText === "string" ? parsed.customText.slice(0, 1000) : undefined,
      boxes: parsed.boxes,
    };
  } catch {
    return null;
  }
}

const DRAFTS_KEY = "iskra-drafts-v1";
const FAVS_KEY = "iskra-favorites-v1";

export function loadDrafts(): SavedDraft[] {
  try {
    const raw = localStorage.getItem(DRAFTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDrafts(drafts: SavedDraft[]) {
  try {
    localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts.slice(0, 40)));
  } catch {
    /* ignore storage quota errors */
  }
}

export function loadFavorites(): string[] {
  try {
    const raw = localStorage.getItem(FAVS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function saveFavorites(favorites: string[]) {
  try {
    localStorage.setItem(FAVS_KEY, JSON.stringify(favorites));
  } catch {
    /* ignore storage quota errors */
  }
}
