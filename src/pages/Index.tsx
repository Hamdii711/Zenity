import { MadeWithDyad } from "@/components/made-with-dyad";
import { useAuth } from "@/context/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { showError, showSuccess } from "@/utils/toast";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Calendar, Clock, PlusCircle, Store, User } from "lucide-react";
import { RescheduleAppointmentDialog } from "@/components/client/RescheduleAppointmentDialog";
import { RateAppointmentDialog } from "@/components/client/RateAppointmentDialog";
import { AppointmentsToRateDialog } from "@/components/client/AppointmentsToRateDialog";
import { WelcomePopup } from "@/components/WelcomePopup";

type Appointment = {
  id: string;
  appointment_time: string;
  status: string;
  completed_at: string | null;
  salons: { name: string; id: string; } | null;
  services: { name: string; duration_minutes: number; } | null;
  staff_members: { name: string; } | null;
  service_id: string;
  staff_member_id: string;
};

type Review = {
  appointment_id: string;
};

const Index = () => {
  const { session, profile, salon, loading } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingAppointments, setLoadingAppointments] = useState(true);
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [ratingTarget, setRatingTarget] = useState<Appointment | null>(null);
  const [isRateSummaryOpen, setRateSummaryOpen] = useState(false);
  const [isWelcomePopupOpen, setWelcomePopupOpen] = useState(false);

  const fetchClientData = async () => {
    if (!session?.user) return;
    setLoadingAppointments(true);
    
    const appointmentsPromise = supabase
      .from("appointments")
      .select("*, salons(id, name), services(name, duration_minutes), staff_members(name)")
      .eq("client_id", session.user.id)
      .order("appointment_time", { ascending: false });

    const reviewsPromise = supabase
      .from("reviews")
      .select("appointment_id")
      .eq("client_id", session.user.id);

    const [
      { data: appointmentsData, error: appointmentsError }, 
      { data: reviewsData, error: reviewsError },
    ] = await Promise.all([appointmentsPromise, reviewsPromise]);

    if (appointmentsError || reviewsError) {
      showError("Erreur lors de la récupération de vos données.");
    } else {
      const fetchedAppointments = appointmentsData as Appointment[];
      const fetchedReviews = reviewsData as Review[];
      setAppointments(fetchedAppointments);
      setReviews(fetchedReviews);

      const ratedIds = new Set(fetchedReviews.map(r => r.appointment_id));
      const toRate = fetchedAppointments.filter(app => {
        // Condition 1: Status must be 'completed'
        if (app.status !== 'completed') return false;
        // Condition 2: Must not be already rated
        if (ratedIds.has(app.id)) return false;
        // Condition 3: Appointment time must be in the past
        if (new Date(app.appointment_time) > new Date()) return false;
        // Condition 4: Must have a completion date
        if (!app.completed_at) return false;
        // Condition 5: Must be within 24 hours of completion
        const completedTime = new Date(app.completed_at);
        const twentyFourHoursAfterCompletion = new Date(completedTime.getTime() + 24 * 60 * 60 * 1000);
        return new Date() < twentyFourHoursAfterCompletion;
      });

      if (toRate.length > 0) {
        setRateSummaryOpen(true);
      }
    }
    setLoadingAppointments(false);
  };

  // Effect for redirection and data fetching based on role
  useEffect(() => {
    if (loading) return;

    if (!session) {
      navigate("/auth");
    } else if (profile?.role === 'admin') {
      navigate('/admin/dashboard');
    } else if (profile?.role === 'salon') {
      if (salon) {
        navigate('/salon/dashboard');
      } else {
        navigate('/salon/onboarding');
      }
    } else if (profile?.role === 'client') {
      fetchClientData();
    }
  }, [session, profile, salon, loading, navigate]);

  // Effect for one-time welcome popup
  useEffect(() => {
    if (loading || profile?.role !== 'client') return;

    const hasSeenPopup = localStorage.getItem('hasSeenWelcomePopup');
    if (!hasSeenPopup) {
      setWelcomePopupOpen(true);
      localStorage.setItem('hasSeenWelcomePopup', 'true');
    }
  }, [loading, profile]);

  const handleCancelAppointment = async (appointmentId: string) => {
    const { error } = await supabase
      .from("appointments")
      .update({ status: 'cancelled' })
      .eq("id", appointmentId);

    if (error) {
      showError("Impossible d'annuler le rendez-vous.");
    } else {
      showSuccess("Rendez-vous annulé.");
      fetchClientData();
    }
  };

  if (loading || !session || profile?.role !== 'client') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col space-y-3">
          <Skeleton className="h-[125px] w-[250px] rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-[250px]" />
            <Skeleton className="h-4 w-[200px]" />
          </div>
        </div>
      </div>
    );
  }

  const ratedAppointmentIds = new Set(reviews.map(r => r.appointment_id));
  const appointmentsToRate = appointments.filter(app => {
    // Condition 1: Status must be 'completed'
    if (app.status !== 'completed') return false;
    // Condition 2: Must not be already rated
    if (ratedAppointmentIds.has(app.id)) return false;
    // Condition 3: Appointment time must be in the past
    if (new Date(app.appointment_time) > new Date()) return false;
    // Condition 4: Must have a completion date
    if (!app.completed_at) return false;
    // Condition 5: Must be within 24 hours of completion
    const completedTime = new Date(app.completed_at);
    const twentyFourHoursAfterCompletion = new Date(completedTime.getTime() + 24 * 60 * 60 * 1000);
    return new Date() < twentyFourHoursAfterCompletion;
  });
  const upcomingAppointments = appointments.filter(a => new Date(a.appointment_time) > new Date() && a.status === 'confirmed');
  const pastAppointments = appointments.filter(a => new Date(a.appointment_time) <= new Date() || a.status !== 'confirmed');

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <WelcomePopup open={isWelcomePopupOpen} onOpenChange={setWelcomePopupOpen} />
      <div className="max-w-4xl mx-auto">
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Bonjour, {profile?.full_name} !</h1>
            <p className="text-md text-gray-600 mt-1">Bienvenue sur votre espace personnel.</p>
          </div>
          <div className="flex items-center gap-2 mt-4 sm:mt-0">
            <Button asChild>
              <Link to="/salons"><PlusCircle className="mr-2 h-4 w-4" />Nouveau RDV</Link>
            </Button>
          </div>
        </header>

        <main className="space-y-8">
          <Card>
            <CardHeader><CardTitle>Mes prochains rendez-vous</CardTitle></CardHeader>
            <CardContent>
              {loadingAppointments ? <Skeleton className="h-24 w-full" /> :
                upcomingAppointments.length > 0 ? (
                  <ul className="space-y-4">
                    {upcomingAppointments.map(app => (
                      <li key={app.id} className="p-4 border rounded-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div className="flex-grow space-y-1">
                          <p className="font-semibold">{app.services?.name}</p>
                          <div className="flex items-center gap-2 text-sm text-gray-500"><Store className="h-4 w-4" /><p>chez {app.salons?.name}</p></div>
                          <div className="flex items-center gap-2 text-sm text-gray-500"><User className="h-4 w-4" /><p>avec {app.staff_members?.name}</p></div>
                          <div className="flex items-center gap-4 text-sm text-gray-600 pt-1">
                              <div className="flex items-center gap-2"><Calendar className="h-4 w-4" /><p>{format(new Date(app.appointment_time), "d MMMM yyyy", { locale: fr })}</p></div>
                              <div className="flex items-center gap-2"><Clock className="h-4 w-4" /><p>{format(new Date(app.appointment_time), "HH:mm")}</p></div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 self-end sm:self-center">
                          <Button variant="outline" size="sm" onClick={() => setRescheduleTarget(app)}>Modifier</Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild><Button variant="destructive" size="sm">Annuler</Button></AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader><AlertDialogTitle>Êtes-vous sûr(e) ?</AlertDialogTitle><AlertDialogDescription>Cette action est irréversible. Voulez-vous vraiment annuler ce rendez-vous ?</AlertDialogDescription></AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Non</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleCancelAppointment(app.id)}>Oui, annuler</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-center text-gray-500 py-8">Vous n'avez aucun rendez-vous à venir.</p>
              }
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Historique des rendez-vous</CardTitle></CardHeader>
            <CardContent>
              {loadingAppointments ? <Skeleton className="h-24 w-full" /> :
                pastAppointments.length > 0 ? (
                  <ul className="space-y-3">
                    {pastAppointments.slice(0, 5).map(app => (
                      <li key={app.id} className={`p-3 border rounded-md flex justify-between items-center ${app.status.includes('cancelled') ? 'bg-red-50 text-gray-500' : ''}`}>
                        <div>
                          <p className="font-medium">{app.services?.name} avec {app.staff_members?.name}</p>
                          <p className="text-sm">chez {app.salons?.name}</p>
                          <p className="text-sm">{format(new Date(app.appointment_time), "d MMMM yyyy 'à' HH:mm", { locale: fr })}</p>
                        </div>
                        {app.status.includes('cancelled') ? <span className="text-sm font-semibold text-red-600">Annulé</span> : 
                          <Button asChild variant="secondary" size="sm"><Link to={`/salon/${app.salons?.id}`}>Réserver à nouveau</Link></Button>
                        }
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-center text-gray-500 py-8">Votre historique est vide.</p>
              }
            </CardContent>
          </Card>
        </main>
        <MadeWithDyad />
      </div>
      <AppointmentsToRateDialog
        open={isRateSummaryOpen}
        onOpenChange={setRateSummaryOpen}
        appointments={appointmentsToRate}
        onSelectAppointment={(app) => setRatingTarget(app)}
      />
      <RescheduleAppointmentDialog
        appointment={rescheduleTarget}
        open={!!rescheduleTarget}
        onOpenChange={(isOpen) => !isOpen && setRescheduleTarget(null)}
        onRescheduled={() => {
          setRescheduleTarget(null);
          fetchClientData();
        }}
      />
      <RateAppointmentDialog
        appointment={ratingTarget}
        open={!!ratingTarget}
        onOpenChange={(isOpen) => !isOpen && setRatingTarget(null)}
        onRated={() => {
          setRatingTarget(null);
          fetchClientData();
        }}
      />
    </div>
  );
};

export default Index;