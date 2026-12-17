// Server-verified developer access helper (tokens kept in JS memory only, never persisted in Web Storage)
let devSessionToken: string | null = null;

export function hasDevSession(): boolean {
  return devSessionToken !== null;
}

export function clearDevSession(): void {
  devSessionToken = null;
}

export async function verifyDevPasswordOnServer(password: string): Promise<{ ok: boolean; error?: string }> {
  const clean = password.trim();
  if (!clean) return { ok: false, error: 'Introduce la contraseña.' };
  try {
    const res = await fetch('/api/dev/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: clean }),
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; token?: string; error?: string };
    if (res.ok && data.ok && typeof data.token === 'string') {
      devSessionToken = data.token;
      return { ok: true };
    }
    return { ok: false, error: data.error || 'Contraseña incorrecta.' };
  } catch {
    return { ok: false, error: 'No se pudo verificar con el servidor.' };
  }
}
