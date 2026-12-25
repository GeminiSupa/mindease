import { CountryPage, countryMetadata } from "../abroad/CountryPage";
import { usa } from "../abroad/usa";

export const dynamic = "force-dynamic";
export const metadata = countryMetadata(usa);

export default function UsaPage() {
  return <CountryPage country={usa} />;
}
