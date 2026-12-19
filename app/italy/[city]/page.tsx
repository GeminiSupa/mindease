import { CityPage, cityMetadata, type CityProps } from "../../abroad/CityPage";
import { italy } from "../../abroad/italy";

export const dynamic = "force-dynamic";
export const generateMetadata = (props: CityProps) => cityMetadata(italy, props);

export default function ItalyCityPage({ params }: CityProps) {
  return <CityPage country={italy} params={params} />;
}
