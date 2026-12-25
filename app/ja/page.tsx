import LanguageLanding, { languageMetadata } from "../components/LanguageLanding";

export const dynamic = "force-dynamic";
export const metadata = languageMetadata("ja");

export default function JapanesePage() {
  return <LanguageLanding lang="ja" />;
}
