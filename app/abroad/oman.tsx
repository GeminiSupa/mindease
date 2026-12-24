import { guides } from "./guides";
import { readMore, urduNote } from "./shared";
import type { Country } from "./types";

// 9999: gov.uk travel advice. Population: Oman's NCSI, end of March 2026, quoted by Times of Oman. Checked on 24 December 2026.

export const oman: Country = {
  slug: "oman",
  name: "Oman",
  areaName: "Oman",
  title: "Online Therapy in Oman with Urdu-Speaking Therapists",
  heading: "Online therapy in Urdu for Pakistanis in Oman",
  description: "Online therapy and marriage counselling in Urdu or English for Pakistanis in Oman. Compare therapists, see fees in rials and meet by private video.",
  keywords: ["online therapy Oman", "psychologist in Oman", "therapist in Oman", "psychologist in Muscat", "Urdu speaking psychologist Oman"],
  intro: "From Muscat to Salalah, meet a therapist by video in Urdu or English. Choose by training and fee, and talk from wherever you live.",
  concerns: [
    { title: "Loneliness and low mood", text: "Quiet evenings, little energy, and calls home where you say you are fine.", href: "/therapy/depression", link: readMore },
    { title: "Stress about work and money", text: "Long days, loans, and a family that depends on your salary.", href: "/therapy/stress-and-burnout", link: readMore },
    { title: "Marriage from a distance", text: "Missed calls, doubts and arguments you cannot settle face to face.", href: "/therapy/relationships", link: readMore },
  ],
  questions: [
    ["How much does online therapy cost from Oman?", "Each therapist sets their own fee, usually in Pakistani rupees. The list on this page adds a rough amount in Omani rials. The coordinator confirms the fee and how to pay before you send any money."],
    ["Can I find an Urdu-speaking psychologist in Muscat?", "Online, yes. Many of our therapists trained in Pakistan and list Urdu on their profile. MindEase has no clinic in Muscat, so every session is by video."],
    ["Can I choose a female therapist?", "Yes. Tell the coordinator when you book, or choose from the profiles yourself."],
    ["Do I need a psychologist or a psychiatrist?", "A psychologist or therapist works with you through conversation. A psychiatrist is a medical doctor who can prescribe medicine. If you may need medicine, or your symptoms are severe, see a doctor in Oman."],
  ],
  notes: [urduNote],
  currency: "OMR",
  money: "rials",
  times: "Pakistan is one hour ahead of Oman all year, so 7 pm for you is 8 pm there.",
  timeShort: "Pakistan is 1 hour ahead",
  cities: [],
  goodToKnow: [
    { title: "Our therapists may not be licensed in Oman", text: "Unless a profile says otherwise, assume the therapist does not hold a licence from Oman's Ministry of Health. You can ask us about their training before you book." },
    { title: "Plan to pay for sessions yourself", text: "Do not count on your health insurance to cover a session with us. If cover matters to you, ask your insurer before you book." },
    { title: "Some things need a service in Oman", text: "For medicine, sick leave, or a report for a court, school or employer, see a doctor or professional licensed in Oman." },
  ],
  urgentHelp: "If a life is at risk, call 9999 or go to the nearest hospital emergency department.",
  guide: guides.oman,
};
