import { notFound, redirect } from "next/navigation";
import PresenceHeartbeat from "@/app/components/User/PresenceHeartbeat";
import Footer from "@/components/commons/Footer";
import Header from "@/components/commons/Header";
import { currentAccount } from "@/lib/session";
import { db } from "@/prisma/db";
import UserProfileView from "./UserProfileView";

export const dynamic = "force-dynamic";

export default async function UserPage({
	params,
}: {
	params: Promise<{ username: string }>;
}) {
	const { username } = await params;

	const user = await db.orm.public.User.where({ username }).first();

	if (!user) {
		notFound();
	}

	const currentUser = await currentAccount();

	if (!currentUser) {
		redirect("/login");
	}

	const currentUserId = currentUser.id;
	const isOwnProfile = currentUserId === user.id;

	let isFriend = false;

	if (!isOwnProfile) {
		const asUser = await db.orm.public.Friendship.where({
			userId: currentUserId,
			friendId: user.id,
		}).first();

		const asFriend = await db.orm.public.Friendship.where({
			userId: user.id,
			friendId: currentUserId,
		}).first();

		isFriend = Boolean(asUser || asFriend);
	}

	return (
		<div className="flex min-h-dvh flex-col">
			<Header />
			<PresenceHeartbeat userId={currentUserId} />
			<UserProfileView
				user={{
					id: user.id,
					username: user.username,
					displayName: user.displayName,
					email: isOwnProfile ? user.email : null,
					avatarUrl: user.avatarUrl,
				}}
				isOwnProfile={isOwnProfile}
				isFriend={isFriend}
			/>
			<Footer />
		</div>
	);
}