"use client";

import Link from "next/link";
import Avatar from "@/app/components/User/Avatar";
import FriendButton from "@/app/components/User/FriendButton";
import LogOutButton from "@/app/components/User/LogOutButton";
import OnlineStatus from "@/app/components/User/OnlineStatus";
import { useLanguage } from "@/i18n/LanguageContext";

type UserProfileViewProps = {
	user: {
		id: number;
		username: string;
		displayName: string | null;
		email: string | null;
		avatarUrl: string | null;
	};
	isOwnProfile: boolean;
	isFriend: boolean;
};

export default function UserProfileView({
	user,
	isOwnProfile,
	isFriend,
}: UserProfileViewProps) {
	const { t } = useLanguage();

	return (
		<main className="flex flex-1 items-center justify-center px-4 py-8">
			<div className="w-full max-w-4xl">
				<section className="flex flex-col gap-6 rounded-3xl border-2 border-amber-400 bg-amber-100 p-8 shadow-md sm:min-h-[480px] sm:p-12">
					<div className="flex flex-1 items-center gap-8 sm:gap-10 justify-center">
						<Avatar
							userId={user.id}
							username={user.username}
							avatarUrl={user.avatarUrl}
							size={160}
						/>

						<div className="min-w-0">
							<h1 className="truncate font-agent text-4xl font-bold text-amber-950">
								{user.displayName ?? user.username}
							</h1>

							<p className="truncate text-lg font-medium text-amber-800">
								@{user.username}
							</p>

							<div className="mt-2 text-base">
								<OnlineStatus userId={user.id} />
							</div>

							{user.email && (
								<p className="mt-2 truncate text-base text-amber-900/80">
									{user.email}
								</p>
							)}
						</div>
					</div>

					<div className="flex flex-wrap items-center justify-center gap-4 border-t border-amber-300/70 pt-6">
						{isOwnProfile ? (
							<>
								<Link
									href={`/users/${user.username}/edit`}
									className="rounded-2xl bg-amber-500 px-7 py-3.5 font-agent text-sm font-bold uppercase tracking-wider text-white shadow-sm transition hover:bg-amber-600"
								>
									{t.profile.editProfile}
								</Link>
								<LogOutButton />
							</>
						) : (
							<FriendButton
								profileUserId={user.id}
								isFriend={isFriend}
							/>
						)}
					</div>
				</section>

				<Link
					href="/"
					className="mt-5 block w-full text-center font-agent text-base text-(--color-text-secondary) transition-colors hover:text-(--color-text-primary)"
				>
					{t.auth.backHome}
				</Link>
			</div>
		</main>
	);
}