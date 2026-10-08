import { buildAdminPageMetadata } from "@/lib/common/routing/admin-pages";
import { CategoryManagementPage } from "@/components/category-management/CategoryManagementPage";

export const metadata = buildAdminPageMetadata("/category-hashtag-manage/categories");

export default function CategoriesPage() {
  return <CategoryManagementPage />;
}
