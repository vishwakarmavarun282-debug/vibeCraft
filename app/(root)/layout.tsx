import {Footer} from "@/modules/home/footer";
import { Header } from "@/modules/home/header";
import { Metadata } from "next";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: {
    template: "VibeCraft - Editor",
    default: "Code Editor for VibeCoders - VibeCraft",
  },
};

export default function HomeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Header />
      {/* Background Grid Layer */}
      <div
        className={cn(
          "absolute inset-0 pointer-events-none z-0",
          "bg-size-[40px_40px]",
          "bg-[linear-gradient(to_right,#e4e4e7_1px,transparent_1px),linear-gradient(to_bottom,#e4e4e7_1px,transparent_1px)]",
          "dark:bg-[linear-gradient(to_right,#262626_1px,transparent_1px),linear-gradient(to_bottom,#262626_1px,transparent_1px)]"
        )}
      />
      
      {/* Radial Fade Mask Layer */}
      <div 
        className={cn(
          "absolute inset-0 pointer-events-none z-0",
          "bg-white dark:bg-black",
          "mask-[radial-gradient(ellipse_at_center,transparent_20%,black)]"
        )} 
      />
      <main className="z-20 relative w-full pt-0">{children}</main>
      <Footer />
    </>
  );
}
