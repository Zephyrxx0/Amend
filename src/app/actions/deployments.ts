"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/services/auth.service";
import { createDeployment } from "@/lib/services/deployment.service";

const createDeploymentSchema = z.object({
  alertId: z.string().min(1),
  resourceType: z.string().min(1).max(100),
  notes: z.string().max(1000).nullable(),
});

export async function createDeploymentAction(
  input: z.infer<typeof createDeploymentSchema>
): Promise<{ success: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user?.id) return { success: false, error: "Not authenticated" };
  const parsed = createDeploymentSchema.safeParse(input);
  if (!parsed.success)
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  try {
    await createDeployment(parsed.data);
    revalidatePath("/municipal");
    return { success: true };
  } catch (err) {
    return { success: false, error: (err as Error).message };
  }
}
