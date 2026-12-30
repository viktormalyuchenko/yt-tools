import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Download, Share2, X } from "lucide-react";
import type { Copy } from "../../i18n/translations";
import type { Report } from "@/lib/report";
import { drawStory, slideCount } from "@/lib/story";
import { download, goal } from "@/lib/actions";

export default function Stories({ report, t, name, close, demo = false }: {
  report: Report; t: Copy; name: string; close: () => void; demo?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [index, setIndex] = useState(0);
  const [hidden, setHidden] = useState(false);
  const [error, setError] = useState(false);
  const [file, setFile] = useState<File>();
  const touch = useRef<number | null>(null);
  function move(delta: number) {
    setIndex(i => (i + delta + slideCount) % slideCount);
    setFile(undefined);
    setError(false);
  }
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    let active = true;
    async function render() {
      await Promise.all([500, 700, 850].map(weight =>
        document.fonts.load(weight + ' 48px "Golos Text Variable"', "Итоги año YouTube")));
      if (!active) return;
      const el = canvas.current!;
      drawStory(el, report, t, index, name, hidden);
      el.toBlob(blob => {
        if (!active) return;
        if (!blob) return setError(true);
        setFile(new File([blob], "youtube-" + (index + 1) + ".png", { type: "image/png" }));
      });
    }
    render().catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [hidden, index, name, report, t]);

  return <dialog className="stories ym-hide-content" ref={dialog} onCancel={close}
    aria-label={t.story} onClick={e => { if (e.target === dialog.current) close(); }}
    onKeyDown={e => {
      if (e.key === "ArrowRight") move(1);
      if (e.key === "ArrowLeft") move(-1);
    }}>
    <section>
      <div className="story-head"><b>{demo ? t.demo : t.story}</b>
        <button aria-label={t.close} onClick={close}><X /></button></div>
      <div className="slides">
        <button aria-label={t.prev} onClick={() => move(-1)}><ArrowLeft /></button>
        <canvas width="1080" height="1920" ref={canvas}
          aria-label={[t.oldest, t.total, t.peak, t.since][index]}
          onTouchStart={e => { touch.current = e.touches[0].clientX; }}
          onTouchEnd={e => {
            const diff = (touch.current ?? 0) - e.changedTouches[0].clientX;
            if (Math.abs(diff) > 35) move(Math.sign(diff));
          }} />
        <button aria-label={t.next} onClick={() => move(1)}><ArrowRight /></button>
      </div>
      <div className="progress" aria-live="polite">{index + 1} / {slideCount}</div>
      {!demo && <label><input type="checkbox" checked={hidden} onChange={e => {
          setFile(undefined); setHidden(e.target.checked); setError(false);
      }} /> {t.hide}</label>}
      {error && <p role="alert">{t.failAction}</p>}
      <div className="actions">
        <button className="btn primary" disabled={!file} onClick={() => {
          if (!file) return;
          download(file, file.name);
          if (!demo) goal("save_image", { slide: String(index + 1) });
        }}><Download />{t.save}</button>
        {file && navigator.canShare?.({ files: [file] }) && <button className="btn soft" onClick={async () => {
          try {
            await navigator.share({ files: [file] });
            if (!demo) goal("share_results", { method: "native" });
          } catch (err) {
            if (!(err instanceof DOMException && err.name === "AbortError")) setError(true);
          }
        }}><Share2 />{t.share}</button>}
      </div>
    </section>
  </dialog>;
}
