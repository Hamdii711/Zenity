import { useAuth } from "@/context/AuthContext";
import { Navigate, useLocation } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";

type ProtectedRouteProps = {
  children: React.ReactNode;
  role: "client" | "salon" | "admin";
};

const SkeletonPage = () => (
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

const ProtectedRoute = ({ children, role }: ProtectedRouteProps) => {
  const { session, profile, salon, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <SkeletonPage />;
  }

  if (!session) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  if (!profile) {
    // This can happen briefly while profile is loading after session is set
    return <SkeletonPage />;
  }

  if (profile.role !== role) {
    // If role doesn't match, redirect to home.
    return <Navigate to="/" replace />;
  }

  if (role === 'salon' && !salon) {
    // If salon role but no salon data, redirect to onboarding.
    return <Navigate to="/salon/onboarding" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;