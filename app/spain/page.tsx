import { CountryPage, countryMetadata } from "../abroad/CountryPage";
import { spain } from "../abroad/spain";

export const dynamic = "force-dynamic";
export const metadata = countryMetadata(spain);

export default function SpainPage() {
  return <CountryPage country={spain} />;
}
