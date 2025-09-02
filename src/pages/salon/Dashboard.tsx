import { useAuth } from "@/context/AuthContext";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Users, Settings, Eye, Euro, CalendarCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Skeleton } from "@/components/ui/skeleton";
import { showError, showSuccess } from "@/utils/toast";
import { RescheduleAppointmentDialog } from "@/components/salon/RescheduleAppointmentDialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ClientProfileDialog } from "@/components/salon/ClientProfileDialog";
import { Badge } from "@/components/ui/badge";

type Appointment = {
  id: string;
  appointment_time: string;
  client_id: string;
  service_id: string;
  staff_member_id: string;
  status: string;
  profiles: { full_name: string | null } | null;
  services: { name: string | null; duration_minutes: number } | null;
  staff_members: { name: string | null } | null;
};

type RescheduleAppointment = {
  id: string;
  appointment_time: string;
  service_id: string;
  staff_member_id: string;
  profiles: { full_name: string | null } | null;
  services: { name: string | null; duration_minutes: number } | null;
};

const SalonDashboard = () => {
  const { salon, user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [staffCount, setStaffCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [rescheduleTarget, setRescheduleTarget] = useState<RescheduleAppointment | null>(null);
  const [viewingClientId, setViewingClientId] = useState<string | null>(null);
  const [previousUserId, setPreviousUserId] = useState<string | null>(null);

  const fetchDashboardData = async () => {
    if (!salon) return;
    setLoading(true);

    const todayDate = format(new Date(), 'yyyy-MM-dd');
    const appointmentsPromise = supabase.rpc('get_appointments_for_day', {
      p_salon_id: salon.id,
      p_date: todayDate,
    });

    const staffCountPromise = supabase
      .from("staff_members")
      .select('id', { count: 'exact', head: true })
      .eq("salon_id", salon.id);

    const [appointmentsRes, staffCountRes] = await Promise.all([appointmentsPromise, staffCountPromise]);

    if (staffCountRes.error) {
      console.error("Error fetching staff count:", staffCountRes.error);
    } else {
      setStaffCount(staffCountRes.count || 0);
    }

    if (appointmentsRes.error) {
      showError("Erreur lors de la récupération des rendez-vous du jour.");
      console.error("Error fetching appointments:", appointmentsRes.error);
      setAppointments([]);
    } else {
      const formattedAppointments = appointmentsRes.data.map((app: any) => ({
        id: app.id,
        appointment_time: app.appointment_time,
        client_id: app.client_id,
        service_id: app.service_id,
        staff_member_id: app.staff_member_id,
        status: app.status,
        profiles: { full_name: app.client_name },
        services: { name: app.service_name, duration_minutes: app.duration_minutes },
        staff_members: { name: app.staff_name },
      }));
      setAppointments(formattedAppointments as Appointment[]);
    }

    setLoading(false);
  };

  useEffect(() => {
    const currentUserId = user?.id ?? null;
    const userChanged = currentUserId !== previousUserId;
    
    if (userChanged) {
      console.log('🔄 Dashboard: Changement utilisateur détecté', previousUserId, '→', currentUserId);
      setPreviousUserId(currentUserId);
      setAppointments([]);
      setStaffCount(0);
      if (salon) {
        fetchDashboardData();
      }
      return;
    }
    
    if (salon && salon.id) {
      fetchDashboardData();
    }
  }, [salon?.id, user?.id, previousUserId]);

  const handleCancelAppointment = async (appointmentId: string) => {
    const { error } = await supabase
      .from("appointments")
      .update({ status: 'cancelled_by_salon' })
      .eq("id", appointmentId);

    if (error) {
      showError("Impossible d'annuler le rendez-vous.");
    } else {
      showSuccess("Rendez-vous annulé.");
      fetchDashboardData();
    }
  };

  const handleConfirmAppointment = async (appointmentId: string) => {
    const { error } = await supabase
      .from("appointments")
      .update({ status: 'confirmed' })
      .eq("id", appointmentId);

    if (error) {
      showError("Impossible de confirmer le rendez-vous.");
    } else {
      showSuccess("Rendez-vous confirmé.");
      fetchDashboardData();
    }
  };

  const handleMarkAsCompleted = async (appointmentId: string) => {
    const { error } = await supabase
      .from("appointments")
      .update({ status: 'completed' })
      .eq("id", appointmentId);

    if (error) {
      showError("Impossible de marquer le rendez-vous comme terminé.");
    } else {
      showSuccess("Rendez-vous marqué comme terminé.");
      fetchDashboardData();
    }
  };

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
              <CardDescription>Voici les rendez-vous pour aujourd'hui.</CardDescription>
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
                            <div className="relative flex items-center space-x-3">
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
                                  <span className="font-semibold">{app.services?.name}</span> pour <button onClick={() => setViewingClientId(app.client_id)} className="font-semibold hover:underline cursor-pointer">{app.profiles?.full_name}</button>
                                  {app.status === 'pending' && <Badge variant="outline" className="ml-2">En attente</Badge>}
                                </div>
                                <div className="mt-1 text-xs text-gray-500">
                                  avec {app.staff_members?.name}
                                </div>
                              </div>
                              <div className="flex-shrink-0 self-center space-x-2">
                                {app.status === 'pending' && (
                                  <Button size="sm" onClick={() => handleConfirmAppointment(app.id)}>Confirmer</Button>
                                )}
                                {app.status === 'confirmed' && (
                                  <>
                                    <Button variant="outline" size="sm" onClick={() => handleMarkAsCompleted(app.id)}>Terminé</Button>
                                    <Button variant="outline" size="sm" onClick={() => setRescheduleTarget({
                                      id: app.id,
                                      appointment_time: app.appointment_time,
                                      service_id: app.service_id,
                                      staff_member_id: app.staff_member_id,
                                      profiles: { full_name: app.profiles?.full_name || null },
                                      services: { name: app.services?.name || null, duration_minutes: app.services?.duration_minutes || 0 }
                                    })}>Déplacer</Button>
                                    <AlertDialog>
                                      <AlertDialogTrigger asChild>
                                        <Button variant="destructive" size="sm">Annuler</Button>
                                      </AlertDialogTrigger>
                                      <AlertDialogContent>
                                        <AlertDialogHeader>
                                          <AlertDialogTitle>Annuler ce rendez-vous ?</AlertDialogTitle>
                                          <AlertDialogDescription>
                                            Cette action est irréversible. Le client sera notifié.
                                          </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                          <AlertDialogCancel>Non</AlertDialogCancel>
                                          <AlertDialogAction onClick={() => handleCancelAppointment(app.id)}>Oui, annuler</AlertDialogAction>
                                        </AlertDialogFooter>
                                      </AlertDialogContent>
                                    </AlertDialog>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : <p className="text-sm text-gray-500 text-center py-12">Aucun rendez-vous pour aujourd'hui.</p>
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
      <RescheduleAppointmentDialog
        appointment={rescheduleTarget}
        open={!!rescheduleTarget}
        onOpenChange={(isOpen) => !isOpen && setRescheduleTarget(null)}
        onRescheduled={() => {
          setRescheduleTarget(null);
          fetchDashboardData();
        }}
      />
      <ClientProfileDialog
        clientId={viewingClientId}
        open={!!viewingClientId}
        onOpenChange={() => setViewingClientId(null)}
      />
    </div>
  );
};

export default SalonDashboard;