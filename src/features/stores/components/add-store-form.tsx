"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowLeft, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { createStore } from "../actions";
import { createStoreSchema, type CreateStoreInput } from "../schemas";

export function AddStoreForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateStoreInput>({
    resolver: zodResolver(createStoreSchema),
    defaultValues: {
      name: "",
      slug: "",
      description: "",
    },
  });

  const slug = watch("slug");

  function generateSlug(value: string) {
    setValue(
      "slug",
      value
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, ""),
    );
  }

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    const formData = new FormData();
    formData.set("name", values.name);
    formData.set("slug", values.slug);
    formData.set("description", values.description ?? "");

    const result = await createStore(formData);
    if (!result.ok) {
      setServerError(result.error);
      return;
    }

    router.push("/dashboard/products/new");
    router.refresh();
  });

  return (
    <div className="mx-auto w-full max-w-2xl">
      <Link
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        href="/dashboard"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to dashboard
      </Link>

      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          Workspace
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Add new store
        </h1>
        <p className="mt-2 text-muted-foreground">
          Create a store to start adding products.
        </p>
      </header>

      <form className="grid gap-6" onSubmit={onSubmit} noValidate>
        {serverError ? (
          <Alert variant="destructive" role="alert">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        ) : null}

        <div className="grid gap-2">
          <Label htmlFor="store-name">Store name</Label>
          <Input
            id="store-name"
            type="text"
            required
            maxLength={120}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "store-name-error" : undefined}
            {...register("name", {
              onChange: (event) => {
                if (!slug) {
                  generateSlug(event.target.value);
                }
              },
            })}
          />
          {errors.name ? (
            <p id="store-name-error" className="text-sm text-destructive">
              {errors.name.message}
            </p>
          ) : null}
        </div>

        <div className="grid gap-2">
          <Label htmlFor="store-slug">Store slug</Label>
          <Input
            id="store-slug"
            type="text"
            required
            maxLength={120}
            aria-invalid={Boolean(errors.slug)}
            aria-describedby={
              errors.slug ? "store-slug-error" : "store-slug-help"
            }
            {...register("slug")}
          />
          <p id="store-slug-help" className="text-xs text-muted-foreground">
            Use a unique identifier with lowercase letters, numbers, and
            hyphens. If the generated value is empty, enter a Latin slug.
          </p>
          {errors.slug ? (
            <p id="store-slug-error" className="text-sm text-destructive">
              {errors.slug.message}
            </p>
          ) : null}
        </div>

        <div className="grid gap-2">
          <Label htmlFor="store-description">Description</Label>
          <textarea
            id="store-description"
            rows={5}
            maxLength={1000}
            className="border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 min-h-32 w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px]"
            aria-invalid={Boolean(errors.description)}
            aria-describedby={
              errors.description
                ? "store-description-error"
                : "store-description-help"
            }
            {...register("description")}
          />
          <p
            id="store-description-help"
            className="text-xs text-muted-foreground"
          >
            Optional. Up to 1000 characters.
          </p>
          {errors.description ? (
            <p
              id="store-description-error"
              className="text-sm text-destructive"
            >
              {errors.description.message}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link
            className="inline-flex h-9 items-center justify-center rounded-md border bg-background px-4 py-2 text-sm font-medium shadow-xs hover:bg-accent hover:text-accent-foreground"
            href="/dashboard"
          >
            Cancel
          </Link>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <LoaderCircle className="animate-spin" aria-hidden="true" />
                Creating store...
              </>
            ) : (
              "Create store"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
