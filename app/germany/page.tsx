import { CountryPage, countryMetadata } from "../abroad/CountryPage";
import { germany } from "../abroad/germany";

export const dynamic = "force-dynamic";
export const metadata = countryMetadata(germany);

export default function GermanyPage() {
  return <CountryPage country={germany} />;
}
