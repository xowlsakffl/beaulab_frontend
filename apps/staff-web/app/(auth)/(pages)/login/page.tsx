import { safeLoginPath } from "@/lib/common/navigation/safe-login-path";
import LoginPageClient from "./LoginPageClient";

type LoginPageProps = {
  searchParams: Promise<{
    next?: string;
  }>;
};

export default async function SignInPage({ searchParams }: LoginPageProps) {
  const resolvedSearchParams = await searchParams;
  const nextPath = safeLoginPath(resolvedSearchParams.next);

  return <LoginPageClient nextPath={nextPath} />;
}
