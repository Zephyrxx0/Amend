import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/db";

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),

  session: { strategy: "jwt" }, // D-08: JWT required for Edge middleware compatibility

  providers: [Google],

  pages: {
    signIn: "/", // D-01/D-02: no separate sign-in page; inline button morph
  },

  callbacks: {
    async jwt({ token, user }) {
      // On first sign-in, load role + id from DB into the JWT
      if (user) {
        const dbUser = await prisma.user.findUnique({
          where: { email: user.email! },
          select: { role: true, id: true },
        });
        if (dbUser) {
          token.role = dbUser.role;
          token.uid = dbUser.id;
        }
      }
      return token;
    },

    async session({ session, token }) {
      // Surface role + id from JWT into the session object
      if (token.role) {
        session.user.role = token.role;
      }
      if (token.uid) {
        session.user.id = token.uid as string;
      }
      return session;
    },
  },

  events: {
    async createUser({ user }) {
      // D-06: all new Google sign-ins start as CITIZEN
      await prisma.user.update({
        where: { id: user.id },
        data: { role: "CITIZEN" },
      });
    },
  },
});
