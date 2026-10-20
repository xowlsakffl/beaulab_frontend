"use client";

import React from "react";
import {
  Card,
  FormCheckbox,
  FormTextArea,
  Label,
  Select,
  GroupedTagSelect,
  WeeklyHoursInput,
  type CategorySelectorItem,
  type CategorySelectorLoadParams,
} from "@beaulab/ui-admin";

import { useHospitalDepartments } from "@/hooks/hospital/useHospitalDepartments";
import { type HospitalCategoryItem, type HospitalFeatureItem } from "@/lib/hospital/detail";
import { groupMedicalCategorySelectorItems } from "@/lib/common/category";
import {
  CATEGORY_SECTIONS,
  HOSPITAL_CATEGORY_MAX_SELECTION,
  type HospitalFormErrors,
  type HospitalFormValues,
} from "@/lib/hospital/form";

const cardClassName = "rounded-xl border border-gray-200 bg-white p-5";
const labelClassName = "mb-0 text-xs font-semibold text-gray-500";

export function HospitalOperationEditCard({
  form,
  errors,
  selectedCategoryItems,
  hospitalFeatures,
  isHospitalFeaturesLoading,
  hospitalFeaturesError,
  onFieldChange,
  loadCategories,
  onToggleCategory,
  onToggleFeature,
}: {
  form: HospitalFormValues;
  errors: HospitalFormErrors;
  selectedCategoryItems?: HospitalCategoryItem[];
  hospitalFeatures: HospitalFeatureItem[];
  isHospitalFeaturesLoading: boolean;
  hospitalFeaturesError: string | null;
  onFieldChange: (key: keyof HospitalFormValues, value: HospitalFormValues[keyof HospitalFormValues]) => void;
  loadCategories: (params: CategorySelectorLoadParams) => Promise<CategorySelectorItem[]>;
  onToggleCategory: (categoryId: number, checked: boolean) => void;
  onToggleFeature: (featureId: number, checked: boolean) => void;
}) {
  const departments = useHospitalDepartments(form.department);

  return (
    <Card className={cardClassName}>
      <h3 className="mb-8 text-sm font-bold text-gray-900">운영정보</h3>
      <div className="grid grid-cols-[minmax(14rem,0.8fr)_minmax(16rem,1fr)_minmax(18rem,1fr)_minmax(24rem,1.3fr)] gap-10">
        <div className="space-y-6">
          <div className="flex flex-col gap-3">
            <Label htmlFor="department" className={labelClassName}>
              분과
            </Label>
            <Select
              id="department"
              name="department"
              value={form.department}
              placeholder="병의원 분과를 선택해 주세요."
              options={departments.options}
              disabled={departments.loading || !!departments.error}
              onChange={(value) => onFieldChange("department", value)}
              className="bg-white"
            />
            {errors.department ? <p className="text-xs text-error-500">{errors.department}</p> : null}
            {departments.error && (
              <p role="alert" className="text-xs text-error-500">
                {departments.error}
              </p>
            )}
          </div>

          <HospitalCategorySelect
            selectedIds={form.category_ids}
            selectedItems={selectedCategoryItems}
            error={errors.category_ids}
            loadCategories={loadCategories}
            onToggleCategory={onToggleCategory}
          />
        </div>

        <HospitalFeatureCheckboxes
          features={hospitalFeatures}
          selectedIds={form.feature_ids}
          error={errors.feature_ids}
          isLoading={isHospitalFeaturesLoading}
          loadError={hospitalFeaturesError}
          onToggleFeature={onToggleFeature}
        />

        <div className="flex flex-col gap-3">
          <Label htmlFor="description" className={labelClassName}>
            병의원소개
          </Label>
          <FormTextArea
            id="description"
            name="description"
            value={form.description}
            placeholder="병의원 소개를 입력해 주세요."
            onChange={(value) => onFieldChange("description", value)}
            error={Boolean(errors.description)}
            hint={errors.description}
            rows={9}
            maxLength={1000}
          />
        </div>

        <div className="space-y-5">
          <div id="operation_hours" className="flex flex-col gap-3">
            <Label className={labelClassName}>
              진료시간
              <RequiredMark />
            </Label>
            <WeeklyHoursInput
              value={form.operation_hours}
              onChange={(value) => onFieldChange("operation_hours", value)}
            />
            {errors.operation_hours ? <p className="text-xs text-error-500">{errors.operation_hours}</p> : null}
          </div>

          <div className="flex flex-col gap-3">
            <Label htmlFor="direction" className={labelClassName}>
              오시는 길
            </Label>
            <FormTextArea
              id="direction"
              name="direction"
              value={form.direction}
              placeholder="대중교통, 주차, 건물 위치 등 오시는 길을 입력해 주세요."
              onChange={(value) => onFieldChange("direction", value)}
              error={Boolean(errors.direction)}
              hint={errors.direction}
              rows={3}
              maxLength={1000}
            />
          </div>
        </div>
      </div>
    </Card>
  );
}

