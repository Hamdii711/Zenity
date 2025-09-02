import { createContext, useContext, useEffect, useState } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type Profile = {
  id: string;
  full_name: string;
  avatar_url: string;
  role: "client" | "salon" | "admin";
  phone_number: string | null;
  is_public: boolean;
  city: string | null;
};

type Salon = {
  id: string;
  user_id: string;
  name: string;
  phone_number: string;
  address_line: string;
  city: string;
  postal_code: string;
  country: string;
  logo_url: string;
  is_active: boolean;
  is_public: boolean;
  is_searchable: boolean;
  category: string | null;
};

type AuthContextType = {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  salon: Salon | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshAuthData: () => Promise<void>;
  updateProfile: (newProfileData: Partial<Profile>) => void;
  updateSalon: (newSalonData: Partial<Salon>) => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [salon, setSalon] = useState<Salon | null>(null);
  const [loading, setLoading] = useState(true);
  const [previousUserId, setPreviousUserId] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  const fetchProfileAndSalon = async (currentUser: User | null) => {
    if (currentUser) {
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", currentUser.id)
        .single();
      setProfile(profileData as Profile);

      if (profileData?.role === 'salon') {
        const { data: salonData } = await supabase
          .from("salons")
          .select("*")
          .eq("user_id", currentUser.id)
          .single();
        setSalon(salonData as Salon);
      } else {
        setSalon(null);
      }
    } else {
      setProfile(null);
      setSalon(null);
    }
  };

  useEffect(() => {
    let currentPreviousUserId: string | null = null;
    let currentIsInitialized = false;
    
    const getInitialData = async () => {
      setLoading(true);
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      setUser(session?.user ?? null);
      currentPreviousUserId = session?.user?.id ?? null;
      setPreviousUserId(currentPreviousUserId);
      await fetchProfileAndSalon(session?.user ?? null);
      setLoading(false);
      currentIsInitialized = true;
      setIsInitialized(true);
    };

    getInitialData();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        const currentUserId = session?.user?.id ?? null;
        const userChanged = currentUserId !== currentPreviousUserId;
        
        console.log('🔄 Auth event:', event, 'User changed:', userChanged, 'Initialized:', currentIsInitialized);
        
        // APRÈS INITIALISATION : Être ultra-conservateur avec le loading
        if (currentIsInitialized) {
          // Ignorer TOUS les événements sauf les vrais changements d'utilisateur et SIGNED_OUT
          if (event === 'SIGNED_OUT' || (userChanged && event === 'SIGNED_IN')) {
            console.log('✅ Événement autorisé:', event);
            setLoading(true);
          } else {
            console.log('🚫 Événement ignoré:', event, '(pas de loading)');
            // Mettre à jour silencieusement sans loading
            setSession(session);
            setUser(session?.user ?? null);
            currentPreviousUserId = currentUserId;
            setPreviousUserId(currentUserId);
            
            // Fetch en arrière-plan sans loading
            if (currentUserId) {
              try {
                await fetchProfileAndSalon(session?.user ?? null);
              } catch (error) {
                console.error('❌ Erreur fetch en arrière-plan:', error);
              }
            }
            return; // Sortir sans déclencher de loading
          }
        } else {
          // INITIALISATION : Permettre le loading normalement
          console.log('🔄 Phase d\'initialisation - Loading autorisé');
          setLoading(true);
        }
        
        // Mettre à jour les états
        setSession(session);
        setUser(session?.user ?? null);
        currentPreviousUserId = currentUserId;
        setPreviousUserId(currentUserId);
        
        // Récupérer les données
        try {
          await fetchProfileAndSalon(session?.user ?? null);
          console.log('✅ Données récupérées');
        } catch (error) {
          console.error('❌ Erreur fetch:', error);
        }
        
        // Désactiver le loading
        setLoading(false);
        console.log('🏁 Loading terminé');
      }
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []); // ← FIX: Plus de dépendances pour éviter les re-créations

  const refreshAuthData = async () => {
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    await fetchProfileAndSalon(session?.user ?? null);
    setLoading(false);
  };

  const signOut = async () => {
    localStorage.removeItem('admin-original-session');
    await supabase.auth.signOut();
  };

  const updateProfile = (newProfileData: Partial<Profile>) => {
    setProfile(prevProfile => prevProfile ? { ...prevProfile, ...newProfileData } : null);
  };

  const updateSalon = (newSalonData: Partial<Salon>) => {
    setSalon(prevSalon => prevSalon ? { ...prevSalon, ...newSalonData } : null);
  };

  return (
    <AuthContext.Provider value={{ session, user, profile, salon, loading, signOut, refreshAuthData, updateProfile, updateSalon }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};