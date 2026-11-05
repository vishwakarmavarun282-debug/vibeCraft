import { Button } from "@/components/ui/button"
import { ArrowDown } from "lucide-react"
import Image from "next/image"

const AddRepo = () => {
  return (
    <div
      className="group w-full px-4 md:px-6 py-6 flex flex-row justify-between items-center border rounded-xl bg-card text-card-foreground
      transition-all duration-300 ease-in-out
      hover:bg-card/80 hover:border-[#FFD700]
      shadow-sm hover:shadow-md min-w-0"
    >
      <div className="flex flex-row items-center gap-4 min-w-0">
        <Button
          variant={"outline"}
          className="flex justify-center items-center bg-background group-hover:border-yellow-500 rounded-xl shrink-0" 
          size={"icon"}
        >
          <ArrowDown size={24} className="transition-transform duration-300 group-hover:-translate-y-0.5 text-yellow-500" /> 
        </Button>
        <div className="flex flex-col min-w-0">
          <h1 className="text-lg md:text-xl font-bold text-[#FFD700] truncate">Open Github Repository</h1>
          <p className="text-xs md:text-sm text-muted-foreground truncate">Work with your repositories</p> 
        </div>
      </div>

      <div className="relative overflow-hidden shrink-0 hidden sm:block">
        <Image
          src={"/github.svg"}
          alt="Open GitHub repository"
          width={100}
          height={100}
          className="transition-transform duration-300 group-hover:scale-100 object-contain"
        />
      </div>
    </div>
  )
}

export default AddRepo