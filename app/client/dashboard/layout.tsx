import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "My MindEase",
  robots: { index: false, follow: false, noarchive: true },
};

export default function ClientDashboardLayout({ children }: { children: React.ReactNode }) {
  return children;
}
