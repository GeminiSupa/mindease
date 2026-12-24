import { CityPage, cityMetadata, type CityProps } from "../../abroad/CityPage";
import { saudiArabia } from "../../abroad/saudi-arabia";

export const dynamic = "force-dynamic";
export const generateMetadata = (props: CityProps) => cityMetadata(saudiArabia, props);

export default function SaudiArabiaCityPage({ params }: CityProps) {
  return <CityPage country={saudiArabia} params={params} />;
}
