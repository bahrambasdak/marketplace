import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { auth } from "@/src/auth";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/src/features/auth/actions";
import Link from "next/link";
import { PackageSearch, Plus } from "lucide-react";

export const metadata: Metadata = {
  title: "Dashboard | Marketplace",
};

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/sign-in");
  }

  return (
    <section className="mx-auto w-full max-w-4xl space-y-3">
      <p className="text-sm font-medium text-primary">Your account</p>
      <h1 className="text-3xl font-semibold tracking-tight">
        Welcome, {session.user.name ?? "there"}.
      </h1>
      <p className="text-muted-foreground">
        You are signed in and ready to continue.
      </p>
      <div className="flex flex-wrap gap-3 pt-2">
        <Link
          className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-xs"
          href="/dashboard/products/new"
        >
          <Plus className="size-4" aria-hidden="true" />
          Add new product
        </Link>
        <Link
          className="inline-flex h-9 items-center justify-center gap-2 rounded-md border bg-background px-4 py-2 text-sm font-medium shadow-xs"
          href="/dashboard/stores/new"
        >
          <Plus className="size-4" aria-hidden="true" />
          Add new store
        </Link>
        <Link
          className="inline-flex h-9 items-center justify-center rounded-md border bg-background px-4 py-2 text-sm font-medium shadow-xs"
          href="/dashboard/categories"
        >
          Manage categories
        </Link>
        <Link
          className="inline-flex h-9 items-center justify-center gap-2 rounded-md border bg-background px-4 py-2 text-sm font-medium shadow-xs"
          href="/dashboard/inventory"
        >
          <PackageSearch className="size-4" aria-hidden="true" />
          Manage inventory
        </Link>
        <form action={signOutAction}>
          <Button type="submit" variant="outline">
            Sign out
          </Button>
        </form>
      </div>
    </section>
  );
}
