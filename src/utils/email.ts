export function isUnsetOrDummyEmail(email?: string | null): boolean {
  const clean = (email || '').trim().toLowerCase();
  if (!clean) return true;
  if (clean.endsWith('@blue.stridenex.local')) return true;
  if (clean.endsWith('@example.com') || clean.endsWith('@test.com')) return true;
  if (/^(dummy|testuser|sample|fake)\d*@/i.test(clean)) return true;
  return false;
}
