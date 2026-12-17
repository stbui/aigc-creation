import { useRef, useState, type ReactNode } from 'react';
import { ChevronDown, Film, ImagePlus, LayoutGrid, Plus, Sparkles, X } from 'lucide-react';

import { cn } from './components';
import type { SubjectPreset, WorkspaceTab } from './constants';
import { useApp } from './hooks';

export interface SharedModeProps {
  subjects: readonly SubjectPreset[];
  subjectId: string | null;
  onSubjectSelect: (id: string | null) => void;
  onCreateSubject: () => void;
  onHistoryClick: () => void;
  onOpenCloneWorkbench: () => void;
}

export interface ModeWorkbenchProps extends SharedModeProps {
  tab: Exclude<WorkspaceTab, '视频生成'>;
}

export type UploadKind = 'image' | 'video' | 'audio';

export interface LocalFile {
  id: string;
  name: string;
  url: string;
  kind: UploadKind;
}

export function useLocalUploads(accept: string, kind: UploadKind, multiple = true) {
  const [files, setFiles] = useState<LocalFile[]>([]);
  const seq = useRef(0);

  const addFiles = (list: FileList | File[]) => {
    const items: LocalFile[] = Array.from(list).map((file) => {
      seq.current += 1;
      return { id: `local-${seq.current}`, name: file.name, url: URL.createObjectURL(file), kind };
    });
    if (items.length === 0) return;
    setFiles((prev) => (multiple ? [...prev, ...items] : items.slice(-1)));
  };

  const remove = (id: string) =>
    setFiles((prev) => {
      const target = prev.find((file) => file.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((file) => file.id !== id);
    });

  const clear = () =>
    setFiles((prev) => {
      prev.forEach((file) => URL.revokeObjectURL(file.url));
      return [];
    });

  return { files, addFiles, remove, clear };
}

export function LocalUpload({
  label,
  sub,
  accept,
  files,
  onFiles,
  onRemove,
  icon,
}: {
  label: string;
  sub?: string;
  accept: string;
  files: readonly LocalFile[];
  onFiles: (files: FileList | File[]) => void;
  onRemove: (id: string) => void;
  icon?: ReactNode;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div className="grid min-h-[104px] flex-1 content-center justify-items-center gap-2 rounded-[var(--radius-card)] border border-dashed border-[var(--border-hover)] bg-[var(--surface)] px-3 py-3 text-center">
      {files.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2">
          {files.map((file) => (
            <div
              key={file.id}
              className="relative overflow-hidden rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--card-bg)]"
            >
              {file.kind === 'image' && (
                <img src={file.url} alt={file.name} className="size-12 object-cover" />
              )}
              {file.kind === 'video' && <video src={file.url} muted className="size-12 object-cover" />}
              {file.kind === 'audio' && (
                <span className="grid size-12 place-items-center text-[color:var(--brand)]">
                  <Mic size={16} aria-hidden />
                </span>
              )}
              <button
                type="button"
                aria-label={`移除 ${file.name}`}
                className="absolute top-0.5 right-0.5 grid size-4 place-items-center rounded-full border-0 bg-[var(--media-overlay-bg)] text-[color:var(--on-brand)]"
                onClick={() => onRemove(file.id)}
              >
                <X size={10} aria-hidden />
              </button>
            </div>
          ))}
        </div>
      )}
      <button
        type="button"
        className="grid cursor-pointer justify-items-center gap-1 border-0 bg-transparent p-0"
        onClick={() => inputRef.current?.click()}
      >
        {icon ?? <ImagePlus size={20} className="text-[color:var(--text-muted)]" aria-hidden />}
        <span className="text-xs font-medium text-[color:var(--text-body)]">{label}</span>
        {sub && <span className="text-[11px] text-[color:var(--text-desc)]">{sub}</span>}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple
        className="hidden"
        aria-label={label}
        onChange={(event) => {
          if (event.target.files?.length) onFiles(event.target.files);
          event.target.value = '';
        }}
      />
    </div>
  );
}

export function HistoryTile({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      className="grid min-h-[104px] w-[150px] shrink-0 cursor-pointer content-center justify-items-center gap-1.5 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-center text-[color:var(--text-body)] hover:border-[var(--border-hover)] hover:text-[color:var(--brand)]"
      onClick={onClick}
    >
      <Film size={18} className="text-[color:var(--text-muted)]" aria-hidden />
      <span className="text-xs font-medium">历史创作</span>
    </button>
  );
}

