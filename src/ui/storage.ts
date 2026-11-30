/**
 * Small per-browser memory: place names the volunteer added, and which cases they
 * marked by hand for a given chat file. Storage can be missing or full (private
 * mode, some in-app browsers), so every access is allowed to fail quietly.
 */
import type { Status } from '../core/triage';

const AREAS_KEY = 'sift.extraAreas';
const marksKey = (fileId: string) => `sift.marks.${fileId}`;

function read<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Not fatal: the marks simply will not survive a reload.
  }
}

export const loadExtraAreas = () => read<string[]>(AREAS_KEY, []);
export const saveExtraAreas = (areas: string[]) => write(AREAS_KEY, areas);
export const loadMarks = (fileId: string) => read<Record<string, Status>>(marksKey(fileId), {});
export const saveMarks = (fileId: string, marks: Record<string, Status>) => write(marksKey(fileId), marks);

/** A short, stable id for a chat file, so marks follow the same export after a reload. */
export function fileId(text: string): string {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36) + text.length.toString(36);
}
