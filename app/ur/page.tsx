import LanguageLanding, { languageMetadata } from "../components/LanguageLanding";

export const dynamic = "force-dynamic";
export const metadata = languageMetadata("ur");

export default function UrduPage() {
  return <LanguageLanding lang="ur" />;
}
