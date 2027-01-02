import { chineseArticles } from "./articles/chinese";
import { englishArticles } from "./articles/english";
import { gettingHelpArticles } from "./articles/english-getting-help";
import { pakistanArticles } from "./articles/english-pakistan";
import { japaneseArticles } from "./articles/japanese";
import { romanUrduArticles } from "./articles/roman-urdu";
import { urduArticles } from "./articles/urdu";
import { blogLang, blogLanguages, type BlogLang } from "./languages";

const SUPABASE_URL =
  process.env.SUPABASE_URL ??
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  "https://lhcjubkyyikirliafwfd.supabase.co";
const SUPABASE_ANON_KEY =
  process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const PUBLIC_READ_KEY = SUPABASE_SERVICE_ROLE_KEY ?? SUPABASE_ANON_KEY;

export type BlogPost = {
  id: string;
  title: string;
  slug: string;
  excerpt?: string;
  body?: string;
  image_url?: string;
  published_at?: string;
  updated_at?: string;
  /** Title and description for search results, when they differ from the ones readers see. */
  seo_title?: string;
  seo_description?: string;
  /** Slug of the matching /therapy page, so the article lists therapists who work with that concern. */
  topic?: string;
  /** Left out for English. */
  lang?: BlogLang;
  /** Articles that say the same thing in different languages share this name, for hreflang. */
  translationOf?: string;
};

