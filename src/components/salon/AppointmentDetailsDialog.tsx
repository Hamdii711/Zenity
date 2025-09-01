import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { User, Scissors, Clock, Calendar, Euro, UserCheck } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

type Appointment = {
  id: string;
  appointment_time: string;
  status: string;
  profiles: { full_name: string } | null;
  services: { name: string; price: number; duration_minutes: number } | null;
  staff_members: { name: string } | null;
};

type AppointmentDetailsDialogProps = {
  appointment: Appointment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export const AppointmentDetailsDialog = ({ appointment, open, onOpenChange }: AppointmentDetailsDialogProps) => {
  if (!appointment) return null;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed':
        return <Badge variant="default">Confirmé</Badge>;
      case 'cancelled':
        return <Badge variant="destructive">Annulé (Client)</Badge>;
      case 'cancelled_by_salon':
        return <Badge variant="destructive">Annulé (Salon)</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Détails du rendez-vous</DialogTitle>
          <DialogDescription>
            Récapitulatif complet du rendez-vous du {format(new Date(appointment.appointment_time), "d MMMM yyyy", { locale: fr })}.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-4">
          <div className="flex items-center gap-3">
            <User className="h-5 w-5 text-gray-500" />
            <div>
              <p className="text-sm text-gray-500">Client</p>
              <p className="font-medium">{appointment.profiles?.full_name || 'Non renseigné'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Scissors className="h-5 w-5 text-gray-500" />
            <div>
              <p className="text-sm text-gray-500">Prestation</p>
              <p className="font-medium">{appointment.services?.name || 'Non renseigné'}</p>
            </div>
          </div>
           <div className="flex items-center gap-3">
            <UserCheck className="h-5 w-5 text-gray-500" />
            <div>
              <p className="text-sm text-gray-500">Membre de l'équipe</p>
              <p className="font-medium">{appointment.staff_members?.name || 'Non renseigné'}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-gray-500" />
              <div>
                <p className="text-sm text-gray-500">Date</p>
                <p className="font-medium">{format(new Date(appointment.appointment_time), "eeee d MMM yyyy", { locale: fr })}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Clock className="h-5 w-5 text-gray-500" />
              <div>
                <p className="text-sm text-gray-500">Heure</p>
                <p className="font-medium">{format(new Date(appointment.appointment_time), "HH:mm")} ({appointment.services?.duration_minutes} min)</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Euro className="h-5 w-5 text-gray-500" />
              <div>
                <p className="text-sm text-gray-500">Prix</p>
                <p className="font-medium">{appointment.services?.price} €</p>
              </div>
            </div>
             <div>
                <p className="text-sm text-gray-500 mb-1">Statut</p>
                {getStatusBadge(appointment.status)}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Fermer</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};