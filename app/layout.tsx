import type { Metadata } from "next";
import "./globals.css";
import { withBasePath } from '@/lib/base-path';

export const metadata: Metadata = {
  title: {
    default: "LearnLab Research Experimentation",
    template: "%s | LearnLab Research Experimentation",
  },
  description: "Voluntary Carnegie Mellon University digital learning research. Participation is uncompensated and no direct benefit is guaranteed.",
  robots: { index: true, follow: true },
  icons: {
    icon: [{ url: withBasePath('/brand/learnlab-favicon.png?v=20261104'), type: 'image/png', sizes: '512x512' }],
    shortcut: withBasePath('/brand/learnlab-favicon.png?v=20261104'),
    apple: withBasePath('/apple-icon.png?v=20261104'),
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
