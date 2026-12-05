const OSM_COPYRIGHT_URL = "https://www.openstreetmap.org/copyright";

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a className="underline" href={href} target="_blank" rel="noopener">
      {children}
    </a>
  );
}

export function SourcesAndLicenses() {
  return (
    <ul className="mt-1 text-[15px] space-y-1.5 list-disc pl-5">
      <li>
        Online-Karte: basemap.de Web Vektor, © GeoBasis-DE / <ExternalLink href="https://www.bkg.bund.de">BKG</ExternalLink> (
        {new Date().getFullYear()}), <ExternalLink href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</ExternalLink>.
        Darstellung verändert: Beschriftungen werden für Übungen ausgeblendet, Ziele hervorgehoben.
      </li>
      <li>
        Straßenverläufe und Routing-Vorschläge: © <ExternalLink href={OSM_COPYRIGHT_URL}>OpenStreetMap-Mitwirkende</ExternalLink>,
        ODbL. Routen berechnet mit OSRM, gegengeprüft mit Valhalla.
      </li>
      <li>
        Offline-Karte: © <ExternalLink href={OSM_COPYRIGHT_URL}>OpenStreetMap-Mitwirkende</ExternalLink>, ODbL, aufbereitet mit{" "}
        <ExternalLink href="https://protomaps.com">Protomaps</ExternalLink>. Schriften Noto Sans (SIL Open Font License).
      </li>
      <li>Schriften: Barlow und Barlow Condensed, SIL Open Font License.</li>
      <li>Programmcode: MIT-Lizenz.</li>
    </ul>
  );
}
