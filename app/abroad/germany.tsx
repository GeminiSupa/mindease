import { readMore, urduNote } from "./shared";
import type { City, Country } from "./types";

// Figures count Pakistani citizens only, so people with a German passport are not included.
// Frankfurt: Stadt Frankfurt, statistik.aktuell 05/2026. Berlin: Amt für Statistik Berlin-Brandenburg,
// A I 5 hj 2/24. Hamburg: Statistikamt Nord, A I 4 j 23. No current figure was found for Munich or Cologne.
// Local services were checked on their own sites, or the city's, on 19 December 2026.

const cities: City[] = [
  {
    slug: "frankfurt",
    name: "Frankfurt",
    description: "Online family counselling in Urdu or English for Pakistanis in Frankfurt. Help with parenting between two cultures, with fees shown in euros.",
    intro: "Your children answer in German, you think in Urdu, and the family back home has opinions too. Talk it through by video with a therapist who knows that world.",
    themeHeading: "Raising children between two cultures",
    theme: [
      "Children often settle into German life faster than their parents do. They may translate your letters, question your rules and want freedoms you were never given. That can feel like losing them.",
      "Therapy gives you room to decide which values you want to hold on to, and how to explain them without every conversation ending in an argument.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Arguments about friends, phones, clothes or going out", "Different parenting styles between you and your partner", "A child who is struggling at school or has gone quiet", "Advice from relatives that makes things harder", "Feeling that your own childhood did not prepare you for this"],
    population: "About 3,200 Pakistani citizens were living in Frankfurt at the end of 2025. Residents who hold a German passport are not counted.",
    local: { name: "Internationales Familienzentrum (IFZ)", text: "A Frankfurt organisation with migration and social advice in several languages, family programmes and a psychosocial centre. Ask which languages are available.", url: "https://ifz-frankfurt.de/" },
    questions: [
      ["Can my teenager have their own sessions?", "Ask us first. A parent or guardian normally has to agree for someone under 18, and the therapist will explain what stays private between them and your child."],
      ["My husband or wife disagrees about therapy. Can I come alone?", "Yes. One person changing how they respond can already ease things at home. Your partner can join later if you both want that."],
    ],
    match: /famil|child|parent|teen|adolesc|relationship/i,
    related: [["/therapy/child-and-family", "Children, teens and families"], ["/therapy/relationships", "Relationships and marriage"]],
  },
  {
    slug: "berlin",
    name: "Berlin",
    description: "Online counselling for Pakistani students and newcomers in Berlin, in Urdu or English. Talk by video about loneliness and worry, with fees in euros.",
    intro: "New city, new language, and nobody who knew you before. Speak to someone in Urdu or English while you find your feet in Berlin.",
    themeHeading: "The first years in a new city",
    theme: [
      "Finding a room, registering, opening a bank account and passing exams can take all your energy. It is common to feel fine while you are busy and low when everything goes quiet.",
      "If your family helped pay for you to come, admitting that you are struggling may feel ungrateful. You can say it here first, to someone who has no stake in the answer.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Loneliness at weekends and during holidays", "Failed exams, or a course that is not what you expected", "Anxiety about speaking German", "Telling your parents only the good news", "Wondering whether to stay or go back"],
    population: "About 8,700 Pakistani citizens were living in Berlin at the end of 2024. Residents who hold a German passport are not counted.",
    local: { name: "Berlin Willkommenszentrum counselling guide", text: "The city's English guide to free, confidential psychosocial counselling in Berlin. You do not need a referral or a diagnosis.", url: "https://willkommenszentrum.berlin.de/en/health/psychosocial-counseling" },
    questions: [
      ["I am a student. Is there free help?", "Many universities and student services offer free counselling, sometimes in English. Check yours as well. You can use it alongside MindEase, or instead of it."],
      ["My internet is weak in my room. Will a session still work?", "Sit close to the router, close other apps and use headphones. If the video keeps dropping, tell your therapist so you can agree what to do next."],
    ],
    match: /anxi|depress|student|adjust|stress|self/i,
    related: [["/therapy/anxiety", "Anxiety and panic"], ["/therapy/depression", "Depression and low mood"]],
  },
  {
    slug: "hamburg",
    name: "Hamburg",
    description: "Online counselling in Urdu or English for Pakistanis in Hamburg who feel low or tired. Meet a therapist by video, with fees shown in euros.",
    intro: "When days are short and grey, it is easy to blame the weather for everything. If the heaviness has lasted more than two weeks, it is worth talking to someone.",
    themeHeading: "When the heaviness does not lift",
    theme: [
      "Low mood does not always look like sadness. It can be sleeping all weekend, snapping at people you love, or missing prayers and meals that used to give your day a shape.",
      "Some families call this laziness or weak faith. It is neither. A therapist can help you work out what is going on and take one small step at a time.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Tiredness that rest does not fix", "Losing interest in food, friends or faith", "Poor sleep, or sleeping too much", "Winters that feel harder each year", "Hiding how you feel from people at home"],
    population: "About 1,900 Pakistani citizens were living in Hamburg at the end of 2023. Residents who hold a German passport are not counted.",
    local: { name: "SEGEMI Psychosocial Centre", text: "Free psychosocial counselling in Hamburg for people with refugee or migration experience, including children and relatives. It also arranges interpreters for doctors and therapists.", url: "https://www.segemi.org/" },
    questions: [
      ["Do I need a doctor as well?", "See a doctor if low mood comes with big changes in weight, sleep or energy, because a physical illness can cause similar signs. Only a doctor can advise you about medicine."],
      ["What if I do not know what to say?", "Start with an ordinary day: when you woke up, what you ate, what you avoided. Your therapist will ask questions from there."],
    ],
    match: /depress|mood|anxi|stress|sleep/i,
    related: [["/therapy/depression", "Depression and low mood"], ["/self-tests", "Self-checks"]],
  },
  {
    slug: "munich",
    name: "Munich",
    description: "Online counselling for Pakistani professionals and their partners in Munich, in Urdu or English. Help with work stress and change, with fees in euros.",
    intro: "A good job does not cancel out stress. Nor does following someone else's job to a new country. Talk by video, around your working day.",
    themeHeading: "One career moved, two lives changed",
    theme: [
      "The person with the job may be carrying deadlines, a residence permit tied to work and relatives who count on the income. Slowing down can feel impossible.",
      "The partner who came along may have left a career, friends and independence behind. Both can be tired, and each can feel the other does not see it.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Burnout, or dreading Monday from Saturday night", "Not being taken seriously at work", "Starting over after leaving your own career", "Being at home all day without friends nearby", "Deciding where you want to live in five years"],
    local: { name: "Refugio München", text: "A counselling and treatment centre for people who have fled war, persecution or torture. It works with interpreters when needed.", url: "https://www.refugio-muenchen.de/" },
    questions: [
      ["Will my employer find out?", "We do not contact your employer. Use a personal phone and email when you book, not a work one."],
      ["Can we come as a couple?", "Ask for this when you book and the coordinator can check which therapists work with couples. You can also each have your own sessions."],
    ],
    match: /stress|burnout|work|career|relationship|couple/i,
    related: [["/therapy/stress-and-burnout", "Stress and burnout"], ["/therapy/relationships", "Relationships and marriage"]],
  },
  {
    slug: "cologne",
    name: "Cologne",
    description: "Private online marriage and relationship counselling for Pakistanis in Cologne, in Urdu or English. See therapists and fees in euros.",
    intro: "Marriage problems are hard enough without the whole family joining in. Speak by video to a therapist who does not know your relatives or your street.",
    themeHeading: "Marriage far from both families",
    theme: [
      "In Pakistan, an aunt or an older brother might have stepped in. Here there may be only the two of you, or too many voices on the phone taking sides.",
      "A therapist will not decide who is right. They can slow the argument down, help each of you say what you need, and support you if you are deciding whether to stay.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["The same fight, again and again", "In-laws involved in daily decisions", "Long periods living apart because of a visa or work", "Trust after a lie or an affair", "Separation, and what people will say"],
    local: { name: "Cologne health centre for migrants", text: "The city lists the Gesundheitszentrum für Migrantinnen und Migranten as a place for information, advice and referral if you are ill or your health is at risk. The page is in German.", url: "https://www.stadt-koeln.de/leben-in-koeln/soziales/flucht-einwanderung/gesundheitsangebote-fuer-gefluechtete-koeln" },
    questions: [
      ["I am afraid of my partner. What should I do?", "Couples sessions are not the right place to start. The violence against women helpline on 116 016 is free, open day and night, and has interpreters for 18 languages, though Urdu is not listed. If you are in danger now, call 110 or 112."],
      ["Do we both need to live in Cologne?", "No. If one of you is in another city or still in Pakistan, ask whether the therapist can see you together by video from two places."],
    ],
    match: /relationship|marri|marital|couple|famil/i,
    related: [["/therapy/relationships", "Relationships and marriage"], ["/therapy/trauma-and-grief", "Trauma and grief"]],
  },
];

export const germany: Country = {
  slug: "germany",
  name: "Germany",
  areaName: "Germany",
  title: "Online Counselling in Urdu in Germany (Beratung auf Urdu)",
  heading: "Online counselling in Urdu for Pakistanis in Germany",
  description: "Online counselling in Urdu or English for Pakistanis in Berlin, Frankfurt, Hamburg and across Germany. Compare therapists and see fees in euros.",
  keywords: ["Beratung auf Urdu", "Urdu speaking therapist Germany", "English speaking therapist Germany", "Pakistani therapist Germany", "online counselling Germany"],
  intro: "Explaining how you feel is hard in a second language, and harder in a third. Talk by video in Urdu or English from anywhere in Germany.",
  concerns: [
    { title: "Low mood and dark winters", text: "Tiredness, no interest in things, and days that all feel the same.", href: "/therapy/depression", link: readMore },
    { title: "Study and work stress", text: "Exams, contracts, a new language, and a residence permit tied to it all.", href: "/therapy/stress-and-burnout", link: readMore },
    { title: "Marriage and raising children", text: "Two cultures at the kitchen table, and advice from relatives by phone.", href: "/therapy/child-and-family", link: readMore },
  ],
  questions: [
    ["Is there a psychologist in Germany who speaks Urdu?", "There are few, and waiting times can be long. MindEase therapists meet you by video, and most work from Pakistan. For a licensed psychotherapist there, use the 116117 patient service linked on this page."],
    ["Does my Krankenkasse pay for this?", "Do not count on it. Plan to pay yourself, and ask your Krankenkasse before you book if cover matters to you."],
    ["What does a session cost in euros?", "Each therapist sets their own fee, usually in Pakistani rupees. The list on this page adds a rough amount in euros. The coordinator confirms the fee and how to pay before you send any money."],
    ["Can I ask for a Muslim or female therapist?", "We do not list therapists by religion, but you can tell the coordinator what matters to you. You can ask for a female or male therapist when you book."],
  ],
  notes: [urduNote, { lang: "de", heading: "Beratung auf Urdu", text: "MindEase vermittelt Beratung per Video auf Urdu und Englisch, vor allem für Menschen aus Pakistan. Wir haben keine Praxis in Deutschland und ersetzen keine Psychotherapie bei approbierten Fachkräften. Website und Buchung sind auf Englisch." }],
  currency: "EUR",
  money: "euros",
  times: "Pakistan is four hours ahead in winter and three in summer, so mornings and afternoons are easiest.",
  timeShort: "Pakistan is 3 to 4 hours ahead",
  cities,
  goodToKnow: [
    { title: "Our therapists may not be licensed in Germany", text: <>In Germany, <a href="https://www.gesetze-im-internet.de/psychthg_2020/__1.html">the title &ldquo;Psychotherapeut&rdquo; needs a state licence</a>. Unless a profile says otherwise, assume the therapist does not hold one. You can ask us about a therapist&rsquo;s training before you book.</> },
    { title: "Plan to pay for sessions yourself", text: "Do not count on German health insurance to cover a session with us. If cover matters to you, ask your Krankenkasse before you book." },
    { title: "Some things need a service in Germany", text: "For medicine, a sick note (Krankschreibung), or a report for a court, employer or visa office, speak to your Hausarzt or a professional licensed in Germany." },
  ],
  urgentHelp: <>If a life is at risk, call 112. TelefonSeelsorge is free, anonymous and open day and night on 0800 1110111. Its website is in German.</>,
  publicHelp: <>To look for a licensed psychotherapist in Germany, use the <a href="https://www.116117.de/de/psychotherapie.php">116117 patient service</a>. You do not need a doctor&rsquo;s referral for a first appointment. The page is in German.</>,
  sources: <>Population figures: <a href="https://statistikportal.frankfurt.de/statistik_aktuell/2026/FSA_2026_05.html">City of Frankfurt</a>, Amt für Statistik Berlin-Brandenburg and Statistikamt Nord.</>,
};
