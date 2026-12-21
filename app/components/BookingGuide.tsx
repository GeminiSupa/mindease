import Link from "next/link";
import { SiteFooter, SiteHeader } from "./SiteChrome";
import { AbroadTherapists } from "../abroad/Sections";
import { acceptsClients, getApprovedTherapists } from "../therapist-data";
import { cleanLanguages } from "../therapist-format";

export default async function BookingGuide({ urdu = false }: { urdu?: boolean }) {
  const therapists = (await getApprovedTherapists()).filter(person =>
    acceptsClients(person) && (!urdu || cleanLanguages(person.languages).some(language => language.toLowerCase() === "urdu"))
  ).slice(0, 6);
  return <div className="site-page">
    <SiteHeader />
    <main className="site-main" id="main-content">
      <header className="page-intro">
        <h1>{urdu ? "Find an Urdu-speaking therapist online" : "Online therapy in Lahore, Karachi and Islamabad"}</h1>
        <p>{urdu ? "If the words come more easily in Urdu, start with a therapist who lists it as a session language. You can ask about speaking both Urdu and English when you book." : "Meet a psychologist by video from home, university or work. The same online directory serves all three cities, so you can choose by training, language and fee across Pakistan."}</p>
        <div className="page-actions"><Link className="page-btn" href="/book">Book a session</Link><Link href="/therapists">Compare therapist profiles</Link></div>
      </header>
      {urdu ? <section><h2>Finding the right language fit</h2>
        <p>When requesting a match, say which language you prefer for the conversation and for any written exercises. For couples or family sessions, mention each participant’s preference so the coordinator can check it with the therapist.</p>
        <Link href="/blog/therapy-in-urdu-online">Read about a first session in Urdu</Link>
      </section> : <section><h2>Planning your appointment from your city</h2>
        <p><strong>Lahore.</strong> If you are arranging a session around school pickup or a university timetable, choose a time when you can stay in one private place for the whole conversation.</p>
        <p><strong>Karachi.</strong> If your shifts change each week, ask the coordinator about available times before committing to a regular appointment. Agree on a backup contact method in case your connection drops.</p>
        <p><strong>Islamabad.</strong> If you split your week between Islamabad and Rawalpindi, you can keep the same online therapist. Pick the location where you can speak privately and check the time before travelling.</p>
        <Link href="/therapy-in-urdu">Find therapy in Urdu</Link>
      </section>}
      <AbroadTherapists heading={urdu ? "Therapists who list Urdu" : "Therapists taking online requests"} therapists={therapists} local={null} money="rupees" />
      <section><h2>Before your first session</h2>
        <h3>How do I check qualifications?</h3><p>Open a therapist’s profile to see their listed training, experience and professional registration where supplied. You can ask the coordinator about a qualification before booking. <Link href="/about">How MindEase approves profiles</Link>.</p>
        <h3>What does a session cost?</h3><p>Each therapist sets their own fee. Check the amount and currency on the profile, or give the coordinator your budget and preferred language. You confirm the fee before paying.</p>
        <h3>How do I join?</h3><p>Request a therapist and time. Once the coordinator confirms the appointment, you receive a private video link. <Link href="/privacy">Read about privacy and confidentiality</Link>.</p>
      </section>
      <section><h2>Find support by concern</h2><div className="abroad-links"><Link href="/therapy/anxiety">Anxiety therapy</Link><Link href="/therapy/relationships">Marriage counselling</Link><Link href="/therapy/child-and-family">Child and family therapy</Link></div></section>
    </main><SiteFooter />
  </div>;
}
