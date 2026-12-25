import { readMore, urduNote } from "./shared";
import type { Country } from "./types";

// 116 123 and 113 were checked on helsenorge.no on 25 December 2026.

export const norway: Country = {
  slug: "norway",
  name: "Norway",
  areaName: "Norway",
  title: "Urdu-Speaking Therapists Online in Norway",
  heading: "Online therapy in Urdu or English for Pakistanis in Norway",
  description: "Talk to an Urdu-speaking therapist by video from Oslo, Drammen or anywhere in Norway. Fees in kroner, session times and free Norwegian helplines.",
  keywords: ["psykolog urdu", "psykolog på urdu", "Urdu psychologist Oslo", "Pakistani therapist Norway", "English speaking therapist Oslo"],
  intro: "Three generations of Pakistanis call Norway home, and many still have no one to talk to in Urdu. Meet a therapist by video, outside your own circle.",
  concerns: [
    { title: "Family and generations", text: "Expectations about marriage, study, respect and independence.", href: "/therapy/child-and-family", link: readMore },
    { title: "Marriage and in-laws", text: "Problems everyone can see and nobody names.", href: "/therapy/relationships", link: readMore },
    { title: "Low mood in the dark months", text: "Little light, little energy and too much time indoors.", href: "/blog/homesick-abroad-europe-winter", link: readMore },
  ],
  questions: [
    ["Is there a psychologist who speaks Urdu in Oslo?", "There are some in Norway, so ask your GP (fastlege) or municipality too. Online, you can choose from our therapists who speak Urdu. MindEase has no office in Oslo."],
    ["Will anyone in the community find out?", "We contact you only on the number or email you give us. The therapists you meet through us are outside your local circle, which many people prefer."],
    ["How much does it cost?", "Each therapist sets their own fee, usually in Pakistani rupees. The list on this page adds a rough amount in kroner. The coordinator confirms the fee and how to pay before you send any money."],
    ["Does it count towards frikort?", "No. Sessions with us are private and separate from the Norwegian health service."],
  ],
  notes: [urduNote, { lang: "no", heading: "Til familie og hjelpere", text: "MindEase tilbyr samtaler på nett på urdu eller engelsk med terapeuter som for det meste er utdannet i Pakistan. Hvis profilen ikke sier noe annet, har de ikke norsk autorisasjon. Du får vite prisen før du betaler." }],
  currency: "NOK",
  money: "kroner",
  times: "Pakistan is four hours ahead in winter and three in summer, so mornings and afternoons are easiest.",
  timeShort: "Pakistan is 3 to 4 hours ahead",
  cities: [],
  goodToKnow: [
    { title: "Our therapists may not be authorised in Norway", text: <>“Psykolog” is a protected title that needs Norwegian authorisation. The Directorate of Health keeps <a href="https://register.helsedirektoratet.no/Hpr">the register of health personnel</a>. Unless a profile says otherwise, assume the therapist is not in it.</> },
    { title: "Some things need a Norwegian service", text: "For medicine, sick leave, or a report for NAV, a school or a court, speak to your fastlege or an authorised professional in Norway." },
  ],
  urgentHelp: "If a life is at risk, call 113. If you need urgent medical help that is not life-threatening, call 116 117.",
  guide: {
    timezone: "Europe/Oslo",
    lifeHeading: "Norwegian at school, Pakistani at the table",
    life: [
      "The first men came to work around 1970. Their grandchildren are doctors, drivers, artists and politicians. Success does not always make it easier to talk about a divorce, a depression or a secret.",
      "Those who arrive now, through marriage or work, often meet a quiet country and a busy family. The loneliness of the first winter surprises many people.",
    ],
    topics: ["Worry about izzat and gossip", "Choosing your own partner", "Newly arrived through marriage", "Being a carer for parents who speak little Norwegian", "Racism, or always having to prove yourself", "Low energy from November to March"],
    timesNote: "Late evenings in Norway are the middle of the night in Pakistan, so ask for a morning, a lunch break or a weekend.",
    help: [
      { name: "Mental Helse, 116 123", text: "Someone to talk to, day and night. There is a chat as well.", url: "https://www.helsenorge.no/en/psykisk-helse/do-you-need-someone-to-talk-to/" },
      { name: "Your fastlege", text: "Your GP can refer you to a psychologist in the public system and ask for an interpreter." },
      { name: "Your municipality", text: "Some offer free or low-cost help for mild anxiety and depression without a referral, called Rask psykisk helsehjelp. Ask your kommune." },
    ],
    questions: [
      ["Can my parents have sessions in Urdu or Punjabi?", "Yes, if they agree. Choose a therapist whose profile lists the language, or ask the coordinator."],
      ["What if I am being pressured to marry?", "No one may force you to marry. In Norway you can get confidential help from the crisis centres and the public expert team on forced marriage. If you are in danger, call the police on 112."],
    ],
    read: [["/blog/homesick-abroad-europe-winter", "Homesick in Europe"], ["/blog/online-marriage-counselling-in-urdu", "Marriage counselling in Urdu"], ["/ur", "اردو میں رہنمائی"]],
  },
};
