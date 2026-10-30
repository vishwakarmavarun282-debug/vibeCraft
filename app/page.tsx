import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import UserButton from "@/modules/auth/components/user-button";

export default async function Home() {
  return (
    <div className="flex flex-col justify-center items-center h-screen bg-gray-100">
      <Button>Get Started</Button>
      <UserButton/>
    </div>
  );
}
