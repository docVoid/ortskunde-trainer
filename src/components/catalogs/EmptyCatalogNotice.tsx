import Link from "next/link";

export function EmptyCatalogNotice({ className = "" }: { className?: string }) {
  return (
    <p className={`border-l-4 border-warn pl-3 text-[15px] ${className}`}>
      Dieser Katalog enthält noch keine Einträge. Einträge werden im Bearbeiten-Bereich angelegt, einen anderen Katalog wählst du
      unter{" "}
      <Link href="/katalog/" className="underline underline-offset-2">
        Katalog und Einstellungen
      </Link>
      .
    </p>
  );
}
