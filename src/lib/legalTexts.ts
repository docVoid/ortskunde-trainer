import { OPERATOR, operatorAddress, type LegalDocument } from "./legal";

const address = operatorAddress();

export const IMPRINT: LegalDocument = {
  title: "Impressum",
  lead: "Angaben gemäß § 5 DDG (Digitale-Dienste-Gesetz).",
  showUpdated: false,
  sections: [
    {
      id: "anbieter",
      title: "Anbieter",
      blocks: [{ kind: "address", lines: address }],
    },
    {
      id: "kontakt",
      title: "Kontakt",
      blocks: [
        { kind: "email" },
        { kind: "paragraph", text: `Kontaktformular: [pngrtz.com/contact](${OPERATOR.contactUrl})` },
      ],
    },
    {
      id: "angebot",
      title: "Über dieses Angebot",
      blocks: [
        {
          kind: "paragraph",
          text: `Der Ortskunde-Trainer ist eine kostenlose, nicht kommerzielle Lernhilfe für Ortskundeprüfungen. Er ist kein Angebot einer Feuerwehr, Stadt oder Behörde. Maßgeblich sind immer die Unterlagen der eigenen Ausbildung. Das Angebot gehört zu [${OPERATOR.homeLabel}](${OPERATOR.homeUrl}).`,
        },
      ],
    },
    {
      id: "haftung",
      title: "Haftung für Inhalte und Links",
      blocks: [
        {
          kind: "paragraph",
          text: "Die Inhalte dieses Angebots werden mit Sorgfalt erstellt. Für Richtigkeit, Vollständigkeit und Aktualität, insbesondere von automatisch berechneten Anfahrten, kann jedoch keine Gewähr übernommen werden.",
        },
        {
          kind: "paragraph",
          text: "Kataloge, die Nutzerinnen und Nutzer selbst anlegen, stammen von diesen. Wer einen Katalog anlegt, bestätigt, dass er die Inhalte veröffentlichen darf. Der Anbieter macht sich diese Inhalte nicht zu eigen und prüft sie nicht vorab. Öffentlich sichtbar wird ein Katalog erst nach Freigabe durch den Anbieter.",
        },
        {
          kind: "paragraph",
          text: "Wer auf einen Rechtsverstoß hinweisen möchte, erreicht den Anbieter unter den oben genannten Kontaktdaten. Betroffene Inhalte werden nach Prüfung unverzüglich gesperrt oder entfernt.",
        },
        {
          kind: "paragraph",
          text: "Für die Inhalte verlinkter externer Seiten sind ausschließlich deren Betreiber verantwortlich.",
        },
      ],
    },
    {
      id: "urheberrecht",
      title: "Urheberrecht",
      blocks: [
        {
          kind: "paragraph",
          text: "Die vom Anbieter erstellten Inhalte unterliegen dem deutschen Urheberrecht. Der Programmcode steht unter der MIT-Lizenz. Für Karten- und Geodaten gelten die Lizenzen der jeweiligen Quellen, die unter „Katalog und Einstellungen → Quellen und Lizenzen“ genannt sind.",
        },
      ],
    },
  ],
};

