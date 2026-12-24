import { readMore, urduNote } from "./shared";
import type { City, Country } from "./types";

// Population figures: ISTAT, Pakistani citizens on 1 January 2025, as published by Tuttitalia.
// Local services were checked on their own sites on 19 December 2026.

const cities: City[] = [
  {
    slug: "milan",
    name: "Milan",
    description: "Online counselling in Urdu or English for Pakistanis in Milan. Talk about work pressure and worry by video, with fees shown in euros.",
    intro: "In Milan it can feel as if everyone is moving faster than you. Take one hour by video to stop, and say in Urdu or English what the week has done to you.",
    themeHeading: "Work that never switches off",
    theme: [
      "Long shifts, two jobs or a business of your own can leave no gap between working and sleeping. After a while your body may start to object, with headaches, a tight chest or a short temper.",
      "You may not be able to change your hours this month. You can still learn to notice the signs early, rest properly when you do rest, and stop carrying work into every conversation.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Worry about rent, bills or losing a contract", "Anger that comes out at home", "Doing work below your education", "Being treated badly by a boss or customer", "Panic, or a racing heart at night"],
    population: "About 3,100 Pakistani citizens live in the city of Milan, and about 11,200 in its wider metropolitan area.",
    local: { name: "Naga", text: "A volunteer association in Milan giving free medical, legal and social help to foreign nationals, with or without papers. Its clinic sees people in order of arrival.", url: "https://naga.it/orari-servizi/" },
    questions: [
      ["I work shifts that change every week. Can I still do this?", "Tell us which days you know about and which part of the day suits you. You do not have to take the same time each week, as long as the therapist has a slot."],
      ["Is a racing heart always anxiety?", "No. Chest pain, fainting or trouble breathing needs a doctor first. Call 112 if it is severe or new."],
    ],
    match: /stress|burnout|work|career|anxi|anger/i,
    related: [["/therapy/stress-and-burnout", "Stress and burnout"], ["/therapy/anxiety", "Anxiety and panic"]],
  },
  {
    slug: "brescia",
    name: "Brescia",
    description: "Online counselling for Pakistani couples and families in Brescia, in Urdu or English. Help with living together again, with fees shown in euros.",
    intro: "After years apart, living under one roof again can be harder than anyone warned you. Talk about it by video, in the language you use at home.",
    themeHeading: "Living together after years apart",
    theme: [
      "One of you may have spent years working in Italy while the other raised the children in Pakistan. You both made sacrifices, and you both changed.",
      "When the family finally joins, there can be joy, and also the feeling of strangers at the dinner table. Children may not know their father well. A wife may go from running a home to needing help with every form.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Getting to know your husband or wife again", "Children who miss Pakistan or will not listen", "Who decides about money now", "Depending on someone else for language and travel", "Feeling unwelcome in your new town"],
    population: "About 3,800 Pakistani citizens live in the city of Brescia, and about 13,100 in the whole province.",
    local: { name: "EMERGENCY Information Point, Brescia", text: "Free help for foreign residents with using the Italian health system, including cultural mediation and health advice.", url: "https://en.emergency.it/projects/italy-brescia-social-healthcare-orientation-centre/" },
    questions: [
      ["Can my wife speak to a woman?", "Yes, if one is available. Write it in your booking message and the coordinator will suggest someone."],
      ["I do not feel safe at home. Who can I call?", "Call 1522, the national line for women facing violence or stalking. It is free and open day and night. Urdu is not on its list of languages, but English is. If you are in danger now, call 112."],
    ],
    match: /relationship|marri|marital|couple|famil|child/i,
    related: [["/therapy/relationships", "Relationships and marriage"], ["/therapy/child-and-family", "Children, teens and families"]],
  },
  {
    slug: "bologna",
    name: "Bologna",
    description: "Online counselling for young Pakistanis and students in Bologna, in Urdu or English. Talk about identity and family by video, with fees in euros.",
    intro: "Italian at school, Urdu or Punjabi at home, and questions about who you are in both. Talk to someone who will not ask you to pick one.",
    themeHeading: "Growing up Pakistani in Italy",
    theme: [
      "If you grew up here, you may have been the family's translator at the doctor, the bank and the questura since you were small. That is a lot of responsibility for a child, and it does not always stop.",
      "Then come questions about university, citizenship, friends and marriage, where what you want and what is expected may not match. You can think out loud here before you talk at home.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Feeling foreign in Italy and in Pakistan", "Keeping part of your life secret from your parents", "Pressure to marry, or to marry someone you have not chosen", "Racism or jokes that stay with you", "Exams, and fear of choosing the wrong course"],
    population: "About 4,500 Pakistani citizens live in the city of Bologna, and about 9,500 in its wider metropolitan area.",
    local: { name: "Sokos", text: "A volunteer association in Bologna with a free clinic for migrants without a residence permit, homeless people and anyone who is socially excluded.", url: "https://www.sokos.it/" },
    questions: [
      ["I am under 18. Can I book?", "Ask a parent, guardian or another adult you trust to contact us with you. If home is the problem, speak to a teacher, or to your school's counselling desk if it has one."],
      ["Will you tell my parents what I say?", "If you are an adult, no, unless someone is at serious risk. Your therapist will explain the limits at the start."],
    ],
    match: /anxi|depress|self|student|teen|adolesc|career|famil/i,
    related: [["/therapy/anxiety", "Anxiety and panic"], ["/therapy/child-and-family", "Children, teens and families"]],
  },
  {
    slug: "naples",
    name: "Naples",
    description: "Online counselling in Urdu or English for Pakistanis in Naples. Talk about money pressure and family duty by video, with fees shown in euros.",
    intro: "When people at home depend on you, it can feel as if your own health has to wait. It does not. Talk by video, in Urdu or English.",
    themeHeading: "Carrying everyone's expectations",
    theme: [
      "You may be paying for a sister's wedding, a parent's treatment or a brother's studies, while telling everyone that life in Italy is easy. The gap between the story and the truth gets heavy.",
      "Saying no to family is not simple, and a therapist will not pretend it is. They can help you decide what you can give, and how to say it with respect.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Guilt when you spend money on yourself", "Debt from the journey or from a family loan", "Missing weddings, births and funerals", "Not telling anyone that you are unwell", "Being proud and exhausted at the same time"],
    population: "About 4,000 Pakistani citizens live in the city of Naples, and about 6,500 in its wider metropolitan area.",
    local: { name: "EMERGENCY Outpatient Clinic, Naples", text: "Free basic and specialist medical care in the Ponticelli district, with cultural mediators and a psychological support service for the most vulnerable.", url: "https://en.emergency.it/projects/italy-naples-clinic/" },
    questions: [
      ["I cannot afford regular sessions. What can I do?", "See the fee on each profile and tell the coordinator your budget before you book. You can space sessions out. The free clinic on this page may also suit you better."],
      ["Do I need papers to talk to you?", "No. The booking form does not ask about your residence permit or visa."],
    ],
    match: /stress|depress|anxi|famil|burnout/i,
    related: [["/therapy/stress-and-burnout", "Stress and burnout"], ["/therapy/depression", "Depression and low mood"]],
  },
  {
    slug: "rome",
    name: "Rome",
    description: "Online counselling for Pakistanis in Rome, in Urdu or English. Talk by video about loneliness, loss and hard memories, with fees shown in euros.",
    intro: "Rome is full of people, and it is still possible to go days without a real conversation. Start one by video, in the language you think in.",
    themeHeading: "Losses you had to carry alone",
    theme: [
      "Some people left Pakistan after something frightening. Some lost a parent and watched the funeral on a phone. Many never had time to stop, because there was work the next morning.",
      "Grief and fear can come back years later as bad dreams, numbness or sudden anger. You do not have to tell the whole story at once, or at all, to get help.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["A death in the family that you could not be there for", "Memories of violence or of the journey here", "Sharing a room but feeling alone", "Being always on guard", "Friendships that ended when people moved on"],
    population: "About 3,100 Pakistani citizens live in the city of Rome, and about 5,900 in its wider metropolitan area.",
    local: { name: "Caritas Roma health services", text: "Runs a clinic on Via Marsala and Ferite Invisibili, a psychotherapy service for survivors of torture. Contact details are on its page, in Italian.", url: "https://www.caritasroma.it/cosa-facciamo/sanita/" },
    questions: [
      ["Will I have to describe what happened?", "No. You set the pace. A therapist can first help you sleep and feel steadier, and you decide later how much to say."],
      ["Is online therapy right after serious trauma?", "Not always. If you feel unsafe, lose track of where you are, or think about ending your life, you need help in person. Call 112, or speak to a doctor or the local service on this page."],
    ],
    match: /trauma|grief|ptsd|depress|anxi|loss/i,
    related: [["/therapy/trauma-and-grief", "Trauma and grief"], ["/therapy/depression", "Depression and low mood"]],
  },
];

export const italy: Country = {
  slug: "italy",
  name: "Italy",
  areaName: "Italy",
  title: "Urdu and English-Speaking Therapists Online in Italy",
  heading: "Online counselling in Urdu or English for Pakistanis in Italy",
  description: "Online counselling in Urdu or English for Pakistanis in Milan, Brescia, Bologna, Rome and across Italy. Compare therapists and see fees in euros.",
  keywords: ["English speaking therapist Milan", "English speaking therapist Italy", "Urdu speaking therapist Italy", "Pakistani therapist Italy", "psicologo urdu"],
  intro: "It can be hard to find someone near you who speaks Urdu and has time to listen. Online, you can meet a therapist from any town in Italy.",
  concerns: [
    { title: "Pressure to provide", text: "Sending money home, paying off debt, and telling everyone it is easy.", href: "/therapy/stress-and-burnout", link: readMore },
    { title: "Loneliness and low mood", text: "Shared rooms, long shifts, and nobody to be honest with.", href: "/therapy/depression", link: readMore },
    { title: "Families between two cultures", text: "Children who feel Italian, parents who feel far from home.", href: "/therapy/child-and-family", link: readMore },
  ],
  questions: [
    ["Is there an Urdu-speaking psychologist in Italy?", "There may be, but they are hard to find. MindEase therapists meet you by video, and most work from Pakistan. For a professional registered there, search the national register linked on this page."],
    ["Can I get free psychological help in Italy?", "If you are registered with the health service, ask your medico di base about the public services near you, such as the consultorio or mental health centre."],
    ["What does a session cost in euros?", "Each therapist sets their own fee, usually in Pakistani rupees. The list on this page adds a rough amount in euros. The coordinator confirms the fee and how to pay before you send any money."],
    ["Can I have sessions in English?", "Yes. Most of our Urdu-speaking therapists also list English. Check the languages on each profile."],
  ],
  notes: [urduNote, { lang: "it", heading: "Colloqui online in urdu", text: "MindEase offre colloqui in videochiamata in urdu e in inglese, soprattutto per persone di origine pakistana. Non abbiamo uno studio in Italia e i nostri terapeuti potrebbero non essere iscritti all’Albo italiano. Il sito e la prenotazione sono in inglese." }],
  currency: "EUR",
  money: "euros",
  times: "Pakistan is four hours ahead in winter and three in summer, so mornings and afternoons are easiest.",
  timeShort: "Pakistan is 3 to 4 hours ahead",
  cities,
  goodToKnow: [
    { title: "Our therapists may not be registered in Italy", text: <>In Italy, psychologists must be on the professional register. Unless a profile says otherwise, assume the therapist is not on it. You can search the <a href="https://areariservata.psy.it/albonazionale">national register (Albo)</a> yourself, and you can ask us about a therapist&rsquo;s training before you book.</> },
    { title: "Some things need a service in Italy", text: "For medicine, a sick note, or a report for a court, employer or the questura, speak to your medico di base or a professional registered in Italy." },
  ],
  urgentHelp: <>If a life is at risk, call 112. If you need someone to listen, Telefono Amico answers on 02 2327 2327. Its <a href="https://www.telefonoamico.it/">website</a> shows current hours, in Italian.</>,
  publicHelp: "If you are registered with the Italian health service, your medico di base can tell you about public mental health services near you.",
  sources: <>Population figures: ISTAT, 1 January 2025, published by <a href="https://www.tuttitalia.it/statistiche/cittadini-stranieri/pakistan/">Tuttitalia</a>. People who hold an Italian passport are not counted.</>,
};
