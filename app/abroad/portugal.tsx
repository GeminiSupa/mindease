import { readMore, urduNote } from "./shared";
import type { City, Country } from "./types";

// No official count of Pakistanis per city was found, so these pages give none.
// The migrant centres (CLAIM) were checked against AIMA's own list on 19 December 2026.

const CLAIM_LIST = "https://aima.gov.pt/pt/claim";

const cities: City[] = [
  {
    slug: "lisbon",
    name: "Lisbon",
    description: "Online counselling in Urdu or English for Pakistanis in Lisbon. Talk by video about waiting, worry and starting again, with fees shown in euros.",
    intro: "It is hard to plan a life when so much depends on an appointment or a letter. Talk by video about what the waiting is doing to you.",
    themeHeading: "Living with waiting",
    theme: [
      "While papers are pending, you may feel unable to travel, change jobs or bring your family over. Every message on your phone could be the one, and that can keep you on alert all day.",
      "A therapist cannot speed up a decision. They can help you sleep, keep the worry in one part of the day, and make the plans that do not depend on it.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Checking your phone or email again and again", "Not being able to go home for a family event", "Paying an agent and regretting it", "Comparing yourself with friends in other countries", "Feeling stuck, and ashamed of it"],
    local: { name: "CEPAC", text: "A Lisbon centre that has supported immigrants since 1992. It arranges medical, nursing and psychological support for people and families it helps, and runs an official migrant advice desk.", url: "https://www.cepac.pt/" },
    questions: [
      ["Can you help with my residence permit?", "No. We only offer counselling. For papers, use AIMA or an official migrant support centre (CLAIM), and be careful with anyone who promises a faster result for money."],
      ["Can a therapist write a letter for my case?", "Do not count on it. Authorities may want a report from a professional registered in Portugal. Ask them, or your lawyer, what they accept."],
    ],
    match: /anxi|stress|adjust|depress|worry/i,
    related: [["/therapy/anxiety", "Anxiety and panic"], ["/therapy/stress-and-burnout", "Stress and burnout"]],
  },
  {
    slug: "porto",
    name: "Porto",
    description: "Online marriage and relationship counselling for Pakistanis in Porto, in Urdu or English. Meet a therapist by video and see fees in euros.",
    intro: "Starting a marriage and starting a life in a new country are two big changes. Doing both at once puts pressure on any couple. You can talk about it together or alone.",
    themeHeading: "A new marriage in a new country",
    theme: [
      "You may have known each other for a few months, or mostly through calls. Now you share a small flat and one income, with no relatives nearby to smooth things over.",
      "Small habits can turn into big fights when you are both tired and homesick. Therapy can help you build your own way of doing things, instead of copying either family's.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Different expectations about work, money and housework", "Closeness, and things that are hard to say aloud", "How much to share with your parents and in-laws", "When to have children, or whether you can afford to", "Feeling more like flatmates than partners"],
    local: { name: "JRS migrant support centre, Porto", text: "The Jesuit Refugee Service runs one of Porto's official local support centres for migrants (CLAIM), at Rua da Fábrica Social 17. See the government's list for contact details, in Portuguese.", url: CLAIM_LIST },
    questions: [
      ["We have only been married a few months. Is it too early?", "No. It is often easier to change a pattern early than after years of the same argument."],
      ["What if one of us is not safe at home?", "Do not start with couples sessions. Portugal's domestic violence information line is 800 202 148. If someone is in danger now, call 112."],
    ],
    match: /relationship|marri|marital|couple|famil/i,
    related: [["/therapy/relationships", "Relationships and marriage"], ["/therapy/stress-and-burnout", "Stress and burnout"]],
  },
  {
    slug: "braga",
    name: "Braga",
    description: "Online counselling for Pakistani parents and young families in Braga, in Urdu or English. Support after a baby, with fees shown in euros.",
    intro: "Back home, a new baby is often surrounded by grandmothers and aunts. Here it may be just you. Talk to someone by video while the baby sleeps.",
    themeHeading: "Becoming a parent without your family near",
    theme: [
      "Everyone asks about the baby, and few people ask about you. Broken sleep, pain and a new country can turn ordinary worry into something that does not leave.",
      "Fathers can struggle too, often silently, because they feel they have to be the strong one. Either of you can ask for help.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Crying often, or feeling nothing at all", "Fear that something will happen to the baby", "Family advice that clashes with what the clinic says", "Being alone with a small child all day", "Losing a pregnancy, and no one mentioning it"],
    local: { name: "Portuguese Red Cross migrant centre, Braga", text: "The Red Cross runs an official local support centre for migrants (CLAIM) in Braga, at Avenida 31 de Janeiro 317. See the government's list for contact details, in Portuguese.", url: CLAIM_LIST },
    questions: [
      ["How do I know it is more than tiredness?", "Tell your midwife or doctor if low mood or fear lasts longer than two weeks, or if you cannot sleep even when the baby does. If you have thoughts of harming yourself or the baby, call 112 now."],
      ["Can I keep the baby with me during a session?", "Yes. If you need to feed or settle the baby, say so and pause. If you can, choose a time when someone else is at home."],
    ],
    match: /depress|women|matern|child|famil|parent|anxi/i,
    related: [["/therapy/depression", "Depression and low mood"], ["/therapy/child-and-family", "Children, teens and families"]],
  },
  {
    slug: "setubal",
    name: "Setúbal",
    description: "Online counselling in Urdu or English for Pakistanis in Setúbal. Help with sleep, shift work and stress by video, with fees shown in euros.",
    intro: "Early starts, night shifts and long journeys to work can wear down anyone's patience and sleep. Meet a therapist by video around your shifts.",
    themeHeading: "When you cannot sleep or switch off",
    theme: [
      "Physical work leaves you exhausted, but tired is not the same as sleepy. You may lie awake going over the day, or use your phone until it is nearly time to get up.",
      "There are practical ways to work on this: how you wind down after a shift, what you do with worries at night, and when tea or screens make it worse. A therapist can help you find what works with your hours.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Waking at three and not getting back to sleep", "Feeling irritated with everyone you live with", "Pain or injury, and fear of losing work", "Using cigarettes or other things to cope", "Having no day that is really yours"],
    local: { name: "Cape Verdean Association of Setúbal", text: "Runs an official local support centre for migrants (CLAIM) in Setúbal, at Rua do Antigo Olival 8. See the government's list for contact details, in Portuguese.", url: CLAIM_LIST },
    questions: [
      ["I share a room. Where can I talk?", "Try a parked car, a quiet bench with headphones, or a time when the others are at work. Tell the therapist if someone walks in, so you can pause."],
      ["Do I have to stop smoking or drinking before therapy?", "No. Be honest about it so the therapist can help. If you drink every day, do not stop suddenly without speaking to a doctor, because that can be dangerous."],
    ],
    match: /sleep|stress|burnout|anxi|addict|anger/i,
    related: [["/therapy/stress-and-burnout", "Stress and burnout"], ["/self-tests", "Self-checks"]],
  },
  {
    slug: "faro",
    name: "Faro",
    description: "Online counselling for Pakistanis in Faro and the Algarve, in Urdu or English. Support through seasonal work and quiet months, with fees in euros.",
    intro: "Busy summers and quiet winters can make it hard to feel settled. Wherever work takes you in the Algarve, you can keep the same therapist online.",
    themeHeading: "When life changes with the season",
    theme: [
      "In the busy months there is no time to think. When work slows down, money worries and homesickness can arrive together.",
      "Moving between jobs and towns can also mean starting friendships again and again. Online sessions can be the one thing that stays the same.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Feeling low once the season ends", "Money that has to last until spring", "Living somewhere with few other Pakistanis", "Spending Ramadan or Eid alone", "Deciding whether to settle or move on"],
    local: { name: "Faro City Council migrant centre", text: "The council runs an official local support centre for migrants (CLAIM) at Praça José Afonso 1. See the government's list for contact details, in Portuguese.", url: CLAIM_LIST },
    questions: [
      ["I may move to another town. Will I lose my therapist?", "No. Sessions are by video, so you can continue from your new address. Tell us if your phone number changes."],
      ["Can I stop in summer and start again later?", "Yes. Talk to your therapist about a break before your busy months, and agree on when to check in again."],
    ],
    match: /depress|mood|adjust|stress|anxi/i,
    related: [["/therapy/depression", "Depression and low mood"], ["/therapy/stress-and-burnout", "Stress and burnout"]],
  },
];

