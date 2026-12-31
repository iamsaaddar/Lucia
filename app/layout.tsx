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
    'Interactive 3D character wardrobe simulator inspired by Vice City golden-hour style, featuring a sculpted rotatable model, swappable outfits, fabric customization, and AI-generated looks.',
  openGraph: {
    title: 'Lucia Studio',
    description:
      'Interactive 3D character wardrobe simulator inspired by Vice City golden-hour style, featuring a sculpted rotatable model, swappable outfits, fabric customization, and AI-generated looks.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Lucia Studio',
    description:
      'Interactive 3D character wardrobe simulator inspired by Vice City golden-hour style, featuring a sculpted rotatable model, swappable outfits, fabric customization, and AI-generated looks.',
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
        className="bg-[#181215] text-[#FAF4F0] font-sans antialiased overflow-hidden selection:bg-[#E8785A]/30 selection:text-[#FAF4F0]"
      >
        {children}
      </body>
    </html>
  );
}
