import Avatar from "@/app/components/User/Avatar";

type ProfileProps = {
  userId: number;
  username: string;
  displayName?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
};

export default function Profile({
  userId,
  username,
  displayName,
  email,
  avatarUrl,
}: ProfileProps) {
  return (
    <section className="w-full max-w-md rounded-3xl border-2 border-amber-400 bg-amber-100 p-6 text-left shadow-md">
      <div className="flex items-center gap-4">
        <Avatar
          userId={userId}
          username={username}
          avatarUrl={avatarUrl}
          size={80}
        />

        <div className="min-w-0 flex-1">
          <h2 className="truncate font-agent text-2xl font-bold text-amber-950">
            {displayName ?? username}
          </h2>

          <p className="truncate text-sm font-medium text-amber-800">
            @{username}
          </p>

          {email && (
            <p className="mt-1 truncate text-sm text-amber-900/80">
              {email}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}