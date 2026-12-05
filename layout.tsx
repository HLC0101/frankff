import "./globals.css";
import { getL } from "@/lib/i18n";

export const metadata = { title: "Gatepass — QR Ticketing" };

export default async function Root({ children }: { children: React.ReactNode }) {
  const { lang } = await getL();
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;700&display=swap" /></head>
      <body>{children}</body>
    </html>
  );
}
