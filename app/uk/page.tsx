import { CountryPage, countryMetadata } from "../abroad/CountryPage";
import { uk } from "../abroad/uk";

export const dynamic = "force-dynamic";
export const metadata = countryMetadata(uk);

export default function UkPage() {
  return <CountryPage country={uk} />;
}
