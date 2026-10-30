// if we need a current user for client component , we will use this hook
import { useSession } from "next-auth/react";

export const useCurrentUser = () => {
  const session = useSession();
  return session?.data?.user;
};
