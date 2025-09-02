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
import { User, Scissors, Clock, Calendar, Euro, Store } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Link } from "react-router-dom";

type Appointment = {
  id: string;
  appointment_time: string;
  status: string;
  salons: { id: string; name: string; } | null;
  services: { name: string; price: number; duration_minutes: number } | null;
  staff_members: { name: string; } | null;
};

type AppointmentDetailsDialogProps = {
  appointment: Appointment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export const ClientAppointmentDetailsDialog = ({ appointment, open, onOpenChange }: AppointmentDetailsDialogProps) => {
  if (!appointment) return null;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed':
        return <Badge variant="default">Confirmé</Badge>;
      case 'completed':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100/80">Terminé</Badge>;
      case 'cancelled':
        return <Badge variant="destructive">Annulé</Badge>;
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
            Récapitulatif de votre rendez-vous du {format(new Date(appointment.appointment_time), "d MMMM yyyy", { locale: fr })}.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-4">
          <div>
            <h4 className="text-sm font-semibold mb-2">Informations sur le salon</h4>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Store className="h-5 w-5 text-gray-500" />
                {appointment.salons ? (
                  <Link to={`/salon/${appointment.salons.id}`} className="font-medium hover:underline" onClick={() => onOpenChange(false)}>
                    {appointment.salons.name}
                  </Link>
                ) : (
                  <p>Non renseigné</p>
                )}
              </div>
            </div>
          </div>
          <hr />
          <div>
            <h4 className="text-sm font-semibold mb-2">Détails de la prestation</h4>
            <div className="space-y-3">
              <div className="flex items-center gap-3"><Scissors className="h-5 w-5 text-gray-500" /><p>{appointment.services?.name || 'Non renseigné'}</p></div>
              <div className="flex items-center gap-3"><User className="h-5 w-5 text-gray-500" /><p>{appointment.staff_members?.name || 'Non renseigné'}</p></div>
              <div className="grid grid-cols-2 gap-4 mt-2">
                <div className="flex items-center gap-3"><Calendar className="h-5 w-5 text-gray-500" /><div><p className="text-xs text-gray-500">Date</p><p className="font-medium text-sm">{format(new Date(appointment.appointment_time), "eeee d MMM", { locale: fr })}</p></div></div>
                <div className="flex items-center gap-3"><Clock className="h-5 w-5 text-gray-500" /><div><p className="text-xs text-gray-500">Heure</p><p className="font-medium text-sm">{format(new Date(appointment.appointment_time), "HH:mm")} ({appointment.services?.duration_minutes} min)</p></div></div>
                <div className="flex items-center gap-3"><Euro className="h-5 w-5 text-gray-500" /><div><p className="text-xs text-gray-500">Prix</p><p className="font-medium text-sm">{appointment.services?.price} €</p></div></div>
                <div><p className="text-xs text-gray-500 mb-1">Statut</p>{getStatusBadge(appointment.status)}</div>
              </div>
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