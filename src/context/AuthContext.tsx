import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { showError } from "@/utils/toast";

type Profile = {
  id: string;
  full_name: string;
  avatar_url: string;
  role: "client" | "salon" | "admin";
  phone_number: string | null;
  is_public: boolean;
  city: string | null;
  is_active: boolean;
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

  const signOut = useCallback(async () => {
    localStorage.removeItem('admin-original-session');
    await supabase.auth.signOut();
    // State will be cleared by onAuthStateChange
  }, []);

  useEffect(() => {
    // 1. Initial session check
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
    });

    // 2. Listen for auth changes
    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
      }
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Effect to fetch profile and salon data when user state changes
  useEffect(() => {
    if (user) {
      let isMounted = true;
      const fetchProfileAndSalon = async () => {
        const { data: profileData, error: profileError } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();

        if (profileError || !profileData) {
          if (isMounted) {
            setProfile(null);
            setSalon(null);
            setLoading(false);
          }
          return;
        }
        
        if (!profileData.is_active) {
          showError("Votre compte a été suspendu.");
          signOut();
          if (isMounted) setLoading(false);
          return;
        }

        if (isMounted) setProfile(profileData as Profile);

        if (profileData.role === 'salon') {
          const { data: salonData } = await supabase
            .from("salons")
            .select("*")
            .eq("user_id", user.id)
            .single();
          if (isMounted) setSalon(salonData as Salon);
        } else {
          if (isMounted) setSalon(null);
        }
        
        if (isMounted) setLoading(false);
      };

      fetchProfileAndSalon();

      return () => {
        isMounted = false;
      };
    } else {
      // No user, not loading anymore
      setProfile(null);
      setSalon(null);
      setLoading(false);
    }
  }, [user, signOut]);

  // Real-time profile updates effect
  useEffect(() => {
    if (!user) return;

    const handleProfileUpdate = (payload: any) => {
      const newProfile = payload.new as Profile;
      if (newProfile.id === user.id) {
        if (!newProfile.is_active) {
          showError("Votre compte a été suspendu par un administrateur.");
          signOut();
        } else {
          setProfile(newProfile);
        }
      }
    };

    const channel = supabase
      .channel('profile-changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${user.id}`,
        },
        handleProfileUpdate
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, signOut]);

  const refreshAuthData = async () => {
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    setSession(session);
    setUser(session?.user ?? null);
  };

  const updateProfile = (newProfileData: Partial<Profile>) => {
    setProfile(prevProfile => prevProfile ? { ...prevProfile, ...newProfileData } as Profile : null);
  };

  const updateSalon = (newSalonData: Partial<Salon>) => {
    setSalon(prevSalon => prevSalon ? { ...prevSalon, ...newSalonData } as Salon : null);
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