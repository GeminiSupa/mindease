import { readMore, urduNote } from "./shared";
import type { Country } from "./types";

// Population: Immigration Services Agency of Japan, table 1, end of 2025. Yorisoi was checked on its own site on 25 December 2026.
// TELL's site could not be opened automatically; its number comes from search results of its own pages.

export const japan: Country = {
  slug: "japan",
  name: "Japan",
  areaName: "Japan",
  title: "Online Therapist in Japan in Urdu or English",
  heading: "Online therapy in Urdu or English for Pakistanis in Japan",
  description: "Online counselling in Urdu or English for Pakistanis in Japan. Evening sessions that suit Japan time, fees in yen, and helplines for foreigners.",
  keywords: ["English speaking therapist Japan", "online English therapy Japan", "English speaking therapist Tokyo", "Pakistani in Japan", "mental health in Japan for foreigners", "Urdu therapist Japan"],
  intro: "Finding a therapist in English is hard in Japan, and in Urdu it is harder. Meet one by video from Tokyo, Saitama, Nagoya or a small town.",
  concerns: [
    { title: "Loneliness and low mood", text: "Polite conversations all day, and nobody who really knows you.", href: "/therapy/depression", link: readMore },
    { title: "Marriage across two cultures", text: "Different ideas about family, money, faith and children.", href: "/therapy/relationships", link: readMore },
    { title: "Work without a break", text: "Long hours, a business to run, and a body that is telling you to stop.", href: "/therapy/stress-and-burnout", link: readMore },
  ],
  questions: [
    ["Is there an Urdu-speaking psychologist in Japan?", "They are hard to find in person. Online, you can meet a therapist in Pakistan who speaks Urdu. MindEase has no clinic in Japan, so every session is by video."],
    ["Can my Japanese spouse join?", "Yes, if you are both comfortable in English. We do not offer sessions in Japanese."],
    ["How much does it cost?", "Each therapist sets their own fee, usually in Pakistani rupees. The list on this page adds a rough amount in yen. The coordinator confirms the fee and how to pay before you send any money."],
    ["Does Japanese health insurance cover it?", "No. You pay for sessions with us yourself."],
  ],
  notes: [urduNote, { lang: "ja", heading: "ご家族・ご友人の方へ", text: "MindEaseは、ウルドゥー語または英語で話せるオンラインカウンセリングです。日本語でのセッションは行っていません。料金と日時を確認してから、お支払いいただきます。" }],
  currency: "JPY",
  money: "yen",
  times: "Japan is four hours ahead of Pakistan all year, so 7 pm for you is 3 pm there.",
  timeShort: "Japan is 4 hours ahead of Pakistan",
  cities: [],
  goodToKnow: [
    { title: "Our therapists may not be registered in Japan", text: "Unless a profile says otherwise, assume the therapist does not hold a Japanese qualification such as certified public psychologist (konin shinrishi)." },
    { title: "Some things need a clinic in Japan", text: "For medicine, a diagnosis, or a report for an employer, school or immigration office, see a clinic in Japan. Ask for shinryo naika (psychosomatic medicine) or seishinka (psychiatry)." },
  ],
  urgentHelp: "If a life is at risk, call 119 for an ambulance or 110 for the police.",
  guide: {
    timezone: "Asia/Tokyo",
    lifeHeading: "Everything works, and nobody asks how you are",
    life: [
      "Japan counted 34,911 Pakistani residents at the end of 2025, about 18 in every 100 more than a year before. Many work in car exports and trade, some study, and some have raised children here for thirty years.",
      "Respect for privacy is part of life in Japan. It also means a neighbour may never ask. If you are waiting for someone to notice that you are struggling, it may be time to say it first.",
    ],
    topics: ["Speaking Japanese badly, or too well to be excused", "A business or visa that rests on you alone", "Children who prefer Japanese to Urdu", "In-laws who expected a different marriage", "Finding halal food, prayer space and friends", "Missing a parent’s illness or funeral"],
    timesNote: "This is one of the easiest countries to book from: your evening is the afternoon in Pakistan.",
    help: [
      { name: "TELL Lifeline, 0800-300-8355", text: "Emotional support in English, free by phone. Hours change by day, so check the site. TELL also offers counselling.", url: "https://telljp.com/lifeline/" },
      { name: "Yorisoi Hotline, 0120-279-338", text: "Free. Press 2 for other languages, 10 am to 10 pm every day. The site lists the languages for each month, including English.", url: "https://www.since2011.net/yorisoi/n2/" },
      { name: "Your city or ward office", text: "Ask for the foreign residents’ consultation desk, or the public health centre (hokenjo), which can point you to local mental health services." },
    ],
    questions: [
      ["Can I have a session after work?", "Yes. 8 pm in Japan is 4 pm in Pakistan, so evenings are usually simple to arrange."],
      ["Will my employer or immigration office find out?", "We do not send them information. If an official form asks about your health, answer honestly and get local advice if you are unsure."],
    ],
    read: [["/blog/mental-health-support-japan-english-urdu", "Mental health support in Japan"], ["/ja", "日本語のご案内"], ["/blog/therapy-in-urdu-online", "Your first session in Urdu"]],
  },
};
