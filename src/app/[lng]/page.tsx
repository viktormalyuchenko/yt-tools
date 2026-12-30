"use client";

import { Suspense, use, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, ArrowUpRight, ChevronDown, Globe2, Heart, History, LockKeyhole, Play, RotateCcw } from "lucide-react";
import { translations, language, type Lang, type Copy } from "../i18n/translations";
import { goal, donate } from "@/lib/actions";
import type { Subscription } from "@/lib/youtube";
import { makeReport } from "@/lib/report";
import Dashboard from "./components/Dashboard";
import SEOContent, { privacyUrl } from "./components/SEOContent";
import Stories from "./components/Stories";

function Demo({ t, lang }: { t: Copy; lang: Lang }) {
  const [report, setReport] = useState<ReturnType<typeof makeReport>>();
  function open() {
    const samples = Array.from({ length: 128 }, (_, i) => ({
      id: String(i), snippet: { title: "Retro TV", channelId: "", resourceId: { channelId: String(i) },
        publishedAt: new Date(2014 + Math.floor(11 * Math.sqrt(i / 128)), 5, 12).toISOString() },
    }));
    setReport(makeReport(samples, lang, t.today));
    goal("view_demo");
  }
  return <>
    <button className="poster" aria-label={t.demo} onClick={open} type="button">
      <span className="poster-back" />
      <span className="poster-card">
        <span className="poster-title">{t.my}</span>
        <strong>2014</strong>
        <span>{t.oldest}</span>
        <span className="mini-bars">
          {[14,25,41,29,57,70,48,95,62,82,54,40].map((h,i) =>
            <i key={i} style={{ height: h + "%" }} />)}
        </span>
      </span>
      <span className="sticker"><Play fill="white" strokeWidth={0} /></span>
      <span className="demo-label"><Play fill="currentColor" size={15} />{t.demo}</span>
      <svg className="scribble" viewBox="0 0 108 80" fill="none" aria-hidden="true">
        <path d="M5 12C5 68 84 57 61 18C44 -6 6 54 100 65M81 44L101 65L78 76" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
      <span className="spark">✳</span>
    </button>
    {report && <Stories report={report} t={t} demo name="@example" close={() => setReport(undefined)} />}
  </>;
}

type Result = { subs: Subscription[]; url: string } | { error: string };

function Analysis({ name, lang, t, reset }: { name: string; lang: Lang; t: Copy; reset: () => void }) {
  const [result, setResult] = useState<Result>();
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      goal("analysis_start");
      try {
        const res = await fetch("/api/analyze?url=" + encodeURIComponent(name), { signal });
        const data = await res.json();
        if (signal.aborted) return;
        if (!res.ok) {
          const error = data.error;
          if (error === "SUBS_PRIVATE") goal("subscriptions_private");
          else goal("analysis_error", { reason: error || "api" });
          setResult({ error });
        } else if (!data.length) {
          setResult({ error: "EMPTY" });
          goal("analysis_empty");
        } else {
          const url = new URL("/" + lang, window.location.origin);
          url.searchParams.set("channel", name);
          setResult({ subs: data, url: url.href });
          goal("analysis_success");
        }
      } catch {
        if (!signal.aborted) {
          setResult({ error: "API_ERROR" });
          goal("analysis_error", { reason: "network" });
        }
      }
    }
    const timer = setTimeout(load, 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [name, lang, attempt]);

  return <>
    <div className="report-head"><strong className="ym-hide-content">{name}</strong>
      <button className="btn line" onClick={reset}><RotateCcw />{t.reset}</button></div>
    {!result ? <div className="notice" role="status"><History />{t.loading}</div> :
      "subs" in result ? <Dashboard subs={result.subs} t={t} name={name} lang={lang} reportUrl={result.url} /> :
      <section className="notice" role="alert">
        {result.error === "SUBS_PRIVATE" ? <>
          <LockKeyhole /><h2>{t.private}</h2><p>{t.privacyHelp}</p>
          <a className="btn soft" href={privacyUrl} target="_blank" rel="noreferrer">{t.privacy}<ArrowUpRight /></a>
        </> : <h2>{result.error === "LIMIT_REACHED" ? t.limit :
          result.error === "CHANNEL_NOT_FOUND" ? t.missing : result.error === "EMPTY" ? t.empty : t.failed}</h2>}
        <button className="btn primary" onClick={() => {
          setResult(undefined); retry(n => n + 1);
        }}>{t.retry}</button>
      </section>}
  </>;
}

function PageContent({ lang }: { lang: Lang }) {
  const t = translations[lang];
  const params = useSearchParams();
  const name = params.get("channel")?.trim();
  const field = useRef<HTMLInputElement>(null);
  function navigate(channel?: string) {
    const url = new URL(window.location.href);
    if (channel) url.searchParams.set("channel", channel);
    else url.searchParams.delete("channel");
    url.hash = "";
    window.history.pushState(null, "", url);
    window.scrollTo(0, 0);
  }
  return <div className="wrap">
    <header className="nav">
      <button className="brand" onClick={() => navigate()}><History />YT History</button>
      {!name && <a className="how-link" href="#how">{t.how}</a>}
      <label className="locale"><Globe2 /><select aria-label={t.language} value={lang}
        onChange={event => { window.location.assign("/" + event.target.value + window.location.search); }}>
        {Object.keys(translations).map(l => <option key={l} value={l}>{l.toUpperCase()}</option>)}
      </select><ChevronDown /></label>
      <a className="btn line" href={donate} target="_blank" rel="noreferrer" aria-label={t.support}
        onClick={() => goal("donate_click", { place: "header" })}><Heart /><span>{t.support}</span></a>
    </header>
    <main>
      {name ? <Analysis key={name} t={t} name={name} lang={lang} reset={() => navigate()} /> : <>
        <section className="hero">
          <div className="hero-copy">
            <h1>{t.headline} <em>YouTube</em></h1>
            <p>{t.description}</p>
            <form onSubmit={event => {
              event.preventDefault();
              const channel = field.current?.value.trim();
              if (channel) navigate(channel);
            }}>
              <input className="ym-disable-keys" type="text" required maxLength={1024} ref={field}
                aria-label={t.placeholder} placeholder={t.placeholder} autoCapitalize="none" />
              <button className="btn lime">{t.go}<ArrowRight /></button>
            </form>
            <small><LockKeyhole size={15} />{t.free}</small>
          </div>
          <Demo t={t} lang={lang} />
        </section>
        <SEOContent t={t} />
      </>}
    </main>
    <footer><b>YT History · viktoor.ru</b>
      <a href="https://tiktok.viktoor.ru/?utm_source=youtube&utm_medium=cross_promo">TikTok ↗</a>
      <a href="https://inst.viktoor.ru/?utm_source=youtube&utm_medium=cross_promo">Instagram ↗</a>
    </footer>
  </div>;
}

export default function Page({ params }: { params: Promise<{ lng: string }> }) {
  const lang = language(use(params).lng);
  return <Suspense fallback={<div className="notice">{translations[lang].loading}</div>}>
    <PageContent lang={lang} />
  </Suspense>;
}
