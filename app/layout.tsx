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
    'High-clarity character fitting studio featuring Lucia in her default black bra and underwear base layer with selectable tops, side menu controls, zoom inspection, and base comparison.',
  openGraph: {
    title: 'Lucia Studio',
    description:
      'High-clarity character fitting studio featuring Lucia in her default black bra and underwear base layer with selectable tops, side menu controls, zoom inspection, and base comparison.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Lucia Studio',
    description:
      'High-clarity character fitting studio featuring Lucia in her default black bra and underwear base layer with selectable tops, side menu controls, zoom inspection, and base comparison.',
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
        className="bg-[#F0EBE1] text-[#141416] font-sans antialiased overflow-hidden selection:bg-[#141416]/15 selection:text-[#141416]"
      >
        {children}
      </body>
    </html>
  );
}
