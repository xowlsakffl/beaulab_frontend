"use client";

import { useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import {
  BANK_OPTIONS,
  Button,
  CategoryBadgeList,
  FormCheckbox,
  FormGrid,
  FormGridItem,
  formatMobilePhone,
  formatTelephone,
  FormTextArea,
  GroupedTagSelect,
  HelpPopover,
  InputField,
  Label,
  Select,
  WeeklyHoursInput,
  type FormFieldWidth,
} from "@beaulab/ui-admin";
import { formatDaumAddress, useDaumPostcode } from "@beaulab/ui-admin/hooks";
import {
  days,
  type HospitalProfile,
  type ProfileDraft,
  type ProfileErrors,
  type ProfileMediaDraft,
  type ProfileSection,
  type TextField,
} from "@/lib/hospital-profile";
import { ProfileMedia } from "./ProfileMedia";

type Props = {
  profile: HospitalProfile;
  draft: ProfileDraft;
  media: ProfileMediaDraft;
  section: ProfileSection;
  editing: boolean;
  setDraft: Dispatch<SetStateAction<ProfileDraft | null>>;
  setMedia: Dispatch<SetStateAction<ProfileMediaDraft | null>>;
  errors: ProfileErrors;
  setErrors: Dispatch<SetStateAction<ProfileErrors>>;
};
function DisplayValue({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-8 py-1.5 text-[13px] leading-5 break-words whitespace-pre-wrap text-gray-800">
      {children || <span className="text-gray-400">미등록</span>}
    </div>
  );
}
function Field({
  label,
  field,
  children,
  required,
  width = "half",
}: {
  label: string;
  field?: string;
  children: ReactNode;
  required?: boolean;
  width?: FormFieldWidth;
}) {
  return (
    <FormGridItem width={width}>
      <Label htmlFor={field} className="mb-2 text-xs font-semibold text-gray-500">
        {label}
        {required && <span className="ml-0.5 text-error-500">*</span>}
      </Label>
      {children}
    </FormGridItem>
  );
}
function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="px-6 py-6">
      {title && <h3 className="mb-5 text-sm font-semibold text-gray-900">{title}</h3>}
      {children}
    </section>
  );
}

export function ProfileSections(props: Props) {
  return props.section === "information" ? (
    <>
      <div>
        <ProfilePart {...props} part="basic" />
        <ProfilePart {...props} part="classification" />
      </div>
      <ProfilePart {...props} part="business" />
    </>
  ) : (
    <>
      <ProfilePart {...props} part="operation" />
      <ProfilePart {...props} part="contacts" />
    </>
  );
}

