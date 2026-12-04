import { Redirect } from 'expo-router';
import React from 'react';

/** Unknown paths (e.g. when the web build is hosted under a sub-path) go to the closet. */
export default function NotFound() {
  return <Redirect href="/" />;
}