export const fallbackPosts: BlogPost[] = [
  ...englishArticles,
  ...pakistanArticles,
  ...gettingHelpArticles,
  ...urduArticles,
  ...romanUrduArticles,
  ...chineseArticles,
  ...japaneseArticles,
  {
    id: "how-to-stop-porn-addiction",
    slug: "how-to-stop-porn-addiction",
    title: "How to stop porn addiction: signs, triggers and steps that help",
    excerpt:
      "Trying to quit porn but keep going back? Learn the signs of a problem, what triggers the urge, practical steps to stop and how private online therapy can help.",
    topic: "porn-addiction",
    translationOf: "how-to-stop-porn-addiction",
    body: `You promise yourself it was the last time. A few days later, you are tired, alone and awake at 1 am, and it happens again. Then comes the guilt. If this is your pattern, you are not the only one, and it does not mean you are a bad person. It does mean that willpower and shame on their own are not enough.

This guide is for adults. It explains when pornography use becomes a problem, why it is hard to stop and what actually helps.

**Is porn addiction real?**

Many people use the word addiction, although experts do not all agree on it. The World Health Organization recognises a condition called compulsive sexual behaviour disorder. It describes a long-lasting difficulty controlling sexual urges that harms a person's life.

Not everyone who watches pornography has this disorder. Some people feel strong guilt because it goes against their values, even when their use is not out of control. Both situations are worth talking about, and the help may be different.

**Signs that it has become a problem**

- You have tried to stop or cut down many times and could not
- It takes time from sleep, work, study, prayer or family
- You need more time or stronger material than before
- You use it mainly to escape stress, loneliness, boredom or low mood
- You hide it, lie about it or feel constantly afraid of being found out
- It is affecting closeness, trust or your sex life with your spouse

Our private [pornography use and control check](/self-tests/pornography-control) has five short questions. It never asks what you watch, and your answers stay on your device.

**Why is it so hard to stop?**

The habit usually follows a loop. A trigger, such as stress, an argument, boredom or scrolling in bed, brings discomfort. Pornography gives quick relief. Then guilt arrives, which is itself uncomfortable, and so the loop starts again. This is why hating yourself tends to feed the habit instead of ending it.

**Steps that can help you stop**

1. Know your trigger times. For one week, write down when the urge comes, where you are and what you were feeling. Patterns appear quickly.
2. Change the setting. Charge your phone outside the bedroom, use a website blocker and avoid being online alone late at night.
3. Ride out the urge. An urge rises, peaks and falls. Wait ten minutes, get up, wash your face, pray, walk or call someone.
4. Replace it, do not just remove it. Plan something for your risky hours, such as exercise, a class, time with friends or proper sleep.
5. Work on what is underneath. [Anxiety](/therapy/anxiety), [low mood](/therapy/depression) and [stress](/therapy/stress-and-burnout) often drive the habit.
6. Treat a slip as information. Ask what set it off and adjust your plan. One slip does not cancel your progress.
7. Tell one safe person, or a professional. Secrecy gives the habit much of its power.

**If you are married**

Discovering pornography use can feel like a betrayal for a husband or wife, and shame can make the other person defensive. Try not to have the whole conversation in the heat of the moment. Honesty, patience and clear agreements help more than checking phones. [Relationship counselling](/therapy/relationships) can give you both a calmer place to talk. If closeness itself has become difficult, read about [intimacy problems in marriage](/blog/performance-anxiety-and-intimacy-in-marriage).

**Faith, guilt and getting help**

For many people in Pakistan, faith is an important reason to stop. Healthy guilt can guide you towards change. Constant shame that tells you that you are worthless usually keeps you stuck. Seeking professional help can sit alongside prayer and tawbah. A therapist can respect your beliefs without lecturing you.

**How therapy for porn addiction works**

A therapist will help you understand your own loop, plan for high-risk moments, change the thoughts that lead to a slip and treat any anxiety, depression or loneliness underneath. Cognitive behavioural therapy (CBT) is one approach often used. You do not need to describe what you watch. Our guide to [porn addiction therapy](/blog/porn-addiction-therapy) goes through the sessions step by step and looks at what the research found.

With MindEase, you can speak by private video from home. See [who works with pornography and compulsive habits](/therapy/porn-addiction), compare fees and languages, and [book a session](/book) when you are ready. You confirm the therapist, time and fee before you pay.

**When to get help quickly**

Contact a professional soon if you feel hopeless, if you are taking risks that could harm you or others, or if you are being blackmailed over images or messages. If you are thinking about harming yourself, contact local emergency services now (1122 in many parts of Pakistan) or go to the nearest hospital emergency department.

**Frequently asked questions**

Can porn addiction be treated? Yes, many people gain control with a clear plan and support. Therapy can help you manage urges and deal with the stress, anxiety or loneliness behind them.

How long does it take to stop watching porn? There is no fixed number of days. Many people need several weeks or months to build new habits, and slips are common along the way. Look for steady progress rather than a perfect record.

Can porn cause problems in marriage? It can, especially when there is secrecy, broken agreements or less closeness. Couples can work through this with honest conversation and, if needed, counselling.

Is online therapy for porn addiction private? Sessions take place by private video link, and your therapist keeps what you share confidential, except in rare situations such as a serious risk to someone's safety.`,
    image_url:
      "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&q=80&w=900&h=540",
    published_at: "2026-12-23T19:30:00.000Z",
  },
  {
    id: "performance-anxiety-and-intimacy-in-marriage",
    slug: "performance-anxiety-and-intimacy-in-marriage",
    title: "Performance anxiety and intimacy problems in marriage: what helps",
    excerpt:
      "Performance anxiety, low desire or painful sex in marriage are common and can be helped. Learn the causes, when to see a doctor and how private therapy can help.",
    topic: "sexual-health",
    body: `Few people in Pakistan are taught how to talk about sex, even after they marry. So when something is difficult, many couples stay silent, blame themselves or look for a quick fix online. Problems with intimacy are common, they are nobody's fault, and most can be helped.

This guide is for adults. It explains common difficulties, when to see a doctor and how talking to a therapist can help.

**Common intimacy problems in marriage**

- Performance anxiety: worrying so much about how things will go that your body does not respond
- Erection problems, or finishing sooner than you would like
- Low desire, or very different levels of desire between husband and wife
- Pain, fear or tightness that makes sex difficult or impossible
- A marriage that has not been consummated, sometimes for months or years
- Closeness that faded after a baby, an illness, a loss or years of arguments

**What is performance anxiety?**

Performance anxiety is a loop. You worry that you will fail, so your body goes into alarm. Alarm makes arousal difficult. When things do not go well, the worry grows for next time, and soon you may avoid closeness altogether. It can affect men and women, and it is common in newly married couples who feel watched, rushed or expected to know everything.

**What causes these problems?**

Often there is more than one cause:

- Health: diabetes, high blood pressure, heart disease, hormone changes, pregnancy and birth, and some medicines
- Mind: [anxiety](/therapy/anxiety), [depression](/therapy/depression), stress, tiredness and shame
- Relationship: unresolved arguments, lack of privacy in a joint family, or feeling criticised
- Past experiences: fear-based messages about sex, or [abuse and trauma](/therapy/trauma-and-grief)

**When to see a doctor first**

See a qualified doctor for pain, bleeding, erection problems, a sudden change or any symptom that worries you. Erection problems can sometimes be an early sign of diabetes or heart disease, so a check-up matters. A gynaecologist can help with pain, and a urologist with erection problems.

Be careful with pills, oils and "guaranteed" cures sold online or by unqualified sellers. Some contain hidden medicines that can be dangerous, especially with heart or blood pressure treatment.

**What couples can try at home**

1. Talk about it at a calm time, not in bed and not during an argument.
2. Take the pressure off. Agree to spend time being affectionate without any goal for a few weeks.
3. Say what feels good, what does not and what worries you. Use "I feel" rather than "you never".
4. Protect privacy and rest. Exhaustion and thin walls affect everyone.
5. Never push through pain, and never pressure each other. Both of you must be free to say no, in marriage too.

**How therapy can help**

A therapist can help you break the anxiety loop, talk to each other without blame and work through fear, shame or a painful experience. If a doctor finds a physical cause, therapy can still help with the worry and distance it created. Sessions are conversation only. You choose how much to share, and you can come alone or as a couple.

At MindEase, you can talk by private video in Urdu or English. Read more about [online help for sexual and intimacy problems](/therapy/sexual-health), compare [therapists and fees](/therapists), or [book a session](/book) and tell our coordinator if you prefer a male or female therapist.

Not ready to talk? Try the private [intimacy and sexual wellbeing check](/self-tests/intimacy-wellbeing) or the [marriage health check](/self-tests/marriage-health). If pornography is part of the problem, read [how to stop porn addiction](/blog/how-to-stop-porn-addiction) and [how therapy for porn addiction helps](/blog/porn-addiction-therapy).

**If you do not feel safe**

If your spouse forces, threatens or hurts you, this is not an intimacy problem to solve together. It is not your fault. Speak to someone you trust or a therapist alone, and contact local emergency services if you are in danger (15 for police or 1122 for rescue in many parts of Pakistan).

**Frequently asked questions**

Is performance anxiety common in newly married couples? Yes. Tiredness, pressure and little privacy make the first weeks stressful for many couples. Patience, honest talk and less pressure often help. Get support if it continues.

Can performance anxiety be cured without medicine? Often, yes, when anxiety is the main cause. Therapy can help you break the cycle of worry. See a doctor as well, to rule out a physical cause.

What if sex is painful? Do not push through it. See a gynaecologist or another qualified doctor. Pain is a real medical concern and is often treatable, sometimes with physiotherapy and therapy together.

Can I come to therapy without my husband or wife? Yes. Many people start alone. Your therapist can help you decide whether, and how, to involve your spouse later.

Is it embarrassing to talk about this with a therapist? Many people feel nervous at first. You can start with one sentence, such as "we are having trouble with closeness". You decide how much detail to give.`,
    image_url:
      "https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&q=80&w=900&h=540",
    published_at: "2026-12-23T19:00:00.000Z",
  },
  {
    id: "depression-therapy-in-pakistan",
    slug: "depression-therapy-in-pakistan",
    title: "Depression therapy in Pakistan: signs, treatment and where to start",
    excerpt:
      "Looking for depression therapy in Pakistan? Learn the signs, how therapy and medicine differ, what sessions involve, what to ask about fees and how to start online.",
    topic: "depression",
    body: `You get through the day, but everything feels heavier than it should. Things you used to enjoy no longer interest you. People may tell you to be grateful, pray more or keep busy, and you may already be trying. Depression is a health condition. It is not laziness, weak faith or a lack of willpower, and it can be treated.

This guide explains the signs of depression, the treatment options in Pakistan, what happens in therapy and how to take a first step from home.

**Is it sadness or depression?**

Sadness usually has a reason and eases with time, rest and support. Depression lasts longer and reaches into daily life. Professionals usually look for a low mood or a loss of interest on most days for at least two weeks, together with other changes such as:

- Sleeping or eating much more or much less than usual
- Tiredness that rest does not fix
- Trouble concentrating, studying or making decisions
- Feeling guilty, worthless or like a burden
- Irritability, anger or pulling away from people
- Headaches, body aches or stomach problems without a clear cause
- Thoughts of death or of harming yourself

Many people in Pakistan first notice the physical signs and see a doctor about tiredness or pain. That is a sensible step, because thyroid problems, anaemia, some vitamin deficiencies and some medicines can cause similar symptoms.

If you are thinking about ending your life or harming yourself, do not wait for an appointment. Contact local emergency services now (1122 in many parts of Pakistan), go to the nearest hospital emergency department, or stay with someone you trust.

**Depression treatment options in Pakistan**

- Talking therapy with a psychologist or trained counsellor. This helps you understand what keeps the low mood going and change it step by step.
- Medicine prescribed by a psychiatrist or another doctor. Antidepressants can help, especially when depression is moderate or severe. They take time to work, and you should not start, change or stop them without medical advice.
- Both together. This is often recommended when depression is more severe.
- Support around treatment, such as regular sleep, movement, time with people you trust and help from family. These support recovery but do not replace care when depression is serious.

Psychologists do not prescribe medicine. If you are not sure who to see, our guide to [choosing an online psychologist in Pakistan](/blog/online-psychologist-in-pakistan) explains the difference.

**What happens in therapy for depression?**

The first session is mainly a conversation. Your therapist will ask how you have been feeling, how long it has lasted, your health, your support at home and whether you have thoughts of harming yourself. They ask everyone this last question, to keep people safe.

After that, sessions depend on you and the approach your therapist uses. They may include:

1. Bringing back small, meaningful activities, even before motivation returns
2. Noticing harsh or hopeless thoughts and testing them against the facts, as in cognitive behavioural therapy (CBT)
3. Working through a loss, a conflict or an old hurt that sits underneath the low mood
4. Improving sleep and daily routine
5. Planning for difficult days and spotting early signs if depression returns

You can read more on our page about [online therapy for depression](/therapy/depression).

**Can online therapy help with depression?**

Many people with mild or moderate depression do talking therapy by video. It can make starting easier when leaving the house feels like too much, when you live far from a clinic or when you want privacy. It also means you can choose a therapist from any city.

Online therapy is not the right first step if you are in immediate danger, are hearing or seeing things others do not, or cannot look after your basic needs. In those cases, get in-person medical care straight away.

**How much does depression therapy cost in Pakistan?**

Fees depend on the therapist's training, experience and session length. Before you book, ask for the fee, how long the session is and what happens if you need to reschedule. On MindEase, each therapist's profile shows the fee, and you pay only after the therapist, time and fee are confirmed. Our article on [psychologist fees in Pakistan](/blog/psychologist-fee-in-pakistan) explains how to compare and how to make therapy more affordable.

**How to choose a therapist for depression**

- Look for training in psychology or counselling, and experience with depression
- Check that they work in the language you find easiest, such as [Urdu](/therapy-in-urdu) or English
- Ask which approach they use and how you will review progress
- Notice how you feel after the first session or two. You should feel heard, not judged

**How to help someone with depression**

Listen before you give advice. Say "I am here" rather than "others have it worse". Offer practical help, such as finding a therapist together or sitting nearby during a first call. If you are worried about their safety, ask them directly whether they are thinking about suicide. Asking does not put the idea in their head. Stay with them and get urgent help if they say yes.

**How to start with MindEase**

1. Compare [online therapists in Pakistan](/therapists) by focus, language and fee.
2. [Book a session](/book), or ask our coordinator to suggest someone who works with depression. One sentence about how you feel is enough.
3. Confirm the therapist, time and fee, then pay.
4. Join by private video from home.

Not ready to talk yet? Try our short [low mood self-check](/self-tests/low-mood-functioning). It does not give a diagnosis, but it can help you find the words. If worry is a big part of how you feel, read our guide to [anxiety symptoms and therapy](/blog/anxiety-symptoms-and-how-therapy-helps) too.

**Frequently asked questions**

Can depression be treated without medicine? Often, yes. Many people with mild or moderate depression improve with talking therapy. For more severe depression, doctors often recommend medicine together with therapy. A professional assessment will help you decide.

Should I see a psychologist or a psychiatrist for depression? A psychologist is a good first step for talking therapy. See a psychiatrist or doctor if your symptoms are severe, if you may need medicine or if you cannot manage daily life. Some people see both.

How long does therapy for depression take? It varies. Some people feel a difference within a few weeks, while others need several months. Ask your therapist when you will review progress together.

Is online depression therapy private? Sessions take place by private video link, and your therapist keeps what you share confidential, except in rare situations such as a serious risk to someone's safety. Choose a place where you cannot be overheard.

Can I get depression therapy in Urdu? Yes. Many therapists in Pakistan work in Urdu, and you can check the languages on each profile before you book.`,
    image_url:
      "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&q=80&w=900&h=540",
    published_at: "2026-12-23T18:00:00.000Z",
  },
  {
    id: "anxiety-symptoms-and-how-therapy-helps",
    slug: "anxiety-symptoms-and-how-therapy-helps",
    title: "Anxiety: symptoms, causes and how therapy can help",
    excerpt:
      "Racing thoughts, a tight chest or constant worry? Learn the common symptoms of anxiety, what can help today and how an online psychologist can support you.",
    topic: "anxiety",
    body: `Your heart races before a phone call. You lie awake going over a conversation from last week. Someone at home says "zyada mat socho", but the worry does not switch off. If this sounds familiar, you are not weak and you are not alone. Anxiety is one of the most common mental health concerns, and it can be treated.

This guide explains what anxiety feels like, why it happens, what you can try today and how the psychologists and counsellors at MindEase can help.

**What is anxiety?**

Anxiety is your body's alarm system. It prepares you to deal with danger, so some anxiety before an exam, a job interview or a big family decision is normal and usually passes.

It becomes a problem when the alarm keeps ringing without a clear danger, feels much bigger than the situation, or stops you doing things that matter to you. In Urdu, many people describe it as ghabrahat, bechaini or a constant pressure on the chest.

**Common symptoms of anxiety**

Anxiety affects the body, thoughts and behaviour. You may notice:

- A racing heart, tight chest, sweating, shaking or an upset stomach
- Worry that is hard to control, or always expecting the worst
- Overthinking conversations, decisions or your health
- Trouble falling asleep, tiredness or poor concentration
- Feeling restless, irritable or on edge
- Avoiding calls, crowds, travel, driving or social events
- Asking others for reassurance again and again

Some physical illnesses, medicines and too much caffeine can cause similar symptoms. See a doctor if your symptoms are new or you are unsure. Get urgent medical help for chest pain, fainting or trouble breathing, and do not assume it is only anxiety.

**Types of anxiety**

- Generalised anxiety: worry about many everyday things, such as money, health, work or family, on most days
- Panic attacks: sudden waves of intense fear with strong body symptoms, often followed by fear of the next one
- Social anxiety: strong fear of being judged or embarrassed in front of others
- Phobias: intense fear of a specific thing or situation, such as flying, heights or needles
- Health anxiety: ongoing fear of being seriously ill, even after tests are clear

You do not need to know which one fits you before you ask for help. Working that out is part of a professional assessment.

**What causes anxiety?**

There is rarely one single cause. Family history, temperament, long periods of stress, painful experiences and physical health can all play a part. Daily pressures add to it: exams, job insecurity, money, marriage expectations, conflict at home, caring for relatives or living far from family.

Avoidance often keeps anxiety going. Staying away from what you fear brings quick relief, but it also teaches your mind that the situation really was dangerous. This is one of the patterns therapy can help you change.

**What can help with anxiety right now**

1. Slow your breathing. Breathe in gently, then make the breath out a little longer than the breath in. Continue for a few minutes.
2. Ground yourself. Name five things you can see, four you can touch and three you can hear.
3. Write the worry down. Ask whether it is a problem you can act on today or a "what if" you cannot solve tonight.
4. Take one small step towards something you have been avoiding, instead of waiting to feel completely ready.
5. Look after the basics: regular sleep, meals, movement and less caffeine. Our article on [stress and sleep](/blog/sleep-and-stress) has more ideas.
6. Tell one person you trust how you have been feeling.

These steps can ease the moment, but they do not replace treatment if anxiety keeps returning.

**When should you see a psychologist for anxiety?**

Consider talking to someone if worry has been there on most days for several weeks, if you have panic attacks, if you are avoiding things you need or want to do, or if your sleep, studies, work or relationships are suffering. You do not have to wait until it becomes severe.

Not sure yet? Our free [anxiety self-check](/self-tests/anxiety-patterns) takes about two minutes. It is for reflection and does not give a diagnosis, but it can help you find the words for a first conversation.

**How MindEase therapists help with anxiety**

Our psychologists and counsellors meet you by private video session. The plan depends on you and the therapist you choose, but [online therapy for anxiety](/therapy/anxiety) can involve:

- Understanding your pattern: what sets off the anxiety, what it makes you do and what keeps it going
- Working with anxious thoughts: noticing them and testing them against the facts, a central part of cognitive behavioural therapy (CBT)
- Facing fears gradually: small steps you agree together, at a pace you can manage
- Handling panic: learning what is happening in your body and how to ride out the wave
- Looking at the wider picture: [stress and burnout](/therapy/stress-and-burnout), [relationship problems](/therapy/relationships), [low mood](/therapy/depression) or [past trauma](/therapy/trauma-and-grief) that may be feeding the anxiety
- Planning ahead: knowing your early signs and what to do if anxiety returns

You can talk in English or Urdu, and some therapists offer other languages too. If the words come more easily in Urdu, see [therapy in Urdu](/therapy-in-urdu).

Psychologists do not prescribe medicine. If medicine might help, a psychiatrist or your doctor can advise you, and some people use both therapy and medicine.

**How to start with MindEase**

1. Compare profiles on our [therapists page](/therapists). Each one shows the therapist's focus areas, languages and fee.
2. [Book a session](/book) with the therapist you prefer, or ask our coordinator to suggest someone who works with anxiety.
3. Confirm the therapist, time and fee with the coordinator. You pay only after that.
4. Join by video from a private place, in [Pakistan](/pakistan) or abroad.

New to therapy? Read [what happens in a first therapy session](/blog/first-therapy-session), or see our guide to [psychologist fees in Pakistan](/blog/psychologist-fee-in-pakistan).

If you are in immediate danger or thinking about harming yourself, do not wait for an appointment. Contact local emergency services straight away (1122 in many parts of Pakistan) or go to the nearest hospital emergency department.

**Frequently asked questions**

What are the main symptoms of anxiety? Common symptoms include constant worry, a racing heart, a tight chest, restlessness, poor sleep, trouble concentrating and avoiding situations that feel frightening.

Can anxiety be treated without medicine? Many people improve with talking therapy such as CBT. Others benefit from medicine, or from both together. A psychologist can help with therapy, and a psychiatrist or doctor can advise you about medicine.

What is the difference between anxiety and a panic attack? Anxiety often builds up and can last for hours or days. A panic attack is a sudden surge of intense fear with strong body symptoms that usually peaks within minutes. New or severe chest pain or trouble breathing needs urgent medical care.

Does online therapy work for anxiety? Talking therapy by video can work well for many people with anxiety, including CBT. Your therapist will tell you if in-person care would suit you better.

How many therapy sessions will I need for anxiety? It depends on your symptoms and goals. Ask your therapist for a rough plan after the first session or two, and review your progress together.`,
    image_url:
      "https://images.unsplash.com/photo-1518241353330-0f7941c2d9b5?auto=format&fit=crop&q=80&w=900&h=540",
    published_at: "2026-12-23T12:00:00.000Z",
  },
  {
    id: "online-psychologist-in-pakistan",
    slug: "online-psychologist-in-pakistan",
    title: "Online psychologist in Pakistan: how to choose the right therapist",
    excerpt:
      "Looking for an online psychologist or therapist in Pakistan? What to check: qualifications, psychologist vs psychiatrist, language, fees and questions to ask.",
    body: `Searching for an online therapist in Pakistan can feel overwhelming. There are directories, booking apps, social media pages and individual practitioners, and they do not all mean the same thing when they say "psychologist", "counsellor" or "therapist". This guide explains what to look for so you can choose someone qualified, comfortable to talk to and suited to what you are going through.

It is written for people in Pakistan and for Pakistanis living abroad who would like to speak with a psychologist from home.

**Is online therapy a real option?**

For many common concerns, yes. Talking therapy for anxiety, low mood, stress, relationship difficulties and grief is widely offered by video, and the core of the work, a trusting conversation and a plan you build together, does not depend on sitting in the same room. Online sessions also remove travel time, make it easier to keep appointments around work and family, and let you choose a therapist from any city.

Online therapy is not right for everyone. If you are in danger, if you need a medical assessment, or if you cannot find a private space to talk, in-person care may be better. A good therapist will tell you if they think so.

**Psychologist, psychiatrist or counsellor: who should you see?**

These words are often mixed up, so it helps to know the difference:

- A clinical psychologist has studied psychology and trained in assessment and talking therapy. Psychologists do not prescribe medicine.
- A psychiatrist is a medical doctor who specialises in mental health. Psychiatrists can diagnose and prescribe medicine, and some also offer therapy.
- A counsellor or psychotherapist offers talking therapy. Training varies a lot, so it is worth asking about it.
- "Therapist" is a general word. Anyone can use it, so look at the qualifications behind it.

As a general rule, a psychologist is a good first step if you want to talk things through and learn ways to cope with worry, low mood, stress or relationship problems. See a psychiatrist or your doctor first if your symptoms are severe, if you think you may need medicine, or if you have new physical symptoms such as chest pain or fainting. Many people see both: a psychologist for therapy and a psychiatrist for medicine.

**How to check a psychologist's qualifications**

Before you book, look for clear answers to these questions:

- What degree do they hold, and was it in clinical or counselling psychology?
- Have they completed supervised clinical training?
- How many years have they worked with clients, and with concerns like yours?
- Are they registered with, or members of, any professional body? You can check what they tell you.
- Which approaches do they use, such as cognitive behavioural therapy (CBT), schema therapy or family therapy?

For psychiatrists, the Pakistan Medical and Dental Council lets you search for a doctor's registration online. For psychologists and counsellors, ask directly and expect a clear, open answer. A qualified professional will not mind.

**Find someone who works with your concern**

Psychologists often focus on particular areas. Look for someone who lists your concern, whether that is [anxiety and panic](/therapy/anxiety), [depression and low mood](/therapy/depression), [marriage and relationship problems](/therapy/relationships), [children and family](/therapy/child-and-family), [stress and burnout](/therapy/stress-and-burnout) or [trauma and grief](/therapy/trauma-and-grief). You can see all of these on the [therapy topics page](/therapy).

If you are not sure what to call what you feel, that is fine. Describe it in your own words when you book. A short [self-check](/self-tests) on mood or anxiety can also help you put it into words, although it is for reflection only and does not give a diagnosis.

**Choose a language you can think and feel in**

Many people understand English well but find it easier to talk about feelings, family and faith in Urdu, Punjabi or a mix of languages. Speaking in the language you think in can make it easier to be honest and to be understood. Check which languages a therapist works in before you book. Our guide to [therapy in Urdu](/blog/therapy-in-urdu-online) explains this in more detail.

**Fees and practical details**

Fees for psychologists in Pakistan vary widely, depending on experience, qualifications and session length. Ask for the fee, the session length and the cancellation policy before you pay, and do not be shy about comparing. Our article on [psychologist fees in Pakistan](/blog/psychologist-fee-in-pakistan) explains what affects the price.

Also check:

- How sessions take place: video, audio or both
- How you will receive the session link and how you pay
- Whether times are shown in your own timezone if you live abroad
- What happens if your internet or electricity cuts out during a session

**Questions to ask in your first contact**

1. Have you worked with people who have concerns like mine?
2. What approach would you use, and how does a session usually go?
3. Roughly how many sessions do people usually have?
4. How do you keep my information private?
5. What should I do if I am in crisis between sessions?

**Signs a therapist is a good fit**

After the first one or two sessions, you should feel listened to and respected, not judged. You should understand what you are working on together and why. It is normal to feel a little uncomfortable when you talk about hard things, but you should not feel pressured, dismissed or hurried. If the fit is not right, it is fine to try someone else.

**Online therapy with MindEase**

MindEase connects people in Pakistan and Pakistanis abroad with psychologists and counsellors by private video session. You can compare [online therapists in Pakistan](/therapists) by language, experience, qualifications, focus areas and fee before you choose. Our therapists work in English, Urdu and Punjabi, with approaches such as CBT and schema therapy, and with individuals, couples and families.

When you [book a session](/book), you can pick a therapist yourself or ask our coordinator to suggest one. The coordinator confirms the therapist, time and fee first, and payment is requested only after that.

If you are in immediate danger or thinking about harming yourself, do not wait for an appointment. Contact local emergency services straight away (1122 in many parts of Pakistan) or go to the nearest hospital emergency department.

**Frequently asked questions**

Can I see a psychologist online in Pakistan? Yes. Many psychologists in Pakistan offer sessions by video, and you can book from any city or from abroad as long as you have a private space and a stable internet connection.

Is online therapy as effective as in-person therapy? For many common concerns, such as anxiety, low mood and stress, talking therapy by video can work well. It depends on the person and the problem, and your therapist will tell you if in-person care would suit you better.

Should I see a psychologist or a psychiatrist? A psychologist is usually a good first step for talking therapy. See a psychiatrist or your doctor if your symptoms are severe or you think you may need medicine. Psychologists do not prescribe.

How do I know if a psychologist is qualified? Ask about their degree, supervised clinical training, experience and any registration or membership they hold. A qualified professional will answer openly.

Can I talk to a psychologist in Urdu? Yes. Many psychologists in Pakistan work in Urdu, and some also work in Punjabi and other languages. Check the languages listed on a therapist's profile before you book.`,
    image_url:
      "https://images.unsplash.com/photo-1573497491208-6b1acb260507?auto=format&fit=crop&q=80&w=900&h=540",
    published_at: "2026-12-21T12:00:00.000Z",
  },
  {
    id: "psychologist-fee-in-pakistan",
    slug: "psychologist-fee-in-pakistan",
    title: "Psychologist fees in Pakistan: what online therapy costs and why",
    excerpt:
      "How much does a psychologist cost in Pakistan? What affects online therapy fees, how to compare them fairly and how to make therapy more affordable.",
    body: `"How much does a psychologist charge in Pakistan?" is one of the first questions people ask when they think about therapy. It is a sensible question. Therapy is an investment of time and money, and it is easier to start when you know what to expect.

The honest answer is that fees vary widely. This guide explains what affects the price, how to compare fees fairly and how to plan for the cost of online therapy in Pakistan or from abroad.

**Why psychologist fees in Pakistan vary so much**

If you look at booking sites and directories, you will see a large spread, from a few hundred rupees for a short consultation to several thousand rupees for a full session with an experienced clinician. A few things explain most of the difference:

- Qualifications and training: a clinical psychologist with years of supervised training usually charges more than someone newly qualified.
- Experience and specialism: therapists who focus on areas such as couples therapy, trauma or child counselling may charge more for that expertise.
- Session length: some listings are for a 20 to 30 minute consultation, others for a 45 to 60 minute therapy session. Always compare the price per session length.
- Type of session: an individual session, a couples session and a family session are often priced differently.
- Setting: hospitals, private clinics, online platforms and independent practitioners each set their own fees.

Online sessions are not always cheaper than in-person ones, because the therapist's time and training are the same. What you do save is travel time and cost.

**How to compare therapy fees fairly**

The cheapest option is not always the best value, and the most expensive is not always the best care. When comparing, ask:

1. How long is the session?
2. What are the therapist's qualifications and experience with my concern?
3. Is the first session an assessment, and is it priced differently?
4. What is the cancellation or rescheduling policy?
5. Are there any extra charges, such as payment or platform fees?

A therapist who is a good fit for your concern can often help you make progress in fewer sessions, which matters more than a small difference in the price of one session.

**How many sessions will I need?**

There is no fixed number. It depends on what you want help with, how long it has been going on and how much practice happens between sessions. Some people come for a few sessions to work on one clear problem. Others with longer-standing difficulties attend for several months. Structured approaches such as cognitive behavioural therapy (CBT) usually work towards agreed goals over a set number of sessions, while approaches such as schema therapy often take longer.

It is reasonable to ask your therapist after the first session or two for a rough idea of how many sessions they suggest and how you will review progress together.

**Ways to make therapy more affordable**

- Ask whether sessions can be spaced out, for example every two weeks once things feel more stable.
- Ask about reduced fees for students or people on low incomes. Some therapists offer them.
- Do the practice between sessions. Much of the progress in therapy happens in daily life, not only in the session.
- Use free tools to prepare, such as our [self-checks](/self-tests), so the first session can focus on what matters most.
- If you are working, check whether your employer offers any wellbeing or counselling support.

If cost is a worry, say so. A good therapist would rather plan sessions you can sustain than have you stop halfway.

**Paying for therapy in Pakistan from abroad**

Many Pakistanis abroad choose a psychologist in Pakistan because they want to talk in Urdu or Punjabi with someone who understands their culture and family life. Fees are usually set in Pakistani rupees, so it helps to know what a session costs in your own currency and how payment works across borders.

On MindEase, fees are shown on each therapist's profile, and visitors abroad can also see an approximate amount in their local currency. If you live in the [UK](/uk), [Germany](/germany), [Italy](/italy) or [Portugal](/portugal), our country pages explain how online sessions work from there.

**What you get for the fee**

A therapy session is more than a conversation. The fee covers the therapist's training and experience, an assessment of what is going on, a plan that fits your goals, and their time and attention in a private, confidential space. Many therapists also spend time outside the session preparing and reviewing their notes.

**Seeing fees before you book with MindEase**

At MindEase, every profile on our [therapists page](/therapists) shows the fee the therapist has set, together with their languages, experience, qualifications and focus areas, so you can compare openly. When you [book a session](/book), our coordinator confirms the therapist, time and fee before anything is paid. Payment is requested only after the therapist and time are confirmed.

If you are not sure where to start, our pages on [online anxiety therapy](/therapy/anxiety), [therapy for depression](/therapy/depression) and [marriage and relationship counselling](/therapy/relationships) explain what therapy for each concern usually involves.

If you are in immediate danger or thinking about harming yourself, please contact local emergency services straight away (1122 in many parts of Pakistan) or go to the nearest hospital emergency department.

**Frequently asked questions**

How much does a psychologist cost in Pakistan? Fees vary widely with the psychologist's qualifications, experience, specialism and session length, from a few hundred rupees for a short consultation to several thousand rupees for a full session. Always check the session length and confirm the fee before booking.

Is online therapy cheaper than in-person therapy? Not always. The therapist's time and training are the same, so fees are often similar. Online sessions do save you travel time and cost.

Are couples or family sessions more expensive? They are often priced differently from individual sessions because they can be longer and involve more people. Ask the therapist for their fee for the type of session you need.

How many therapy sessions will I need? It depends on your concern and goals. Some people need a few sessions, others several months. Ask your therapist for a rough plan after the first session or two.

Can I pay for a session in Pakistan if I live abroad? Usually yes. Ask how payment works from your country before you book. On MindEase, payment is requested only after the therapist and time are confirmed.`,
    image_url:
      "https://images.unsplash.com/photo-1499209974431-9dddcece7f88?auto=format&fit=crop&q=80&w=900&h=540",
    published_at: "2026-12-21T09:00:00.000Z",
  },
  {
    id: "therapy-in-urdu-online",
    slug: "therapy-in-urdu-online",
    title: "Therapy in Urdu: how to find an Urdu-speaking therapist online",
    excerpt:
      "Want therapy in Urdu or Punjabi? Why language matters, how online therapy in Urdu works from Pakistan or abroad, and how to find an Urdu-speaking therapist.",
    body: `For many people, the hardest feelings are the ones that do not translate. Words like ghabrahat, udaasi or dil bhaari capture something that "anxiety" or "sadness" can miss. If you grew up speaking Urdu or Punjabi at home, you may find that you can explain a problem in English but only really feel understood when you talk about it in your own language.

That is why many people in Pakistan, and many Pakistanis in the UK, Europe, the Middle East and North America, look for therapy in Urdu. This guide explains why language matters, how online therapy in Urdu works and how to find an Urdu-speaking therapist who suits you.

**Why language matters in therapy**

Therapy works through conversation. The more freely you can express yourself, the easier it is for your therapist to understand what is really going on. Talking in your first language can help in several ways:

- You can describe feelings and body sensations in the words that come naturally, without searching for a translation.
- Memories from childhood and family life are often stored in the language you lived them in.
- You can switch between Urdu, Punjabi and English mid-sentence, as many people do at home, without having to explain.
- Prayers, sayings and expressions that matter to you can be part of the conversation.

None of this means you must have therapy in Urdu. Some people prefer English, especially for topics that feel easier to discuss at a little distance. The point is to have the choice.

**Why culture matters as much as language**

An Urdu-speaking therapist who understands Pakistani family life can often grasp quickly what might take a long time to explain elsewhere: joint family pressures, the expectations around marriage, the weight of "log kya kahenge", caring for parents, or the pull between two cultures for people who live abroad. They can also respect the role of faith in your life without either ignoring it or imposing it.

Understanding your culture does not mean agreeing with every family expectation. A good therapist will help you think through what you want, in a way that fits your values.

**How online therapy in Urdu works**

Online therapy in Urdu works the same way as any video therapy session:

1. You choose a therapist who lists Urdu, or Urdu and Punjabi, among their languages.
2. You agree a time. If you live abroad, check that the time is shown in your own timezone.
3. Before the session, you find a private, quiet space and test your camera, microphone and internet.
4. You join the session by video. The first session usually focuses on what brought you, your background and what you would like to change.

Many people find it easier to open up from the comfort of home. If privacy at home is difficult, some people take sessions from a parked car, an empty office room or another space where they cannot be overheard.

**What can you get help with in Urdu?**

Urdu-speaking psychologists help with the same range of concerns as any other therapist, including:

- [Anxiety, panic and overthinking](/therapy/anxiety)
- [Depression and low mood](/therapy/depression)
- [Marriage, couples and in-law difficulties](/therapy/relationships)
- [Parenting and child counselling](/therapy/child-and-family)
- [Stress and burnout](/therapy/stress-and-burnout)
- [Trauma and grief](/therapy/trauma-and-grief)

Approaches such as cognitive behavioural therapy (CBT) and schema therapy can be delivered in Urdu, and therapists often adapt examples and exercises so they fit daily life in Pakistan or in a Pakistani home abroad.

**Therapy in Urdu for Pakistanis abroad**

Living abroad can bring its own pressures: distance from parents, loneliness, visa and work stress, racism, raising children between two cultures, or grief for someone you could not be with at the end. Local services in your country may have few Urdu-speaking therapists, and waiting lists can be long.

Speaking with a psychologist based in Pakistan is one option many families choose. It is important to know that a therapist in Pakistan is usually not registered or licensed in your country of residence, and they cannot replace local emergency or medical services. For urgent help, always use local services where you live. Our pages for the [UK](/uk), [Germany](/germany), [Italy](/italy) and [Portugal](/portugal) explain how online sessions from MindEase work in those countries.

**How to choose an Urdu-speaking therapist**

When you compare therapists, look for:

- Urdu, and Punjabi if you want it, clearly listed among their languages
- Qualifications and supervised clinical training in psychology or counselling
- Experience with your concern
- A clear fee and session length
- A first conversation in which you feel listened to, not judged

Our guide to [choosing an online psychologist in Pakistan](/blog/online-psychologist-in-pakistan) has a fuller checklist and questions to ask before you book.

**Finding a therapist in Urdu with MindEase**

MindEase connects people in Pakistan and Pakistanis abroad with psychologists and counsellors who work in English, Urdu and Punjabi. On our [therapists page](/therapists), each profile shows the therapist's languages, focus areas, experience, qualifications and fee. You can choose someone yourself or [book a session](/book) and ask our coordinator to suggest a therapist who speaks your language and works with your concern. Session times are shown in your own timezone.

If you would like to reflect first, our short [self-checks](/self-tests) on mood and anxiety take a few minutes. They are for reflection and do not give a diagnosis.

If you are in immediate danger or thinking about harming yourself, contact local emergency services straight away: 1122 in many parts of Pakistan, 999 in the UK or 112 in the European Union. In the UK you can also call Samaritans free on 116 123, at any time.

**Frequently asked questions**

Can I have therapy in Urdu online? Yes. Many psychologists offer therapy in Urdu by video, and you can join from Pakistan or from abroad with a private space and a stable internet connection.

Can I mix Urdu, Punjabi and English in my sessions? Yes. Many people switch between languages naturally, and a therapist who speaks all of them will follow you.

Is therapy in Urdu as effective as therapy in English? The language itself matters less than how freely you can express yourself and how well you and your therapist work together. If you think and feel in Urdu, therapy in Urdu may make it easier to open up.

I live in the UK. Can I see an Urdu-speaking therapist in Pakistan? Yes, by video. Keep in mind that a therapist based in Pakistan is usually not registered in the UK, and for emergencies you should always use local services such as 999 or NHS 111.

Will my family find out that I am in therapy? Therapy is confidential. Your therapist will explain the rare situations, such as a serious risk to your safety, in which they may need to share information. Choosing a private space for online sessions also helps protect your privacy.`,
    image_url:
      "https://images.unsplash.com/photo-1491438590914-bc09fcaaf77a?auto=format&fit=crop&q=80&w=900&h=540",
    published_at: "2026-12-21T06:00:00.000Z",
  },
  {
    id: "ai-impact-on-mental-health",
    slug: "ai-impact-on-mental-health",
    title: "How AI is affecting mental health: risks and benefits",
    excerpt:
      "AI is changing how we work, connect and even seek support. A clear look at how artificial intelligence affects mental health—benefits, risks, warning signs and healthy habits.",
    body: `Artificial intelligence has moved from science fiction into everyday life in only a few years. It writes our emails, recommends what we watch, answers questions in seconds and, increasingly, offers to listen when we feel low. For many people in Pakistan and in Pakistani communities abroad, AI now sits somewhere in the middle of work, study, family life and the phone they check before sleep.

That speed of change has a psychological side. AI can make some parts of life easier and some forms of support more accessible. It can also feed worry, comparison, isolation and a constant feeling of falling behind. This article looks at both sides and what you can do to protect your mental health.

**The positive impact of AI on mental health**

Used thoughtfully, AI tools can support wellbeing in practical ways:

- Lower barriers to information: people can learn about anxiety, depression, sleep or grief privately, in simple language, before they feel ready to talk to someone.
- Help with daily structure: reminders, planners and habit trackers can make routines around sleep, medication and exercise easier to keep.
- Reduce some workload stress: drafting, summarising and organising tasks can free time and mental energy for many professionals.
- Support for clinicians: in many clinics, AI helps with paperwork and note drafting, which can give therapists more time and attention for the person in front of them.
- Research and early detection: researchers are studying how AI might help spot patterns of risk earlier, although this work is still developing and needs careful oversight.

Some purpose-built mental health apps have shown promising early results for mild symptoms. The important words there are purpose-built and mild. A general chatbot is not designed or tested as a treatment.

**The negative impact of AI on mental health**

The same technology can also add strain:

- AI anxiety: many people feel a steady background fear that their skills, job or business will soon be replaced. This uncertainty can affect sleep, concentration and self-worth.
- Information overload: tools that produce endless content can make it harder to switch off, rest or focus on one thing at a time.
- Comparison and pressure: when AI helps others produce more, faster, people often judge themselves more harshly.
- Misinformation and deepfakes: convincing fake images, voices and videos can create fear, embarrassment and a loss of trust, especially when they target someone personally.
- Algorithms that keep us scrolling: recommendation systems are built to hold attention. Late-night scrolling is linked with poorer sleep, and poor sleep affects mood.
- Loneliness: some people begin to replace human contact with AI conversations. Feeling heard by a chatbot can be comforting, but it cannot replace real relationships, community or professional care.

**Can an AI chatbot replace a therapist?**

No. AI chatbots can be useful for general information or for organising your thoughts, but they are not a substitute for a qualified mental health professional. Health bodies, including the American Psychological Association, have warned people not to rely on general-purpose chatbots for mental health treatment, and some places have begun restricting AI from offering therapy.

There are clear reasons for caution:

- A chatbot may sound confident while being wrong, or may simply agree with what you say instead of gently challenging unhelpful thinking.
- It cannot reliably recognise a crisis, assess risk or arrange emergency help.
- It does not understand your full history, culture, family situation or faith in the way a trained therapist can.
- Privacy is not guaranteed. What you type may be stored or used to train systems.

Therapy works through a trusted relationship, a careful assessment and a plan that changes as you change. That is human work.

**Warning signs that technology is affecting your mental health**

- You feel anxious or restless when you are away from your phone or AI tools
- You lose sleep scrolling, chatting with AI or watching AI-generated content
- You constantly compare your work or life with what others produce
- You use AI conversations to avoid people or difficult feelings
- You feel hopeless, useless or panicked about your future because of AI
- Your mood, appetite, focus or relationships have changed for more than two weeks

**Healthy ways to use AI**

1. Decide what you use AI for, such as work tasks or learning, and keep it there.
2. Keep screens and AI chats out of the last hour before bed.
3. Check important health, legal or money information with a qualified person.
4. Notice how you feel after using a tool. Calmer and clearer is good; drained or anxious is a signal.
5. Protect daily human contact: a call with family, a walk with a friend, prayer or community time.
6. Learn one new skill at a steady pace instead of trying to keep up with every new tool.
7. If you are struggling, talk to a person you trust or a mental health professional.

**When to speak to a therapist**

Consider professional support if worry about technology or the future is affecting your sleep, work or relationships, if you feel low most days, or if you are using screens to escape difficult feelings. A therapist can help you understand what is driving the stress, build coping skills and make a realistic plan.

At MindEase, licensed psychologists and counsellors offer private online therapy in Urdu, English and other languages, for people in Pakistan and Pakistanis living abroad. Sessions are by video, matched to your concern, language and schedule.

If you are in immediate danger or thinking about harming yourself, contact local emergency services straight away (1122 in many parts of Pakistan) or go to the nearest hospital emergency department.

**Frequently asked questions**

Is AI bad for mental health? Not by itself. The effect depends on how it is used. It can support learning and routines, but heavy use, constant comparison and replacing human contact can harm wellbeing.

What is AI anxiety? It is the worry or fear people feel about how AI may change their jobs, skills, privacy or future. It is common, and it can be managed with information, planning and support.

Is it safe to use ChatGPT or other chatbots for therapy? They are not a safe replacement for therapy. Use them only for general information, and speak to a qualified professional for diagnosis, treatment or crisis support.

How can I reduce stress caused by AI and technology? Set limits on use, protect sleep, keep regular human contact, learn at a steady pace and seek support if the stress lasts for weeks.`,
    image_url:
      "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&q=80&w=900&h=540",
    published_at: "2026-12-21T00:00:00.000Z",
  },
  {
    id: "ai-job-loss-mental-health",
    slug: "ai-job-loss-mental-health",
    title: "AI job loss and mental health: how to cope",
    excerpt:
      "Losing work to AI, or fearing you will, can affect sleep, confidence and family life. How AI job insecurity affects mental health and practical ways to cope.",
    body: `For many workers, the question is no longer whether artificial intelligence will change their job, but when and how much. Content writers, translators, designers, call centre staff, data entry teams, junior developers and freelancers have already seen work reduced or rates fall. Others feel safe today but quietly wonder how long that will last.

Job loss has always affected mental health. What feels different about AI is the speed, the uncertainty and the sense that a machine, rather than a person or the economy, has made your skills less valued. This article explains how AI-related job loss and job insecurity affect mental health, and what can help.

**How big is the change?**

The International Monetary Fund has estimated that almost 40% of jobs worldwide are exposed to AI, with around 60% in advanced economies. Exposure does not always mean replacement; in many roles AI will change tasks rather than remove the job. The World Economic Forum's Future of Jobs Report 2025 expects 170 million new jobs and 92 million displaced jobs by 2030.

Those numbers point to a large shift, not simply an ending. But behind every displaced role is a real person dealing with loss, uncertainty and pressure to start again.

**How losing a job affects mental health**

Research consistently links unemployment with poorer mental health. A widely cited meta-analysis found that about 34% of unemployed people had psychological problems, compared with about 16% of employed people. Job loss is associated with higher rates of depression, anxiety, low self-esteem and stress-related physical symptoms.

Psychologists explain that work gives us more than money. It also provides:

- Structure: a reason to get up and a shape to the day
- Identity: a sense of who we are and what we are good at
- Social contact: colleagues, conversations and belonging
- Purpose: feeling useful and valued
- Security: the ability to plan and provide for family

When a job ends suddenly, all of these can be lost at once.

**Why AI job loss can feel especially hard**

- Loss of identity: people who spent years building a craft may feel their skill has been made worthless overnight.
- Constant uncertainty: even those still employed may live with ongoing fear about the next round of changes.
- Shame and comparison: some people blame themselves for not learning AI faster, or feel embarrassed in front of family.
- Pressure to reskill quickly: advice to learn new tools can feel overwhelming when you are already exhausted and worried about money.
- Family responsibility: in Pakistani families, one income often supports parents, children and relatives. Losing it can bring guilt, conflict and silence.
- Freelancers and overseas workers: income can disappear without notice, contracts or support, and workers abroad may also face visa worries and distance from family.

**Signs job stress is affecting your mental health**

- Trouble sleeping, or sleeping much more than usual
- Constant worry about money or the future
- Feeling worthless, ashamed or like a burden
- Irritability, anger or more arguments at home
- Withdrawing from friends, family or community
- Losing interest in things you used to enjoy
- Headaches, stomach problems or tiredness with no clear cause
- Using smoking, substances or screens to escape
- Thoughts that life is not worth living

If several of these last more than two weeks, it is a good time to seek support.

**Practical ways to cope with AI job loss or job insecurity**

1. Name the loss. It is normal to feel shock, anger, sadness or fear. These feelings are a response to a real loss, not a sign of weakness.
2. Keep a daily routine. Wake at a regular time, get dressed, go outside and give the day some structure, even without an office to go to.
3. Separate your worth from your job title. Your skills, values and relationships remain, even if a role has changed.
4. Make a simple money plan. List essential costs, reduce what you can and ask early about support, savings or flexible payments.
5. Learn in small, steady steps. Choose one useful skill, such as using AI tools within your own field, and practise for a short time each day.
6. Focus on human strengths. Judgement, empathy, trust, communication, leadership and local knowledge remain valuable and are hard to automate.
7. Talk openly at home. Sharing the situation with family reduces secrecy and lets others support you.
8. Stay connected. Reach out to former colleagues, professional groups and your community; many opportunities come through people.
9. Limit doom-scrolling. Constant news about AI and layoffs can increase anxiety. Choose a set time to read updates.
10. Look after your body. Sleep, movement, regular meals and prayer or quiet reflection all help the mind cope with stress.

**For employers and managers**

Organisations introducing AI can reduce harm by explaining changes early and honestly, offering training before roles change, giving fair notice and support when jobs end, and making counselling available to staff. How a change is handled affects the mental health of both people who leave and people who stay.

**When to speak to a therapist**

You do not have to wait until you are in crisis. Therapy can help you manage anxiety and low mood, rebuild confidence, handle family pressure and make clear decisions about next steps. Many people find that a few sessions help them feel steadier and more in control.

MindEase offers confidential online therapy with licensed psychologists and counsellors in Urdu, English and other languages, for people in Pakistan and Pakistanis abroad, including in the UK, Germany, Italy and Portugal. You can book a session that fits your schedule, from home.

If you are thinking about harming yourself or feel unsafe, please contact local emergency services immediately (1122 in many parts of Pakistan) or go to the nearest hospital emergency department.

**Frequently asked questions**

Can losing a job to AI cause depression? Job loss is linked with a higher risk of depression and anxiety, whatever the cause. AI-related job loss can add uncertainty and loss of identity, so it is important to watch for warning signs and seek support early.

How do I stop worrying about AI taking my job? Get clear information about your field, make a simple plan, learn one relevant skill at a time, limit anxious news-reading and talk to someone you trust. If worry affects sleep or daily life, consider therapy.

Which jobs are most affected by AI? Roles built around routine writing, translation, data entry, customer service and some design and coding tasks are seeing the earliest changes. Many jobs will change rather than disappear.

Can therapy help with job loss? Yes. Therapy can help you process the loss, manage stress and anxiety, rebuild confidence and plan your next steps with a clearer mind.`,
    image_url:
      "https://images.unsplash.com/photo-1541199249251-f713e6145474?auto=format&fit=crop&q=80&w=900&h=540",
    published_at: "2026-12-20T00:00:00.000Z",
  },
  {
    id: "family-counselling-divorce-pakistan",
    slug: "family-counselling-divorce-rate-pakistan",
    topic: "relationships",
    title: "Divorce in Pakistan: how family counselling can help",
    excerpt:
      "What Pakistan’s latest official divorce figures actually show—and how family counsellors can help couples communicate, make safer decisions, and protect family wellbeing.",
    body: `Conversations about divorce in Pakistan are often filled with alarming headlines, but the clearest nationwide picture comes from the Pakistan Bureau of Statistics (PBS). Understanding that data—and what it does not measure—can help families respond with care instead of fear or blame.

**What is the current divorce ratio in Pakistan?**

Pakistan’s 2023 Population and Housing Census recorded 499,017 divorced people among 142,924,350 people aged 15 and above. That is about 0.35% of the population in this age group. The census also recorded 210,895 people as separated, roughly 0.15%.

Among women aged 15 and above, 0.48% were recorded as divorced and 0.16% as separated. Among men, the figures were 0.23% divorced and 0.13% separated. Punjab had the highest provincial share recorded as divorced at 0.47%, followed by Sindh at 0.28%, Islamabad at 0.27%, Khyber Pakhtunkhwa at 0.12%, and Balochistan at 0.11%.

These are population shares, not the percentage of marriages that end in divorce each year. They also describe marital status at the time of the census—not every divorce that has ever occurred. For that reason, claims such as “one in three marriages ends in divorce in Pakistan” should not be treated as a national fact unless they are supported by a clear, representative dataset.

**Why the numbers need context**

Official figures can understate the full experience of marital breakdown. Some couples live apart without a formal divorce, some cases are not registered consistently, and social stigma can affect reporting. Court filings reported in individual cities may show local pressure on families, but they cannot be converted into a national divorce rate.

The most responsible conclusion is simple: divorce is still a small recorded share of Pakistan’s adult population, while many couples and families are experiencing serious conflict, separation, financial stress, and emotional strain that deserve timely support.

**When should a couple consider family counselling?**

Family or marriage counselling can be useful before conflict reaches a breaking point, and it can also support families who have already decided to separate. Consider speaking with a qualified counsellor when you notice:

- The same argument repeats without resolution
- Communication has become hostile, silent, or unsafe
- Trust has been damaged by secrecy, betrayal, or broken promises
- Financial pressure or extended-family boundaries are creating constant tension
- Parenting disagreements are affecting children
- One or both partners feel emotionally disconnected
- A major transition, loss, illness, or relocation has changed the relationship

**How family counsellors can help**

A family counsellor provides a structured, neutral space where each person can speak and listen more safely. Counselling is not about deciding who is “right,” and it does not guarantee reconciliation. Its purpose is to help people understand patterns, make informed choices, and reduce harm.

1. Slow down escalating conversations and establish respectful ground rules.
2. Identify the emotions and unmet needs underneath repeated arguments.
3. Teach practical communication, listening, and problem-solving skills.
4. Help couples set healthier boundaries with relatives, work, money, and technology.
5. Support cooperative parenting so children are not placed in the middle of adult conflict.
6. Explore whether rebuilding the relationship is safe and realistic.
7. If separation is chosen, support a calmer transition and clearer co-parenting plan.

**What family counselling should never do**

Counselling should not pressure someone to remain in an abusive or dangerous relationship. When there is violence, coercive control, stalking, threats, or fear for personal safety, individual safety planning and specialist support should come first. Joint sessions may not be appropriate.

**How to choose a family counsellor in Pakistan**

- Check the counsellor’s qualifications and experience with couples or family systems
- Ask which languages they offer and whether sessions are online or in person
- Discuss confidentiality, fees, session length, and cancellation rules before starting
- Look for a counsellor who remains neutral and explains their approach clearly
- Expect an initial assessment before goals and a session plan are agreed

Online family counselling can make support more accessible for couples living in different cities, Pakistanis overseas, or families who need greater privacy. A stable connection and a private room help sessions work better.

**A constructive next step**

You do not have to wait until divorce feels inevitable. Early counselling can help a couple understand whether the relationship can be repaired and what both people would need to change. If the marriage cannot or should not continue, counselling can still help family members move forward with greater clarity, dignity, and care for children.

Data note: Figures in this article are calculated from Pakistan Bureau of Statistics, Population and Housing Census 2023, Table 6: Population (15 Years and Above) by Sex, Age Group, Marital Status and Rural/Urban.`,
    image_url: "/blog/family-counselling-divorce-pakistan.webp",
    published_at: "2026-11-03T00:00:00.000Z",
  },
  {
    id: "sample-blog-sleep",
    slug: "sleep-and-stress",
    topic: "stress-and-burnout",
    title: "When stress starts showing up in your sleep",
    excerpt: "Small signs that your nervous system may need steadier support, and what to discuss in therapy.",
    body: `Stress often shows up in the body before we can name it clearly. Sleep is one of the first places people notice that something needs attention.

**Signs stress may be affecting sleep**
- Trouble falling asleep even when you feel tired
- Waking frequently or waking too early
- Restless sleep, vivid dreams, or waking unrefreshed
- Racing thoughts at bedtime or during the night

**What can help before therapy**
- Keep wake and sleep times as steady as possible
- Reduce screens and heavy conversations right before bed
- Use one short calming routine you repeat each night
- Notice whether caffeine, workload, or conflict is spiking late in the day

**When therapy may be useful**
If sleep disruption continues for weeks, starts affecting mood or focus, or comes with persistent [worry or panic](/blog/anxiety-symptoms-and-how-therapy-helps), a therapist can help you map triggers and build a steadier plan. At MindEase, sessions are fully online and matched to your language, concern, and schedule.`,
    image_url:
      "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=900&h=540",
    published_at: "2026-08-15T00:00:00.000Z",
  },
  {
    id: "sample-blog-first-session",
    slug: "first-therapy-session",
    title: "What happens in a first therapy session?",
    excerpt: "A simple overview of intake, confidentiality, goals, and how matching decisions are made.",
    body: `A first therapy session can feel uncertain if you have never done it before. Online sessions follow the same core steps, with a little extra attention to privacy and connection.

**Before the session**
- You share your concern, language preference, and timing with the care coordinator
- MindEase suggests therapists whose focus, fee, and availability fit your situation
- You receive session details, including how to join by video and what to prepare

**What usually happens in session one**
1. The therapist explains confidentiality and how online sessions work
2. You describe what brought you in and what you hope might change
3. The therapist asks clarifying questions about history, stressors, and current support
4. You agree on an initial focus for the next few sessions

**What you do not need to have ready**
You do not need a perfect explanation, a diagnosis, or a long story prepared. Many people begin with one sentence about what feels hardest right now.

**After the first session**
If the fit feels right, you can book follow-ups through the same care contact. If not, MindEase can suggest another therapist without you needing to start from scratch.`,
    image_url:
      "https://images.unsplash.com/photo-1516302752625-fcc3c50ae61f?auto=format&fit=crop&q=80&w=900&h=540",
    published_at: "2026-08-22T00:00:00.000Z",
  },
  {
    id: "sample-blog-family-therapy-online",
    slug: "family-therapy-online-eft-approach",
    topic: "relationships",
    title: "Family therapy online: how an EFT-informed approach works",
    excerpt:
      "How couples and families work through conflict, trust, and communication patterns in secure video sessions—with structured EFT-informed support and clear care coordination.",
    body: `Family therapy can help when communication breaks down, trust feels fragile, or the same arguments keep returning. At MindEase, this work happens fully online through secure video sessions.

**What family therapy focuses on**
- Recurring conflict, distance, or emotional disconnection
- Parenting stress, academic pressure, or family transitions
- Rebuilding trust after hurt, betrayal, or major life change
- Creating clearer boundaries and safer ways to talk

**An EFT-informed approach**
Emotionally Focused Therapy (EFT) looks at the emotional patterns beneath arguments. Instead of only solving the latest disagreement, therapy helps family members understand what each person is needing, fearing, or trying to protect. That often makes conversations feel less blaming and more workable.

**How online sessions work at MindEase**
1. You share your concern privately with the care coordinator.
2. We match you with a therapist whose focus, language, and fee fit your situation.
3. Sessions take place by video, with guidance on privacy, timing, and who joins each session.
4. Follow-ups and rescheduling stay simple through one care contact.

Online family therapy can work well when everyone has a private space, a stable connection, and clear expectations before the session begins. If you are unsure whether family therapy is the right next step, you can also start with a self-check or send a short message to the care coordinator.`,
    image_url:
      "https://images.unsplash.com/photo-1476703993599-0035a21b17a9?auto=format&fit=crop&q=80&w=900&h=540",
    published_at: "2026-09-02T00:00:00.000Z",
  },
];

