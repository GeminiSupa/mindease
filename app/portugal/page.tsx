import { CountryPage, countryMetadata } from "../abroad/CountryPage";
import { portugal } from "../abroad/portugal";

export const dynamic = "force-dynamic";
export const metadata = countryMetadata(portugal);

export default function PortugalPage() {
  return <CountryPage country={portugal} />;
}
