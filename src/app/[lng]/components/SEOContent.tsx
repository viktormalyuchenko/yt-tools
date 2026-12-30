import { ArrowUpRight, Plus } from "lucide-react";
import type { Copy } from "../../i18n/translations";

export const privacyUrl = "https://www.youtube.com/account_privacy";

export default function SEOContent({ t }: { t: Copy }) {
  return <>
    <section className="steps" id="how">
      <h2>{t.how}</h2>
      <div>
        {[t.one, t.two, t.three].map((title, i) => <article key={title}>
          <span>0{i+1}</span>
          <h3>{title}</h3>
          <p>{[t.privacyHelp, t.twoHelp, t.threeHelp][i]}</p>
          {i === 0 && <a href={privacyUrl} target="_blank" rel="noreferrer">{t.privacy}<ArrowUpRight size={17}/></a>}
        </article>)}
      </div>
    </section>
    <section className="faq">
      <h2>{t.faq}</h2>
      {[t.q1,t.q2,t.q3,t.q4].map((title,i) =>
        <details key={title}><summary>{title}<Plus /></summary>
          <p>{[t.a1,t.a2,t.a3,t.a4][i]}</p></details>)}
    </section>
  </>;
}
