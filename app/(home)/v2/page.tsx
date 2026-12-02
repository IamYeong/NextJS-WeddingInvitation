import Home, { generateMetadata as homeMetadata } from "../page";
import { CoverVariantProvider } from "@/app/components/papillon/introduction/CoverVariant";

export const generateMetadata = homeMetadata;

export default function VariantPage() {
  return <CoverVariantProvider variant="v2"><Home /></CoverVariantProvider>;
}
