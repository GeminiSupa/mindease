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
  selfCheck?: [string, string];
  note?: string;
  /** A longer article on the same concern. */
  guide?: [string, string];
};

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
  },
];
