"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import {
  ChevronRight,
  Search,
  Star,
  Code,
  Server,
  Globe,
  Zap,
  Clock,
  Check,
  Plus,
} from "lucide-react";
import Image from "next/image";
import { use, useState } from "react";

// TemplateSelectionModal.tsx
type TemplateSelectionModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    title: string;
    template: "REACT" | "NEXTJS" | "EXPRESS" | "VUE" | "HONO" | "ANGULAR"| "PLAIN_JS" | "PLAIN_TS" | "STATIC";
    description?: string;
  }) => void;
};

interface TemplateOption {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  popularity: number;
  tags: string[];
  features: string[];
  category: "frontend" | "backend" | "fullstack" | "language" | "static";
}

const templates: TemplateOption[] = [
 {
    id: "typescript",
    name: "TypeScript",
    description:
      "A Typed Superset of JavaScript that compiles to plain JavaScript, adding static types and modern tooling",
    icon: "/typescript.svg",
    color: "#3178C6",
    popularity: 4,
    tags: ["TypeScript", "JavaScript", "Language"],
    features: ["Static Typing", "Interfaces & Generics", "Compile-time Checks"],
    category: "language",
  },
  {
    id: "javascript",
    name: "JavaScript",
    description:
      "The Language of the Web: A lightweight, interpreted scripting language for building anything from simple scripts to full applications",
    icon: "/javascript.svg",
    color: "#F7DF1E",
    popularity: 5,
    tags: ["JavaScript", "Language", "Web"],
    features: ["Dynamic Typing", "First-class Functions", "Runs Everywhere"],
    category: "language",
  },
  {
    id: "static",
    name: "Static Site",
    description:
      "A plain HTML, CSS and JavaScript starter — no framework, no build step, just open and edit",
    icon: "/static.png",
    color: "#E34F26",
    popularity: 5,
    tags: ["HTML", "CSS", "JavaScript"],
    features: ["Zero Dependencies", "No Build Step", "Works Anywhere"],
    category: "static",
  },
  {
    id: "react",
    name: "React",
    description:
      "A JavaScript library for building user interfaces with component-based architecture",
    icon: "/react.svg",
    color: "#61DAFB",
    popularity: 5,
    tags: ["UI", "Frontend", "JavaScript"],
    features: ["Component-Based", "Virtual DOM", "JSX Support"],
    category: "frontend",
  },
  {
    id: "nextjs",
    name: "Next.js",
    description:
      "The React framework for production with server-side rendering and static site generation",
    icon: "/icons8-next.js-64.png",
    color: "#000000",
    popularity: 4,
    tags: ["React", "SSR", "Fullstack"],
    features: ["Server Components", "API Routes", "File-based Routing"],
    category: "fullstack",
  },
  {
    id: "express",
    name: "Express",
    description:
      "Fast, unopinionated, minimalist web framework for Node.js to build APIs and web applications",
    icon: "/Express.svg",
    color: "#000000",
    popularity: 4,
    tags: ["Node.js", "API", "Backend"],
    features: ["Middleware", "Routing", "HTTP Utilities"],
    category: "backend",
  },
  {
    id: "vue",
    name: "Vue.js",
    description:
      "Progressive JavaScript framework for building user interfaces with an approachable learning curve",
    icon: "/Vue-icon.svg",
    color: "#4FC08D",
    popularity: 4,
    tags: ["UI", "Frontend", "JavaScript"],
    features: ["Reactive Data Binding", "Component System", "Virtual DOM"],
    category: "frontend",
  },
  {
    id: "hono",
    name: "Hono",
    description:
      "Fast, lightweight, built on Web Standards. Support for any JavaScript runtime.",
    icon: "/hono.svg",
    color: "#e36002",
    popularity: 3,
    tags: ["Node.js", "TypeScript", "Backend"],
    features: [
      "Dependency Injection",
      "TypeScript Support",
      "Modular Architecture",
    ],
    category: "backend",
  },
  {
    id: "angular",
    name: "Angular",
    description:
      "Angular is a web framework that empowers developers to build fast, reliable applications.",
    icon: "/angular-icon.svg",
    color: "#DD0031",
    popularity: 3,
    tags: ["React", "Fullstack", "JavaScript"],
    features: [
      "Reactive Data Binding",
      "Component System",
      "Virtual DOM",
      "Dependency Injection",
      "TypeScript Support",
    ],
    category: "fullstack",
  },
];

