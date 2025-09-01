import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useEffect } from "react";
import { AuthForm } from "@/components/AuthForm";

const LoginClient = () => {
  const { session } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (session) {
      navigate("/");
    }
  }, [session, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle>Espace Client</CardTitle>
          <CardDescription>Connectez-vous ou créez un compte pour réserver.</CardDescription>
        </CardHeader>
        <CardContent>
          <AuthForm role="client" />
        </CardContent>
      </Card>
    </div>
  );
};

export default LoginClient;