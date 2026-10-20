import type { ExistingMediaItem, WeeklyHoursValue } from "@beaulab/ui-admin";
import { formatMobilePhone, formatTelephone } from "@beaulab/ui-admin/components/form";

export const profileSections = [
  { key: "information", label: "병의원 정보" },
  { key: "operation", label: "운영 정보" },
] as const;
export type ProfileSection = (typeof profileSections)[number]["key"];
export const days = [
  { key: "mon", label: "월요일" },
  { key: "tue", label: "화요일" },
  { key: "wed", label: "수요일" },
  { key: "thu", label: "목요일" },
  { key: "fri", label: "금요일" },
  { key: "sat", label: "토요일" },
  { key: "sun", label: "일요일" },
] as const;
export type Day = (typeof days)[number]["key"];
export type Hours = Record<Day, { is_closed: boolean; start: string | null; end: string | null }>;
export type ProfileOption = { value: string | number; label: string; disabled: boolean; group_code?: string };
export type ProfileMedia = {
  id: number;
  path: string;
  mime_type: string;
  name: string;
  size: number;
  is_primary: boolean;
};
export type MediaKey = "logo" | "gallery" | "business_registration_file";
export type ProfileChangeRequest = {
  id: number;
  status: "PENDING" | "REVIEWING" | "APPROVED" | "REJECTED" | "CANCELLED";
  created_at: string;
  processed_at: string | null;
  requester: string;
  processor: string | null;
  decision_reason: string | null;
  changed_fields: string[];
  changes: Record<string, unknown>;
  fields: {
    key: string;
    label: string;
    before: { text: string; media: ProfileMedia[] };
    after: { text: string; media: ProfileMedia[] };
  }[];
};
export type HospitalProfile = {
  id: number;
  name: string;
  status: string;
  allow_status: string;
  can_update: boolean;
  department_label: string;
  basic: {
    description: string | null;
    youtube_link: string | null;
    address: string | null;
    address_detail: string | null;
    latitude: string | null;
    longitude: string | null;
    logo: ProfileMedia | null;
    gallery: ProfileMedia[];
  };
  business: Record<BusinessField, string | null> & { certificate: ProfileMedia | null };
  contacts: Record<ContactField, string | null>;
  operation: {
    department: string;
    category_ids: number[];
    operation_hours: Hours | null;
    direction: string | null;
    feature_ids: number[];
  };
  revisions: Record<ProfileSection, string>;
  change_request: ProfileChangeRequest | null;
  options: { departments: ProfileOption[]; categories: ProfileOption[]; features: ProfileOption[] };
};
const fields = {
  basic: ["description", "youtube_link", "address", "address_detail", "latitude", "longitude"],
  business: [
    "business_number",
    "company_name",
    "ceo_name",
    "business_type",
    "business_item",
    "business_address",
    "business_address_detail",
    "settlement_bank_name",
    "settlement_account_number",
    "settlement_account_holder",
    "tax_invoice_email",
  ],
  contacts: ["tel", "ad_reception_phone_1", "ad_reception_phone_2", "ad_reception_phone_3"],
  operation: ["department", "direction"],
} as const;
type BusinessField = (typeof fields.business)[number];
type ContactField = (typeof fields.contacts)[number];
export type TextField = (typeof fields)[keyof typeof fields][number];
const sectionFields: Record<ProfileSection, readonly TextField[]> = {
  information: [...fields.basic, ...fields.business, "department"],
  operation: ["direction", ...fields.contacts],
};
export type ProfileDraft = Record<TextField, string> & {
  category_ids: number[];
  feature_ids: number[];
  operation_hours: WeeklyHoursValue;
};
export type ProfileMediaDraft = {
  files: Record<MediaKey, File[]>;
  existing: Record<MediaKey, ExistingMediaItem[]>;
  galleryOrder: string[];
};
export type ProfileErrors = Record<string, string>;

function formatContactValue(field: TextField, value: string): string {
  if (field === "tel") return formatTelephone(value);
  if (field.startsWith("ad_reception_phone_")) return formatMobilePhone(value);
  return value;
}

