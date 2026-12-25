import { readMore, urduNote } from "./shared";
import type { Country } from "./types";

// 113 and the BIG register were checked on their own sites on 25 December 2026.

export const netherlands: Country = {
  slug: "netherlands",
  name: "the Netherlands",
  areaName: "Netherlands",
  title: "Urdu-Speaking Therapists Online in the Netherlands",
  heading: "Online therapy in Urdu or English for Pakistanis in the Netherlands",
  description: "Talk to an Urdu or English-speaking therapist by video from Amsterdam, Rotterdam or The Hague. Fees in euros, session times and free Dutch helplines.",
  keywords: ["English speaking therapist Amsterdam", "English speaking psychologist Netherlands", "Urdu psychologist Netherlands", "Pakistani therapist Netherlands"],
  intro: "Dutch waiting lists can be long, and Dutch directness can be a lot on a bad day. Meet a therapist by video who knows where you come from.",
  concerns: [
    { title: "Burnout at work", text: "A good job, a full calendar and nothing left by Thursday.", href: "/therapy/stress-and-burnout", link: readMore },
    { title: "Anxiety and overthinking", text: "Replaying meetings, messages and every “just being honest”.", href: "/blog/how-to-stop-overthinking", link: readMore },
    { title: "Between two generations", text: "Parents who think in Urdu and children who dream in Dutch.", href: "/therapy/child-and-family", link: readMore },
  ],
  questions: [
    ["Is there an English-speaking therapist without a waiting list?", "Our coordinator can tell you who has space now. Sessions are by video, in English or Urdu. They do not replace specialist care in the Netherlands."],
    ["Do I need a referral from my huisarts?", "Not for a session with us. For care paid by Dutch health insurance, you usually do need a referral from your GP (huisarts)."],
    ["Will Dutch insurance cover it?", "Do not count on it. Plan to pay for sessions with us yourself."],
    ["How much does it cost?", "Each therapist sets their own fee, usually in Pakistani rupees. The list on this page adds a rough amount in euros. The coordinator confirms the fee and how to pay before you send any money."],
  ],
  notes: [urduNote, { lang: "nl", heading: "Voor familie en hulpverleners", text: "MindEase biedt online gesprekken in het Urdu of Engels met therapeuten die meestal in Pakistan zijn opgeleid. Tenzij een profiel anders vermeldt, zijn zij niet in Nederland geregistreerd. U hoort het tarief voordat u betaalt." }],
  currency: "EUR",
  money: "euros",
  times: "Pakistan is four hours ahead in winter and three in summer, so mornings and afternoons are easiest.",
  timeShort: "Pakistan is 3 to 4 hours ahead",
  cities: [],
  goodToKnow: [
    { title: "Our therapists may not be registered in the Netherlands", text: <>Titles such as GZ-psycholoog are protected there. You can search the <a href="https://english.bigregister.nl/">BIG register</a> yourself. Unless a profile says otherwise, assume the therapist is not in it.</> },
    { title: "Some things need a Dutch service", text: "For medicine, a diagnosis, sick leave or a report, start with your huisarts, or your company doctor (bedrijfsarts) if it is about work." },
  ],
  urgentHelp: "If a life is at risk, call 112. If you are thinking about suicide, call 113, free, day and night.",
  guide: {
    timezone: "Europe/Amsterdam",
    lifeHeading: "Everyone is friendly, and the diary is full",
    life: [
      "You can work in English for years in the Netherlands and still be a guest at every birthday circle. Friendships are planned weeks ahead, which is hard when you need someone tonight.",
      "Families who came decades ago carry something else: parents getting older in a language they never fully learned, and children who look after everyone’s letters.",
    ],
    topics: ["Making real friends as an adult", "A highly skilled visa tied to one employer", "Housing stress and temporary contracts", "Relationships your parents do not know about", "Caring for ageing parents", "Grey winters and low energy"],
    timesNote: "Late evenings in the Netherlands are the middle of the night in Pakistan, so ask for a morning, a lunch break or a weekend.",
    help: [
      { name: "113 Suicide Prevention", text: "Call 113 or chat, free, anonymous, day and night. You can ask for an English speaker.", url: "https://www.113.nl/english" },
      { name: "Your huisarts", text: "The first step for almost all Dutch mental health care. Many practices have a mental health nurse (POH-GGZ) you can see there." },
      { name: "BIG register", text: "Search for a registered health professional by name.", url: "https://english.bigregister.nl/" },
    ],
    questions: [
      ["Can I use MindEase while I wait for Dutch care?", "Yes. Tell both, so they can work around each other. If you get worse while you wait, call your huisarts again."],
      ["Can we have couples counselling in English and Urdu?", "Yes, some therapists work with couples and you can mix languages. Tell the coordinator what each of you prefers."],
    ],
    read: [["/blog/homesick-abroad-europe-winter", "Homesick in Europe"], ["/blog/how-to-stop-overthinking", "How to stop overthinking"], ["/blog/first-therapy-session", "What happens in a first session"]],
  },
};
