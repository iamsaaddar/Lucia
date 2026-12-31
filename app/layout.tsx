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
    'True 1024×1024 transparent-layer HTML5 Canvas wardrobe compositor for Lucia with aligned slot stacking, tuck and hair conflict rules, custom PNG uploads, Save/Load JSON presets, Randomize, and offscreen transparent PNG export.',
  openGraph: {
    title: 'Lucia Studio',
    description:
      'True 1024×1024 transparent-layer HTML5 Canvas wardrobe compositor for Lucia with aligned slot stacking, tuck and hair conflict rules, custom PNG uploads, Save/Load JSON presets, Randomize, and offscreen transparent PNG export.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Lucia Studio',
    description:
      'True 1024×1024 transparent-layer HTML5 Canvas wardrobe compositor for Lucia with aligned slot stacking, tuck and hair conflict rules, custom PNG uploads, Save/Load JSON presets, Randomize, and offscreen transparent PNG export.',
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
        className="bg-[#E8E6E1] text-[#141416] font-sans antialiased overflow-hidden selection:bg-[#141416]/15 selection:text-[#141416]"
      >
        {children}
      </body>
    </html>
  );
}
