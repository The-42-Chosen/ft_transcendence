import { db } from "@/prisma/db";
import { currentAccount } from "@/lib/session";
import { redirect } from "next/navigation";
import Footer from "@/components/commons/Footer";
import Header from "@/components/commons/Header";
import PresenceHeartbeat from "@/app/components/User/PresenceHeartbeat";
import FriendsView from "./FriendsView";
import type { FriendItem } from "./types";

export const dynamic = "force-dynamic";

export default async function FriendsPage() {
	const currentUser = await currentAccount();

	if (!currentUser) {
		redirect("/login");
	}

	const friendshipsAsUser = await db.orm.public.Friendship
		.where({ userId: currentUser.id })
		.all();

	const friendshipsAsFriend = await db.orm.public.Friendship
		.where({ friendId: currentUser.id })
		.all();

	const friendIds = [
		...friendshipsAsUser.map((f) => f.friendId),
		...friendshipsAsFriend.map((f) => f.userId),
	];

	const rawFriends = await Promise.all(
		friendIds.map((friendId) =>
			db.orm.public.User.where({ id: friendId }).first()
		)
	);

	const friends: FriendItem[] = rawFriends
		.filter((friend): friend is NonNullable<typeof friend> => friend !== null)
		.map((friend) => ({
			id: friend.id,
			username: friend.username,
			displayName: friend.displayName,
			bio: friend.bio,
			avatarUrl: friend.avatarUrl,
		}));

	return (
		<div className="flex min-h-dvh flex-col">
			<Header />
			<PresenceHeartbeat userId={currentUser.id} />
			<FriendsView friends={friends} />
			<Footer />
		</div>
	);
}