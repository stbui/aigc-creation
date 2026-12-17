import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Textarea,
  cn,
} from './components';
import { PROMPT_CATEGORIES, PROMPT_TEMPLATES, type PromptTemplate } from './constants';

interface PromptLibraryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 当前输入框内容（保存当前输入弹窗预览用） */
  prompt: string;
  myTemplates: readonly PromptTemplate[];
  onAddManual: (title: string, desc: string) => void;
  onInsert: (template: PromptTemplate) => void;
}

/** 预制提示词模板库弹窗（51 条模板 + 分类筛选 + 搜索 + 我的模板）。 */
export function PromptLibraryModal({
  open,
  onOpenChange,
  prompt,
  myTemplates,
  onAddManual,
  onInsert,
}: PromptLibraryModalProps) {
  const [tab, setTab] = useState<'all' | 'mine'>('all');
  const [category, setCategory] = useState<string>('');
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [saveOpen, setSaveOpen] = useState(false);
  const [saveName, setSaveName] = useState('');

  const list = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (tab === 'mine') {
      return myTemplates.filter(
        (item) =>
          !keyword ||
          item.title.toLowerCase().includes(keyword) ||
          item.desc.toLowerCase().includes(keyword),
      );
    }
    return PROMPT_TEMPLATES.filter((item) => {
      if (category && item.category !== category) return false;
      if (!keyword) return true;
      return (
        item.title.toLowerCase().includes(keyword) ||
        item.desc.toLowerCase().includes(keyword) ||
        item.category.toLowerCase().includes(keyword)
      );
    });
  }, [tab, category, query, myTemplates]);

  const submitManual = () => {
    const title = newTitle.trim();
    const desc = newDesc.trim();
    if (!title || !desc) return;
    onAddManual(title, desc);
    setNewTitle('');
    setNewDesc('');
    setCreating(false);
    setTab('mine');
  };

  const submitSave = () => {
    const name = saveName.trim();
    const content = prompt.trim();
    if (!name || !content) return;
    onAddManual(name, content);
    setSaveOpen(false);
    setSaveName('');
    setTab('mine');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="grid max-h-[88vh] w-[min(940px,calc(100vw-32px))] max-w-none grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:max-w-[940px]">
        <DialogHeader className="flex flex-row items-center justify-between gap-3 border-b border-[var(--border-soft)] px-5 py-4">
          <div className="flex min-w-0 items-center gap-2">
            <DialogTitle className="text-base font-bold text-[color:var(--wb-text)]">
              提示词模板
            </DialogTitle>
            <span className="inline-flex h-[18px] items-center rounded-full bg-[var(--surface)] px-2 text-[11px] font-semibold text-[color:var(--text-desc)] tabular-nums">
              {PROMPT_TEMPLATES.length}
            </span>
            <span className="rounded-full bg-[var(--surface)] px-2 py-0.5 text-[11px] text-[color:var(--text-body)]">
              视频
            </span>
          </div>
          <DialogDescription className="sr-only">
            选择一个提示词模板填入视频创作工作台
          </DialogDescription>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 rounded-[var(--radius-control)] text-xs"
              onClick={() => {
                setSaveName('');
                setSaveOpen(true);
              }}
            >
              保存当前输入
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-8 gap-1 rounded-[var(--radius-control)] text-xs"
              onClick={() => {
                setNewTitle('');
                setNewDesc('');
                setCreating(true);
              }}
            >
              <Plus size={13} aria-hidden />
              手动新建
            </Button>
          </div>
        </DialogHeader>

        <div className="flex min-h-0 flex-col gap-3 overflow-y-auto px-5 py-4">
          <div className="flex items-center gap-2 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface)] px-3">
            <Search size={15} className="shrink-0 text-[color:var(--text-muted)]" aria-hidden />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索行业、场景或提示词..."
              aria-label="搜索提示词模板"
              className="h-9 border-0 bg-transparent px-0 text-xs shadow-none focus-visible:ring-0"
            />
          </div>

          <div className="flex items-center gap-1.5">
            {([
              ['all', '全部推荐'],
              ['mine', '我的模板'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                className={cn(
                  'inline-flex h-[30px] cursor-pointer items-center rounded-full px-3 text-[13px] transition-colors',
                  tab === key
                    ? 'bg-[var(--text-strong)] font-semibold text-[color:var(--card-bg)]'
                    : 'bg-transparent font-medium text-[color:var(--text-desc)] hover:text-[color:var(--wb-text)]',
                )}
                onClick={() => {
                  setTab(key);
                  if (key === 'all') setCategory('');
                }}
              >
                {label}
                {key === 'mine' && myTemplates.length > 0 ? ` ${myTemplates.length}` : ''}
              </button>
            ))}
          </div>

          {tab === 'all' && (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="模板分类">
              {PROMPT_CATEGORIES.map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={category === name}
                  className={cn(
                    'cursor-pointer rounded-full border px-2.5 py-1 text-[11px] transition-colors',
                    category === name
                      ? 'border-transparent bg-[var(--text-strong)] font-semibold text-[color:var(--card-bg)]'
                      : 'border-[var(--border)] bg-[var(--card-bg)] text-[color:var(--text-body)] hover:border-[var(--border-hover)]',
                  )}
                  onClick={() => setCategory(name)}
                >
                  {name}
                </button>
              ))}
            </div>
          )}

          {list.length === 0 ? (
            <div className="grid min-h-[220px] place-items-center rounded-[var(--radius-card)] border border-dashed border-[var(--border)] text-xs text-[color:var(--text-desc)]">
              {tab === 'mine' ? '暂无我的模板，点击「保存当前输入」或「手动新建」创建' : '没有匹配的提示词模板'}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2.5 max-[900px]:grid-cols-2 max-[640px]:grid-cols-1">
              {list.map((template) => (
                <article
                  key={template.id}
                  className="grid gap-1.5 rounded-[14px] border border-transparent bg-[var(--surface)] p-3 transition-colors hover:border-[var(--border-hover)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="pt-1 text-[11px] leading-4 text-[color:var(--text-desc)]">
                      {template.category || '我的模板'}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      className="h-7 shrink-0 rounded-full px-3 text-xs"
                      onClick={() => onInsert(template)}
                    >
                      填入
                    </Button>
                  </div>
                  <strong className="text-[13px] leading-[18px] font-semibold text-[color:var(--wb-text)]">
                    {template.title}
                  </strong>
                  <p className="m-0 line-clamp-2 text-xs leading-4 text-[color:var(--text-desc)]">
                    {template.desc}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* 保存当前输入弹窗 */}
        {saveOpen && (
          <div
            className="absolute inset-0 z-20 grid place-items-center bg-[rgba(17,17,17,0.42)] p-4"
            role="dialog"
            aria-modal="true"
            aria-label="保存当前输入"
          >
            <div className="grid w-[min(440px,100%)] gap-3 rounded-[16px] border border-[var(--border-soft)] bg-[var(--card-bg)] p-5 shadow-[var(--shadow-3)]">
              <div className="grid gap-1">
                <strong className="text-base font-bold text-[color:var(--wb-text)]">保存当前输入</strong>
                <p className="m-0 text-xs leading-4 text-[color:var(--text-desc)]">
                  会保存输入框里的文字，关闭弹窗后仍可继续修改。
                </p>
              </div>
              <label className="grid gap-1.5">
                <span className="text-xs font-medium text-[color:var(--text-body)]">模板名称</span>
                <Input
                  value={saveName}
                  onChange={(event) => setSaveName(event.target.value)}
                  placeholder="模板名称"
                  aria-label="模板名称"
                  className="h-9 text-xs"
                  autoFocus
                />
              </label>
              <div className="grid gap-1.5">
                <span className="text-xs font-medium text-[color:var(--text-body)]">将保存的内容</span>
                <div className="max-h-[160px] overflow-y-auto rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface)] p-2.5 text-xs leading-5 whitespace-pre-wrap text-[color:var(--text-body)]">
                  {prompt.trim() || '（输入框为空）'}
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs"
                  onClick={() => setSaveOpen(false)}
                >
                  取消
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="h-8 text-xs"
                  disabled={!saveName.trim() || !prompt.trim()}
                  onClick={submitSave}
                >
                  保存
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* 手动新建弹窗 */}
        {creating && (
          <div
            className="absolute inset-0 z-20 grid place-items-center bg-[rgba(17,17,17,0.42)] p-4"
            role="dialog"
            aria-modal="true"
            aria-label="新建常用模板"
          >
            <div className="grid w-[min(480px,100%)] gap-3 rounded-[16px] border border-[var(--border-soft)] bg-[var(--card-bg)] p-5 shadow-[var(--shadow-3)]">
              <div className="grid gap-1">
                <strong className="text-base font-bold text-[color:var(--wb-text)]">新建常用模板</strong>
                <p className="m-0 text-xs leading-4 text-[color:var(--text-desc)]">
                  自己写一段提示词，保存后随时一键填入。
                </p>
              </div>
              <label className="grid gap-1.5">
                <span className="text-xs font-medium text-[color:var(--text-body)]">模板名称</span>
                <Input
                  value={newTitle}
                  onChange={(event) => setNewTitle(event.target.value)}
                  placeholder="模板名称"
                  aria-label="模板名称"
                  className="h-9 text-xs"
                  autoFocus
                />
              </label>
              <label className="grid gap-1.5">
                <span className="text-xs font-medium text-[color:var(--text-body)]">提示词内容</span>
                <Textarea
                  value={newDesc}
                  onChange={(event) => setNewDesc(event.target.value)}
                  placeholder="提示词内容"
                  aria-label="提示词内容"
                  className="min-h-[110px] text-xs leading-5"
                />
              </label>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs"
                  onClick={() => setCreating(false)}
                >
                  取消
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="h-8 text-xs"
                  disabled={!newTitle.trim() || !newDesc.trim()}
                  onClick={submitManual}
                >
                  添加
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
