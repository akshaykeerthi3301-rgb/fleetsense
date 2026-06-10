import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { headers } from "next/headers";

export default async function Home() {
  const headersList = await headers();
  const host = headersList.get("host") ?? "";

  // Localhost = admin device, go straight to dashboard
  if (host.startsWith("localhost") || host.startsWith("127.0.0.1")) {
    redirect("/dashboard");
  }

  const { userId } = await auth();
  redirect(userId ? "/dashboard" : "/sign-in");
}
