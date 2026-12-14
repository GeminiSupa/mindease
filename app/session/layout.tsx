import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Your private session",
  robots: { index: false, follow: false, noarchive: true },
  referrer: "no-referrer",
};

export default function SessionLayout({ children }: { children: React.ReactNode }) {
  return children;
}
