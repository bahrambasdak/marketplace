import { SignInForm } from "@/src/features/auth";

export default function SignInPage() {


  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4  px-4 py-8  sm:px-6 lg:px-8">
      <SignInForm></SignInForm>
    </div>
  );
}
