export type {
  HospitalChatbotAvailability,
  HospitalChatbotAvailabilityReason,
  HospitalChatbotConfig,
  HospitalChatbotConsultation,
  HospitalChatbotConsultationStatus,
  HospitalChatbotEvent,
  HospitalChatbotInstance,
  HospitalChatbotMessage,
  HospitalChatbotMessageSender,
  HospitalChatbotQna,
} from "./types";

export {
  closedNotice,
  elapsedSeconds,
  formatDuration,
  formatMessageTime,
  isActiveConsultation,
  MAX_MESSAGE_LENGTH,
  randomClientMessageId,
} from "./format";

import { HospitalChatbot } from "./chatbot";
import type { HospitalChatbotConfig, HospitalChatbotInstance } from "./types";

export function createHospitalChatbot(config: HospitalChatbotConfig): HospitalChatbotInstance {
  return new HospitalChatbot(config);
}
