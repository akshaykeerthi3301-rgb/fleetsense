import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { headers } from "next/headers";

export default async function Home() {
  const headersList = await headers();
  const host = headersList.get("host") ?? "";

  // Localhost = admin device, or no Clerk configured (demo/pilot) → dashboard.
  const clerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
  if (host.startsWith("localhost") || host.startsWith("127.0.0.1") || !clerkConfigured) {
    redirect("/dashboard");
  }

  const { userId } = await auth();
  redirect(userId ? "/dashboard" : "/sign-in");
}
