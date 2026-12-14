import { useState, type ReactNode } from 'react';
import { createStore, useStore } from 'zustand';

export function useSelection() {
  const [selection] = useState(() => {
    const store = createStore<ReadonlySet<string>>(() => new Set<string>());
    function remove(id: string) {
      const next = new Set(store.getState());
      if (next.delete(id)) store.setState(next, true);
    }
    function toggle(id: string) {
      const current = store.getState();
      if (current.has(id)) return remove(id);
      store.setState(new Set(current).add(id), true);
    }
    function clear() {
      if (store.getState().size) store.setState(new Set<string>(), true);
    }
    return { store, toggle, clear, remove, read: store.getState };
  });
  return selection;
}

export type Selection = ReturnType<typeof useSelection>;

export function useSelected(selection: Selection, id: string) {
  return useStore(selection.store, (ids) => ids.has(id));
}

/** 只有批量操作区需要汇总，页面和网格无需订阅整组选中项。 */
export function SelectionSummary({ selection, downloadable, children }: {
  selection: Selection;
  downloadable?: ReadonlySet<string>;
  children: (count: number, downloadableCount: number) => ReactNode;
}) {
  const count = useStore(selection.store, (ids) => ids.size);
  const downloadableCount = useStore(selection.store, (ids) => {
    if (!downloadable) return 0;
    let total = 0;
    for (const id of ids) if (downloadable.has(id)) total += 1;
    return total;
  });
  return children(count, downloadableCount);
}
