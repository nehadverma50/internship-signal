import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Internship Signal | Demo",
  description: "AI and machine-learning internship and part-time role discovery, evidence-checked resume tailoring, and application tracking.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
