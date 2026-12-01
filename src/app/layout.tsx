import './globals.css';
import type { Metadata, Viewport } from 'next';
export const metadata: Metadata = { title: 'IsokoX – Buy, sell and rent across Rwanda', description: 'Stays, verified homes, land and vehicles, and products from verified businesses across Rwanda.' };
/** Phone browsers paint their bar in the brand red, so it runs on into the red header. */
export const viewport: Viewport = { themeColor: '#D9103F' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
