/**
 * Languages articles and landing pages are written in, and the words around each article.
 * Writing in a language does not mean a therapist speaks it: `sessions` says what is really on offer.
 */
export type BlogLang = "en" | "ur" | "ur-Latn" | "zh-Hans" | "ja";

export type BlogLabels = {
  /** The language's own name. */
  name: string;
  dir?: "rtl";
  locale: string;
  /** Landing page in this language, or "" when there is none. */
  home: string;
  kicker: string;
  homeLabel: string;
  therapists: string;
  contact: string;
  allArticles: string;
  publishedBy: string;
  book: string;
  seeTherapists: string;
  heroNote: string;
  askTitle: string;
  askText: string;
  whatsapp: string;
  /** Typed into WhatsApp for the reader, who can change it before sending. */
  message: (title: string) => string;
  email: string;
  therapistsTitle: string;
  therapistsText: string;
  perSession: string;
  /** A language the therapists shown under the article must list. */
  mustSpeak?: RegExp;
  related: string;
  alsoIn: string;
  notice: string;
  /** Heading above the questions, so they can be published as FAQ data. */
  faq: string;
};

export const blogLanguages: Record<BlogLang, BlogLabels> = {
  en: {
    name: "English", locale: "en-GB", home: "",
    kicker: "Wellbeing journal", homeLabel: "Home", therapists: "Therapists", contact: "Contact", allArticles: "All articles", publishedBy: "Published by",
    book: "Book a session", seeTherapists: "See therapists and fees",
    heroNote: "Private video sessions. You confirm the therapist, time and fee before you pay.",
    askTitle: "Would it help to ask someone?",
    askText: "Tell us in a sentence what is going on. A coordinator will suggest a therapist and tell you the fee. Asking is free.",
    whatsapp: "Ask on WhatsApp", message: (title) => `Hello MindEase, I read "${title}" and I would like help finding a therapist.`, email: "Email us",
    therapistsTitle: "Talk to a therapist online", therapistsText: "These therapists are taking online requests.", perSession: "per session",
    related: "Read next", alsoIn: "Also in", faq: "Frequently asked questions",
    notice: "This article is general information, not medical advice. MindEase is not an emergency service.",
  },
  ur: {
    name: "اردو", dir: "rtl", locale: "ur-PK", home: "/ur",
    kicker: "ذہنی صحت کے مضامین", homeLabel: "ہوم", therapists: "ماہرین", contact: "رابطہ", allArticles: "تمام مضامین", publishedBy: "ناشر:",
    book: "سیشن بک کریں", seeTherapists: "ماہرین اور فیس دیکھیں",
    heroNote: "ویڈیو پر نجی سیشن۔ ماہر، وقت اور فیس پہلے طے ہوتی ہے، ادائیگی بعد میں۔",
    askTitle: "کسی سے پوچھنا چاہتے ہیں؟",
    askText: "ایک جملے میں بتائیں کہ کیا پریشانی ہے۔ ہمارا کوآرڈینیٹر مناسب ماہر تجویز کرے گا اور فیس بتائے گا۔ پوچھنے کی کوئی فیس نہیں۔",
    whatsapp: "واٹس ایپ پر پوچھیں", message: (title) => `السلام علیکم مائنڈ ایز، میں نے مضمون "${title}" پڑھا ہے۔ مجھے ماہر کے انتخاب میں مدد چاہیے۔`, email: "ای میل کریں",
    therapistsTitle: "اردو میں بات کرنے والے ماہرین", therapistsText: "یہ ماہرین آن لائن سیشن لے رہے ہیں۔", perSession: "فی سیشن", mustSpeak: /urdu/i,
    related: "مزید پڑھیں", alsoIn: "یہ مضمون", faq: "اکثر پوچھے جانے والے سوالات",
    notice: "یہ مضمون عام معلومات کے لیے ہے، طبی مشورہ نہیں۔ مائنڈ ایز ہنگامی سروس نہیں ہے۔",
  },
  "ur-Latn": {
    name: "Roman Urdu", locale: "en-GB", home: "/ur",
    kicker: "Roman Urdu mein", homeLabel: "Home", therapists: "Therapists", contact: "Rabta", allArticles: "Tamam mazameen", publishedBy: "Publisher:",
    book: "Session book karein", seeTherapists: "Therapists aur fees dekhein",
    heroNote: "Video par private session. Therapist, waqt aur fees pehle tay hoti hai, payment baad mein.",
    askTitle: "Kisi se poochna chahte hain?",
    askText: "Ek jumle mein batayein ke kya pareshani hai. Hamara coordinator munasib therapist suggest karega aur fees batayega. Poochna bilkul free hai.",
    whatsapp: "WhatsApp par poochein", message: (title) => `Assalam o alaikum MindEase, maine "${title}" parha hai. Mujhe therapist dhoondne mein madad chahiye.`, email: "Email karein",
    therapistsTitle: "Urdu mein baat karne wale therapists", therapistsText: "Yeh therapists online sessions le rahe hain.", perSession: "fi session", mustSpeak: /urdu/i,
    related: "Mazeed parhein", alsoIn: "Yeh mazmoon", faq: "Aksar pooche jane wale sawalat",
    notice: "Yeh mazmoon aam maloomat ke liye hai, medical mashwara nahi. MindEase emergency service nahi hai.",
  },
  "zh-Hans": {
    name: "中文", locale: "zh-CN", home: "/zh",
    kicker: "心理健康文章", homeLabel: "首页", therapists: "咨询师", contact: "联系我们", allArticles: "全部文章", publishedBy: "发布：",
    book: "预约咨询", seeTherapists: "查看咨询师与费用",
    heroNote: "私密视频咨询。先确认咨询师、时间和费用，再付款。",
    askTitle: "想先问一问吗？",
    askText: "用一两句话告诉我们您的情况和希望使用的语言，协调员会推荐合适的咨询师并说明费用。询问免费，可以用中文留言，回复可能使用英文。",
    whatsapp: "WhatsApp 咨询", message: (title) => `您好 MindEase，我读了《${title}》，想找一位会说中文的咨询师。(I am looking for a Chinese-speaking therapist.)`, email: "发送邮件",
    therapistsTitle: "资料中列出中文的咨询师", therapistsText: "预约前，请先与协调员确认其中文水平是否符合您的需要。", perSession: "每次", mustSpeak: /chinese|mandarin/i,
    related: "延伸阅读", alsoIn: "其他语言版本：", faq: "常见问题",
    notice: "本文仅供一般参考，不构成医疗建议。MindEase 不提供紧急救援服务。",
  },
  ja: {
    name: "日本語", locale: "ja-JP", home: "/ja",
    kicker: "こころの健康", homeLabel: "ホーム", therapists: "セラピスト", contact: "お問い合わせ", allArticles: "記事一覧", publishedBy: "発行：",
    book: "予約する", seeTherapists: "セラピストと料金を見る",
    heroNote: "セッションは英語またはウルドゥー語です。日本語での対応はありません。担当者・日時・料金を確認してからお支払いいただきます。",
    askTitle: "まずは質問してみませんか",
    askText: "ご状況を一、二文でお送りください。担当者がセラピストと料金をご案内します。お問い合わせは無料です。返信は英語になります。",
    whatsapp: "WhatsAppで質問する", message: (title) => `Hello MindEase, I live in Japan and read "${title}". I would like help finding an English or Urdu-speaking therapist.`, email: "メールで問い合わせる",
    therapistsTitle: "英語またはウルドゥー語で話せるセラピスト", therapistsText: "オンラインで新しい相談を受け付けています。", perSession: "1回", mustSpeak: /english|urdu/i,
    related: "関連記事", alsoIn: "他の言語：", faq: "よくある質問",
    notice: "この記事は一般的な情報であり、医学的な助言ではありません。MindEaseは緊急対応サービスではありません。",
  },
};

export const blogLang = (post: { lang?: BlogLang }): BlogLang => post.lang ?? "en";
