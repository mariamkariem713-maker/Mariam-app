import { supabase } from './supabase';

const AVATAR_BUCKET = 'avatars';

// Load the signed-in user's profile row (creates an empty one if it is missing)
export async function fetchProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, phone, address, avatar_url')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  if (data) return data;

  // Row missing (e.g. account created before the trigger existed): create it
  const { data: created, error: insertError } = await supabase
    .from('profiles')
    .insert({ id: userId })
    .select('id, full_name, phone, address, avatar_url')
    .single();
  if (insertError) throw insertError;
  return created;
}

// Save name / phone / address (and optionally avatar_url)
export async function updateProfile(userId, fields) {
  const { data, error } = await supabase
    .from('profiles')
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select('id, full_name, phone, address, avatar_url')
    .single();
  if (error) throw error;
  return data;
}

// Upload a picked image to Storage and return its public URL.
// The file path is always "<user id>/avatar.jpg" and upsert:true replaces the old picture,
// so each user only ever has ONE file, and the storage policy lets only the owner write it.
export async function uploadAvatar(userId, asset) {
  const path = `${userId}/avatar.jpg`;
  const contentType = asset.mimeType || 'image/jpeg';

  const response = await fetch(asset.uri);
  const bytes = await response.arrayBuffer();

  const { error } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(path, bytes, { contentType, upsert: true });
  if (error) throw error;

  const { data } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path);
  // "?v=" changes the address so the app shows the new picture instead of a cached one
  return `${data.publicUrl}?v=${Date.now()}`;
}
