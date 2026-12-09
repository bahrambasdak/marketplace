"use server";

import "server-only";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";

import { auth } from "@/src/auth";
import { prisma } from "@/src/lib/prisma";
import { createStoreSchema } from "./schemas";

export async function createStore(formData: FormData) {
  const session = await auth();
  if (!session?.user?.email) {
    return { ok: false as const, error: "Authentication is required." };
  }

  const parsedInput = createStoreSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    description: formData.get("description"),
  });

  if (!parsedInput.success) {
    return {
      ok: false as const,
      error:
        parsedInput.error.issues[0]?.message ?? "Enter valid store details.",
    };
  }

  let slug: string;
  try {
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true },
    });

    if (!user) {
      return { ok: false as const, error: "Authentication is required." };
    }

    const store = await prisma.store.create({
      data: {
        ...parsedInput.data,
        ownerId: user.id,
      },
      select: { slug: true },
    });
    slug = store.slug;
  } catch (error) {
    const target =
      error instanceof Prisma.PrismaClientKnownRequestError
        ? error.meta?.target
        : undefined;
    const isSlugConflict = Array.isArray(target)
      ? target.includes("slug")
      : typeof target === "string" && target.includes("slug");

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002" &&
      isSlugConflict
    ) {
      return {
        ok: false as const,
        error: "A store with this slug already exists. Choose another slug.",
      };
    }

    console.error("Failed to create store", error);
    return {
      ok: false as const,
      error: "The store could not be created. Please try again.",
    };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/products/new");

  return { ok: true as const, slug };
}
