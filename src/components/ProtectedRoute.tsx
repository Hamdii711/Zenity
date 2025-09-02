import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";

type ProtectedRouteProps = {
  children: React.ReactNode;
  role: "client" | "salon" | "admin";
};

const ProtectedRoute = ({ children, role }: ProtectedRouteProps) => {
  const { session, profile, salon, loading } = useAuth();
  const navigate = useNavigate();
  const [hasValidData, setHasValidData] = useState(false);
  const [showContent, setShowContent] = useState(false);
  const [previousUserId, setPreviousUserId] = useState<string | null>(null);

  useEffect(() => {
    const currentUserId = session?.user?.id ?? null;
    const userChanged = currentUserId !== previousUserId;

    // Si l'utilisateur a changé, réinitialiser les états pour permettre la mise à jour
    if (userChanged) {
      console.log('🔄 Changement utilisateur détecté:', previousUserId, '→', currentUserId);
      setHasValidData(false);
      setShowContent(false);
      setPreviousUserId(currentUserId);
    }

    // Si on a des données valides ET que l'utilisateur n'a pas changé, les garder affichées
    if (session && profile?.role === role && (role !== 'salon' || salon) && !userChanged) {
      setHasValidData(true);
      setShowContent(true);
    }

    // Navigation uniquement quand loading est terminé
    if (loading) return;

    if (!session) {
      console.log('🔄 Redirection: pas de session');
      navigate("/auth");
      return;
    }

    if (profile?.role !== role) {
      console.log('🔄 Redirection: mauvais rôle', profile?.role, 'vs', role);
      navigate("/"); 
      return;
    }

    if (role === 'salon' && !salon) {
      console.log('🔄 Redirection: salon manquant');
      navigate('/salon/onboarding');
      return;
    }

    // Si on arrive ici, tout est OK
    console.log('✅ Données valides confirmées pour utilisateur:', currentUserId);
    setHasValidData(true);
    setShowContent(true);

  }, [session, profile, salon, loading, navigate, role, previousUserId]);

  // PRIORITÉ 1: Si on a déjà affiché du contenu valide, le garder
  if (showContent && hasValidData) {
    // Vérifier qu'on a encore les bonnes données
    if (session && profile?.role === role && (role !== 'salon' || salon)) {
      return <>{children}</>;
    }
  }

  // PRIORITÉ 2: Si loading ET qu'on n'a jamais affiché de contenu, montrer squelette
  if (loading && !hasValidData) {
    console.log('🔄 Affichage squelette: loading initial');
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col space-y-3">
          <Skeleton className="h-8 w-48 mb-4" />
          <Skeleton className="h-[125px] w-[250px] rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-[250px]" />
            <Skeleton className="h-4 w-[200px]" />
          </div>
        </div>
      </div>
    );
  }

  // PRIORITÉ 3: Si pas de session et pas de loading, squelette (redirection en cours)
  if (!session && !loading) {
    console.log('🔄 Affichage squelette: redirection en cours');
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col space-y-3">
          <Skeleton className="h-8 w-48 mb-4" />
          <Skeleton className="h-[125px] w-[250px] rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-[250px]" />
            <Skeleton className="h-4 w-[200px]" />
          </div>
        </div>
      </div>
    );
  }

  // PRIORITÉ 4: Tout le reste - tentative d'affichage du contenu
  if (session && profile?.role === role && (role !== 'salon' || salon)) {
    return <>{children}</>;
  }

  // FALLBACK: Squelette
  console.log('🔄 Fallback: squelette');
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="flex flex-col space-y-3">
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-[125px] w-[250px] rounded-xl" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-[250px]" />
          <Skeleton className="h-4 w-[200px]" />
        </div>
      </div>
    </div>
  );
};

export default ProtectedRoute;
