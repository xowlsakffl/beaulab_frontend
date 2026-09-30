import { expect, it } from "vitest";
import {
  buildHospitalEventDBsQuery,
  buildHospitalEventDBsQueryString,
  DEFAULT_HOSPITAL_EVENT_DB_FILTERS,
  DEFAULT_HOSPITAL_EVENT_DB_SORT,
} from "@/lib/hospital-event-db/list";
import {
  buildHospitalEventRealModelDBsQuery,
  buildHospitalEventRealModelDBsQueryString,
  DEFAULT_HOSPITAL_EVENT_REAL_MODEL_DB_FILTERS,
  DEFAULT_HOSPITAL_EVENT_REAL_MODEL_DB_SORT,
} from "@/lib/hospital-event-real-model-db/list";

it("이벤트 DB 기본 조회는 신청 우선이며 명시적인 ID 정렬은 URL에 보존한다", () => {
  const options = {
    searchKeyword: "",
    appliedFilters: DEFAULT_HOSPITAL_EVENT_DB_FILTERS,
    sortState: DEFAULT_HOSPITAL_EVENT_DB_SORT,
    page: 1,
  };
  expect(buildHospitalEventDBsQuery(options).sort).toBeUndefined();
  const explicit = buildHospitalEventDBsQuery({ ...options, sortState: { ...options.sortState, enabled: true } });
  expect(buildHospitalEventDBsQueryString(explicit)).toContain("sort=id");
});

it("리얼모델 DB 기본 조회는 신청 우선이며 명시적인 ID 정렬은 URL에 보존한다", () => {
  const options = {
    searchKeyword: "",
    appliedFilters: DEFAULT_HOSPITAL_EVENT_REAL_MODEL_DB_FILTERS,
    sortState: DEFAULT_HOSPITAL_EVENT_REAL_MODEL_DB_SORT,
    page: 1,
  };
  expect(buildHospitalEventRealModelDBsQuery(options).sort).toBeUndefined();
  const explicit = buildHospitalEventRealModelDBsQuery({
    ...options,
    sortState: { ...options.sortState, enabled: true },
  });
  expect(buildHospitalEventRealModelDBsQueryString(explicit)).toContain("sort=id");
});
