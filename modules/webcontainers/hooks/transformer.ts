import type {
  TemplateFile,
  TemplateFolder,
  TemplateItem,
} from "@/modules/playground/lib/path-to-json";

interface WebContainerFile {
  file: {
    contents: string;
  };
}

interface WebContainerDirectory {
  directory: {
    [key: string]: WebContainerFile | WebContainerDirectory;
  };
}

export type WebContainerFileSystem = Record<
  string,
  WebContainerFile | WebContainerDirectory
>;

function getItemKey(item: TemplateItem): string {
  if ("folderName" in item) {
    return item.folderName;
  }
  return item.fileExtension
    ? `${item.filename}.${item.fileExtension}`
    : item.filename;
}

export function transformToWebContainerFormat(
  template: TemplateFolder,
): WebContainerFileSystem {
  function processFile(file: TemplateFile): WebContainerFile {
    return {
      file: {
        contents: file.content,
      },
    };
  }

  function processItem(
    item: TemplateItem,
  ): WebContainerFile | WebContainerDirectory {
    if ("folderName" in item) {
      const directoryContents: WebContainerFileSystem = {};

      for (const subItem of item.items) {
        directoryContents[getItemKey(subItem)] = processItem(subItem);
      }

      return {
        directory: directoryContents,
      };
    }

    return processFile(item);
  }

  const result: WebContainerFileSystem = {};

  for (const item of template.items) {
    result[getItemKey(item)] = processItem(item);
  }

  return result;
}