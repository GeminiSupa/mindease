import { CityPage, cityMetadata, type CityProps } from "../../abroad/CityPage";
import { portugal } from "../../abroad/portugal";

export const dynamic = "force-dynamic";
export const generateMetadata = (props: CityProps) => cityMetadata(portugal, props);

export default function PortugalCityPage({ params }: CityProps) {
  return <CityPage country={portugal} params={params} />;
}
