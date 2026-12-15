import type { NextConfig } from "next";

const securityHeaders = [
  // No other site may show MindEase inside a frame, so nobody can trick people into clicking here.
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

// These addresses contain a private token or private records.
const privatePages = ["/session/:path*", "/referral/:path*", "/assessment/:path*", "/appointments/:path*", "/admin/:path*", "/therapist/:path*", "/client/:path*"];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      ...privatePages.map((source) => ({
        source,
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }],
      })),
    ];
  },
};

export default nextConfig;
