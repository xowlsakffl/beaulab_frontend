"use client";

import React from "react";
import { createPortal } from "react-dom";
import {
  Button,
  FormCheckbox,
  HelpPopover,
  InputField,
  Label,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalPanel,
  ModalTitle,
  Switch,
} from "@beaulab/ui-admin";
import { api } from "@/lib/common/api";
import { ActionErrorBanner } from "@/components/common/ActionErrorBanner";
import {
  compareVersions,
  developerError,
  platformNames,
  validationErrors,
  versionPattern,
  type VersionPolicy,
  type VersionHistory,
} from "@/lib/developer-settings/versions";

export default function VersionPolicyDialog({
  policy,
  restore,
  onClose,
  onSaved,
}: {
  policy: VersionPolicy;
  restore?: VersionHistory;
  onClose: () => void;
  onSaved: () => void;
}) {
  const initial = restore?.after ?? policy;
  const [draft, setDraft] = React.useState({
    latest_version: initial.latest_version ?? "",
    minimum_version: initial.minimum_version ?? "",
    force_update: initial.force_update,
    store_url: initial.store_url ?? "",
    message: initial.message ?? "",
  });
  const [reason, setReason] = React.useState(restore ? `이전 설정 복구 (이력 #${restore.id})` : "");
  const [installedVersion, setInstalledVersion] = React.useState("");
  const [confirmed, setConfirmed] = React.useState(false);
  const [step, setStep] = React.useState<"edit" | "confirm">("edit");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const pending = React.useRef(false);
  const stricter =
    draft.force_update &&
    (!policy.force_update || compareVersions(draft.minimum_version, policy.minimum_version || "0.0.0") > 0);
  function patch<K extends keyof typeof draft>(key: K, value: (typeof draft)[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
    setConfirmed(false);
  }
  function validate() {
    const result: Record<string, string> = {};
    if (!versionPattern.test(draft.latest_version)) result.latest_version = "버전은 1.2.3 형식으로 입력해 주세요.";
    if ((draft.force_update || draft.minimum_version) && !versionPattern.test(draft.minimum_version))
      result.minimum_version = "버전은 1.2.3 형식으로 입력해 주세요.";
    if (
      !result.latest_version &&
      !result.minimum_version &&
      draft.minimum_version &&
      compareVersions(draft.minimum_version, draft.latest_version) > 0
    )
      result.minimum_version = "최소 허용 버전은 최신 배포 버전 이하여야 합니다.";
    try {
      const url = new URL(draft.store_url);
      if (
        url.protocol !== "https:" ||
        url.hostname !== (policy.platform === "ios" ? "apps.apple.com" : "play.google.com") ||
        url.username ||
        url.password ||
        url.port
      )
        throw new Error();
    } catch {
      result.store_url = "해당 플랫폼의 공식 스토어 HTTPS 링크를 입력해 주세요.";
    }
    setErrors(result);
    return Object.keys(result).length === 0;
  }
  async function save() {
    if (pending.current) return;
    const result: Record<string, string> = {};
    if (!reason.trim()) result.reason = "변경 사유를 입력해 주세요.";
    if (stricter && !confirmed) result.release_confirmed = "스토어 배포 완료를 확인해 주세요.";
    setErrors(result);
    if (Object.keys(result).length) return;
    pending.current = true;
    setSaving(true);
    setError(null);
    try {
      const response = await api.put(`/app-versions/${policy.platform}`, {
        ...draft,
        minimum_version: draft.minimum_version || null,
        revision: policy.revision,
        reason: reason.trim(),
        release_confirmed: confirmed,
      });
      if (!response.success) {
        const fields = validationErrors(response.error.details);
        setErrors(fields);
        if (["latest_version", "minimum_version", "store_url", "message", "force_update"].some((key) => fields[key]))
          setStep("edit");
        setError(fields.revision || (Object.keys(fields).length ? null : response.error.message));
        return;
      }
      onSaved();
    } catch (failure) {
      setError(developerError(failure));
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }
  const ready =
    versionPattern.test(draft.latest_version) &&
    (!(draft.force_update || draft.minimum_version) || versionPattern.test(draft.minimum_version)) &&
    (!draft.minimum_version || compareVersions(draft.minimum_version, draft.latest_version) <= 0);
  const installedValid = versionPattern.test(installedVersion);
  const decision =
    ready && installedValid
      ? draft.force_update && compareVersions(installedVersion, draft.minimum_version) < 0
        ? "필수 업데이트"
        : compareVersions(installedVersion, draft.latest_version) < 0
          ? "업데이트 권장"
          : "정상 이용"
      : null;
  const preview = (
    <div className="space-y-1 rounded-md bg-gray-50 px-3 py-3 text-xs leading-5 text-gray-600">
      {draft.force_update && (
        <p>
          <span className="font-medium text-brand-600">필수 업데이트</span> · {draft.minimum_version} 미만
        </p>
      )}
      {(!draft.force_update || compareVersions(draft.minimum_version, draft.latest_version) < 0) && (
        <p>
          업데이트 권장 · {draft.force_update ? `${draft.minimum_version} 이상 ~ ` : ""}
          {draft.latest_version} 미만
        </p>
      )}
      <p>정상 이용 · {draft.latest_version} 이상</p>
    </div>
  );
  return createPortal(
    <Modal
      isOpen
      onClose={() => {
        if (!pending.current) onClose();
      }}
      className="max-w-xl"
      showCloseButton={false}
    >
      <ModalPanel>
        <ModalHeader>
          <ModalTitle>
            {platformNames[policy.platform]}{" "}
            {step === "edit" ? (restore ? "이전 설정 복구" : "버전 수정") : "설정 적용 확인"}
          </ModalTitle>
        </ModalHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (step === "edit") {
              if (validate()) {
                setStep("confirm");
                setError(null);
              }
            } else void save();
          }}
        >
          <ModalBody>
            <ActionErrorBanner message={error} />
            {step === "edit" ? (
              <>
                <div className="flex items-center justify-between gap-4">
                  <Label className="mb-0">강제 업데이트</Label>
                  <Switch
                    ariaLabel="강제 업데이트"
                    checked={draft.force_update}
                    onChange={(value) => patch("force_update", value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="latest-version">최신 배포 버전</Label>
                    <InputField
                      id="latest-version"
                      value={draft.latest_version}
                      placeholder="1.0.0"
                      maxLength={32}
                      onChange={(e) => patch("latest_version", e.target.value)}
                      error={!!errors.latest_version}
                      hint={errors.latest_version}
                    />
                  </div>
                  <div>
                    <div className="mb-1.5 flex h-4 items-center gap-1">
                      <Label htmlFor="minimum-version" className="mb-0">
                        최소 허용 버전
                      </Label>
                      <HelpPopover label="최소 허용 버전 안내">
                        강제 업데이트를 켜면 이 버전 미만의 앱은 이용할 수 없습니다. 끄면 적용되지 않습니다.
                      </HelpPopover>
                    </div>
                    <InputField
                      id="minimum-version"
                      value={draft.minimum_version}
                      placeholder="1.0.0"
                      maxLength={32}
                      onChange={(e) => patch("minimum_version", e.target.value)}
                      error={!!errors.minimum_version}
                      hint={errors.minimum_version}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="store-url">스토어 링크</Label>
                  <InputField
                    id="store-url"
                    value={draft.store_url}
                    maxLength={500}
                    placeholder={
                      policy.platform === "ios"
                        ? "https://apps.apple.com/..."
                        : "https://play.google.com/store/apps/details?id=..."
                    }
                    onChange={(e) => patch("store_url", e.target.value)}
                    error={!!errors.store_url}
                    hint={errors.store_url}
                  />
                </div>
                <div>
                  <Label htmlFor="update-message">업데이트 안내</Label>
                  <InputField
                    id="update-message"
                    value={draft.message}
                    maxLength={500}
                    placeholder="새로운 버전으로 업데이트해 주세요."
                    onChange={(e) => patch("message", e.target.value)}
                    error={!!errors.message}
                    hint={errors.message}
                  />
                </div>
                {ready && preview}
                <div>
                  <Label htmlFor="installed-version">적용 미리보기</Label>
                  <div className="flex items-center gap-3">
                    <InputField
                      id="installed-version"
                      value={installedVersion}
                      placeholder="설치 버전 입력"
                      maxLength={32}
                      onChange={(e) => setInstalledVersion(e.target.value)}
                      error={!!installedVersion && !installedValid}
                      hint={installedVersion && !installedValid ? "1.2.3 형식으로 입력해 주세요." : undefined}
                      className="w-40"
                    />
                    <span role="status" className="text-xs font-medium text-brand-600">
                      {decision}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <>
                {preview}
                {stricter && (
                  <div className="space-y-3">
                    <p className="text-sm leading-6 text-gray-700">
                      {platformNames[policy.platform]} {draft.minimum_version} 미만 사용자는 업데이트 전까지 앱을 이용할
                      수 없습니다.
                    </p>
                    <FormCheckbox
                      size="sm"
                      checked={confirmed}
                      onChange={setConfirmed}
                      disabled={saving}
                      label="대상 사용자가 스토어에서 업데이트할 수 있는지 확인했습니다."
                      labelClassName="text-xs leading-5 text-gray-700"
                    />
                    {errors.release_confirmed && (
                      <p role="alert" className="text-xs text-error-500">
                        {errors.release_confirmed}
                      </p>
                    )}
                  </div>
                )}
                <div>
                  <Label htmlFor="version-reason">변경 사유</Label>
                  <InputField
                    id="version-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="변경 사유 입력"
                    maxLength={300}
                    disabled={saving}
                    error={!!errors.reason}
                    hint={errors.reason}
                  />
                </div>
              </>
            )}
          </ModalBody>
          <ModalFooter>
            <Button
              type="button"
              variant="outline"
              size="filter"
              disabled={saving}
              onClick={() => (step === "confirm" ? setStep("edit") : onClose())}
            >
              {step === "confirm" ? "이전" : "취소"}
            </Button>
            <Button type="submit" variant="brand" size="filter" disabled={saving}>
              {saving ? "저장 중" : step === "edit" ? "저장" : "적용"}
            </Button>
          </ModalFooter>
        </form>
      </ModalPanel>
    </Modal>,
    document.body,
  );
}
