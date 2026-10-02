export const PUBLIC_HOLIDAY_GROUPS = [
  [{ code: "NEW_YEAR", label: "새해 첫날" }],
  [
    { code: "LUNAR_NEW_YEAR_EVE", label: "설 전날" },
    { code: "LUNAR_NEW_YEAR", label: "설날" },
    { code: "LUNAR_NEW_YEAR_NEXT_DAY", label: "설 다음날" },
  ],
  [{ code: "INDEPENDENCE_MOVEMENT_DAY", label: "삼일절" }],
  [{ code: "LABOR_DAY", label: "노동절" }],
  [{ code: "CHILDRENS_DAY", label: "어린이날" }],
  [{ code: "BUDDHAS_BIRTHDAY", label: "부처님 오신 날" }],
  [{ code: "MEMORIAL_DAY", label: "현충일" }],
  [{ code: "CONSTITUTION_DAY", label: "제헌절" }],
  [{ code: "LIBERATION_DAY", label: "광복절" }],
  [
    { code: "CHUSEOK_EVE", label: "추석 전날" },
    { code: "CHUSEOK", label: "추석" },
    { code: "CHUSEOK_NEXT_DAY", label: "추석 다음날" },
  ],
  [{ code: "NATIONAL_FOUNDATION_DAY", label: "개천절" }],
  [{ code: "HANGUL_DAY", label: "한글날" }],
  [{ code: "CHRISTMAS", label: "성탄절" }],
] as const;
