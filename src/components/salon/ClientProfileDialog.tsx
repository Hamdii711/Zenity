import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { User, ShieldOff, MapPin, Calendar } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

type Profile = {
  full_name: string;
  avatar_url: string | null;
  city: string | null;
  created_at: string;
};

type ClientProfileDialogProps = {
  clientId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export const ClientProfileDialog = ({ clientId, open, onOpenChange }: ClientProfileDialogProps) => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && clientId) {
      setLoading(true);
      setProfile(null);
      const fetchProfile = async () => {
        const { data, error } = await supabase
          .from("profiles")
          .select("full_name, avatar_url, city, created_at")
          .eq("id", clientId)
          .eq("is_public", true)
          .single();

        if (error) {
          console.log("Profile is private or does not exist.");
        }
        setProfile(data);
        setLoading(false);
      };
      fetchProfile();
    }
  }, [clientId, open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Profil Client</DialogTitle>
        </DialogHeader>
        {loading ? (
          <div className="flex items-center space-x-4 py-4">
            <Skeleton className="h-16 w-16 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-[150px]" />
              <Skeleton className="h-4 w-[200px]" />
            </div>
          </div>
        ) : profile ? (
          <div className="flex items-center gap-4 py-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={profile.avatar_url || undefined} />
              <AvatarFallback><User /></AvatarFallback>
            </Avatar>
            <div>
              <p className="text-lg font-semibold">{profile.full_name}</p>
              {profile.city && (
                <p className="text-sm text-gray-500 flex items-center mt-1">
                  <MapPin className="h-4 w-4 mr-1.5" /> {profile.city}
                </p>
              )}
              {profile.created_at && (
                 <p className="text-sm text-gray-500 flex items-center mt-1">
                   <Calendar className="h-4 w-4 mr-1.5" /> Membre depuis {format(new Date(profile.created_at), "MMMM yyyy", { locale: fr })}
                 </p>
              )}
            </div>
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