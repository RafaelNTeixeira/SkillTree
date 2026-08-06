'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { startQuestAction } from '@/app/actions/seed-quest';

export function StartQuestButton({ templateId }: { templateId: string }) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleClick() {
    setIsPending(true);
    setErrorMessage(null);
    try {
      const result = await startQuestAction(templateId);
      router.push(`/tree/${result.treeId}`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to start quest.');
      setIsPending(false);
    }
  }

  return (
    <div className="mt-4">
      <button
        onClick={handleClick}
        disabled={isPending}
        className="w-full rounded-lg bg-amber-500 px-3 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? 'Starting…' : 'Start Quest'}
      </button>
      {errorMessage && <p className="mt-2 text-xs text-red-400">{errorMessage}</p>}
    </div>
  );
}
