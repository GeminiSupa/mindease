import { CountryPage, countryMetadata } from "../abroad/CountryPage";
import { saudiArabia } from "../abroad/saudi-arabia";

export const dynamic = "force-dynamic";
export const metadata = countryMetadata(saudiArabia);

export default function SaudiArabiaPage() {
  return <CountryPage country={saudiArabia} />;
}
