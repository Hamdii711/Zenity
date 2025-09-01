import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowDownUp } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AppointmentTable } from "@/components/salon/AppointmentTable";
import { showError } from "@/utils/toast";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

type Appointment = {
  id: string;
  appointment_time: string;
  client_id: string;
  status: string;
  profiles: { full_name: string; email: string; phone_number: string | null; } | null;
  services: { name: string; price: number; duration_minutes: number; } | null;
  staff_members: { name: string } | null;
  service_id: string;
  staff_member_id: string;
};

const SalonAppointments = () => {
  const { salon } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedServiceId, setSelectedServiceId] = useState("all");
  const [selectedStaffId, setSelectedStaffId] = useState("all");
  const [upcomingSort, setUpcomingSort] = useState<"asc" | "desc">("asc");
  const [pastSort, setPastSort] = useState<"asc" | "desc">("desc");

  const fetchAppointments = async () => {
    if (!salon) return;
    setLoading(true);
    const { data, error } = await supabase
      .rpc('get_salon_appointments', { p_salon_id: salon.id });

    if (error) {
      showError("Erreur lors de la récupération des rendez-vous.");
      console.error(error);
    } else {
      setAppointments(data as Appointment[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (salon) {
      fetchAppointments();
    }
  }, [salon]);

  const servicesList = useMemo(() => {
    const services = appointments.map(app => ({ id: app.service_id, name: app.services?.name }));
    const uniqueServices = Array.from(new Map(services.map(item => [item['id'], item])).values());
    return uniqueServices.filter(s => s.id && s.name);
  }, [appointments]);

  const staffList = useMemo(() => {
    const staff = appointments.map(app => ({ id: app.staff_member_id, name: app.staff_members?.name }));
    const uniqueStaff = Array.from(new Map(staff.map(item => [item['id'], item])).values());
    return uniqueStaff.filter(s => s.id && s.name);
  }, [appointments]);

  const filteredAppointments = useMemo(() => {
    return appointments.filter(app => {
      const clientMatch = searchTerm === "" || app.profiles?.full_name?.toLowerCase().includes(searchTerm.toLowerCase());
      const serviceMatch = selectedServiceId === "all" || app.service_id === selectedServiceId;
      const staffMatch = selectedStaffId === "all" || app.staff_member_id === selectedStaffId;
      return clientMatch && serviceMatch && staffMatch;
    });
  }, [appointments, searchTerm, selectedServiceId, selectedStaffId]);

  const upcomingAppointments = useMemo(() => {
    return filteredAppointments
      .filter(a => new Date(a.appointment_time) >= new Date())
      .sort((a, b) => {
        const timeA = new Date(a.appointment_time).getTime();
        const timeB = new Date(b.appointment_time).getTime();
        return upcomingSort === 'asc' ? timeA - timeB : timeB - timeA;
      });
  }, [filteredAppointments, upcomingSort]);

  const pastAppointments = useMemo(() => {
    return filteredAppointments
      .filter(a => new Date(a.appointment_time) < new Date())
      .sort((a, b) => {
        const timeA = new Date(a.appointment_time).getTime();
        const timeB = new Date(b.appointment_time).getTime();
        return pastSort === 'desc' ? timeB - timeA : timeA - timeB;
      });
  }, [filteredAppointments, pastSort]);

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
            <CardDescription>Recherchez, filtrez et triez vos rendez-vous pour une meilleure organisation.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4">
                  <Input
                    placeholder="Rechercher un client..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <Select value={selectedServiceId} onValueChange={setSelectedServiceId}>
                    <SelectTrigger><SelectValue placeholder="Toutes les prestations" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Toutes les prestations</SelectItem>
                      {servicesList.map(service => (
                        <SelectItem key={service.id} value={service.id}>{service.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={selectedStaffId} onValueChange={setSelectedStaffId}>
                    <SelectTrigger><SelectValue placeholder="Toute l'équipe" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Toute l'équipe</SelectItem>
                      {staffList.map(staff => (
                        <SelectItem key={staff.id} value={staff.id}>{staff.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Tabs defaultValue="upcoming">
                  <TabsList>
                    <TabsTrigger value="upcoming">À venir</TabsTrigger>
                    <TabsTrigger value="past">Historique</TabsTrigger>
                  </TabsList>
                  <TabsContent value="upcoming" className="mt-4">
                    <div className="flex justify-end mb-2">
                      <Select value={upcomingSort} onValueChange={(value) => setUpcomingSort(value as "asc" | "desc")}>
                        <SelectTrigger className="w-auto text-xs h-8">
                          <ArrowDownUp className="mr-2 h-3 w-3" />
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="asc">Du plus proche au plus lointain</SelectItem>
                          <SelectItem value="desc">Du plus lointain au plus proche</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <AppointmentTable appointments={upcomingAppointments} onAppointmentUpdate={fetchAppointments} />
                  </TabsContent>
                  <TabsContent value="past" className="mt-4">
                    <div className="flex justify-end mb-2">
                      <Select value={pastSort} onValueChange={(value) => setPastSort(value as "asc" | "desc")}>
                        <SelectTrigger className="w-auto text-xs h-8">
                          <ArrowDownUp className="mr-2 h-3 w-3" />
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="desc">Du plus récent au plus ancien</SelectItem>
                          <SelectItem value="asc">Du plus ancien au plus récent</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <AppointmentTable appointments={pastAppointments} onAppointmentUpdate={fetchAppointments} />
                  </TabsContent>
                </Tabs>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SalonAppointments;