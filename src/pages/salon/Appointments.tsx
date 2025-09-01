import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AppointmentTable } from "@/components/salon/AppointmentTable";
import { showError } from "@/utils/toast";

type Appointment = {
  id: string;
  appointment_time: string;
  status: string;
  profiles: { full_name: string; email: string; phone_number: string | null; } | null;
  services: { name: string; price: number; duration_minutes: number; } | null;
  staff_members: { name: string } | null;
  duration_minutes: number;
  staff_member_id: string;
  salon_id: string;
};

const SalonAppointments = () => {
  const { salon } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAppointments = async () => {
    if (!salon) return;
    setLoading(true);
    
    // We can't use the RPC function anymore as it doesn't return all the needed fields.
    // We'll do a direct query instead.
    const { data, error } = await supabase
      .from("appointments")
      .select(`
        id,
        appointment_time,
        status,
        duration_minutes,
        staff_member_id,
        salon_id,
        profiles ( full_name, email, phone_number ),
        services ( name, price, duration_minutes ),
        staff_members ( name )
      `)
      .eq("salon_id", salon.id)
      .order("appointment_time", { ascending: false });

    if (error) {
      showError("Erreur lors de la récupération des rendez-vous.");
      console.error(error);
    } else {
      setAppointments(data as unknown as Appointment[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (salon) {
      fetchAppointments();
    }
  }, [salon]);

  const upcomingAppointments = appointments
    .filter(a => new Date(a.appointment_time) >= new Date())
    .sort((a, b) => new Date(a.appointment_time).getTime() - new Date(b.appointment_time).getTime());
    
  const pastAppointments = appointments.filter(a => new Date(a.appointment_time) < new Date());

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <Link to="/salon/dashboard" className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Retour au tableau de bord
        </Link>
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Gestion des Rendez-vous</h1>

        <Card>
          <CardHeader>
            <CardTitle>Tous les rendez-vous</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <Tabs defaultValue="upcoming">
                <TabsList>
                  <TabsTrigger value="upcoming">À venir</TabsTrigger>
                  <TabsTrigger value="past">Historique</TabsTrigger>
                </TabsList>
                <TabsContent value="upcoming" className="mt-4">
                  <AppointmentTable appointments={upcomingAppointments} onAppointmentUpdate={fetchAppointments} />
                </TabsContent>
                <TabsContent value="past" className="mt-4">
                  <AppointmentTable appointments={pastAppointments} onAppointmentUpdate={fetchAppointments} />
                </TabsContent>
              </Tabs>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SalonAppointments;