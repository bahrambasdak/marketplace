import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { auth } from "@/src/auth";
import { AddStoreForm } from "@/src/features/stores/components/add-store-form";

export const metadata: Metadata = {
  title: "Add store | Marketplace",
};

export default async function NewStorePage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/sign-in");
  }

  return <AddStoreForm />;
}
