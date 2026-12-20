'use server';

import { Prisma } from "@prisma/client";
import { signIn, signOut } from '@/src/auth';
import { AuthError } from 'next-auth';
import { credentialsSchema, signUpSchema, type SignInInput } from './schemas';
import { createUser } from "../users/service";

export async function signOutAction() {
  await signOut({ redirectTo: "/sign-in" });
}

export async function signInAction(
  _prevState: SignInInput,
  formData: FormData,
) {
  const parsedInput = credentialsSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsedInput.success) {
    return "Enter valid sign-in details.";
  }

  try {
    await signIn("credentials", {
      email: parsedInput.data.email,
      password: parsedInput.data.password,
      redirectTo: "/dashboard",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case 'CredentialsSignin':
          return 'Invalid credentials.';
        default:
          return 'Something went wrong.';
      }
    }
    console.error("Unexpected credentials sign-in failure", error);
    return "Something went wrong. Please try again.";
  }
}

export async function signUpAction(formData: FormData) {
  const parsedInput = signUpSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsedInput.success) {
    return {
      error:
        parsedInput.error.issues[0]?.message ??
        "Enter valid account details and try again.",
    };
  }

  try {
    await createUser(parsedInput.data);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        error:
          "We could not create an account with those details. If you already have an account, sign in.",
      };
    }
    console.error("Unexpected account creation failure");
    return {
      error: "We could not create your account. Please try again.",
    };
  }

  try {
    await signIn("credentials", {
      email: parsedInput.data.email,
      password: parsedInput.data.password,
      redirectTo: "/dashboard",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        error:
          "Your account was created, but we could not sign you in automatically. Please sign in.",
      };
    }
    console.error("Unexpected automatic sign-in failure after account creation");
    return {
      error:
        "Your account was created, but we could not sign you in automatically. Please sign in.",
    };
  }
}
