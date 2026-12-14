/**
 * Hong Kong date helpers.
 *
 * Deliberately Intl-free: the same values must be produced by Node at render
 * time and by the browser during hydration, and locale data can differ between
 * the two ICU builds (which shows up as a hydration mismatch). Hong Kong keeps
 * a fixed +08:00 offset with no daylight saving, so plain arithmetic is exact.
 */

const HK_OFFSET_MS = 8 * 60 * 60 * 1000;

export interface HkParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

export function hkParts(iso: string | null | undefined): HkParts | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const shifted = new Date(date.getTime() + HK_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
  };
}

export const pad2 = (n: number) => String(n).padStart(2, "0");

/** "09:02" */
export function hkTime(iso: string | null | undefined): string {
  const parts = hkParts(iso);
  if (!parts) return "—";
  return `${pad2(parts.hour)}:${pad2(parts.minute)}`;
}

/** "12/14" */
export function hkDate(iso: string | null | undefined): string {
  const parts = hkParts(iso);
  if (!parts) return "—";
  return `${parts.month}/${parts.day}`;
}

/** "12月14日 07:50" */
export function hkDateTime(iso: string | null | undefined): string {
  const parts = hkParts(iso);
  if (!parts) return "—";
  return `${parts.month}月${parts.day}日 ${pad2(parts.hour)}:${pad2(parts.minute)}`;
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  arrived: boolean;
  totalHours: number;
}

export function countdownParts(targetIso: string, now: Date): CountdownParts {
  const target = new Date(`${targetIso}T12:00:00+08:00`).getTime();
  const totalHours = (target - now.getTime()) / 3_600_000;
  if (totalHours <= 0) {
    return { days: 0, hours: 0, minutes: 0, arrived: true, totalHours };
  }
  const days = Math.floor(totalHours / 24);
  const hours = Math.floor(totalHours % 24);
  const minutes = Math.floor((totalHours * 60) % 60);
  return { days, hours, minutes, arrived: false, totalHours };
}

export function signed(n: number, digits = 0): string {
  const rounded = Number(n.toFixed(digits));
  if (rounded === 0) return "0";
  return `${rounded > 0 ? "+" : ""}${rounded}`;
}

/** Codepoint comparison: identical in every engine, unlike locale collation. */
export function stableCompare(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}
