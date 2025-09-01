import { useAuth } from "@/context/AuthContext";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Scissors, Users, LogOut, Settings, Eye } from "lucide-react";
import { Link } from "react-router-dom";

const SalonDashboard = () => {
  const { salon, signOut } = useAuth();

  if (!salon) {
    return null; // Should be handled by ProtectedRoute, but as a fallback
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{salon.name}</h1>
            <p className="text-md text-gray-600 mt-1">Bienvenue sur votre tableau de bord.</p>
          </div>
          <div className="flex items-center gap-2 mt-4 sm:mt-0">
            <Button asChild variant="outline">
              <Link to={`/salon/${salon.id}`} target="_blank" rel="noopener noreferrer">
                <Eye className="mr-2 h-4 w-4" />
                Voir ma page
              </Link>
            </Button>
            <Button onClick={signOut} variant="outline">
              <LogOut className="mr-2 h-4 w-4" />
              Se déconnecter
            </Button>
          </div>
        </header>

        <main>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center"><Calendar className="mr-2 h-5 w-5" />Rendez-vous</CardTitle>
                <CardDescription>Gérez votre planning et vos réservations.</CardDescription>
              </CardHeader>
              <CardContent><p className="text-sm text-gray-500">Prochainement disponible.</p></CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center"><Scissors className="mr-2 h-5 w-5" />Services</CardTitle>
                <CardDescription>Ajoutez et modifiez vos prestations.</CardDescription>
              </CardHeader>
              <CardContent><p className="text-sm text-gray-500">Prochainement disponible.</p></CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center"><Users className="mr-2 h-5 w-5" />Clients</CardTitle>
                <CardDescription>Consultez votre base de données clients.</CardDescription>
              </CardHeader>
              <CardContent><p className="text-sm text-gray-500">Prochainement disponible.</p></CardContent>
            </Card>

            <Card className="md:col-span-2 lg:col-span-1">
              <CardHeader>
                <CardTitle className="flex items-center"><Settings className="mr-2 h-5 w-5" />Gérer mon salon</CardTitle>
                <CardDescription>Modifiez les informations, horaires et photos.</CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild className="w-full">
                  <Link to="/salon/manage">Accéder à la gestion</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
};

export default SalonDashboard;