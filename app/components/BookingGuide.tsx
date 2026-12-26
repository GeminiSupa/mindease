import Link from "next/link";
import { AbroadTherapists, BookBand, Concerns, GuideHero, LanguageNotes, LocalHelp, lowestFee, Questions, Steps, UrgentHelp } from "../abroad/Sections";
import { countries } from "../abroad/countries";
import type { Concern, LanguageNote } from "../abroad/types";
import { acceptsClients, getApprovedTherapists } from "../therapist-data";
import { cleanLanguages } from "../therapist-format";
import { faqData, JsonLd, SiteFooter, SiteHeader } from "./SiteChrome";

const fee: [string, string] = ["What does a session cost?", "Each therapist sets their own fee per session, and it is shown on their profile. If you have a budget, tell the coordinator and they will suggest someone within it. You confirm the fee before paying."];
const qualifications: [string, string] = ["How do I check a psychologist’s qualifications?", "Open the profile to see training, experience and any professional registration the therapist has given. You can ask the coordinator about a qualification before you book."];

const concerns: Concern[] = [
  { title: "Anxiety and overthinking", text: "Constant worry, panic, tension or sleepless nights.", href: "/therapy/anxiety", link: "Anxiety therapy" },
  { title: "Depression and low mood", text: "Feeling heavy, tired or empty for more than two weeks.", href: "/therapy/depression", link: "Depression therapy" },
  { title: "Marriage and relationships", text: "Arguments, silence, trust or pressure from in-laws.", href: "/therapy/relationships", link: "Marriage counselling" },
  { title: "Children and family", text: "Behaviour, school, autism questions or conflict at home.", href: "/therapy/child-and-family", link: "Child and family therapy" },
  { title: "Stress and burnout", text: "Work, study or caring for everyone except yourself.", href: "/therapy/stress-and-burnout", link: "Help with stress" },
  { title: "Trauma and grief", text: "A loss or a frightening event that still affects you.", href: "/therapy/trauma-and-grief", link: "Trauma and grief support" },
];

const cities: Array<[string, string, string?]> = [
  ["Lahore", "From DHA and Johar Town to the older parts of the city, you can skip the drive. Pick a time when you have a room to yourself for the whole session.", "/pakistan/lahore"],
  ["Karachi", "Traffic and shift work make regular clinic visits hard. Ask the coordinator for evening times, and agree a backup number in case the connection drops.", "/pakistan/karachi"],
  ["Islamabad and Rawalpindi", "Live in one city and work in the other? Keep the same therapist online and join from whichever place is private that day.", "/pakistan/islamabad"],
  ["Every other city", "Faisalabad, Multan, Peshawar, Quetta, Sialkot, Gujranwala or a small town: you see the same therapists at the same fees."],
];

const helpInPakistan = [
  { name: "Taskeen, 0316 8275336", text: "A free mental health helpline, if you need someone to talk to. Listed hours are Monday to Saturday, 11 am to 11 pm.", url: "https://taskeen.org/" },
  { name: "Fountain House online counselling", text: "A mental health organisation running in Lahore since 1971. Its page offers free 45-minute online sessions. Ask whether they are still available.", url: "https://fountainhouse.com.pk/online-counseling/" },
  { name: "Your nearest teaching hospital", text: "Large public hospitals often have a psychiatry department. Go there if you may need medicine or a diagnosis and cannot afford a private doctor." },
  { name: "Emergency, 1122", text: "Call for an ambulance if a life is at risk, or go to the nearest hospital emergency department." },
];

const ready: Array<[string, string]> = [
  ["Find an hour alone", "If home is full, try a parked car, a quiet office, or a time when others are out. Use headphones, so only you can hear the therapist."],
  ["Plan for load-shedding", "Charge your phone, keep mobile data ready in case the Wi-Fi goes, and agree a backup number with your therapist."],
  ["Write down one thing", "You do not need the whole story. One sentence about what has been hardest this week is enough to begin."],
  ["Ask your questions first", "Ask about training, the fee, how to cancel, and what stays private. A good therapist will not mind."],
];

