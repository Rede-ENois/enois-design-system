import { type ChangeEvent, useEffect, useRef, useState } from "react";

import { ImagePlus, X } from "lucide-react";

import { useAdapters } from "../../adapters/adapters-context.js";
import { useMessages } from "../../messages/messages-context.js";
import type { ProjectFormDialogProps } from "../../types/domain/profile/project-form-dialog-props.js";
import type { ProjectFormValues } from "../../types/domain/profile/project-form-values.js";
import { Button } from "../../ui/button.js";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../../ui/dialog.js";
import { Input } from "../../ui/input.js";
import { Textarea } from "../../ui/textarea.js";

const EMPTY: ProjectFormValues = {
  title: "",
  shortDescription: "",
  description: "",
  url: "",
  repoUrl: "",
  tags: "",
  category: "",
  slug: "",
  cover: "",
};

/** Criar/editar projeto: mesma ficha do card e da página, sem mexer nos campos de jogo. */
export function ProjectFormDialog({
  open,
  onOpenChange,
  project,
  savePending = false,
  onSave,
  onUploadImage,
}: ProjectFormDialogProps) {
  const messages = useMessages().projectFormDialog;
  const { resolveMediaUrl } = useAdapters();
  const [form, setForm] = useState<ProjectFormValues>(EMPTY);
  const [coverUploading, setCoverUploading] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadSeq = useRef(0);

  useEffect(() => {
    uploadSeq.current += 1;
    setCoverUploading(false);
    if (!open) return;
    setForm(
      project
        ? {
            title: project.title,
            shortDescription: project.shortDescription ?? "",
            description: project.description ?? "",
            url: project.url ?? "",
            repoUrl: project.repoUrl ?? "",
            tags: project.tags ?? "",
            category: project.category ?? "",
            slug: project.slug,
            cover: project.cover ?? "",
          }
        : EMPTY,
    );
  }, [open, project]);

  useEffect(() => {
    setPreviewFailed(false);
  }, [form.cover]);

  const field = (key: keyof ProjectFormValues) => ({
    value: form[key],
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((current) => ({ ...current, [key]: event.target.value })),
  });

  const previewSrc = form.cover ? resolveMediaUrl(form.cover) : undefined;

  const uploadCover = async (file: File) => {
    if (!onUploadImage) return;
    const seq = uploadSeq.current;
    setCoverUploading(true);
    try {
      const uploaded = await onUploadImage(file);
      if (seq === uploadSeq.current && uploaded) {
        setForm((current) => ({ ...current, cover: uploaded }));
      }
    } catch {
      // The app already showed the upload error; keep the form as it was for another try.
    } finally {
      if (seq === uploadSeq.current) setCoverUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-normal">
            {project ? messages.editTitle : messages.createTitle}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <Input placeholder={messages.title} maxLength={200} {...field("title")} />
          <Input
            placeholder={messages.shortDescription}
            maxLength={300}
            {...field("shortDescription")}
          />
          <Textarea
            placeholder={messages.description}
            rows={5}
            maxLength={4000}
            {...field("description")}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input placeholder={messages.url} {...field("url")} />
            <Input placeholder={messages.repoUrl} {...field("repoUrl")} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input placeholder={messages.category} maxLength={120} {...field("category")} />
            <Input placeholder={messages.tags} maxLength={500} {...field("tags")} />
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs text-text-subtle">{messages.coverImage}</span>

            {form.cover ? (
              <span className="relative block">
                {previewFailed || !previewSrc ? (
                  <span className="flex h-28 w-full items-center justify-center rounded-xl border border-dashed border-border-soft bg-surface-1 text-text-subtle">
                    <ImagePlus className="h-5 w-5" aria-hidden />
                  </span>
                ) : (
                  <img
                    src={previewSrc}
                    alt=""
                    className="h-28 w-full rounded-xl object-cover"
                    onError={() => setPreviewFailed(true)}
                  />
                )}

                <button
                  type="button"
                  aria-label={messages.removeCover}
                  title={messages.removeCover}
                  onClick={() => setForm((current) => ({ ...current, cover: "" }))}
                  className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-destructive text-destructive-foreground"
                >
                  <X className="h-3.5 w-3.5" aria-hidden />
                </button>
              </span>
            ) : (
              <span className="flex h-28 w-full items-center justify-center rounded-xl border border-dashed border-border-soft bg-surface-1 text-text-subtle">
                <ImagePlus className="h-5 w-5" aria-hidden />
              </span>
            )}

            {onUploadImage && (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-auto rounded-full gap-1.5"
                  disabled={coverUploading}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImagePlus className="h-3.5 w-3.5" aria-hidden />

                  <>{coverUploading ? messages.uploadingCover : messages.uploadCover}</>
                </Button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (file) void uploadCover(file);
                  }}
                />
              </div>
            )}

            <Input aria-label={messages.cover} placeholder={messages.cover} {...field("cover")} />
          </div>

          <Input placeholder={messages.slug} maxLength={120} {...field("slug")} />

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="outline" className="rounded-full" onClick={() => onOpenChange(false)}>
              {messages.cancel}
            </Button>

            <Button
              className="rounded-full"
              disabled={savePending || coverUploading || form.title.trim().length < 3}
              onClick={() => onSave(form)}
            >
              {savePending ? messages.saving : messages.save}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
