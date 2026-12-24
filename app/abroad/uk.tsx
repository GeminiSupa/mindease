import { readMore, urduNote } from "./shared";
import type { City, Country } from "./types";

// Population figures: ONS Census 2021, table TS021, "Asian, Asian British or Asian Welsh: Pakistani".
// Local services were checked on their own sites, or the council's, on 19 December 2026.

const cities: City[] = [
  {
    slug: "london",
    name: "London",
    description: "Online counselling in Urdu or English for Pakistanis in London. See therapists, fees in pounds and session times that work around London hours.",
    intro: "London can be crowded and lonely at once. Talk by video with a therapist who speaks Urdu and English, without adding another journey to your week.",
    themeHeading: "When home is far away",
    theme: [
      "You may have moved for work, a degree or marriage, and left behind the people you would normally talk to. Calls home can become a place where you say everything is fine.",
      "Long commutes, shared housing and high rent leave little room to rest. Therapy gives you one fixed hour where you do not have to look after anyone else's worry.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Loneliness after moving, even with people around you", "Pressure to send money home or to look successful", "Work stress, long hours or a job below your training", "Guilt about parents getting older in Pakistan", "Starting married life in a new country"],
    population: "About 290,500 people in London described their ethnic group as Pakistani in the 2021 Census, roughly 3 in every 100 residents.",
    local: { name: "Nafsiyat Intercultural Therapy Centre", text: "A London charity offering therapy in more than 20 languages, including Urdu and Punjabi. Its main service is for people living in Islington, Camden, Enfield and Haringey.", url: "https://www.nafsiyat.org.uk/" },
    questions: [
      ["I live in a shared house. How do I find privacy?", "Use headphones and sit facing the door, or take the session in a parked car or a bookable room at a library or workplace. Tell your therapist at the start if someone may overhear, so you can agree on what to do."],
      ["Can I fit a session around work?", "Pakistan is four or five hours ahead of London, so early mornings, lunch breaks and afternoons are usually easier to arrange than late evenings."],
    ],
    match: /stress|burnout|work|career|anxi|adjust/i,
    related: [["/therapy/stress-and-burnout", "Stress and burnout"], ["/therapy/anxiety", "Anxiety and panic"]],
  },
  {
    slug: "birmingham",
    name: "Birmingham",
    description: "Private online counselling for Pakistanis in Birmingham, in Urdu or English. Speak to a therapist outside your local circle and see fees in pounds.",
    intro: "In a close community, it can be hard to ask for help without someone hearing about it. Meet a therapist by video who is outside your local circle.",
    themeHeading: "Talking without the whole family knowing",
    theme: [
      "Relatives, neighbours, the mosque and the family business can all overlap. That closeness is a real support, and it can also make a private problem feel impossible to keep private.",
      "With an online session there is no waiting room where you might meet someone you know. You choose who to tell, and you do not need your family's permission to speak to someone as an adult.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Worry about what people will say", "Working with family, or feeling responsible for everyone", "Tension between spouses, in-laws or siblings", "Anger, low mood or worry you have been hiding", "Being the person everyone else leans on"],
    population: "About 195,100 people in Birmingham described their ethnic group as Pakistani in the 2021 Census, around 17 in every 100 residents.",
    local: { name: "Birmingham Mind", text: "A local mental health charity with a helpline and webchat for people in Birmingham. Check its website for current opening hours.", url: "https://birminghammind.org/what-we-do/helpline/" },
    questions: [
      ["Will my family find out?", "We contact you only on the number or email you give us. If you share a phone, say so in your booking message and tell us the best way to reach you. Confidentiality has limits when someone is at serious risk, and your therapist will explain them."],
      ["Can my husband or wife join?", "Ask for this when you book. Some therapists work with couples, and the coordinator can check who is available. Each of you should agree to take part."],
    ],
    match: /relationship|marri|marital|couple|famil/i,
    related: [["/therapy/relationships", "Relationships and marriage"], ["/therapy/depression", "Depression and low mood"]],
  },
  {
    slug: "bradford",
    name: "Bradford",
    description: "Online family and individual counselling for Pakistanis in Bradford, in Urdu or English. Support across generations, with fees shown in pounds.",
    intro: "When three generations share a home, or a family is split between Bradford and Pakistan, one conversation can feel complicated. A therapist who knows both languages can help you start it.",
    themeHeading: "Between generations, and between two countries",
    theme: [
      "Parents, children and grandparents can want good things for each other and still disagree about marriage, study, money or faith. Some of that gets lost between Urdu or Punjabi at home and English everywhere else.",
      "You can speak in one language and switch to the other when a word does not translate. You should not have to explain what izzat, a rishta or a joint family means before you can talk about the problem.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Disagreements between parents and grown-up children", "Pressure around marriage, or a spouse joining from Pakistan", "Caring for an older parent while raising children", "Grief for someone who died in Pakistan", "Worry about a child's behaviour or school"],
    population: "About 139,600 people in the Bradford district described their ethnic group as Pakistani in the 2021 Census, around 1 in every 4 residents.",
    local: { name: "Bradford Council mental health guide", text: "Lists local support, including Sharing Voices, a Bradford charity that works with Black and minority ethnic communities and accepts self-referrals.", url: "https://fyi.bradford.gov.uk/information-advice/mental-health-wellbeing/support-for-mental-health-problems/" },
    questions: [
      ["Can I book for my mother or father?", "You can help them book, as long as they know about it and agree. Use their name and say in the message that you are helping. Give them a private place to talk during the session."],
      ["What if I am being pressured to marry?", "No one may force you to marry. The UK government's Forced Marriage Unit gives free, confidential advice on 020 7008 0151. If you are in danger now, call 999."],
    ],
    match: /famil|child|grief|trauma|marri|relationship/i,
    related: [["/therapy/child-and-family", "Children, teens and families"], ["/therapy/trauma-and-grief", "Trauma and grief"]],
  },
  {
    slug: "manchester",
    name: "Manchester",
    description: "Online counselling for Pakistani students, professionals and families in Manchester, in Urdu or English. Compare therapists with fees in pounds.",
    intro: "Between study, work and family expectations, it is easy to become a different person in each room. Talk it through online, in Urdu, English or a mix of both.",
    themeHeading: "Being yourself in more than one culture",
    theme: [
      "You might be the first in your family to go to university here, or newly arrived from Pakistan to study. Either way, you may feel too Pakistani in one place and not Pakistani enough in another.",
      "A therapist will not tell you which side to choose. They can help you work out what matters to you, and how to say it to people you love.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Exams, deadlines and fear of letting your family down", "Identity, faith and belonging", "Choosing a career or partner your family did not expect", "Overthinking, panic or poor sleep", "Homesickness in your first year in the UK"],
    population: "About 65,900 people in the city of Manchester described their ethnic group as Pakistani in the 2021 Census, around 12 in every 100 residents.",
    local: { name: "Pakistani Resource Centre", text: "A charity supporting South Asian communities in Greater Manchester since 1966, including with mental health and counselling. A local directory lists Urdu and Punjabi among its languages.", url: "https://www.pakistani-resource.org.uk/" },
    questions: [
      ["I am a student. Is there free support?", "Most universities offer students free counselling or wellbeing support, so check yours too. You can use it as well as MindEase, or instead of it."],
      ["Will a therapist judge my choices?", "A therapist's job is to understand, not to approve or disapprove. If a therapist does not feel right for you, tell the coordinator and ask for someone else."],
    ],
    match: /anxi|depress|career|student|stress|self/i,
    related: [["/therapy/anxiety", "Anxiety and panic"], ["/therapy/stress-and-burnout", "Stress and burnout"]],
  },
  {
    slug: "leeds",
    name: "Leeds",
    description: "Online counselling in Urdu or English for Pakistanis in Leeds. Meet a therapist who shares your language by video, with fees shown in pounds.",
    intro: "You may not find an Urdu-speaking therapist near you in Leeds. Online, the choice is not limited to who works on your side of the city.",
    themeHeading: "Finding someone who shares your language",
    theme: [
      "Feelings often come out first in the language you grew up with. If you have tried counselling in English and kept translating in your head, it may be worth trying again in Urdu.",
      "Compare therapists by language, experience and focus before you choose. You can change therapist if the first one is not the right fit.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Low mood, tiredness or losing interest in things", "The months after a baby, with family far away", "Feeling like the only Pakistani at work or on your street", "Stress in caring jobs or shift work", "Old experiences that still affect you"],
    population: "About 31,400 people in Leeds described their ethnic group as Pakistani in the 2021 Census, around 4 in every 100 residents.",
    local: { name: "Touchstone", text: "A charity offering free, confidential mental health, wellbeing and housing support in Leeds and across West Yorkshire.", url: "https://touchstonesupport.org.uk/" },
    questions: [
      ["I have just had a baby and feel low. What should I do?", "Tell your midwife, health visitor or GP, because they can arrange quick local support. Online counselling can be an extra place to talk. If you have thoughts of harming yourself or your baby, call 999 or go to A&E now."],
      ["Can I mix Urdu and English in a session?", "Yes. Choose the language you prefer when you book, and switch whenever it helps."],
    ],
    match: /depress|mood|trauma|stress|women|matern/i,
    related: [["/therapy/depression", "Depression and low mood"], ["/therapy/trauma-and-grief", "Trauma and grief"]],
  },
];