function HospitalCategorySelect({
  selectedIds,
  selectedItems,
  error,
  loadCategories,
  onToggleCategory,
}: {
  selectedIds: number[];
  selectedItems?: HospitalCategoryItem[];
  error?: string;
  loadCategories: (params: CategorySelectorLoadParams) => Promise<CategorySelectorItem[]>;
  onToggleCategory: (categoryId: number, checked: boolean) => void;
}) {
  const [options, setOptions] = React.useState<CategorySelectorItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let isMounted = true;

    setIsLoading(true);
    void Promise.all(
      CATEGORY_SECTIONS.map(async (section) => {
        return loadCategories({ section });
      }),
    )
      .then((groups) => {
        if (!isMounted) return;
        setOptions(groups.flat());
        setLoadError(null);
      })
      .catch(() => {
        if (!isMounted) return;
        setLoadError("진료과목을 불러오지 못했습니다.");
      })
      .finally(() => {
        if (!isMounted) return;
        setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [loadCategories]);

  const selectedLabels = selectedIds.map((id) => {
    const option = options.find((item) => item.id === id);
    const fallback = selectedItems?.find((item) => item.id === id);
    return {
      id,
      label: option?.name ?? fallback?.name ?? String(id),
    };
  });
  const groupedOptions = React.useMemo(() => groupMedicalCategorySelectorItems(options), [options]);

  return (
    <GroupedTagSelect
      id="category_ids"
      label="진료과목"
      required
      selectedItems={selectedLabels}
      groups={groupedOptions.map((group) => ({
        ...group,
        items: group.items.map((item) => ({ id: item.id, label: item.name })),
      }))}
      maxSelection={HOSPITAL_CATEGORY_MAX_SELECTION}
      onToggle={onToggleCategory}
      error={error}
      loading={isLoading}
      loadError={loadError}
    />
  );
}

function HospitalFeatureCheckboxes({
  features,
  selectedIds,
  error,
  isLoading,
  loadError,
  onToggleFeature,
}: {
  features: HospitalFeatureItem[];
  selectedIds: number[];
  error?: string;
  isLoading: boolean;
  loadError: string | null;
  onToggleFeature: (featureId: number, checked: boolean) => void;
}) {
  return (
    <div className="space-y-3" data-field-target="feature_ids" tabIndex={-1}>
      <div className="flex flex-wrap items-center gap-2">
        <p className={labelClassName}>
          병의원정보
          <RequiredMark />
        </p>
        {error ? <p className="text-xs text-error-500">{error}</p> : null}
      </div>
      <div className="rounded-xl bg-white">
        {isLoading ? (
          <p className="text-sm text-gray-500">불러오는 중</p>
        ) : loadError ? (
          <p className="text-sm text-error-500">{loadError}</p>
        ) : (
          <div className="grid grid-cols-2 gap-x-5 gap-y-5">
            {features.map((feature) => (
              <div key={feature.id} className="w-fit justify-self-start">
                <FormCheckbox
                  checked={selectedIds.includes(feature.id)}
                  onChange={(checked) => onToggleFeature(feature.id, checked)}
                  label={feature.name}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function RequiredMark() {
  return <span className="text-error-500">*</span>;
}
