import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { showError, showSuccess } from "@/utils/toast";
import { Loader2, User } from "lucide-react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { RescheduleAppointmentDialog } from "@/components/client/RescheduleAppointmentDialog";
import { RateAppointmentDialog } from "@/components/client/RateAppointmentDialog";
import { Badge } from "@/components/ui/badge";
import { StarRating } from "@/components/StarRating";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ClientAppointmentDetailsDialog } from "@/components/client/ClientAppointmentDetailsDialog";
import { Checkbox } from "@/components/ui/checkbox";

const profileSchema = z.object({
  full_name: z.string().min(2, { message: "Le nom complet est requis." }),
  phone_number: z.string().optional(),
  city: z.string().optional(),
  avatar: z.any().optional(),
  is_public: z.boolean(),
});

type Appointment = {
  id: string;
  appointment_time: string;
  status: string;
  completed_at: string | null;
  salons: { id: string; name: string; } | null;
  services: { name: string; duration_minutes: number; price: number; } | null;
  staff_members: { name: string; } | null;
  service_id: string;
  staff_member_id: string;
};

type FullReview = {
  id: string;
  appointment_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  salons: { name: string } | null;
};

type ClientRating = {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  salons: { name: string } | null;
};

const ClientProfile = () => {
  const { profile, user, updateProfile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [reviews, setReviews] = useState<FullReview[]>([]);
  const [clientRatings, setClientRatings] = useState<ClientRating[]>([]);
  const [loadingAppointments, setLoadingAppointments] = useState(true);
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [ratingTarget, setRatingTarget] = useState<Appointment | null>(null);
  const [detailsTarget, setDetailsTarget] = useState<Appointment | null>(null);
  const [activeTab, setActiveTab] = useState("profile");
  const [averageRating, setAverageRating] = useState(0);
  const [showCancelled, setShowCancelled] = useState(false);

  const fetchAppointmentsAndReviews = async () => {
    if (!user) return;
    setLoadingAppointments(true);
    
    const appointmentsPromise = supabase
      .from("appointments")
      .select("*, salons(id, name), services(name, duration_minutes, price), staff_members(name)")
      .eq("client_id", user.id)
      .order("appointment_time", { ascending: false });

    const reviewsPromise = supabase
      .from("reviews")
      .select("*, salons(name)")
      .eq("client_id", user.id)
      .order("created_at", { ascending: false });

    const clientRatingsPromise = supabase
      .from("client_ratings")
      .select("*, salons(name)")
      .eq("client_id", user.id)
      .order("created_at", { ascending: false });

    const [
      { data: appointmentsData, error: appointmentsError }, 
      { data: reviewsData, error: reviewsError },
      { data: clientRatingsData, error: clientRatingsError }
    ] = await Promise.all([appointmentsPromise, reviewsPromise, clientRatingsPromise]);

    if (appointmentsError || reviewsError || clientRatingsError) {
      showError("Erreur lors de la récupération de vos données.");
    } else {
      setAppointments(appointmentsData as Appointment[]);
      setReviews(reviewsData as FullReview[]);
      setClientRatings(clientRatingsData as ClientRating[]);
      if (clientRatingsData && clientRatingsData.length > 0) {
        const avg = clientRatingsData.reduce((sum, r) => sum + r.rating, 0) / clientRatingsData.length;
        setAverageRating(avg);
      } else {
        setAverageRating(0);
      }
    }
    setLoadingAppointments(false);
  };

  useEffect(() => {
    if (user) {
      fetchAppointmentsAndReviews();
    }
  }, [user]);

  const form = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: profile?.full_name || "",
      phone_number: profile?.phone_number || "",
      city: profile?.city || "",
      is_public: profile?.is_public || false,
    },
  });

  const onSubmit = async (values: z.infer<typeof profileSchema>) => {
    if (!user || !profile) return;
    setLoading(true);
    try {
      let avatarUrl = profile.avatar_url;
      const file = values.avatar?.[0];

      if (file) {
        if (profile.avatar_url) {
          const oldAvatarPath = profile.avatar_url.split('/').slice(-2).join('/');
          await supabase.storage.from("profile_avatars").remove([oldAvatarPath]);
        }

        const filePath = `${user.id}/${Date.now()}_${file.name}`;
        const { error: uploadError } = await supabase.storage.from("profile_avatars").upload(filePath, file);
        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage.from("profile_avatars").getPublicUrl(filePath);
        avatarUrl = urlData.publicUrl;
      }

      const { full_name, phone_number, city, is_public } = values;
      const { data: updatedProfile, error } = await supabase
        .from("profiles")
        .update({ full_name, phone_number, city, is_public, avatar_url: avatarUrl })
        .eq("id", user.id)
        .select()
        .single();

      if (error) throw error;
      showSuccess("Profil mis à jour avec succès !");
      if (updatedProfile) {
        updateProfile(updatedProfile);
      }
    } catch (error: any) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelAppointment = async (appointmentId: string) => {
    const { error } = await supabase
      .rpc('cancel_appointment', { p_appointment_id: appointmentId });

    if (error) {
      showError("Impossible d'annuler le rendez-vous: " + error.message);
    } else {
      showSuccess("Rendez-vous annulé.");
      fetchAppointmentsAndReviews();
    }
  };

  const handleRatingClick = () => {
    if (averageRating > 0) {
      setActiveTab("reviews");
    }
  };

  const filteredAppointments = useMemo(() => {
    return appointments.filter(app => showCancelled || (app.status !== 'cancelled' && app.status !== 'cancelled_by_salon'));
  }, [appointments, showCancelled]);

  const upcomingAppointments = useMemo(() => {
    return filteredAppointments.filter(a => new Date(a.appointment_time) > new Date() && a.status === 'confirmed');
  }, [filteredAppointments]);

  const pastAppointments = useMemo(() => {
    return filteredAppointments.filter(a => new Date(a.appointment_time) <= new Date() || a.status === 'completed');
  }, [filteredAppointments]);

  const ratedAppointmentIds = new Set(reviews.map(r => r.appointment_id));

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-2xl mx-auto space-y-8">
        <div className="mb-6">
            <Button asChild variant="outline" size="sm">
                <Link to="/">Retour à l'accueil</Link>
            </Button>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} defaultValue="profile">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="profile">Profil</TabsTrigger>
            <TabsTrigger value="history">Historique</TabsTrigger>
            <TabsTrigger value="reviews">Avis Reçus</TabsTrigger>
          </TabsList>
          <TabsContent value="profile" className="space-y-8 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Mon Profil</CardTitle>
                {averageRating > 0 && (
                  <div onClick={handleRatingClick} className="cursor-pointer flex items-center gap-2 pt-2">
                    <StarRating rating={averageRating} readonly />
                    <span className="text-xs text-gray-500 hover:underline">Votre note moyenne (voir les avis)</span>
                  </div>
                )}
                <CardDescription className="pt-2">Gérez vos informations personnelles et vos préférences.</CardDescription>
                {user && <p className="text-sm text-gray-500 pt-2">Inscrit depuis le {format(new Date(user.created_at), "d MMMM yyyy", { locale: fr })}</p>}
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <div className="flex items-center gap-4">
                      <Avatar className="h-20 w-20">
                        <AvatarImage src={profile?.avatar_url} alt={profile?.full_name} />
                        <AvatarFallback><User /></AvatarFallback>
                      </Avatar>
                      <FormField
                        control={form.control}
                        name="avatar"
                        render={({ field }) => (
                          <FormItem className="flex-grow">
                            <FormLabel>Photo de profil</FormLabel>
                            <FormControl>
                              <Input type="file" accept="image/*" onChange={(e) => field.onChange(e.target.files)} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="full_name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nom complet</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="phone_number"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Numéro de téléphone</FormLabel>
                            <FormControl><Input {...field} /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="city"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Ville</FormLabel>
                            <FormControl><Input placeholder="Paris" {...field} /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="is_public"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                          <div className="space-y-0.5">
                            <FormLabel>Profil Public</FormLabel>
                            <FormMessage>
                              Si activé, d'autres utilisateurs pourront voir votre nom et photo.
                            </FormMessage>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <Button type="submit" disabled={loading} className="w-full sm:w-auto">
                      {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Enregistrer les modifications
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Mes rendez-vous</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-2 mb-4">
                  <Checkbox id="show-cancelled" checked={showCancelled} onCheckedChange={(checked) => setShowCancelled(!!checked)} />
                  <label htmlFor="show-cancelled" className="text-sm font-medium">
                    Afficher les rendez-vous annulés
                  </label>
                </div>
                <h3 className="font-semibold mb-2">Prochains rendez-vous</h3>
                {loadingAppointments ? <Skeleton className="h-20 w-full" /> :
                  upcomingAppointments.length > 0 ? (
                    <ul className="space-y-3 mb-6">
                      {upcomingAppointments.map(app => (
                        <li key={app.id} className="p-3 border rounded-md">
                          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
                            <div className="flex-grow cursor-pointer hover:bg-gray-50 -m-3 p-3" onClick={() => setDetailsTarget(app)}>
                              <p className="font-medium">{app.services?.name} avec {app.staff_members?.name}</p>
                              <p className="text-sm text-gray-500">chez {app.salons?.name}</p>
                              <p className="text-sm text-gray-500">{format(new Date(app.appointment_time), "EEEE d MMMM yyyy 'à' HH:mm", { locale: fr })}</p>
                            </div>
                            <div className="flex items-center gap-2 mt-2 sm:mt-0 self-end sm:self-center pl-4">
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
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="text-sm text-center text-gray-500 py-4">Aucun rendez-vous à venir.</p>
                }

                <h3 className="font-semibold mb-2">Derniers rendez-vous passés</h3>
                {loadingAppointments ? <Skeleton className="h-20 w-full" /> :
                  pastAppointments.length > 0 ? (
                    <>
                      <ul className="space-y-3">
                        {pastAppointments.slice(0, 5).map(app => {
                          const isRated = ratedAppointmentIds.has(app.id);
                          const isRatable = 
                            app.status === 'completed' &&
                            !isRated &&
                            new Date(app.appointment_time) < new Date() &&
                            !!app.completed_at &&
                            new Date() < new Date(new Date(app.completed_at).getTime() + 24 * 60 * 60 * 1000);

                          return (
                            <li key={app.id} className={`p-3 border rounded-md ${app.status.includes('cancelled') ? 'bg-red-50 text-gray-500' : ''}`}>
                              <div className="flex justify-between items-center">
                                <div className="flex-grow cursor-pointer hover:bg-gray-50 -m-3 p-3" onClick={() => setDetailsTarget(app)}>
                                  <p className="font-medium">{app.services?.name} avec {app.staff_members?.name}</p>
                                  <p className="text-sm">chez {app.salons?.name}</p>
                                  <p className="text-sm">{format(new Date(app.appointment_time), "d MMMM yyyy 'à' HH:mm", { locale: fr })}</p>
                                </div>
                                <div className="pl-4">
                                  {app.status.includes('cancelled') && <Badge variant="destructive">Annulé</Badge>}
                                  {isRatable && (
                                    <Button size="sm" onClick={() => setRatingTarget(app)}>Noter</Button>
                                  )}
                                  {app.status === 'completed' && isRated && (
                                    <Badge variant="secondary">Noté</Badge>
                                  )}
                                  {app.status === 'completed' && !isRatable && !isRated && (
                                    <Badge variant="outline">Expiré</Badge>
                                  )}
                                </div>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                      {pastAppointments.length > 5 && (
                        <Button variant="link" className="w-full mt-4" onClick={() => setActiveTab("history")}>
                          Voir tout l'historique
                        </Button>
                      )}
                    </>
                  ) : <p className="text-sm text-center text-gray-500 py-4">Aucun rendez-vous dans votre historique.</p>
                }
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="history" className="space-y-8 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Historique complet</CardTitle>
                <CardDescription>Retrouvez ici tous vos rendez-vous passés.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-2 mb-4">
                  <Checkbox id="show-cancelled-history" checked={showCancelled} onCheckedChange={(checked) => setShowCancelled(!!checked)} />
                  <label htmlFor="show-cancelled-history" className="text-sm font-medium">
                    Afficher les rendez-vous annulés
                  </label>
                </div>
              {loadingAppointments ? <Skeleton className="h-48 w-full" /> :
                  pastAppointments.length > 0 ? (
                    <ul className="space-y-3">
                      {pastAppointments.map(app => {
                        const isRated = ratedAppointmentIds.has(app.id);
                        const isRatable = 
                          app.status === 'completed' &&
                          !isRated &&
                          new Date(app.appointment_time) < new Date() &&
                          !!app.completed_at &&
                          new Date() < new Date(new Date(app.completed_at).getTime() + 24 * 60 * 60 * 1000);

                        return (
                          <li key={app.id} className={`p-3 border rounded-md ${app.status.includes('cancelled') ? 'bg-red-50 text-gray-500' : ''}`}>
                            <div className="flex justify-between items-center">
                              <div className="flex-grow cursor-pointer hover:bg-gray-50 -m-3 p-3" onClick={() => setDetailsTarget(app)}>
                                <p className="font-medium">{app.services?.name} avec {app.staff_members?.name}</p>
                                <p className="text-sm">chez {app.salons?.name}</p>
                                <p className="text-sm">{format(new Date(app.appointment_time), "d MMMM yyyy 'à' HH:mm", { locale: fr })}</p>
                              </div>
                              <div className="pl-4">
                                {app.status.includes('cancelled') && <Badge variant="destructive">Annulé</Badge>}
                                {isRatable && (
                                  <Button size="sm" onClick={() => setRatingTarget(app)}>Noter</Button>
                                )}
                                {app.status === 'completed' && isRated && (
                                  <Badge variant="secondary">Noté</Badge>
                                )}
                                {app.status === 'completed' && !isRatable && !isRated && (
                                  <Badge variant="outline">Expiré</Badge>
                                )}
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  ) : <p className="text-sm text-center text-gray-500 py-4">Aucun rendez-vous dans votre historique.</p>
                }
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="reviews" className="space-y-8 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Avis des Salons sur Vous</CardTitle>
                <CardDescription>Voici les évaluations que les professionnels vous ont laissées.</CardDescription>
              </CardHeader>
              <CardContent>
                {loadingAppointments ? <Skeleton className="h-24 w-full" /> :
                  clientRatings.length > 0 ? (
                    <ul className="space-y-4">
                      {clientRatings.map(rating => (
                        <li key={rating.id} className="p-4 border rounded-lg">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-semibold">Avis de {rating.salons?.name || 'un salon'}</p>
                              <p className="text-sm text-gray-500">{format(new Date(rating.created_at), "d MMMM yyyy", { locale: fr })}</p>
                            </div>
                            <StarRating rating={rating.rating} readonly />
                          </div>
                          {rating.comment && <p className="mt-2 text-sm text-gray-700 italic">"{rating.comment}"</p>}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-center text-gray-500 py-4">Aucun salon ne vous a encore évalué.</p>
                  )
                }
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
      <RescheduleAppointmentDialog
        appointment={rescheduleTarget}
        open={!!rescheduleTarget}
        onOpenChange={(isOpen) => !isOpen && setRescheduleTarget(null)}
        onRescheduled={() => {
          setRescheduleTarget(null);
          fetchAppointmentsAndReviews();
        }}
      />
      <RateAppointmentDialog
        appointment={ratingTarget}
        open={!!ratingTarget}
        onOpenChange={(isOpen) => !isOpen && setRatingTarget(null)}
        onRated={() => {
          setRatingTarget(null);
          fetchAppointmentsAndReviews();
        }}
      />
      <ClientAppointmentDetailsDialog
        appointment={detailsTarget}
        open={!!detailsTarget}
        onOpenChange={(isOpen) => !isOpen && setDetailsTarget(null)}
      />
    </div>
  );
};

export default ClientProfile;