export const uk: Country = {
  slug: "uk",
  name: "the UK",
  areaName: "United Kingdom",
  title: "Urdu-Speaking Therapists Online in the UK",
  heading: "Urdu-speaking therapists online for Pakistanis in the UK",
  description: "Find an Urdu-speaking therapist or counsellor online in the UK. Pakistani therapists who understand family, faith and culture, with fees shown in pounds.",
  keywords: ["Urdu speaking therapist", "Urdu speaking counsellor", "Pakistani therapist UK", "South Asian therapist UK", "Urdu speaking marriage counselling", "online therapy UK"],
  intro: "Talk to a therapist who speaks your language and knows where your family is coming from. Meet by video from anywhere in the UK.",
  concerns: [
    { title: "Marriage and in-laws", text: "Counselling in Urdu, as a couple or on your own, without anyone taking sides.", href: "/therapy/relationships", link: readMore },
    { title: "Anxiety and overthinking", text: "Worry about family, work or what people will say, and nights without sleep.", href: "/therapy/anxiety", link: readMore },
    { title: "Between two generations", text: "Parents and children who love each other and keep missing each other.", href: "/therapy/child-and-family", link: readMore },
  ],
  questions: [
    ["Can I find an Urdu-speaking counsellor near me?", "Online, you do not need one nearby. Filter by language, choose a therapist and meet by video. To see someone in person, search a UK directory such as the BACP’s and filter by language."],
    ["Do you offer Muslim counselling?", "We do not list therapists by religion. If faith matters to you, tell the coordinator and ask how a therapist would include it. You can also ask for a female or male therapist."],
    ["How much does online therapy cost?", "Each therapist sets their own fee, usually in Pakistani rupees. The list on this page adds a rough amount in pounds. The coordinator confirms the fee and how to pay before you send any money."],
    ["Is this part of the NHS?", "No. MindEase is private and separate from the NHS. You can use NHS services at the same time."],
  ],
  notes: [urduNote],
  currency: "GBP",
  money: "pounds",
  times: "Pakistan is five hours ahead in winter and four in summer, so mornings and afternoons are easiest.",
  timeShort: "Pakistan is 4 to 5 hours ahead",
  cities,
  goodToKnow: [
    { title: "Our therapists may not be registered in the UK", text: <>Unless a profile names a UK register, assume the therapist is not registered there. You can search the <a href="https://www.hcpc-uk.org/check-the-register/">HCPC register</a> yourself, and you can ask us about a therapist&rsquo;s training before you book.</> },
    { title: "Some things need a UK service", text: "For medicine, a sick note, or a report for a court, employer or visa, speak to your GP or a UK-registered professional." },
  ],
  urgentHelp: <>If a life is at risk, call 999 or go to A&amp;E. For urgent mental health help, call NHS 111 and choose the mental health option. You can call Samaritans free on 116 123 at any time.</>,
  publicHelp: <>If you live in England, you can also refer yourself to <a href="https://www.nhs.uk/nhs-services/mental-health-services/find-nhs-talking-therapies-for-anxiety-and-depression/">NHS Talking Therapies</a> for anxiety or depression.</>,
  sources: "Population figures: Office for National Statistics, Census 2021.",
};
