import type { ReactNode } from "react";

export type City = {
  slug: string;
  name: string;
  /** Replaces the usual page title where people search differently. */
  title?: string;
  description: string;
  intro: string;
  /** What this page talks about that the other cities' pages do not. */
  themeHeading: string;
  theme: string[];
  topicsHeading: string;
  topics: string[];
  /** Left out where no official figure could be confirmed. */
  population?: string;
  local: { name: string; text: string; url: string };
  questions: Array<[string, string]>;
  /** Puts therapists who list these focus areas first. */
  match: RegExp;
  related: Array<[string, string]>;
};

/** Something people there bring to therapy, and the page that covers it. */
export type Concern = { title: string; text: string; href: string; link: string };

export type LanguageNote = { lang: "ur" | "de" | "it" | "es" | "pt" | "fr" | "nl" | "no" | "ja" | "zh-Hans"; heading: string; text: string };

/** Daily life, session times and local help. See guides.tsx. */
export type Guide = {
  timezone: string;
  lifeHeading: string;
  life: string[];
  topics: string[];
  timesNote: string;
  /** Free or public help in that country, and where to check a licence. Only details an official source confirms. */
  help: Array<{ name: string; text: string; url?: string }>;
  questions: Array<[string, string]>;
  read: Array<[string, string]>;
};

/**
 * Pages for Pakistanis living in one country. General information only: MindEase has no office
 * in these countries, and nothing here may suggest that its therapists are registered there.
 */
export type Country = {
  slug: string;
  /** As it reads after "in": "the UK", "Germany". */
  name: string;
  /** Plain country name for structured data. */
  areaName: string;
  /** Page title and heading, worded the way people there search. */
  title: string;
  heading: string;
  description: string;
  keywords: string[];
  intro: string;
  concerns: Concern[];
  questions: Array<[string, string]>;
  notes: LanguageNote[];
  currency: string;
  /** "pounds", "euros" */
  money: string;
  times: string;
  /** The same thing in a few words, for the fact card. */
  timeShort: string;
  /** Empty where one page covers the whole country. */
  cities: City[];
  /** What someone there should know before they choose MindEase, after "We are online only". */
  goodToKnow: Array<{ title: string; text: ReactNode }>;
  urgentHelp: ReactNode;
  guide: Guide;
  /** Where the population figures come from. */
  sources?: ReactNode;
};
