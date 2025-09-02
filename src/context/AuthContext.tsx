import { createContext, useContext, useEffect, useState } from "react";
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

  const signOut = async () => {
    localStorage.removeItem('admin-original-session');
    await supabase.auth.signOut();
  };

  const fetchProfileAndSalon = async (currentUser: User | null) => {
    if (!currentUser) {
      setProfile(null);
      setSalon(null);
      return { profile: null, salon: null };
    }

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
      return { profile: profileData as Profile, salon: salonData as Salon };
    } else {
      setSalon(null);
      return { profile: profileData as Profile, salon: null };
    }
  };

  useEffect(() => {
    const getInitialSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      setUser(session?.user ?? null);
      await fetchProfileAndSalon(session?.user ?? null);
      setLoading(false);
    };

    getInitialSession();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setLoading(true);
        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          const { profile: fetchedProfile } = await fetchProfileAndSalon(session.user);
          
          if (event === 'SIGNED_IN' && fetchedProfile && !fetchedProfile.is_active) {
            showError("Votre compte a été suspendu. Veuillez contacter le support.");
            await signOut();
          }
        } else {
          setProfile(null);
          setSalon(null);
        }
        
        setLoading(false);
      }
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  // **LA CORRECTION EST ICI**
  // Écoute en temps réel les changements sur le profil de l'utilisateur connecté
  useEffect(() => {
    if (!user) return;

    const handleProfileUpdate = (payload: any) => {
      const newProfile = payload.new as Profile;
      if (newProfile.id === user.id && !newProfile.is_active) {
        showError("Votre compte a été suspendu par un administrateur.");
        signOut();
      } else if (newProfile.id === user.id) {
        // Met à jour le profil local si d'autres informations changent
        setProfile(newProfile);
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
  }, [user]);

  const refreshAuthData = async () => {
    setLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    await fetchProfileAndSalon(session?.user ?? null);
    setLoading(false);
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