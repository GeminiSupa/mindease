import { CountryPage, countryMetadata } from "../abroad/CountryPage";
import { qatar } from "../abroad/qatar";

export const dynamic = "force-dynamic";
export const metadata = countryMetadata(qatar);

export default function QatarPage() {
  return <CountryPage country={qatar} />;
}
