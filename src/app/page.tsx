import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function HomePage() {
  const user = await getSessionUser();
  // Logged in → go to dashboard; not logged in → go to login
  if (user) redirect("/dashboard");
  else redirect("/login");
}