export const PRIVACY: LegalDocument = {
  title: "Datenschutzerklärung",
  lead: "Hier steht, welche personenbezogenen Daten beim Ortskunde-Trainer verarbeitet werden, wozu und auf welcher Rechtsgrundlage. Für die Website pngrtz.com gilt die dortige, eigene Datenschutzerklärung.",
  showUpdated: true,
  sections: [
    {
      id: "verantwortlicher",
      title: "Verantwortlicher",
      blocks: [
        { kind: "address", lines: address },
        { kind: "email" },
      ],
    },
    {
      id: "kurz",
      title: "Das Wichtigste in Kürze",
      blocks: [
        {
          kind: "list",
          items: [
            "Keine Registrierung und keine Benutzerkonten. Kataloge werden mit Codes freigeschaltet und bearbeitet.",
            "Kein Tracking, keine Webanalyse, keine Werbung, keine Einwilligungs-Cookies.",
            "Dein Lernstand, deine Prüfungen, Merkliste und Einstellungen bleiben auf deinem Gerät und werden nicht übertragen.",
            "Auf dem Server liegen nur Kataloge, die jemand selbst online angelegt hat, und technisch notwendige Daten für Codes und Anmeldungen.",
            "Schriftarten und die Offline-Karte kommen von unserem eigenen Server. Die Online-Karte lädt dein Browser direkt bei basemap.de (Bundesamt für Kartographie und Geodäsie).",
          ],
        },
      ],
    },
    {
      id: "hosting",
      title: "Aufruf der Website und Hosting (Vercel)",
      blocks: [
        {
          kind: "paragraph",
          text: "Die Website wird bei Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, USA, gehostet. Beim Aufruf verarbeitet Vercel technisch notwendige Zugriffsdaten: IP-Adresse, Datum und Uhrzeit, aufgerufene Adresse, übertragene Datenmenge, Statuscode, Browser- und Betriebssysteminformationen und die zuvor besuchte Seite. Das dient dazu, die Seiten auszuliefern und Stabilität und Sicherheit zu gewährleisten, etwa zur Abwehr von Angriffen.",
        },
        {
          kind: "paragraph",
          text: "Rechtsgrundlage ist das berechtigte Interesse an einem sicheren und funktionierenden Angebot (Art. 6 Abs. 1 Satz 1 lit. f DSGVO). Datenschutzhinweise des Anbieters: [vercel.com/legal/privacy-policy](https://vercel.com/legal/privacy-policy).",
        },
      ],
    },
    {
      id: "datenbank",
      title: "Online-Kataloge und Datenbank (Neon)",
      blocks: [
        {
          kind: "paragraph",
          text: "Wer einen Katalog online anlegt, speichert ihn in einer Postgres-Datenbank des Dienstleisters Neon, LLC, einem Unternehmen der Databricks, Inc., 160 Spear Street, Suite 1300, San Francisco, CA 94105, USA. Vertragspartner für den Dienst ist Databricks, Inc. Die Datenbank liegt in einem Rechenzentrum in Frankfurt am Main. Gespeichert werden:",
        },
        {
          kind: "list",
          items: [
            "der Katalog selbst mit Name, Region, Herausgeber und allen Einträgen und Anfahrten, auch in früheren Versionen, sowie Zeitpunkte von Anlage, Änderung und Bestätigung der Rechte,",
            "Mitglieder-Code und Bearbeiter-Code, aber nur als nicht umkehrbarer Hashwert,",
            "laufende Anmeldungen von Bearbeitenden und vom Administrator als Hashwert des Anmeldeschlüssels mit Ablaufzeit,",
            "fehlgeschlagene Code- und Anmeldeversuche, um das Durchprobieren von Codes zu verhindern. Dafür wird statt deiner IP-Adresse nur ein daraus berechneter, gekürzter Prüfwert (HMAC) gespeichert, zusammen mit Anzahl und Zeitpunkt der Versuche.",
          ],
        },
        {
          kind: "paragraph",
          text: "Rechtsgrundlage ist die Bereitstellung der von dir genutzten Funktion (Art. 6 Abs. 1 Satz 1 lit. b DSGVO), für den Schutz vor Missbrauch das berechtigte Interesse an einem sicheren Angebot (lit. f). Neon wird als technischer Dienstleister für den Betrieb der Datenbank eingesetzt. Die Nutzung richtet sich nach den Vertragsbedingungen von Databricks. Datenschutzhinweise des Anbieters: [databricks.com/legal/privacynotice](https://www.databricks.com/legal/privacynotice).",
        },
      ],
    },
    {
      id: "karte",
      title: "Online-Karte (basemap.de)",
      blocks: [
        {
          kind: "paragraph",
          text: "Bei bestehender Verbindung lädt dein Browser Kartenstil, Kacheln, Symbole und Schriften der Karte direkt von basemap.de Web Vektor (Server sgx.geodatenzentrum.de) des Bundesamts für Kartographie und Geodäsie (BKG), Richard-Strauss-Allee 11, 60598 Frankfurt am Main. Dabei erhält das BKG deine IP-Adresse und die technischen Angaben deines Browsers. Ohne Verbindung oder wenn basemap.de nicht erreichbar ist, nutzt die App einen auf dem Gerät gespeicherten Offline-Kartenausschnitt, sofern einer vorhanden ist.",
        },
        {
          kind: "paragraph",
          text: "Rechtsgrundlage ist das berechtigte Interesse an einer aktuellen, frei nutzbaren Karte aus amtlichen Daten (Art. 6 Abs. 1 Satz 1 lit. f DSGVO). Datenschutzhinweise des BKG: [bkg.bund.de](https://www.bkg.bund.de).",
        },
      ],
    },
    {
      id: "speicher",
      title: "Speicher auf deinem Gerät und Cookies",
      blocks: [
        {
          kind: "paragraph",
          text: "Damit die App offline funktioniert, nutzt sie den Speicher deines Browsers. Diese Daten werden nicht an uns übertragen, außer du legst selbst einen Katalog online an oder änderst ihn.",
        },
        {
          kind: "list",
          items: [
            "IndexedDB „ortskunde-trainer-data“: deine Kataloge und abonnierten Kataloge mit Freischalt-Nachweis, Lernstand der Karteikarten, Merkliste, Prüfungsverlauf, Einstellungen und Entwürfe aus dem Editor.",
            "Lokaler Speicher (localStorage): „theme“ für das gewählte Design und „ortskunde-exam“ für eine laufende Prüfung.",
            "Service Worker und Cache Storage: die Dateien der App und, wenn du sie speicherst, die Offline-Karte.",
            "Cookies: nur nach dem Anlegen eines Katalogs oder einer Anmeldung als Bearbeiter oder Administrator ein Sitzungs-Cookie („__Host-editor-session“ bzw. „__Host-admin-session“, HttpOnly, nur für diese Website). Es läuft nach 12 bzw. 8 Stunden ab oder beim Abmelden.",
          ],
        },
        {
          kind: "paragraph",
          text: "Speichern und Auslesen dieser Daten ist für den von dir gewünschten Dienst unbedingt erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG). Eine Einwilligung ist daher nicht nötig. Du kannst alles jederzeit über die Einstellungen deines Browsers löschen. Lernstand und Kataloge auf dem Gerät gehen dabei verloren.",
        },
      ],
    },
    {
      id: "dauer",
      title: "Speicherdauer",
      blocks: [
        {
          kind: "list",
          items: [
            "Kataloge bleiben gespeichert, bis sie gelöscht werden. Von früheren Versionen werden nur die letzten zehn aufbewahrt.",
            "Anmeldungen enden nach 12 Stunden (Bearbeitende) bzw. 8 Stunden (Administrator) oder beim Abmelden.",
            "Einträge zu fehlgeschlagenen Versuchen werden gelöscht, sobald Zeitfenster und Sperre abgelaufen sind, in der Regel nach einem Tag.",
            "Zugriffsdaten bei Vercel und basemap.de bewahren die Anbieter nur so lange auf, wie es für Betrieb und Sicherheit nötig ist. Die Fristen legen sie selbst fest.",
          ],
        },
      ],
    },
    {
      id: "drittland",
      title: "Datenübermittlung in Drittländer",
      blocks: [
        {
          kind: "paragraph",
          text: "Vercel und Neon (Databricks) haben ihren Sitz in den USA. Eine Übermittlung erfolgt auf Grundlage des Angemessenheitsbeschlusses der EU-Kommission zum EU-US Data Privacy Framework vom 10. Juli 2023 ([dataprivacyframework.gov](https://www.dataprivacyframework.gov/)). Databricks, Inc. und Neon, LLC sind danach zertifiziert. Für Vercel gilt das, soweit Vercel dort zertifiziert ist. Ergänzend vereinbart Vercel mit seinen Kunden Standardvertragsklauseln (Art. 46 DSGVO).",
        },
      ],
    },
    {
      id: "sicherheit",
      title: "Sicherheit",
      blocks: [
        {
          kind: "paragraph",
          text: "Die Verbindung ist per HTTPS verschlüsselt. Codes und Anmeldeschlüssel werden nur als Hashwert gespeichert, Fehlversuche werden begrenzt.",
        },
      ],
    },
    {
      id: "rechte",
      title: "Deine Rechte",
      blocks: [
        { kind: "paragraph", text: "Du hast nach der DSGVO folgende Rechte (Art. 15 bis 21 und 77):" },
        {
          kind: "list",
          items: [
            "Auskunft über die zu dir verarbeiteten Daten und eine Kopie davon",
            "Berichtigung unrichtiger und Vervollständigung unvollständiger Daten",
            "Löschung und Einschränkung der Verarbeitung",
            "Datenübertragbarkeit",
            "Widerspruch gegen Verarbeitungen auf Grundlage von Art. 6 Abs. 1 lit. f DSGVO aus Gründen, die sich aus deiner besonderen Situation ergeben",
            "Beschwerde bei einer Aufsichtsbehörde",
          ],
        },
        {
          kind: "paragraph",
          text: `Dafür genügt eine E-Mail an die oben unter „Verantwortlicher“ genannte Adresse. Zuständige Aufsichtsbehörde ist der Landesbeauftragte für den Datenschutz und die Informationsfreiheit Baden-Württemberg ([baden-wuerttemberg.datenschutz.de](https://www.baden-wuerttemberg.datenschutz.de/)). Du kannst dich auch an die Behörde an deinem Wohn- oder Arbeitsort wenden.`,
        },
        {
          kind: "paragraph",
          text: "Die Bereitstellung deiner Daten ist weder gesetzlich noch vertraglich vorgeschrieben. Eine automatisierte Entscheidungsfindung einschließlich Profiling findet nicht statt.",
        },
      ],
    },
    {
      id: "aenderungen",
      title: "Änderungen",
      blocks: [
        {
          kind: "paragraph",
          text: "Wenn sich die App oder die Rechtslage ändert, passen wir diese Erklärung an. Es gilt die jeweils hier veröffentlichte Fassung.",
        },
      ],
    },
  ],
};
