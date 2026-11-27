import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
export default function Home() {
  return (
    <div className=" z-20 flex flex-col items-center justify-start min-h-screen py-2 mt-8">
      <div className="flex flex-col justify-center items-center my-5">
        <Image src={"/hero.svg"} alt="Hero-Section" height={300} width={300} />

        <h1 className=" z-20 text-6xl mt-5 font-extrabold text-center bg-clip-text text-transparent bg-linear-to-r from-amber-400 via-yellow-400 to-yellow-500 dark:from-amber-300 dark:via-yellow-300 dark:to-yellow-400 tracking-tight leading-[1.3] ">
          Vibe Code with Intelligence
        </h1>
      </div>

      <p className="mt-2 text-lg text-center text-gray-600 dark:text-gray-400 px-5 py-5 max-w-2xl">
        VibeCraft is a powerful and intelligent code editor that enhances your
        coding experience with advanced features and seamless integration. It is
        designed to help you write, debug, and optimize your code efficiently.
      </p>
      <Link href={"/dashboard"}>
        <Button
          variant="default"
          size="lg"
          className="mb-4 bg-linear-to-r from-amber-400 via-yellow-400 to-yellow-500 hover:from-amber-500 hover:via-yellow-500 hover:to-yellow-600 text-lg text-black font-semibold shadow-lg shadow-yellow-500/20 transition-all duration-300"
        >
          Get Started
          <ArrowUpRight className="w-4 h-4 ml-1" />
        </Button>
      </Link>
    </div>
  );
}
