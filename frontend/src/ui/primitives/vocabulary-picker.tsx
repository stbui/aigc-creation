import { BookOpen } from 'lucide-react';

import { Button } from '~/admin-ui/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '~/admin-ui/components/ui/popover';

export interface TextInputVocabularyItem {
  label: string;
  value: string;
}

export interface VocabularyPickerProps {
  items: ReadonlyArray<TextInputVocabularyItem>;
  label?: string;
  disabled?: boolean;
  onSelect: (item: TextInputVocabularyItem) => void;
}

export function VocabularyPicker({
  items,
  label,
  disabled = false,
  onSelect,
}: VocabularyPickerProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 gap-1 rounded-[var(--radius-tag)] px-2 text-xs"
          disabled={disabled}
        >
          <BookOpen data-icon="inline-start" />
          {label ?? '词库'}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        side="top"
        className="grid max-h-[min(320px,calc(100dvh-32px))] w-[min(360px,calc(100vw-32px))] grid-cols-2 gap-1.5 overflow-y-auto p-2"
      >
        {items.map((item) => (
          <Button
            key={`${item.label}-${item.value}`}
            type="button"
            variant="outline"
            className="h-auto min-h-9 justify-start border-[var(--border)] bg-[var(--card-bg)] px-2.5 py-2 text-left text-xs font-normal leading-5 whitespace-normal hover:border-[var(--brand)] hover:bg-[var(--brand-bg)] hover:text-[color:var(--text-brand-1)]"
            disabled={disabled}
            onClick={() => onSelect(item)}
          >
            <span className="line-clamp-2">{item.label}</span>
          </Button>
        ))}
      </PopoverContent>
    </Popover>
  );
}
