import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useEffect } from "react";

const AuthPortal = () => {
  const { session } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (session) {
      navigate("/");
    }
  }, [session, navigate]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-gray-800">Zenity</h1>
        <p className="text-lg text-gray-600 mt-2">Votre bien-être, notre priorité.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl">
        <Card className="text-center">
          <CardHeader>
            <CardTitle>Pour les Clients</CardTitle>
            <CardDescription>Réservez vos soins en quelques clics.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full">
              <Link to="/login/client">Accéder à mon espace</Link>
            </Button>
          </CardContent>
        </Card>
        <Card className="text-center">
          <CardHeader>
            <CardTitle>Pour les Salons</CardTitle>
            <CardDescription>Gérez votre activité et vos clients.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full" variant="secondary">
              <Link to="/login/salon">Accéder à mon espace</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AuthPortal;