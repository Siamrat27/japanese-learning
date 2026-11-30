import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "เข้าสู่ระบบ" };

export default function LoginPage() {
  return (
    <div className="bg-hero grid min-h-[calc(100dvh-4rem)] place-items-center px-4 py-10">
      <Suspense>
        <AuthForm mode="login" />
      </Suspense>
    </div>
  );
}
