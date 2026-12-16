import JSZip from "jszip";
import type { TemplateFile, TemplateFolder } from "./path-to-json";

function formatFileName(file: TemplateFile): string {
  return file.fileExtension
    ? `${file.filename}.${file.fileExtension}`
    : file.filename;
}

function addFolderToZip(zipFolder: JSZip, folder: TemplateFolder) {
  for (const item of folder.items) {
    if ("folderName" in item) {
      if (item.folderName === "node_modules" || item.folderName === ".git") {
        continue;
      }
      const childZip = zipFolder.folder(item.folderName);
      if (childZip) {
        addFolderToZip(childZip, item);
      }
    } else {
      zipFolder.file(formatFileName(item), item.content ?? "");
    }
  }
}

export async function downloadPlaygroundAsZip(
  rootFolder: TemplateFolder,
  projectTitle?: string,
) {
  const zip = new JSZip();
  addFolderToZip(zip, rootFolder);

  const blob = await zip.generateAsync({ type: "blob" });

  const safeName =
    (projectTitle || rootFolder.folderName || "playground-project")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-+|-+$/g, "") || "playground-project";

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeName}.zip`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}