const pages = {
  pakistan: {
    kicker: "For people in Pakistan",
    heading: "Online psychologists in Lahore, Karachi and Islamabad",
    intro: "Talk to a psychologist or therapist by video from any city in Pakistan. Compare training, languages and fees, and choose a female or male therapist.",
    where: "Online, in every city",
    concernsHeading: "What can we help you with?",
    listHeading: "Psychologists and therapists taking clients",
    questions: [
      fee,
      ["Can I choose a female psychologist?", "Yes. Choose from the profiles yourself, or tell the coordinator you would like a female or male therapist."],
      qualifications,
      ["Do I need a psychologist or a psychiatrist?", "A psychologist works with you through conversation and practical exercises. A psychiatrist is a medical doctor who can prescribe medicine. If you may need medicine, or your symptoms are severe, see a doctor. You can use both."],
      ["How many sessions will I need?", "It depends on what you bring. Some people want a few sessions for one problem, and others stay longer. Ask your therapist after the first or second session what they suggest, and decide from there."],
      ["Can we come as a couple or a family?", "Yes. Some therapists work with couples and families by video, even if you join from different cities. Everyone taking part should agree to it."],
      ["Will my family find out?", "We contact you only on the number or email you give us. If you share a phone, tell us the best way to reach you. Confidentiality has limits when someone is at serious risk, and your therapist will explain them."],
    ] as Array<[string, string]>,
    note: { lang: "ur", heading: "ماہرِ نفسیات سے آن لائن بات کریں", text: "گھر بیٹھے ویڈیو پر ماہرِ نفسیات سے اردو میں بات کریں۔ پروفائل پر تعلیم، تجربہ اور فیس دیکھیں، اور اپنی پسند کا وقت مانگیں۔ فیس پہلے طے ہوتی ہے، ادائیگی بعد میں۔" } as LanguageNote,
  },
  urdu: {
    kicker: "Therapy in Urdu",
    heading: "Find an Urdu-speaking therapist online",
    intro: "If the words come more easily in Urdu, start there. Every therapist listed here has Urdu as a session language, and many also speak English.",
    where: "Online, in Pakistan or abroad",
    concernsHeading: "What would you like to talk about?",
    listHeading: "Therapists who speak Urdu",
    questions: [
      fee,
      ["Can I mix Urdu and English?", "Yes. Many people do. Tell the coordinator which language you prefer for talking and for any written exercises."],
      ["What if my husband or wife prefers another language?", "For couples or family sessions, tell us each person’s preference when you book. The coordinator will check it with the therapist."],
      ["Can I book from outside Pakistan?", "Yes. Sessions are by video and the booking page shows your local time. Our therapists are usually not licensed in the country where you live, so read the page for your country first."],
      qualifications,
    ] as Array<[string, string]>,
    note: { lang: "ur", heading: "اردو میں تھراپی", text: "کچھ باتیں اپنی زبان میں کہنا آسان ہوتا ہے۔ یہاں آپ ایسے ماہرین میں سے انتخاب کر سکتے ہیں جو اردو میں سیشن کرتے ہیں۔ اپنی بات، اپنی رفتار سے، ویڈیو پر۔" } as LanguageNote,
  },
};

export default async function BookingGuide({ urdu = false }: { urdu?: boolean }) {
  const page = urdu ? pages.urdu : pages.pakistan;
  const therapists = (await getApprovedTherapists()).filter((person) =>
    acceptsClients(person) && (!urdu || cleanLanguages(person.languages).some((language) => language.toLowerCase() === "urdu")));
  return (
    <div className="site-page">
      <JsonLd data={{ "@context": "https://schema.org", ...faqData(page.questions) }} />
      <SiteHeader />
      <main className="site-main guide-page" id="main-content">
        <GuideHero
          facts={[["Fees per session", lowestFee(therapists, null)], ["Languages", "Urdu, English and others"], ["Where", page.where], ["Joining", "A private video link"]]}
          heading={page.heading} intro={page.intro} kicker={page.kicker} therapists={therapists}
        />
        <AbroadTherapists heading={page.listHeading} local={null} money="rupees" therapists={therapists.slice(0, 6)} />
        <Concerns heading={page.concernsHeading} items={concerns} />
        <Steps heading="How it works" />
        {urdu ? (
          <section>
            <h2>Living outside Pakistan?</h2>
            <p>See session times, fees in your currency and local support for your country.</p>
            <div className="abroad-links">{countries.map((country) => <Link className="page-btn is-quiet" href={`/${country.slug}`} key={country.slug}>{country.areaName}</Link>)}</div>
          </section>
        ) : (
          <section>
            <h2>Sessions in your city</h2>
            <div className="abroad-facts">{cities.map(([name, text, href]) => <div key={name}><h3>{href ? <Link href={href}>{name}</Link> : name}</h3><p>{text}</p></div>)}</div>
          </section>
        )}
        {urdu ? null : <>
          <section>
            <h2>Getting ready for your first session</h2>
            <div className="abroad-facts">{ready.map(([name, text]) => <div key={name}><h3>{name}</h3><p>{text}</p></div>)}</div>
          </section>
          <LocalHelp heading="Free and public help in Pakistan" items={helpInPakistan} />
        </>}
        <LanguageNotes notes={[page.note]} />
        <Questions items={page.questions} />
        <BookBand />
        <UrgentHelp country={{ urgentHelp: urdu
          ? "If someone is in danger, call your local emergency number or go to the nearest hospital emergency department."
          : <>If a life is at risk, call 1122 or go to the nearest hospital emergency department. For someone to talk to, <a href="https://taskeen.org/">Taskeen</a> is a free mental health helpline on 0316 8275336. See <Link href="/blog/mental-health-helplines-in-pakistan">more helplines and hospitals</Link>.</> }} />
        <p className="page-small">Read more: <Link href="/blog/psychologist-fee-in-pakistan">what a psychologist costs in Pakistan</Link>, <Link href="/blog/therapy-in-urdu-online">your first session in Urdu</Link>, <Link href="/about">how MindEase approves profiles</Link> and <Link href="/privacy">how we protect your privacy</Link>.</p>
      </main>
      <SiteFooter />
    </div>
  );
}
