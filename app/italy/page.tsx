import { CountryPage, countryMetadata } from "../abroad/CountryPage";
import { italy } from "../abroad/italy";

export const dynamic = "force-dynamic";
export const metadata = countryMetadata(italy);

export default function ItalyPage() {
  return <CountryPage country={italy} />;
}
