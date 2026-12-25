import { CountryPage, countryMetadata } from "../abroad/CountryPage";
import { netherlands } from "../abroad/netherlands";

export const dynamic = "force-dynamic";
export const metadata = countryMetadata(netherlands);

export default function NetherlandsPage() {
  return <CountryPage country={netherlands} />;
}
