"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { isApiRequestCanceledError } from "@beaulab/api-client/web";
import { ActionErrorBanner, AddCircleButton, ArrowLeft, Button, CategoryBadgeList, DeleteIconButton, EmptyImagePlaceholder, GroupedTagSelect, ImageUploadPreviewCard, InlineFileSelect, InputField, Label, ListBoard, MediaPreviewModal, Modal, ModalBody, ModalFooter, ModalHeader, ModalPanel, ModalTitle, ReviewRequestSummary, ReviewStatusIcon, Select, SpinnerBlock, StatusValueBadge, useGlobalAlert, type MediaPreviewState } from "@beaulab/ui-admin";
import { useObjectUrl } from "@beaulab/ui-admin/hooks";
import { hospitalApi } from "@/lib/common/api";
import { fieldErrors, mediaUrl, type ProfileMedia } from "@/lib/hospital-profile";
import { doctorDraft, doctorMediaLabels, doctorStatusView, type DoctorDetail, type DoctorDraft, type DoctorMediaKey, type DoctorOptions } from "@/lib/doctor-profile";
import { ProfileChangeComparison } from "@/components/hospital-profile/ProfileChangeComparison";

function Field({ name, label, required, error, children }: { name: string; label: string; required?: boolean; error?: string; children: ReactNode }) {
  return <div className="min-w-0 space-y-2" data-doctor-field={name}><Label htmlFor={`doctor-${name}`} className="mb-0 text-xs text-gray-500">{label}{required && <span className="ml-1 text-error-500">*</span>}</Label>{children}{error && <p role="alert" className="text-xs text-error-500">{error}</p>}</div>;
}
function MediaField({ field, existing, file, editing, required, error, disabled, onChange, onPreview }: {
  field: DoctorMediaKey; existing: ProfileMedia | null; file: File | null; editing: boolean; required: boolean; error?: string; disabled: boolean;
  onChange: (file: File | null) => void; onPreview: (state: MediaPreviewState) => void;
}) {
  const url = useObjectUrl(file);
  const displayUrl = url || (existing ? mediaUrl(existing.path) : null);
  const preview = () => { if (displayUrl) onPreview({ url: displayUrl, title: doctorMediaLabels[field], isImage: (file?.type ?? existing?.mime_type ?? "").startsWith("image/") }); };
  if (field === "profile_image") return <div className="w-48">
    {editing ? <ImageUploadPreviewCard title="프로필 사진" required unframed accept="image/jpeg,image/png,image/webp"
      emptyTitle="사진 등록" emptyDescription="JPG, PNG, WEBP · 최대 5MB" emptyTitleClassName="text-xs text-gray-500"
      objectUrl={displayUrl} onFileChange={onChange} onPreview={onPreview} disabled={disabled} error={error} />
      : <Field name={field} label="프로필 사진">{displayUrl ? <button type="button" className="aspect-square w-full overflow-hidden rounded-lg border border-gray-200" onClick={preview}><img src={displayUrl} alt="의료진 프로필" className="h-full w-full object-cover" /></button> : <EmptyImagePlaceholder className="aspect-square" />}</Field>}
  </div>;
  return <Field name={field} label={doctorMediaLabels[field]} required={editing && required} error={error}>
    <InlineFileSelect id={`doctor-${field}`} accept=".jpg,.jpeg,.png,.webp,.pdf" fileName={file?.name ?? existing?.name}
      placeholder="등록된 파일이 없습니다." helperText={editing ? "JPG, PNG, WEBP, PDF · 최대 10MB" : undefined}
      iconActions readOnly={!editing} disabled={disabled} error={Boolean(error)} onChange={onChange} onPreview={displayUrl ? preview : undefined} />
  </Field>;
}

