import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Sparkles, LogIn, LogOut } from "lucide-react";

export const Header = () => {
  const { session, signOut } = useAuth();
  const location = useLocation();

  const authPaths = ["/auth", "/login/client", "/login/salon"];
  const isAuthPage = authPaths.includes(location.pathname);

  return (
    <header className="bg-white border-b sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex justify-between items-center">
        <Link to="/" className="flex items-center gap-2 text-xl font-bold text-gray-800">
          <Sparkles className="h-6 w-6 text-primary" />
          <span>Zenity</span>
        </Link>
        <nav>
          {session ? (
            <Button onClick={signOut} variant="outline" size="sm">
              <LogOut className="mr-2 h-4 w-4" />
              Déconnexion
            </Button>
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
  );
};