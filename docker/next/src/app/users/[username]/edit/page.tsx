import { db } from "@/prisma/db";
import EditProfileForm from "./EditProfileForm";
import { currentAccount } from "@/lib/session";
import { redirect } from "next/navigation";
import Footer from '@/components/commons/Footer';
import Header from '@/components/commons/Header';

export default async function EditProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;

  const currentUser = await currentAccount();

  if (!currentUser) {
    redirect("/login");
  }

  if (currentUser.username !== username) {
    redirect(`/users/${currentUser.username}`);
  }

  const user = await db.orm.public.User
    .where({ username })
    .first();

  if (!user) {
    return (
      <div className="flex min-h-dvh flex-col">
        <Header />
        <main className="flex flex-1 flex-col items-center justify-center gap-8 px-4 pt-6">
          <p>User not found</p>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <main className="flex flex-1 flex-col items-center justify-center gap-8 px-4 pt-6">
        <h1 className="text-2xl font-semibold">
          Edit profile
        </h1>

        <EditProfileForm
          id={user.id}
          username={user.username}
          email={user.email}
          displayName={user.displayName}
        />
      </main>
      <Footer />
    </div>
  );
}