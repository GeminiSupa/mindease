import { CountryPage, countryMetadata } from "../abroad/CountryPage";
import { ireland } from "../abroad/ireland";

export const dynamic = "force-dynamic";
export const metadata = countryMetadata(ireland);

export default function IrelandPage() {
  return <CountryPage country={ireland} />;
}
