import { CountryPage, countryMetadata } from "../abroad/CountryPage";
import { uae } from "../abroad/uae";

export const dynamic = "force-dynamic";
export const metadata = countryMetadata(uae);

export default function UaePage() {
  return <CountryPage country={uae} />;
}
