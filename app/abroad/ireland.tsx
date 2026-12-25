import { readMore, urduNote } from "./shared";
import type { Country } from "./types";

// HSE line and CORU (psychologists' registers not yet open) were checked on their own sites on 25 December 2026.

export const ireland: Country = {
  slug: "ireland",
  name: "Ireland",
  areaName: "Ireland",
  title: "Urdu-Speaking Therapists Online in Ireland",
  heading: "Online therapy in Urdu or English for Pakistanis in Ireland",
  description: "Talk to an Urdu-speaking therapist by video from Dublin, Cork, Galway or anywhere in Ireland. Fees in euros, session times and free Irish helplines.",
  keywords: ["Urdu speaking therapist Ireland", "Pakistani therapist Dublin", "online counselling Ireland", "Muslim counsellor Dublin", "South Asian therapist Ireland"],
  intro: "Whether you are a hospital doctor on nights, a student in Dublin or a family in a small town, you can talk to someone who understands both the job and the family.",
  concerns: [
    { title: "Stress and burnout", text: "On-call shifts, exams, rotations and moving house every six months.", href: "/therapy/stress-and-burnout", link: readMore },
    { title: "Loneliness", text: "Kind neighbours, wet evenings and nobody who knew you before.", href: "/blog/homesick-abroad-europe-winter", link: readMore },
    { title: "Marriage under strain", text: "Two careers, no relatives nearby and a small child who does not sleep.", href: "/therapy/relationships", link: readMore },
  ],
  questions: [
    ["Can I find an Urdu-speaking counsellor in Dublin?", "A few may practise there, so search Irish directories by language too. Online, you can choose from our therapists who speak Urdu. MindEase has no office in Ireland."],
    ["I am a doctor. Is it really confidential?", "We do not contact employers or the Medical Council. Confidentiality has limits when someone is at serious risk, and your therapist will explain them. If your health affects your work, get advice in Ireland as well."],
    ["How much does it cost?", "Each therapist sets their own fee, usually in Pakistani rupees. The list on this page adds a rough amount in euros. The coordinator confirms the fee and how to pay before you send any money."],
    ["Is this part of the HSE?", "No. MindEase is private. You can use HSE services at the same time."],
  ],
  notes: [urduNote],
  currency: "EUR",
  money: "euros",
  times: "Pakistan is five hours ahead in winter and four in summer, so mornings and afternoons are easiest.",
  timeShort: "Pakistan is 4 to 5 hours ahead",
  cities: [],
  goodToKnow: [
    { title: "Our therapists may not be registered in Ireland", text: <>Unless a profile says otherwise, assume the therapist is not registered there. <a href="https://www.coru.ie/">CORU</a>, the Irish regulator, had not yet opened its registers for psychologists when we checked in December 2026, so ask any practitioner which professional body they belong to.</> },
    { title: "Some things need an Irish service", text: "For medicine, a sick note, or a report for a court, employer or immigration, speak to your GP or a professional in Ireland." },
  ],
  urgentHelp: "If a life is at risk, call 999 or 112, or go to a hospital emergency department. You can call Samaritans free on 116 123 at any time.",
  guide: {
    timezone: "Europe/Dublin",
    lifeHeading: "Looking after everyone else’s health",
    life: [
      "Pakistani doctors work in hospitals all over Ireland. Many move with every rotation, so their families start again too: a new school, a new mosque, new neighbours.",
      "Students, tech workers and shop owners know the same feeling. People are friendly, and it can still take a long time before someone asks you home.",
    ],
    topics: ["Exams, night shifts and fear of mistakes", "A spouse whose own career is on hold", "Finding a home you can afford", "Raising children without grandparents", "Being the only Pakistani family in town", "Guilt about parents who are getting older"],
    timesNote: "Late evenings in Ireland are the middle of the night in Pakistan, so ask for a morning, a lunch break or a weekend.",
    help: [
      { name: "HSE Your Mental Health, 1800 111 888", text: "Free information about mental health services near you, at any time.", url: "https://www2.hse.ie/mental-health/services-support/your-mental-health-information-line/" },
      { name: "Samaritans, 116 123", text: "Someone to listen, day and night, free from any phone.", url: "https://www.samaritans.org/ireland/samaritans-ireland/" },
      { name: "Text About It", text: "Text HELLO to 50808 for a free, anonymous text conversation, at any time.", url: "https://www.hse.ie/mental-health/services-support/supports-services/" },
    ],
    questions: [
      ["My roster changes every week. Can I still have sessions?", "Often, yes. Send the coordinator your roster and ask for a therapist who can move the time."],
      ["Can my wife or husband talk to someone in Urdu on their own?", "Yes. They should book themselves, or agree to you booking for them, and have a private place to talk."],
    ],
    read: [["/blog/homesick-abroad-europe-winter", "Homesick in Europe"], ["/blog/long-distance-marriage-husband-abroad", "Long-distance marriage"], ["/blog/first-therapy-session", "What happens in a first session"]],
  },
};
