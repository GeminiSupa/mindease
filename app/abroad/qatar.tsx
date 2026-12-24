import { readMore, urduNote } from "./shared";
import type { Country } from "./types";

// 999: gov.uk travel advice. 16000: Hamad Medical Corporation, April 2026 (hours) and April 2023 (languages). Checked on 24 December 2026.

export const qatar: Country = {
  slug: "qatar",
  name: "Qatar",
  areaName: "Qatar",
  title: "Online Therapy in Qatar with Urdu-Speaking Therapists",
  heading: "Online therapy in Urdu for Pakistanis in Qatar",
  description: "Online therapy and marriage counselling in Urdu or English for Pakistanis in Doha and across Qatar. Compare therapists and see fees in riyals.",
  keywords: ["online therapy Qatar", "psychologist in Qatar", "psychologist in Doha", "marriage counselling in Qatar", "Urdu speaking psychologist Doha"],
  intro: "From Doha to Al Khor, you can meet a therapist by video in Urdu or English, without a clinic visit or anyone seeing you there.",
  concerns: [
    { title: "Marriage and couples", text: "The same fight on repeat, distance, or a move that changed how you treat each other.", href: "/therapy/relationships", link: readMore },
    { title: "Stress at work", text: "Shifts, deadlines, and the feeling that you can never fully rest.", href: "/therapy/stress-and-burnout", link: readMore },
    { title: "Children and teenagers", text: "Changes in behaviour, school worries, or a child who has gone quiet.", href: "/therapy/child-and-family", link: readMore },
  ],
  questions: [
    ["What does therapy cost from Qatar?", "Each therapist sets their own fee, usually in Pakistani rupees. The list on this page adds a rough amount in Qatari riyals. The coordinator confirms the fee and how to pay before you send any money."],
    ["Do you offer marriage counselling in Qatar?", "Yes, by video. Some therapists work with couples, and the coordinator can check who is available. Each of you should agree to take part. You can also start alone."],
    ["Can I see one of your therapists in Doha?", "No. MindEase is online only. If you want to meet in person, look for a professional licensed in Qatar and ask whether they speak Urdu."],
    ["Can my spouse join from Pakistan?", "Ask for this when you book. The coordinator can check whether the therapist can see you together by video from two places."],
  ],
  notes: [urduNote],
  currency: "QAR",
  money: "Qatari riyals",
  times: "Pakistan is two hours ahead of Qatar all year, so 7 pm for you is 9 pm there.",
  timeShort: "Pakistan is 2 hours ahead",
  cities: [],
  goodToKnow: [
    { title: "Our therapists may not be licensed in Qatar", text: "Healthcare practitioners in Qatar need a licence from the Department of Healthcare Professions. Unless a profile says otherwise, assume the therapist does not hold one. You can ask us about their training before you book." },
    { title: "Plan to pay for sessions yourself", text: "Do not count on your health insurance to cover a session with us. If cover matters to you, ask your insurer before you book." },
    { title: "Some things need a service in Qatar", text: "For medicine, sick leave, or a report for a court, school or employer, see a doctor or professional licensed in Qatar." },
  ],
  urgentHelp: "If a life is at risk, call 999 or go to the nearest hospital emergency department.",
  publicHelp: <>Qatar has a free, confidential <a href="https://hamad.qa/HMHS">National Mental Health Helpline</a>. Call 16000 and choose option 4, from 8 am to 6 pm, Saturday to Thursday. Hamad Medical Corporation has said its team includes Urdu speakers, so ask for one.</>,
};
