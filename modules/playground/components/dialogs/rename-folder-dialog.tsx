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

export interface RenameFolderDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onRename: (folderName: string) => void;
  currentFolderName: string;
}

interface RenameFolderFormProps {
  initialFolderName: string;
  onClose: () => void;
  onRename: (folderName: string) => void;
}

const RenameFolderForm: React.FC<RenameFolderFormProps> = ({
  initialFolderName,
  onClose,
  onRename,
}) => {
  const [folderName, setFolderName] = useState(initialFolderName);

  const handleSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const trimmed = folderName.trim();
      if (!trimmed) return;
      onRename(trimmed);
    },
    [folderName, onRename],
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="rename-foldername" className="text-xs font-medium">
          Folder name
        </Label>
        <Input
          id="rename-foldername"
          value={folderName}
          onChange={(e) => setFolderName(e.target.value)}
          placeholder="Enter folder name..."
          className="h-9 text-sm"
          autoFocus
        />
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
          disabled={!folderName.trim()}
          className="h-9 px-4 text-xs font-medium"
        >
          Rename
        </Button>
      </DialogFooter>
    </form>
  );
};

export const RenameFolderDialog: React.FC<RenameFolderDialogProps> = ({
  isOpen,
  onClose,
  onRename,
  currentFolderName,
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
            Rename Folder
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Enter a new name for this folder.
          </DialogDescription>
        </DialogHeader>

        {isOpen && (
          <RenameFolderForm
            key={currentFolderName}
            initialFolderName={currentFolderName}
            onClose={onClose}
            onRename={onRename}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};

export default RenameFolderDialog;