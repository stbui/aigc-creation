import { useState, type Dispatch, type SetStateAction } from 'react';
import { createStore, useStore } from 'zustand';

type FieldSetters<T> = { [K in keyof T]: Dispatch<SetStateAction<T[K]>> };

/** 固定字段的页面草稿。每个实例只初始化一次，字段更新函数保持稳定。 */
export function useToolDraft<T extends object>(initial: () => T): readonly [T, FieldSetters<T>, () => T];
export function useToolDraft<T extends object, U>(
  initial: () => T,
  selector: (state: T) => U,
): readonly [U, FieldSetters<T>, () => T];
export function useToolDraft<T extends object, U>(
  initial: () => T,
  selector?: (state: T) => U,
) {
  const [{ store, setters }] = useState(() => {
    const store = createStore<T>(() => initial());
    const setters = {} as FieldSetters<T>;

    function bindField<K extends keyof T>(key: K) {
      setters[key] = (change: SetStateAction<T[K]>) => {
        store.setState((previous: T) => {
          const value = typeof change === 'function'
            ? (change as (current: T[K]) => T[K])(previous[key])
            : change;
          if (Object.is(previous[key], value)) return previous;
          return { ...previous, [key]: value };
        }, true);
      };
    }

    for (const key in store.getInitialState()) bindField(key);
    return { store, setters };
  });

  const selected = useStore(store, (state): T | U => selector ? selector(state) : state);
  return [selected, setters, store.getState] as const;
}
