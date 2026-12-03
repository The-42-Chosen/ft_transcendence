import { db } from "@/prisma/db";
import EditProfileForm from "./EditProfileForm";
import { currentAccount } from "@/lib/session";
import { notFound, redirect } from "next/navigation";
import Footer from "@/components/commons/Footer";
import Header from "@/components/commons/Header";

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
    notFound();
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <EditProfileForm
        id={user.id}
        username={user.username}
        email={user.email}
        displayName={user.displayName}
        bio={user.bio}
      />
      <Footer />
    </div>
  );
}