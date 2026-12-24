import { CountryPage, countryMetadata } from "../abroad/CountryPage";
import { oman } from "../abroad/oman";

export const dynamic = "force-dynamic";
export const metadata = countryMetadata(oman);

export default function OmanPage() {
  return <CountryPage country={oman} />;
}
