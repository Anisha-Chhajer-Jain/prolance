import AccountSettings from "@/components/settings/AccountSettings";
import { getSessionUser } from "@/lib/auth";

export default async function SettingsPage() {
  const user = await getSessionUser();
  return <AccountSettings name={user.name} email={user.email} />;
}
