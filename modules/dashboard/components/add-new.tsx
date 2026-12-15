"use client";

import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import TemplateSelectionModal from "./template-selection-modal";
import { createPlayground } from "../actions";
import { toast } from "sonner";

const AddNewButton = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectTemplate , setSelectedTemplate] = useState<
  {
    title: string;
    template:"REACT" | "NEXTJS" | "EXPRESS" | "VUE" | "HONO" | "ANGULAR" | "PLAIN_JS" | "PLAIN_TS" | "STATIC";
    description?:string;
  } | null>(null);

const router = useRouter()

const handleSubmit = async(data:{
  title:string;
  template: "REACT" | "NEXTJS" | "EXPRESS" | "VUE" | "HONO" | "ANGULAR" | "PLAIN_JS" | "PLAIN_TS" | "STATIC";
  description?: string;
}) => {
  setSelectedTemplate(data);
  const res = await createPlayground({...data,
    description: data.description || "",});
  toast.success("Playground created succesfully");

  setIsModalOpen(false);
  router.push(`/playground/${res?.id}`)
}
  

  return (
    <>
      <div
        onClick={() => setIsModalOpen(true)}
        className="group w-full px-6 py-6 flex flex-row justify-between items-center border rounded-xl bg-card text-card-foreground cursor-pointer transition-all duration-300 ease-in-out hover:bg-card/80 hover:border-yellow-500 shadow-sm hover:shadow-md min-w-0"
      >
        <div className="flex flex-row justify-center items-center gap-4">
          <Button
            variant={"outline"}
            className="flex justify-center items-center bg-background group-hover:border-yellow-500 rounded-xl"
            size={"icon"}
          >
            <Plus
              size={60}
              className="transition-transform duration-300 group-hover:rotate-90 text-yellow-500"
            />
          </Button>
          <div className="flex flex-col min-w-0">
            <h1 className="text-xl font-bold text-[#FFD700] truncate">New Project</h1>
            <p className="text-sm text-muted-foreground truncate">
              From one of the VibeCraft's starter templates
            </p>
          </div>
        </div>

        <div className="relative overflow-hidden shrink-0 hidden sm:block">
          <Image
            src={"/add-new.svg"}
            alt="Create new playground"
            width={120}
            height={120}
            className="transition-transform duration-300 group-hover:scale-100 object-contain"
          />
        </div>
      </div>
      <TemplateSelectionModal 
      isOpen={isModalOpen} 
      onClose={() => setIsModalOpen(false)} 
      onSubmit={handleSubmit}
      />
    </>
  );
};

export default AddNewButton;