function mergeBlogPosts(dbPosts: BlogPost[]) {
  const seen = new Set<string>();
  const merged: BlogPost[] = [];

  for (const post of dbPosts) {
    if (seen.has(post.slug)) continue;
    seen.add(post.slug);
    merged.push(post);
  }

  for (const post of fallbackPosts) {
    if (seen.has(post.slug)) continue;
    seen.add(post.slug);
    merged.push(post);
  }

  return merged
    .sort((a, b) => {
      const aTime = a.published_at ? new Date(a.published_at).getTime() : 0;
      const bTime = b.published_at ? new Date(b.published_at).getTime() : 0;
      return bTime - aTime;
    });
}

function enrichPost(post: BlogPost): BlogPost {
  const fallback = fallbackPosts.find((item) => item.slug === post.slug);

  return {
    ...fallback,
    ...post,
    body: post.body?.trim() || fallback?.body || post.excerpt || "",
  };
}

const POST_FIELDS = ["id", "title", "slug", "excerpt", "body", "image_url", "published_at", "updated_at"] as const;

/**
 * Only what a page needs from a database row. Every column is asked for, so articles keep showing when
 * supabase/migrations/content_from_ux4u.sql has not been run yet and its columns are missing.
 */
function fromRow(row: Record<string, unknown>) {
  const post = Object.fromEntries(POST_FIELDS.map((field) => [field, row[field]])) as BlogPost;
  // Left out when empty, so a database copy of a built-in article keeps the language and topic from the code.
  const extra = (field: string) => (typeof row[field] === "string" && row[field].trim() ? row[field].trim() : undefined);
  const [seoTitle, seoDescription, lang, topic] = ["seo_title", "seo_description", "lang", "topic"].map(extra);
  if (seoTitle) post.seo_title = seoTitle;
  if (seoDescription) post.seo_description = seoDescription;
  if (lang && Object.hasOwn(blogLanguages, lang)) post.lang = lang as BlogLang;
  if (topic) post.topic = topic;
  return post;
}

