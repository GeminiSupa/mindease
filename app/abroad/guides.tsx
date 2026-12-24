import type { Guide } from "./types";

// What each country page says about daily life, session times and local help.
// Phone numbers and services were checked on 24 December 2026, on the service's own site or the government's unless the text says otherwise.
// Where no official page confirmed a number, the page gives none.

const urdu: [string, string] = ["/blog/therapy-in-urdu-online", "Your first session in Urdu"];
const first: [string, string] = ["/blog/first-therapy-session", "What happens in a first session"];
const fees: [string, string] = ["/blog/psychologist-fee-in-pakistan", "What a psychologist costs in Pakistan"];
const sleep: [string, string] = ["/blog/sleep-and-stress", "Sleep and stress"];
const family: [string, string] = ["/blog/family-therapy-online-eft-approach", "Family therapy online"];
const anxiety: [string, string] = ["/blog/anxiety-symptoms-and-how-therapy-helps", "Signs of anxiety, and how therapy helps"];

export const guides = {
  uae: {
    timezone: "Asia/Dubai",
    lifeHeading: "Doing well on paper, and tired underneath",
    life: [
      "In the UAE, a job often holds everything else in place: the visa, the flat, the school place. That can make it hard to say no to extra work, or to admit that you are struggling.",
      "Some people live with their family and still have no time for them. Others share a room and send most of their pay home. Both can feel lonely, and both are reasons to talk to someone.",
    ],
    topics: ["Fear of redundancy, or a visa that is about to run out", "Being far from a parent who is ill", "Arguments about money sent home", "A spouse who has no friends or work here yet", "Panic, poor sleep or a short temper after long shifts", "Teenagers who feel neither Pakistani nor local"],
    timesNote: "Most offices rest on Saturday and Sunday, the same days as many in Pakistan, so weekend sessions can suit you both.",
    help: [
      { name: "800 HOPE (800 4673)", text: "A free mental support line for the UAE, in Arabic and English. Check its current hours before you rely on it.", url: "https://www.emiratesfoundation.ae/EF/hope" },
      { name: "800 SAKINA (725462)", text: "Abu Dhabi's mental health support line, open day and night.", url: "https://www.mediaoffice.abudhabi/en/health/department-of-health-abu-dhabi-activates-24-7-mental-health-support-hotline-800-sakina/" },
      { name: "Itma'en, 800506", text: "A free, confidential support line in Dubai, in Arabic and English. It was announced as open daily from 9 am to midnight.", url: "https://dubaihealth.ae/w/dubai-health-community-development-authority-and-dubai-health-authority-introduce-the-itma-en-service-to-support-mental-wellbeing-and-quality-of-life-in-dubai" },
      { name: "Dubai Medical Registry", text: "To see someone in person in Dubai, search this official list by speciality and language. Some counsellors are licensed by the Community Development Authority instead.", url: "https://services.dha.gov.ae/sheryan/wps/portal/home/medical-directory" },
    ],
    questions: [
      ["I share a room. How can I have a private session?", "Use headphones and pick a time when your roommates are at work, or sit in a parked car. Tell the therapist at the start if someone may walk in, so you can agree on what to do."],
      ["Can my family in Pakistan join a session?", "Ask when you book. Some therapists see couples or families who join from two countries. Everyone taking part should agree to it."],
    ],
    read: [urdu, fees, sleep],
  },
  "saudi-arabia": {
    timezone: "Asia/Riyadh",
    lifeHeading: "Working for a family you hardly see",
    life: [
      "Many Pakistanis in the Kingdom live apart from their husband, wife or children for years. You may carry every bill and still feel like a visitor when you go home.",
      "If your family is with you, the pressure can look different: long days indoors, school fees, and few relatives to share the load. It helps to say this to someone who is not depending on you.",
    ],
    topics: ["Missing weddings, births and funerals at home", "Trust and jealousy in a marriage kept alive by phone", "Worry about your iqama, sponsor or contract", "Loneliness for women at home all day", "Anger that comes out at the people you love", "Settling back in after a long separation"],
    timesNote: "The weekend is Friday and Saturday. Many people in Pakistan are off on Saturday too, so ask for a Saturday if weekdays are full.",
    help: [
      { name: "Counselling line, 920033360", text: "The National Center for Mental Health Promotion answers calls from anywhere in the Kingdom. The ministry lists daytime and evening hours, so check before you rely on it.", url: "https://www.moh.gov.sa/en/Ministry/Information-and-services/Pages/Psychiatry.aspx" },
      { name: "Ministry of Health, 937", text: "Medical advice by phone, day and night. Ask which languages are available.", url: "https://www.moh.gov.sa/en/937/" },
      { name: "Check a licence", text: "The Saudi Commission for Health Specialties registers health professionals and has a service for verifying a registration.", url: "https://scfhs.org.sa/en" },
    ],
    questions: [
      ["I work shifts. Can I still have regular sessions?", "Often, yes. Send the coordinator your roster and ask for a therapist who can move the time from week to week."],
      ["Can my husband or wife join from Pakistan?", "Ask when you book. Some therapists see couples who join by video from two places. Each of you should agree to take part."],
    ],
    read: [urdu, family, fees],
  },
  qatar: {
    timezone: "Asia/Qatar",
    lifeHeading: "A small community, where news travels",
    life: [
      "In Doha it can feel as if everyone knows someone who knows you. That is good when you need a favour, and hard when you need to talk about your marriage or your mind.",
      "A video session has no waiting room. You can speak from your own room, with a therapist who is not part of your workplace, school or community here.",
    ],
    topics: ["Worry about people finding out", "Shift work, tiredness and no real day off", "A project or contract that is ending", "Couples who only talk about bills and children", "Children changing schools again", "Low mood that began after moving"],
    timesNote: "The weekend is Friday and Saturday. If you both work, a Saturday or a weekday evening may be easiest.",
    help: [
      { name: "National Mental Health Helpline, 16000", text: "Free and confidential. Choose option 4, from 8 am to 6 pm, Saturday to Thursday. Hamad Medical Corporation has said its team includes Urdu speakers, so ask for one.", url: "https://hamad.qa/HMHS" },
      { name: "Check a licence", text: "The Department of Healthcare Professions has a “Find a Registered Healthcare Practitioner” search on its website.", url: "https://dhp.moph.gov.qa/en/Pages/default.aspx" },
    ],
    questions: [
      ["Can I book for my child?", "Yes, as a parent or guardian. Tell the coordinator your child's age and what worries you, and they will check who works with children. For autism or a learning assessment, you may also need a service in Qatar."],
      ["Can I talk to someone after a night shift?", "Tell the coordinator when you sleep and when you are free. Mornings in Qatar fall around midday in Pakistan, which can be easier to arrange than late evenings."],
    ],
    read: [urdu, anxiety, first],
  },
  kuwait: {
    timezone: "Asia/Kuwait",
    lifeHeading: "Years abroad, and always about to go home",
    life: [
      "Some families have lived in Kuwait for decades and still speak of next year in Pakistan. Living between the two can leave you unsettled in both.",
      "News from the region, residency rules and parents growing older can all sit in the background of an ordinary day. You do not have to wait for a crisis to talk about it.",
    ],
    topics: ["Never feeling settled, in Kuwait or in Pakistan", "Worry about news from the region", "Caring for parents from another country", "Grown-up children moving away", "A marriage that has gone quiet", "Tension in the body, headaches or poor sleep"],
    timesNote: "The weekend is Friday and Saturday. Pakistan is ahead of you, so an early evening is easier to arrange than a late one.",
    help: [
      { name: "Kuwait Center for Mental Health, 151", text: "A hotline for questions and psychological guidance, reported in March 2026 as open day and night.", url: "https://www.arabtimesonline.com/news/moh-says-ready-to-address-war-caused-anxiety-stress/" },
      { name: "Check a licence", text: "For care in person, ask the clinic to show the Ministry of Health licence of the person you will see." },
    ],
    questions: [
      ["Can I book for my parents in Pakistan?", "Yes, as long as they know and agree. Give us their name and the best way to reach them. The session will be between them and the therapist."],
      ["What if I travel to Pakistan between sessions?", "You can usually keep the same therapist, because sessions are online. Tell them your travel dates so you can agree new times."],
    ],
    read: [urdu, sleep, fees],
  },
  oman: {
    timezone: "Asia/Muscat",
    lifeHeading: "A calm place, and a mind that is not calm",
    life: [
      "Oman's statistics centre counted 290,816 Pakistanis living in the country at the end of March 2026. Many work long days in construction, trade, health or teaching, some of them far from Muscat.",
      "Life can look peaceful from outside while you worry about work, a loan or someone at home. If you live in a smaller town, there may be nobody near you to talk to in Urdu. Online, that matters less.",
    ],
    topics: ["Living apart from your husband, wife or children", "Work that is uncertain, or pay that comes late", "Loans and family expectations", "Feeling alone in a camp or a small town", "Homesickness that has not passed", "Arguments with in-laws from a distance"],
    timesNote: "The weekend is Friday and Saturday. With only an hour between you, evenings after work can suit both sides.",
    help: [
      { name: "Ministry of Health contact centre, 1212", text: "Ask here about public mental health services. It lists 7:30 am to 9:30 pm, with shorter hours on holidays.", url: "https://moh.gov.om/en/contact-us/" },
      { name: "Al Masarra Hospital, Muscat", text: "The Ministry of Health's hospital for mental health and addiction. It has psychiatry, psychology and emergency services.", url: "https://moh.gov.om/en/hospitals-directorates/hospitals/al-masarra-hospital/" },
      { name: "Check a licence", text: "The Ministry of Health licenses private clinics and the professionals in them. Ask the clinic to show the licence of the person you will see.", url: "https://moh.gov.om/en/hospitals-directorates/directorates-and-centers-at-hq/directorate-general-of-private-health-establishments/" },
    ],
    questions: [
      ["I live outside Muscat. Can I still book?", "Yes. It makes no difference whether you are in Salalah, Sohar, Nizwa or a work site, as long as you have a steady connection and somewhere private."],
      ["My internet is weak. What can I do?", "Test the link with the coordinator before your first session. Sit near the router, close other apps, and agree a backup phone number with your therapist."],
    ],
    read: [urdu, anxiety, fees],
  },
  bahrain: {
    timezone: "Asia/Bahrain",
    lifeHeading: "On a small island, privacy matters",
    life: [
      "Bahrain is friendly and close-knit. You may meet the same people at work, at school and at the mosque, and hesitate to be seen walking into a clinic.",
      "Many people carry two homes in their head. You plan life here, pay for life there, and leave yourself until last. One private hour with a therapist is a place to put some of that down.",
    ],
    topics: ["Keeping a problem private in a small community", "Starting again after changing jobs", "Pressure to support a wide family", "Early married life far from both families", "Stress in a family business or shop", "Feeling flat, tearful or angry without knowing why"],
    timesNote: "The weekend is Friday and Saturday. An early evening in Bahrain is still a reasonable hour in Pakistan.",
    help: [
      { name: "Psychiatric Hospital, Manama", text: "Bahrain's public hospital for mental health. Ask your health centre about a referral, or contact the Ministry of Health for current details.", url: "https://www.moh.gov.bh/Contact/Hotlines?lang=en" },
      { name: "Check a licence", text: "The National Health Regulatory Authority licenses health professionals and publishes lists of those it has licensed.", url: "https://www.nhra.bh/Departments/HCP/" },
    ],
    questions: [
      ["I travel between Bahrain and Saudi Arabia. Is that a problem?", "No. Both countries are on the same time, and your link works in either one. Just make sure you are somewhere private, and not driving."],
      ["Can we have couples counselling if we disagree about needing it?", "One of you can start alone. If your husband or wife is ready later, ask the therapist whether you can continue together."],
    ],
    read: [urdu, family, first],
  },
  uk: {
    timezone: "Europe/London",
    lifeHeading: "Fluent in English, but not about this",
    life: [
      "You may run a business or sit exams in English and still find that the hardest things only come out in Urdu or Punjabi. Translating a feeling can take the life out of it.",
      "There is often a second problem too: explaining the background. With someone who knows what a rishta, a biradari or a joint family is, you can begin with what happened.",
    ],
    topics: ["Pressure around marriage, divorce or remarriage", "Caring for parents while raising children", "Racism, belonging and faith", "A spouse who has newly joined you in the UK", "Work stress, or a business that takes over family life", "Grief for someone who died in Pakistan"],
    timesNote: "Late evenings in the UK are the middle of the night in Pakistan, so ask for a morning, a lunch break or a weekend.",
    help: [
      { name: "NHS Talking Therapies", text: "Free help in England for anxiety and depression. You can refer yourself, without seeing a GP first. Ask about an interpreter if you need one.", url: "https://www.nhs.uk/nhs-services/mental-health-services/find-nhs-talking-therapies-for-anxiety-and-depression/" },
      { name: "Samaritans, 116 123", text: "Someone to listen at any time, free from any phone.", url: "https://www.samaritans.org/how-we-can-help/contact-samaritan/" },
      { name: "Muslim Youth Helpline, 0808 808 2008", text: "Free, confidential support for young Muslims by phone or chat, from 4 pm to 10 pm every day.", url: "https://myh.org.uk/" },
      { name: "UKCP therapist search", text: "To find a therapist registered with the UK Council for Psychotherapy, filter this directory by language. Urdu is listed.", url: "https://www.psychotherapy.org.uk/find-a-therapist/" },
    ],
    questions: [
      ["Why might it cost less than a private therapist here?", "Our therapists set their fees in Pakistani rupees. They are usually not registered in the UK, so compare training as well as price before you choose."],
      ["Can I have sessions while I wait for the NHS?", "Yes. Tell both services, so they can work around each other. If things get worse while you wait, contact your GP or call 111."],
    ],
    read: [urdu, family, first],
  },
  germany: {
    timezone: "Europe/Berlin",
    lifeHeading: "Everything works, and you still feel outside",
    life: [
      "Letters, appointments and grammar can use up all your energy before the day begins. It is tiring to be capable in one language and feel slow in another.",
      "Students and skilled workers often arrive alone. When winter comes and the messages from home get shorter, low mood can creep in quietly. Talking early is easier than waiting until you cannot cope.",
    ],
    topics: ["Loneliness in your first or second winter", "Exams, a blocked account or finding work in time", "Feeling small because of the language", "A spouse waiting for a visa", "Raising children between two cultures", "Asylum, or old fears that have followed you"],
    timesNote: "Late evenings in Germany are the middle of the night in Pakistan, so ask for a morning, a lunch break or a weekend.",
    help: [
      { name: "116117 patient service", text: "Helps you find a first appointment with a licensed psychotherapist. You do not need a referral. The page is in German.", url: "https://www.116117.de/de/psychotherapie.php" },
      { name: "TelefonSeelsorge, 0800 1110111", text: "Someone to listen, free and anonymous, day and night. The website is in German.", url: "https://www.telefonseelsorge.de/" },
      { name: "Muslimisches SeelsorgeTelefon, 030 443 509 821", text: "Trained Muslim volunteers who listen, day and night. Ask which languages are available when you call.", url: "https://www.mutes.de/" },
      { name: "Violence against Women helpline, 116 016", text: "Free and anonymous, day and night, with interpreters for 18 languages.", url: "https://www.hilfetelefon.de/en/" },
    ],
    questions: [
      ["Is there help for students?", "Many universities and student services (Studierendenwerk) offer counselling, often free and sometimes in English. Ask yours. You can use it as well as MindEase, or instead of it."],
      ["Will a session affect my visa or insurance?", "We do not send information to an immigration office or an insurer. If a form asks about your health, answer it honestly and get local advice if you are unsure."],
    ],
    read: [urdu, sleep, first],
  },
  italy: {
    timezone: "Europe/Rome",
    lifeHeading: "The one who left, so the others could stay",
    life: [
      "In many families in Italy, one person came first and worked for years before anyone could join. Living together again is a joy, and it can also bring strangers into one flat.",
      "Children may speak Italian to each other and Urdu or Punjabi to you, and start to translate your life for you. That can change who feels in charge at home.",
    ],
    topics: ["Living together again after years apart", "Children who answer in Italian", "Factory, farm or delivery work that wears you down", "Waiting for papers or a renewal", "Pressure from relatives about marriage", "Being a woman at home with little Italian"],
    timesNote: "Late evenings in Italy are the middle of the night in Pakistan, so ask for a morning, an early afternoon or a weekend.",
    help: [
      { name: "Your medico di base", text: "If you are registered with the health service, your family doctor can tell you about public mental health services near you." },
      { name: "Telefono Amico, 02 2327 2327", text: "Volunteers who listen. The website shows current hours, in Italian.", url: "https://www.telefonoamico.it/" },
      { name: "1522, violence and stalking", text: "A free, anonymous line for women, open day and night. Ask which languages are available.", url: "https://www.1522.eu/" },
      { name: "National register of psychologists", text: "Search the Albo to check that a psychologist in Italy is registered.", url: "https://areariservata.psy.it/albonazionale" },
    ],
    questions: [
      ["My Italian is weak. Is that a problem?", "Not with us. Sessions are in Urdu or English. For a public service in Italy, ask whether a cultural mediator (mediatore culturale) can help."],
      ["Can my teenager have sessions?", "Some therapists work with teenagers. A parent or guardian must agree first. Tell the coordinator the age and which language your child prefers."],
    ],
    read: [urdu, family, first],
  },
  spain: {
    timezone: "Europe/Madrid",
    lifeHeading: "Long days, and little time to talk",
    life: [
      "If you run a shop, drive or work in a kitchen, your free time may start when your family is already asleep. Problems wait for a quiet moment that does not arrive.",
      "Official counts put many of Spain's Pakistanis in Catalonia, where a new arrival meets two languages at once. Outside the big cities, it can be hard to find anyone who speaks Urdu.",
    ],
    topics: ["Seven-day weeks, and guilt about resting", "Worry about papers, or family reunification", "Loneliness when most of your friends are at work", "Money pressure from two countries", "Marriage strain when one of you works nights", "Children growing up in Spanish or Catalan"],
    timesNote: "Late evenings in Spain are the middle of the night in Pakistan, so ask for a morning or an early afternoon. The Canary Islands are one hour behind these times.",
    help: [
      { name: "024", text: "A free line, open day and night, if you are thinking about suicide or worried about someone who is.", url: "https://www.sanidad.gob.es/en/linea024/home.htm" },
      { name: "Your centro de salud", text: "If you are registered with the public health system, your family doctor can refer you to a mental health service near you." },
      { name: "Official psychology colleges", text: "Psychologists in Spain must belong to a Colegio. Use this list to find the one for your region and check a name.", url: "https://www.cop.es/index.php?page=Colegios" },
    ],
    questions: [
      ["I only have time before my shop opens. Is that possible?", "Mornings are a good choice. A session at 9 am in Spain is early afternoon in Pakistan. Ask the coordinator who has regular morning times."],
      ["Can I have a session in Punjabi?", "Some therapists may list Punjabi on their profile. If you prefer it, say so when you book and the coordinator will check who is available."],
    ],
    read: [urdu, sleep, first],
  },
  portugal: {
    timezone: "Europe/Lisbon",
    lifeHeading: "Waiting is a kind of stress too",
    life: [
      "Many people come to Portugal with a clear plan and then wait: for an appointment, a card, or a better job. When you cannot plan, it is easy to lie awake planning anyway.",
      "You may be sharing a flat with people you met last month, and telling your family that all is well. It is a relief to say out loud what the waiting is doing to you.",
    ],
    topics: ["Waiting for an appointment or a residence card", "Living with strangers, and having no privacy", "Doing work below your training", "Debt from the journey here", "Being asked at home when you will bring everyone over", "Deciding whether to stay or move on"],
    timesNote: "Late evenings in Portugal are the middle of the night in Pakistan, so ask for a morning, a lunch break or a weekend.",
    help: [
      { name: "SNS 24, 808 24 24 24", text: "Choose option 4 to speak to a psychologist, day and night. Help is available in English. The page is in Portuguese.", url: "https://www.sns24.gov.pt/pt/servico/aconselhamento-psicologico-no-sns-24/" },
      { name: "1411", text: "The national suicide prevention line, free and open day and night." },
      { name: "Check a psychologist", text: "Psychologists in Portugal must belong to the Ordem dos Psicólogos. You can search its members.", url: "https://www.ordemdospsicologos.pt/pt/membros" },
    ],
    questions: [
      ["Can a session help with my AIMA case?", "Not directly. We cannot give legal advice or write a report for AIMA. A therapist can help you cope with the waiting, and a local migrant support centre (CLAIM) can help with the process."],
      ["I share a room. Where can I talk?", "Try headphones and a time when others are at work, a quiet corner of a park, or a library room. You can also type a few words in the chat if you cannot say them aloud."],
    ],
    read: [urdu, anxiety, first],
  },
} satisfies Record<string, Guide>;
