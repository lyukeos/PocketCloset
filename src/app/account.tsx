import { router } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Chip, Screen, ui } from '../components/ui';
import { supabase } from '../lib/supabase';
import { useSync } from '../lib/sync';
import { colors } from '../theme';

const STATUS: Record<string, string> = {
  syncing: 'syncing your closet…', synced: 'your closet is saved to the cloud ♡', error: 'sync hit a snag',
};

export default function AccountScreen() {
  const { status, email: signedInAs, error: syncError } = useSync();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string>();

  if (!supabase) {
    return (
      <Screen title="Compte" subtitle="cloud sync is off in this build">
        <Text style={s.body}>Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_KEY to .env.local to turn on accounts and sync. Your closet still saves on this device.</Text>
      </Screen>
    );
  }

  const submit = async () => {
    setBusy(true); setMsg(undefined);
    const { data, error } = mode === 'in'
      ? await supabase!.auth.signInWithPassword({ email: email.trim(), password })
      : await supabase!.auth.signUp({ email: email.trim(), password });
    setBusy(false);
    if (error) return setMsg(/fetch/i.test(error.message) ? "Can't reach the server. Check your connection and try again." : error.message);
    if (mode === 'up' && !data.session) return setMsg('Check your email to confirm your account, then sign in ✉️');
    router.back();
  };

  if (signedInAs) {
    return (
      <Screen title="Compte" subtitle={signedInAs}>
        <View style={s.card}>
          {status === 'syncing' && <ActivityIndicator color={colors.roseDeep} />}
          <Text style={s.body}>{STATUS[status] ?? ''}</Text>
          {syncError && <Text style={s.err}>{syncError}</Text>}
        </View>
        <Pressable style={[ui.soft, { marginTop: 16 }]} onPress={() => supabase!.auth.signOut()}>
          <Text style={ui.softText}>sign out</Text>
        </Pressable>
      </Screen>
    );
  }

  return (
    <Screen title="Compte" subtitle="sign in to keep your closet on every device">
      <View style={[ui.row, { marginBottom: 12 }]}>
        <Chip label="sign in" on={mode === 'in'} onPress={() => setMode('in')} />
        <Chip label="create account" on={mode === 'up'} onPress={() => setMode('up')} />
      </View>
      <TextInput style={s.input} placeholder="email" placeholderTextColor={colors.inkSoft} autoCapitalize="none"
        keyboardType="email-address" autoComplete="email" value={email} onChangeText={setEmail} />
      <TextInput style={s.input} placeholder="password (6+ characters)" placeholderTextColor={colors.inkSoft}
        secureTextEntry autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={password} onChangeText={setPassword} onSubmitEditing={submit} />
      {msg && <Text style={s.err}>{msg}</Text>}
      <Pressable style={[ui.primary, { marginTop: 14, opacity: busy ? 0.6 : 1 }]} disabled={busy} onPress={submit}>
        <Text style={ui.primaryText}>{busy ? '…' : mode === 'in' ? 'sign in' : 'create account'}</Text>
      </Pressable>
      <Text style={[s.body, { marginTop: 16 }]}>Pieces you've already added on this device are uploaded when you sign in.</Text>
    </Screen>
  );
}

const s = StyleSheet.create({
  input: { width: '100%', borderWidth: 1.5, borderColor: colors.blush, borderRadius: 14, padding: 12, backgroundColor: '#fff', color: colors.ink, fontSize: 16, marginTop: 10 },
  body: { color: colors.inkSoft, textAlign: 'center', fontSize: 14 },
  err: { color: colors.roseDeep, marginTop: 10, textAlign: 'center' },
  card: { width: '100%', padding: 18, borderRadius: 20, backgroundColor: '#fff', borderWidth: 2, borderColor: colors.blush, alignItems: 'center', gap: 8 },
});