/** Scheduled articles are stored as published with a date in the future. */
const isOut = (post: BlogPost) => !post.published_at || new Date(post.published_at).getTime() <= Date.now();

/** When the article last changed. A scheduled article is saved before the day it comes out. */
export function lastChanged(post: BlogPost) {
  const dates = [post.published_at, post.updated_at].filter((date): date is string => Boolean(date));
  return dates.length ? new Date(Math.max(...dates.map((date) => new Date(date).getTime()))) : undefined;
}

// Scheduled articles come first in this order, so the limit leaves room for them.
async function fetchPublishedPosts(limit = "50") {
  if (!PUBLIC_READ_KEY) return [];

  const query = new URLSearchParams({
    select: "*",
    status: "eq.published",
    order: "published_at.desc",
    limit,
  });

  const response = await fetch(`${SUPABASE_URL}/rest/v1/blog_posts?${query}`, {
    headers: {
      apikey: PUBLIC_READ_KEY,
      authorization: `Bearer ${PUBLIC_READ_KEY}`,
    },
    cache: "no-store",
  });

  if (!response.ok) return [];
  return ((await response.json()) as Record<string, unknown>[]).map(fromRow).filter(isOut);
}

export const isAdultPost = (post: BlogPost) => ["sexual-health", "porn-addiction"].includes(post.topic ?? "");

