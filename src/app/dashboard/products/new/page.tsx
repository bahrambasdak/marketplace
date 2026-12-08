import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { auth } from "@/src/auth";
import { AddProductForm } from "@/src/features/products/components/add-product-form";
import { getProductFormChoices } from "@/src/features/products/actions";

export const metadata: Metadata = {
  title: "Add product | Marketplace",
};

export default async function NewProductPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/sign-in");
  }

  const choices = await getProductFormChoices();
  if (!choices.ok) {
    redirect("/sign-in");
  }

  return (
    <AddProductForm
      stores={choices.stores}
      categories={choices.categories}
    />
  );
}
