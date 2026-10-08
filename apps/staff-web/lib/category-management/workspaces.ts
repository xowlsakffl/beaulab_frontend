export type CategorySection = {
  id: string;
  label: string;
  domain: string;
  usage?: string;
  group?: string;
  flat?: boolean;
  menu?: boolean;
};

const medical = (
  id: string,
  label: string,
  usage: string,
  group?: string,
  flat = false,
  menu = true,
): CategorySection => ({ id, label, domain: "HOSPITAL_MEDICAL", usage, group, flat, menu });

export const categoryWorkspaces: { id: string; label: string; sections: CategorySection[] }[] = [
  {
    id: "hospital",
    label: "병의원",
    sections: [
      { id: "department", label: "분과", domain: "HOSPITAL_DEPARTMENT", flat: true },
      medical("subject", "진료과목", "HOSPITAL_SUBJECT", undefined, true, false),
    ],
  },
  {
    id: "doctor",
    label: "의료진",
    sections: [medical("subject", "진료분야", "DOCTOR_SUBJECT", undefined, true, false)],
  },
  {
    id: "event",
    label: "이벤트",
    sections: [
      medical("surgery", "성형", "HOSPITAL_EVENT_SURGERY", "SURGERY"),
      medical("treatment", "쁘띠", "HOSPITAL_EVENT_TREATMENT", "TREATMENT"),
      medical("promotion", "기획전", "HOSPITAL_EVENT_PROMOTION", "PROMOTION"),
    ],
  },
  { id: "talk", label: "토크", sections: [{ id: "talk", label: "게시판 분류", domain: "TALK", flat: true }] },
  {
    id: "review",
    label: "후기",
    sections: [
      medical("surgery", "성형", "HOSPITAL_REVIEW_SURGERY", "SURGERY"),
      medical("treatment", "쁘띠", "HOSPITAL_REVIEW_TREATMENT", "TREATMENT"),
    ],
  },
  {
    id: "video",
    label: "동영상",
    sections: [
      medical("surgery", "성형", "HOSPITAL_VIDEO_CATEGORY", "SURGERY"),
      medical("treatment", "쁘띠", "HOSPITAL_VIDEO_CATEGORY", "TREATMENT"),
    ],
  },
  {
    id: "ad",
    label: "광고",
    sections: [
      medical("surgery", "성형", "HOSPITAL_EVENT_AD_SURGERY", "SURGERY", true),
      medical("treatment", "쁘띠", "HOSPITAL_EVENT_AD_TREATMENT", "TREATMENT", true),
    ],
  },
  {
    id: "evaluation",
    label: "병의원 평가",
    sections: [{ id: "evaluation", label: "평가 유형", domain: "HOSPITAL_EVALUATION", flat: true }],
  },
  { id: "beauty", label: "뷰티", sections: [{ id: "beauty", label: "서비스 분류", domain: "BEAUTY" }] },
  { id: "faq", label: "FAQ", sections: [{ id: "faq", label: "질문 분류", domain: "FAQ", flat: true }] },
];
