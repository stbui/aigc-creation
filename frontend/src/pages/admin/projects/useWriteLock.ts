import { useCallback, useState } from 'react';
import { useToast } from './hooks';

type WriteOptions = { success: string; failure: string; then?: () => void };
export type WriteRun = <T>(operation: () => Promise<T>, options: WriteOptions) => Promise<boolean>;

export function useWriteLock() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const run = useCallback<WriteRun>(
    async (operation, options) => {
      if (busy) return false;
      setBusy(true);
      try {
        await operation();
        toast.success(options.success);
        options.then?.();
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : options.failure);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [busy, toast],
  );
  return { busy, run };
}
