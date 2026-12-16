import type { Metadata } from "next";
import { cookies } from "next/headers";
import { LanguageProvider } from "./language";
import { translator, languageCookie, title, description } from "@/lib/language";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-500.css";
import "./globals.css";

async function preferredLanguage() {
  return (await cookies()).get(languageCookie)?.value === "en" ? "en" : "de";
}
export async function generateMetadata(): Promise<Metadata> {
  const t = translator(await preferredLanguage());
  return { title: t(title), description: t(description) };
}
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const language = await preferredLanguage();
  return (
    <html lang={language}>
      <body>
        <LanguageProvider initial={language}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
