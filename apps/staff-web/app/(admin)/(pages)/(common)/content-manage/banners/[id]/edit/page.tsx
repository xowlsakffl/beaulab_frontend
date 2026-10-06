import { notFound, redirect } from "next/navigation";

export const metadata = { title: "배너/팝업 수정 | 뷰랩 관리자" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) notFound();
  redirect(`/content-manage/banners?edit=${id}`);
}
