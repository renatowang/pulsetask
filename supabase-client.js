(() => {
  'use strict';

  const SUPABASE_URL = 'https://mvkrkfcqfxbmqcdjwbbt.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_vJCOIwAHLHX0dm21u6IZqg_8uz_pgtY';
  const SESSION_KEY = 'pulsetask_supabase_session_v1';

  let currentSession = null;

  function loadStoredSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) {
        currentSession = JSON.parse(raw);
      }
    } catch (_) {
      currentSession = null;
    }
    return currentSession;
  }

  function persistSession(session) {
    currentSession = session || null;
    try {
      if (session) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch (_) {
      // ignore storage quota errors
    }
  }

  function isTokenExpiringSoon(session) {
    if (!session || !session.expires_at) return false;
    return Date.now() >= session.expires_at * 1000 - 45000;
  }

  function isNetworkError(err) {
    if (!navigator.onLine) return true;
    if (!err) return false;
    if (err.isNetworkError) return true;
    if (err instanceof TypeError) return true;
    const msg = String(err.message || '').toLowerCase();
    return (
      msg.includes('failed to fetch') ||
      msg.includes('networkerror') ||
      msg.includes('network request failed') ||
      msg.includes('err_internet_disconnected') ||
      msg.includes('load failed') ||
      msg.includes('offline')
    );
  }

  function makeNetworkError(message = 'Rede indisponível (offline)') {
    const err = new Error(message);
    err.isNetworkError = true;
    return err;
  }

  async function parseError(res) {
    let text = '';
    try {
      const data = await res.json();
      text = data.error_description || data.msg || data.message || data.error || JSON.stringify(data);
    } catch (_) {
      text = res.statusText || `HTTP ${res.status}`;
    }
    const err = new Error(text);
    err.status = res.status;
    return err;
  }

  async function refreshSession() {
    if (!currentSession || !currentSession.refresh_token) {
      return null;
    }
    if (!navigator.onLine) {
      throw makeNetworkError();
    }

    let res;
    try {
      res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ refresh_token: currentSession.refresh_token })
      });
    } catch (_) {
      // Keep stored session intact during transient offline outages!
      throw makeNetworkError();
    }

    if (!res.ok) {
      // Only clear session when server explicitly rejects the refresh token (400/401)
      if (res.status === 400 || res.status === 401) {
        persistSession(null);
      }
      throw await parseError(res);
    }

    const data = await res.json();
    const updated = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: data.expires_at || Math.floor(Date.now() / 1000) + (data.expires_in || 3600),
      user: data.user
    };
    persistSession(updated);
    return updated;
  }

  async function getValidAccessToken({ allowOfflineStored = false } = {}) {
    if (!currentSession) loadStoredSession();
    if (!currentSession) return null;

    if (isTokenExpiringSoon(currentSession)) {
      if (!navigator.onLine && allowOfflineStored) {
        return currentSession.access_token;
      }
      try {
        const refreshed = await refreshSession();
        return refreshed ? refreshed.access_token : null;
      } catch (err) {
        if (allowOfflineStored && isNetworkError(err)) {
          return currentSession.access_token;
        }
        throw err;
      }
    }
    return currentSession.access_token;
  }

  async function signInWithPassword(email, password) {
    if (!navigator.onLine) {
      throw makeNetworkError('Não é possível entrar offline. Reconecte-se para autenticar.');
    }
    let res;
    try {
      res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });
    } catch (_) {
      throw makeNetworkError('Não foi possível conectar ao Supabase Auth. Verifique sua internet.');
    }

    if (!res.ok) {
      throw await parseError(res);
    }

    const data = await res.json();
    const session = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: data.expires_at || Math.floor(Date.now() / 1000) + (data.expires_in || 3600),
      user: data.user
    };
    persistSession(session);
    return session;
  }

  async function signUp(email, password, name) {
    if (!navigator.onLine) {
      throw makeNetworkError('Não é possível criar uma conta offline.');
    }
    let res;
    try {
      res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email,
          password,
          data: { name }
        })
      });
    } catch (_) {
      throw makeNetworkError('Não foi possível conectar ao Supabase Auth. Verifique sua internet.');
    }

    if (!res.ok) {
      throw await parseError(res);
    }

    const data = await res.json();
    if (data.access_token) {
      const session = {
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        expires_at: data.expires_at || Math.floor(Date.now() / 1000) + (data.expires_in || 3600),
        user: data.user
      };
      persistSession(session);
      return { session, needsConfirmation: false };
    }
    return { session: null, needsConfirmation: true, user: data };
  }

  async function signOut() {
    const token = currentSession?.access_token;
    if (token && navigator.onLine) {
      try {
        await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
          method: 'POST',
          headers: {
            apikey: SUPABASE_PUBLISHABLE_KEY,
            Authorization: `Bearer ${token}`
          }
        });
      } catch (_) {
        // ignore network errors on logout
      }
    }
    persistSession(null);
  }

  async function rest(table, { method = 'GET', query = '', body = null, prefer = '' } = {}) {
    if (!navigator.onLine) {
      throw makeNetworkError();
    }
    let token = await getValidAccessToken();
    if (!token) throw new Error('Usuário não autenticado');

    const headers = {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${token}`
    };
    if (body !== null) {
      headers['Content-Type'] = 'application/json';
    }
    if (prefer) {
      headers.Prefer = prefer;
    }

    const url = `${SUPABASE_URL}/rest/v1/${table}${query ? `?${query}` : ''}`;
    let res;
    try {
      res = await fetch(url, {
        method,
        headers,
        body: body !== null ? JSON.stringify(body) : undefined
      });
    } catch (_) {
      throw makeNetworkError();
    }

    if (res.status === 401 && currentSession?.refresh_token) {
      const refreshed = await refreshSession();
      if (refreshed) {
        headers.Authorization = `Bearer ${refreshed.access_token}`;
        try {
          res = await fetch(url, {
            method,
            headers,
            body: body !== null ? JSON.stringify(body) : undefined
          });
        } catch (_) {
          throw makeNetworkError();
        }
      }
    }

    if (!res.ok) {
      throw await parseError(res);
    }

    if (res.status === 204) return null;
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  async function invokeFunction(functionName, payload) {
    if (!navigator.onLine) {
      throw makeNetworkError('Esta ação administrativa exige conexão com a internet.');
    }
    let token = await getValidAccessToken();
    if (!token) throw new Error('Usuário não autenticado');

    const url = `${SUPABASE_URL}/functions/v1/${functionName}`;
    let res;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
    } catch (_) {
      throw makeNetworkError();
    }

    if (res.status === 401 && currentSession?.refresh_token) {
      const refreshed = await refreshSession();
      if (refreshed) {
        try {
          res = await fetch(url, {
            method: 'POST',
            headers: {
              apikey: SUPABASE_PUBLISHABLE_KEY,
              Authorization: `Bearer ${refreshed.access_token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
          });
        } catch (_) {
          throw makeNetworkError();
        }
      }
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || data.message || `Function error (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  loadStoredSession();

  window.PulseSupabase = {
    url: SUPABASE_URL,
    getSession: () => currentSession,
    getValidAccessToken,
    isNetworkError,
    signInWithPassword,
    signUp,
    signOut,
    rest,
    invokeFunction
  };
})();
