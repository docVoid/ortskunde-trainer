import type { Metadata, Viewport } from "next";
import "@fontsource/barlow/400.css";
import "@fontsource/barlow/500.css";
import "@fontsource/barlow/600.css";
import "@fontsource/barlow-condensed/500.css";
import "@fontsource/barlow-condensed/600.css";
import "maplibre-gl/dist/maplibre-gl.css";
import "./globals.css";
import { preconnect } from "react-dom";
import { BASEMAP_ORIGIN } from "@/lib/mapStyle";
import { AppDataProvider } from "@/components/AppData";
import { AppShell } from "@/components/AppShell";
import { CatalogProvider } from "@/components/catalogs/CatalogProvider";
import { InstallPromptListener } from "@/components/InstallPromptListener";
import { RegisterServiceWorker } from "@/components/RegisterServiceWorker";

export const metadata: Metadata = {
  title: "Ortskunde-Trainer",
  description: "Lernhilfe für Ortskundeprüfungen. Funktioniert offline, Daten bleiben auf dem Gerät.",
  applicationName: "Ortskunde-Trainer",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Ortskunde", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  icons: {
    icon: [{ url: "/icons/favicon-48.png", sizes: "48x48", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f3ec" },
    { media: "(prefers-color-scheme: dark)", color: "#161513" },
  ],
};

const themeScript = `try{var t=localStorage.getItem("theme")||"system";var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=d?"dark":"light"}catch(e){}`;

const unregisterOldServiceWorkersInDev = `if("serviceWorker"in navigator){navigator.serviceWorker.getRegistrations().then(function(r){if(!r.length)return;Promise.all(r.map(function(a){return a.unregister()})).then(function(){return caches.keys()}).then(function(k){return Promise.all(k.filter(function(n){return n.indexOf("app-")===0}).map(function(n){return caches.delete(n)}))}).then(function(){if(navigator.serviceWorker.controller)location.reload()})})}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  preconnect(BASEMAP_ORIGIN, { crossOrigin: "anonymous" });
  return (
    <html lang="de" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {process.env.NODE_ENV !== "production" && <script dangerouslySetInnerHTML={{ __html: unregisterOldServiceWorkersInDev }} />}
      </head>
      <body>
        <CatalogProvider>
          <AppDataProvider>
            <AppShell>{children}</AppShell>
            <RegisterServiceWorker />
            <InstallPromptListener />
          </AppDataProvider>
        </CatalogProvider>
      </body>
    </html>
  );
}
