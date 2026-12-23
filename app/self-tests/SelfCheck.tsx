"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandMark, BrandName } from "../components/Brand";
import { SITE_URL } from "../seo";
import ResultGate from "./ResultGate";
import { assessments } from "./assessments";

const scale = ["Rarely", "Sometimes", "Often", "Very often"];

const categories = [...new Set(assessments.map((assessment) => assessment.category))];

/** `checkId` is set on a check's own page. Without it, this is the overview, which opens the first check. */
export default function SelfCheck({ checkId, children }: { checkId?: string; children?: React.ReactNode }) {
  const router = useRouter();
  const [activeId, setActiveId] = useState(checkId ?? assessments[0].id);
  const [unlocked, setUnlocked] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number[]>>({});
  const panelRef = useRef<HTMLElement>(null);
  const active = assessments.find((assessment) => assessment.id === activeId) ?? assessments[0];
  const activeAnswers = answers[active.id] ?? Array(active.questions.length).fill(-1);
  const completed = activeAnswers.filter((answer) => answer >= 0).length;

  // People who already left their details see results straight away.
  useEffect(() => {
    let current = true;
    fetch("/api/leads", { cache: "no-store" })
      .then((response) => response.json())
      .then((body) => { if (current && body?.captured) setUnlocked(true); })
      .catch(() => {});
    return () => { current = false; };
  }, []);

  // Older links used /self-tests#check-name.
  useEffect(() => {
    if (checkId) return;
    const requestedId = window.location.hash.slice(1);
    if (assessments.some((assessment) => assessment.id === requestedId)) {
      const frame = window.requestAnimationFrame(() => {
        setActiveId(requestedId);
        if (window.matchMedia("(max-width: 820px)").matches) {
          window.setTimeout(() => panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
        }
      });
      return () => window.cancelAnimationFrame(frame);
    }
  }, [checkId]);

  const result = useMemo(() => {
    if (activeAnswers.some((answer) => answer < 0)) return null;
    const score = activeAnswers.reduce((sum, answer) => sum + answer, 0);
    const max = (active.questions.length * (scale.length - 1)) || 1;
    const percent = Math.round((score / max) * 100);
    const label = active.reflection ? "Your reflection" : percent < 42 ? "Needs attention" : percent < 72 ? "Mixed pattern" : "Currently stronger";
    const text = percent < 42 ? active.low : percent < 72 ? active.medium : active.high;
    return { percent, label, text };
  }, [active, activeAnswers]);

  function setAnswer(index: number, value: number) {
    setAnswers((current) => {
      const next = current[active.id] ? [...current[active.id]] : Array(active.questions.length).fill(-1);
      next[index] = value;
      return { ...current, [active.id]: next };
    });
  }

  function resetActive() {
    setAnswers((current) => ({ ...current, [active.id]: Array(active.questions.length).fill(-1) }));
  }

  return (
    <main className="test-page" id="main-content">
      <section className="test-hero">
        <nav className="site-nav" aria-label="Self-check navigation">
          <Link className="brand" href="/">
            <BrandMark />
            <span>
              <strong><BrandName /></strong>
              <small>Self-checks</small>
            </span>
          </Link>
          <div className="nav-links">
            <Link href="/">Home</Link>
            <Link href="/therapists">Therapists</Link>
            <Link href="/about">About</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/#contact">Contact</Link>
          </div>
        </nav>
        <div className="test-hero-layout">
          <div className="directory-copy">
            <span className="eyebrow">Private, informational self-checks</span>
            <h1>{checkId ? active.title : "Pause, notice a pattern, and find a useful next step."}</h1>
            <p>
              {checkId ? active.description : "Choose a quick check and answer five plain-language questions."}{" "}
              To see your result, you leave an email or WhatsApp number. Your answers are never sent to MindEase.
            </p>
            <div className="test-trust-row" aria-label="Self-check details">
              <span>About 2 minutes</span>
              <span>Answers stay on this device</span>
              <span>Not a diagnosis</span>
            </div>
          </div>
          <div className="test-hero-media">
            <Image
              src="https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=85&w=900&h=700"
              alt="A person taking a quiet reflective pause"
              width={900}
              height={700}
              priority
              unoptimized
            />
            <div><strong>{assessments.length} guided checks</strong><span>Choose the one that fits today.</span></div>
          </div>
        </div>
      </section>

      <section className="section test-layout">
        <aside className="test-picker-wrap" aria-label="Choose a self-check">
          <div className="test-picker-heading">
            <span>Choose a focus</span>
            <strong>What would you like to check?</strong>
          </div>
          <label className="test-select">
            <span>Self-check</span>
            <select onChange={(event) => router.push(`/self-tests/${event.target.value}#check`)} value={active.id}>
              {categories.map((category) => (
                <optgroup key={category} label={category}>
                  {assessments.filter((item) => item.category === category).map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          <div className="test-picker">
          {assessments.map((assessment) => (
            <Link
              aria-current={assessment.id === active.id ? "true" : undefined}
              className={assessment.id === active.id ? "active" : ""}
              href={`/self-tests/${assessment.id}#check`}
              key={assessment.id}
              prefetch={false}
            >
              <span className="picker-category">{assessment.category}</span>
              <strong>{assessment.title}</strong>
              <span className="picker-concept">{assessment.concept}</span>
            </Link>
          ))}
          </div>
        </aside>

        <article className="test-panel" id="check" ref={panelRef}>
          <div className="admin-panel-head">
            <div>
              <span>{active.category} / {active.concept}</span>
              <h2>{active.title}</h2>
            </div>
            <button disabled={completed === 0} onClick={resetActive} type="button">Reset</button>
          </div>
          <p>{active.description}</p>

          <div className="test-progress" aria-label={`${completed} of ${active.questions.length} answered`}>
            <div><span>Progress</span><strong>{completed} of {active.questions.length} answered</strong></div>
            <progress value={completed} max={active.questions.length} />
          </div>

          <div className="question-list">
            {active.questions.map((question, index) => (
              <div className="question-card" key={question}>
                <div className="question-copy"><span>{String(index + 1).padStart(2, "0")}</span><strong id={`${active.id}-question-${index}`}>{question}</strong></div>
                <div className="answer-row" role="group" aria-labelledby={`${active.id}-question-${index}`}>
                  {scale.map((label, value) => (
                    <button
                      className={activeAnswers[index] === value ? "selected" : ""}
                      key={label}
                      onClick={() => setAnswer(index, value)}
                      type="button"
                      aria-pressed={activeAnswers[index] === value}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className={`result-box ${result && unlocked ? "complete" : ""}`} aria-live="polite">
            {result && !unlocked ? (
              <ResultGate onUnlock={() => setUnlocked(true)} />
            ) : result ? (
              <>
                <span>{result.label}</span>
                {active.reflection ? null : <div className="score-lockup"><strong>{result.percent}</strong><small>/ 100</small></div>}
                <p>{result.text}</p>
                <div className="result-actions">
                  <Link href="/book">Book a session</Link>
                  <Link href={active.topic ? `/therapy/${active.topic}` : "/therapists"}>See therapists and fees</Link>
                  <button onClick={resetActive} type="button">Retake this check</button>
                </div>
              </>
            ) : (
              <>
                <span>Incomplete</span>
                <strong>Answer all five to see your result.</strong>
                <p>We then ask for your email or WhatsApp number and show your result here.</p>
              </>
            )}
          </div>
          {checkId ? (
            <a
              className="test-share"
              href={`https://wa.me/?text=${encodeURIComponent(`${active.title}: a short, private self-check from MindEase. ${SITE_URL}/self-tests/${active.id}?utm_source=whatsapp_share`)}`}
              rel="noreferrer"
              target="_blank"
            >
              Share this check on WhatsApp <small>Your answers are not included</small>
            </a>
          ) : null}
          <p className="test-disclaimer">
            These checks are conversation starters, not validated diagnostic screenings. MindEase is not an emergency service.
            If you or someone else may be in immediate danger, contact local emergency services or the nearest hospital emergency department.
          </p>
        </article>
      </section>
      {children}
      <footer className="simple-footer" aria-label="MindEase links">
        <strong>MindEase Online Clinic</strong>
        <nav>
          <Link href="/">Home</Link>
          <Link href="/therapists">Therapists</Link>
          <Link href="/about">About</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/#contact">Contact</Link>
          <Link href="/therapist/login">Therapist portal</Link>
        </nav>
      </footer>
    </main>
  );
}
