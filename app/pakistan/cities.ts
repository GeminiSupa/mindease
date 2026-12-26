import type { Guide } from "../abroad/types";

/**
 * Pages for Pakistan's biggest cities. MindEase is online only, so every page says so and lists real places
 * for people who want to be seen in person. Details were checked on 26 December 2026 on each service's own site.
 * Add a city only when it has local help and advice of its own; copies with a new name help nobody.
 */
export type PakistanCity = {
  slug: string;
  name: string;
  title: string;
  heading: string;
  description: string;
  intro: string;
  themeHeading: string;
  theme: string[];
  topicsHeading: string;
  topics: string[];
  helpHeading: string;
  help: Guide["help"];
  questions: Array<[string, string]>;
  /** Therapists who list these areas come first. */
  first: RegExp;
  related: Array<[string, string]>;
};

const taskeen = { name: "Taskeen helpline, 0316 8275336", text: "Free mental health support by phone from anywhere in Pakistan. Listed hours are Monday to Saturday, 11 am to 11 pm.", url: "https://taskeen.org/" };

export const pakistanCities: PakistanCity[] = [
  {
    slug: "lahore",
    name: "Lahore",
    title: "Psychologist in Lahore: Online Sessions and Fees",
    heading: "Talk to a psychologist online from Lahore",
    description: "Looking for a psychologist in Lahore? Compare online psychologists by fee, training and language, and see public hospitals in the city for in-person care.",
    intro: "Meet a psychologist or marriage counsellor by video from Johar Town, DHA, Model Town or anywhere else in Lahore. You see the fee first, and nobody sees you in a waiting room.",
    themeHeading: "When everyone knows your family",
    theme: [
      "Lahore is a big city that can feel like a small one. A cousin works at the hospital, a neighbour knows the receptionist, and a rishta is being discussed. Many people put off getting help because they are afraid of being seen.",
      "An online session removes that worry. You choose a therapist who does not know your circle, you talk from a room or a parked car, and only you receive the link.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Pressure about marriage, or a rishta that ended", "Living in a joint family with no privacy", "University, CSS or medical entry exams", "Arguments with your husband or wife that never finish", "A child who is struggling at school"],
    helpHeading: "In-person and low-cost help in Lahore",
    help: [
      { name: "Punjab Institute of Mental Health, 042 99203776", text: "The government mental health hospital on Jail Road, with outpatient, emergency and addiction units.", url: "https://pimh.punjab.gov.pk/" },
      { name: "Fountain House, 042 37110798", text: "Lists outpatient care six days a week, psychological assessment, and free medicine for people eligible for zakat.", url: "https://fountainhouse.com.pk/online-counseling/" },
      { name: "Child and Family Psychiatry, King Edward Medical University", text: "A specialist department for children and teenagers.", url: "https://kemu.edu.pk/department-of-child-psychiatry/" },
      { name: "Punjab Women's Helpline, 1043", text: "Free, open day and night and answered by women, for violence, harassment or legal questions.", url: "https://wdd.punjab.gov.pk/helpline" },
      taskeen,
    ],
    questions: [
      ["Does MindEase have a clinic in Lahore?", "No. We are online only. If you want to sit in the same room as a psychologist, use the places listed on this page or ask a teaching hospital for its psychiatry department."],
      ["How much does a psychologist cost in Lahore?", "Private fees vary a lot with training, experience and location. Our therapists each set their own fee, and it is shown on their profile. Government hospitals cost far less, but you may wait longer."],
      ["How do I find the best psychologist in Lahore?", "Look for someone who fits your problem, not the top of a list. Check their degree and clinical training, ask how often they work with your concern, and see how you feel after the first session. You can change if it is not right."],
      ["Can I choose a female psychologist?", "Yes. Choose from the profiles yourself, or tell the coordinator that you would like a woman."],
      ["Can my child be seen online?", "Often the first session is with the parents. If your child needs a full assessment, for example for autism or learning, that usually has to be done in person."],
    ],
    first: /relationship|marri|marital|couple|famil/i,
    related: [["/therapy/relationships", "Marriage and relationships"], ["/therapy/child-and-family", "Children and families"], ["/blog/how-to-deal-with-in-laws-joint-family", "Living with in-laws"]],
  },
  {
    slug: "karachi",
    name: "Karachi",
    title: "Psychologist in Karachi: Online Sessions and Fees",
    heading: "Talk to a psychologist online from Karachi",
    description: "Looking for a psychologist in Karachi? Skip the traffic: compare online psychologists by fee and language, and see low-cost hospitals for in-person care.",
    intro: "From Gulshan, DHA, Nazimabad, Korangi or Malir, meet a psychologist by video without crossing the city. Compare training and fees, and ask for an evening time.",
    themeHeading: "A city that does not let you rest",
    theme: [
      "In Karachi, stress has an address: the road to work, the electricity bill, the phone you keep hidden at a signal. People get so used to being on guard that they stop noticing it, until sleep goes or their temper does.",
      "If you have been robbed or have seen violence, you may still jump at a motorbike slowing down beside you. That is a normal reaction to danger. If it stays for more than a month, or shrinks your life, it is worth talking to someone.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Feeling on edge after a robbery or an accident", "Long commutes, shift work and no time to recover", "Money pressure and a business under strain", "Panic attacks on the road or in crowded places", "Anger that comes out at home"],
    helpHeading: "In-person and low-cost help in Karachi",
    help: [
      { name: "Karwan-e-Hayat, 021 111 534 111", text: "Free or subsidised psychiatric care for people who cannot afford it, with centres in Keamari and Korangi.", url: "https://www.keh.org.pk/" },
      { name: "Institute of Behavioral Sciences, Dow University", text: "A daily outpatient clinic. Its page lists general clinic fees of Rs 800 with several psychiatrists and Rs 1,300 with clinical psychologists. The page is dated October 2024, so ask for the current fee.", url: "https://www.duhs.edu.pk/dr-abdul-qadeer-khan-institute-of-behavioral-sciences/out-patient-department-opd/" },
      { name: "Aga Khan University Hospital, 021 111 911 911", text: "A private hospital with a department of psychiatry. Ask for the fee when you book.", url: "https://hospitals.aku.edu/pakistan/Health-Services/department-of-psychiatry/Pages/default.aspx" },
      taskeen,
    ],
    questions: [
      ["Does MindEase have a clinic in Karachi?", "No. We are online only. For in-person care, see the hospitals listed on this page."],
      ["What does a psychologist cost in Karachi?", "It ranges from subsidised care at charity and public clinics to much higher private fees. Our therapists show their own fee per session on their profile, and you confirm it before you pay."],
      ["Can I book after work or late in the evening?", "Ask for the time that suits you. The coordinator checks it with the therapist and confirms before you pay."],
      ["What if the electricity or internet goes?", "Charge your phone, keep mobile data ready, and agree a backup number with your therapist at the start of the session."],
      ["Can I have sessions in a language other than Urdu?", "Each profile lists the therapist's languages. Tell the coordinator if you would prefer another language, and they will tell you honestly whether we have someone."],
    ],
    first: /trauma|stress|anger|anxi/i,
    related: [["/therapy/trauma-and-grief", "Trauma and grief"], ["/therapy/anger-management", "Anger management"], ["/blog/panic-attack-what-to-do", "What to do in a panic attack"]],
  },
  {
    slug: "islamabad",
    name: "Islamabad and Rawalpindi",
    title: "Psychologist in Islamabad and Rawalpindi: Online",
    heading: "Talk to a psychologist online from Islamabad or Rawalpindi",
    description: "Looking for a psychologist in Islamabad or Rawalpindi? Compare online psychologists by fee, training and language, and see where to go for in-person care.",
    intro: "Whether you are in F-10, Bahria Town, Saddar or a hostel room, meet a psychologist by video and keep the same person when a posting moves you.",
    themeHeading: "Far from home in the capital",
    theme: [
      "Many people in the twin cities come from somewhere else, for a degree, a government post, an embassy job or a spouse's posting. Life can look settled from the outside while you have nobody to call on a bad evening.",
      "Moving every few years also means starting again with friends, schools and doctors. With online sessions, your therapist is the one thing that does not have to change.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Loneliness in a hostel, or in a new posting", "A spouse who is away for months", "CSS preparation, and what a result means for your family", "Working in an office where you cannot show stress", "Children who have changed school again"],
    helpHeading: "In-person and low-cost help in Islamabad and Rawalpindi",
    help: [
      { name: "Institute of Psychiatry, Benazir Bhutto Hospital, Rawalpindi", text: "A large public department that treats psychiatric emergencies, outpatients and inpatients.", url: "https://rmur.edu.pk/institute-of-psychiatry/" },
      { name: "Rozan Counseling Helpline, 0304 1111741", text: "Emotional support by phone, including for abuse and violence. Listed hours are Monday to Friday, 9:30 am to 5 pm. Normal call charges apply.", url: "https://rozan.org/" },
      taskeen,
    ],
    questions: [
      ["Does MindEase have a clinic in Islamabad?", "No. We are online only. For in-person care, start with the public hospital listed on this page or ask your own doctor for a referral."],
      ["Will my office or university find out?", "We do not contact your employer or university. Book with a personal number and email, and take the session somewhere private."],
      ["Can I keep the same therapist if I am transferred?", "Yes, within Pakistan nothing changes. If you move abroad, tell your therapist first, because the rules about working with someone in another country differ."],
      ["Can I do CBT online from Islamabad?", "Yes. Ask the coordinator which therapists use cognitive behavioural therapy, and ask the therapist about their training in it before you begin."],
      ["Do you give letters or certificates?", "Ask the therapist before you book. A video session cannot promise a certificate, and some offices only accept one from a government hospital."],
    ],
    first: /anxi|depress|stress/i,
    related: [["/therapy/depression", "Depression and low mood"], ["/therapy/stress-and-burnout", "Stress and burnout"], ["/blog/cbt-therapy-explained", "What is CBT?"]],
  },
];
