import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { User, ShieldOff, MapPin, Calendar, BarChart2, History, Ban, Loader2, ShieldCheck } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { Button } from "../ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "../ui/alert-dialog";
import { showError, showSuccess } from "@/utils/toast";
import { StarRating } from "../StarRating";

type Profile = {
  full_name: string;
  avatar_url: string | null;
  city: string | null;
  created_at: string;
};

type AppointmentHistory = {
  id: string;
  service_name: string;
  appointment_time: string;
  status: string;
};

type Stats = {
  total_appointments: number;
  completed_appointments: number;
  cancelled_appointments: number;
};

type ClientRating = {
  rating: number;
  comment: string | null;
  created_at: string;
  salon_name: string;
};

type ClientProfileDialogProps = {
  clientId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export const ClientProfileDialog = ({ clientId, open, onOpenChange }: ClientProfileDialogProps) => {
  const { salon, user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [history, setHistory] = useState<AppointmentHistory[] | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [clientRatings, setClientRatings] = useState<ClientRating[] | null>(null);
  const [averageClientRating, setAverageClientRating] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [loadingBlockStatus, setLoadingBlockStatus] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const fetchProfileData = useCallback(async () => {
    if (!clientId || !salon) return;
    setLoading(true);
    setProfile(null);
    setHistory(null);
    setStats(null);
    setClientRatings(null);
    setAverageClientRating(0);
    setIsBlocked(false);

    const profilePromise = supabase
      .from("profiles")
      .select("full_name, avatar_url, city, created_at")
      .eq("id", clientId)
      .single();

    const historyPromise = supabase.rpc('get_client_history_for_salon', {
      p_client_id: clientId,
      p_salon_id: salon.id,
    });

    const blockStatusPromise = supabase
      .from("blocked_clients")
      .select('id')
      .eq('salon_id', salon.id)
      .eq('client_id', clientId)
      .maybeSingle();
      
    const ratingsPromise = supabase.rpc('get_client_ratings', { p_client_id: clientId });

    const [profileRes, historyRes, blockStatusRes, ratingsRes] = await Promise.all([profilePromise, historyPromise, blockStatusPromise, ratingsPromise]);

    if (profileRes.data) {
      setProfile(profileRes.data);
    } else {
       console.log("Could not fetch profile, it might be private.");
    }

    if (historyRes.error) {
      console.error("Error fetching client history:", historyRes.error);
    } else {
      setStats(historyRes.data.stats);
      setHistory(historyRes.data.history);
    }

    if (blockStatusRes.data) {
      setIsBlocked(true);
    }

    if (ratingsRes.data) {
      setClientRatings(ratingsRes.data);
      if (ratingsRes.data.length > 0) {
        const avg = ratingsRes.data.reduce((sum: number, r: ClientRating) => sum + r.rating, 0) / ratingsRes.data.length;
        setAverageClientRating(avg);
      }
    }

    setLoading(false);
  }, [clientId, salon]);

  useEffect(() => {
    if (open) {
      fetchProfileData();
    }
  }, [clientId, open, fetchProfileData]);

  const handleBlockClient = async () => {
    if (!clientId || !salon || !user) return;
    setLoadingBlockStatus(true);
    const { error } = await supabase.from("blocked_clients").insert({
      salon_id: salon.id,
      client_id: clientId,
      blocker_id: user.id,
    });
    if (error) {
      showError(error.message);
    } else {
      showSuccess("Client bloqué avec succès.");
      setIsBlocked(true);
    }
    setLoadingBlockStatus(false);
  };

  const handleUnblockClient = async () => {
    if (!clientId || !salon) return;
    setLoadingBlockStatus(true);
    const { error } = await supabase
      .from("blocked_clients")
      .delete()
      .eq('salon_id', salon.id)
      .eq('client_id', clientId);
    if (error) {
      showError(error.message);
    } else {
      showSuccess("Client débloqué.");
      setIsBlocked(false);
    }
    setLoadingBlockStatus(false);
  };

  const handleCancelAppointment = async (appointmentId: string) => {
    setCancellingId(appointmentId);
    const { error } = await supabase
      .from("appointments")
      .update({ status: 'cancelled_by_salon' })
      .eq("id", appointmentId);

    if (error) {
      showError("Impossible d'annuler le rendez-vous.");
    } else {
      showSuccess("Rendez-vous annulé.");
      fetchProfileData(); // Refresh the history
    }
    setCancellingId(null);
  };

  const getStatusBadge = (status: string) => {
    if (status.includes('cancelled')) {
      return <Badge variant="destructive">Annulé</Badge>;
    }
    return <Badge variant="secondary">Terminé</Badge>;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Profil Client</DialogTitle>
        </DialogHeader>
        {loading ? (
          <div className="space-y-4 py-4">
            <div className="flex items-center space-x-4"><Skeleton className="h-16 w-16 rounded-full" /><div className="space-y-2"><Skeleton className="h-4 w-[150px]" /><Skeleton className="h-4 w-[200px]" /></div></div>
            <Skeleton className="h-24 w-full" /><Skeleton className="h-32 w-full" />
          </div>
        ) : profile ? (
          <div className="py-4 space-y-6">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16"><AvatarImage src={profile.avatar_url || undefined} /><AvatarFallback><User /></AvatarFallback></Avatar>
              <div>
                <p className="text-lg font-semibold flex items-center gap-2">{profile.full_name} {isBlocked && <Badge variant="destructive">Bloqué</Badge>}</p>
                {profile.city && <p className="text-sm text-gray-500 flex items-center mt-1"><MapPin className="h-4 w-4 mr-1.5" /> {profile.city}</p>}
                {profile.created_at && <p className="text-sm text-gray-500 flex items-center mt-1"><Calendar className="h-4 w-4 mr-1.5" /> Membre depuis {format(new Date(profile.created_at), "MMMM yyyy", { locale: fr })}</p>}
              </div>
            </div>

            {clientRatings && (
              <div>
                <h3 className="text-sm font-semibold mb-2 flex items-center"><ShieldCheck className="h-4 w-4 mr-2" />Évaluation du client (tous salons)</h3>
                {clientRatings.length > 0 ? (
                  <div className="p-3 border rounded-lg space-y-3">
                    <div className="flex items-center gap-2">
                      <StarRating rating={averageClientRating} readonly />
                      <span className="text-xs text-gray-500">({averageClientRating.toFixed(1)} / 5 sur {clientRatings.length} avis)</span>
                    </div>
                    <div className="space-y-2 max-h-32 overflow-y-auto pr-2">
                      {clientRatings.map((rating, i) => (
                        <div key={i} className="text-xs border-t pt-2">
                          <div className="flex justify-between items-center">
                            <p className="font-semibold">{rating.salon_name}</p>
                            <StarRating rating={rating.rating} readonly size="sm" />
                          </div>
                          {rating.comment && <p className="italic text-gray-600">"{rating.comment}"</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-center text-gray-500 p-3 border rounded-lg">Ce client n'a pas encore été évalué.</p>
                )}
              </div>
            )}

            {stats && (
              <div>
                <h3 className="text-sm font-semibold mb-2 flex items-center"><BarChart2 className="h-4 w-4 mr-2" />Statistiques (dans ce salon)</h3>
                <div className="grid grid-cols-3 gap-2 text-center p-2 border rounded-lg">
                  <div><p className="text-xl font-bold">{stats.total_appointments}</p><p className="text-xs text-gray-500">Total RDV</p></div>
                  <div><p className="text-xl font-bold text-green-600">{stats.completed_appointments}</p><p className="text-xs text-gray-500">Terminés</p></div>
                  <div><p className="text-xl font-bold text-red-600">{stats.cancelled_appointments}</p><p className="text-xs text-gray-500">Annulés</p></div>
                </div>
              </div>
            )}

            {history && history.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold mb-2 flex items-center"><History className="h-4 w-4 mr-2" />Historique (dans ce salon)</h3>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                  {history.map((item) => {
                    const isUpcoming = new Date(item.appointment_time) > new Date() && item.status === 'confirmed';
                    return (
                      <div key={item.id} className="flex justify-between items-center text-sm p-2 border-b">
                        <div>
                          <p className="font-medium">{item.service_name}</p>
                          <p className="text-xs text-gray-500">{format(new Date(item.appointment_time), "d MMMM yyyy", { locale: fr })}</p>
                        </div>
                        {isUpcoming ? (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="destructive" size="sm" className="h-7">Annuler</Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Annuler ce rendez-vous ?</AlertDialogTitle>
                                <AlertDialogDescription>Cette action est irréversible. Le client sera notifié.</AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Non</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleCancelAppointment(item.id)} disabled={cancellingId === item.id}>
                                  {cancellingId === item.id && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                  Oui, annuler
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        ) : getStatusBadge(item.status)}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            
            <div className="p-4 border-t border-destructive/50 bg-destructive/5 rounded-lg">
                <h3 className="text-sm font-semibold text-destructive flex items-center"><Ban className="h-4 w-4 mr-2"/>Zone de danger</h3>
                <p className="text-xs text-destructive/80 mt-1 mb-3">Cette action empêchera le client de prendre de nouveaux rendez-vous dans votre salon.</p>
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant={isBlocked ? "secondary" : "destructive"} size="sm" className="w-full">
                            {isBlocked ? "Débloquer le client" : "Bloquer le client"}
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Êtes-vous sûr(e) ?</AlertDialogTitle>
                            <AlertDialogDescription>
                                {isBlocked ? "Cette action autorisera à nouveau le client à prendre rendez-vous." : "Cette action empêchera ce client de prendre de nouveaux rendez-vous. Il ne sera pas notifié."}
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Annuler</AlertDialogCancel>
                            <AlertDialogAction onClick={isBlocked ? handleUnblockClient : handleBlockClient} disabled={loadingBlockStatus}>
                                {loadingBlockStatus && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Confirmer
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>

          </div>
        ) : (
          <div className="flex flex-col items-center justify-center text-center py-8">
            <ShieldOff className="h-12 w-12 text-gray-400 mb-4" />
            <p className="font-semibold">Profil Privé ou Inconnu</p>
            <p className="text-sm text-gray-500">Les informations de ce client ne sont pas disponibles.</p>
          </div>
        )}
        <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>Fermer</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};