import type { Metadata } from 'next';
import { Outfit, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-outfit',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Lucia Studio',
  description:
    'Interactive GTA key-art wardrobe simulator featuring your locked Lucia character across six pixel-aligned outfits, four base turnaround angles, split compare slider, studio moods, and an AI Stylist.',
  openGraph: {
    title: 'Lucia Studio',
    description:
      'Interactive GTA key-art wardrobe simulator featuring your locked Lucia character across six pixel-aligned outfits, four base turnaround angles, split compare slider, studio moods, and an AI Stylist.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Lucia Studio',
    description:
      'Interactive GTA key-art wardrobe simulator featuring your locked Lucia character across six pixel-aligned outfits, four base turnaround angles, split compare slider, studio moods, and an AI Stylist.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${outfit.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-[#F3ECE4] text-[#1C1618] font-sans antialiased overflow-hidden selection:bg-[#D96B4B]/25 selection:text-[#1C1618]"
      >
        {children}
      </body>
    </html>
  );
}
