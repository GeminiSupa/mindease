import { CityPage, cityMetadata, type CityProps } from "../../abroad/CityPage";
import { uae } from "../../abroad/uae";

export const dynamic = "force-dynamic";
export const generateMetadata = (props: CityProps) => cityMetadata(uae, props);

export default function UaeCityPage({ params }: CityProps) {
  return <CityPage country={uae} params={params} />;
}
