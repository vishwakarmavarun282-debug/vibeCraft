import * as fs from "fs";
import * as path from "path";

/**
 * Represents a file in the template structure
 */
export interface TemplateFile {
  filename: string;
  fileExtension: string;
  content: string;
}

/**
 * Type representing either a file or folder in the template structure
 */
export type TemplateItem = TemplateFile | TemplateFolder;

/**
 * Represents a folder in the template structure which can contain files and other folders
 */
export interface TemplateFolder {
  folderName: string;
  items: TemplateItem[];
}

/**
 * Options for scanning template directories
 */
export interface ScanOptions {
  /**
   * Files to ignore (exact filenames with extensions)
   */
  ignoreFiles?: string[];

  /**
   * Folders to ignore (exact folder names)
   */
  ignoreFolders?: string[];

  /**
   * File patterns to ignore (regex patterns)
   */
  ignorePatterns?: RegExp[];

  /**
   * Maximum size of file to include content (in bytes)
   * Files larger than this will have a placeholder message instead of content
   */
  maxFileSize?: number;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function hasErrnoCode(error: unknown, code: string): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as NodeJS.ErrnoException).code === code
  );
}

/**
 * Scans a template directory and returns a structured JSON representation
 *
 * @param templatePath - Path to the template directory
 * @param options - Scanning options to customize behavior
 * @returns Promise resolving to the template structure as JSON
 */
export async function scanTemplateDirectory(
  templatePath: string,
  options: ScanOptions = {},
): Promise<TemplateFolder> {
  const defaultOptions: Required<ScanOptions> = {
    ignoreFiles: [
      "package-lock.json",
      "yarn.lock",
      ".DS_Store",
      "thumbs.db",
      ".gitignore",
      ".npmrc",
      ".yarnrc",
      ".env",
      ".env.local",
      ".env.development",
      ".env.production",
    ],
    ignoreFolders: [
      "node_modules",
      ".git",
      ".vscode",
      ".idea",
      "dist",
      "build",
      "coverage",
    ],
    ignorePatterns: [
      /^\..+\.swp$/, // Vim swap files
      /^\.#/, // Emacs backup files
      /~$/, // Backup files
    ],
    maxFileSize: 1024 * 1024, // 1MB
  };

  const mergedOptions: Required<ScanOptions> = {
    ignoreFiles: [
      ...defaultOptions.ignoreFiles,
      ...(options.ignoreFiles ?? []),
    ],
    ignoreFolders: [
      ...defaultOptions.ignoreFolders,
      ...(options.ignoreFolders ?? []),
    ],
    ignorePatterns: [
      ...defaultOptions.ignorePatterns,
      ...(options.ignorePatterns ?? []),
    ],
    maxFileSize: options.maxFileSize ?? defaultOptions.maxFileSize,
  };

  if (!templatePath) {
    throw new Error("Template path is required");
  }

  try {
    const stats = await fs.promises.stat(templatePath);
    if (!stats.isDirectory()) {
      throw new Error(`'${templatePath}' is not a directory`);
    }
  } catch (error) {
    if (hasErrnoCode(error, "ENOENT")) {
      throw new Error(`Template directory '${templatePath}' does not exist`);
    }
    throw error;
  }

  const folderName = path.basename(templatePath);
  return processDirectory(folderName, templatePath, mergedOptions);
}

/**
 * Process a directory and its contents recursively
 *
 * @param folderName - Name of the current folder
 * @param folderPath - Path to the current folder
 * @param options - Scanning options
 * @returns Promise resolving to a TemplateFolder object
 */
async function processDirectory(
  folderName: string,
  folderPath: string,
  options: Required<ScanOptions>,
): Promise<TemplateFolder> {
  try {
    const entries = await fs.promises.readdir(folderPath, {
      withFileTypes: true,
    });
    const items: TemplateItem[] = [];

    for (const entry of entries) {
      const entryName = entry.name;
      const entryPath = path.join(folderPath, entryName);

      if (entry.isDirectory()) {
        if (options.ignoreFolders.includes(entryName)) {
          continue;
        }

        const subFolder = await processDirectory(entryName, entryPath, options);
        items.push(subFolder);
      } else if (entry.isFile()) {
        if (options.ignoreFiles.includes(entryName)) {
          continue;
        }

        const shouldSkip = options.ignorePatterns.some((pattern) =>
          pattern.test(entryName),
        );
        if (shouldSkip) {
          continue;
        }

        const parsedPath = path.parse(entryName);
        const fileExtension = parsedPath.ext.replace(/^\./, "");

        try {
          const stats = await fs.promises.stat(entryPath);
          const content =
            stats.size > options.maxFileSize
              ? `[File content not included: size (${stats.size} bytes) exceeds maximum allowed size (${options.maxFileSize} bytes)]`
              : await fs.promises.readFile(entryPath, "utf8");

          items.push({
            filename: parsedPath.name,
            fileExtension,
            content,
          });
        } catch (error) {
          console.error(`Error reading file ${entryPath}:`, error);
          items.push({
            filename: parsedPath.name,
            fileExtension,
            content: `Error reading file: ${getErrorMessage(error)}`,
          });
        }
      }
    }

    return {
      folderName,
      items,
    };
  } catch (error) {
    throw new Error(
      `Error processing directory '${folderPath}': ${getErrorMessage(error)}`,
    );
  }
}

/**
 * Saves the template structure to a JSON file
 *
 * @param templatePath - Path to the template directory
 * @param outputPath - Path where the JSON file should be saved
 * @param options - Scanning options
 * @returns Promise resolving when the file has been written
 */
export async function saveTemplateStructureToJson(
  templatePath: string,
  outputPath: string,
  options?: ScanOptions,
): Promise<void> {
  try {
    const templateStructure = await scanTemplateDirectory(templatePath, options);
    const outputDir = path.dirname(outputPath);

    await fs.promises.mkdir(outputDir, { recursive: true });
    await fs.promises.writeFile(
      outputPath,
      JSON.stringify(templateStructure, null, 2),
      "utf8",
    );
  } catch (error) {
    throw new Error(
      `Error saving template structure: ${getErrorMessage(error)}`,
    );
  }
}

/**
 * Reads a template structure from a JSON file
 *
 * @param filePath - Path to the template JSON file
 * @returns Promise resolving to the parsed TemplateFolder
 */
export async function readTemplateStructureFromJson(
  filePath: string,
): Promise<TemplateFolder> {
  try {
    const data = await fs.promises.readFile(filePath, "utf8");
    return JSON.parse(data) as TemplateFolder;
  } catch (error) {
    throw new Error(
      `Error reading template structure: ${getErrorMessage(error)}`,
    );
  }
}