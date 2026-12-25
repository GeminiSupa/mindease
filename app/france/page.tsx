import { CountryPage, countryMetadata } from "../abroad/CountryPage";
import { france } from "../abroad/france";

export const dynamic = "force-dynamic";
export const metadata = countryMetadata(france);

export default function FrancePage() {
  return <CountryPage country={france} />;
}