const TemplateSelectionModal = ({
  isOpen,
  onClose,
  onSubmit,
}: TemplateSelectionModalProps) => {
  const [step, setStep] = useState<"select" | "configure">("select");
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [category, setCategory] = useState<
    "all" | "frontend" | "backend" | "fullstack" | "language" | "static"
  >("all");
  const [projectName, setProjectName] = useState("");

  const filteredTemplates = templates.filter((template) => {
    const matchesSearch =
      template.name
        .toLocaleLowerCase()
        .includes(searchQuery.toLocaleLowerCase()) ||
      template.description
        .toLocaleLowerCase()
        .includes(searchQuery.toLocaleLowerCase()) ||
      template.tags.some((tag) =>
        tag.toLocaleLowerCase().includes(searchQuery.toLocaleLowerCase()),
      );

    const matchesCategory =
      category === "all" || template.category === category;

    return matchesCategory && matchesSearch;
  });

  const handleSelectTemplate = (templateId: string) => {
    setSelectedTemplate(templateId);
  };

 const handleCreateProject = () => {
    if (selectedTemplate) {
      const templateMap: Record<
        string,
        "REACT" | "NEXTJS" | "EXPRESS" | "VUE" | "HONO" | "ANGULAR" | "PLAIN_JS" | "PLAIN_TS" | "STATIC"
      > = {
        react: "REACT",
        nextjs: "NEXTJS",
        express: "EXPRESS",
        vue: "VUE",
        hono: "HONO",
        angular: "ANGULAR",
        javascript:"PLAIN_JS",
        typescript:"PLAIN_TS",
        static:"STATIC"
      };
      const template = templates.find((t) => t.id === selectedTemplate);
      onSubmit({
        title: projectName || `New ${template?.name} Project`,
        template: templateMap[selectedTemplate] || "REACT",
        description: template?.description,
      });

      console.log(
        `Creating ${projectName || "new project"} with template: ${
          template?.name
        }`
      );
      onClose();
      // Reset state for next time
      setStep("select");
      setSelectedTemplate(null);
      setProjectName("");
    }
 }

  const handleBack = () => {
    setStep("select")
  }

 

  const handleContinue = () => {
    if (selectedTemplate) {
      setStep("configure");
    }
  };
  const renderStars = (count: number) => {
    return Array(5)
      .fill(0)
      .map((_, i) => (
        <Star
          key={i}
          size={12}
          className={
            i < count
              ? "fill-[#FFD700] text-[#FFD700]"
              : "text-muted-foreground/30"
          }
        />
      ));
  };

  // Presentation helper: the currently selected template (used by the configure step)
  const activeTemplate = templates.find((t) => t.id === selectedTemplate);

  // Shared styling for the primary (yellow) action buttons
  const primaryButtonClass =
    "bg-[#FFD700] font-semibold text-zinc-950 shadow-sm transition-colors hover:bg-[#FFD700]/90 focus-visible:ring-[#FFD700]/40 disabled:opacity-40";

  // Shared styling for category tabs (covers both data-attribute conventions)
  const tabTriggerClass =
    "h-8 rounded-md text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground data-[state=active]:text-[#FFD700] data-active:text-[#FFD700]";

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();

          setStep("select");
          setSelectedTemplate(null);
          setProjectName("");
        }
      }}
    >
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden border-border/60 p-0 sm:max-w-200">
        {step === "select" ? (
          <>
            <DialogHeader className="space-y-1.5 border-b border-border/50 px-6 pb-4 pt-6 pr-14 text-left">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Step 1 of 2
              </span>
              <DialogTitle className="flex items-center gap-2.5 text-xl font-semibold tracking-tight text-foreground">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFD700]/10 text-[#FFD700]">
                  <Plus size={18} />
                </span>
                Select a Template
              </DialogTitle>
              <DialogDescription>
                Choose a template to create your new playground
              </DialogDescription>
            </DialogHeader>

            {/* Scrollable body */}
            <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
              <div className="flex flex-col gap-3">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                    size={16}
                  />
                  <Input
                    placeholder="Search Templates..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-10 w-full rounded-lg border-border/70 bg-background pl-10 pr-4 focus-visible:border-[#FFD700]/60 focus-visible:ring-2 focus-visible:ring-[#FFD700]/20"
                  />
                </div>
                <Tabs
                  defaultValue="all"
                  className="w-full"
                  onValueChange={(value) => setCategory(value as any)}
                >
                  <TabsList className="grid h-auto w-full grid-cols-3 gap-1 rounded-lg bg-muted/40 p-1 sm:grid-cols-6">
                    <TabsTrigger value="all" className={tabTriggerClass}>All</TabsTrigger>
                    <TabsTrigger value="frontend" className={tabTriggerClass}>Frontend</TabsTrigger>
                    <TabsTrigger value="backend" className={tabTriggerClass}>Backend</TabsTrigger>
                    <TabsTrigger value="fullstack" className={tabTriggerClass}>Fullstack</TabsTrigger>
                    <TabsTrigger value="language" className={tabTriggerClass}>Language</TabsTrigger>
                    <TabsTrigger value="static" className={tabTriggerClass}>Static</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>

              <RadioGroup
                value={selectedTemplate || ""}
                onValueChange={handleSelectTemplate}
              >
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {filteredTemplates.length > 0 ? (
                    filteredTemplates.map((template) => {
                      const isSelected = selectedTemplate === template.id;
                      return (
                        <div
                          key={template.id}
                          className={`relative flex cursor-pointer rounded-xl border p-4 transition-all duration-200 focus-within:ring-2 focus-within:ring-[#FFD700]/40
                            ${
                              isSelected
                                ? "border-[#FFD700]/60 bg-[#FFD700]/5 ring-1 ring-[#FFD700]/30"
                                : "border-border/70 bg-card/40 hover:-translate-y-0.5 hover:border-[#FFD700]/40 hover:bg-card/70 hover:shadow-lg hover:shadow-black/20"
                            }`}
                          onClick={() => handleSelectTemplate(template.id)}
                        >
                          <div className="flex min-w-0 gap-4">
                            <div className="relative h-14 w-14 shrink-0">
                              <div
                                className="flex h-full w-full items-center justify-center rounded-xl border border-border/50"
                                style={{ backgroundColor: `${template.color}15` }}
                              >
                                <Image
                                  src={template.icon || "/placeholder.svg"}
                                  alt={`${template.name} icon`}
                                  width={36}
                                  height={36}
                                  className="object-contain"
                                />
                              </div>
                              {isSelected && (
                                <div className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-background bg-[#FFD700] text-zinc-950">
                                  <Check size={11} strokeWidth={3} />
                                </div>
                              )}
                            </div>

                            <div className="flex min-w-0 flex-1 flex-col">
                              <div className="mb-1 flex items-center justify-between gap-2">
                                <div className="flex min-w-0 items-center gap-2">
                                  <h3 className="truncate text-base font-semibold text-foreground">
                                    {template.name}
                                  </h3>
                                  <div className="flex shrink-0 gap-1">
                                    {template.category === "frontend" && (
                                      <Code size={14} className="text-blue-400" />
                                    )}
                                    {template.category === "backend" && (
                                      <Server size={14} className="text-green-400" />
                                    )}
                                    {template.category === "fullstack" && (
                                      <Globe size={14} className="text-purple-400" />
                                    )}
                                  </div>
                                </div>
                                <div className="flex shrink-0 gap-0.5">
                                  {renderStars(template.popularity)}
                                </div>
                              </div>

                              <p className="mb-3 line-clamp-3 text-[13px] leading-relaxed text-muted-foreground">
                                {template.description}
                              </p>

                              <div className="mt-auto flex flex-wrap gap-1.5">
                                {template.tags.map((tag) => (
                                  <span
                                    key={tag}
                                    className="rounded-full border border-border/60 bg-muted/30 px-2 py-0.5 text-[11px] text-muted-foreground"
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>

                          <RadioGroupItem
                            value={template.id}
                            id={template.id}
                            className="sr-only"
                          />
                        </div>
                      );
                    })
                  ) : (
                    <div className="col-span-full flex min-h-62.5 w-full flex-col items-center justify-center rounded-xl border border-dashed border-border/60 bg-card/30 p-8 text-center">
                      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-border/70 bg-muted/30">
                        <Search size={20} className="text-muted-foreground" />
                      </div>
                      <h3 className="text-base font-semibold text-foreground">
                        No Templates found
                      </h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Try adjusting your search or filters
                      </p>
                    </div>
                  )}
                </div>
              </RadioGroup>
            </div>

            {/* Sticky footer */}
            <div className="flex flex-col gap-3 border-t border-border/50 bg-background/80 px-6 py-4 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center text-sm text-muted-foreground">
                <Clock size={14} className="mr-1.5" />
                <span>
                  Estimated setup time: {""}
                  <span className={selectedTemplate ? "font-medium text-foreground" : ""}>
                    {selectedTemplate ? "2-5 minutes" : "Select a template"}
                  </span>
                </span>
              </div>
              <div className="flex gap-3">
                <Button variant={"outline"} onClick={onClose} className="h-10 px-5">
                  Cancel
                </Button>
                <Button
                  disabled={!selectedTemplate}
                  className={`h-10 px-5 ${primaryButtonClass}`}
                  onClick={handleContinue}
                >
                  Continue <ChevronRight size={16} className="ml-1" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <>
            <DialogHeader className="space-y-1.5 border-b border-border/50 px-6 pb-4 pt-6 pr-14 text-left">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Step 2 of 2
              </span>
              <DialogTitle className="text-xl font-semibold tracking-tight text-foreground">
                Configure your project
              </DialogTitle>
              <DialogDescription>
                {templates.find((t) => t.id === selectedTemplate)?.name} Project Configuration
              </DialogDescription>
            </DialogHeader>

            {/* Scrollable body */}
            <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-6 py-5">
              {/* Selected template summary */}
              {activeTemplate && (
                <div className="flex items-center gap-4 rounded-xl border border-[#FFD700]/30 bg-[#FFD700]/4 p-4">
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border/50"
                    style={{ backgroundColor: `${activeTemplate.color}15` }}
                  >
                    <Image
                      src={activeTemplate.icon || "/placeholder.svg"}
                      alt={`${activeTemplate.name} icon`}
                      width={30}
                      height={30}
                      className="object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">
                      {activeTemplate.name}
                    </p>
                    <p className="line-clamp-2 text-[13px] text-muted-foreground">
                      {activeTemplate.description}
                    </p>
                  </div>
                </div>
              )}

              {/* Project Name Input */}
              <div className="flex flex-col gap-2">
                <Label htmlFor="project-name" className="text-sm font-semibold text-foreground">
                  Project Name
                </Label>
                <Input
                  id="project-name"
                  placeholder="My Awesome Project"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="h-11 rounded-lg border-border/70 bg-background px-4 text-base focus-visible:border-[#FFD700]/60 focus-visible:ring-2 focus-visible:ring-[#FFD700]/20"
                />
                <p className="text-xs text-muted-foreground">
                  Leave blank to use &ldquo;New {activeTemplate?.name} Project&rdquo;.
                </p>
              </div>

              {/* Selected Template Features Box */}
              <div className="rounded-xl border border-border/70 bg-card/40 p-5">
                <h3 className="mb-3 text-sm font-semibold text-foreground">
                  Selected Template Features
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {templates
                    .find((t) => t.id === selectedTemplate)
                    ?.features.map((feature) => (
                      <div key={feature} className="flex items-center gap-2.5">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#FFD700]/10">
                          <Zap size={14} className="text-[#FFD700]" />
                        </span>
                        <span className="text-sm font-medium text-foreground/90">
                          {feature}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            </div>

            {/* Sticky footer */}
            <div className="flex flex-col-reverse gap-3 border-t border-border/50 bg-background/80 px-6 py-4 backdrop-blur-md sm:flex-row sm:justify-between">
              <Button variant="outline" onClick={handleBack} className="h-10 w-full px-6 sm:w-auto">
                Back
              </Button>
              <Button
                className={`h-10 w-full px-6 sm:w-auto ${primaryButtonClass}`}
                onClick={handleCreateProject}
              >
                Create Project
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default TemplateSelectionModal;