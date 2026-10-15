"use client";

import { useSyncExternalStore } from "react";
import { hasPermission } from "@beaulab/auth";
import { getSession, subscribeStaffSession } from "@/lib/common/auth/session";
import { CHATBOT_PERMISSIONS as P } from "@/lib/hospital-chatbot/permissions";

export function useHospitalChatbotPermissions() {
  const session = useSyncExternalStore(subscribeStaffSession, getSession, () => null);
  const allows = (permission: string) => hasPermission(session?.auth, permission);
  return {
    canViewConsultations: allows(P.consultationShow),
    canViewQna: allows(P.qnaShow),
    canProcess: allows(P.consultationShow) && allows(P.consultationProcess),
    canCreateQna: allows(P.qnaShow) && allows(P.qnaCreate),
    canUpdateQna: allows(P.qnaShow) && allows(P.qnaUpdate),
    canDeleteQna: allows(P.qnaShow) && allows(P.qnaDelete),
    canUpdateOperation: allows(P.operationShow) && allows(P.operationUpdate),
  };
}
