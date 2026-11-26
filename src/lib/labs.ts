import { useAuth } from '@/components/auth/auth-gate';
import { OWNER_EMAIL } from '@/services/profiles';

/**
 * Recursos em teste: só aparecem para o dono da Rutte (ou neste aparelho com `localStorage['rutte:labs'] = '1'`,
 * usado para testar a versão sem login).
 */
export function useLabs(): boolean {
  const { email } = useAuth();
  if ((email ?? '').toLowerCase() === OWNER_EMAIL) return true;
  try {
    return localStorage.getItem('rutte:labs') === '1';
  } catch {
    return false;
  }
}
