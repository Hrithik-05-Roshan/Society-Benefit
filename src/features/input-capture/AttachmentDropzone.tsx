'use client';

import { Camera, FileText, Paperclip, Trash2 } from 'lucide-react';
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
    <li className="cb-cmd-subcard flex items-center justify-between gap-3 p-2.5">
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

function AttachmentPickerHeader(props: {
  readonly disabled: boolean;
  readonly onTriggerFile: () => void;
  readonly onTriggerCamera: () => void;
}) {
  return (
    <div className="space-y-2">
      <span className="block text-sm font-semibold text-slate-900">
        Evidence Files &amp; Camera Photo (Max {MAX_ATTACHMENT_COUNT})
      </span>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={props.onTriggerCamera}
          disabled={props.disabled}
          className="cb-cmd-btn border-blue-200 bg-blue-50 text-blue-900 hover:bg-blue-100"
        >
          <Camera className="h-4 w-4 text-blue-700" aria-hidden="true" />
          Take Photo
        </button>
        <button type="button" onClick={props.onTriggerFile} disabled={props.disabled} className="cb-cmd-btn">
          <Paperclip className="h-4 w-4 text-blue-700" aria-hidden="true" />
          Attach Evidence File
        </button>
      </div>
    </div>
  );
}

function AttachmentList(props: {
  readonly attachments: readonly ClientAttachmentDraft[];
  readonly onRemove: (id: string) => void;
}) {
  return props.attachments.length === 0 ? null : (
    <ul className="space-y-2" aria-label="Attached evidence files">
      {props.attachments.map((att) => (
        <AttachmentListItem key={att.id} attachment={att} onRemove={props.onRemove} />
      ))}
    </ul>
  );
}

interface AttachmentDropzoneProps {
  readonly attachments: readonly ClientAttachmentDraft[];
  readonly onAddAttachments: (drafts: readonly ClientAttachmentDraft[], batchError: string | null) => void;
  readonly onRemoveAttachment: (id: string) => void;
  readonly onError: (message: string | null) => void;
}

function handleFileInputChange(input: HTMLInputElement, props: AttachmentDropzoneProps): void {
  void processSelectedFiles({
    files: input.files,
    existingCount: props.attachments.length,
    onAddBatch: props.onAddAttachments,
    onError: props.onError,
  }).then(() => {
    input.value = '';
  });
}

function AttachmentFormatHint() {
  return (
    <p className="text-xs text-slate-600">
      Supported: PNG, JPEG, WEBP, PDF, WAV, MP3, OGG, WEBM (up to {MAX_ATTACHMENT_MB} MB each). Files are checked by
      byte signature and are not persisted by default.
    </p>
  );
}

export function AttachmentDropzone(props: AttachmentDropzoneProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const cameraRef = useRef<HTMLInputElement | null>(null);
  const count = props.attachments.length;
  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFileInputChange(e.currentTarget, props);
  };
  return (
    <div className="space-y-2">
      <AttachmentPickerHeader
        disabled={count >= MAX_ATTACHMENT_COUNT}
        onTriggerFile={() => fileRef.current?.click()}
        onTriggerCamera={() => cameraRef.current?.click()}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        capture="environment"
        aria-label="Take a photo with mobile camera"
        onChange={onChange}
        className="sr-only"
      />
      <input
        ref={fileRef}
        type="file"
        multiple
        aria-label="Attach photo, PDF document, or audio clip"
        accept={ATTACHMENT_ACCEPT_ATTRIBUTE}
        onChange={onChange}
        className="sr-only"
      />
      <AttachmentFormatHint />
      <AttachmentList attachments={props.attachments} onRemove={props.onRemoveAttachment} />
    </div>
  );
}
