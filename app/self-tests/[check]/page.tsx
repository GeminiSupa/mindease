import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { inSentence, topics } from "../../therapy/topics";
import SelfCheck from "../SelfCheck";
import { assessments } from "../assessments";

type Props = { params: Promise<{ check: string }> };

const find = (id: string) => assessments.find((item) => item.id === id);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const check = find((await params).check);
  if (!check) return { title: "Page not found", robots: { index: false } };
  const title = `${check.title}: Free Online Self-Test`;
  const url = `/self-tests/${check.id}`;
  return {
    title, description: check.description, alternates: { canonical: url },
    openGraph: { title: `${title} | MindEase`, description: check.description, url, images: [{ url: "/og.png", alt: "MindEase self-checks" }] },
  };
}

export default async function CheckPage({ params }: Props) {
  const check = find((await params).check);
  if (!check) notFound();
  const topic = topics.find((item) => item.slug === check.topic);
  const related = assessments.filter((item) => item.id !== check.id && (item.category === check.category || (check.topic && item.topic === check.topic))).slice(0, 4);

  return (
    <SelfCheck checkId={check.id} key={check.id}>
      <section className="section test-more">
        <h2>{topic ? `Getting help with ${inSentence(topic)}` : "Talking to someone about it"}</h2>
        <p>{topic ? topic.intro : "You do not need a diagnosis or the right words to start. A therapist can help you make sense of what you noticed and decide what to do next."}</p>
        <p>
          {topic ? <>Read <Link href={`/therapy/${topic.slug}`}>how therapy can help and who works with this</Link>, or </> : <>Compare <Link href="/therapists">therapists by focus, language and fee</Link>, or </>}
          <Link href="/book">book an online session</Link>. A coordinator confirms the therapist, time and fee before you pay.
        </p>
        {related.length ? <><h2>Related self-checks</h2><ul>{related.map((item) => <li key={item.id}><Link href={`/self-tests/${item.id}`}>{item.title}</Link></li>)}</ul></> : null}
      </section>
    </SelfCheck>
  );
}
