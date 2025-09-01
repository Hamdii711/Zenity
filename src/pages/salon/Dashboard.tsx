import { useAuth } from "@/context/AuthContext";
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Users, LogOut, Settings, Eye } from "lucide-react";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { format, startOfDay } from "date-fns";
import { fr } from "date-fns/locale";
import { Skeleton } from "@/components/ui/skeleton";

type Appointment = {
  id: string;
  appointment_time: string;
  profiles: { full_name: string } | null;
  services: { name: string } | null;
  staff_members: { name: string } | null;
};

const SalonDashboard = () => {
  const { salon, signOut } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAppointments = async () => {
      if (!salon) return;
      const today = startOfDay(new Date()).toISOString();
      const { data, error } = await supabase
        .from("appointments")
        .select("id, appointment_time, profiles(full_name), services(name), staff_members(name)")
        .eq("salon_id", salon.id)
        .gte("appointment_time", today)
        .order("appointment_time", { ascending: true })
        .limit(5);
      
      if (error) {
        console.error(error);
      } else {
        setAppointments(data as Appointment[]);
      }
      setLoading(false);
    };
    fetchAppointments();
  }, [salon]);

  if (!salon) {
    return null;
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
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center"><Calendar className="mr-2 h-5 w-5" />Prochains rendez-vous</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? <Skeleton className="h-40 w-full" /> :
                  appointments.length > 0 ? (
                    <div className="space-y-4">
                      {appointments.map(app => (
                        <div key={app.id} className="p-3 border rounded-md flex justify-between items-center">
                          <div>
                            <p className="font-bold">{format(new Date(app.appointment_time), "HH:mm")}</p>
                            <p>{app.services?.name}</p>
                          </div>
                          <div>
                            <p>{app.profiles?.full_name}</p>
                            <p className="text-sm text-gray-500 text-right">avec {app.staff_members?.name}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : <p className="text-sm text-gray-500 text-center py-8">Aucun rendez-vous à venir.</p>
                }
              </CardContent>
              <CardFooter>
                <Button asChild className="w-full">
                  <Link to="/salon/appointments">Voir tous les rendez-vous</Link>
                </Button>
              </CardFooter>
            </Card>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center"><Users className="mr-2 h-5 w-5" />Clients</CardTitle>
                  <CardDescription>Consultez votre base de données clients.</CardDescription>
                </CardHeader>
                <CardContent><p className="text-sm text-gray-500">Prochainement disponible.</p></CardContent>
              </Card>

              <Card>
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
          </div>
        </main>
      </div>
    </div>
  );
};

export default SalonDashboard;