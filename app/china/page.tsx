import { CountryPage, countryMetadata } from "../abroad/CountryPage";
import { china } from "../abroad/china";

export const dynamic = "force-dynamic";
export const metadata = countryMetadata(china);

export default function ChinaPage() {
  return <CountryPage country={china} />;
}
