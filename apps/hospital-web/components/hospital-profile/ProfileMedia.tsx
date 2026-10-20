"use client";

import { useRef, useState, type Dispatch, type SetStateAction } from "react";
import Image from "next/image";
import {
  Button,
  EmptyImagePlaceholder,
  ImageUploadPreviewCard,
  InlineFileSelect,
  MediaPreviewModal,
  MediaUploader,
  Star,
  type MediaCollectionConfig,
  type MediaPreviewState,
} from "@beaulab/ui-admin";
import { useObjectUrl } from "@beaulab/ui-admin/hooks";
import {
  mediaUrl,
  type HospitalProfile,
  type MediaKey,
  type ProfileErrors,
  type ProfileMediaDraft,
} from "@/lib/hospital-profile";

const labels = { logo: "병의원 로고", gallery: "병의원 이미지", business_registration_file: "사업자등록증" };
const accepts = {
  logo: "image/jpeg,image/png,image/webp",
  gallery: "image/jpeg,image/png",
  business_registration_file: "image/jpeg,image/png,application/pdf",
};
const helpers = {
  logo: "JPG, JPEG, PNG, WEBP / 5MB 이하",
  gallery: "JPG, JPEG, PNG / 이미지당 10MB 이하 / 최대 5장",
  business_registration_file: "JPG, JPEG, PNG, PDF / 10MB 이하",
};
const galleryTitle = (index: number) => (index === 0 ? "대표이미지" : `내부이미지${index}`);
const galleryConfig: MediaCollectionConfig<MediaKey> = {
  key: "gallery",
  label: labels.gallery,
  emptyText: "병의원 이미지를 등록해 주세요.",
  helperText: helpers.gallery,
  accept: accepts.gallery,
  maxFiles: 5,
  multiple: true,
  dropzoneVariant: "button",
  previewBehavior: "cover",
  cardVariant: "imageOnly",
  showEmptySlots: true,
  showLabel: false,
  hideDropzone: true,
};

