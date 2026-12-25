import { readMore, urduNote } from "./shared";
import type { Country } from "./types";

// 12356: National Health Commission, December 2024. Lifeline China: its own site, 25 December 2026. Students: press reports, April 2025.

export const china: Country = {
  slug: "china",
  name: "China",
  areaName: "China",
  title: "Online Therapy for Pakistanis in China, in Urdu or English",
  heading: "Online therapy in Urdu or English for Pakistanis in China",
  description: "Support in Urdu or English for Pakistani students, traders and families in China. Session times, fees in yuan, free helplines and how video works there.",
  keywords: ["Pakistani students in China", "English speaking therapist in China", "Urdu therapist China", "mental health support China foreigners"],
  intro: "Studying in Wuhan, trading in Yiwu or working in Beijing? Talk to a therapist in your own language. Ask us first how to connect from China.",
  concerns: [
    { title: "Study pressure", text: "MBBS, a PhD or a scholarship that depends on your next result.", href: "/blog/pakistani-students-in-china-mental-health", link: readMore },
    { title: "Loneliness and low mood", text: "An empty campus in the holidays, and a smile for the family call.", href: "/therapy/depression", link: readMore },
    { title: "A marriage in two places", text: "Different time zones, slow connections and too much left unsaid.", href: "/blog/long-distance-marriage-husband-abroad", link: readMore },
  ],
  questions: [
    ["Will the video session work in China?", "Not always. Google Meet, WhatsApp and some other services often do not open in mainland China. Tell us where you are, and agree a method that works with the coordinator before you pay. If we cannot find one, we will tell you."],
    ["How do I contact you if WhatsApp does not open?", "Use our booking form or email. Give us an address you can check in China."],
    ["How much does it cost?", "Each therapist sets their own fee, usually in Pakistani rupees. The list on this page adds a rough amount in yuan. The coordinator confirms the fee and how to pay before you send any money."],
    ["Do you offer sessions in Chinese?", "Some therapists may list Chinese on their profile. Ask the coordinator to check their level before you book. Our Chinese page explains more."],
  ],
  notes: [urduNote, { lang: "zh-Hans", heading: "给中文读者", text: "MindEase 提供线上心理咨询，主要使用乌尔都语和英语。如需中文咨询，请先联系我们确认咨询师的语言水平、视频方式和费用，再决定是否预约。" }],
  currency: "CNY",
  money: "yuan",
  times: "China is three hours ahead of Pakistan all year, so 7 pm for you is 4 pm there.",
  timeShort: "China is 3 hours ahead of Pakistan",
  cities: [],
  goodToKnow: [
    { title: "Our therapists may not be licensed in China", text: "Unless a profile says otherwise, assume the therapist is not registered there. You can ask us about their training before you book." },
    { title: "Some things need a hospital in China", text: "For medicine, a diagnosis, or a letter for your university or employer, see a hospital. Your international students’ office can tell you which one has English-speaking staff." },
  ],
  urgentHelp: "If a life is at risk, call 120 for an ambulance or 110 for the police.",
  guide: {
    timezone: "Asia/Shanghai",
    lifeHeading: "Proud of you at home, and exhausted here",
    life: [
      "More than 28,000 Pakistani students were reported in China in 2025, with traders, engineers and families besides. Many are the first in their family to live abroad, so every call home comes with expectations.",
      "Daily life can be easy and still lonely. You can pay for anything with your phone and go a whole week without a real conversation.",
    ],
    topics: ["Fear of failing, or of your supervisor", "Whether your degree will count at home", "Long holidays alone on campus", "Money, or a scholarship that may stop", "A business that depends on one supplier", "Relationships your family does not know about"],
    timesNote: "Evenings in China are afternoons in Pakistan, which suits classes and office hours.",
    help: [
      { name: "12356", text: "China’s national mental health support line. Hours differ by city, and you should expect to speak Chinese.", url: "https://english.www.gov.cn/news/202412/26/content_WS676c9202c6d0868f4e8ee46c.html" },
      { name: "Lifeline China, 400 821 1215", text: "Free, confidential emotional support in English, listed as 10 am to 10 pm every day.", url: "https://www.lifelinechina.org/" },
      { name: "Your university", text: "Ask the international students’ office or counselling centre who speaks English, and how they handle privacy." },
    ],
    questions: [
      ["I share a dormitory. How can I talk privately?", "Use headphones when your roommate is out, or find an empty classroom. Tell the therapist at the start if someone may walk in."],
      ["Will my university know?", "Not from us. We do not contact universities or employers."],
    ],
    read: [["/blog/pakistani-students-in-china-mental-health", "Pakistani students in China"], ["/zh", "中文介绍"], ["/blog/how-to-stop-overthinking", "How to stop overthinking"]],
  },
};
