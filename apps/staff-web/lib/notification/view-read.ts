// 목록·선조회는 읽음으로 보지 않고, 현재 화면의 상세 조회만 확인한다.
export function notificationViewTarget(apiPath: string, pagePath: string) {
  const doctorChange = apiPath.match(/^\/doctors\/([1-9][0-9]*)\/profile-change-requests\/([1-9][0-9]*)$/);
  if (doctorChange && pagePath === `/hospital-manage/doctors/${doctorChange[1]}`) {
    return { target_type: "doctor_profile_change_request", target_id: Number(doctorChange[2]) };
  }
  const profileChange = apiPath.match(/^\/hospitals\/([1-9][0-9]*)\/profile-change-requests\/([1-9][0-9]*)$/);
  if (profileChange && pagePath === `/hospital-manage/hospitals/${profileChange[1]}`) {
    return { target_type: "hospital_profile_change_request", target_id: Number(profileChange[2]) };
  }
  const definitions = [
    ["hospitals", "hospital", "/hospital-manage/hospitals"],
    ["doctors", "doctor", "/hospital-manage/doctors"],
    ["hospital-entries", "hospital_entry", "/hospital-manage/hospital-entries"],
    ["hospital-events", "hospital_event", "/ads-manage/events"],
    ["hospital-event-ads", "hospital_event_ad", "/ads-manage/event-ads"],
    ["remote-consultations", "remote_consultation", "/customer-db-manage/consultations"],
    ["hospital-event-real-model-dbs", "hospital_event_real_model_db", "/customer-db-manage/real-models"],
    ["hospital-chatbot/consultations", "hospital_chatbot_consultation", "/hospital-chatbot/consultations"],
  ];
  for (const [resource, type, page] of definitions) {
    const match = apiPath.match(new RegExp(`^/${resource}/([1-9][0-9]*)$`));
    if (
      match &&
      (pagePath === `${page}/${match[1]}` ||
        pagePath === `${page}/${match[1]}/edit` ||
        (type === "hospital_chatbot_consultation" && pagePath === page))
    ) {
      return { target_type: type, target_id: Number(match[1]) };
    }
  }
  const report = apiPath.match(/^\/reported-contents\/detail\/([a-z_]+)\/([1-9][0-9]*)$/);
  if (report && pagePath.startsWith("/reported-post-manage/")) {
    return { target_type: `report:${report[1]}`, target_id: Number(report[2]) };
  }
  const commentReports = apiPath.match(
    /^\/reported-contents\/(hospital_review_comment|talk_comment)\/([1-9][0-9]*)\/reports$/,
  );
  if (commentReports && pagePath.startsWith("/reported-post-manage/")) {
    return { target_type: `report:${commentReports[1]}`, target_id: Number(commentReports[2]) };
  }
  const video = apiPath.match(/^\/videos\/([1-9][0-9]*)$/);
  if (video && pagePath === `/video-manage/videos/${video[1]}`) {
    return { target_type: "report:hospital_video", target_id: Number(video[1]) };
  }
  return null;
}

export const NOTIFICATION_READ_EVENT = "staff:notifications:read";

export function announceNotificationRead(staffId: string) {
  window.dispatchEvent(new Event(NOTIFICATION_READ_EVENT));
  try {
    const channel = new BroadcastChannel(`staff:${staffId}:notifications`);
    channel.postMessage("changed");
    channel.close();
  } catch {
    // 실시간 연결·화면 복귀·주기 조회도 같은 서버 상태를 다시 확인한다.
  }
}
