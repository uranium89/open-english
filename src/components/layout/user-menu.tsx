"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function UserMenu({ variant = "desktop" }: { variant?: "desktop" | "mobile" }) {
  const { data: session, status } = useSession();
  const [signingOut, setSigningOut] = useState(false);

  const isMobile = variant === "mobile";
  const wrapperClass = cn(
    "flex gap-2",
    isMobile ? "flex-col items-stretch" : "items-center",
  );

  if (status === "loading") {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "inline-block h-11 w-24 animate-pulse rounded-md bg-muted",
          isMobile && "w-full",
        )}
      />
    );
  }

  if (!session?.user) {
    return (
      <div className={wrapperClass}>
        <Button asChild variant="ghost" className={isMobile ? "justify-start" : ""}>
          <Link href="/auth/sign-in">Log in</Link>
        </Button>
        <Button asChild className={isMobile ? "justify-center" : ""}>
          <Link href="/auth/sign-up">Sign up</Link>
        </Button>
      </div>
    );
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut({ callbackUrl: "/" });
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className={wrapperClass}>
      <span
        className={cn(
          "max-w-[14rem] truncate text-sm text-muted-foreground",
          isMobile && "px-3 py-2",
        )}
        title={session.user.email ?? undefined}
      >
        {session.user.name || session.user.email}
      </span>
      <Button
        variant="outline"
        onClick={handleSignOut}
        disabled={signingOut}
        className={isMobile ? "justify-center" : ""}
      >
        {signingOut ? "Signing out…" : "Log out"}
      </Button>
    </div>
  );
}
