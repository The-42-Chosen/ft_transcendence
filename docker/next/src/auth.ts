import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { db } from "@/prisma/db";
import { z } from "zod";
import { log } from "@/lib/log";
import { passwordSchema } from "@/lib/password";
import { emailSchema } from "@/lib/email";

const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export const {
  handlers,
  signIn,
  signOut,
  auth,
} = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: {
          label: "Email",
          type: "email",
        },
        password: {
          label: "Password",
          type: "password",
        },
      },

      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);

        if (!parsed.success) {
          log.warn({
            service: "auth",
            msg: "login failed",
            reason: "invalid_input",
          });

          return null;
        }

        const { email, password } = parsed.data;

        const user = await db.orm.public.User
          .where({ email })
          .first();

        if (!user || !user.passwordHash) {
          log.warn({
            service: "auth",
            msg: "login failed",
            error: "unknown_user",
            user_id: user?.id,
          });

          return null;
        }

        const passwordIsValid = await bcrypt.compare(
          password,
          user.passwordHash
        );

        if (!passwordIsValid) {
          log.warn({
            service: "auth",
            msg: "login failed",
            error: "bad_password",
            user_id: user.id,
          });

          return null;
        }

        log.info({
          service: "auth",
          msg: "login successful",
          user_id: user.id,
        });

        return {
          id: String(user.id),
          email: user.email,
          name: user.username,
          sessionVersion: user.sessionVersion ?? 0,
        };
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) {
        token.sub = user.id;
        token.sessionVersion = user.sessionVersion ?? 0;
      }

      return token;
    },

    async session({ session, token }) {
      if (!token.sub) {
        return session;
      }

      const currentUser = await db.orm.public.User
        .where({
          id: Number(token.sub),
        })
        .first();

      const tokenVersion =
        typeof token.sessionVersion === "number" ? token.sessionVersion : 0;

      if (!currentUser || (currentUser.sessionVersion ?? 0) !== tokenVersion) {
        return session;
      }

      session.user.name = currentUser.username;
      session.user.email = currentUser.email;

      session.user.image = currentUser.avatarUrl
        ? `/api/users/${currentUser.id}/avatar`
        : null;

      session.user.id = String(currentUser.id);
      session.user.sessionVersion = tokenVersion;

      return session;
    },
  },

  events: {
    async signOut(message) {
      const token = "token" in message ? message.token : null;
      const id = Number(token?.sub);

      if (!Number.isInteger(id) || id <= 0) {
        return;
      }

      const user = await db.orm.public.User
        .where({ id })
        .first();

      const tokenVersion =
        typeof token?.sessionVersion === "number" ? token.sessionVersion : 0;

      if (user && (user.sessionVersion ?? 0) === tokenVersion) {
        await db.orm.public.User
          .where({ id })
          .update({ sessionVersion: tokenVersion + 1 });

        log.info({
          service: "auth",
          msg: "session revoked on signout",
          user_id: id,
        });
      }
    },
  },
});
