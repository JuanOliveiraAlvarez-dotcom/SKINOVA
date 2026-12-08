"use client";

// Long legal texts are written in both languages here rather than in the dictionary.
import Link from "next/link";
import { useLang } from "@/components/i18n";
import { CONTACT_EMAIL } from "@/lib/site";

export type LegalSection = { h: string; p: (string | string[])[] };
export type LegalText = { title: string; intro: string; sections: LegalSection[] };

export function LegalDoc({ es, en, updated }: { es: LegalText; en: LegalText; updated: { es: string; en: string } }) {
  const { lang } = useLang();
  const doc = lang === "es" ? es : en;
  const contact = CONTACT_EMAIL
    ? <a href={`mailto:${CONTACT_EMAIL}`} className="text-[#e8ad3e] hover:underline">{CONTACT_EMAIL}</a>
    : <Link href="/account" className="text-[#e8ad3e] hover:underline">{lang === "es" ? "la página de tu cuenta" : "your account page"}</Link>;
  return (
    <article className="mx-auto max-w-3xl">
      <p className="text-xs font-black uppercase tracking-[.2em] text-[#e8ad3e]">{lang === "es" ? "Legal" : "Legal"}</p>
      <h1 className="display text-4xl font-black md:text-5xl">{doc.title}</h1>
      <p className="mt-1 text-sm text-white/40">{lang === "es" ? "Última actualización: " : "Last updated: "}{updated[lang]}</p>
      <p className="mt-5 text-lg text-white/70">{doc.intro}</p>
      <div className="mt-8 space-y-7">
        {doc.sections.map((s, i) => (
          <section key={s.h} className="rounded-2xl border border-white/[.07] bg-[#13151d] p-5 md:p-6">
            <h2 className="mb-3 text-lg font-black"><span className="mr-2 text-[#e8ad3e]">{String(i + 1).padStart(2, "0")}</span>{s.h}</h2>
            <div className="space-y-3 text-[15px] leading-relaxed text-white/65">
              {s.p.map((para, j) => Array.isArray(para)
                ? <ul key={j} className="list-disc space-y-1 pl-5">{para.map((li) => <li key={li}>{li}</li>)}</ul>
                : <p key={j}>{para.includes("{contact}") ? <>{para.split("{contact}")[0]}{contact}{para.split("{contact}")[1]}</> : para}</p>)}
            </div>
          </section>
        ))}
      </div>
    </article>
  );
}
