import { guides } from "./guides";
import { readMore, urduNote } from "./shared";
import type { Country } from "./types";

// 999: gov.uk travel advice. No hospital phone number is given, because the ministry's own page did not confirm one. Checked on 24 December 2026.

export const bahrain: Country = {
  slug: "bahrain",
  name: "Bahrain",
  areaName: "Bahrain",
  title: "Online Therapy in Bahrain with Urdu-Speaking Therapists",
  heading: "Online therapy in Urdu for Pakistanis in Bahrain",
  description: "Online therapy and marriage counselling in Urdu or English for Pakistanis in Bahrain. Compare therapists, see fees in dinars and meet by private video.",
  keywords: ["online therapy Bahrain", "psychologist in Bahrain", "therapist in Bahrain", "psychologist in Manama", "Urdu speaking psychologist Bahrain"],
  intro: "Talk to a therapist in Urdu or English from Manama, Riffa or Muharraq, by private video, without being seen at a clinic.",
  concerns: [
    { title: "Marriage and family tension", text: "Repeated arguments, in-laws, or feeling alone in the same house.", href: "/therapy/relationships", link: readMore },
    { title: "Anxiety and overthinking", text: "Worry that keeps you awake, or a racing heart before ordinary things.", href: "/therapy/anxiety", link: readMore },
    { title: "Children and teenagers", text: "School stress, screens, anger, or a child who has stopped talking.", href: "/therapy/child-and-family", link: readMore },
  ],
  questions: [
    ["What does online therapy cost from Bahrain?", "Each therapist sets their own fee, usually in Pakistani rupees. The list on this page adds a rough amount in Bahraini dinars. The coordinator confirms the fee and how to pay before you send any money."],
    ["Will anyone in Bahrain find out?", "We contact you only on the number or email you give us. Confidentiality has limits when someone is at serious risk, and your therapist will explain them."],
    ["Can I choose a female therapist?", "Yes. Tell the coordinator when you book, or choose from the profiles yourself."],
    ["Do I need a psychologist or a psychiatrist?", "A psychologist or therapist works with you through conversation. A psychiatrist is a medical doctor who can prescribe medicine. If you may need medicine, or your symptoms are severe, see a doctor in Bahrain."],
  ],
  notes: [urduNote],
  currency: "BHD",
  money: "dinars",
  times: "Pakistan is two hours ahead of Bahrain all year, so 7 pm for you is 9 pm there.",
  timeShort: "Pakistan is 2 hours ahead",
  cities: [],
  goodToKnow: [
    { title: "Our therapists may not be licensed in Bahrain", text: "Unless a profile says otherwise, assume the therapist does not hold a licence from the National Health Regulatory Authority. You can ask us about their training before you book." },
    { title: "Plan to pay for sessions yourself", text: "Do not count on your health insurance to cover a session with us. If cover matters to you, ask your insurer before you book." },
    { title: "Some things need a service in Bahrain", text: "For medicine, sick leave, or a report for a court, school or employer, see a doctor or professional licensed in Bahrain." },
  ],
  urgentHelp: "If a life is at risk, call 999 or go to the nearest hospital emergency department.",
  guide: guides.bahrain,
};
