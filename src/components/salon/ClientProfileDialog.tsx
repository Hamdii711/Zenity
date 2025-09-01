import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { User, ShieldOff } from "lucide-react";

type Profile = {
  full_name: string;
  avatar_url: string | null;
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
          .select("full_name, avatar_url")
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
            <Skeleton className="h-12 w-12 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-[250px]" />
            </div>
          </div>
        ) : profile ? (
          <div className="flex items-center gap-4 py-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={profile.avatar_url || undefined} />
              <AvatarFallback><User /></AvatarFallback>
            </Avatar>
            <p className="text-lg font-semibold">{profile.full_name}</p>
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