export function DoctorProfilePage({ doctorId }: { doctorId?: number }) {
  const router = useRouter();
  const { showAlert } = useGlobalAlert();
  const [doctor, setDoctor] = useState<DoctorDetail | null>(null);
  const [options, setOptions] = useState<DoctorOptions | null>(null);
  const [draft, setDraft] = useState<DoctorDraft>(() => doctorDraft(null));
  const [files, setFiles] = useState<Partial<Record<DoctorMediaKey, File>>>({});
  const [editing, setEditing] = useState(!doctorId);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [revision, setRevision] = useState(0);
  const [confirm, setConfirm] = useState<"save" | "cancel-request" | "discard" | null>(null);
  const [showRequest, setShowRequest] = useState(false);
  const [preview, setPreview] = useState<MediaPreviewState | null>(null);
  const lock = useRef(false);
  const alive = useRef(true);
  const editingRef = useRef(editing);
  editingRef.current = editing;
  const apply = useCallback((value: DoctorDetail) => {
    setDoctor(value); setDraft(doctorDraft(value)); setFiles({}); setEditing(false); setErrors({}); setError("");
  }, []);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError("");
    void (async () => {
      try {
        const optionResult = await hospitalApi.get<DoctorOptions>("/doctors/options", undefined, { signal: controller.signal });
        if (controller.signal.aborted) return;
        if (!optionResult.success) { setError(optionResult.error.message); return; }
        setOptions(optionResult.data);
        if (doctorId) {
          const result = await hospitalApi.get<DoctorDetail>(`/doctors/${doctorId}`, undefined, { signal: controller.signal });
          if (controller.signal.aborted) return;
          if (result.success) apply(result.data); else setError(result.error.message);
        }
      } catch (cause) {
        if (!controller.signal.aborted && !isApiRequestCanceledError(cause)) setError("의료진 정보를 불러오지 못했습니다.");
      } finally { if (!controller.signal.aborted) setLoading(false); }
    })();
    return () => controller.abort();
  }, [doctorId, revision, apply]);
  useEffect(() => {
    const refresh = () => { if (!editingRef.current && !lock.current) setRevision((v) => v + 1); };
    window.addEventListener("hospital-profile-reviewed", refresh);
    return () => window.removeEventListener("hospital-profile-reviewed", refresh);
  }, []);
  const dirty = editing && (JSON.stringify(draft) !== JSON.stringify(doctorDraft(doctor)) || Object.keys(files).length > 0);
  const [leaveAction, setLeaveAction] = useState<(() => void) | null>(null);
  useEffect(() => {
    if (!dirty) return;
    const before = (event: BeforeUnloadEvent) => event.preventDefault();
    const click = (event: MouseEvent) => {
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(anchor instanceof HTMLAnchorElement) || anchor.target === "_blank" || event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0 || anchor.origin !== location.origin || anchor.href === location.href) return;
      event.preventDefault(); event.stopPropagation();
      if (!lock.current) { setLeaveAction(() => () => router.push(anchor.pathname + anchor.search)); setConfirm("discard"); }
    };
    window.addEventListener("beforeunload", before); document.addEventListener("click", click, true);
    return () => { window.removeEventListener("beforeunload", before); document.removeEventListener("click", click, true); };
  }, [dirty, router]);
  const set = <K extends keyof DoctorDraft>(key: K, value: DoctorDraft[K]) => { setDraft((v) => ({ ...v, [key]: value })); setErrors((v) => ({ ...v, [key]: "" })); };
  const request = doctor?.latest_request;
  const openRequest = request && ["PENDING", "REVIEWING"].includes(request.status);
  const canEdit = options?.can_edit && (!doctor || (!["PENDING", "REVIEWING"].includes(doctor.allow_status) && !openRequest));
  const actionLabel = !doctor ? "등록" : doctor.allow_status === "APPROVED" ? "변경 요청" : "재신청";
  const validate = () => {
    const next: Record<string, string> = {};
    if (!draft.name.trim()) next.name = "의료진명을 입력해 주세요.";
    if (!draft.position) next.position = "직책을 선택해 주세요.";
    if (!/^\d+$/.test(draft.license_number)) next.license_number = "면허번호를 숫자로 입력해 주세요.";
    if (!draft.category_ids.length) next.category_ids = "진료분야를 선택해 주세요.";
    for (const key of Object.keys(doctorMediaLabels) as DoctorMediaKey[]) {
      if (key === "specialist_certificate_image" && draft.specialist_field === "NONE") continue;
      if (!files[key] && !doctor?.[key]?.length) next[key] = `${doctorMediaLabels[key]} 파일을 등록해 주세요.`;
    }
    setErrors(next); setError("");
    if (Object.keys(next).length) {
      document.querySelector(`[data-doctor-field="${Object.keys(next)[0]}"]`)?.scrollIntoView({ block: "center" });
      return;
    }
    setConfirm("save");
  };
  const save = async () => {
    if (lock.current || !canEdit) return;
    lock.current = true; setSaving(true); setError(""); setErrors({});
    const payload = new FormData();
    for (const [key, value] of Object.entries(draft)) payload.set(key, Array.isArray(value) ? JSON.stringify(value.filter((v) => typeof v !== "string" || v.trim())) : value);
    if (doctor) payload.set("revision", doctor.revision);
    for (const key of Object.keys(doctorMediaLabels) as DoctorMediaKey[]) {
      if (files[key]) payload.set(key, files[key]!);
      else if (doctor?.[key]?.[0]) payload.set(`existing_${key}_id`, String(doctor[key][0].id));
    }
    try {
      const result = await hospitalApi.post<DoctorDetail>(doctorId ? `/doctors/${doctorId}` : "/doctors", payload);
      if (!alive.current) return;
      if (!result.success) {
        const next = fieldErrors(result.error.details); setErrors(next); setError(next.request || (Object.keys(next).length ? "" : result.error.message)); setConfirm(null); return;
      }
      apply(result.data); setConfirm(null);
      showAlert({ variant: "success", title: "신청 완료", message: `${doctor?.allow_status === "APPROVED" ? "정보 변경을" : "의료진 검수를"} 신청했습니다.` });
      if (!doctorId) router.replace(`/hospital-manage/doctors/${result.data.id}`);
    } catch (cause) { if (alive.current && !isApiRequestCanceledError(cause)) setError("신청하지 못했습니다. 다시 확인해 주세요."); }
    finally { lock.current = false; if (alive.current) setSaving(false); }
  };
  const cancelRequest = async () => {
    if (lock.current || !doctorId) return;
    lock.current = true; setSaving(true); setError("");
    try {
      const result = await hospitalApi.post<DoctorDetail>(`/doctors/${doctorId}/cancel-request`, {});
      if (!alive.current) return;
      if (result.success) { apply(result.data); setConfirm(null); showAlert({ variant: "success", title: "취소 완료", message: "변경 요청을 취소했습니다." }); }
      else setError(result.error.message);
    } catch { if (alive.current) setError("변경 요청을 취소하지 못했습니다."); }
    finally { lock.current = false; if (alive.current) setSaving(false); }
  };
  if (loading) return <SpinnerBlock className="min-h-[60vh]" />;
  if (!options || (doctorId && !doctor)) return <div className="space-y-3"><ActionErrorBanner message={error || "의료진 정보를 찾을 수 없습니다."} /><Button variant="outline" size="filter" onClick={() => setRevision((v) => v + 1)}>다시 시도</Button></div>;
  const status = doctor ? doctorStatusView(doctor.allow_status) : null;
  const field = (key: "name" | "license_number" | "career_started_at", label: string, required = false) => <Field key={key} name={key} label={label} required={editing && required} error={errors[key]}>
    {editing ? <InputField id={`doctor-${key}`} type={key === "career_started_at" ? "date" : "text"} value={draft[key]} onChange={(e) => set(key, e.target.value)} error={Boolean(errors[key])} disabled={saving} placeholder={`${label} 입력`} /> : <p className="text-[13px] text-gray-800">{draft[key] || "-"}</p>}
  </Field>;
  const select = (key: "position" | "gender" | "specialist_field", label: string, values: { value: string; label: string }[], required = false) => <Field name={key} label={label} required={editing && required} error={errors[key]}>
    {editing ? <Select id={`doctor-${key}`} value={draft[key]} options={values} placeholder={`${label} 선택`} showPlaceholderOption={key !== "specialist_field"} onChange={(value) => set(key, value)} disabled={saving} /> : <p className="text-[13px] text-gray-800">{values.find((v) => v.value === draft[key])?.label || "-"}</p>}
  </Field>;
  return <div className="max-w-[1120px] space-y-4">
    <div className="flex items-center justify-between">
      <Link href="/hospital-manage/doctors" className="inline-flex items-center gap-1.5 text-[13px] text-gray-600 hover:text-brand-600"><ArrowLeft className="size-4" />목록</Link>
      <div className="flex items-center gap-2">{status && <StatusValueBadge {...status} />}
        {editing && canEdit ? <><Button size="filter" variant="outline" disabled={saving} onClick={() => { if (dirty) setConfirm("discard"); else if (doctor) setEditing(false); else router.push("/hospital-manage/doctors"); }}>취소</Button><Button size="filter" variant="brand" disabled={saving} onClick={validate}>{actionLabel}</Button></>
          : canEdit && <Button size="filter" variant="brand" onClick={() => { setDraft(doctorDraft(doctor)); setFiles({}); setEditing(true); setErrors({}); setError(""); }}>{doctor?.allow_status === "REJECTED" ? "수정 후 재신청" : "수정"}</Button>}
      </div>
    </div>
    {error && !confirm && <ActionErrorBanner message={error} />}
    {!editing && request && ["PENDING", "REVIEWING", "REJECTED"].includes(request.status) && <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3">
      <ReviewStatusIcon status={request.status} /><div className="flex-1"><p className="text-[13px] font-semibold text-gray-800">의료진 정보 변경 요청</p><p className="mt-1 text-xs text-gray-500">{request.status === "PENDING" ? "변경 요청이 접수되었습니다." : request.status === "REVIEWING" ? "변경 내용을 검수하고 있습니다." : "보완이 필요한 내용을 확인해 주세요."}</p></div>
      {request.status === "PENDING" && options.can_edit && <Button size="filter" variant="outline" onClick={() => setConfirm("cancel-request")}>요청 취소</Button>}<Button size="filter" variant="outline" onClick={() => setShowRequest(true)}>요청 상세</Button>
    </div>}
    {!editing && doctor?.allow_status === "REJECTED" && <ReviewRequestSummary reason={doctor.decision_reason} />}
    <ListBoard><form noValidate onSubmit={(e) => { e.preventDefault(); validate(); }}>
      <section className="space-y-6 p-6"><h2 className="text-sm font-bold text-gray-900">기본정보</h2>
        <MediaField field="profile_image" existing={doctor?.profile_image[0] ?? null} file={files.profile_image ?? null} editing={editing} required error={errors.profile_image} disabled={saving} onChange={(file) => { setFiles((v) => ({ ...v, profile_image: file ?? undefined })); setErrors((v) => ({ ...v, profile_image: "" })); }} onPreview={setPreview} />
        <div className="grid max-w-[780px] grid-cols-2 gap-x-6 gap-y-6">{field("name", "의료진명", true)}{select("position", "직책", options.positions.map((v) => ({ value: v, label: v })), true)}{select("gender", "성별", [{ value: "남", label: "남" }, { value: "여", label: "여" }])}{field("career_started_at", "경력 시작일")}</div>
        <div className="max-w-[780px]">{editing ? <GroupedTagSelect id="doctor-categories" label="진료분야" required maxSelection={5} error={errors.category_ids}
          selectedItems={options.categories.filter((c) => draft.category_ids.includes(c.id)).map((c) => ({ id: c.id, label: c.full_path || c.name }))}
          groups={["SURGERY", "TREATMENT"].map((group) => ({ key: group, label: group === "SURGERY" ? "성형" : "쁘띠", items: options.categories.filter((c) => c.group_code === group).map((c) => ({ id: c.id, label: c.full_path || c.name, disabled: !c.enabled && !doctor?.category_ids.includes(c.id) })) }))}
          onToggle={(id, checked) => set("category_ids", checked ? [...draft.category_ids, id] : draft.category_ids.filter((v) => v !== id))} /> : <Field name="categories" label="진료분야"><CategoryBadgeList values={doctor?.categories.map((c) => c.name) ?? []} /></Field>}</div>
      </section>
      <section className="space-y-6 border-t border-gray-200 p-6"><h2 className="text-sm font-bold text-gray-900">자격정보</h2>
        <div className="grid max-w-[780px] grid-cols-2 gap-6">{field("license_number", "의사면허 번호", true)}{select("specialist_field", "전문의 분야", Object.entries(options.specialist_fields).map(([value, label]) => ({ value, label })))}</div>
        <div className="grid max-w-[780px] grid-cols-2 gap-6">{(["license_image", "specialist_certificate_image"] as const).map((key) => <MediaField key={key} field={key} existing={doctor?.[key][0] ?? null} file={files[key] ?? null} editing={editing} required={key === "license_image" || draft.specialist_field !== "NONE"} error={errors[key]} disabled={saving} onChange={(file) => { setFiles((v) => ({ ...v, [key]: file ?? undefined })); setErrors((v) => ({ ...v, [key]: "" })); }} onPreview={setPreview} />)}</div>
      </section>
      <section className="grid grid-cols-3 gap-6 border-t border-gray-200 p-6">{([["educations", "학력사항"], ["careers", "경력사항"], ["etc_contents", "활동사항"]] as const).map(([key, label]) => <div key={key} className="space-y-3">
        <h2 className="text-sm font-bold text-gray-900">{label}</h2>
        {draft[key].length ? draft[key].map((value, index) => editing ? <div key={index}><div className="flex items-center gap-2"><InputField aria-label={`${label} ${index + 1}`} value={value} disabled={saving} maxLength={500} placeholder={`${label} 입력`} onChange={(e) => set(key, draft[key].map((v, i) => i === index ? e.target.value : v))} /><DeleteIconButton type="button" disabled={saving} onClick={() => set(key, draft[key].filter((_, i) => i !== index))} aria-label={`${label} ${index + 1} 삭제`} /></div>{errors[`${key}.${index}`] && <p className="mt-1 text-xs text-error-500">{errors[`${key}.${index}`]}</p>}</div> : <p key={index} className="text-[13px] leading-6 whitespace-pre-wrap text-gray-700">{value}</p>) : !editing && <p className="text-[13px] text-gray-400">-</p>}
        {editing && draft[key].length < 20 && <AddCircleButton fullWidth label={`${label} 추가`} disabled={saving} onClick={() => set(key, [...draft[key], ""])} />}
      </div>)}</section>
    </form></ListBoard>
    <MediaPreviewModal preview={preview} onChange={setPreview} onClose={() => setPreview(null)} />
    {showRequest && request && <Modal isOpen onClose={() => setShowRequest(false)} className="mx-4 w-[calc(100%-2rem)] max-w-4xl"><ModalPanel className="flex max-h-[85dvh] flex-col overflow-hidden"><ModalHeader><ModalTitle>변경 요청 상세</ModalTitle></ModalHeader><ModalBody className="min-h-0 overflow-y-auto"><ProfileChangeComparison request={request} /></ModalBody></ModalPanel></Modal>}
    <Modal isOpen={confirm !== null} onClose={() => { if (!saving) { setConfirm(null); setLeaveAction(null); } }} className="max-w-md"><ModalPanel><ModalHeader><ModalTitle>{confirm === "discard" ? "수정 취소" : confirm === "cancel-request" ? "변경 요청 취소" : `${actionLabel} 확인`}</ModalTitle></ModalHeader><ModalBody className="space-y-3"><p className="text-[13px] leading-6 text-gray-700">{confirm === "discard" ? "입력한 내용을 저장하지 않고 나갈까요?" : confirm === "cancel-request" ? "변경 요청을 취소할까요? 현재 승인된 정보는 유지됩니다." : doctor?.allow_status === "APPROVED" ? "변경 내용을 검수 요청할까요? 승인 전까지 기존 정보가 유지됩니다." : "의료진 정보를 등록하고 검수를 신청할까요?"}</p>{error && <ActionErrorBanner message={error} />}</ModalBody><ModalFooter><Button variant="outline" size="filter" disabled={saving} onClick={() => { setConfirm(null); setLeaveAction(null); }}>취소</Button><Button variant="brand" size="filter" disabled={saving} onClick={() => { if (confirm === "discard") { setConfirm(null); setEditing(false); setFiles({}); setDraft(doctorDraft(doctor)); if (leaveAction) { leaveAction(); setLeaveAction(null); } else if (!doctor) router.push("/hospital-manage/doctors"); } else if (confirm === "cancel-request") void cancelRequest(); else void save(); }}>{saving ? <SpinnerBlock className="min-h-0 p-0" spinnerClassName="size-4" /> : "확인"}</Button></ModalFooter></ModalPanel></Modal>
  </div>;
}
