import { router } from 'expo-router';
import React from 'react';
import { AddPiece } from '../components/AddPiece';
import { useCloset } from '../store';

export default function AddScreen() {
  const addItem = useCloset((s) => s.addItem);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return <AddPiece onClose={close} onSave={(g) => addItem(g)} />;
}