function ProfilePart(props: Props & { part: "basic" | "business" | "contacts" | "classification" | "operation" }) {
  const { profile, draft, editing, setDraft, errors, setErrors } = props;
  const { part } = props;
  const change = (field: TextField, value: string) => {
    setDraft((current) => (current ? { ...current, [field]: value } : current));
    setErrors((current) => ({ ...current, [field]: "" }));
  };
  const input = (field: TextField, placeholder: string, ariaLabel?: string) => (
    <InputField
      id={field}
      name={field}
      aria-label={ariaLabel}
      value={draft[field]}
      placeholder={placeholder}
      maxLength={field === "youtube_link" ? 500 : field === "tel" ? 50 : field.includes("phone") ? 13 : 255}
      error={Boolean(errors[field])}
      hint={errors[field]}
      onChange={(event) => change(field, event.target.value)}
      type={field === "tel" || field.startsWith("ad_reception_phone_") ? "tel" : "text"}
      onBlur={
        field === "tel" || field.startsWith("ad_reception_phone_")
          ? (event) => {
              const formatted =
                field === "tel" ? formatTelephone(event.target.value) : formatMobilePhone(event.target.value);
              if (formatted !== event.target.value) change(field, formatted);
            }
          : undefined
      }
    />
  );
  const text = (
    field: TextField,
    label: string,
    placeholder: string,
    required = false,
    textarea = false,
    width: FormFieldWidth = "half",
  ) => (
    <Field field={field} label={label} required={editing && required} width={width}>
      {!editing ? (
        <DisplayValue>{draft[field]}</DisplayValue>
      ) : textarea ? (
        <>
          <FormTextArea
            id={field}
            name={field}
            value={draft[field]}
            placeholder={placeholder}
            rows={3}
            maxLength={1000}
            error={Boolean(errors[field])}
            hint={errors[field]}
            onChange={(value) => change(field, value)}
          />
          <p className="mt-1.5 text-right text-xs text-gray-400 tabular-nums">
            {Array.from(draft[field]).length.toLocaleString()} / 1,000자
          </p>
        </>
      ) : (
        input(field, placeholder)
      )}
    </Field>
  );
  const address = (business = false) => <AddressField {...props} business={business} change={change} />;

  if (part === "basic")
    return (
      <Group title="기본정보">
        <FormGrid className="[&>*]:col-start-1">
          <FormGridItem>
            <ProfileMedia {...props} kind="logo" />
          </FormGridItem>
          <Field label="병의원명">
            <DisplayValue>{profile.name}</DisplayValue>
          </Field>
          {text("description", "병의원 소개", "병의원 소개를 입력해 주세요.", false, true)}
          {address()}
          {text("youtube_link", "유튜브 링크", "https://www.youtube.com/...")}
          <FormGridItem>
            <ProfileMedia {...props} kind="gallery" />
          </FormGridItem>
        </FormGrid>
      </Group>
    );
  if (part === "business")
    return (
      <>
        <Group title="사업자 정보">
          <FormGrid className="[&>*]:col-start-1">
            {text("business_number", "사업자등록번호", "숫자 10자리", true, false, "quarter")}
            {text("company_name", "상호명", "사업자등록증에 기재된 상호명", true, false, "quarter")}
            {text("ceo_name", "대표자", "대표자명을 입력해 주세요.", true, false, "quarter")}
            {text("business_type", "업태", "예: 보건업", false, false, "quarter")}
            {text("business_item", "종목", "예: 일반의원", false, false, "quarter")}
            {address(true)}
            <FormGridItem width="half">
              <ProfileMedia {...props} kind="business_registration_file" />
            </FormGridItem>
          </FormGrid>
        </Group>
        <Group title="정산 정보">
          <FormGrid className="[&>*]:col-start-1">
            <Field field="settlement_bank_name" label="정산계좌번호">
              {editing ? (
                <div className="grid grid-cols-[8rem_minmax(0,1fr)] gap-2">
                  <Select
                    id="settlement_bank_name"
                    value={draft.settlement_bank_name}
                    placeholder="은행 선택"
                    options={
                      BANK_OPTIONS.some((option) => option.value === draft.settlement_bank_name) ||
                      !draft.settlement_bank_name
                        ? BANK_OPTIONS
                        : [...BANK_OPTIONS, { value: draft.settlement_bank_name, label: draft.settlement_bank_name }]
                    }
                    onChange={(value) => change("settlement_bank_name", value)}
                    error={Boolean(errors.settlement_bank_name)}
                    hint={errors.settlement_bank_name}
                  />
                  {input("settlement_account_number", "계좌번호를 입력해 주세요.", "정산 계좌번호")}
                </div>
              ) : (
                <DisplayValue>
                  {[draft.settlement_bank_name, draft.settlement_account_number, draft.settlement_account_holder]
                    .filter(Boolean)
                    .join(" ")}
                </DisplayValue>
              )}
              {editing && (
                <div className="mt-2">{input("settlement_account_holder", "예금주명을 입력해 주세요.", "예금주")}</div>
              )}
            </Field>
            {text("tax_invoice_email", "세금계산서 이메일", "세금계산서를 받을 이메일")}
          </FormGrid>
        </Group>
      </>
    );
  if (part === "contacts")
    return (
      <Group title="연락처 정보">
        <FormGrid className="[&>*]:col-start-1">
          {text("tel", "대표전화번호", "예: 02-1234-5678", true, false, "quarter")}
          <FormGridItem>
            <div className="mb-2 flex items-center gap-1">
              <Label htmlFor="ad_reception_phone_1" className="mb-0 text-xs font-semibold text-gray-500">
                안내 수신 접수 전화번호{editing && <span className="ml-0.5 text-error-500">*</span>}
              </Label>
              <HelpPopover label="안내 수신 접수 전화번호">
                광고·이벤트 검수 결과 등 운영 관련 알림을 받는 전화번호입니다. 첫 번째 번호는 필수이며 최대 3개까지
                등록할 수 있습니다.
              </HelpPopover>
            </div>
            <FormGrid>
              <FormGridItem width="quarter">
                <div className={editing ? "space-y-2" : "space-y-1"}>
                  {(["ad_reception_phone_1", "ad_reception_phone_2", "ad_reception_phone_3"] as const).map(
                    (field, index) =>
                      editing ? (
                        <div key={field}>
                          {input(
                            field,
                            index === 0 ? "010-0000-0000" : "010-0000-0000 (선택)",
                            `안내 수신 접수 전화번호 ${index + 1}`,
                          )}
                        </div>
                      ) : draft[field].trim() ? (
                        <DisplayValue key={field}>{draft[field]}</DisplayValue>
                      ) : null,
                  )}
                </div>
              </FormGridItem>
            </FormGrid>
          </FormGridItem>
        </FormGrid>
      </Group>
    );
  const categories = profile.options.categories.map((item) => ({
    id: Number(item.value),
    label: item.label,
    disabled: item.disabled,
    group: item.group_code || "OTHER",
  }));
  const groupLabels: Record<string, string> = {
    SURGERY: "성형",
    TREATMENT: "쁘띠",
    PROMOTION: "기획전",
    OTHER: "기타",
  };
  const groupKeys = [...new Set(categories.map((item) => item.group))];
  return (
    <Group title={part === "operation" ? "운영 정보" : undefined}>
      <FormGrid className="[&>*]:col-start-1">
        {part === "classification" ? (
          <>
            <Field field="department" label="분과" required={editing}>
              {editing ? (
                <Select
                  id="department"
                  value={draft.department}
                  options={profile.options.departments
                    .filter((option) => !option.disabled || option.value === draft.department)
                    .map((option) => ({ value: String(option.value), label: option.label }))}
                  onChange={(value) => change("department", value)}
                  error={Boolean(errors.department)}
                  hint={errors.department}
                />
              ) : (
                <DisplayValue>{profile.department_label}</DisplayValue>
              )}
            </Field>
            <FormGridItem width="half">
              {editing ? (
                <GroupedTagSelect
                  id="category_ids"
                  label="진료과목"
                  required
                  maxSelection={5}
                  selectedItems={draft.category_ids.map((id) => ({
                    id,
                    label: categories.find((item) => item.id === id)?.label || String(id),
                  }))}
                  groups={groupKeys.map((key) => ({
                    key,
                    label: groupLabels[key] || "기타",
                    items: categories.filter((item) => item.group === key),
                  }))}
                  error={errors.category_ids}
                  onToggle={(id, checked) => {
                    if (checked && draft.category_ids.length >= 5) return;
                    setDraft((current) =>
                      current
                        ? {
                            ...current,
                            category_ids: checked
                              ? [...current.category_ids, id]
                              : current.category_ids.filter((value) => value !== id),
                          }
                        : current,
                    );
                    setErrors((current) => ({ ...current, category_ids: "" }));
                  }}
                />
              ) : (
                <Field label="진료과목">
                  <CategoryBadgeList
                    className="min-h-8"
                    values={categories.filter((item) => draft.category_ids.includes(item.id)).map((item) => item.label)}
                    empty={<span className="text-[13px] text-gray-400">미등록</span>}
                  />
                </Field>
              )}
            </FormGridItem>
          </>
        ) : (
          <>
            <Field label="편의시설" width="full">
              <div className="flex min-h-8 flex-wrap items-center gap-x-6 gap-y-3">
                {profile.options.features.map((item) => (
                  <FormCheckbox
                    key={item.value}
                    size="sm"
                    label={item.label}
                    labelClassName="text-[13px] text-gray-700"
                    checked={draft.feature_ids.includes(Number(item.value))}
                    readOnly={!editing}
                    disabled={editing && item.disabled && !draft.feature_ids.includes(Number(item.value))}
                    onChange={(checked) => {
                      setDraft((current) =>
                        current
                          ? {
                              ...current,
                              feature_ids: checked
                                ? [...current.feature_ids, Number(item.value)]
                                : current.feature_ids.filter((id) => id !== Number(item.value)),
                            }
                          : current,
                      );
                      setErrors((current) => ({ ...current, feature_ids: "" }));
                    }}
                  />
                ))}
                {!profile.options.features.length && <span className="text-[13px] text-gray-400">미등록</span>}
              </div>
              {errors.feature_ids && (
                <p role="alert" className="mt-1.5 text-xs text-error-500">
                  {errors.feature_ids}
                </p>
              )}
            </Field>
            <Field label="진료시간">
              <div className="max-w-[420px]">
                {editing ? (
                  <WeeklyHoursInput
                    value={draft.operation_hours}
                    errors={Object.fromEntries(
                      days.map(({ key }) => [
                        key,
                        Object.entries(errors).find(
                          ([field]) =>
                            field === `operation_hours.${key}` || field.startsWith(`operation_hours.${key}.`),
                        )?.[1],
                      ]),
                    )}
                    onChange={(operation_hours) => {
                      setDraft((current) => (current ? { ...current, operation_hours } : current));
                      setErrors((current) =>
                        Object.fromEntries(
                          Object.entries(current).filter(([key]) => !key.startsWith("operation_hours")),
                        ),
                      );
                    }}
                  />
                ) : (
                  <div className="space-y-2">
                    {days.map(({ key, label }) => (
                      <div key={key} className="grid min-h-8 grid-cols-[2rem_1fr] items-center gap-2 text-[13px]">
                        <span className="font-semibold text-gray-600">{label.slice(0, 1)}</span>
                        <span className="text-gray-800">
                          {!profile.operation.operation_hours
                            ? "미등록"
                            : draft.operation_hours[key].is_closed
                              ? "휴진"
                              : `${draft.operation_hours[key].start || "-"} ~ ${draft.operation_hours[key].end || "-"}`}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {errors.operation_hours && !Object.keys(errors).some((key) => key.startsWith("operation_hours.")) && (
                <p role="alert" className="mt-1.5 text-xs text-error-500">
                  {errors.operation_hours}
                </p>
              )}
            </Field>
            {text("direction", "오시는 길", "대중교통·주차장 진입 등 방문 안내", false, true)}
          </>
        )}
      </FormGrid>
    </Group>
  );
}

type AddressProps = Pick<Props, "editing" | "draft" | "setDraft" | "errors" | "setErrors"> & {
  business: boolean;
  change: (field: TextField, value: string) => void;
};
function AddressField(props: AddressProps) {
  const field = props.business ? "business_address" : "address";
  const detail = props.business ? "business_address_detail" : "address_detail";
  return (
    <Field field={field} label={props.business ? "사업장 주소" : "주소"} required={props.editing && !props.business}>
      {props.editing ? (
        <AddressEditor {...props} />
      ) : (
        <DisplayValue>{[props.draft[field], props.draft[detail]].filter(Boolean).join(" ")}</DisplayValue>
      )}
    </Field>
  );
}
function AddressEditor({ draft, change, setDraft, errors, setErrors, business }: AddressProps) {
  const field = business ? "business_address" : "address";
  const detail = business ? "business_address_detail" : "address_detail";
  const { openPostcode, geocodeAddress } = useDaumPostcode();
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  const ref = (node: HTMLDivElement | null) => {
    alive.current = Boolean(node);
  };
  const search = async () => {
    if (busy) return;
    try {
      await openPostcode((data) => {
        void (async () => {
          if (!alive.current) return;
          setBusy(true);
          try {
            const address = formatDaumAddress(data);
            const coordinateAddress = data.userSelectedType === "R" ? data.roadAddress : data.jibunAddress;
            const coordinates = business ? {} : await geocodeAddress(coordinateAddress || data.address);
            if (!alive.current) return;
            setDraft((current) => (current ? { ...current, [field]: address, [detail]: "", ...coordinates } : current));
            setErrors((current) => ({
              ...current,
              [field]: "",
              [detail]: "",
              ...(!business ? { latitude: "", longitude: "" } : {}),
            }));
            document.getElementById(detail)?.focus();
          } catch (cause) {
            if (alive.current)
              setErrors((current) => ({
                ...current,
                [field]: cause instanceof Error ? cause.message : "주소를 확인하지 못했습니다. 다시 선택해 주세요.",
              }));
          } finally {
            if (alive.current) setBusy(false);
          }
        })();
      });
    } catch {
      if (alive.current)
        setErrors((current) => ({ ...current, [field]: "주소 검색을 열지 못했습니다. 잠시 후 다시 시도해 주세요." }));
    }
  };
  const error = errors[field] || (!business ? errors.latitude || errors.longitude : "");
  return (
    <div ref={ref} className="space-y-2">
      <div className="flex items-start gap-2">
        <div className="flex-1">
          <InputField
            id={field}
            value={draft[field]}
            readOnly
            placeholder="주소 검색"
            onClick={() => void search()}
            error={Boolean(error)}
            hint={error}
          />
        </div>
        <Button type="button" size="filter" variant="outline" disabled={busy} onClick={() => void search()}>
          주소 검색
        </Button>
      </div>
      <InputField
        id={detail}
        aria-label={business ? "사업장 상세주소" : "상세주소"}
        value={draft[detail]}
        placeholder="동·층·호수 등 상세주소"
        maxLength={255}
        onChange={(event) => change(detail, event.target.value)}
        error={Boolean(errors[detail])}
        hint={errors[detail]}
      />
    </div>
  );
}
