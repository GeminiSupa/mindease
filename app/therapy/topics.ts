// Plain-language pages for the concerns people search for. General information only:
// no outcome promises, statistics or claims about MindEase that the site cannot back up.

export type Topic = {
  slug: string;
  name: string;
  title: string;
  heading: string;
  description: string;
  intro: string;
  signs: string[];
  help: string[];
  firstSession: string;
  questions: Array<[string, string]>;
  /** Matched against the focus areas therapists list on their own profiles. */
  match: RegExp;
  /** Of those, the therapists who list exactly this come first. */
  first?: RegExp;
  /** Replaces the usual heading when the match is a related area, not this exact one. */
  listHeading?: string;
  selfCheck?: [string, string];
  note?: string;
  /** A longer article on the same concern. */
  guide?: [string, string];
};

/** The name inside a sentence: "anxiety and panic", but "OCD and unwanted thoughts". */
export const inSentence = (topic: Topic) => topic.name.replace(/^[A-Z](?=[a-z])/, (letter) => letter.toLowerCase());

export const topics: Topic[] = [
  {
    slug: "anxiety",
    name: "Anxiety and panic",
    title: "Online Anxiety Therapy in Pakistan",
    heading: "Online therapy for anxiety and panic",
    description: "Talk to a psychologist online about worry, panic attacks, fears or overthinking. See therapists who work with anxiety, their fees and languages.",
    intro: "Everyone worries. It may be time to talk to someone when worry is hard to switch off, when panic comes without warning, or when you start avoiding places, people or tasks because of fear.",
    signs: ["Worry that is hard to control on most days", "A racing heart, tight chest, sweating or shaking", "Panic attacks, or fear of the next one", "Avoiding travel, crowds, calls or meetings", "Poor sleep, tiredness or trouble concentrating"],
    help: ["Notice what sets off your anxiety and what keeps it going", "Question anxious thoughts instead of arguing with them all day", "Face avoided situations in small steps that you agree together", "Practise ways to settle your body during panic"],
    firstSession: "Your therapist will ask when the anxiety started, what it stops you doing, your health and sleep, and what you would like to change first.",
    questions: [
      ["Can anxiety be treated online?", "Many people do talking therapy for anxiety by video. Cognitive behavioural therapy (CBT) is commonly used and suits online sessions because much of the practice happens in daily life. Your therapist will tell you if in-person care would be better for you."],
      ["Do I need medicine?", "Some people choose medicine, some choose therapy, and some use both. Psychologists do not prescribe. If medicine may help, speak to a psychiatrist or your doctor."],
      ["Could it be a physical problem?", "Chest pain, fainting or trouble breathing should be checked by a doctor first, especially if they are new."],
    ],
    match: /anxi|panic|ocd|phobia|cbt/i,
    selfCheck: ["anxiety-patterns", "Try the anxiety self-check"],
    guide: ["/blog/anxiety-symptoms-and-how-therapy-helps", "Anxiety symptoms, causes and how therapy can help"],
  },
  {
    slug: "depression",
    name: "Depression and low mood",
    title: "Online Depression Therapy in Pakistan",
    heading: "Online therapy for depression in Pakistan",
    description: "Speak to a psychologist online about low mood, lost interest, sleep or energy. Compare therapists who work with depression by fee and language.",
    intro: "Depression is more than a bad day. It can make ordinary things such as getting up, eating, praying, studying or talking to family feel heavy. It is a health problem, not a weakness.",
    signs: ["Feeling low, empty or irritable most of the day for two weeks or more", "Losing interest in things you used to enjoy", "Sleeping or eating much more or much less than usual", "Feeling worthless or guilty", "Trouble concentrating or making decisions"],
    help: ["Understand how mood, thoughts, sleep and routine affect each other", "Bring back small, meaningful activities step by step", "Work on harsh self-criticism", "Make a plan for difficult days and for staying well"],
    firstSession: "Your therapist will ask about your mood, daily life, health, support at home, and whether you have thoughts of harming yourself. These questions are routine and help to keep you safe.",
    questions: [
      ["How long does therapy for depression take?", "It depends on you and how things are going. Ask your therapist how many sessions they suggest and when you will review progress together."],
      ["I do not have the energy to start. What should I do?", "Send a short message. One sentence is enough, and a coordinator can do the matching for you."],
      ["Will my family find out?", "Your therapist does not tell your family about your sessions without your permission. The main exception is when someone's safety is at serious risk. Ask about this in your first session."],
    ],
    match: /depress|mood|bi ?polar/i,
    selfCheck: ["low-mood-functioning", "Try the low mood self-check"],
    guide: ["/blog/depression-therapy-in-pakistan", "Depression signs, treatment options and where to start"],
    note: "If you are thinking about ending your life or harming yourself, do not wait for an appointment. Go to the nearest hospital emergency department, call your local emergency number, or stay with someone you trust.",
  },
  {
    slug: "relationships",
    name: "Relationships and marriage",
    title: "Online Marriage and Relationship Counselling in Pakistan",
    heading: "Online relationship and marriage counselling",
    description: "Online counselling for couples and individuals dealing with conflict, trust, communication or in-law pressure. Compare therapists by fee and language.",
    intro: "Most couples argue. Counselling can help when the same fight keeps coming back, when you have stopped talking, or when trust has been broken. You can come as a couple or on your own.",
    signs: ["The same argument repeats and never ends well", "Long silences, sarcasm or shouting", "Broken trust, secrecy or jealousy", "Pressure from in-laws, money or living abroad", "Thinking about separation and not sure what to do"],
    help: ["Slow arguments down so both people can be heard", "See the pattern you are both caught in, instead of who is to blame", "Agree on boundaries with family, money and parenting", "Decide the next step with a clear head, whether you stay together or not"],
    firstSession: "The counsellor will ask what brings you now, what each person hopes for, and how arguments usually go. They do not take sides and will not tell you to stay or to leave.",
    questions: [
      ["Can we join from two different places?", "Tell the coordinator when you book, for example if one of you lives abroad. They will confirm whether the therapist can arrange it."],
      ["What if my partner refuses to come?", "You can start alone. Individual sessions can still help you decide how you want to respond and what you need."],
      ["Is couples counselling right when there is violence?", "If you are afraid of your partner, joint sessions may not be safe. Ask to speak alone first. If you are in danger now, contact local emergency services."],
    ],
    match: /relationship|marri|marital|couple/i,
    selfCheck: ["relationship-adjustment", "Try the relationship self-check"],
    guide: ["/blog/online-marriage-counselling-in-urdu", "Online marriage counselling in Urdu: how it works for couples"],
  },
  {
    slug: "child-and-family",
    name: "Children, teens and families",
    title: "Online Child Psychologist and Family Therapy in Pakistan",
    heading: "Online support for children, teens and families",
    description: "Speak online to a psychologist about a child's behaviour, school, autism, emotions or family conflict. Compare therapists by focus, fee and language.",
    intro: "Children often show distress through behaviour rather than words. Talking to a specialist early can help you understand what is happening and what to try at home.",
    signs: ["Sudden changes in behaviour, sleep or school results", "Strong fears, anger or withdrawal", "Questions about autism, attention or learning", "Arguments at home that affect the children", "A big change such as a move, loss or separation"],
    help: ["Help parents respond to difficult behaviour in a calm, steady way", "Give teenagers a private place to talk", "Improve how the family handles conflict", "Advise when a full in-person assessment is needed"],
    firstSession: "With younger children, the first session is usually with the parents. The therapist will ask about development, school, health and family life, and then suggest how to involve the child.",
    questions: [
      ["Can a child be diagnosed online?", "Often not fully. An online session can help you understand your concerns and plan the next step. Autism, learning and attention assessments usually need in-person testing."],
      ["Does a parent need to be present?", "For younger children, yes. For teenagers, the therapist will agree with you both what stays private and what must be shared for safety."],
      ["Can the school be involved?", "Only with your permission. Ask the therapist what a letter or report would involve."],
    ],
    match: /child|adolesc|teen|famil|parent|school|autis/i,
    selfCheck: ["family-support", "Try the family self-check"],
    guide: ["/blog/when-to-take-child-to-psychologist", "When should you take your child to a psychologist?"],
  },
  {
    slug: "stress-and-burnout",
    name: "Stress and burnout",
    title: "Online Therapy for Stress and Burnout in Pakistan",
    heading: "Online therapy for stress and burnout",
    description: "Online sessions for students, professionals, parents and caregivers under pressure. Compare therapists who work with stress by fee and language.",
    intro: "Stress becomes a problem when rest no longer helps. Burnout can leave you exhausted, distant from work or study, and feeling that nothing you do is enough.",
    signs: ["Tired even after sleep or a day off", "Irritable with people you care about", "Headaches, stomach trouble or tense muscles", "Dreading work, study or caring duties", "Using food, screens or other habits to switch off"],
    help: ["Sort what you can change from what you cannot", "Set limits at work and at home without guilt", "Rebuild sleep, breaks and routine", "Work on perfectionism and constant self-pressure"],
    firstSession: "Your therapist will ask about your workload, sleep, health and support, and help you choose one or two changes that are realistic this week.",
    questions: [
      ["Is it stress or depression?", "They can look alike and can happen together. A therapist can help you tell the difference and decide what to do."],
      ["I have very little time. Is it still possible?", "Sessions are online, so there is no travel. Tell us if you need evenings or weekends and we will look for a match."],
      ["Will my employer know?", "No. If you book for yourself, we do not contact your employer."],
    ],
    match: /stress|burnout|anger|career|anxi/i,
    selfCheck: ["stress-load", "Try the stress self-check"],
    guide: ["/blog/how-to-stop-overthinking", "How to stop overthinking, day and night"],
  },
  {
    slug: "trauma-and-grief",
    name: "Trauma and grief",
    title: "Online Trauma and Grief Therapy in Pakistan",
    heading: "Online therapy for trauma and grief",
    description: "Talk privately online about a loss, abuse, an accident or another painful experience, at your own pace. See MindEase therapists, fees and languages.",
    intro: "After a loss or a frightening experience, it is normal to feel shaken. Some people recover with time and support. Others stay stuck in memories, fear, anger or numbness and need more help.",
    signs: ["Memories, dreams or images that return when you do not want them", "Avoiding reminders of what happened", "Feeling on guard, jumpy or numb", "Grief that does not ease, or that you cannot talk about", "Guilt or shame about something that was done to you"],
    help: ["Feel safer and steadier before talking about details", "Make sense of what happened at your own pace", "Reduce the hold of memories and reminders", "Find a way to carry a loss and still live your life"],
    firstSession: "You do not have to tell the whole story. Your therapist will ask how you are now, what helps you feel safe, and what you would like from therapy. You can stop or slow down at any time.",
    questions: [
      ["Do I have to describe what happened?", "No. You decide what to share and when. Several approaches do not need every detail."],
      ["Can I ask for a female or male therapist?", "Yes. Tell us your preference when you book and we will look for a match."],
      ["Is online therapy safe for trauma?", "It can be. Choose a private place and agree with your therapist what to do if you feel overwhelmed. If you are still in danger, get help locally first."],
    ],
    match: /trauma|ptsd|grief|loss|abuse/i,
    selfCheck: ["grounding-recovery", "Try the grounding self-check"],
    guide: ["/blog/how-to-cope-with-grief", "How to cope with grief after losing someone you love"],
  },
  {
    slug: "ocd",
    name: "OCD and unwanted thoughts",
    title: "Online OCD and Waswas Therapy in Pakistan",
    heading: "Online therapy for OCD and waswas",
    description: "Stuck in washing, checking, repeating wudu or thoughts you hate? See how OCD therapy works online, and compare therapists by fee and language.",
    intro: "OCD is a loop of unwanted thoughts and actions you feel you must repeat. Many people know it as waswas or wahm. It is a health condition, not weak faith, and it can be treated.",
    signs: ["Washing, cleaning or checking again and again", "Repeating wudu, ghusl or prayers because they never feel right", "Frightening, sexual or religious thoughts that go against what you value", "Asking others many times whether something is safe or clean", "Losing an hour or more a day to it, or avoiding places and people"],
    help: ["Understand the loop that keeps the doubt alive", "Face feared situations in small steps that you agree together", "Practise leaving out the ritual until the fear falls by itself", "Help your family support you without joining in"],
    firstSession: "Your therapist will ask what the thoughts and rituals are, how much time they take and what you avoid. You can say as much or as little as you like at first. They have heard thoughts like these before.",
    questions: [
      ["Which therapy is used for OCD?", "Usually cognitive behavioural therapy with exposure and response prevention, called ERP. Not every therapist is trained in it, so ask about their experience with OCD before you book."],
      ["Do I need medicine for OCD?", "Some people improve with therapy, some need medicine and some use both. Only a doctor can prescribe. Speak to a psychiatrist if your symptoms are severe or therapy alone is not enough."],
      ["Is it OCD or waswas?", "Passing doubts are common and need no treatment. If they take up much of your day, cause real distress or stop you from living normally, ask a professional. You can ask a scholar you trust about the religious side."],
      ["Will the therapist think I am a bad person?", "No. Unwanted thoughts are a known symptom of OCD, and they upset you because you do not want them."],
    ],
    match: /\bocd\b|obsess|anxi/i,
    first: /\bocd\b|obsess/i,
    listHeading: "Therapists who work with OCD or anxiety",
    selfCheck: ["unwanted-thoughts", "Try the unwanted thoughts self-check"],
    guide: ["/blog/ocd-waswas-treatment", "OCD and waswas: signs, treatment and how to get help"],
  },
  {
    slug: "anger-management",
    name: "Anger management",
    title: "Online Anger Management Therapy in Pakistan",
    heading: "Online therapy for anger",
    description: "Anger hurting your marriage, work or children? Talk privately online to a therapist about triggers and new ways to respond. See fees and languages.",
    intro: "Anger is a normal feeling. It becomes a problem when it comes too fast, too often, or frightens the people you love. You can learn to respond differently, and asking for help is a strong first step.",
    signs: ["Shouting or breaking things, then regretting it", "Family members who go quiet or careful around you", "Trouble at work because of your temper", "Staying angry for hours over small things", "Feeling low, worried or exhausted underneath the anger"],
    help: ["Spot the early signs in your body and thoughts", "Step away and come back without making it worse", "Work on the stress, hurt or low mood underneath", "Say what you need, and repair things after an argument"],
    firstSession: "Your therapist will ask about recent times you lost your temper, what happens just before, and whether anyone has been hurt or is afraid. The aim is to understand it and keep everyone safe, not to shame you.",
    questions: [
      ["Can anger really change?", "Many people learn to notice it earlier and choose a different response. It takes practice between sessions, and honesty about what happens at home."],
      ["My husband or wife has the anger problem. Can I come?", "Yes, you can come alone to talk about how it affects you and what you want to do. You are not responsible for controlling another person's anger."],
      ["What if there is violence at home?", "Safety comes first, and couples sessions may not be safe. Ask to speak alone. In danger, call 15 or your local emergency number. In Punjab, women can also call 1043 at any hour."],
    ],
    match: /anger|stress|relationship|marital/i,
    first: /anger/i,
    listHeading: "Therapists who work with anger, stress or conflict",
    selfCheck: ["anger-response", "Try the anger self-check"],
    guide: ["/blog/how-to-control-anger", "How to control anger, in the moment and long term"],
  },
  {
    slug: "postnatal-depression",
    name: "Depression after having a baby",
    title: "Postnatal Depression Therapy Online in Pakistan",
    heading: "Online help for postnatal depression",
    description: "Low, numb or anxious after having a baby? Talk to a therapist by video from home, with your baby beside you. See signs, treatment, fees and languages.",
    intro: "A new baby can bring love and also a sadness you did not expect. Depression after birth is common and treatable, and it does not make you a bad mother.",
    signs: ["Low mood or crying that lasts longer than two weeks", "Feeling guilty, hopeless or like a bad mother", "Constant worry about the baby", "Not sleeping even when the baby sleeps", "Feeling distant from your baby, your husband or yourself"],
    help: ["Put words to what you feel without being judged", "Ease guilt, worry and harsh self-criticism", "Plan rest and practical help with your family", "Decide when to involve a doctor"],
    firstSession: "Your therapist will ask about the birth, sleep, feeding, support at home and your mood, and whether you have had thoughts of harming yourself or the baby. These questions are routine and help to keep you both safe. You can pause to feed or settle the baby.",
    questions: [
      ["How is this different from the baby blues?", "The baby blues come in the first days after birth and usually pass within two weeks. If you feel low for longer, or it is getting worse, ask for help."],
      ["I am breastfeeding. Can I still get treatment?", "Yes. Talking therapy does not affect your milk. If you need medicine, tell the doctor that you are breastfeeding so they can choose a suitable one."],
      ["Can my husband join?", "Yes, if you would like that. Partners often want to help and do not know how. Tell the coordinator when you book."],
      ["Can I ask for a female therapist?", "Yes. Choose from the profiles, or tell the coordinator."],
    ],
    match: /depress|mood|postnatal|postpartum|maternal/i,
    first: /postnatal|postpartum|maternal/i,
    listHeading: "Therapists who work with depression",
    guide: ["/blog/postnatal-depression-signs-and-help", "Postnatal depression: signs, treatment and how family can help"],
    note: "Get help straight away if you have thoughts of harming yourself or your baby, see or hear things others do not, or feel suddenly very confused or restless. Call 1122 in Pakistan or your local emergency number, or go to the nearest hospital. Someone should stay with you and the baby.",
  },
  {
    slug: "sexual-health",
    name: "Sexual and intimacy problems",
    title: "Online Therapy for Sexual and Intimacy Problems in Pakistan",
    heading: "Private online help for sexual and intimacy problems",
    description: "Talk privately online about performance anxiety, low desire, painful sex or distance in marriage. Compare therapists who work with couples, by fee and language.",
    intro: "Many adults and couples have difficulties with sex or closeness at some point, and few feel able to talk about them. Stress, anxiety, health, pain, past experiences and problems in the relationship can all play a part. You can talk about it here without being judged.",
    signs: ["Worry about performance that makes you avoid closeness", "Loss of desire, or very different levels of desire between you", "Fear, tightness or pain that makes sex difficult", "A marriage that has not been consummated, or closeness that has stopped", "Shame, silence or arguments about intimacy"],
    help: ["Lower the anxiety and pressure around intimacy", "Talk with your partner about needs, limits and consent", "Work through shame, fear or a painful experience at your own pace", "Know when a medical check should come first"],
    firstSession: "Your therapist will ask what is worrying you, how long it has been going on, your general health and how it affects you or your relationship. You choose how much detail to share, and you can come alone or as a couple.",
    questions: [
      ["Should I see a doctor or a therapist first?", "See a doctor first for pain, bleeding, erection problems or a sudden change. Erection problems can sometimes be an early sign of diabetes or heart disease. Therapy can help when anxiety, stress or the relationship plays a part, and many people need both."],
      ["Will it stay private?", "Your therapist keeps what you share confidential, except in rare situations such as a serious risk to someone's safety. Choose a place for the call where you cannot be overheard."],
      ["Can I ask for a male or female therapist?", "Yes. Tell us your preference when you book and we will look for a match."],
      ["Does the therapist examine me?", "No. Sessions are conversation only. A therapist will never ask you to undress or to do anything sexual. If that ever happens, end the call and tell us."],
    ],
    match: /sexual (?!abuse)|intima|marital|marri|couple|relationship/i,
    listHeading: "Therapists who work with couples and relationships",
    selfCheck: ["intimacy-wellbeing", "Try the intimacy self-check"],
    guide: ["/blog/performance-anxiety-and-intimacy-in-marriage", "Performance anxiety and intimacy problems in marriage"],
    note: "This page is for adults. If someone is forcing or pressuring you into sex, including a spouse, that is not something to fix by trying harder. Contact someone you trust or local emergency services if you are in danger.",
  },
  {
    slug: "porn-addiction",
    name: "Pornography and compulsive habits",
    title: "Porn Addiction Help Online in Pakistan",
    heading: "Private online help for porn addiction",
    description: "Struggling to stop watching porn? Talk privately online to a therapist about urges, shame and its effect on your marriage or studies. See fees and languages.",
    intro: "If you keep going back to pornography after deciding to stop, you are not the only one, and shame alone rarely helps. Therapy looks at what sets off the urge, what it does for you and how to build a life in which it has less power.",
    signs: ["Trying to stop or cut down again and again", "Losing sleep, work or study time", "Needing more time or stronger material than before", "Hiding it, or conflict with your spouse because of it", "Using it to escape stress, loneliness or low mood"],
    help: ["Spot triggers and plan for the moments that are hardest", "Handle urges without giving in or hating yourself", "Treat the stress, anxiety or loneliness underneath", "Rebuild trust and closeness with your spouse"],
    firstSession: "Your therapist will ask how long this has been a problem, when it is strongest and what you want to change. You do not need to describe what you watch.",
    questions: [
      ["Is porn addiction a real diagnosis?", "Experts do not all agree on the word addiction. The World Health Organization does recognise compulsive sexual behaviour disorder, in which a person cannot control sexual urges over a long time and it harms their life. You do not need a diagnosis to get help."],
      ["Will I be judged?", "A professional therapist's job is to understand and help, not to shame you. You can also talk about your faith and values if they matter to you."],
      ["I found out my husband or wife watches porn. Can I talk to someone?", "Yes. You can come on your own to talk about hurt and trust, or together if you both agree and feel safe."],
    ],
    match: /porn|addict|compuls/i,
    selfCheck: ["pornography-control", "Try the private self-check"],
    guide: ["/blog/how-to-stop-porn-addiction", "How to stop porn addiction: signs, triggers and steps that help"],
    note: "This page is for adults. If you are under 18 and worried about this, talk to a parent, a school counsellor or another adult you trust.",
  },
];
