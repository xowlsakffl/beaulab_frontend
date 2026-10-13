import { Star } from "@beaulab/ui-admin";

export function HospitalEvaluationStarRating({ value }: { value: number }) {
  const rating = Number.isFinite(value) ? Math.max(0, Math.min(5, Math.round(value))) : 0;

  return (
    <span className="inline-flex shrink-0 items-center gap-1" role="img" aria-label={`${rating}점`}>
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          className={`size-4 shrink-0 ${index < rating ? "fill-brand-500 text-brand-500" : "text-gray-300"}`}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}
