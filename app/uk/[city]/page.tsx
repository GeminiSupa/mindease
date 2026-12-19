import { CityPage, cityMetadata, type CityProps } from "../../abroad/CityPage";
import { uk } from "../../abroad/uk";

export const dynamic = "force-dynamic";
export const generateMetadata = (props: CityProps) => cityMetadata(uk, props);

export default function UkCityPage({ params }: CityProps) {
  return <CityPage country={uk} params={params} />;
}
