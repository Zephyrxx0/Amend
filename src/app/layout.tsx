import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Amend",
  description: "Civic issue reporting and tracking",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
