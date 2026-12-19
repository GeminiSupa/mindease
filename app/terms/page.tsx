import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "../components/SiteChrome";

export const metadata: Metadata = { title: "Terms and Clinical Safety", description: "Important terms, self-check limitations, emergencies, payments, and clinical safety information.", alternates: { canonical: "/terms" } };

export default function TermsPage() {
  return <div className="site-page"><SiteHeader /><main className="site-main is-narrow policy-text" id="main-content">
    <header className="page-intro"><p className="page-kicker">Effective 4 November 2026</p><h1>Terms and clinical safety</h1></header>
    <section><h2>Not an emergency service</h2><p>MindEase does not provide emergency response. If someone may be in immediate danger, contact local emergency services or go to the nearest hospital emergency department.</p></section>
    <section><h2>Self-checks</h2><p>Website self-checks are informational conversation starters. They are not diagnoses, clinical assessments, or substitutes for evaluation by a qualified professional. Public self-check answers remain on the visitor’s device and are not added to marketing lead records.</p></section>
    <section><h2>Therapist matching</h2><p>Matching considers information such as focus area, language, fee, format, and availability. Clients remain responsible for deciding whether a clinician is suitable and should ask about credentials, scope of practice, confidentiality, and emergency arrangements.</p></section>
    <section><h2>Clinical records and assessments</h2><p>Clinical tools are intended for qualified professionals. Screening scores support—not replace—clinical judgment. Risk flags require prompt human review and must not be treated as automated diagnosis or emergency monitoring.</p></section>
    <section><h2>Payments</h2><p>Send payment only after the therapist and appointment time are confirmed and approved instructions are provided. Never share a PIN, password, or one-time code with MindEase staff.</p></section>
    <section><h2>Availability and jurisdiction</h2><p>Services, professional requirements, privacy rules, and record obligations vary by clinician and jurisdiction. MindEase may update these terms as the service and applicable requirements develop.</p></section>
  </main><SiteFooter /></div>;
}
