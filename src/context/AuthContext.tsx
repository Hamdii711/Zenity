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
  }, []);

  useEffect(() => {
    // This effect handles session changes from Supabase
    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        // If there's no session on initial load, we can stop loading.
        if (event === 'INITIAL_SESSION' && !session) {
          setLoading(false);
        }
      }
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    // This effect fetches user-specific data when the user object changes
    if (user) {
      setLoading(true); // Force loading state during fetch
      
      const fetchProfileAndSalon = async () => {
        const { data: profileData, error: profileError } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();

        if (profileError || !profileData) {
          setProfile(null);
          setSalon(null);
          setLoading(false);
          return;
        }
        
        if (!profileData.is_active) {
          showError("Votre compte a été suspendu.");
          signOut();
          setLoading(false);
          return;
        }

        setProfile(profileData as Profile);

        if (profileData.role === 'salon') {
          const { data: salonData } = await supabase
            .from("salons")
            .select("*")
            .eq("user_id", user.id)
            .single();
          setSalon(salonData as Salon);
        } else {
          setSalon(null);
        }
        
        setLoading(false); // Set loading to false only after all data is fetched
      };

      fetchProfileAndSalon();
    } else {
      // No user, clear all data and finish loading
      setProfile(null);
      setSalon(null);
      setLoading(false);
    }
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