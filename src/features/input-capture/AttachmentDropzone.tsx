'use client';

import { FileText, Paperclip, Trash2 } from 'lucide-react';
import { useRef } from 'react';
import { MAX_ATTACHMENT_MB, MAX_ATTACHMENTS_COUNT } from '@/shared/validation/file-signature';
import { convertFileToDraft, type ClientAttachmentDraft } from './attachment-utils';

function AttachmentListItem(props: {
  readonly attachment: ClientAttachmentDraft;
  readonly onRemove: (id: string) => void;
}) {
  const { attachment } = props;
  return (
    <li className="flex items-center justify-between gap-3 rounded-md border border-slate-200 bg-slate-50 p-2">
      <div className="flex min-w-0 items-center gap-2.5">
        {attachment.previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={attachment.previewUrl}
            alt={`Preview of attached evidence ${attachment.fileName}`}
            className="h-10 w-10 shrink-0 rounded object-cover"
          />
        ) : (
          <FileText className="h-5 w-5 shrink-0 text-slate-600" aria-hidden="true" />
        )}
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-slate-900">{attachment.fileName}</p>
          <p className="text-xs text-slate-600">
            {attachment.mimeType} · {Math.max(1, Math.round(attachment.sizeBytes / 1024))} KB
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          props.onRemove(attachment.id);
        }}
        aria-label={`Remove attachment ${attachment.fileName}`}
        className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-md text-slate-700 hover:bg-slate-200 hover:text-red-700"
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
      </button>
    </li>
  );
}

async function convertFilesToDrafts(
  files: readonly File[],
  onError: (msg: string) => void,
): Promise<ClientAttachmentDraft[]> {
  const drafts: ClientAttachmentDraft[] = [];
  for (const file of files) {
    try {
      drafts.push(await convertFileToDraft(file));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to attach file.');
    }
  }
  return drafts;
}

async function processSelectedFiles(params: {
  readonly files: FileList | null;
  readonly existingCount: number;
  readonly onAdd?: ((draft: ClientAttachmentDraft) => void) | undefined;
  readonly onAddBatch?: ((drafts: readonly ClientAttachmentDraft[]) => void) | undefined;
  readonly onError: (msg: string) => void;
}): Promise<void> {
  if (!params.files || params.files.length === 0) {
    return;
  }
  if (params.existingCount + params.files.length > MAX_ATTACHMENTS_COUNT) {
    params.onError(
      `You can attach up to ${String(MAX_ATTACHMENTS_COUNT)} files per triage request.`,
    );
    return;
  }
  const drafts = await convertFilesToDrafts(Array.from(params.files), params.onError);
  if (drafts.length === 0) {
    return;
  }
  if (params.onAddBatch) {
    params.onAddBatch(drafts);
    return;
  }
  for (const draft of drafts) {
    params.onAdd?.(draft);
  }
}

function AttachmentPickerHeader(props: {
  readonly disabled: boolean;
  readonly onTrigger: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-sm font-semibold text-slate-900">
        Photos, Documents, or Audio Clips (Optional, max {MAX_ATTACHMENTS_COUNT})
      </span>
      <button
        type="button"
        onClick={props.onTrigger}
        disabled={props.disabled}
        className="inline-flex min-h-10 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Paperclip className="h-4 w-4 text-blue-700" aria-hidden="true" />
        Attach Evidence File
      </button>
    </div>
  );
}

function AttachmentList(props: {
  readonly attachments: readonly ClientAttachmentDraft[];
  readonly onRemove: (id: string) => void;
}) {
  if (props.attachments.length === 0) {
    return null;
  }
  return (
    <ul className="space-y-2" aria-label="Attached evidence files">
      {props.attachments.map((att) => (
        <AttachmentListItem key={att.id} attachment={att} onRemove={props.onRemove} />
      ))}
    </ul>
  );
}

export function AttachmentDropzone(props: {
  readonly attachments: readonly ClientAttachmentDraft[];
  readonly onAddAttachment?: (draft: ClientAttachmentDraft) => void;
  readonly onAddAttachments?: (drafts: readonly ClientAttachmentDraft[]) => void;
  readonly onRemoveAttachment: (id: string) => void;
  readonly onError: (message: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  return (
    <div className="space-y-2">
      <AttachmentPickerHeader
        disabled={props.attachments.length >= MAX_ATTACHMENTS_COUNT}
        onTrigger={() => inputRef.current?.click()}
      />
      <input
        ref={inputRef}
        type="file"
        multiple
        aria-label="Attach photo, PDF document, or audio clip"
        accept=".png,.jpg,.jpeg,.webp,.pdf,.wav,.mp3,.ogg,.webm,image/png,image/jpeg,image/webp,application/pdf,audio/*"
        onChange={(e) => {
          void processSelectedFiles({
            files: e.target.files,
            existingCount: props.attachments.length,
            onAdd: props.onAddAttachment,
            onAddBatch: props.onAddAttachments,
            onError: props.onError,
          }).then(() => {
            if (inputRef.current) {
              inputRef.current.value = '';
            }
          });
        }}
        className="sr-only"
      />
      <p className="text-xs text-slate-600">
        Supported: PNG, JPEG, WEBP, PDF, WAV, MP3, OGG, WEBM (up to {MAX_ATTACHMENT_MB} MB each).
        Files are checked by byte signature and are not persisted by default.
      </p>
      <AttachmentList attachments={props.attachments} onRemove={props.onRemoveAttachment} />
    </div>
  );
}
