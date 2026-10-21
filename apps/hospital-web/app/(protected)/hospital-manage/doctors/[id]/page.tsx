import { notFound } from "next/navigation";
import { DoctorProfilePage } from "@/components/doctor/DoctorProfilePage";

export default async function DoctorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id)) notFound();
  return <DoctorProfilePage doctorId={Number(id)} />;
}
