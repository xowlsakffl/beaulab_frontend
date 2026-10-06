export function VideoThumbnail({
  title,
  url,
  compact = false,
}: {
  title: string;
  url: string | null;
  compact?: boolean;
}) {
  return (
    <div
      className={`flex ${compact ? "size-12 rounded-lg" : "size-20 rounded-xl"} shrink-0 items-center justify-center overflow-hidden border border-gray-200 bg-gray-50 text-[11px] font-semibold text-gray-400`}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- runtime storage URL
        <img src={url} alt={`${title} 썸네일`} loading="lazy" decoding="async" className="h-full w-full object-cover" />
      ) : (
        "썸네일"
      )}
    </div>
  );
}
