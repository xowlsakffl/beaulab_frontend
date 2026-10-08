import { notFound } from "next/navigation";
import { StaffFormPage } from "@/components/account-staff/StaffFormPage";
export const metadata = { title: "직원 수정 | 뷰랩 관리자" };
export default async function Page({params}:{params:Promise<{id:string}>}) {const {id}=await params;const staffId=Number(id);if(!/^\d+$/.test(id)||!Number.isSafeInteger(staffId)||staffId<1)notFound();return <StaffFormPage id={staffId}/>;}
