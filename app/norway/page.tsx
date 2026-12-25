import { CountryPage, countryMetadata } from "../abroad/CountryPage";
import { norway } from "../abroad/norway";

export const dynamic = "force-dynamic";
export const metadata = countryMetadata(norway);

export default function NorwayPage() {
  return <CountryPage country={norway} />;
}
