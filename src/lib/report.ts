import type { Subscription } from "./youtube";
import type { Lang } from "../app/i18n/translations";

export function localDate(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(n => String(n).padStart(2, "0")).join("-");
}

// Compare calendar anniversaries, including the last day of shorter months.
export function duration(start: Date, today: Date, lang: Lang, sameDay: string) {
  const day = today.getDate();
  let months = 12 * (today.getFullYear() - start.getFullYear()) + today.getMonth() - start.getMonth();
  const last = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  if (day < Math.min(last, start.getDate())) months--;
  const unit = (n: number, unit: string) => new Intl.NumberFormat(lang, {
    style: "unit", unit, unitDisplay: "long",
  }).format(n);
  if (months > 0) {
    const years = Math.floor(months / 12);
    return [years && unit(years, "year"), months % 12 && unit(months % 12, "month")]
      .filter(Boolean).join(" ");
  }
  const utc = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const days = (utc(today) - utc(start)) / 86400000;
  return days > 0 ? unit(days, "day") : sameDay;
}

export function makeReport(subs: Subscription[], lang: Lang, sameDay: string, now = new Date()) {
  const dates = new Intl.DateTimeFormat(lang, { dateStyle: "medium" });
  const counts = new Map<number, number>();
  const rows = subs.map(({ snippet }, i) => {
    const date = new Date(snippet.publishedAt);
    const year = date.getFullYear();
    counts.set(year, (counts.get(year) ?? 0) + 1);
    return {
      index: i + 1, year, title: snippet.title, avatar: snippet.thumbnails?.default?.url,
      url: "https://www.youtube.com/channel/" + snippet.resourceId.channelId,
      date: dates.format(date), iso: localDate(date), duration: duration(date, now, lang, sameDay),
    };
  });
  const first = rows[0], latest = rows[rows.length - 1];
  const lastYear = Math.max(now.getFullYear(), latest.year);
  const years = Array.from({ length: lastYear - first.year + 1 }, (_, i) => {
    const year = first.year + i;
    return { year, count: counts.get(year) ?? 0 };
  });
  const peak = years.reduce((best, item) => item.count > best.count ? item : best);
  return { rows, first, latest, peak, years, total: rows.length };
}

export type Report = ReturnType<typeof makeReport>;
