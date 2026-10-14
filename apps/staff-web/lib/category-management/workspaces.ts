export type CategorySection = {
  id: string;
  label: string;
  domain: string;
  usage?: string;
  group?: string;
  flat?: boolean;
};

const medical = (id: string, label: string, usage: string, group?: string, flat = false): CategorySection => ({
  id,
  label,
  domain:
    usage === "HOSPITAL_SUBJECT"
      ? "HOSPITAL_SUBJECT"
      : usage === "DOCTOR_SUBJECT"
        ? "DOCTOR_SUBJECT"
        : usage.startsWith("HOSPITAL_REVIEW")
          ? "HOSPITAL_REVIEW"
          : usage === "HOSPITAL_VIDEO_CATEGORY"
            ? "HOSPITAL_VIDEO"
            : "HOSPITAL_MEDICAL",
  usage,
  group,
  flat,
});

export const categoryWorkspaces: { id: string; label: string; sections: CategorySection[] }[] = [
  {
    id: "hospital",
    label: "병의원",
    sections: [
      { id: "department", label: "분과", domain: "HOSPITAL_DEPARTMENT", flat: true },
      medical("subject", "진료과목", "HOSPITAL_SUBJECT", undefined, true),
    ],
  },
  {
    id: "doctor",
    label: "의료진",
    sections: [medical("subject", "진료분야", "DOCTOR_SUBJECT", undefined, true)],
  },
  {
    id: "event",
    label: "이벤트",
    sections: [
      medical("surgery", "성형", "HOSPITAL_EVENT_SURGERY", "SURGERY"),
      medical("treatment", "쁘띠", "HOSPITAL_EVENT_TREATMENT", "TREATMENT"),
      medical("promotion", "기획전", "HOSPITAL_EVENT_PROMOTION", "PROMOTION", true),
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
    id: "evaluation",
    label: "병의원 평가",
    sections: [{ id: "evaluation", label: "평가 유형", domain: "HOSPITAL_EVALUATION", flat: true }],
  },
];
