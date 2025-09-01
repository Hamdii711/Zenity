import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { User, ShieldOff, MapPin, Calendar, BarChart2, History, CheckCircle, XCircle } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";

type Profile = {
  full_name: string;
  avatar_url: string | null;
  city: string | null;
  created_at: string;
};

type AppointmentHistory = {
  service_name: string;
  appointment_time: string;
  status: string;
};

type Stats = {
  total_appointments: number;
  completed_appointments: number;
  cancelled_appointments: number;
};

type ClientProfileDialogProps = {
  clientId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export const ClientProfileDialog = ({ clientId, open, onOpenChange }: ClientProfileDialogProps) => {
  const { salon } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [history, setHistory] = useState<AppointmentHistory[] | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && clientId && salon) {
      setLoading(true);
      setProfile(null);
      setHistory(null);
      setStats(null);

      const fetchProfileData = async () => {
        const profilePromise = supabase
          .from("profiles")
          .select("full_name, avatar_url, city, created_at")
          .eq("id", clientId)
          .eq("is_public", true)
          .single();

        const historyPromise = supabase.rpc('get_client_history_for_salon', {
          p_client_id: clientId,
          p_salon_id: salon.id,
        });

        const [profileRes, historyRes] = await Promise.all([profilePromise, historyPromise]);

        if (profileRes.error) {
          console.log("Profile is private or does not exist.");
        } else {
          setProfile(profileRes.data);
        }

        if (historyRes.error) {
          console.error("Error fetching client history:", historyRes.error);
        } else {
          setStats(historyRes.data.stats);
          setHistory(historyRes.data.history);
        }

        setLoading(false);
      };
      fetchProfileData();
    }
  }, [clientId, open, salon]);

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
            <div className="flex items-center space-x-4">
              <Skeleton className="h-16 w-16 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-[150px]" />
                <Skeleton className="h-4 w-[200px]" />
              </div>
            </div>
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : profile ? (
          <div className="py-4 space-y-6">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16">
                <AvatarImage src={profile.avatar_url || undefined} />
                <AvatarFallback><User /></AvatarFallback>
              </Avatar>
              <div>
                <p className="text-lg font-semibold">{profile.full_name}</p>
                {profile.city && <p className="text-sm text-gray-500 flex items-center mt-1"><MapPin className="h-4 w-4 mr-1.5" /> {profile.city}</p>}
                {profile.created_at && <p className="text-sm text-gray-500 flex items-center mt-1"><Calendar className="h-4 w-4 mr-1.5" /> Membre depuis {format(new Date(profile.created_at), "MMMM yyyy", { locale: fr })}</p>}
              </div>
            </div>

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
                  {history.map((item, index) => (
                    <div key={index} className="flex justify-between items-center text-sm p-2 border-b">
                      <div>
                        <p className="font-medium">{item.service_name}</p>
                        <p className="text-xs text-gray-500">{format(new Date(item.appointment_time), "d MMMM yyyy", { locale: fr })}</p>
                      </div>
                      {getStatusBadge(item.status)}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center text-center py-8">
            <ShieldOff className="h-12 w-12 text-gray-400 mb-4" />
            <p className="font-semibold">Profil Privé</p>
            <p className="text-sm text-gray-500">Ce client a choisi de garder son profil privé.</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};