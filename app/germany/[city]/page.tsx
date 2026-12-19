import { CityPage, cityMetadata, type CityProps } from "../../abroad/CityPage";
import { germany } from "../../abroad/germany";

export const dynamic = "force-dynamic";
export const generateMetadata = (props: CityProps) => cityMetadata(germany, props);

export default function GermanyCityPage({ params }: CityProps) {
  return <CityPage country={germany} params={params} />;
}
