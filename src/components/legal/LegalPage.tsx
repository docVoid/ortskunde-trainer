import Link from "next/link";
import { formatDate } from "@/lib/dateFormat";
import { isExternalHref, LEGAL_UPDATED, parseInline, type LegalBlock, type LegalDocument } from "@/lib/legal";
import { OperatorEmail } from "./OperatorEmail";

const LINK_CLASS = "underline underline-offset-2 hover:text-accent";
const MIN_SECTIONS_FOR_CONTENTS = 6;

function RichText({ text }: { text: string }) {
  return parseInline(text).map((part, index) => {
    if (!part.href) return <span key={index}>{part.text}</span>;
    if (!isExternalHref(part.href))
      return (
        <Link key={index} href={part.href} className={LINK_CLASS}>
          {part.text}
        </Link>
      );
    return (
      <a key={index} href={part.href} className={LINK_CLASS} target="_blank" rel="noopener noreferrer">
        {part.text}
      </a>
    );
  });
}

function Block({ block }: { block: LegalBlock }) {
  switch (block.kind) {
    case "paragraph":
      return (
        <p>
          <RichText text={block.text} />
        </p>
      );
    case "list":
      return (
        <ul className="list-disc pl-5 space-y-1.5">
          {block.items.map((item) => (
            <li key={item}>
              <RichText text={item} />
            </li>
          ))}
        </ul>
      );
    case "email":
      return <OperatorEmail linkClassName={LINK_CLASS} />;
    case "address":
      return (
        <address className="not-italic font-medium">
          {block.lines.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </address>
      );
  }
}

function Contents({ content }: { content: LegalDocument }) {
  return (
    <nav aria-label="Inhalt" className="mt-5 border-l-4 border-rule pl-3">
      <ol className="list-decimal pl-5 space-y-1 text-[15px]">
        {content.sections.map((section) => (
          <li key={section.id}>
            <a href={`#${section.id}`} className={LINK_CLASS}>
              {section.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function LegalPage({ content }: { content: LegalDocument }) {
  return (
    <article>
      <h1 className="heading text-3xl">{content.title}</h1>
      <p className="mt-1 text-muted">{content.lead}</p>
      {content.showUpdated && <p className="mt-1 text-[15px] text-muted">Stand: {formatDate(LEGAL_UPDATED)}</p>}
      {content.sections.length >= MIN_SECTIONS_FOR_CONTENTS && <Contents content={content} />}

      {content.sections.map((section) => (
        <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`} className="mt-7 scroll-mt-16">
          <h2 id={`${section.id}-title`} className="heading text-xl border-b border-rule pb-1">
            {section.title}
          </h2>
          <div className="mt-2 space-y-3 text-[16px]">
            {section.blocks.map((block, index) => (
              <Block key={index} block={block} />
            ))}
          </div>
        </section>
      ))}
    </article>
  );
}
