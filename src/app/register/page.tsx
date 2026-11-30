import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "สมัครสมาชิก" };

export default function RegisterPage() {
  return (
    <div className="bg-hero grid min-h-[calc(100dvh-4rem)] place-items-center px-4 py-10">
      <Suspense>
        <AuthForm mode="register" />
      </Suspense>
    </div>
  );
}
