import { CountryPage, countryMetadata } from "../abroad/CountryPage";
import { kuwait } from "../abroad/kuwait";

export const dynamic = "force-dynamic";
export const metadata = countryMetadata(kuwait);

export default function KuwaitPage() {
  return <CountryPage country={kuwait} />;
}
