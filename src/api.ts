export type UserRole = 'super_admin' | 'vendor' | 'customer';
export type MarketplaceUser = { id: number | string; name?: string; first_name?: string; last_name?: string; email: string; phone?: string; date_of_birth?: string; gender?: string; role: UserRole | 'admin'; status?: string; vendor?: { business_name?: string } };
export type VendorApplication = { id: number | string; business_name?: string; storeName?: string; ownerName?: string; email?: string; category?: string; website?: string; description?: string; submittedAt?: string; user?: MarketplaceUser; status: string; created_at?: string };
export type ApiError = Error & { status?: number; fields?: Record<string, string[]> };

const configuredOrigin = (import.meta.env.VITE_API_URL || 'https://trendora-api-7l0p.onrender.com').trim().replace(/\/$/, '');
const origin = new URL(configuredOrigin).origin;
const base = import.meta.env.DEV || import.meta.env.VITE_API_PROXY === 'true' ? '/api/v1' : `${origin}/api/v1`;
const tunnelHeaders = new URL(origin).hostname.endsWith('.ngrok-free.dev') ? { 'ngrok-skip-browser-warning': 'true' } : {};
const tokenKey = 'trendora-token';
const panelKey = 'trendora-panel';

export function currentToken() { const panel=localStorage.getItem(panelKey)||'website';return localStorage.getItem(`${tokenKey}-${panel}`)||localStorage.getItem(tokenKey); }
export function setToken(token: string | null, panel=localStorage.getItem(panelKey)||'website') { localStorage.setItem(panelKey,panel);const key=`${tokenKey}-${panel}`;token?localStorage.setItem(key,token):localStorage.removeItem(key); }
export function normalizeUser(user: MarketplaceUser): MarketplaceUser & { name: string; role: 'admin' | 'vendor' | 'customer' } {
  const name = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.name || user.vendor?.business_name || user.email;
  const role = user.role === 'super_admin' ? 'admin' : user.role;
  return { ...user, name, role } as MarketplaceUser & { name: string; role: 'admin' | 'vendor' | 'customer' };
}

export async function api<T = any>(path: string, options: RequestInit & { auth?: boolean } = {}): Promise<T> {
  const { auth = true, ...requestOptions } = options;
  const headers = new Headers(requestOptions.headers);
  const wantsFile = headers.get('X-Response-File') === 'true';
  headers.delete('X-Response-File');
  headers.set('Accept', 'application/json');
  Object.entries(tunnelHeaders).forEach(([key, value]) => headers.set(key, value));
  const isForm = requestOptions.body instanceof FormData;
  if (requestOptions.body !== undefined && !isForm && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const token = auth ? currentToken() : null;
  if (token && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`);
  const route = path.startsWith('/') ? path : `/${path}`;
  let response: Response;
  try { response = await fetch(`${base}${route}`, { ...requestOptions, headers }); }
  catch { throw Object.assign(new Error('Could not reach the Trendora API. Check your connection and try again.'), { status: 0 }) as ApiError; }
  if (wantsFile) {
    if (!response.ok) throw await makeApiError(response);
    return await response.blob() as T;
  }
  const result = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && auth) setToken(null);
    const fieldMessage = result?.errors && typeof result.errors === 'object' ? Object.values(result.errors).flat().find(value => typeof value === 'string') : undefined;
    const error = new Error(result?.message || result?.error || fieldMessage || `${response.status} ${response.statusText || 'The request could not be completed.'}`) as ApiError;
    error.status = response.status; error.fields = result?.errors || {}; throw error;
  }
  return result as T;
}

async function makeApiError(response: Response): Promise<ApiError> {
  const result = await response.json().catch(() => null);
  const fieldMessage = result?.errors && typeof result.errors === 'object' ? Object.values(result.errors).flat().find(value => typeof value === 'string') : undefined;
    const error = new Error(result?.message || result?.error || fieldMessage || `${response.status} ${response.statusText || 'The request could not be completed.'}`) as ApiError;
  error.status = response.status; error.fields = result?.errors || {}; return error;
}

export const dataOf = <T,>(response: any): T => (response?.data ?? response) as T;
export const rowsOf = <T,>(response: any): T[] => {
  const candidates = [response, response?.data, response?.items, response?.products, response?.data?.items, response?.data?.products, response?.data?.data, response?.data?.data?.items, response?.data?.data?.products];
  return candidates.find(Array.isArray) ?? [];
};
export async function login(email: string, password: string, panel: 'website' | 'vendor' | 'admin') {
  const credentials = { email: email.trim().toLowerCase(), password, ...(panel === 'website' ? {} : { panel }) };
  const response = await api<any>('/auth/login', { method: 'POST', auth: false, body: JSON.stringify(credentials) });
  let session: any = response;
  for (let depth = 0; depth < 4 && session?.data && typeof session.data === 'object'; depth++) {
    if (session.token || session.access_token || session.accessToken || session.user || session.customer) break;
    session = session.data;
  }
  const token = session?.token || session?.access_token || session?.accessToken || session?.access?.token;
  let user = session?.user || session?.customer;
  if (!token) throw new Error('The login service did not return an access token. Please try again or contact support.');
  setToken(String(token), panel);
  localStorage.removeItem(tokenKey);
  if (!user) {
    try {
      const profile = await api<any>('/auth/me');
      user = profile?.user || profile?.data?.user || profile?.data || profile;
    } catch (error) {
      setToken(null, panel);
      throw error;
    }
  }
  if (!user || !user.email) {
    setToken(null, panel);
    throw new Error('The login service returned an access token but no account profile. Please contact support.');
  }
  return { ...session, token: String(token), user: normalizeUser(user) };
}
