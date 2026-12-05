import { create } from 'zustand';
import { useCloset } from '../store';
import type { AvatarLook, Garment, Outfit } from '../types';
import { PHOTO_BUCKET, supabase } from './supabase';

type Status = 'off' | 'signed-out' | 'syncing' | 'synced' | 'error';
export const useSync = create<{ status: Status; email?: string; error?: string }>(() => ({
  status: supabase ? 'signed-out' : 'off',
}));

interface GarmentRow {
  id: string; name: string; category: Garment['category']; shape: Garment['shape']; color: string; accent: string | null;
  pattern: Garment['pattern']; vibes: Garment['vibes']; photo_path: string | null; created_at?: string;
}

const toRow = (g: Garment) => ({
  id: g.id, name: g.name.slice(0, 80), category: g.category, shape: g.shape, color: g.color, accent: g.accent ?? null,
  pattern: g.pattern, vibes: g.vibes, photo_path: g.photoPath ?? null, updated_at: new Date().toISOString(),
});
const fromRow = (r: GarmentRow): Garment => ({
  id: r.id, name: r.name, category: r.category, shape: r.shape, color: r.color, accent: r.accent ?? undefined,
  pattern: r.pattern, vibes: r.vibes ?? [], photoPath: r.photo_path ?? undefined,
});
/** What we compare to decide whether a garment needs re-uploading. */
const fingerprint = (g: Garment) => JSON.stringify(toRow({ ...g, photoUri: undefined }), (k, v) => (k === 'updated_at' ? undefined : v));

let uid: string | null = null;
let applyingRemote = false;
let synced = new Map<string, string>(); // id -> fingerprint of what the server has
let profileTimer: ReturnType<typeof setTimeout> | undefined;

type CS = ReturnType<typeof useCloset.getState>;
function applyRemote(patch: Partial<CS> | ((s: CS) => Partial<CS>)) {
  applyingRemote = true;
  try { useCloset.setState(patch); } finally { applyingRemote = false; }
}

async function uploadPhoto(userId: string, g: Garment): Promise<string | undefined> {
  if (!supabase || !g.photoUri || g.photoPath) return g.photoPath;
  try {
    const blob = await (await fetch(g.photoUri)).arrayBuffer();
    const type = g.photoUri.startsWith('data:image/png') || g.photoUri.endsWith('.png') ? 'image/png' : 'image/jpeg';
    const path = `${userId}/${g.id}.${type === 'image/png' ? 'png' : 'jpg'}`;
    const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, blob, { contentType: type, upsert: true });
    if (error) throw error;
    return path;
  } catch (e) {
    console.warn('photo upload failed, keeping the garment without a cloud photo', e);
    return undefined;
  }
}

async function pushGarment(userId: string, g: Garment): Promise<Garment> {
  const photoPath = await uploadPhoto(userId, g);
  const next = { ...g, photoPath };
  const { error } = await supabase!.from('garments').upsert(toRow(next));
  if (error) throw error;
  synced.set(g.id, fingerprint(next));
  return next;
}

async function deleteGarment(id: string, photoPath?: string) {
  await supabase!.from('garments').delete().eq('id', id);
  if (photoPath) await supabase!.storage.from(PHOTO_BUCKET).remove([photoPath]);
  synced.delete(id);
}

async function pushProfile() {
  if (!supabase || !uid) return;
  const { look, outfit, auraId } = useCloset.getState();
  const { error } = await supabase.from('profiles').upsert({
    user_id: uid, look, outfit, aura_id: auraId ?? null, updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

async function run(task: () => Promise<unknown>) {
  useSync.setState({ status: 'syncing', error: undefined });
  try {
    await task();
    useSync.setState({ status: 'synced' });
  } catch (e: any) {
    console.warn('sync error', e);
    useSync.setState({ status: 'error', error: e?.message ?? String(e) });
  }
}

/** First sync after sign-in: upload anything made while signed out, then take the cloud copy. */
async function initialSync(userId: string) {
  const [g, p] = await Promise.all([
    supabase!.from('garments').select('*').order('created_at', { ascending: false }),
    supabase!.from('profiles').select('*').maybeSingle(),
  ]);
  if (g.error) throw g.error;
  if (p.error) throw p.error;
  const cloud = (g.data as GarmentRow[]).map(fromRow);
  synced = new Map(cloud.map((c) => [c.id, fingerprint(c)]));

  const cloudIds = new Set(cloud.map((c) => c.id));
  const localOnly = useCloset.getState().userItems.filter((l) => !cloudIds.has(l.id));
  const uploaded: Garment[] = [];
  for (const l of localOnly) uploaded.push(await pushGarment(userId, l));

  const profile = p.data as { look: AvatarLook; outfit: Outfit; aura_id: string | null } | null;
  applyRemote({
    userItems: [...uploaded, ...cloud],
    ...(profile && Object.keys(profile.look ?? {}).length
      ? { look: profile.look, outfit: profile.outfit, auraId: profile.aura_id ?? undefined }
      : {}),
  });
  if (!profile) await pushProfile();
}

/** Starts listening to auth + store changes. Returns a cleanup function. */
export function startSync(): () => void {
  if (!supabase) return () => {};

  const onUser = (id: string | null, email?: string) => {
    if (id === uid) return;
    uid = id;
    synced = new Map();
    if (!id) { useSync.setState({ status: 'signed-out', email: undefined }); return; }
    useSync.setState({ email });
    run(() => initialSync(id));
  };

  supabase.auth.getSession().then(({ data }) => onUser(data.session?.user.id ?? null, data.session?.user.email));
  const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
    // defer: calling supabase inside this callback can deadlock the auth lock
    setTimeout(() => onUser(session?.user.id ?? null, session?.user.email), 0);
  });

  const unsubStore = useCloset.subscribe((state, prev) => {
    if (applyingRemote || !uid) return;
    const userId = uid;
    if (state.userItems !== prev.userItems) {
      const now = new Map(state.userItems.map((g) => [g.id, g]));
      const changed = state.userItems.filter((g) => synced.get(g.id) !== fingerprint(g));
      const removed = prev.userItems.filter((g) => !now.has(g.id));
      if (changed.length || removed.length) {
        run(async () => {
          for (const r of removed) await deleteGarment(r.id, r.photoPath);
          for (const c of changed) {
            const pushed = await pushGarment(userId, c);
            if (pushed.photoPath !== c.photoPath) {
              applyRemote((s) => ({ userItems: s.userItems.map((u) => (u.id === c.id ? { ...u, photoPath: pushed.photoPath } : u)) }));
            }
          }
        });
      }
    }
    if (state.look !== prev.look || state.outfit !== prev.outfit || state.auraId !== prev.auraId) {
      clearTimeout(profileTimer);
      profileTimer = setTimeout(() => run(pushProfile), 800);
    }
  });

  return () => {
    authSub.subscription.unsubscribe();
    unsubStore();
  };
}
