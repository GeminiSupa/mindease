import { readMore, urduNote } from "./shared";
import type { City, Country } from "./types";

// Emergency numbers: gov.uk travel advice. Itma'en: dubaihealth.ae. 800 SAKINA: mediaoffice.abudhabi.
// All checked on 24 December 2026.

const cities: City[] = [
  {
    slug: "dubai",
    name: "Dubai",
    title: "Pakistani Therapists Online for Dubai, in Urdu",
    description: "Talk online to a Pakistani therapist from Dubai, in Urdu or English. Compare training and fees in dirhams, and book private video sessions around work.",
    intro: "Dubai rewards people who keep going. If keeping going has become the problem, talk by video with someone who speaks Urdu and understands what is riding on your job.",
    themeHeading: "When your visa, home and family depend on one job",
    theme: [
      "A bad month at work feels different when your residence, your rent cheque and your children's school all hang on it. Many people stop sleeping long before they admit they are worried.",
      "It can also be lonely to look successful. People at home see the skyline in your photos, not the hours. A therapist gives you one place where you do not have to keep up the picture.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Fear of losing your job, or a business that is struggling", "Debt and spending you have not told anyone about", "Long hours, and nothing left for your family", "Comparing your life with everyone around you", "Being a new wife or husband with no friends here yet"],
    local: { name: "Itma'en, 800506", text: "A free, confidential support line from Dubai Health and the Community Development Authority, in Arabic and English. It was announced as open daily from 9 am to midnight.", url: "https://dubaihealth.ae/w/dubai-health-community-development-authority-and-dubai-health-authority-introduce-the-itma-en-service-to-support-mental-wellbeing-and-quality-of-life-in-dubai" },
    questions: [
      ["Can I see a Pakistani psychologist in person in Dubai?", "Not through MindEase. We are online only and have no clinic in Dubai. If you want to meet in person, look for a professional licensed in Dubai and ask whether they speak Urdu."],
      ["Will my employer know?", "We do not contact your employer. Book with a personal phone number and email, and take the session somewhere other than your office."],
    ],
    match: /stress|burnout|work|career|anxi/i,
    related: [["/therapy/stress-and-burnout", "Stress and burnout"], ["/therapy/anxiety", "Anxiety and panic"]],
  },
  {
    slug: "abu-dhabi",
    name: "Abu Dhabi",
    title: "Pakistani Therapists Online for Abu Dhabi, in Urdu",
    description: "Online counselling for Pakistanis in Abu Dhabi and Al Ain, in Urdu or English. Help with marriage, family and distance, with fees shown in dirhams.",
    intro: "Family life in Abu Dhabi can be comfortable and still feel stuck. Talk by video, alone or as a couple, with a therapist who speaks your language.",
    themeHeading: "Married, but living in two places",
    theme: [
      "One of you may be in Abu Dhabi while the other is in Pakistan with the children. Calls turn into lists of bills and complaints, and visits are too short to fix anything.",
      "Living together again can be hard too. You have both changed. Counselling can help you talk about money, trust and decisions without starting the same argument again.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Growing apart during long separations", "Settling back in after a spouse joins you", "In-laws involved from a distance", "Children who hardly know one parent", "Feeling invisible at home all day"],
    local: { name: "800 SAKINA (725462)", text: "Abu Dhabi's mental health support line, run by the Department of Health with SAKINA. It is open day and night.", url: "https://www.mediaoffice.abudhabi/en/health/department-of-health-abu-dhabi-activates-24-7-mental-health-support-hotline-800-sakina/" },
    questions: [
      ["Can my wife or husband join from Pakistan?", "Ask for this when you book. The coordinator can check whether the therapist can see you together by video from two places."],
      ["We live in Al Ain. Can we still book?", "Yes. Sessions are by video, so it makes no difference where in the emirate you live."],
    ],
    match: /relationship|marri|marital|couple|famil/i,
    related: [["/therapy/relationships", "Relationships and marriage"], ["/therapy/child-and-family", "Children, teens and families"]],
  },
];

export const uae: Country = {
  slug: "uae",
  name: "the UAE",
  areaName: "United Arab Emirates",
  title: "Online Therapy in the UAE with Urdu-Speaking Therapists",
  heading: "Online therapy in Urdu for Pakistanis in the UAE",
  description: "Affordable online therapy in Urdu or English for Pakistanis in Dubai, Abu Dhabi and Sharjah. Compare Pakistani therapists and see fees in dirhams.",
  keywords: ["online therapy UAE", "online therapy Dubai", "Urdu speaking psychologist Dubai", "Pakistani psychologist in Dubai", "affordable therapy Dubai"],
  intro: "Work, rent and family can take everything you have. Meet a therapist by video in Urdu or English, at fees set in Pakistani rupees.",
  concerns: [
    { title: "Work pressure and burnout", text: "Long hours, targets, and the fear that one lost job changes everything.", href: "/therapy/stress-and-burnout", link: readMore },
    { title: "Marriage across a distance", text: "Living apart, joining a spouse, or carrying the same argument from call to call.", href: "/therapy/relationships", link: readMore },
    { title: "Worry that will not switch off", text: "A racing heart, poor sleep, or always expecting bad news from home.", href: "/therapy/anxiety", link: readMore },
  ],
  questions: [
    ["How much does online therapy cost from the UAE?", "Each therapist sets their own fee, and it is shown on their profile. On this page you also see a rough amount in dirhams. The coordinator confirms the fee and how to pay before you send any money."],
    ["Can I find a Pakistani psychologist who speaks Urdu?", "Yes, online. Many of our therapists trained in psychology in Pakistan and list Urdu on their profile. MindEase has no clinic in Dubai, Abu Dhabi or Sharjah."],
    ["Can I choose a female therapist?", "Yes. Tell the coordinator when you book, or choose from the profiles yourself."],
    ["Will the video call work in the UAE?", "Some calling apps are limited in the UAE. Sessions use a private link, and you can ask the coordinator to test it with you before your first appointment."],
  ],
  notes: [urduNote],
  currency: "AED",
  money: "dirhams",
  times: "Pakistan is one hour ahead of the UAE all year, so evenings after work can suit both sides.",
  timeShort: "Pakistan is 1 hour ahead",
  cities,
  goodToKnow: [
    { title: "Our therapists may not be licensed in the UAE", text: "Psychologists who practise in the UAE need a licence from the authority in their emirate. Unless a profile says otherwise, assume the therapist does not hold one. You can ask us about their training before you book." },
    { title: "Plan to pay for sessions yourself", text: "Do not count on UAE health insurance to cover a session with us. If cover matters to you, ask your insurer before you book." },
    { title: "Some things need a UAE service", text: "For medicine, sick leave, or a report for a court, school, employer or visa, see a doctor or professional licensed in the UAE." },
  ],
  urgentHelp: "If a life is at risk, call 999 for police or 998 for an ambulance, or go to the nearest hospital emergency department.",
  publicHelp: <>The UAE also has a free mental support line, <a href="https://www.emiratesfoundation.ae/EF/hope">800 HOPE (800 4673)</a>, in Arabic and English. Check its current hours before you rely on it.</>,
};
