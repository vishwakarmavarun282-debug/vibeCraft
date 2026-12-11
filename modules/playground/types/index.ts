export interface TemplateFile {
  filename: string;
  fileExtension: string;
  content: string;
}

export type TemplateItem = TemplateFile | TemplateFolder;

export interface TemplateFolder {
  folderName: string;
  items: TemplateItem[];
}

export interface PlaygroundData {
  id: string;
  name?: string;
  [key: string]: unknown;
}

export interface LoadingStepProps {
  currentStep: number;
  step: number;
  label: string;
}

export interface OpenFile extends TemplateFile {
  id: string;
  hasUnsavedChanges: boolean;
  content: string;
  originalContent: string;
}