import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { Skeleton } from "@/components/ui/skeleton";

type ProtectedRouteProps = {
  children: React.ReactNode;
  role: "client" | "salon" | "admin";
};

const ProtectedRoute = ({ children, role }: ProtectedRouteProps) => {
  const { session, profile, salon, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;

    if (!session) {
      navigate("/auth");
      return;
    }

    if (profile?.role !== role) {
      navigate("/"); // Redirect to a safe default page if role doesn't match
      return;
    }

    if (role === 'salon' && !salon) {
      navigate('/salon/onboarding');
      return;
    }

  }, [session, profile, salon, loading, navigate, role]);

  if (loading || !session || profile?.role !== role || (role === 'salon' && !salon)) {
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

  return <>{children}</>;
};

export default ProtectedRoute;