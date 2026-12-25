import { readMore, urduNote } from "./shared";
import type { Country } from "./types";

// 3114 and SOS Help were checked on their own sites on 25 December 2026.

export const france: Country = {
  slug: "france",
  name: "France",
  areaName: "France",
  title: "Urdu-Speaking Therapists Online in France",
  heading: "Online therapy in Urdu or English for Pakistanis in France",
  description: "Meet an Urdu-speaking therapist by video from Paris or anywhere in France. Fees in euros, session times and free helplines in French and English.",
  keywords: ["psychologue ourdou", "psychologue pakistanais", "English speaking therapist Paris", "Urdu therapist France", "online therapy France English"],
  intro: "When French is for the prefecture and Urdu is for home, it helps to have one conversation where you do not have to translate yourself.",
  concerns: [
    { title: "Papers and waiting", text: "Appointments, renewals and a life you cannot plan.", href: "/therapy/stress-and-burnout", link: readMore },
    { title: "Marriage and family", text: "Living apart, living together again, or living with everyone’s opinion.", href: "/therapy/relationships", link: readMore },
    { title: "Fear and bad memories", text: "Something that happened before, or on the way, and has not left you.", href: "/therapy/trauma-and-grief", link: readMore },
  ],
  questions: [
    ["Where can I find a psychologist who speaks Urdu in Paris?", "Few do. Ask a public mental health centre (CMP) about an interpreter, or meet one of our therapists by video. MindEase has no office in Paris."],
    ["Can I have sessions in French?", "Our sessions are mainly in Urdu and English. If you need French, a psychologist in France is a better choice."],
    ["How much does it cost?", "Each therapist sets their own fee, usually in Pakistani rupees. The list on this page adds a rough amount in euros. The coordinator confirms the fee and how to pay before you send any money."],
    ["Will French health insurance pay?", "Not for sessions with us. Ask your doctor or Ameli about Mon soutien psy, which partly covers sessions with participating psychologists in France."],
  ],
  notes: [urduNote, { lang: "fr", heading: "Pour les proches et les professionnels", text: "MindEase propose des séances en ligne en ourdou ou en anglais avec des thérapeutes formés pour la plupart au Pakistan. Sauf mention contraire, ils ne sont pas enregistrés en France. Le tarif est confirmé avant tout paiement." }],
  currency: "EUR",
  money: "euros",
  times: "Pakistan is four hours ahead in winter and three in summer, so mornings and afternoons are easiest.",
  timeShort: "Pakistan is 3 to 4 hours ahead",
  cities: [],
  goodToKnow: [
    { title: "Our therapists may not be registered in France", text: "“Psychologue” and “psychothérapeute” are protected titles in France. Unless a profile says otherwise, assume the therapist is not registered there." },
    { title: "Some things need a service in France", text: "For medicine, sick leave (arrêt de travail), or a certificate for OFPRA, a court or an employer, see a doctor or psychologist in France." },
  ],
  urgentHelp: "If a life is at risk, call 15 or 112. If you are thinking about suicide, call 3114, free, day and night.",
  guide: {
    timezone: "Europe/Paris",
    lifeHeading: "Behind the counter until late",
    life: [
      "Many Pakistanis in the Paris region work in shops, restaurants, building sites and deliveries. The day ends when others are already asleep, and there is little left for yourself.",
      "Families who joined later face another silence. A woman may know the school, the market and the prefecture, and have no friend she can call.",
    ],
    topics: ["Waiting for papers, or fear of a refusal", "Work that is heavy, unsafe or unpaid", "Learning French as an adult", "Children who correct your French", "A spouse and children still in Pakistan", "Feeling watched or unwelcome because of your faith"],
    timesNote: "Late evenings in France are the middle of the night in Pakistan, so ask for a morning, an early afternoon or a weekend.",
    help: [
      { name: "3114", text: "The national suicide prevention number, free, day and night, answered by trained health professionals.", url: "https://3114.fr/" },
      { name: "SOS Help, 01 46 21 46 46", text: "Someone to listen in English, every day from 3 pm to 11 pm.", url: "https://soshelpline.org/" },
      { name: "Centre médico-psychologique (CMP)", text: "Public mental health centres. Ask your doctor or town hall for the one in your area, and ask about an interpreter." },
    ],
    questions: [
      ["Can you write a certificate for my asylum case?", "No. A lawyer or an association that supports asylum seekers can tell you which doctors in France do this."],
      ["I work six days a week. When could we meet?", "A morning before work is often best. 10 am in Paris is early afternoon in Pakistan."],
    ],
    read: [["/blog/homesick-abroad-europe-winter", "Homesick in Europe"], ["/blog/panic-attack-what-to-do", "What to do in a panic attack"], ["/blog/therapy-in-urdu-online", "Your first session in Urdu"]],
  },
};
