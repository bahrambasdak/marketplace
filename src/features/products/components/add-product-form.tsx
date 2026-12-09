"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, ArrowLeft, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { createProduct } from "../actions";
import {
  createProductSchema,
  type CreateProductInput,
} from "../schemas";

type AddProductFormProps = {
  stores: Array<{ id: string; name: string }>;
  categories: Array<{ id: string; name: string }>;
};

export function AddProductForm({
  stores,
  categories,
}: AddProductFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<
    CreateProductInput,
    unknown,
    z.output<typeof createProductSchema>
  >({
    resolver: zodResolver(createProductSchema),
    defaultValues: {
      storeId: stores[0]?.id ?? "",
      categoryId: categories[0]?.id ?? "",
      title: "",
      slug: "",
      description: "",
      variantTitle: "",
      sku: "",
      imageUrl: "",
      imageAltText: "",
      price: "",
      quantity: 0,
      stock: 0,
      isActive: "true",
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
    formData.set("storeId", values.storeId);
    formData.set("categoryId", values.categoryId);
    formData.set("title", values.title);
    formData.set("slug", values.slug);
    formData.set("description", values.description ?? "");
    formData.set("variantTitle", values.variantTitle);
    formData.set("sku", values.sku);
    formData.set("imageUrl", values.imageUrl ?? "");
    formData.set("imageAltText", values.imageAltText ?? "");
    formData.set("price", values.price);
    formData.set("quantity", String(values.quantity));
    formData.set("stock", String(values.stock));
    formData.set("isActive", values.isActive ? "true" : "false");

    const result = await createProduct(formData);
    if (!result.ok) {
      setServerError(result.error);
      return;
    }

    router.push("/products");
    router.refresh();
  });

  if (stores.length === 0 || categories.length === 0) {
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
            Catalog
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Add new product
          </h1>
        </header>
        <Alert>
          <AlertCircle aria-hidden="true" />
          <AlertDescription>
            {stores.length === 0
              ? "You need an owned store before you can add a product."
              : "Create a category before you can add a product."}
          </AlertDescription>
        </Alert>
        {stores.length === 0 ? (
          <Link
            className="mt-4 inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-xs"
            href="/dashboard/stores/new"
          >
            Create a store
          </Link>
        ) : null}
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl">
      <Link
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        href="/dashboard"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to dashboard
      </Link>

      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          Catalog
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Add new product
        </h1>
        <p className="mt-2 text-muted-foreground">
          Create a product, variant, and listing for one of your stores.
        </p>
      </header>

      <form className="grid gap-6" onSubmit={onSubmit} noValidate>
        {serverError ? (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        ) : null}

        <div className="grid gap-6 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="product-store">Store</Label>
            <select
              id="product-store"
              className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
              aria-invalid={Boolean(errors.storeId)}
              {...register("storeId")}
            >
              {stores.map((store) => (
                <option key={store.id} value={store.id}>
                  {store.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="product-category">Category</Label>
            <select
              id="product-category"
              className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
              aria-invalid={Boolean(errors.categoryId)}
              {...register("categoryId")}
            >
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="product-title">Title</Label>
            <Input
              id="product-title"
              required
              maxLength={120}
              aria-invalid={Boolean(errors.title)}
              {...register("title", {
                onChange: (event) => {
                  if (!slug) generateSlug(event.target.value);
                },
              })}
            />
            {errors.title ? (
              <p className="text-sm text-destructive">{errors.title.message}</p>
            ) : null}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="product-slug">Slug</Label>
            <Input
              id="product-slug"
              required
              maxLength={120}
              aria-invalid={Boolean(errors.slug)}
              {...register("slug")}
            />
            {errors.slug ? (
              <p className="text-sm text-destructive">{errors.slug.message}</p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="product-description">Description</Label>
          <textarea
            id="product-description"
            rows={4}
            maxLength={1000}
            className="border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 min-h-28 w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px]"
            aria-invalid={Boolean(errors.description)}
            {...register("description")}
          />
          {errors.description ? (
            <p className="text-sm text-destructive">
              {errors.description.message}
            </p>
          ) : null}
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="variant-title">Variant title</Label>
            <Input
              id="variant-title"
              required
              maxLength={120}
              aria-invalid={Boolean(errors.variantTitle)}
              {...register("variantTitle")}
            />
            {errors.variantTitle ? (
              <p className="text-sm text-destructive">
                {errors.variantTitle.message}
              </p>
            ) : null}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="product-sku">SKU</Label>
            <Input
              id="product-sku"
              required
              maxLength={80}
              aria-invalid={Boolean(errors.sku)}
              {...register("sku")}
            />
            {errors.sku ? (
              <p className="text-sm text-destructive">{errors.sku.message}</p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="image-url">Image URL</Label>
            <Input
              id="image-url"
              type="url"
              maxLength={2048}
              aria-invalid={Boolean(errors.imageUrl)}
              {...register("imageUrl")}
            />
            {errors.imageUrl ? (
              <p className="text-sm text-destructive">
                {errors.imageUrl.message}
              </p>
            ) : null}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="image-alt">Image description</Label>
            <Input
              id="image-alt"
              maxLength={160}
              aria-invalid={Boolean(errors.imageAltText)}
              {...register("imageAltText")}
            />
            {errors.imageAltText ? (
              <p className="text-sm text-destructive">
                {errors.imageAltText.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-3">
          <div className="grid gap-2">
            <Label htmlFor="product-price">Price (IRR)</Label>
            <Input
              id="product-price"
              type="text"
              inputMode="decimal"
              required
              aria-invalid={Boolean(errors.price)}
              {...register("price")}
            />
            {errors.price ? (
              <p className="text-sm text-destructive">{errors.price.message}</p>
            ) : null}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="product-quantity">Quantity</Label>
            <Input
              id="product-quantity"
              type="number"
              min={0}
              required
              aria-invalid={Boolean(errors.quantity)}
              {...register("quantity", { valueAsNumber: true })}
            />
            {errors.quantity ? (
              <p className="text-sm text-destructive">
                {errors.quantity.message}
              </p>
            ) : null}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="product-stock">Stock</Label>
            <Input
              id="product-stock"
              type="number"
              min={0}
              required
              aria-invalid={Boolean(errors.stock)}
              {...register("stock", { valueAsNumber: true })}
            />
            {errors.stock ? (
              <p className="text-sm text-destructive">{errors.stock.message}</p>
            ) : null}
          </div>
        </div>

        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="size-4"
            {...register("isActive", {
              setValueAs: (value) => (value ? "true" : "false"),
            })}
          />
          Make this listing active and visible publicly
        </label>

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
                Creating product...
              </>
            ) : (
              "Create product"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
