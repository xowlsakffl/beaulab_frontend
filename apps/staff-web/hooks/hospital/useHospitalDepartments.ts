"use client";

import React from "react";
import { fetchCategorySelectorItems } from "@/lib/common/category-selector";
import type { CategoryApiItem } from "@/lib/common/category";

export function useHospitalDepartments(selected?: string) {
  const [items, setItems] = React.useState<CategoryApiItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  React.useEffect(() => {
    let active = true;
    fetchCategorySelectorItems({ domain: "HOSPITAL_DEPARTMENT", status: ["ACTIVE", "INACTIVE"] })
      .then((rows) => {
        if (active) setItems(rows);
      })
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : "분과를 불러오지 못했습니다.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  const allOptions = items.filter((item) => !!item.code).map((item) => ({ value: item.code!, label: item.name }));
  const options = items
    .filter((item) => !!item.code && (item.status === "ACTIVE" || item.code === selected))
    .map((item) => ({ value: item.code!, label: item.name + (item.status !== "ACTIVE" ? " (사용 중지)" : "") }));
  return { options, allOptions, loading, error };
}
