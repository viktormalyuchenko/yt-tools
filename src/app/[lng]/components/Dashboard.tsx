import { useMemo, useRef, useState } from "react";
import { ArrowUpRight, Check, ChevronDown, Download, Heart, Link2, Play, Search, Send, X } from "lucide-react";
import type { Copy, Lang } from "../../i18n/translations";
import { makeReport, type Report } from "@/lib/report";
import type { Subscription } from "@/lib/youtube";
import { donate, download, goal } from "@/lib/actions";
import Stories from "./Stories";

function exportCsv({ rows }: Report, t: Copy) {
  const values = [[t.channel, t.date, t.duration, "URL"], ...rows.map(row =>
    [row.title, row.iso, row.duration, row.url])];
  const csv = values.map(row => row.map(value => {
    const safe = /^\s*[=+@-]/.test(value) ? "'" + value : value;
    return '"' + safe.replaceAll('"', '""') + '"';
  }).join(",")).join("\r\n");
  download(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }), "youtube-subscriptions.csv");
  goal("export_csv");
}

export default function Dashboard({ subs, lang, t, name, reportUrl }: {
  subs: Subscription[]; lang: Lang; t: Copy; name: string; reportUrl: string;
}) {
  const report = useMemo(() => makeReport(subs, lang, t.today), [subs, lang, t]);
  const { first, peak, latest, total, rows, years } = report;
  const [query, setQuery] = useState("");
  const [desc, setDesc] = useState(false);
  const [year, setYear] = useState<number>();
  const [stories, setStories] = useState(false);
  const [copy, setCopy] = useState("");
  const searched = useRef(false);
  const filtered = rows.filter(row => (!year || year === row.year) &&
    row.title.toLowerCase().includes(query.trim().toLowerCase()));
  if (desc) filtered.reverse();
  const shareText = t.shareText.replace("{year}", String(first.year));
  const tg = "https://t.me/share/url?" + new URLSearchParams({ url: reportUrl, text: shareText });
  const label = name.match(/@[\w.\p{L}\p{M}-]+/u)?.[0] ??
    (/^[\w.\p{L}-]+$/u.test(name) && !name.startsWith("UC") ? "@" + name : t.history);

  return <div className="report ym-hide-content">
    <section className="summary">
      <div className="lead">
        <span className="eyebrow">{t.oldest}</span>
        <h1>{first.year}</h1>
        <h2>{first.title}</h2>
        <p>{first.date} · {first.duration}</p>
        <button className="btn lime" onClick={() => { setStories(true); goal("open_story"); }}>
          <Play fill="currentColor" />{t.story}<ArrowUpRight />
        </button>
      </div>
      <div className="facts">
        <article className="yellow"><span>{t.total}</span><strong>{total}</strong></article>
        <article className="peach"><span>{t.peak}</span><strong>{peak.year}</strong></article>
        <article className="recent"><span>{t.latest} · {latest.date}</span><h2>{latest.title}</h2></article>
      </div>
    </section>
    <div className="actions report-actions">
      <button className="btn line" onClick={async () => {
        try {
          await navigator.clipboard.writeText(reportUrl);
          setCopy(t.copied);
          goal("share_results", { method: "copy" });
        } catch { setCopy(t.failAction); }
        setTimeout(() => setCopy(""), 2500);
      }}>{copy === t.copied ? <Check /> : <Link2 />}{copy || t.copy}</button>
      <a className="btn line" href={tg} target="_blank" rel="noreferrer"
        onClick={() => goal("share_results", { method: "telegram" })}><Send />Telegram</a>
      <button className="btn line" onClick={() => exportCsv(report, t)}><Download />{t.csv}</button>
    </div>
    <section className="chart-panel">
      <div className="chart-title"><div><h2>{t.chart}</h2><p>{t.note}</p></div>
        <button className="btn soft" disabled={!year} onClick={() => setYear(undefined)}>
          {year || t.all}{year && <X />}</button></div>
      <div className="bar-scroll">
        <div className="bars" style={{minWidth: years.length * 43}}>
          {years.map(item => <button key={item.year} disabled={!item.count}
            className={item.year === peak.year ? "peak" : ""}
            aria-pressed={item.year === year} onClick={() => {
              setYear(year === item.year ? undefined : item.year);
              goal("filter_year");
            }}>
            <strong>{item.count}</strong>
            <i style={{height: Math.max(3, item.count * 134 / peak.count)}} />
            <span>{item.year}</span>
          </button>)}
        </div>
      </div>
    </section>
    <aside className="coffee">
      <Heart fill="currentColor" /><div><h3>{t.pitch}</h3><p>{t.thanks}</p></div>
      <a className="btn primary" target="_blank" rel="noreferrer" href={donate}
        onClick={() => goal("donate_click", { place: "report" })}>{t.coffee}<ArrowUpRight /></a>
    </aside>
    <section className="subscriptions">
      <div className="tools">
        <h2>{t.list} <small>{filtered.length}</small></h2>
        <label><Search /><input type="search" placeholder={t.search} aria-label={t.search}
          value={query} onChange={event => {
            const value = event.target.value;
            setQuery(value);
            if (value.trim() && !searched.current) { goal("search_subscription"); searched.current = true; }
          }} /></label>
        <label><select value={desc ? "desc" : "asc"} aria-label={desc ? t.desc : t.asc}
          onChange={event => setDesc(event.target.value === "desc")}>
          <option value="asc">{t.asc}</option><option value="desc">{t.desc}</option>
        </select><ChevronDown /></label>
      </div>
      {year && <button className="btn soft" onClick={() => setYear(undefined)}>{year}<X /></button>}
      {!filtered.length && <div className="no-result">{t.nothing}
        <button className="btn soft" onClick={() => { setQuery(""); setYear(undefined); }}>{t.clear}</button></div>}
      <div className="channels">
        {filtered.map(row => <a key={row.url} href={row.url} target="_blank" rel="noreferrer">
          <div className="avatar">
            {row.avatar ?
              // eslint-disable-next-line @next/next/no-img-element
              <img loading="lazy" src={row.avatar} alt="" width="50" height="50" />
              : <b>{row.title[0]}</b>}
            <small>{row.index}</small>
          </div>
          <div><h3 title={row.title}>{row.title}</h3><time dateTime={row.iso}>{row.date}</time>
            <strong>{row.duration}</strong></div>
          <ArrowUpRight />
        </a>)}
      </div>
    </section>
    {stories && <Stories report={report} t={t} name={label} close={() => setStories(false)} />}
  </div>;
}
