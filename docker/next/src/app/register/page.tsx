"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Footer from "@/components/commons/Footer";
import Header from "@/components/commons/Header";
import AuthCard from "@/components/reusables/AuthCard";
import AuthInput from "@/components/reusables/AuthInput";
import Button from "@/components/reusables/Button";
import { useLanguage } from "@/i18n/LanguageContext";
import { USERNAME_MAX, USERNAME_MIN, USERNAME_PATTERN } from "@/lib/username";

export default function RegisterPage() {
  const router = useRouter();
  const { t } = useLanguage();

  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError(null);

    if (password != confirmPassword) {
      setError("Passwords do not match");
      return ;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          username,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? t.auth.errorCreate);
        return;
      }

      router.push("/login");
      router.refresh();
    } catch (error) {
      console.error(error);
      setError(t.auth.errorDefault);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <AuthCard
        title={t.auth.registerTitle}
        footerText={t.auth.hasAccount}
        footerLinkText={t.auth.loginLink}
        footerHref="/login"
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <AuthInput
            id="email"
            type="email"
            label={t.auth.email}
            placeholder="TontonsForkers@mail.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <AuthInput
            id="username"
            type="text"
            label={t.auth.username}
            placeholder="Tontons_Forkers"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
            minLength={USERNAME_MIN}
            maxLength={USERNAME_MAX}
            pattern={USERNAME_PATTERN}
            title={t.auth.usernameRule}
          />

          <AuthInput
            id="password"
            type="password"
            label={t.auth.password}
            placeholder="••••••••"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            minLength={8}
            pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,}"
            title="Password must contain at least 8 characters, one uppercase letter, one lowercase letter, one number and one special character"
          />

          <AuthInput
            id="confirmPassword"
            type="password"
            label="Confirm password"
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
            minLength={8}
            pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,}"
            title="Password must contain at least 8 characters, one uppercase letter, one lowercase letter, one number and one special character"
          />

          {error && (
            <p role="alert" className="text-center font-agent text-xs text-(--color-brand-red)">
              {error}
            </p>
          )}

          <Button
            type="submit"
            variant="action"
            disabled={loading}
            className="mt-2 w-full uppercase"
          >
            {loading ? t.auth.registerLoading : t.auth.registerSubmit}
          </Button>
        </form>
      </AuthCard>
      <Footer />
    </div>
  );
}