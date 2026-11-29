import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const AuthContext = createContext(null);

const DEFAULT_PROFILES_BY_EMAIL = {
  'dylan@hogar.local': { name: 'Dylan', avatar_emoji: '🧑🏻' },
  'anny@hogar.local': { name: 'Anny', avatar_emoji: '👩🏻' },
};

function getFallbackProfile(sessionUser) {
  if (!sessionUser) return null;
  const emailKey = sessionUser.email?.toLowerCase() ?? '';
  const preset = DEFAULT_PROFILES_BY_EMAIL[emailKey];

  if (preset) {
    return {
      id: sessionUser.id,
      name: preset.name,
      avatar_emoji: preset.avatar_emoji,
    };
  }

  const emailPrefix = emailKey.split('@')[0] || 'Usuario';
  const capitalized = emailPrefix.charAt(0).toUpperCase() + emailPrefix.slice(1);

  return {
    id: sessionUser.id,
    name: capitalized,
    avatar_emoji: '🏠',
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [initialLoading, setInitialLoading] = useState(true);

  // Referencias para no volver a bloquear ni desmontar la UI en SIGNED_IN / TOKEN_REFRESHED al cambiar de pestaña
  const currentUserIdRef = useRef(null);
  const loadedProfileForIdRef = useRef(null);
  const initialBootDoneRef = useRef(false);

  const loadUserProfile = useCallback(async (sessionUser) => {
    if (!sessionUser || !isSupabaseConfigured) {
      loadedProfileForIdRef.current = null;
      setProfile(null);
      return;
    }

    // Si ya tenemos cargado el perfil de este mismo usuario, no recargamos ni tocamos estado
    if (loadedProfileForIdRef.current === sessionUser.id) {
      return;
    }

    const fallback = getFallbackProfile(sessionUser);

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, name, avatar_emoji')
        .eq('id', sessionUser.id)
        .maybeSingle();

      if (currentUserIdRef.current !== sessionUser.id) return;

      if (!error && data) {
        loadedProfileForIdRef.current = sessionUser.id;
        setProfile({
          id: data.id,
          name: data.name || fallback.name,
          avatar_emoji: data.avatar_emoji || fallback.avatar_emoji,
        });
        return;
      }

      const { data: createdProfile, error: insertError } = await supabase
        .from('profiles')
        .upsert(fallback, { onConflict: 'id' })
        .select('id, name, avatar_emoji')
        .maybeSingle();

      if (currentUserIdRef.current !== sessionUser.id) return;

      loadedProfileForIdRef.current = sessionUser.id;
      if (!insertError && createdProfile) {
        setProfile(createdProfile);
      } else {
        setProfile(fallback);
      }
    } catch {
      if (currentUserIdRef.current === sessionUser.id) {
        loadedProfileForIdRef.current = sessionUser.id;
        setProfile(fallback);
      }
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      initialBootDoneRef.current = true;
      setInitialLoading(false);
      return;
    }

    let isMounted = true;

    supabase.auth
      .getSession()
      .then(async ({ data: { session } }) => {
        if (!isMounted) return;
        const sessionUser = session?.user ?? null;
        currentUserIdRef.current = sessionUser?.id ?? null;

        setUser((prev) => {
          if (!sessionUser) return null;
          if (prev?.id === sessionUser.id && prev?.email === sessionUser.email) {
            return prev;
          }
          return sessionUser;
        });

        if (sessionUser) {
          await loadUserProfile(sessionUser);
        } else {
          loadedProfileForIdRef.current = null;
          setProfile(null);
        }

        if (isMounted) {
          initialBootDoneRef.current = true;
          setInitialLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          initialBootDoneRef.current = true;
          setInitialLoading(false);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isMounted) return;

      const nextUser = session?.user ?? null;
      const nextUserId = nextUser?.id ?? null;
      const previousUserId = currentUserIdRef.current;

      // En TOKEN_REFRESHED o re-enfoque de pestaña con el mismo usuario: actualización 100% silenciosa
      if (nextUserId && nextUserId === previousUserId) {
        if (event !== 'TOKEN_REFRESHED' && loadedProfileForIdRef.current !== nextUserId) {
          setTimeout(() => {
            if (isMounted) loadUserProfile(nextUser);
          }, 0);
        }
        return;
      }

      currentUserIdRef.current = nextUserId;

      if (!nextUser) {
        loadedProfileForIdRef.current = null;
        setUser(null);
        setProfile(null);
        if (!initialBootDoneRef.current) {
          initialBootDoneRef.current = true;
          setInitialLoading(false);
        }
        return;
      }

      // Nuevo inicio de sesión con un usuario distinto: nunca activamos initialLoading si la app ya inició
      setUser(nextUser);
      setProfile(getFallbackProfile(nextUser));
      setTimeout(() => {
        if (isMounted) {
          loadUserProfile(nextUser).finally(() => {
            if (isMounted && !initialBootDoneRef.current) {
              initialBootDoneRef.current = true;
              setInitialLoading(false);
            }
          });
        }
      }, 0);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [loadUserProfile]);

  const signIn = useCallback(async (email, password) => {
    if (!isSupabaseConfigured) {
      return {
        data: null,
        error: new Error(
          'Falta configurar VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en el archivo .env.'
        ),
      };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    return { data, error };
  }, []);

  const signOut = useCallback(async () => {
    currentUserIdRef.current = null;
    loadedProfileForIdRef.current = null;

    if (!isSupabaseConfigured) {
      setUser(null);
      setProfile(null);
      return { error: null };
    }

    const { error } = await supabase.auth.signOut();
    if (!error) {
      setUser(null);
      setProfile(null);
    }
    return { error };
  }, []);

  const contextValue = useMemo(
    () => ({
      user,
      profile,
      loading: initialLoading,
      signIn,
      signOut,
    }),
    [user, profile, initialLoading, signIn, signOut]
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe utilizarse dentro de un AuthProvider');
  }
  return context;
}
