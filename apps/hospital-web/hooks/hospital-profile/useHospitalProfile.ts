"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isApiRequestCanceledError } from "@beaulab/api-client/web";
import { useGlobalAlert } from "@beaulab/ui-admin";
import { hospitalApi } from "@/lib/common/api";
import {
  draftFromProfile,
  draftFromRequest,
  fieldErrors,
  mediaFromProfile,
  profilePayload,
  type HospitalProfile,
  type ProfileDraft,
  type ProfileErrors,
  type ProfileMediaDraft,
  type ProfileSection,
} from "@/lib/hospital-profile";

export function useHospitalProfile() {
  const { showAlert } = useGlobalAlert();
  const [profile, setProfile] = useState<HospitalProfile | null>(null);
  const [draft, setDraft] = useState<ProfileDraft | null>(null);
  const [media, setMedia] = useState<ProfileMediaDraft | null>(null);
  const [section, setSection] = useState<ProfileSection>("information");
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [error, setError] = useState("");
  const mounted = useRef(true);
  const editingRef = useRef(editing);
  useEffect(() => {
    editingRef.current = editing;
  }, [editing]);
  const savingRef = useRef(false);
  const loadGeneration = useRef(0);
  const allowNavigation = useRef(false);
  const [pendingLeave, setPendingLeave] = useState<(() => void) | null>(null);
  const apply = useCallback((value: HospitalProfile) => {
    setProfile(value);
    setDraft(draftFromProfile(value));
    setMedia(mediaFromProfile(value));
    setEditing(false);
    setErrors({});
    setError("");
  }, []);
  const load = useCallback(
    async (silent = false) => {
      const generation = ++loadGeneration.current;
      if (!silent) {
        setLoading(true);
        setError("");
      }
      try {
        const result = await hospitalApi.get<{ hospital: HospitalProfile }>("/hospital-profile");
        if (!mounted.current || generation !== loadGeneration.current) return;
        if (silent && editingRef.current) return;
        if (result.success) apply(result.data.hospital);
        else setError(result.error.message);
      } catch (cause) {
        if (mounted.current && generation === loadGeneration.current && !isApiRequestCanceledError(cause))
          setError(cause instanceof Error ? cause.message : "병의원 정보를 불러오지 못했습니다.");
      } finally {
        if (mounted.current && generation === loadGeneration.current) setLoading(false);
      }
    },
    [apply],
  );
  useEffect(() => {
    mounted.current = true;
    void load();
    return () => {
      mounted.current = false;
    };
  }, [load]);
  useEffect(() => {
    const refresh = () => {
      if (!editingRef.current && !savingRef.current) void load(true);
    };
    window.addEventListener("hospital-profile-reviewed", refresh);
    return () => window.removeEventListener("hospital-profile-reviewed", refresh);
  }, [load]);
  const dirty = Boolean(
    editing && profile && draft && media && Array.from(profilePayload(profile, section, draft, media).keys()).length,
  );
  const leave = useCallback(
    (action: () => void) => {
      if (savingRef.current) return;
      if (dirty) setPendingLeave(() => action);
      else action();
    },
    [dirty],
  );
  useEffect(() => {
    if (!dirty && !saving) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (!allowNavigation.current) event.preventDefault();
    };
    const onLink = (event: MouseEvent) => {
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (
        !(anchor instanceof HTMLAnchorElement) ||
        anchor.target === "_blank" ||
        anchor.hasAttribute("download") ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.button !== 0 ||
        anchor.origin !== location.origin ||
        anchor.href === location.href
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      leave(() => {
        allowNavigation.current = true;
        window.location.assign(anchor.href);
      });
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", onLink, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", onLink, true);
    };
  }, [dirty, saving, leave]);
  const cancel = useCallback(() => {
    if (profile) apply(profile);
  }, [apply, profile]);
  const changeSection = (next: ProfileSection) => {
    if (next !== section)
      leave(() => {
        cancel();
        setSection(next);
      });
  };
  const beginEdit = () => {
    if (!profile) return;
    ++loadGeneration.current;
    editingRef.current = true;
    if (section === "information") {
      const next = draftFromRequest(profile);
      setDraft(next.draft);
      setMedia(next.media);
    }
    setEditing(true);
  };
  const cancelRequest = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setError("");
    try {
      const result = await hospitalApi.post<{ hospital: HospitalProfile }>("/hospital-profile/cancel-request", {});
      if (!mounted.current) return;
      if (result.success) {
        apply(result.data.hospital);
        showAlert({ variant: "success", title: "요청 취소", message: "검수 요청을 취소했습니다." });
        return true;
      }
      setError(result.error.message);
    } catch (cause) {
      if (mounted.current && !isApiRequestCanceledError(cause))
        setError("요청을 취소하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      savingRef.current = false;
      if (mounted.current) setSaving(false);
    }
    return false;
  };
  const prepareSave = () => {
    if (!profile || !draft || !media || !editing || savingRef.current) return false;
    const validation: ProfileErrors = {};
    if (section === "information" && !media.files.logo.length && !media.existing.logo.length)
      validation.logo = "로고를 등록해 주세요.";
    if (section === "information" && !draft.category_ids.length)
      validation.category_ids = "진료과목을 최소 1개 선택해 주세요.";
    if (section === "information" && draft.youtube_link.trim()) {
      try {
        const url = new URL(draft.youtube_link.trim());
        if (
          !["https:", "http:"].includes(url.protocol) ||
          !["youtube.com", "youtu.be"].some(
            (host) => url.hostname === host || (host === "youtube.com" && url.hostname.endsWith(`.${host}`)),
          )
        )
          validation.youtube_link = "올바른 유튜브 링크를 입력해 주세요.";
      } catch {
        validation.youtube_link = "https://로 시작하는 유튜브 링크를 입력해 주세요.";
      }
    }
    const lengths = section === "information" ? { description: 1000 } : { direction: 1000 };
    for (const [field, max] of Object.entries(lengths)) {
      if (Array.from(draft[field as "description" | "direction"]).length > max)
        validation[field] = `${max.toLocaleString()}자 이내로 입력해 주세요.`;
    }
    if (Object.keys(validation).length) {
      setErrors(validation);
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>('[data-profile-form] [aria-invalid="true"]')?.focus(),
      );
      return false;
    }
    // 필수값 검사 후에만 변경 없는 편집을 종료한다. 전화번호 포맷 복원도 여기에 포함된다.
    if (!dirty && (section === "operation" || profile.allow_status === "APPROVED")) {
      apply(profile);
      return false;
    }
    setError("");
    setErrors({});
    return true;
  };
  const save = async () => {
    if (!prepareSave() || !profile || !draft || !media) return;
    savingRef.current = true;
    setSaving(true);
    setError("");
    setErrors({});
    ++loadGeneration.current;
    try {
      const body = profilePayload(profile, section, draft, media);
      body.set("revision", profile.revisions[section]);
      const result = await hospitalApi.post<{ hospital: HospitalProfile }>(`/hospital-profile/${section}`, body);
      if (!mounted.current) return;
      if (!result.success) {
        const nextErrors = fieldErrors(result.error.details);
        setErrors(nextErrors);
        if (section === "information" && nextErrors.tel)
          setError("운영 정보에서 대표전화번호를 저장한 뒤 검수를 요청해 주세요.");
        else if (section === "information" && nextErrors.ad_reception_phone_1)
          setError("운영 정보에서 안내 수신 접수 전화번호를 저장한 뒤 검수를 요청해 주세요.");
        else if (!Object.keys(nextErrors).length) setError(result.error.message);
        requestAnimationFrame(() =>
          document.querySelector<HTMLElement>('[data-profile-form] [aria-invalid="true"]')?.focus(),
        );
        return;
      }
      apply(result.data.hospital);
      showAlert({
        variant: "success",
        title: section === "information" ? "요청 완료" : "저장 완료",
        message: section === "information" ? "병의원 정보 검수를 요청했습니다." : "운영 정보를 수정했습니다.",
      });
    } catch (cause) {
      if (mounted.current && !isApiRequestCanceledError(cause))
        setError(cause instanceof Error ? cause.message : "저장하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      savingRef.current = false;
      if (mounted.current) setSaving(false);
    }
  };
  return {
    profile,
    draft,
    media,
    section,
    editing,
    loading,
    saving,
    dirty,
    errors,
    error,
    pendingLeave,
    setDraft,
    setMedia,
    setErrors,
    setError,
    setEditing,
    setPendingLeave,
    changeSection,
    leave,
    cancel,
    load,
    save,
    prepareSave,
    beginEdit,
    cancelRequest,
  };
}
