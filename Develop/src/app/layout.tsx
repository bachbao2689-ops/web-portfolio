import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { MotionPreference } from '@/components/MotionPreference';
import { LanguageProvider } from '@/components/LanguageContext';
import { JourneyProvider } from '@/components/JourneyContext';
import './globals.css';

const acuminPro = localFont({
  src: [
    { path: './fonts/Acumin-RPro.otf', weight: '400', style: 'normal' },
    { path: './fonts/Acumin-ItPro.otf', weight: '400', style: 'italic' },
    { path: './fonts/Acumin-BdPro.otf', weight: '700', style: 'normal' },
    { path: './fonts/Acumin-BdItPro.otf', weight: '700', style: 'italic' },
  ],
  variable: '--font-acumin',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: 'BART — Senior Art', template: '%s — BART' },
  description: 'Selected worlds, visual stories and Senior Art by BART. An interactive portfolio.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={acuminPro.variable} data-scroll-behavior="smooth">
      <body>
        <noscript>
          <style>{`[data-reveal], .hero-artwork, .hero-copy h1 { opacity: 1 !important; transform: none !important; }`}</style>
        </noscript>
        <LanguageProvider>
          <MotionPreference>
            <JourneyProvider>{children}</JourneyProvider>
          </MotionPreference>
        </LanguageProvider>
      </body>
    </html>
  );
}
