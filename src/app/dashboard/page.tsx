import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/auth/sign-in?callbackUrl=%2Fdashboard");
  }

  return (
    <div className="container py-12 md:py-20">
      <h1 className="text-3xl font-bold tracking-tight">Your dashboard</h1>
      <p className="mt-3 text-muted-foreground">
        Signed in as{" "}
        <span className="font-medium text-foreground">
          {session.user.email}
        </span>
        . Progress tracking arrives in a later story.
      </p>
    </div>
  );
}
