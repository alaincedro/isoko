import './globals.css';
import type { Metadata, Viewport } from 'next';
import { getLang } from '@/lib/i18n';
export const metadata: Metadata = { title: 'IsokoX – Buy, sell and rent across Rwanda', description: 'Stays, verified homes, land and vehicles, and products from verified businesses across Rwanda.' };
/** Phone browsers paint their bar white, so it runs on into the white header. */
export const viewport: Viewport = { themeColor: '#ffffff' };
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // The page language follows the visitor's choice, so screen readers read Kinyarwanda in Kinyarwanda (WCAG 3.1.1).
  const lang = await getLang();
  return (
    <html lang={lang}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
