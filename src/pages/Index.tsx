import { MadeWithDyad } from "@/components/made-with-dyad";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const Index = () => {
  const { session, profile, salon, signOut, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;

    if (!session) {
      navigate("/auth");
    } else if (profile?.role === 'salon') {
      if (salon) {
        navigate('/salon/dashboard');
      } else {
        navigate('/salon/onboarding');
      }
    }
  }, [session, profile, salon, loading, navigate]);

  if (loading || !session || profile?.role === 'salon') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col space-y-3">
          <Skeleton className="h-[125px] w-[250px] rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-[250px]" />
            <Skeleton className="h-4 w-[200px]" />
          </div>
        </div>
      </div>
    );
  }

  // At this point, we assume the user is a client
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100">
      <div className="text-center p-8 bg-white rounded-lg shadow-md">
        <h1 className="text-4xl font-bold mb-4">Bienvenue sur Zenity</h1>
        <p className="text-xl text-gray-600 mb-2">
          Bonjour, {profile?.full_name || session.user.email} !
        </p>
        <p className="text-md text-gray-500 mb-6">
          Prêt(e) à réserver votre prochain moment de détente ?
        </p>
        <Button onClick={signOut}>Se déconnecter</Button>
      </div>
      <MadeWithDyad />
    </div>
  );
};

export default Index;