import { readMore, urduNote } from "./shared";
import type { City, Country } from "./types";

// Catalonia figure: Idescat, 2025, Pakistani nationals. 112 and 024: Spanish Ministry of Health.
// Local services were checked on their own sites on 24 December 2026.

const cities: City[] = [
  {
    slug: "barcelona",
    name: "Barcelona",
    description: "Online counselling in Urdu or English for Pakistanis in Barcelona and Badalona. Talk about work, papers and family by video, with fees in euros.",
    intro: "You may know every shopkeeper on your street in the Raval or Badalona and still have nobody to tell the truth to. Start by video, in Urdu or English.",
    themeHeading: "Waiting for papers, working every day",
    theme: [
      "Waiting for a residence permit, a family visa or a renewal can put your whole life on hold. You cannot plan, you cannot travel home, and everyone keeps asking for news.",
      "Therapy cannot speed up a file. It can help you sleep, deal with the worry, and make room for something other than work and waiting.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Not being able to visit home for years", "Seven-day weeks in a shop, a kitchen or on a delivery bike", "Money owed for the journey", "A spouse or children still waiting to join you", "Gossip in a close community"],
    population: "About 63,300 Pakistani citizens were living in Catalonia in 2025. People who hold a Spanish passport are not counted.",
    local: { name: "SATMI, Parc Sanitari Sant Joan de Déu", text: "A mental health programme for migrants in the Barcelona area. Ask your health centre (CAP) how to be referred. The site is in Catalan and Spanish.", url: "https://pssjd.org/?s=satmi" },
    questions: [
      ["Do I need papers to talk to you?", "No. The booking form does not ask about your residence permit or visa."],
      ["Do your therapists speak Spanish or Catalan?", "Do not count on it. Most sessions are in Urdu or English, and each profile lists the therapist's languages. For Spanish or Catalan, a local service is the better choice."],
    ],
    match: /stress|anxi|burnout|depress|adjust/i,
    related: [["/therapy/stress-and-burnout", "Stress and burnout"], ["/therapy/anxiety", "Anxiety and panic"]],
  },
  {
    slug: "madrid",
    name: "Madrid",
    description: "Online counselling in Urdu or English for Pakistanis in Madrid. Talk by video about loneliness and starting again, with fees shown in euros.",
    intro: "Madrid has a smaller Pakistani community than Barcelona, so you may go a long time without a real conversation in Urdu. You can have one online.",
    themeHeading: "Starting again with few people who know you",
    theme: [
      "In a new city you are a beginner at everything: the language, the forms, the jokes. That is tiring, and it can make a capable person feel small.",
      "A therapist can help you notice what is ordinary homesickness and what needs more care, and plan small ways to feel at home.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Going days without speaking your own language", "Feeling less confident than you were in Pakistan", "Study or work that is not what you hoped", "Spending Ramadan or Eid alone", "Deciding whether to stay in Spain"],
    local: { name: "ACCEM", text: "A Spanish charity for refugees and migrants whose services include psychological support. Ask which office is nearest and which languages are available.", url: "https://www.accem.es/" },
    questions: [
      ["Is there free psychological help in Spain?", "If you are registered with the public health system, ask your family doctor at the centro de salud to refer you. Charities such as the one on this page can also help."],
      ["Can I mix Urdu and English in a session?", "Yes. Choose the language you prefer when you book, and switch whenever it helps."],
    ],
    match: /depress|mood|anxi|adjust|self|stress/i,
    related: [["/therapy/depression", "Depression and low mood"], ["/self-tests", "Self-checks"]],
  },
];

export const spain: Country = {
  slug: "spain",
  name: "Spain",
  areaName: "Spain",
  title: "Urdu and English-Speaking Therapists Online in Spain",
  heading: "Online counselling in Urdu or English for Pakistanis in Spain",
  description: "Online counselling in Urdu or English for Pakistanis in Barcelona, Madrid, Valencia and across Spain. Compare therapists and see fees in euros.",
  keywords: ["English speaking therapist Barcelona", "English speaking therapist Madrid", "Urdu speaking therapist Spain", "Pakistani therapist Spain", "psicólogo urdu"],
  intro: "Finding someone who speaks Urdu and has time to listen is not easy in Spain. Online, you can meet a therapist from any city or town.",
  concerns: [
    { title: "Papers, work and worry", text: "Long waits, long shifts, and a mind that will not rest at night.", href: "/therapy/anxiety", link: readMore },
    { title: "Loneliness and low mood", text: "Feeling cut off from home, and not yet at home here.", href: "/therapy/depression", link: readMore },
    { title: "Marriage and family", text: "Living apart, joining a spouse, or raising children in a language you are still learning.", href: "/therapy/relationships", link: readMore },
  ],
  questions: [
    ["Is there an Urdu-speaking psychologist in Spain?", "There may be, but they are hard to find. MindEase therapists meet you by video, and most work from Pakistan. For a professional registered there, ask the Colegio de Psicólogos in your region."],
    ["What does a session cost in euros?", "Each therapist sets their own fee, usually in Pakistani rupees. The list on this page adds a rough amount in euros. The coordinator confirms the fee and how to pay before you send any money."],
    ["Can I have sessions in English?", "Yes. Most of our Urdu-speaking therapists also list English. Check the languages on each profile."],
  ],
  notes: [urduNote, { lang: "es", heading: "Sesiones en línea en urdu", text: "MindEase ofrece sesiones por vídeo en urdu e inglés, sobre todo para personas de origen pakistaní. No tenemos consulta en España y es posible que nuestros terapeutas no estén colegiados aquí. La web y la reserva están en inglés." }],
  currency: "EUR",
  money: "euros",
  times: "Pakistan is four hours ahead of mainland Spain in winter and three in summer, so mornings and afternoons are easiest.",
  timeShort: "Pakistan is 3 to 4 hours ahead",
  cities,
  goodToKnow: [
    { title: "Our therapists may not be registered in Spain", text: <>In Spain, psychologists must belong to an official <a href="https://www.cop.es/index.php?page=Colegios">Colegio</a>. Unless a profile says otherwise, assume the therapist does not. You can ask us about their training before you book.</> },
    { title: "Some things need a service in Spain", text: "For medicine, a sick note (baja), or a report for a court, employer or immigration office, speak to your centro de salud or a professional registered in Spain." },
  ],
  urgentHelp: <>If a life is at risk, call 112. If you are thinking about suicide, or worried about someone who is, <a href="https://www.sanidad.gob.es/en/linea024/home.htm">call 024</a>. It is free and open day and night.</>,
  publicHelp: "If you are registered with the public health system, your family doctor can refer you to a mental health service near you.",
  sources: <>Population figure: <a href="https://www.idescat.cat/poblacioestrangera/?b=0&lang=en&nac=d426">Idescat</a>, 2025.</>,
};
