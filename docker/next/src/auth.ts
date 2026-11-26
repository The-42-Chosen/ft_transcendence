import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { db } from "@/prisma/db";
import { z } from "zod";
import { log } from "@/lib/log";
import { passwordSchema } from "@/lib/password";

const loginSchema = z.object({
  email: z.email(),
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
    /*
     * Au moment du login, on garde l'id de l'utilisateur
     * dans le token Auth.js.
     */
    async jwt({ token, user }) {
      if (user?.id) {
        token.sub = user.id;
      }

      return token;
    },

    /*
     * À chaque récupération de session, on relit
     * l'utilisateur directement dans la base.
     *
     * Cela permet d'avoir les informations à jour
     * même si le username, l'email ou l'avatar changent.
     */
    async session({ session, token }) {
      if (!token.sub) {
        return session;
      }

      const currentUser = await db.orm.public.User
        .where({
          id: Number(token.sub),
        })
        .first();

      if (!currentUser) {
        return session;
      }

      session.user.name = currentUser.username;
      session.user.email = currentUser.email;

      /*
       * On utilise le champ standard "image" de Auth.js.
       *
       * Le navigateur récupérera ensuite réellement
       * l'image via notre route :
       *
       * /api/users/<id>/avatar
       */
      session.user.image = currentUser.avatarUrl
        ? `/api/users/${currentUser.id}/avatar`
        : null;

      return session;
    },
  },
});