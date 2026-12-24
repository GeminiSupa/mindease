import { readMore, urduNote } from "./shared";
import type { Country } from "./types";

// 112: gov.uk travel advice. 151: Arab Times, 28 March 2026, quoting the head of the Kuwait Center for Mental Health. Checked on 24 December 2026.

export const kuwait: Country = {
  slug: "kuwait",
  name: "Kuwait",
  areaName: "Kuwait",
  title: "Online Therapy in Kuwait with Urdu-Speaking Therapists",
  heading: "Online therapy in Urdu for Pakistanis in Kuwait",
  description: "Online therapy and marriage counselling in Urdu or English for Pakistanis in Kuwait. Compare therapists, see fees in dinars and meet by private video.",
  keywords: ["online therapy Kuwait", "psychologist in Kuwait", "therapist in Kuwait", "marriage counseling Kuwait", "Urdu speaking psychologist"],
  intro: "It can be hard to find a therapist in Kuwait who speaks Urdu. Online, you can choose one by language, training and fee, and talk from home.",
  concerns: [
    { title: "Anxiety and tension", text: "Worry about work, residency or the news, felt in your chest, stomach or sleep.", href: "/therapy/anxiety", link: readMore },
    { title: "Marriage and in-laws", text: "Silence, shouting or old hurt that a short visit home does not repair.", href: "/therapy/relationships", link: readMore },
    { title: "Feeling low far from home", text: "Tired, irritable or empty, even when nothing in particular is wrong.", href: "/therapy/depression", link: readMore },
  ],
  questions: [
    ["What does online therapy cost from Kuwait?", "Each therapist sets their own fee, usually in Pakistani rupees. The list on this page adds a rough amount in Kuwaiti dinars. The coordinator confirms the fee and how to pay before you send any money."],
    ["Do you offer marriage counselling in Kuwait?", "Yes, by video. Some therapists work with couples, and you can also start alone. Ask the coordinator who is available."],
    ["Do I need a psychologist or a psychiatrist?", "A psychologist or therapist works with you through conversation. A psychiatrist is a medical doctor who can prescribe medicine. If you may need medicine, or your symptoms are severe, see a doctor in Kuwait."],
    ["Will anyone in my community find out?", "We contact you only on the number or email you give us. Confidentiality has limits when someone is at serious risk, and your therapist will explain them."],
  ],
  notes: [urduNote],
  currency: "KWD",
  money: "dinars",
  times: "Pakistan is two hours ahead of Kuwait all year, so 7 pm for you is 9 pm there.",
  timeShort: "Pakistan is 2 hours ahead",
  cities: [],
  goodToKnow: [
    { title: "Our therapists may not be licensed in Kuwait", text: "Unless a profile says otherwise, assume the therapist does not hold a licence to practise in Kuwait. You can ask us about their training before you book." },
    { title: "Plan to pay for sessions yourself", text: "Do not count on your health insurance to cover a session with us. If cover matters to you, ask your insurer before you book." },
    { title: "Some things need a service in Kuwait", text: "For medicine, sick leave, or a report for a court, school or employer, see a doctor or professional licensed in Kuwait." },
  ],
  urgentHelp: "If a life is at risk, call 112 or go to the nearest hospital emergency department.",
  publicHelp: <>The Kuwait Center for Mental Health has a hotline on 151 for questions and psychological guidance, <a href="https://www.arabtimesonline.com/news/moh-says-ready-to-address-war-caused-anxiety-stress/">reported in March 2026</a> as open day and night.</>,
};
