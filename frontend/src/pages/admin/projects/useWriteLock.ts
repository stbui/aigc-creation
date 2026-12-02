import { useCallback, useState } from 'react';
import { useToast } from './hooks';

type WriteOptions = { success: string; failure: string; then?: () => void };
export type WriteRun = <T>(operation: () => Promise<T>, options: WriteOptions) => Promise<T | null>;

export function useWriteLock() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const run = useCallback<WriteRun>(
    async (operation, options) => {
      if (busy) return null;
      setBusy(true);
      try {
        const result = await operation();
        toast.success(options.success);
        options.then?.();
        return result;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : options.failure);
        return null;
      } finally {
        setBusy(false);
      }
    },
    [busy, toast],
  );
  return { busy, run };
}
