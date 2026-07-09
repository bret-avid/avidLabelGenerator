import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Avid Box Label Engine",
  description: "Generate printable box labels",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-neutral-50">{children}</body>
    </html>
  );
}
