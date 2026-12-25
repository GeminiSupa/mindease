import { CountryPage, countryMetadata } from "../abroad/CountryPage";
import { japan } from "../abroad/japan";

export const dynamic = "force-dynamic";
export const metadata = countryMetadata(japan);

export default function JapanPage() {
  return <CountryPage country={japan} />;
}
