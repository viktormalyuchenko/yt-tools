import type { Report } from "./report";
import type { Copy } from "../app/i18n/translations";

const ink = "#19191c", paper = "#fff8e6", lime = "#e7f54a", purple = "#7941ef";
const palettes = [
  [purple, paper, lime, "#50248e"],
  [lime, ink, "#6631cc", "#c7b69e"],
  ["#ffcdb5", ink, "#a32551", "#cf97c2"],
  ["#6837da", paper, lime, "#39208f"],
];

export const slideCount = palettes.length;

export function drawStory(canvas: HTMLCanvasElement, report: Report, t: Copy,
  index: number, name: string, hide: boolean) {
  const ctx = canvas.getContext("2d")!;
  const { first, peak, total, years } = report;
  const [bg, fg, accent, shade] = palettes[index];
  const gradient = ctx.createRadialGradient(960, 120, 20, 960, 120, 990);
  gradient.addColorStop(0, shade + "88");
  gradient.addColorStop(1, shade + "00");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1080, 1920);

  function box(x: number, y: number, w: number, h: number, fill: string, r = 40) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  }

  function text(value: string | number, x: number, y: number, size: number, color = fg,
    width = 940, weight = 850) {
    let str = String(value);
    const font = () => { ctx.font = weight + " " + size + 'px "Golos Text Variable", sans-serif'; };
    font();
    size = Math.max(Math.min(24, size), Math.min(size, size * width / Math.max(1, ctx.measureText(str).width)));
    font();
    if (ctx.measureText(str).width > width + 1) {
      const chars = Array.from(str);
      while (chars.length && ctx.measureText(chars.join("") + "…").width > width) chars.pop();
      str = chars.join("") + "…";
    }
    ctx.fillStyle = color;
    ctx.fillText(str, x, y, width);
  }

  text(hide ? t.history.toUpperCase() : name, 70, 125, 34, fg, 540);
  box(650, 68, 360, 84, fg, 44);
  ctx.textAlign = "center";
  text(t.my, 830, 123, 36, bg, 300);
  ctx.textAlign = "left";
  const labels = [t.oldest, t.total, t.peak, t.since];
  const numbers = [first.year, total, peak.year, first.duration];
  const secondary = [hide ? first.date : first.title, t.history, t.inYear + " · " + peak.count, hide ? first.date : first.title];
  text(labels[index].toUpperCase(), 70, 420, 46);
  text(numbers[index], 60, 688, 242, accent);
  text(secondary[index], 70, 804, 64, fg, 940, 750);

  if (index === 2) {
    const step = 938 / years.length;
    years.forEach(({ year, count }, i) => {
      const h = Math.max(4, 295 * count / peak.count);
      const w = Math.min(110, step * 0.75);
      const x = 70 + i * step + (step - w) / 2;
      box(x, 1200 - h, w, h, year === peak.year ? accent : ink, 10);
    });
    text(first.year, 70, 1255, 32);
    if (years.length > 1) text(years[years.length - 1].year, 916, 1255, 32);
  } else {
    const chips = index === 1
      ? [t.peakShort + " · " + peak.year, t.startShort + " · " + first.year]
      : [t.total + " · " + total, index === 0 ? first.duration : t.peakShort + " · " + peak.year];
    chips.forEach((chip, i) => {
      ctx.save();
      ctx.translate(72 + i * 465, 917);
      ctx.rotate(i ? 0.05 : -0.05);
      box(0, 0, 444, 92, paper, 34);
      ctx.textAlign = "center";
      text(chip, 222, 59, 34, ink, 398, 700);
      ctx.restore();
    });
  }
  text(t.note, 70, 1347, 29, fg, 940, 500);
  box(70, 1384, 940, 218, "#ffffff");
  text("YT HISTORY", 110, 1445, 26, "#827b8e");
  const quote = [t.quip0, t.quip1, t.quip2, t.quip3][index];
  ctx.font = '700 40px "Golos Text Variable", sans-serif';
  const words = quote.split(" ");
  let line = words.shift()!;
  while (words.length && ctx.measureText(line + " " + words[0]).width < 850) line += " " + words.shift();
  text(line, 110, 1508, 40, ink, 850, 700);
  text(words.join(" "), 110, 1560, 40, ink, 850, 700);
  const dark = fg === ink;
  box(70, 1674, 940, 176, dark ? ink : lime);
  text(t.make, 110, 1739, 32, dark ? lime : ink, 720, 500);
  text("yt.viktoor.ru", 110, 1809, 60, dark ? lime : ink);
  text("↗", 895, 1792, 78, dark ? lime : ink);
}
