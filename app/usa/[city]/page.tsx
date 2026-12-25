import { CityPage, cityMetadata, type CityProps } from "../../abroad/CityPage";
import { usa } from "../../abroad/usa";

export const dynamic = "force-dynamic";
export const generateMetadata = (props: CityProps) => cityMetadata(usa, props);

export default function UsaCityPage({ params }: CityProps) {
  return <CityPage country={usa} params={params} />;
}
