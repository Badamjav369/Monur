/** Google-ийн access token-ийг шалгаж, баталгаажсан и-мэйл ба нэрийг буцаана. Манай client_id-д олгосон token биш бол null. */
export async function googleProfile(accessToken: string, clientId: string): Promise<{ email: string; name: string } | null> {
  try {
    const info = await fetch(`https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accessToken)}`);
    if (!info.ok) return null;
    const token = (await info.json()) as { aud?: string };
    if (token.aud !== clientId) return null;

    const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { authorization: `Bearer ${accessToken}` } });
    if (!res.ok) return null;
    const p = (await res.json()) as { email?: string; email_verified?: boolean; name?: string };
    if (!p.email || p.email_verified !== true) return null;
    const email = p.email.trim().toLowerCase();
    return { email, name: (p.name ?? '').trim().slice(0, 50) || email.split('@')[0] };
  } catch {
    return null;
  }
}
