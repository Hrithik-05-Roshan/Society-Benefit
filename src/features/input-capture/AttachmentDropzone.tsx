'use client';

import { FileText, Paperclip, Trash2 } from 'lucide-react';
import Image from 'next/image';
import { useRef } from 'react';
import { ATTACHMENT_ACCEPT_ATTRIBUTE, MAX_ATTACHMENT_COUNT, MAX_ATTACHMENT_MB } from '@/shared/validation/constants';
import { convertFileToDraft, type ClientAttachmentDraft } from './attachment-utils';

function AttachmentListItem(props: {
  readonly attachment: ClientAttachmentDraft;
  readonly onRemove: (id: string) => void;
}) {
  const { attachment } = props;
  return (
    <li className="flex items-center justify-between gap-3 rounded-md border border-slate-200 bg-slate-50 p-2">
      <div className="flex min-w-0 items-center gap-2.5">
        {attachment.previewUrl && attachment.previewUrl.startsWith('blob:') ? (
          <Image
            src={attachment.previewUrl}
            alt={`Preview of attached evidence ${attachment.fileName}`}
            width={40}
            height={40}
            unoptimized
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

async function convertFilesToDrafts(files: readonly File[]): Promise<{
  readonly drafts: ClientAttachmentDraft[];
  readonly error: string | null;
}> {
  const settled = await Promise.allSettled(files.map((file) => convertFileToDraft(file)));
  const drafts: ClientAttachmentDraft[] = [];
  const errors: string[] = [];

  for (const result of settled) {
    if (result.status === 'fulfilled') {
      drafts.push(result.value);
    } else {
      const reason: unknown = result.reason;
      errors.push(reason instanceof Error ? reason.message : 'Unable to attach file.');
    }
  }

  return {
    drafts,
    error: errors.length > 0 ? errors.join(' ') : null,
  };
}

async function processSelectedFiles(params: {
  readonly files: FileList | null;
  readonly existingCount: number;
  readonly onAddBatch: (drafts: readonly ClientAttachmentDraft[], batchError: string | null) => void;
  readonly onError: (msg: string | null) => void;
}): Promise<void> {
  if (!params.files || params.files.length === 0) {
    return;
  }
  if (params.existingCount + params.files.length > MAX_ATTACHMENT_COUNT) {
    params.onError(`You can attach up to ${String(MAX_ATTACHMENT_COUNT)} files per triage request.`);
    return;
  }
  const { drafts, error } = await convertFilesToDrafts(Array.from(params.files));
  if (drafts.length > 0) {
    params.onAddBatch(drafts, error);
    return;
  }
  if (error) {
    params.onError(error);
  }
}

function AttachmentPickerHeader(props: { readonly disabled: boolean; readonly onTrigger: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-sm font-semibold text-slate-900">
        Photos, Documents, or Audio Clips (Optional, max {MAX_ATTACHMENT_COUNT})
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
  readonly onAddAttachments: (drafts: readonly ClientAttachmentDraft[], batchError: string | null) => void;
  readonly onRemoveAttachment: (id: string) => void;
  readonly onError: (message: string | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  return (
    <div className="space-y-2">
      <AttachmentPickerHeader
        disabled={props.attachments.length >= MAX_ATTACHMENT_COUNT}
        onTrigger={() => inputRef.current?.click()}
      />
      <input
        ref={inputRef}
        type="file"
        multiple
        aria-label="Attach photo, PDF document, or audio clip"
        accept={ATTACHMENT_ACCEPT_ATTRIBUTE}
        onChange={(e) => {
          void processSelectedFiles({
            files: e.target.files,
            existingCount: props.attachments.length,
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
        Supported: PNG, JPEG, WEBP, PDF, WAV, MP3, OGG, WEBM (up to {MAX_ATTACHMENT_MB} MB each). Files are checked by
        byte signature and are not persisted by default.
      </p>
      <AttachmentList attachments={props.attachments} onRemove={props.onRemoveAttachment} />
    </div>
  );
}
