"use client";

import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className={`${inter.className} bg-stone-50 text-stone-950 antialiased`}>
        <div className="grid h-screen w-screen place-items-center">
          <div className="text-center max-w-md px-6">
            <h1 className="text-lg font-semibold text-stone-900 mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-stone-500 mb-4">
              An unexpected error occurred. Please refresh the page to continue.
            </p>
            <button
              onClick={reset}
              className="text-sm text-amber-600 underline underline-offset-2 hover:text-amber-700"
            >
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
