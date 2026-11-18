import { redirect } from "next/navigation";
import AccountSettings from "@/components/settings/AccountSettings";
import { getSessionUser } from "@/lib/auth";

export default async function SettingsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return <AccountSettings name={user.name} email={user.email} />;
}
