import { readMore, urduNote } from "./shared";
import type { City, Country } from "./types";

// 911 and 112: gov.uk travel advice. 937 and the counselling line: Saudi Ministry of Health. Checked on 24 December 2026.

const MOH = "https://www.moh.gov.sa/en/Ministry/Information-and-services/Pages/psychiatry.aspx";

const cities: City[] = [
  {
    slug: "riyadh",
    name: "Riyadh",
    title: "Pakistani Therapists Online for Riyadh, in Urdu",
    description: "Talk online to a Pakistani therapist from Riyadh, in Urdu or English. Help with loneliness and low mood, with fees shown in riyals.",
    intro: "You can work beside people all day in Riyadh and still have nobody to talk to. Meet a therapist by video, in Urdu or English, from your own room.",
    themeHeading: "Away from your family for years",
    theme: [
      "You came so that the people you love could have more. Meanwhile you have missed birthdays, illnesses and perhaps a funeral. That has a cost, even when the money arrives on time.",
      "Homesickness can turn into something heavier: sleeping badly, losing your temper, not picking up when home calls. Talking about it early makes it easier to change.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Missing your children grow up", "Feeling low on your day off", "Grief for someone who died while you were away", "Being the one who pays for everyone", "Wanting to go home, and not feeling able to"],
    local: { name: "Ministry of Health, 937", text: "The ministry's phone service gives medical advice and can point you to health services in the Kingdom.", url: MOH },
    questions: [
      ["Is there a Pakistani psychologist I can visit in Riyadh?", "MindEase is online only and has no clinic in Riyadh. If you want to meet in person, look for a professional licensed in Saudi Arabia and ask whether they speak Urdu."],
      ["I share a room. How can I talk privately?", "Use headphones and pick a time when others are at work, or sit in a parked car. Tell the therapist at the start if someone may walk in."],
    ],
    match: /depress|mood|grief|stress|anxi/i,
    related: [["/therapy/depression", "Depression and low mood"], ["/therapy/trauma-and-grief", "Trauma and grief"]],
  },
  {
    slug: "jeddah",
    name: "Jeddah",
    title: "Pakistani Therapists Online for Jeddah, in Urdu",
    description: "Online counselling for Pakistani families in Jeddah, Makkah and Madinah, in Urdu or English. Support for parents and couples, with fees in riyals.",
    intro: "Some Pakistani families have lived in Jeddah for decades and still do not know how long they will stay. Talk by video with a therapist who understands that kind of life.",
    themeHeading: "Raising a family between two homes",
    theme: [
      "Your children may have grown up in Jeddah and think of Pakistan as a place for holidays. Sooner or later there are hard choices about school, university, and who moves where.",
      "Parents can disagree about these choices, and teenagers often feel nobody asked them. A therapist can help the family talk before the decision is made for you.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Sending a child back to Pakistan to study", "Teenagers who feel they belong nowhere", "Stress between husband and wife over money or staying on", "Caring from far away for parents who are getting older", "Starting again after leaving the Kingdom"],
    local: { name: "Mental health services in the Kingdom", text: "The Ministry of Health explains where to find help, including hospital emergency departments and its 937 phone service.", url: MOH },
    questions: [
      ["We live in Makkah or Madinah. Can we book?", "Yes. Sessions are by video, so you can join from any city."],
      ["Can my teenager have their own sessions?", "Ask us first. A parent or guardian normally has to agree for someone under 18, and the therapist will explain what stays private between them and your child."],
    ],
    match: /famil|child|parent|teen|adolesc|relationship|marri/i,
    related: [["/therapy/child-and-family", "Children, teens and families"], ["/therapy/relationships", "Relationships and marriage"]],
  },
];

export const saudiArabia: Country = {
  slug: "saudi-arabia",
  name: "Saudi Arabia",
  areaName: "Saudi Arabia",
  title: "Online Therapy in Saudi Arabia with Pakistani Therapists",
  heading: "Online therapy in Urdu for Pakistanis in Saudi Arabia",
  description: "Online therapy in Urdu or English for Pakistanis in Riyadh, Jeddah, Dammam and across Saudi Arabia. Compare Pakistani therapists, with fees in riyals.",
  keywords: ["online therapy Saudi Arabia", "online therapy KSA", "Pakistani psychologist in Riyadh", "Pakistani psychologist in Jeddah", "Urdu speaking psychologist"],
  intro: "Whether you came alone for work or are raising a family here, you can talk by video with a therapist in Urdu or English from any city in the Kingdom.",
  concerns: [
    { title: "Loneliness and low mood", text: "Years away from home, and nobody nearby who knows how you really are.", href: "/therapy/depression", link: readMore },
    { title: "Marriage and family far away", text: "Calls that end in arguments, trust, money, and children growing up without you.", href: "/therapy/relationships", link: readMore },
    { title: "Loss you could not be there for", text: "Grieving a parent or friend when you could not get home in time.", href: "/therapy/trauma-and-grief", link: readMore },
  ],
  questions: [
    ["Can I speak to a Pakistani psychologist from Saudi Arabia?", "Yes, online. Many of our therapists trained in psychology in Pakistan and list Urdu on their profile. MindEase has no clinic in Riyadh, Jeddah or Dammam."],
    ["What does a session cost in riyals?", "Each therapist sets their own fee, usually in Pakistani rupees. The list on this page adds a rough amount in riyals. The coordinator confirms the fee and how to pay before you send any money."],
    ["Can I book around Ramadan and prayer times?", "Yes. Say which hours suit you when you book, and the coordinator will ask the therapist."],
    ["Can I speak Punjabi or Pashto instead?", "Some therapists list other languages on their profile. Tell the coordinator which one you prefer and they will check who is available."],
  ],
  notes: [urduNote],
  currency: "SAR",
  money: "riyals",
  times: "Pakistan is two hours ahead of Saudi Arabia all year, so 7 pm for you is 9 pm there.",
  timeShort: "Pakistan is 2 hours ahead",
  cities,
  goodToKnow: [
    { title: "Our therapists may not be licensed in Saudi Arabia", text: <>Health professionals who practise in the Kingdom are registered by the <a href="https://scfhs.org.sa/en">Saudi Commission for Health Specialties</a>. Unless a profile says otherwise, assume the therapist is not. You can ask us about their training before you book.</> },
    { title: "Plan to pay for sessions yourself", text: "Do not count on your health insurance to cover a session with us. If cover matters to you, ask your insurer before you book." },
    { title: "Some things need a service in the Kingdom", text: "For medicine, sick leave, or a report for a court, employer or iqama matter, see a doctor or professional licensed in Saudi Arabia." },
  ],
  urgentHelp: "If a life is at risk, call 911. If you do not have a Saudi SIM card, call 112. You can also go to the nearest hospital emergency department.",
  publicHelp: <>The National Center for Mental Health Promotion has a counselling line on 920033360. Its hours have changed over time, so check before you rely on it. The <a href={MOH}>Ministry of Health</a> lists other services.</>,
};