export function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        'inline-flex h-8 cursor-pointer items-center rounded-full border px-3 text-xs font-medium whitespace-nowrap transition-colors',
        active
          ? 'border-transparent bg-[var(--wb-text)] text-[color:var(--card-bg)]'
          : 'border-[var(--border)] bg-[var(--surface)] text-[color:var(--text-body)] hover:border-[var(--border-hover)]',
      )}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="grid size-8 cursor-pointer place-items-center rounded-[var(--radius-control)] border-0 bg-transparent text-[color:var(--text-muted)] hover:bg-[var(--surface)] hover:text-[color:var(--brand)]"
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export function ModelCard({
  name,
  badge,
  desc,
  icon,
}: {
  name: string;
  badge?: string;
  desc: string;
  icon?: ReactNode;
}) {
  const { message } = useApp();
  return (
    <button
      type="button"
      className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card-bg)] px-3.5 py-3 text-left shadow-[var(--shadow-card)] transition-colors hover:border-[var(--border-hover)]"
      onClick={() => message.info('模型列表（静态演示）')}
    >
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--brand-bg)] text-[color:var(--brand)]" aria-hidden>
        {icon ?? <Sparkles size={16} />}
      </span>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="flex items-center gap-1.5">
          <strong className="truncate text-[13px] leading-5 font-semibold text-[color:var(--wb-text)]">
            {name}
          </strong>
          {badge && (
            <span className="shrink-0 rounded-[var(--radius-tag)] bg-[var(--brand-bg)] px-1 py-px text-[10px] leading-3 font-semibold text-[color:var(--brand-hover)]">
              {badge}
            </span>
          )}
        </span>
        <span className="line-clamp-1 text-[11px] leading-4 text-[color:var(--text-desc)]">{desc}</span>
      </span>
      <ChevronDown size={16} className="shrink-0 text-[color:var(--text-muted)]" aria-hidden />
    </button>
  );
}

export function SubjectStrip({
  subjects,
  subjectId,
  onSubjectSelect,
  onCreateSubject,
  onOpenGallery,
}: {
  subjects: readonly SubjectPreset[];
  subjectId: string | null;
  onSubjectSelect: (id: string | null) => void;
  onOpenGallery: () => void;
  onCreateSubject: () => void;
}) {
  return (
    <div className="flex gap-2.5 overflow-x-auto pb-1" aria-label="创建主体">
      <button
        type="button"
        className="grid w-[56px] shrink-0 cursor-pointer justify-items-center gap-1 border-0 bg-transparent p-0"
        onClick={onCreateSubject}
      >
        <span className="grid size-10 place-items-center rounded-full border border-dashed border-[var(--border-hover)] bg-[var(--surface)] text-[color:var(--text-desc)]">
          <Plus size={16} aria-hidden />
        </span>
        <span className="truncate text-[11px] leading-4 text-[color:var(--text-body)]">创建主体</span>
      </button>
      {subjects.slice(0, 12).map((subject) => {
        const active = subjectId === subject.id;
        return (
          <button
            key={subject.id}
            type="button"
            aria-pressed={active}
            className="grid w-[56px] shrink-0 cursor-pointer justify-items-center gap-1 border-0 bg-transparent p-0"
            onClick={() => onSubjectSelect(active ? null : subject.id)}
          >
            <img
              src={subject.cover}
              alt=""
              className={cn(
                'size-10 rounded-full border-2 object-cover',
                active ? 'border-[var(--brand)]' : 'border-transparent',
              )}
              loading="lazy"
            />
            <span
              className={cn(
                'w-full truncate text-center text-[11px] leading-4',
                active ? 'font-semibold text-[color:var(--brand-hover)]' : 'text-[color:var(--text-body)]',
              )}
            >
              {subject.name}
            </span>
          </button>
        );
      })}
      <button
        type="button"
        className="grid w-[56px] shrink-0 cursor-pointer justify-items-center gap-1 border-0 bg-transparent p-0"
        aria-label="全部主体"
        onClick={onOpenGallery}
      >
        <span className="grid size-10 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[color:var(--text-body)]">
          <LayoutGrid size={16} aria-hidden />
        </span>
        <span className="text-[11px] leading-4 text-[color:var(--text-body)]">全部</span>
      </button>
    </div>
  );
}

