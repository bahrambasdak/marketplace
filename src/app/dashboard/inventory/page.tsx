import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { auth } from "@/src/auth";
import { getOwnedInventoryListings } from "@/src/features/inventory/actions";
import { InventoryList } from "@/src/features/inventory/components/inventory-list";

export const metadata: Metadata = {
  title: "Inventory | Marketplace",
};

export default async function InventoryPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/sign-in");
  }

  const result = await getOwnedInventoryListings();

  if (!result.ok) {
    return (
      <section className="mx-auto w-full max-w-4xl space-y-4">
        <h1 className="text-3xl font-semibold tracking-tight">Inventory</h1>
        <div className="catalog-state catalog-state-error" role="alert">
          <h2>Inventory could not be loaded</h2>
          <p>{result.error}</p>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-4xl space-y-6">
      <Link
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        href="/dashboard"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to dashboard
      </Link>

      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          Workspace
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Inventory
        </h1>
        <p className="mt-2 text-muted-foreground">
          Update stock and public availability for listings in your stores.
        </p>
      </header>

      <InventoryList listings={result.listings} />
    </section>
  );
}
