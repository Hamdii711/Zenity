import { useAuth } from "@/context/AuthContext";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Users, LogOut, Settings, Eye, Euro, CalendarCheck, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { format, startOfDay, addDays } from "date-fns";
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
  const [staffCount, setStaffCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!salon) return;
      setLoading(true);

      const today = startOfDay(new Date());
      const tomorrow = startOfDay(addDays(new Date(), 1));

      const appointmentsPromise = supabase
        .from("appointments")
        .select("id, appointment_time, profiles(full_name), services(name), staff_members(name)")
        .eq("salon_id", salon.id)
        .eq("status", "confirmed")
        .gte("appointment_time", today.toISOString())
        .lt("appointment_time", tomorrow.toISOString())
        .order("appointment_time", { ascending: true });

      const staffCountPromise = supabase
        .from("staff_members")
        .select('id', { count: 'exact', head: true })
        .eq("salon_id", salon.id);

      const [appointmentsRes, staffCountRes] = await Promise.all([appointmentsPromise, staffCountPromise]);

      if (appointmentsRes.error) {
        console.error(appointmentsRes.error);
      } else {
        setAppointments(appointmentsRes.data as Appointment[]);
      }

      if (staffCountRes.error) {
        console.error(staffCountRes.error);
      } else {
        setStaffCount(staffCountRes.count || 0);
      }

      setLoading(false);
    };

    if (salon) {
      fetchDashboardData();
    }
  }, [salon]);

  if (!salon) {
    return null;
  }

  const StatCard = ({ title, value, icon, loading }: { title: string, value: string | number, icon: React.ReactNode, loading: boolean }) => (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        {loading ? <Skeleton className="h-8 w-1/2" /> : <div className="text-2xl font-bold">{value}</div>}
      </CardContent>
    </Card>
  );

  return (
    <div className="min-h-screen bg-gray-50/50">
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{salon.name}</h1>
            <p className="text-sm text-gray-500">Bienvenue sur votre tableau de bord.</p>
          </div>
          <div className="flex items-center gap-2 mt-3 sm:mt-0">
            <Button asChild variant="outline" size="sm">
              <Link to={`/salon/${salon.id}`} target="_blank" rel="noopener noreferrer">
                <Eye className="mr-2 h-4 w-4" />
                Voir ma page
              </Link>
            </Button>
            <Button onClick={signOut} variant="outline" size="sm">
              <LogOut className="mr-2 h-4 w-4" />
              Se déconnecter
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
        <div className="grid gap-6 mb-8 md:grid-cols-2 lg:grid-cols-3">
          <StatCard title="Rendez-vous aujourd'hui" value={appointments.length} icon={<CalendarCheck className="h-4 w-4 text-muted-foreground" />} loading={loading} />
          <StatCard title="Membres de l'équipe" value={staffCount} icon={<Users className="h-4 w-4 text-muted-foreground" />} loading={loading} />
          <StatCard title="Revenu du jour" value="Bientôt" icon={<Euro className="h-4 w-4 text-muted-foreground" />} loading={false} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Rendez-vous du jour</CardTitle>
              <CardDescription>Voici les rendez-vous confirmés pour aujourd'hui.</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? <Skeleton className="h-48 w-full" /> :
                appointments.length > 0 ? (
                  <div className="flow-root">
                    <ul role="list" className="-mb-8">
                      {appointments.map((app, appIdx) => (
                        <li key={app.id}>
                          <div className="relative pb-8">
                            {appIdx !== appointments.length - 1 ? (
                              <span className="absolute left-5 top-5 -ml-px h-full w-0.5 bg-gray-200" aria-hidden="true" />
                            ) : null}
                            <div className="relative flex items-start space-x-3">
                              <div>
                                <div className="relative px-1">
                                  <div className="flex h-8 w-8 bg-primary rounded-full items-center justify-center text-primary-foreground">
                                    <p className="text-sm font-bold">{format(new Date(app.appointment_time), "HH")}</p>
                                  </div>
                                </div>
                                <p className="text-center text-xs text-gray-500">{format(new Date(app.appointment_time), "mm")}</p>
                              </div>
                              <div className="min-w-0 flex-1 py-1.5">
                                <div className="text-sm text-gray-800">
                                  <span className="font-semibold">{app.services?.name}</span> pour <span className="font-semibold">{app.profiles?.full_name}</span>
                                </div>
                                <div className="mt-1 text-xs text-gray-500">
                                  avec {app.staff_members?.name}
                                </div>
                              </div>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : <p className="text-sm text-gray-500 text-center py-12">Aucun rendez-vous confirmé pour aujourd'hui.</p>
              }
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Accès Rapide</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col space-y-2">
                <Button asChild variant="ghost" className="justify-start">
                  <Link to="/salon/appointments"><Calendar className="mr-2 h-4 w-4" />Voir tous les RDV</Link>
                </Button>
                <Button asChild variant="ghost" className="justify-start">
                  <Link to="/salon/manage"><Settings className="mr-2 h-4 w-4" />Gérer mon salon</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default SalonDashboard;