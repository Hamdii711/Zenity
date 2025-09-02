import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Sparkles, LogIn, LogOut, User, LayoutDashboard, Shield, LogOutIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { showError, showSuccess } from "@/utils/toast";

const ImpersonationBanner = () => {
  const { profile, signOut } = useAuth();
  
  const handleStopImpersonating = async () => {
    const originalSessionStr = localStorage.getItem('admin-original-session');
    if (!originalSessionStr) {
      showError("Session admin originale non trouvée.");
      return;
    }

    try {
      const originalSession = JSON.parse(originalSessionStr);
      const { error } = await supabase.auth.setSession(originalSession);
      if (error) throw error;
      
      localStorage.removeItem('admin-original-session');
      showSuccess("Retour à votre session administrateur.");
      window.location.href = '/admin/dashboard';
    } catch (error: any) {
      showError(`La session admin est invalide. Vous allez être déconnecté par sécurité.`);
      localStorage.removeItem('admin-original-session');
      await signOut();
      window.location.reload();
    }
  };

  return (
    <div className="bg-yellow-400 text-yellow-900 text-center p-2 text-sm font-semibold">
      Vous naviguez en tant que {profile?.full_name}. 
      <button onClick={handleStopImpersonating} className="ml-2 underline font-bold flex-inline items-center">
        <LogOutIcon className="inline-block mr-1 h-4 w-4" />
        Retourner à mon compte
      </button>
    </div>
  );
};

export const Header = () => {
  const { session, signOut, profile } = useAuth();
  const location = useLocation();
  const [isImpersonating, setIsImpersonating] = useState(false);

  useEffect(() => {
    setIsImpersonating(!!localStorage.getItem('admin-original-session'));
  }, [location.key, session]); // Re-check on navigation or session change

  const authPaths = ["/auth", "/login/client", "/login/salon"];
  const isAuthPage = authPaths.includes(location.pathname);

  return (
    <>
      {isImpersonating && <ImpersonationBanner />}
      <header className="bg-white border-b sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex justify-between items-center">
          <Link to="/" className="flex items-center gap-2 text-xl font-bold text-gray-800">
            <Sparkles className="h-6 w-6 text-primary" />
            <span>Zenity</span>
          </Link>
          <nav>
            {session ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={profile?.avatar_url} alt={profile?.full_name} />
                      <AvatarFallback>
                        {profile?.full_name ? profile.full_name.charAt(0).toUpperCase() : <User className="h-4 w-4" />}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{profile?.full_name}</p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {session.user.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {profile?.role === 'client' && (
                    <DropdownMenuItem asChild>
                      <Link to="/client/profile"><User className="mr-2 h-4 w-4" />Mon Profil</Link>
                    </DropdownMenuItem>
                  )}
                  {profile?.role === 'salon' && (
                    <DropdownMenuItem asChild>
                      <Link to="/salon/dashboard"><LayoutDashboard className="mr-2 h-4 w-4" />Tableau de bord</Link>
                    </DropdownMenuItem>
                  )}
                  {profile?.role === 'admin' && !isImpersonating && (
                    <DropdownMenuItem asChild>
                      <Link to="/admin/dashboard"><Shield className="mr-2 h-4 w-4" />Admin</Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={signOut}>
                    <LogOut className="mr-2 h-4 w-4" />
                    Déconnexion
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              !isAuthPage && (
                <Button asChild size="sm">
                  <Link to="/auth">
                    <LogIn className="mr-2 h-4 w-4" />
                    Connexion / Inscription
                  </Link>
                </Button>
              )
            )}
          </nav>
        </div>
      </header>
    </>
  );
};