import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { Logo } from "@/components/Logo";
import { hasPassword, isAdmin } from "@/lib/admin/auth";

export default async function LoginPage() {
  if (await isAdmin()) redirect("/admin");
  return (
    <main className="grid min-h-screen place-items-center bg-ink p-4">
      <div className="w-full max-w-[380px] bg-white p-8">
        <Logo size={64} />
        <h1 className="mt-4 mb-5 font-display text-[2rem] leading-none font-normal text-ink">INVENTORY ADMIN</h1>
        {hasPassword() ? (
          <LoginForm />
        ) : (
          <p>
            No admin password is set up yet. Run <code>npm run admin:password</code> and save the line it prints in this
            site's environment settings.
          </p>
        )}
      </div>
    </main>
  );
}
