"use client";

import React from "react";
import { AIChatSidePanel } from "./ai-chat-sidepanel";

export type { FileAttachment } from "./file-preview";

interface FileAttachmentChatProps {
  isOpen: boolean;
  onClose: () => void;
  onInsertCode?: (code: string, fileName?: string) => void;
}

export const FileAttachmentChat: React.FC<FileAttachmentChatProps> = ({
  isOpen,
  onClose,
  onInsertCode,
}) => {
  return (
    <AIChatSidePanel
      isOpen={isOpen}
      onClose={onClose}
      onInsertCode={onInsertCode}
    />
  );
};
