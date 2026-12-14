import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Client portal sign in",
  robots: { index: false, follow: false, noarchive: true },
};

export default function ClientLoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
