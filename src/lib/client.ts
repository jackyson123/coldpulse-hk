const timeFormatter = new Intl.DateTimeFormat("zh-HK", {
  timeZone: "Asia/Hong_Kong",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const dateFormatter = new Intl.DateTimeFormat("zh-HK", {
  timeZone: "Asia/Hong_Kong",
  month: "numeric",
  day: "numeric",
});

export function hkTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return timeFormatter.format(date);
}

export function hkDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return dateFormatter.format(date);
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

export const pad2 = (n: number) => String(n).padStart(2, "0");

export function signed(n: number, digits = 0): string {
  const rounded = Number(n.toFixed(digits));
  if (rounded === 0) return "0";
  return `${rounded > 0 ? "+" : ""}${rounded}`;
}

export function tempRange(min: number, max: number): string {
  return `${min}–${max}`;
}
