"use client";

import { AlertCircle, LoaderCircle, PackageOpen } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { InventoryListing } from "../actions";
import { updateInventory } from "../actions";

type InventoryListProps = {
  listings: InventoryListing[];
};

export function InventoryList({ listings }: InventoryListProps) {
  const [feedback, setFeedback] = useState<
    | { kind: "error"; listingId: string; message: string }
    | { kind: "success"; listingId: string; message: string }
    | null
  >(null);
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  async function handleSubmit(
    listingId: string,
    formData: FormData,
  ) {
    setFeedback(null);
    setSubmittingId(listingId);

    const result = await updateInventory(formData);

    setSubmittingId(null);
    setFeedback({
      kind: result.ok ? "success" : "error",
      listingId,
      message: result.ok ? "Inventory updated." : result.error,
    });
  }

  if (listings.length === 0) {
    return (
      <div className="catalog-state">
        <PackageOpen aria-hidden="true" />
        <h2>No listings to manage</h2>
        <p>Add a product to one of your stores to start managing inventory.</p>
        <Link
          className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          href="/dashboard/products/new"
        >
          Add product
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {listings.map((listing) => (
        <article
          className="grid gap-5 rounded-xl border bg-card p-5 shadow-xs"
          key={listing.id}
        >
          <header>
            <p className="text-sm text-muted-foreground">{listing.storeName}</p>
            <h2 className="text-lg font-semibold">{listing.title}</h2>
            <p className="text-sm text-muted-foreground">
              {listing.variantTitle}
            </p>
          </header>

          {feedback?.listingId === listing.id ? (
            <Alert
              variant={feedback.kind === "error" ? "destructive" : "default"}
              role={feedback.kind === "error" ? "alert" : "status"}
            >
              {feedback.kind === "error" ? (
                <AlertCircle aria-hidden="true" />
              ) : null}
              <AlertDescription>{feedback.message}</AlertDescription>
            </Alert>
          ) : null}

          <form
            className="grid gap-4 md:grid-cols-[minmax(0,10rem)_minmax(0,1fr)_auto]"
            action={(formData) => handleSubmit(listing.id, formData)}
          >
            <input type="hidden" name="listingId" value={listing.id} />
            <div className="grid gap-2">
              <Label htmlFor={`stock-${listing.id}`}>Stock</Label>
              <Input
                id={`stock-${listing.id}`}
                name="stock"
                type="number"
                min={0}
                step={1}
                required
                defaultValue={listing.stock}
              />
            </div>
            <label className="group flex items-center gap-3 self-end pb-2 text-sm font-medium">
              <input
                className="size-4 rounded border-input accent-primary"
                name="isActive"
                type="checkbox"
                value="true"
                defaultChecked={listing.isActive}
              />
              Publicly active
            </label>
            <Button
              className="self-end"
              type="submit"
              disabled={submittingId === listing.id}
            >
              {submittingId === listing.id ? (
                <>
                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                  Saving...
                </>
              ) : (
                "Save"
              )}
            </Button>
          </form>
        </article>
      ))}
    </div>
  );
}
