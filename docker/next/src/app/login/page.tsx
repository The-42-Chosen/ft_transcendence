import { signIn } from "@/auth";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { db } from "@/prisma/db";
import { currentAccount } from "@/lib/session";
import Link from "next/link";
import Footer from '@/components/commons/Footer';
import Header from '@/components/commons/Header';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const currentUser = await currentAccount();

  if (currentUser) {
    redirect(`/users/${currentUser.username}`);
  }

  const { error } = await searchParams;

  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className="flex flex-1 items-center justify-center px-4 pt-6">
        <form
          action={async (formData) => {
            "use server";

            const email = formData.get("email");

            if (typeof email !== "string") {
              redirect("/login?error=Default");
            }

            const user = await db.orm.public.User
              .where({ email })
              .first();

            if (user) {
              formData.set(
                "redirectTo",
                `/users/${user.username}`
              );
            }

            try {
              await signIn("credentials", formData);
            } catch (error) {
              if (error instanceof AuthError) {
                if (error.type === "CredentialsSignin") {
                  redirect("/login?error=CredentialsSignin");
                }

                redirect("/login?error=Default");
              }

              throw error;
            }
          }}
          className="flex w-full max-w-sm flex-col gap-4"
        >
          <h1 className="text-2xl font-semibold">
            Login
          </h1>

          <div className="flex flex-col gap-1">
            <label htmlFor="email">
              Email
            </label>

            <input
              id="email"
              name="email"
              type="email"
              required
              className="rounded border px-3 py-2"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="password">
              Password
            </label>

            <input
              id="password"
              name="password"
              type="password"
              required
              className="rounded border px-3 py-2"
            />
          </div>

          {error === "CredentialsSignin" && (
            <p className="text-sm text-red-500">
              Invalid email or password
            </p>
          )}

          {error === "Default" && (
            <p className="text-sm text-red-500">
              Something went wrong
            </p>
          )}

          <button
            type="submit"
            className="rounded border px-4 py-2"
          >
            Login
          </button>

          <p className="text-center text-sm text-gray-600">
            Pas encore de compte ?{" "}
            <Link
              href="/register"
              className="font-semibold underline"
            >
              Créer un compte
            </Link>
          </p>

          <Link
            href="/"
            className="text-center rounded border px-4 py-2"
          >
            Retour à l'accueil
          </Link>
        </form>
      </main>
      <Footer />
    </div>
  );
}