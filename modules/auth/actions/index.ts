// if u need current loggedin user for the server component then we are going to use this function
"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

const isValidObjectId = (value?: string | null): value is string =>
  Boolean(value && OBJECT_ID_REGEX.test(value));

export const getUserById = async (id: string) => {
  if (!isValidObjectId(id)) return null;

  try {
    const user = await db.user.findUnique({
      where: { id },
      include: { accounts: true },
    });
    return user;
  } catch (error) {
    console.log(error);
    return null;
  }
};

export const getAccountByUserId = async (userId: string) => {
  if (!isValidObjectId(userId)) return null;

  try {
    const account = await db.account.findFirst({
      where: {
        userId,
      },
    });
    return account;
  } catch (error) {
    console.log(error);
    return null;
  }
};

export const resolveDatabaseUserId = async (): Promise<string | null> => {
  const sessionUser = await auth();
  const user = sessionUser?.user;
  if (!user) return null;

  if (isValidObjectId(user.id)) {
    return user.id;
  }

  if (user.email) {
    const dbUser = await db.user.findUnique({
      where: { email: user.email },
      select: { id: true },
    });
    if (dbUser && isValidObjectId(dbUser.id)) {
      return dbUser.id;
    }
  }

  return null;
};

export const currentUser = async () => {
  const session = await auth();
  const sessionUser = session?.user;
  if (!sessionUser) return undefined;

  if (isValidObjectId(sessionUser.id)) {
    return sessionUser;
  }

  if (sessionUser.email) {
    const dbUser = await db.user.findUnique({
      where: { email: sessionUser.email },
      select: { id: true, name: true, email: true, image: true, role: true },
    });
    if (dbUser) {
      return {
        ...sessionUser,
        id: dbUser.id,
        name: dbUser.name ?? sessionUser.name,
        email: dbUser.email ?? sessionUser.email,
        image: dbUser.image ?? sessionUser.image,
        role: dbUser.role,
      };
    }
  }

  return sessionUser;
};
