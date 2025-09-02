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
import { Checkbox } from "@/components/ui/checkbox";

type Appointment = {
  id: string;
  appointment_time: string;
  client_id: string;
  status: string;
  completed_at: string | null;
  profiles: { full_name: string; email: string | null; phone_number: string | null; } | null;
  services: { name: string; price: number; duration_minutes: number; } | null;
  staff_members: { name: string } | null;
  service_id: string;
  staff_member_id: string;
  salon_id: string;
};

type ClientRating = {
  appointment_id: string;
};

const ITEMS_PER_PAGE = 20;

const SalonAppointments = () => {
  const { salon, user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [clientRatings, setClientRatings] = useState<ClientRating[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedServiceId, setSelectedServiceId] = useState("all");
  const [selectedStaffId, setSelectedStaffId] = useState("all");
  const [showCancelled, setShowCancelled] = useState(false);
  const [upcomingSort, setUpcomingSort] = useState<"asc" | "desc">("asc");
  const [pastSort, setPastSort] = useState<"asc" | "desc">("desc");
  const [upcomingCurrentPage, setUpcomingCurrentPage] = useState(1);
  const [pastCurrentPage, setPastCurrentPage] = useState(1);
  const [previousUserId, setPreviousUserId] = useState<string | null>(null);

  const fetchAppointments = async () => {
    if (!salon) return;
    setLoading(true);
    const appointmentsPromise = supabase
      .rpc('get_salon_appointments', { p_salon_id: salon.id });
    
    const ratingsPromise = supabase
      .from("client_ratings")
      .select("appointment_id")
      .eq("salon_id", salon.id);

    const [appointmentsRes, ratingsRes] = await Promise.all([appointmentsPromise, ratingsPromise]);

    if (appointmentsRes.error) {
      showError("Erreur lors de la récupération des rendez-vous.");
      console.error(appointmentsRes.error);
    } else {
      setAppointments(appointmentsRes.data.map((a: any) => ({...a, salon_id: salon.id})) as Appointment[]);
    }

    if (ratingsRes.error) {
      showError("Erreur lors de la récupération des évaluations clients.");
    } else {
      setClientRatings(ratingsRes.data as ClientRating[]);
    }

    setLoading(false);
  };

  useEffect(() => {
    const currentUserId = user?.id ?? null;
    const userChanged = currentUserId !== previousUserId;
    
    if (userChanged) {
      setPreviousUserId(currentUserId);
      setAppointments([]);
      setClientRatings([]);
      if (salon) {
        fetchAppointments();
      }
      return;
    }
    
    if (salon && salon.id) {
      fetchAppointments();
    }
  }, [salon?.id, user?.id, previousUserId]);

  useEffect(() => {
    setUpcomingCurrentPage(1);
    setPastCurrentPage(1);
  }, [searchTerm, selectedServiceId, selectedStaffId, showCancelled]);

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
      const statusMatch = showCancelled || (app.status !== 'cancelled' && app.status !== 'cancelled_by_salon');
      return clientMatch && serviceMatch && staffMatch && statusMatch;
    });
  }, [appointments, searchTerm, selectedServiceId, selectedStaffId, showCancelled]);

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

  const upcomingTotalPages = Math.ceil(upcomingAppointments.length / ITEMS_PER_PAGE);
  const pastTotalPages = Math.ceil(pastAppointments.length / ITEMS_PER_PAGE);

  const paginatedUpcomingAppointments = upcomingAppointments.slice(
    (upcomingCurrentPage - 1) * ITEMS_PER_PAGE,
    upcomingCurrentPage * ITEMS_PER_PAGE
  );

  const paginatedPastAppointments = pastAppointments.slice(
    (pastCurrentPage - 1) * ITEMS_PER_PAGE,
    pastCurrentPage * ITEMS_PER_PAGE
  );

  const ratedClientAppointmentIds = new Set(clientRatings.map(r => r.appointment_id));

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
                <div className="flex items-center space-x-2 mb-4">
                  <Checkbox id="show-cancelled" checked={showCancelled} onCheckedChange={(checked) => setShowCancelled(!!checked)} />
                  <label htmlFor="show-cancelled" className="text-sm font-medium">
                    Afficher les rendez-vous annulés
                  </label>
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
                    <AppointmentTable appointments={paginatedUpcomingAppointments} onAppointmentUpdate={fetchAppointments} ratedClientAppointmentIds={ratedClientAppointmentIds} />
                    {upcomingTotalPages > 1 && (
                      <div className="mt-4 flex justify-center items-center gap-4">
                        <button
                          onClick={() => setUpcomingCurrentPage(p => Math.max(1, p - 1))}
                          disabled={upcomingCurrentPage === 1}
                          className="px-3 py-1 text-sm border rounded disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Précédent
                        </button>
                        <span className="px-4 py-2 text-sm">
                          Page {upcomingCurrentPage} sur {upcomingTotalPages}
                        </span>
                        <button
                          onClick={() => setUpcomingCurrentPage(p => Math.min(upcomingTotalPages, p + 1))}
                          disabled={upcomingCurrentPage === upcomingTotalPages}
                          className="px-3 py-1 text-sm border rounded disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Suivant
                        </button>
                      </div>
                    )}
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
                    <AppointmentTable appointments={paginatedPastAppointments} onAppointmentUpdate={fetchAppointments} ratedClientAppointmentIds={ratedClientAppointmentIds} />
                     {pastTotalPages > 1 && (
                      <div className="mt-4 flex justify-center items-center gap-4">
                        <button
                          onClick={() => setPastCurrentPage(p => Math.max(1, p - 1))}
                          disabled={pastCurrentPage === 1}
                          className="px-3 py-1 text-sm border rounded disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Précédent
                        </button>
                        <span className="px-4 py-2 text-sm">
                          Page {pastCurrentPage} sur {pastTotalPages}
                        </span>
                        <button
                          onClick={() => setPastCurrentPage(p => Math.min(pastTotalPages, p + 1))}
                          disabled={pastCurrentPage === pastTotalPages}
                          className="px-3 py-1 text-sm border rounded disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Suivant
                        </button>
                      </div>
                    )}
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