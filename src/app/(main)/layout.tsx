import { Suspense } from "react";

// Route group layout — wraps map page in Suspense for useSearchParams
export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <Suspense fallback={<div />}>{children}</Suspense>;
}
