"use client";

import React, { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface RenameFileDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onRename: (filename: string, extension: string) => void;
  currentFilename: string;
  currentExtension: string;
}

interface RenameFileFormProps {
  initialFilename: string;
  initialExtension: string;
  onClose: () => void;
  onRename: (filename: string, extension: string) => void;
}

const RenameFileForm: React.FC<RenameFileFormProps> = ({
  initialFilename,
  initialExtension,
  onClose,
  onRename,
}) => {
  const [filename, setFilename] = useState(initialFilename);
  const [extension, setExtension] = useState(initialExtension);

  const handleSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const trimmedName = filename.trim();
      if (!trimmedName) return;

      const normalizedExt = extension.trim().replace(/^\./, "") || initialExtension;
      onRename(trimmedName, normalizedExt);
    },
    [filename, extension, initialExtension, onRename],
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-3.5">
        <div className="space-y-1.5">
          <Label htmlFor="rename-filename" className="text-xs font-medium">
            Filename
          </Label>
          <Input
            id="rename-filename"
            value={filename}
            onChange={(e) => setFilename(e.target.value)}
            placeholder="Enter filename..."
            className="h-9 text-sm"
            autoFocus
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="rename-extension" className="text-xs font-medium">
            Extension
          </Label>
          <Input
            id="rename-extension"
            value={extension}
            onChange={(e) => setExtension(e.target.value)}
            placeholder="e.g. tsx, ts, js, css"
            className="h-9 text-sm"
          />
        </div>
      </div>

      <DialogFooter className="gap-2 pt-1 sm:gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          className="h-9 px-4 text-xs font-medium"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={!filename.trim()}
          className="h-9 px-4 text-xs font-medium"
        >
          Rename
        </Button>
      </DialogFooter>
    </form>
  );
};

export const RenameFileDialog: React.FC<RenameFileDialogProps> = ({
  isOpen,
  onClose,
  onRename,
  currentFilename,
  currentExtension,
}) => {
  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        onClose();
      }
    },
    [onClose],
  );

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md gap-4 p-5 sm:rounded-xl">
        <DialogHeader className="space-y-1 text-left">
          <DialogTitle className="text-base font-semibold">
            Rename File
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Update the file name or extension.
          </DialogDescription>
        </DialogHeader>

        {isOpen && (
          <RenameFileForm
            key={`${currentFilename}.${currentExtension}`}
            initialFilename={currentFilename}
            initialExtension={currentExtension}
            onClose={onClose}
            onRename={onRename}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};

export default RenameFileDialog;