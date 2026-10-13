"use client";
import React from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CategoryBadgeList,
  FormCheckbox,
  StatusValueBadge,
} from "@beaulab/ui-admin";
import { ConsultationPhoto } from "./ConsultationPhoto";
import { EmptyImagePlaceholder, ImageSlotLabel } from "@/components/common/EmptyImagePlaceholder";
import {
  CONDITION_LABELS,
  TIMING_LABELS,
  money,
  type ConsultationDetail,
  type ConsultationImage,
} from "@/lib/remote-consultation/types";
export function Section({
  title,
  children,
  action,
  className = "",
  contentClassName,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  contentClassName?: string;
}) {
  return (
    <Card as="section" className={`min-w-0 rounded-xl border border-gray-200 bg-white p-5 ${className}`}>
      <CardHeader className="mb-5 flex flex-wrap items-center justify-between gap-3 space-y-0">
        <CardTitle>{title}</CardTitle>
        {action}
      </CardHeader>
      <CardContent className={contentClassName}>{children}</CardContent>
    </Card>
  );
}
export function ApprovalBadge({ status }: { status: ConsultationDetail["approval_status"] }) {
  return (
    <StatusValueBadge
      label={{ PENDING: "신청", REVIEWING: "검수", APPROVED: "승인", REJECTED: "반려" }[status]}
      color={
        status === "APPROVED"
          ? "success"
          : status === "REJECTED"
            ? "error"
            : status === "REVIEWING"
              ? "warning"
              : "info"
      }
    />
  );
}
export function MemberInfo({ data, action }: { data: ConsultationDetail; action?: React.ReactNode }) {
  const fields: Array<[string, React.ReactNode]> = [
    ["이름", data.name],
    ["생년월일", data.birth_date],
    ["성별", data.gender === "MALE" ? "남자" : "여자"],
    ["예상 수술 시기", TIMING_LABELS[data.surgery_timing] ?? "—"],
    ["전화번호", data.phone],
    ["관심부위", <CategoryBadgeList key="categories" values={data.categories.map((category) => category.name)} />],
    ["키", data.height_cm === null ? "—" : `${data.height_cm}cm`],
    ["수술예산", money(data.budget_amount)],
  ];
  return (
    <Section title="회원정보" action={action}>
      <dl className="grid gap-x-6 gap-y-3 lg:grid-cols-2">
        {fields.map(([name, value]) => (
          <div key={name} className="grid grid-cols-[7.25rem_minmax(0,1fr)] gap-3">
            <dt className="pt-0.5 text-xs font-semibold text-gray-500">{name}</dt>
            <dd className="min-w-0 text-sm leading-6 break-words text-gray-800">{value || "—"}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
function Photos({
  consultationId,
  images,
  member = false,
}: {
  consultationId: number;
  images: ConsultationImage[];
  member?: boolean;
}) {
  const slots = member ? ["FRONT", "SIDE", "ANGLE_45", "OTHER"] : ["0", "1", "2", "3"];
  const labels: Record<string, string> = { FRONT: "정면", SIDE: "측면", ANGLE_45: "45도", OTHER: "기타" };
  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {slots.map((slot, index) => {
          const photo = member ? images.find((image) => image.slot === slot) : images[index];
          const title = member ? labels[slot] : `스타일 ${index + 1}`;
          return (
            <div key={slot} className="relative min-w-0">
              {photo ? (
                <ConsultationPhoto
                  key={`${photo.id}:${photo.url}`}
                  consultationId={consultationId}
                  image={photo}
                  title={title}
                  className="aspect-[76/44] min-h-28 w-full rounded-lg border border-gray-200 bg-gray-50"
                />
              ) : (
                <EmptyImagePlaceholder className="aspect-[76/44] min-h-28 w-full pt-6" label={`${title} 이미지 없음`} />
              )}
              <ImageSlotLabel>{title ?? "이미지"}</ImageSlotLabel>
            </div>
          );
        })}
      </div>
    </>
  );
}
export function ApplicationSections({ data }: { data: ConsultationDetail }) {
  return (
    <>
      <Section title="회원이미지">
        <Photos
          consultationId={data.id}
          images={data.images.filter((image) => image.collection === "member_images")}
          member
        />
      </Section>
      <Section title="원하는 스타일">
        <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,7fr)]">
          <p className="min-w-0 text-sm leading-6 break-words whitespace-pre-wrap text-gray-700">
            {data.desired_style || "등록된 설명이 없습니다."}
          </p>
          <Photos
            consultationId={data.id}
            images={data.images.filter((image) => image.collection === "style_images")}
          />
        </div>
      </Section>
      <div className="grid min-w-0 gap-4 md:grid-cols-2">
        <Section title="회원 특이사항">
          <div className="flex flex-col items-start gap-3">
            {Object.entries(CONDITION_LABELS).map(([key, label]) => {
              const selected = data.special_conditions.includes(key);
              return (
                <FormCheckbox
                  key={key}
                  size="sm"
                  checked={selected}
                  readOnly
                  onChange={() => undefined}
                  label={label}
                  labelClassName={`text-sm leading-6 ${selected ? "font-medium text-gray-800" : "text-gray-500"}`}
                />
              );
            })}
          </div>
        </Section>
        <Section title="문의사항">
          <p className="text-sm leading-6 break-words whitespace-pre-wrap text-gray-700">
            {data.inquiry || "등록된 문의사항이 없습니다."}
          </p>
        </Section>
      </div>
    </>
  );
}
