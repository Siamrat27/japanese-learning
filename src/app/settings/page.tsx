import { requireUser } from "@/lib/auth";
import { SettingsForm } from "./settings-form";

export const metadata = { title: "ตั้งค่า" };

export default async function SettingsPage() {
  const { profile } = await requireUser("/settings");
  return (
    <div className="container-x max-w-2xl py-10">
      <h1 className="mb-6 text-3xl font-extrabold">ตั้งค่า</h1>
      <SettingsForm profile={profile} />
    </div>
  );
}