export function mediaUrl(path: string) {
  if (/^https?:\/\//i.test(path)) return path;
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api(?:\/v1)?\/?$/, "").replace(/\/$/, "") ?? "";
  return `${base}${path.startsWith("/") ? path : `/storage/${path}`}`;
}
export function draftFromProfile(profile: HospitalProfile): ProfileDraft {
  const values: Partial<Record<TextField, string>> = {};
  for (const section of Object.keys(fields) as (keyof typeof fields)[]) {
    for (const field of fields[section]) {
      const value = String((profile[section] as Record<string, unknown>)[field] ?? "");
      values[field] = formatContactValue(field, value);
    }
  }
  return {
    ...values,
    category_ids: [...profile.operation.category_ids],
    feature_ids: [...profile.operation.feature_ids],
    operation_hours: Object.fromEntries(
      days.map(({ key }) => [
        key,
        {
          is_closed: profile.operation.operation_hours?.[key]?.is_closed ?? false,
          start: profile.operation.operation_hours?.[key]?.start ?? "",
          end: profile.operation.operation_hours?.[key]?.end ?? "",
        },
      ]),
    ),
  } as ProfileDraft;
}
export function mediaFromProfile(profile: HospitalProfile): ProfileMediaDraft {
  const item = (media: ProfileMedia): ExistingMediaItem => ({
    id: media.id,
    name: media.name,
    url: mediaUrl(media.path),
    size: media.size,
    isImage: media.mime_type.startsWith("image/"),
    isRepresentative: media.is_primary,
  });
  return {
    files: { logo: [], gallery: [], business_registration_file: [] },
    existing: {
      logo: profile.basic.logo ? [item(profile.basic.logo)] : [],
      gallery: profile.basic.gallery.map(item),
      business_registration_file: profile.business.certificate ? [item(profile.business.certificate)] : [],
    },
    galleryOrder: profile.basic.gallery.map((media) => `existing:${media.id}`),
  };
}

export function profilePayload(
  profile: HospitalProfile,
  section: ProfileSection,
  draft: ProfileDraft,
  media: ProfileMediaDraft,
): FormData {
  const body = new FormData();
  const initial = draftFromProfile(profile);
  for (const key of sectionFields[section]) {
    if (formatContactValue(key, draft[key]) !== initial[key]) body.append(key, draft[key]);
  }
  if (section === "information" && draft.address !== initial.address) {
    body.set("latitude", draft.latitude);
    body.set("longitude", draft.longitude);
  }
  const appendChanged = (key: "category_ids" | "feature_ids" | "operation_hours") => {
    if (JSON.stringify(draft[key]) !== JSON.stringify(initial[key])) body.append(key, JSON.stringify(draft[key]));
  };
  if (section === "information") {
    appendChanged("category_ids");
    const initialOrder = profile.basic.gallery.map((item) => `existing:${item.id}`);
    if (media.files.gallery.length || JSON.stringify(initialOrder) !== JSON.stringify(media.galleryOrder)) {
      let index = 0;
      body.append(
        "gallery_order",
        JSON.stringify(media.galleryOrder.map((token) => (token.startsWith("new:") ? `new:${index++}` : token))),
      );
      media.files.gallery.forEach((file) => body.append("gallery[]", file));
    }
  }
  if (section === "operation") {
    appendChanged("feature_ids");
    appendChanged("operation_hours");
  }
  for (const singleKey of section === "information" ? (["logo", "business_registration_file"] as const) : []) {
    if (media.files[singleKey][0]) body.append(singleKey, media.files[singleKey][0]);
    else {
      const initialId = (singleKey === "logo" ? profile.basic.logo : profile.business.certificate)?.id ?? null;
      const nextId = media.existing[singleKey][0]?.id ?? null;
      if (String(initialId ?? "") !== String(nextId ?? ""))
        body.append(`existing_${singleKey}_id`, String(nextId ?? ""));
    }
  }
  if (Array.from(body.keys()).length) body.append("revision", profile.revisions[section]);
  return body;
}

export function draftFromRequest(profile: HospitalProfile): { draft: ProfileDraft; media: ProfileMediaDraft } {
  const draft = draftFromProfile(profile);
  const media = mediaFromProfile(profile);
  const request = profile.change_request;
  if (!request || !["REJECTED", "CANCELLED"].includes(request.status)) return { draft, media };
  for (const key of sectionFields.information) {
    if (Object.hasOwn(request.changes, key)) draft[key] = formatContactValue(key, String(request.changes[key] ?? ""));
  }
  if (Array.isArray(request.changes.category_ids)) draft.category_ids = request.changes.category_ids.map(Number);
  for (const [key, kind] of [
    ["logo_id", "logo"],
    ["gallery_ids", "gallery"],
    ["certificate_id", "business_registration_file"],
  ] as const) {
    const field = request.fields.find((item) => item.key === key);
    if (!field) continue;
    media.existing[kind] = field.after.media.map((item, index) => ({
      id: item.id,
      name: item.name,
      url: mediaUrl(item.path),
      size: item.size,
      isImage: item.mime_type.startsWith("image/"),
      isRepresentative: index === 0,
    }));
    if (kind === "gallery") media.galleryOrder = field.after.media.map((item) => `existing:${item.id}`);
  }
  return { draft, media };
}

export function fieldErrors(details: unknown): ProfileErrors {
  if (
    !details ||
    typeof details !== "object" ||
    !("errors" in details) ||
    !details.errors ||
    typeof details.errors !== "object"
  )
    return {};
  const errors = Object.fromEntries(
    Object.entries(details.errors).map(([key, value]) => [
      key,
      Array.isArray(value) ? String(value[0] ?? "") : String(value),
    ]),
  );
  for (const [key, message] of Object.entries(errors)) {
    const root = key.split(".")[0];
    if (!errors[root]) errors[root] = message;
  }
  return errors;
}
