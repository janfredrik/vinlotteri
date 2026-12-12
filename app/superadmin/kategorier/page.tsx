import { redirect } from "next/navigation";
import PrizeCategories from "@/components/superadmin/PrizeCategories";
import { isSuper } from "@/lib/http";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  if (!(await isSuper())) redirect("/superadmin");
  return <PrizeCategories />;
}
