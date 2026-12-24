import { CountryPage, countryMetadata } from "../abroad/CountryPage";
import { bahrain } from "../abroad/bahrain";

export const dynamic = "force-dynamic";
export const metadata = countryMetadata(bahrain);

export default function BahrainPage() {
  return <CountryPage country={bahrain} />;
}
