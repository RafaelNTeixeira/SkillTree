'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { seedQuestTemplate } from '@/lib/seed-quest-template';

/**
 * Server Action: seeds a quest template for the currently authenticated
 * user, then redirects the client to refresh the tree list. Called directly
 * from a <form action={startQuestAction}> in the quest gallery.
 */
export async function startQuestAction(templateId: string) {
  const supabase = await createClient();

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData?.user) {
    throw new Error('You must be signed in to start a quest.');
  }

  const result = await seedQuestTemplate(supabase, authData.user.id, templateId);

  revalidatePath('/quests');
  revalidatePath(`/tree/${result.treeId}`);

  return result;
}
