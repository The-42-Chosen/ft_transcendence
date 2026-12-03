"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import GameModal from "@/components/reusables/GameModal";
import AuthCard from "@/components/reusables/AuthCard";
import AuthInput from "@/components/reusables/AuthInput";
import Button from "@/components/reusables/Button";
import { useLanguage } from "@/i18n/LanguageContext";
import { DISPLAY_NAME_MAX, EMAIL_MAX, USERNAME_MAX, USERNAME_MIN, USERNAME_PATTERN } from "@/lib/username";
import { AVATAR_MAX_BYTES, AVATAR_TYPES } from "@/lib/avatar";

const MAX_BIO_LENGTH = 200;

type EditProfileFormProps = {
  id: number;
  username: string;
  email: string;
  displayName: string | null;
  bio: string | null;
};

export default function EditProfileForm({
  id,
  username: initialUsername,
  email: initialEmail,
  displayName: initialDisplayName,
  bio: initialBio,
}: EditProfileFormProps) {
  const router = useRouter();
  const { t } = useLanguage();

  const [username, setUsername] = useState(initialUsername);
  const [email, setEmail] = useState(initialEmail);
  const [displayName, setDisplayName] = useState(
    initialDisplayName ?? ""
  );
  const [bio, setBio] = useState(initialBio ?? "");

  const [avatar, setAvatar] = useState<File | null>(null);
  const [savedUsername, setSavedUsername] = useState(initialUsername);

  const emailChanged =
    email.trim().toLowerCase() !== initialEmail.toLowerCase();

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [showReconnectModal, setShowReconnectModal] =
    useState(false);

  function fail(message: string) {
    setError(message);
    setLoading(false);

    return null;
  }

  function patchProfile(fields: Record<string, string | null>) {
    return fetch(`/api/users/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(fields),
    });
  }

  function chooseAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;

    setError(null);

    if (file && !AVATAR_TYPES.includes(file.type)) {
      event.target.value = "";
      setAvatar(null);
      setError(t.editProfile.errorAvatarInvalid);
      return;
    }

    if (file && file.size > AVATAR_MAX_BYTES) {
      event.target.value = "";
      setAvatar(null);
      setError(t.editProfile.errorAvatarSize);
      return;
    }

    setAvatar(file);
  }

  async function updateProfile() {
    setError(null);
    setLoading(true);

    try {
      const profileResponse = await patchProfile({
        username,
        displayName: displayName || null,
        bio: bio.trim() || null,
      });

      if (!profileResponse.ok) {
        return fail(
          profileResponse.status === 409
            ? t.editProfile.errorUsernameTaken
            : t.editProfile.errorUpdate
        );
      }

      const updatedUser = await profileResponse.json();

      setSavedUsername(updatedUser.username);

      if (avatar) {
        const formData = new FormData();

        formData.append("avatar", avatar);

        const avatarResponse = await fetch(
          `/api/users/${id}/avatar`,
          {
            method: "POST",
            body: formData,
          }
        );

        if (!avatarResponse.ok) {
          return fail(
            avatarResponse.status === 400
              ? t.editProfile.errorAvatarInvalid
              : t.editProfile.errorAvatar
          );
        }
      }

      if (emailChanged) {
        const emailResponse = await patchProfile({ email });

        if (!emailResponse.ok) {
          return fail(
            emailResponse.status === 409
              ? t.editProfile.errorEmailTaken
              : t.editProfile.errorUpdate
          );
        }
      }

      setLoading(false);

      return updatedUser;
    } catch (error) {
      console.error(error);

      return fail(t.editProfile.errorGeneric);
    }
  }

  async function handleReconnectChoice(choice: string) {
    if (choice === t.editProfile.reconnectCancel) {
      setEmail(initialEmail);
      setShowReconnectModal(false);
      return;
    }

    if (choice === t.editProfile.reconnectConfirm) {
      setShowReconnectModal(false);

      const updatedUser = await updateProfile();

      if (!updatedUser) {
        return;
      }

      await signOut({
        redirect: false,
      });

      window.location.href = "/login";
    }
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError(null);

    if (emailChanged) {
      setShowReconnectModal(true);
      return;
    }

    const updatedUser = await updateProfile();

    if (!updatedUser) {
      return;
    }

    router.push(`/users/${updatedUser.username}`);
    router.refresh();
  }

  return (
    <>
      <AuthCard
        title={t.editProfile.title}
        footerText=""
        footerLinkText={t.editProfile.backToProfile}
        footerHref={`/users/${savedUsername}`}
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <AuthInput
            id="username"
            label={t.editProfile.username}
            type="text"
            value={username}
            required
            minLength={USERNAME_MIN}
            maxLength={USERNAME_MAX}
            pattern={USERNAME_PATTERN}
            title={t.auth.usernameRule}
            autoComplete="username"
            onChange={(event) => setUsername(event.target.value)}
          />

          <AuthInput
            id="email"
            label={t.editProfile.email}
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            maxLength={EMAIL_MAX}
            autoComplete="email"
          />

          <AuthInput
            id="displayName"
            label={t.editProfile.displayName}
            type="text"
            value={displayName}
            maxLength={DISPLAY_NAME_MAX}
            onChange={(event) => setDisplayName(event.target.value)}
          />
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="bio"
              className="font-agent text-sm uppercase tracking-widest text-amber-800"
            >
              {t.editProfile.bio}
            </label>

            <textarea
              id="bio"
              rows={4}
              maxLength={MAX_BIO_LENGTH}
              value={bio}
              placeholder={t.editProfile.bioPlaceholder}
              onChange={(event) => setBio(event.target.value)}
              className="w-full resize-none rounded-2xl border-2 border-dashed border-amber-400 bg-white/70 px-4 py-3 font-sans text-sm text-amber-900 placeholder:text-amber-800/40 outline-none transition focus:border-solid focus:border-amber-600 focus:bg-white"
            />

            <span className="self-end font-agent text-xs text-amber-800/70">
              {bio.length}/{MAX_BIO_LENGTH}
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="avatar"
              className="font-agent text-sm uppercase tracking-widest text-amber-800"
            >
              {t.editProfile.avatar}
            </label>

            <input
              id="avatar"
              type="file"
              accept={AVATAR_TYPES.join(",")}
              onChange={chooseAvatar}
              className="w-full cursor-pointer rounded-2xl border-2 border-dashed border-amber-400 bg-white/70 px-4 py-3 font-sans text-sm text-amber-900 outline-none transition file:mr-4 file:cursor-pointer file:rounded-xl file:border-0 file:bg-amber-500 file:px-4 file:py-2 file:font-agent file:text-xs file:uppercase file:tracking-wider file:text-white hover:file:bg-amber-600 focus:border-solid focus:border-amber-600 focus:bg-white"
            />

            {avatar && (
              <p className="font-agent text-xs text-amber-800/80">
                {t.editProfile.selectedFile} {avatar.name}
              </p>
            )}
          </div>

          {error && (
            <p
              role="alert"
              className="text-center font-agent text-xs text-(--color-brand-red)"
            >
              {error}
            </p>
          )}

          <Button
            type="submit"
            variant="action"
            disabled={loading}
            className="mt-2 w-full uppercase"
          >
            {loading ? t.editProfile.saving : t.editProfile.save}
          </Button>
        </form>
      </AuthCard>

      {showReconnectModal && (
        <GameModal
          title={t.editProfile.reconnectTitle}
          text1={t.editProfile.reconnectConfirm}
          text2={t.editProfile.reconnectCancel}
          action={t.editProfile.reconnectAction}
          onConfirm={handleReconnectChoice}
        />
      )}
    </>
  );
}
