"use server";

import { createClient } from "@supabase/supabase-js";
import { nanoid } from "nanoid";

// T-02-07: SUPABASE_SERVICE_ROLE_KEY server-only — "use server" prevents client bundling
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const BUCKET = "issue-photos";

/**
 * Upload a base64 JPEG photo to Supabase Storage.
 * Returns the public URL for the uploaded file.
 * File names: issues/{12-char nanoid}.jpg
 */
export async function uploadPhoto(
  fileBase64: string,
  filename?: string
): Promise<string> {
  const path = filename ?? `issues/${nanoid(12)}.jpg`;
  const buffer = Buffer.from(fileBase64, "base64");

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, buffer, { contentType: "image/jpeg", upsert: false });

  if (error) {
    throw new Error(`Upload failed: ${error.message}`);
  }

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

/**
 * Upload a resolution photo (base64 JPEG) to Supabase Storage.
 * Uses same bucket as report photos but under "resolutions/" path.
 * Returns the public URL.
 */
export async function uploadResolutionPhoto(fileBase64: string): Promise<string> {
  const path = `resolutions/${nanoid(12)}.jpg`;
  const buffer = Buffer.from(fileBase64, "base64");

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, buffer, { contentType: "image/jpeg", upsert: false });

  if (error) {
    throw new Error(`Resolution photo upload failed: ${error.message}`);
  }

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

/**
 * Generate a signed upload URL for direct client upload (alternative pattern).
 * Use when bypassing the Server Action base64 path for large files.
 */
export async function getSignedUploadUrl(
  filename: string
): Promise<{ signedUrl: string; token: string; path: string }> {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUploadUrl(filename);

  if (error || !data) {
    throw new Error(`Failed to create signed URL: ${error?.message}`);
  }

  return { signedUrl: data.signedUrl, token: data.token, path: data.path };
}
