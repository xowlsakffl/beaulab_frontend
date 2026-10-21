"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { isApiRequestCanceledError } from "@beaulab/api-client/web";
import { ActionErrorBanner, Button, CheckboxFilterDropdown, EmptyImagePlaceholder, InputField, ListBoard, Pagination, RotateCcw, Search, SpinnerBlock, SquarePlus, StatusValueBadge } from "@beaulab/ui-admin";
import { hospitalApi } from "@/lib/common/api";
import { mediaUrl } from "@/lib/hospital-profile";
import { doctorStatus, doctorStatusView, type DoctorCard, type DoctorOptions } from "@/lib/doctor-profile";

function Filter({ label, values, options, onChange }: { label: string; values: string[]; options: { value: string; label: string }[]; onChange: (values: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => { if (!ref.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  return <div className="flex items-center gap-2"><span className="whitespace-nowrap text-xs text-gray-600">{label}</span><div className="w-32">
    <CheckboxFilterDropdown label={label} hideLabel containerRef={ref} selectedValues={values} options={options}
      isOpen={open} onToggleOpen={() => setOpen(!open)} selectionDisplay="count"
      onToggleValue={(value) => onChange(values.includes(value) ? values.filter((v) => v !== value) : [...values, value])}
      onToggleAll={() => onChange(values.length === options.length ? [] : options.map((o) => o.value))} />
  </div></div>;
}

export function DoctorGallery() {
  const params = useSearchParams();
  const router = useRouter();
  const [search, setSearch] = useState(params.get("search") ?? "");
  const [rows, setRows] = useState<DoctorCard[]>([]);
  const [options, setOptions] = useState<DoctorOptions | null>(null);
  const [meta, setMeta] = useState({ total: 0, current_page: 1, last_page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const statuses = params.get("statuses")?.split(",").filter(Boolean) ?? [];
  const positions = params.get("positions")?.split(",").filter(Boolean) ?? [];
  const categories = params.get("categories")?.split(",").filter(Boolean) ?? [];
  const query = params.toString();
  const change = (key: string, value: string) => {
    const next = new URLSearchParams(query);
    value ? next.set(key, value) : next.delete(key);
    if (key !== "page") next.delete("page");
    router.replace(`/hospital-manage/doctors${next.size ? `?${next}` : ""}`, { scroll: false });
  };
  useEffect(() => { setSearch(params.get("search") ?? ""); }, [params]);
  useEffect(() => {
    const refresh = () => setRevision((value) => value + 1);
    window.addEventListener("hospital-profile-reviewed", refresh);
    return () => window.removeEventListener("hospital-profile-reviewed", refresh);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const p = new URLSearchParams(query);
    setLoading(true); setError("");
    void (async () => {
      try {
        const result = await hospitalApi.get<DoctorCard[]>("/doctors", {
          search: p.get("search") || undefined, page: Number(p.get("page")) || 1, per_page: 12,
          statuses: p.get("statuses")?.split(",") || undefined, positions: p.get("positions")?.split(",") || undefined,
          category_ids: p.get("categories")?.split(",") || undefined,
        }, { signal: controller.signal });
        if (controller.signal.aborted) return;
        if (result.success) {
          setRows(result.data); setMeta(result.meta as typeof meta);
        } else setError(result.error.message);
      } catch (cause) {
        if (!controller.signal.aborted && !isApiRequestCanceledError(cause)) setError("의료진 목록을 불러오지 못했습니다.");
      } finally { if (!controller.signal.aborted) setLoading(false); }
    })();
    return () => controller.abort();
  }, [query, revision]);
  useEffect(() => {
    const controller = new AbortController();
    void hospitalApi.get<DoctorOptions>("/doctors/options", undefined, { signal: controller.signal })
      .then((r) => { if (!controller.signal.aborted) { if (r.success) setOptions(r.data); else setError(r.error.message); } })
      .catch((e) => { if (!controller.signal.aborted && !isApiRequestCanceledError(e)) setError("선택 항목을 불러오지 못했습니다."); });
    return () => controller.abort();
  }, [revision]);
  return <ListBoard>
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-gray-200 p-4">
      <Filter label="검수상태" values={statuses} options={Object.entries(doctorStatus).map(([value, s]) => ({ value, label: s.label }))} onChange={(v) => change("statuses", v.join(","))} />
      <Filter label="직책" values={positions} options={(options?.positions ?? []).map((value) => ({ value, label: value }))} onChange={(v) => change("positions", v.join(","))} />
      <Filter label="진료분야" values={categories} options={(options?.categories ?? []).map((c) => ({ value: String(c.id), label: c.full_path || c.name }))} onChange={(v) => change("categories", v.join(","))} />
      <form className="ml-auto flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); change("search", search.trim()); }}>
        <div className="relative w-60"><Search className="pointer-events-none absolute top-2 left-2.5 size-4 text-gray-400" /><InputField value={search} onChange={(e) => setSearch(e.target.value)} placeholder="의료진명, DID, 면허번호 검색" className="pl-8" aria-label="의료진 검색" /></div>
        <Button type="submit" size="filter" variant="brand" title="검색" aria-label="검색" className="size-8 px-0"><Search className="size-4" /></Button>
        <Button type="button" size="filter" variant="brandOutline" title="초기화" aria-label="초기화" className="size-8 px-0" onClick={() => router.replace("/hospital-manage/doctors")}><RotateCcw className="size-4" /></Button>
        {options?.can_edit && <Link href="/hospital-manage/doctors/new"><Button type="button" size="filter" variant="brand"><SquarePlus className="size-4" />의료진 등록</Button></Link>}
      </form>
    </div>
    {error ? <div className="space-y-3 p-5"><ActionErrorBanner message={error} /><Button size="filter" variant="outline" onClick={() => setRevision((v) => v + 1)}>다시 시도</Button></div>
      : loading ? <SpinnerBlock className="min-h-96" /> : rows.length === 0 ? <div className="flex min-h-96 items-center justify-center text-[13px] text-gray-500">등록된 의료진이 없습니다.</div>
      : <div className="grid grid-cols-4 gap-4 p-5">{rows.map((doctor) => {
        const status = doctorStatusView(doctor.allow_status);
        return <Link key={doctor.id} href={`/hospital-manage/doctors/${doctor.id}`} className={`group min-w-0 overflow-hidden rounded-lg border border-gray-200 transition-colors hover:border-brand-300 focus-visible:outline-2 focus-visible:outline-brand-400 ${doctor.has_unread ? "bg-brand-25" : "bg-white"}`}>
          <div className="aspect-[4/3] overflow-hidden bg-gray-50">{doctor.profile_image ? <img src={mediaUrl(doctor.profile_image.path)} alt={`${doctor.name} 프로필`} className="h-full w-full object-cover object-top" /> : <EmptyImagePlaceholder className="h-full w-full" />}</div>
          <div className="flex min-h-44 flex-col gap-2.5 p-4">
            <div className="flex items-start justify-between gap-2"><span className="min-w-0 text-[15px] font-semibold break-words text-gray-900 group-hover:text-brand-600">{doctor.name}</span><span className="shrink-0 pt-0.5 text-xs text-gray-500">{doctor.position}</span></div>
            <p className="min-h-5 text-xs text-gray-600">{doctor.specialist_field !== "NONE" ? `${doctor.specialist_label} 전문의` : "-"}</p>
            <div className="flex min-h-6 flex-wrap gap-1">{doctor.categories.slice(0, 3).map((c) => <span key={c.id} className="max-w-full truncate rounded bg-gray-100 px-2 py-1 text-[11px] text-gray-600">{c.name}</span>)}{doctor.categories.length > 3 && <span className="py-1 text-xs text-gray-500">+{doctor.categories.length - 3}</span>}</div>
            <div className="mt-auto flex items-center justify-between border-t border-gray-100 pt-3"><StatusValueBadge label={status.label} color={status.color} /><span className="text-[11px] text-gray-400">DID {doctor.id}</span></div>
          </div>
        </Link>;
      })}</div>}
    <div className="flex items-center justify-between border-t border-gray-200 px-5 py-4 text-xs text-gray-500"><span>총 {meta.total}명</span><Pagination currentPage={meta.current_page} totalPages={meta.last_page} onPageChange={(p) => change("page", String(p))} disabled={loading} /><span className="w-16" /></div>
  </ListBoard>;
}
