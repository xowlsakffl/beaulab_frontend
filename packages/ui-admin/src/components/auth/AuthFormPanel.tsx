import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "../../icons";

type AuthFormPanelProps = {
  children?: ReactNode;
  title?: string;
  description?: ReactNode;
  loginHref?: string | null;
  onBackToLogin?: () => void;
  backDisabled?: boolean;
};

export function AuthFormPanel({
  children,
  title,
  description,
  loginHref,
  onBackToLogin,
  backDisabled = false,
}: AuthFormPanelProps) {
  const backClassName =
    "mb-8 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-brand-500 disabled:cursor-not-allowed disabled:text-gray-400";
  return (
    <div className="flex w-full min-w-0 flex-1 flex-col">
      <div className="mx-auto my-auto w-full max-w-md">
        {onBackToLogin ? (
          <button type="button" onClick={onBackToLogin} disabled={backDisabled} className={backClassName}>
            <ArrowLeft className="size-4" />
            로그인으로 돌아가기
          </button>
        ) : loginHref ? (
          <Link href={loginHref} className={backClassName}>
            <ArrowLeft className="size-4" />
            로그인으로 돌아가기
          </Link>
        ) : null}
        {title || description ? (
          <div className="mb-5 sm:mb-8">
            {title ? (
              <h1 className="mb-2 text-title-sm font-semibold break-words text-gray-800 sm:text-title-md">{title}</h1>
            ) : null}
            {description ? <p className="text-sm leading-6 break-words text-gray-500">{description}</p> : null}
          </div>
        ) : null}
        {children}
      </div>
    </div>
  );
}