export const portugal: Country = {
  slug: "portugal",
  name: "Portugal",
  areaName: "Portugal",
  title: "Urdu and English-Speaking Therapists Online in Portugal",
  heading: "Online counselling in Urdu or English for Pakistanis in Portugal",
  description: "Online counselling in Urdu or English for Pakistanis in Lisbon, Porto, the Algarve and across Portugal. Compare therapists and see fees in euros.",
  keywords: ["online therapy Portugal", "English speaking therapist Lisbon", "Urdu speaking therapist Portugal", "Pakistani therapist Portugal", "psicólogo para imigrantes"],
  intro: "You may have come for work, study or a fresh start. Whatever brought you, you can talk by video with a therapist in Urdu or English.",
  concerns: [
    { title: "Waiting and uncertainty", text: "Appointments, documents, and a future you cannot plan yet.", href: "/therapy/anxiety", link: readMore },
    { title: "Work that wears you down", text: "Early starts, seasonal jobs, and no energy left for yourself.", href: "/therapy/stress-and-burnout", link: readMore },
    { title: "Missing home", text: "Feeling low, cut off, or alone on the days that matter most.", href: "/therapy/depression", link: readMore },
  ],
  questions: [
    ["Is there an Urdu-speaking psychologist in Lisbon or Porto?", "There may be, but they are hard to find. MindEase therapists meet you by video, and most work from Pakistan. For a professional registered there, search the Ordem dos Psicólogos linked on this page."],
    ["What does a session cost in euros?", "Each therapist sets their own fee, usually in Pakistani rupees. The list on this page adds a rough amount in euros. The coordinator confirms the fee and how to pay before you send any money."],
    ["Can I have sessions in English?", "Yes. Most of our Urdu-speaking therapists also list English. Check the languages on each profile."],
    ["Do I need papers to talk to you?", "No. The booking form does not ask about your residence permit or visa."],
  ],
  notes: [urduNote, { lang: "pt", heading: "Sessões online em urdu", text: "A MindEase oferece sessões por vídeo em urdu e inglês, sobretudo para pessoas de origem paquistanesa. Não temos consultório em Portugal e os nossos terapeutas podem não estar inscritos na Ordem dos Psicólogos. O site e a marcação estão em inglês." }],
  currency: "EUR",
  money: "euros",
  times: "Pakistan is five hours ahead of mainland Portugal in winter and four in summer, so mornings and afternoons are easiest.",
  timeShort: "Pakistan is 4 to 5 hours ahead",
  cities,
  goodToKnow: [
    { title: "Our therapists may not be registered in Portugal", text: <>In Portugal, psychologists must belong to the Ordem dos Psicólogos. Unless a profile says otherwise, assume the therapist does not. You can <a href="https://www.ordemdospsicologos.pt/pt/membros">search its members</a> yourself, and you can ask us about a therapist&rsquo;s training before you book.</> },
    { title: "Some things need a service in Portugal", text: "For medicine, a sick note, or a report for a court, employer or AIMA, speak to your centro de saúde or a professional registered in Portugal." },
  ],
  urgentHelp: <>If a life is at risk, call 112. The national suicide prevention line, 1411, is free and open day and night.</>,
  publicHelp: <>The public health line SNS 24 has psychologists on call day and night, and can help you in English. Call 808 24 24 24 and choose option 4. <a href="https://www.sns24.gov.pt/pt/servico/aconselhamento-psicologico-no-sns-24/">Read about the service</a>, in Portuguese.</>,
};
