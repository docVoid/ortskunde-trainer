import Link from "next/link";

const LINK_CLASS = "underline underline-offset-2 hover:text-ink";

export function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-rule pt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-[14px] text-muted">
      <span>
        Programmiert mit{" "}
        <span role="img" aria-label="Liebe">
          ❤️
        </span>{" "}
        von{" "}
        <a href="https://github.com/docVoid/" className={LINK_CLASS} target="_blank" rel="noopener noreferrer">
          void
        </a>
      </span>
      <nav aria-label="Rechtliches" className="flex gap-4">
        <Link href="/impressum/" className={LINK_CLASS}>
          Impressum
        </Link>
        <Link href="/datenschutz/" className={LINK_CLASS}>
          Datenschutz
        </Link>
      </nav>
    </footer>
  );
}
