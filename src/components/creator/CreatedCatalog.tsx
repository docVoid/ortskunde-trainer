"use client";

import { Feedback } from "@/components/Controls";
import { AccessCodes } from "@/components/catalogs/AccessCodes";
import type { CreatedCatalogResponse } from "@/lib/catalogApiTypes";

export function CreatedCatalog({ created }: { created: CreatedCatalogResponse }) {
  return (
    <div>
      <Feedback kind="correct">Der Katalog ist online bereitgestellt. Er ist privat, bis du die Veröffentlichung beantragst und sie freigegeben wird.</Feedback>
      <AccessCodes codes={created} />
      <p className="mt-3 text-[15px]">
        Mitglieder schalten den Katalog mit Kennung und Mitglieder-Code frei. Den Bearbeiter-Code braucht, wer den Katalog
        ändert. Geht er verloren, kann ihn nur der Betreiber nach Rückfrage neu setzen.
      </p>
    </div>
  );
}
