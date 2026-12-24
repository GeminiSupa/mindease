import { CityPage, cityMetadata, type CityProps } from "../../abroad/CityPage";
import { spain } from "../../abroad/spain";

export const dynamic = "force-dynamic";
export const generateMetadata = (props: CityProps) => cityMetadata(spain, props);

export default function SpainCityPage({ params }: CityProps) {
  return <CityPage country={spain} params={params} />;
}