export function ProfileMedia({
  kind,
  editing,
  profile,
  media,
  setMedia,
  errors,
  setErrors,
}: {
  kind: MediaKey;
  editing: boolean;
  profile: HospitalProfile;
  media: ProfileMediaDraft;
  setMedia: Dispatch<SetStateAction<ProfileMediaDraft | null>>;
  errors: ProfileErrors;
  setErrors: Dispatch<SetStateAction<ProfileErrors>>;
}) {
  const [preview, setPreview] = useState<MediaPreviewState | null>(null);
  const [fileError, setFileError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const uploader = useRef<HTMLDivElement>(null);
  const file = media.files[kind][0] ?? null;
  const fileUrl = useObjectUrl(file);
  const existing = media.existing[kind][0];
  const url = file ? fileUrl : existing?.url || null;
  const name = file?.name || existing?.name || labels[kind];
  const isImage = file ? file.type.startsWith("image/") : (existing?.isImage ?? false);
  const error =
    fileError ||
    Object.entries(errors).find(
      ([key]) => key === kind || key.startsWith(`${kind}.`) || (kind === "gallery" && key === "gallery_order"),
    )?.[1];
  const validate = (files: File[]) => {
    const max = kind === "logo" ? 5 : 10;
    if (files.some((item) => !accepts[kind].split(",").includes(item.type) || item.size > max * 1024 * 1024)) {
      setFileError(`지원하는 형식의 ${max}MB 이하 파일을 선택해 주세요.`);
      return [];
    }
    setFileError("");
    return files;
  };
  const select = (value: File | null) => {
    if (!value || !validate([value]).length) return;
    setMedia((current) => (current ? { ...current, files: { ...current.files, [kind]: [value] } } : current));
    setErrors((current) => ({ ...current, [kind]: "" }));
  };
  const openPreview = () => {
    if (!url) return;
    if (isImage) setPreview({ url, title: name, isImage: true });
    else window.open(url, "_blank", "noopener,noreferrer");
  };
  const download = async () => {
    if (!url || downloading) return;
    setDownloading(true);
    setFileError("");
    let downloadUrl: string | null = null;
    try {
      const response = await fetch(url, { credentials: "omit", cache: "no-store", signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error("download failed");
      downloadUrl = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = name;
      document.body.append(link);
      link.click();
      link.remove();
    } catch {
      setFileError("파일을 내려받지 못했습니다. 페이지를 다시 불러온 후 시도해 주세요.");
    } finally {
      if (downloadUrl) {
        const temporaryUrl = downloadUrl;
        setTimeout(() => URL.revokeObjectURL(temporaryUrl), 1000);
      }
      setDownloading(false);
    }
  };
  const saved = kind === "gallery" ? profile.basic.gallery : profile.basic.logo ? [profile.basic.logo] : [];
  return (
    <div>
      <div className="mb-2 flex min-h-5 items-center gap-3">
        <h3 className="text-xs font-semibold text-gray-500">
          {labels[kind]}
          {editing && kind === "logo" && <span className="ml-0.5 text-error-500">*</span>}
        </h3>
        {editing && kind === "gallery" && (
          <Button
            type="button"
            size="filter"
            variant="outline"
            disabled={media.existing.gallery.length + media.files.gallery.length >= 5}
            onClick={() =>
              uploader.current?.querySelector<HTMLInputElement>('input[data-media-file-input="true"]')?.click()
            }
          >
            파일 선택
          </Button>
        )}
      </div>
      {kind === "business_registration_file" ? (
        <InlineFileSelect
          id={kind}
          accept={accepts[kind]}
          fileName={file?.name || existing?.name}
          placeholder="사업자등록증을 등록해 주세요."
          helperText={helpers[kind]}
          iconActions
          readOnly={!editing}
          disabled={downloading}
          error={Boolean(error)}
          onChange={select}
          onPreview={url ? openPreview : undefined}
          onDownload={url ? () => void download() : undefined}
        />
      ) : kind === "logo" && editing ? (
        <ImageUploadPreviewCard
          title={labels.logo}
          accept={accepts.logo}
          emptyTitle="이미지 등록"
          emptyTitleClassName="text-xs font-medium text-gray-400"
          emptyDescription=""
          objectUrl={url}
          error={error}
          onPreview={setPreview}
          onFileChange={select}
          onClear={() =>
            setMedia((current) =>
              current
                ? {
                    ...current,
                    files: { ...current.files, logo: [] },
                    existing: { ...current.existing, logo: [] },
                  }
                : current,
            )
          }
          showHeader={false}
          unframed
          className="w-32"
        />
      ) : kind === "gallery" && editing ? (
        <div ref={uploader}>
          <MediaUploader<MediaKey>
            embedded
            layout="grid"
            collections={[galleryConfig]}
            filesByCollection={media.files}
            existingItemsByCollection={media.existing}
            orderByCollection={{ gallery: media.galleryOrder }}
            onChange={(key, files) =>
              setMedia((current) => (current ? { ...current, files: { ...current.files, [key]: files } } : current))
            }
            onExistingItemsChange={(key, items) =>
              setMedia((current) =>
                current ? { ...current, existing: { ...current.existing, [key]: items } } : current,
              )
            }
            onOrderChange={(key, galleryOrder) => {
              if (key === "gallery") setMedia((current) => (current ? { ...current, galleryOrder } : current));
            }}
            onPreview={(_, value) =>
              setPreview({
                ...value,
                title: galleryTitle(value.index ?? 0),
                items: value.items?.map((item, index) => ({ ...item, title: galleryTitle(index) })),
              })
            }
            onBeforeAddFiles={(_, files) => validate(files)}
          />
        </div>
      ) : (
        <div className={kind === "gallery" ? "grid grid-cols-5 gap-3" : "w-32"}>
          {Array.from({ length: kind === "gallery" ? 5 : 1 }, (_, index) => {
            const item = saved[index];
            if (!item)
              return (
                <EmptyImagePlaceholder
                  key={`empty-${index}`}
                  className={kind === "gallery" ? "aspect-[76/49]" : "aspect-square"}
                />
              );
            const title = kind === "gallery" ? galleryTitle(index) : labels.logo;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={`${title} 미리보기`}
                className={`relative block w-full ${kind === "gallery" ? "aspect-[76/49]" : "aspect-square"} overflow-hidden rounded-lg border border-gray-200 bg-gray-50 focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:outline-none`}
                onClick={() =>
                  setPreview({
                    url: mediaUrl(item.path),
                    title,
                    isImage: true,
                    index,
                    items: saved.map((image, imageIndex) => ({
                      url: mediaUrl(image.path),
                      title: kind === "gallery" ? galleryTitle(imageIndex) : labels.logo,
                      isImage: true,
                    })),
                  })
                }
              >
                <Image
                  src={mediaUrl(item.path)}
                  alt={title}
                  fill
                  unoptimized
                  sizes={kind === "gallery" ? "240px" : "128px"}
                  className="object-cover"
                />
                {kind === "gallery" && index === 0 && (
                  <span className="absolute top-3 right-3 flex size-8 items-center justify-center rounded-full bg-white/90">
                    <Star className="size-4 fill-yellow-400 text-yellow-500" aria-label="대표 이미지" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
      {kind !== "business_registration_file" && editing && (
        <p className="mt-2 text-xs text-gray-400">{helpers[kind]}</p>
      )}
      {error && !(kind === "logo" && editing) && (
        <p role="alert" className="mt-1.5 text-xs text-error-500">
          {error}
        </p>
      )}
      <MediaPreviewModal preview={preview} onChange={setPreview} onClose={() => setPreview(null)} />
    </div>
  );
}
