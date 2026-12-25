import LanguageLanding, { languageMetadata } from "../components/LanguageLanding";

export const dynamic = "force-dynamic";
export const metadata = languageMetadata("zh-Hans");

export default function ChinesePage() {
  return <LanguageLanding lang="zh-Hans" />;
}
