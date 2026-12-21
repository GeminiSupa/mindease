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
};

export const fallbackPosts: BlogPost[] = [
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
If sleep disruption continues for weeks, starts affecting mood or focus, or comes with persistent worry or panic, a therapist can help you map triggers and build a steadier plan. At MindEase, sessions are fully online and matched to your language, concern, and schedule.`,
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

function mergeBlogPosts(dbPosts: BlogPost[], limit?: number) {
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
    })
    .slice(0, limit);
}

function enrichPost(post: BlogPost): BlogPost {
  const fallback = fallbackPosts.find((item) => item.slug === post.slug);

  return {
    ...fallback,
    ...post,
    body: post.body?.trim() || fallback?.body || post.excerpt || "",
  };
}

async function fetchPublishedPosts(limit = "10") {
  if (!PUBLIC_READ_KEY) return [];

  const query = new URLSearchParams({
    select: "id,title,slug,excerpt,body,image_url,published_at",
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
  return (await response.json()) as BlogPost[];
}

/** The latest three posts, for the homepage. */
export async function getPublishedBlogPosts() {
  try {
    const posts = await fetchPublishedPosts();
    return mergeBlogPosts(posts, 3);
  } catch {
    return mergeBlogPosts([], 3);
  }
}

/** Every published post, so the sitemap, feed and llms.txt list older articles too. */
export async function getAllPublishedBlogPosts() {
  try {
    return mergeBlogPosts(await fetchPublishedPosts("200"));
  } catch {
    return mergeBlogPosts([]);
  }
}

export async function getBlogPostBySlug(slug: string) {
  const fallback = fallbackPosts.find((post) => post.slug === slug);

  try {
    if (PUBLIC_READ_KEY) {
      const query = new URLSearchParams({
        select: "id,title,slug,excerpt,body,image_url,published_at",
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
        const posts = (await response.json()) as BlogPost[];
        if (posts[0]) return enrichPost(posts[0]);
      }
    }
  } catch {
    // Fall back to built-in article content below.
  }

  return fallback ? enrichPost(fallback) : null;
}
