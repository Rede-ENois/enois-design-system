import { useState } from "react";

import type { Meta, StoryObj } from "@storybook/react-vite";

import { ImageEditorDialog } from "./image-editor-dialog.js";
import { NsfwFeedback } from "./nsfw-feedback.js";
import { UploadProgress } from "./upload-progress.js";
import { UploadStatus } from "./upload-status.js";

const meta: Meta = {
  title: "Patterns/ImageEditor",
};

export default meta;

const imageSrc = new URL("../../assets/kenney/tree-03.webp", import.meta.url).href;

export const Dialog: StoryObj = {
  render: function ImageEditorDialogStory() {
    const [open, setOpen] = useState(true);
    return (
      <ImageEditorDialog
        open={open}
        onOpenChange={setOpen}
        imageSrc={imageSrc}
        sourceMimeType="image/webp"
        onConfirm={() => setOpen(false)}
      />
    );
  },
};

export const UploadStates: StoryObj = {
  render: () => (
    <div className="flex max-w-sm flex-col gap-3 p-4">
      <UploadProgress value={62} />
      <UploadStatus state="EDITING" />
      <UploadStatus state="PROCESSING" />
      <UploadStatus state="UPLOADING" />
      <UploadStatus state="NSFW_REVIEW" />
      <UploadStatus state="APPROVED" />
      <UploadStatus state="REJECTED" />
      <UploadStatus state="FAILED" error="Falha de rede" onRetry={() => {}} />
      <NsfwFeedback onOpenConductLesson={() => {}} />
    </div>
  ),
};