// Everyone lands on the homepage, so adult topics are left to search, the articles page and their own topic pages.
const homepagePosts = (posts: BlogPost[]) =>
  mergeBlogPosts(posts).map(enrichPost).filter((post) => blogLang(post) === "en" && !isAdultPost(post)).slice(0, 3);

/** The latest three posts, for the homepage. */
export async function getPublishedBlogPosts() {
  try {
    const posts = await fetchPublishedPosts();
    return homepagePosts(posts);
  } catch {
    return homepagePosts([]);
  }
}

/** Every published post, so the sitemap, feed and llms.txt list older articles too. */
export async function getAllPublishedBlogPosts() {
  try {
    return mergeBlogPosts(await fetchPublishedPosts("200")).map(enrichPost);
  } catch {
    return mergeBlogPosts([]);
  }
}

/** The same article in other languages, itself included: { en: "/blog/a", ur: "/blog/b" }. Empty when there is only one. */
export function translationsOf(post: BlogPost, posts: BlogPost[]): Partial<Record<BlogLang, string>> {
  if (!post.translationOf) return {};
  const same = posts.filter((item) => item.translationOf === post.translationOf);
  return same.length > 1 ? Object.fromEntries(same.map((item) => [blogLang(item), `/blog/${item.slug}`])) : {};
}

