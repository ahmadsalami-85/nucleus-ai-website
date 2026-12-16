import type { Metadata } from "next";
import { LanguageProvider } from "./language";
import { title, description } from "@/lib/language";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-500.css";
import "./globals.css";

export const metadata: Metadata = { title, description };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>
        <LanguageProvider initial="de">{children}</LanguageProvider>
      </body>
    </html>
  );
}
