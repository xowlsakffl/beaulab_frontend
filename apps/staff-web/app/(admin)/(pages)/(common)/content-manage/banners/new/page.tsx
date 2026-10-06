import { redirect } from "next/navigation";

export const metadata = { title: "배너/팝업 등록 | 뷰랩 관리자" };
export default function Page() {
  redirect("/content-manage/banners?create=1");
}
