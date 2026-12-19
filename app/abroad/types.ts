import type { ReactNode } from "react";

export type City = {
  slug: string;
  name: string;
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

/**
 * Pages for Pakistanis living in one country. General information only: MindEase has no office
 * in these countries, and nothing here may suggest that its therapists are registered there.
 */
export type Country = {
  slug: string;
  /** As it reads after "in": "the UK", "Germany". */
  name: string;
  description: string;
  keywords: string[];
  intro: string;
  currency: string;
  /** "pounds", "euros" */
  money: string;
  times: string;
  cities: City[];
  /** What someone there should know before they choose MindEase, after "We are online only". */
  goodToKnow: Array<{ title: string; text: ReactNode }>;
  urgentHelp: ReactNode;
  /** A free or public way to get help in that country. */
  publicHelp: ReactNode;
  /** Where the population figures come from. */
  sources?: ReactNode;
};