/** Up to three articles in the same language, those on the same concern first. */
export function relatedPosts(post: BlogPost, posts: BlogPost[]) {
  return posts
    .filter((item) => item.slug !== post.slug && blogLang(item) === blogLang(post) && (isAdultPost(post) || !isAdultPost(item)))
    .sort((a, b) => Number(b.topic === post.topic && !!post.topic) - Number(a.topic === post.topic && !!post.topic))
    .slice(0, 3);
}

export async function getBlogPostBySlug(slug: string) {
  const fallback = fallbackPosts.find((post) => post.slug === slug);

  try {
    if (PUBLIC_READ_KEY) {
      const query = new URLSearchParams({
        select: "*",
        slug: `eq.${slug}`,
        status: "eq.published",
        limit: "1",
      });

      const response = await fetch(`${SUPABASE_URL}/rest/v1/blog_posts?${query}`, {
        headers: {
          apikey: PUBLIC_READ_KEY,
          authorization: `Bearer ${PUBLIC_READ_KEY}`,
        },
        cache: "no-store",
      });

      if (response.ok) {
        const posts = ((await response.json()) as Record<string, unknown>[]).map(fromRow).filter(isOut);
        if (posts[0]) return enrichPost(posts[0]);
      }
    }
  } catch {
    // Fall back to built-in article content below.
  }

  return fallback ? enrichPost(fallback) : null;
}
