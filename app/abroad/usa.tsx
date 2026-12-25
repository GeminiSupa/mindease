import { readMore, urduNote } from "./shared";
import type { City, Country } from "./types";

// Population: Pew Research Center, Pakistanis in the U.S. (2023 estimates). Helplines were checked on their own sites on
// 25 December 2026, except 988, whose site could not be opened automatically.
// US states license therapists by where the client is, so every page here has to say that plainly.

const cities: City[] = [
  {
    slug: "new-york",
    name: "New York",
    title: "Urdu-Speaking and Pakistani Therapists Online: New York",
    description: "Looking for a Pakistani or Urdu-speaking therapist in New York? Your options, what a state licence means, local South Asian support and fees in dollars.",
    intro: "From Coney Island Avenue to Jackson Heights and Long Island, Urdu is all around you, and a therapist who speaks it can still be hard to find. Here is how to look, and what we can offer online.",
    themeHeading: "A city full of people, and no one to tell",
    theme: [
      "You may drive nights, study all day or run a shop with your brothers. Everyone is busy surviving, so a sentence like “I am not doing well” never finds a good moment.",
      "The community is close as well. If you worry that an aunty will hear about it before you get home, speaking to someone far outside your circle can feel safer.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Night shifts, long hours and no real rest", "Being the first in the family to grow up here", "Parents who say therapy is for other people", "Marriage pressure, or a marriage under pressure", "Panic on the subway, in traffic or at work"],
    population: "The New York metro area has the largest Pakistani population in the country, about 110,000 people.",
    local: { name: "Sakhi for South Asian Survivors", text: "Support for South Asian survivors of violence. Its helpline is 212-868-6741. Hours vary by day, so check the site.", url: "https://sakhi.org/" },
    questions: [
      ["How do I find a licensed Urdu-speaking therapist in New York?", "Filter a therapist directory by New York State and by Urdu, then look the person up in the state’s online licence search. Your insurer can also list in-network therapists who speak Urdu."],
      ["What time can I talk to someone in Pakistan?", "Pakistan is ten hours ahead in winter and nine in summer. 9 am in New York is early evening there, so mornings are easiest."],
    ],
    match: /anxi|panic|stress|relationship|marri/i,
    related: [["/blog/urdu-speaking-therapist-in-usa", "Finding an Urdu-speaking therapist in the USA"], ["/therapy/anxiety", "Anxiety and panic"]],
  },
  {
    slug: "houston",
    name: "Houston",
    title: "Urdu-Speaking and Pakistani Therapists Online: Houston, Texas",
    description: "Pakistani in Houston and looking for a therapist who speaks Urdu? Compare your options, local crisis lines, Texas licence basics and online fees in dollars.",
    intro: "Houston has one of the largest Pakistani communities in the USA, with mosques, restaurants and family on every side. Private problems can still feel very private.",
    themeHeading: "Doing it all for the family",
    theme: [
      "Many families here built a business from nothing and are proud of it. The price can be a father nobody sees, a mother who never sits down, and children who are told how lucky they are.",
      "You can be grateful and tired at the same time. Saying so to someone neutral is often where change starts.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["A family business that follows you home", "Couples who only talk about work and children", "Teenagers living by two sets of rules", "Caring for parents who have moved in", "Grief, when the funeral was in Pakistan"],
    population: "About 45,000 Pakistanis live in the Houston metro area, and Texas is home to more Pakistanis than any other state.",
    local: { name: "Daya Houston", text: "Support for South Asian survivors of domestic and sexual violence, with a confidential helpline on 713-981-7645.", url: "https://www.dayahouston.org/" },
    questions: [
      ["Is there a local mental health crisis line?", "Yes. The Harris Center’s crisis line is open day and night on 713-970-7000. You can also call or text 988, or call 911 if someone is in danger."],
      ["Can our whole family talk to someone?", "Some of our therapists work with families by video. For a child’s diagnosis, school report or court matter, use a professional licensed in Texas."],
    ],
    match: /famil|child|parent|marri|relationship|grief/i,
    related: [["/therapy/child-and-family", "Children, teens and families"], ["/blog/online-marriage-counselling-in-urdu", "Marriage counselling in Urdu"]],
  },
  {
    slug: "chicago",
    name: "Chicago",
    title: "Urdu-Speaking and Pakistani Therapists Online: Chicago",
    description: "Find Urdu-speaking and Muslim-friendly support in Chicago. Local services, what an Illinois licence means, and online sessions with fees shown in dollars.",
    intro: "Whether you live near Devon Avenue or out in the suburbs, you should not have to choose between being understood and being helped. Start with what is near you, then see what we can add.",
    themeHeading: "Faith, family and your own mind",
    theme: [
      "Some people hear that they only need to pray more. Others are told to leave their faith at the door. Most want neither. They want someone who can hold both.",
      "Chicago is a good place to look. It has services founded by Muslims and South Asians, as well as large hospitals and universities.",
    ],
    topicsHeading: "What you might want to talk about",
    topics: ["Guilt, doubt or feeling judged", "Choosing a partner your parents did not expect", "Low mood in the long winter", "Starting again after divorce", "Feeling split between Desi and American"],
    local: { name: "Apna Ghar", text: "A Chicago organisation for survivors of gender-based violence, with a 24-hour line on 773-334-4663.", url: "https://apnaghar.org/" },
    questions: [
      ["Where can I find a Muslim therapist in Chicago?", "Khalil Center offers professional psychology services that draw on Islamic tradition. You can also search the therapist directory of the Institute for Muslim Mental Health."],
      ["Can I ask for a female therapist?", "Yes. Tell our coordinator, or choose from the profiles yourself."],
    ],
    match: /depress|mood|trauma|relationship|self|anxi/i,
    related: [["/blog/muslim-therapist-online", "How to find a Muslim therapist"], ["/therapy/depression", "Depression and low mood"]],
  },
];

export const usa: Country = {
  slug: "usa",
  name: "the USA",
  areaName: "United States",
  title: "Pakistani and Urdu-Speaking Therapists Online for the USA",
  heading: "Urdu-speaking therapists online for Pakistanis in the USA",
  description: "Looking for a Pakistani or Urdu-speaking therapist in the USA? See your options, what a state licence means, free helplines and online fees in dollars.",
  keywords: ["Pakistani therapist", "Urdu speaking therapist", "Urdu speaking therapist near me", "South Asian therapist", "Desi therapist", "Muslim therapist online", "Pakistani couples therapy"],
  intro: "Talk by video with someone who knows your language and your kind of family. Read what we can and cannot do in the USA first, so you can choose well.",
  concerns: [
    { title: "Marriage and in-laws", text: "Arguments that never end, distance, or two families with opinions.", href: "/blog/online-marriage-counselling-in-urdu", link: readMore },
    { title: "Anxiety and overthinking", text: "A mind that will not switch off, even when life looks fine.", href: "/blog/how-to-stop-overthinking", link: readMore },
    { title: "Faith and mental health", text: "Finding someone who respects what you believe.", href: "/blog/muslim-therapist-online", link: readMore },
  ],
  questions: [
    ["Can a therapist in Pakistan treat me in the USA?", "US states usually require a therapist to be licensed where the client is during the session. Unless a profile says otherwise, assume our therapists do not hold a US licence. For diagnosis, treatment of a serious condition or anything official, choose someone licensed in your state. Ask us before you book if you are unsure."],
    ["How can I find an Urdu-speaking therapist near me?", "Filter a US therapist directory by your state and by Urdu, ask your insurer for in-network names, and check the licence on your state board’s website. We list our own therapists’ languages on their profiles."],
    ["Will my insurance pay?", "Usually not for sessions with us. Plan to pay yourself, and ask your insurer about licensed therapists in your network."],
    ["How much does a session cost?", "Each therapist sets their own fee, usually in Pakistani rupees. The list on this page adds a rough amount in dollars. The coordinator confirms the fee and how to pay before you send any money."],
  ],
  notes: [urduNote],
  currency: "USD",
  money: "dollars",
  times: "Pakistan is nine or ten hours ahead of New York, and more for the rest of the country, so mornings are easiest.",
  timeShort: "Pakistan is 9 to 13 hours ahead",
  cities,
  goodToKnow: [
    { title: "Licences are given by each state", text: "Unless a profile names a US state licence, assume the therapist does not have one. Your state board’s website lets you look up any licence for free." },
    { title: "Some things need a US professional", text: "For medicine, a diagnosis, insurance claims, or a letter for a court, school, employer or immigration case, see someone licensed in your state." },
  ],
  urgentHelp: "If a life is at risk, call 911. For a mental health crisis, call or text 988 at any time.",
  sources: "Population figures: Pew Research Center, 2023 estimates.",
  guide: {
    timezone: "America/New_York",
    lifeHeading: "American outside, Pakistani at home",
    life: [
      "About 680,000 people in the USA identified as Pakistani in 2023. Some arrived last year on a student visa. Others were born here and still translate at the bank for their parents.",
      "Both can feel caught in the middle. You learn to be one person at work and another at dinner, and it takes energy to keep the two apart.",
    ],
    topics: ["Visa, green card or job worries", "Parents and children who misread each other", "Debt, long hours and no holidays", "Dating, rishtas and secrets", "Racism, or being asked where you are really from", "Loneliness in the suburbs"],
    timesNote: "This table shows New York time. In Houston or Chicago, Pakistan is one hour further ahead, and in California three hours further. Mornings and weekends work best.",
    help: [
      { name: "988 Suicide and Crisis Lifeline", text: "Call or text 988, day or night, anywhere in the country. Ask for an interpreter if you need one.", url: "https://988lifeline.org/" },
      { name: "Naseeha, 1-866-627-3342", text: "A free Muslim mental health helpline that lists 24-hour support in several languages, including Urdu and Punjabi.", url: "https://www.naseeha.org/services-1" },
      { name: "Khalil Center", text: "Professional psychology services that draw on Islamic tradition.", url: "https://khalilcenter.com/" },
      { name: "FindTreatment.gov", text: "The US government’s search for mental health and addiction services near you, including low-cost options.", url: "https://findtreatment.gov/" },
    ],
    questions: [
      ["Can I book for my parents in Pakistan?", "Yes, as long as they know and agree. The session will be between them and the therapist."],
      ["What can your therapists help me with, then?", "Many people want a private conversation in Urdu about stress, family or marriage, or support for a relative in Pakistan. Tell us what you need and which state you are in, and we will tell you honestly whether we are a good fit."],
    ],
    read: [["/blog/urdu-speaking-therapist-in-usa", "Finding an Urdu-speaking therapist in the USA"], ["/blog/muslim-therapist-online", "How to find a Muslim therapist"], ["/blog/long-distance-marriage-husband-abroad", "Long-distance marriage"]],
  },
};
