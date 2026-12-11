import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  POLICY_BODY,
  POLICY_HEADING,
  POLICY_LINK,
  PolicyPage,
  TranslationNote,
} from "@/components/policy-page";
import { BrandSentence } from "@/components/wordmark";
import { fill, getDictionary, isLocale } from "@/lib/i18n";
import { privacyHref, termsHref } from "@/lib/links";
import { breadcrumbSchema, policyMetadata } from "@/lib/seo";
import { CONTACT_EMAIL } from "@/lib/site";

/**
 * 이용약관 — 게시판(2026-12-11)을 열며 만들었다. 게시판 로그인 창이 이 문서와 처리방침에
 * 동의한 것으로 본다고 말한다. 게시판은 한국어 화면만 있지만, 정책 문서는 세 언어로 둔다
 * (처리방침과 같다 — 원문은 한국어).
 */
export async function generateMetadata({ params }: PageProps<"/[lang]/terms">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return policyMetadata(lang, "terms");
}

export default async function Page({ params }: PageProps<"/[lang]/terms">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const dict = getDictionary(lang);
  const terms = dict.terms;

  return (
    <PolicyPage title={terms.title} schema={breadcrumbSchema(lang, { name: terms.title, path: termsHref(lang) })}>
      <p className={POLICY_BODY}>
        <BrandSentence text={terms.intro} />
      </p>

      {terms.sections.map((section) => (
        <section key={section.heading}>
          <h2 className={POLICY_HEADING}>{section.heading}</h2>
          {section.body.map((paragraph) => (
            <p key={paragraph} className={POLICY_BODY}>
              {paragraph}
            </p>
          ))}
        </section>
      ))}

      <p className={POLICY_BODY}>
        <Link href={privacyHref(lang)} className={POLICY_LINK}>
          {dict.privacy.title}
        </Link>
      </p>

      <h2 className={POLICY_HEADING}>{terms.contactHeading}</h2>
      <p className={`font-lat ${POLICY_BODY}`}>{CONTACT_EMAIL}</p>

      <p className="mt-8 text-xs text-muted-foreground">{fill(terms.effective, { date: terms.effectiveDate })}</p>

      <TranslationNote note={terms.translationNote} className="mt-2" />
    </PolicyPage>
  );
}
