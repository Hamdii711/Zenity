import { useState } from "react";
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
import { User, Scissors, Clock, Calendar, Euro, UserCheck, Mail, Phone, Move } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { RescheduleAppointmentDialog } from "./RescheduleAppointmentDialog";

type Appointment = {
  id: string;
  appointment_time: string;
  status: string;
  profiles: { full_name: string; email: string; phone_number: string | null; } | null;
  services: { name: string; price: number; duration_minutes: number } | null;
  staff_members: { name: string } | null;
  duration_minutes: number;
  staff_member_id: string;
  salon_id: string;
};

type AppointmentDetailsDialogProps = {
  appointment: Appointment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAppointmentUpdate: () => void;
};

export const AppointmentDetailsDialog = ({ appointment, open, onOpenChange, onAppointmentUpdate }: AppointmentDetailsDialogProps) => {
  const [isRescheduleOpen, setRescheduleOpen] = useState(false);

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

  const handleRescheduled = () => {
    onAppointmentUpdate();
    onOpenChange(false); // Close details dialog after rescheduling
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Détails du rendez-vous</DialogTitle>
            <DialogDescription>
              Récapitulatif complet du rendez-vous du {format(new Date(appointment.appointment_time), "d MMMM yyyy", { locale: fr })}.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div>
              <h4 className="text-sm font-semibold mb-2">Informations Client</h4>
              <div className="space-y-3">
                <div className="flex items-center gap-3"><User className="h-5 w-5 text-gray-500" /><p>{appointment.profiles?.full_name || 'Non renseigné'}</p></div>
                <div className="flex items-center gap-3"><Mail className="h-5 w-5 text-gray-500" /><p>{appointment.profiles?.email || 'Non renseigné'}</p></div>
                <div className="flex items-center gap-3"><Phone className="h-5 w-5 text-gray-500" /><p>{appointment.profiles?.phone_number || 'Non renseigné'}</p></div>
              </div>
            </div>
            <hr />
            <div>
              <h4 className="text-sm font-semibold mb-2">Détails de la prestation</h4>
              <div className="space-y-3">
                <div className="flex items-center gap-3"><Scissors className="h-5 w-5 text-gray-500" /><p>{appointment.services?.name || 'Non renseigné'}</p></div>
                <div className="flex items-center gap-3"><UserCheck className="h-5 w-5 text-gray-500" /><p>{appointment.staff_members?.name || 'Non renseigné'}</p></div>
                <div className="grid grid-cols-2 gap-4 mt-2">
                  <div className="flex items-center gap-3"><Calendar className="h-5 w-5 text-gray-500" /><div><p className="text-xs text-gray-500">Date</p><p className="font-medium text-sm">{format(new Date(appointment.appointment_time), "eeee d MMM", { locale: fr })}</p></div></div>
                  <div className="flex items-center gap-3"><Clock className="h-5 w-5 text-gray-500" /><div><p className="text-xs text-gray-500">Heure</p><p className="font-medium text-sm">{format(new Date(appointment.appointment_time), "HH:mm")} ({appointment.services?.duration_minutes} min)</p></div></div>
                  <div className="flex items-center gap-3"><Euro className="h-5 w-5 text-gray-500" /><div><p className="text-xs text-gray-500">Prix</p><p className="font-medium text-sm">{appointment.services?.price} €</p></div></div>
                  <div><p className="text-xs text-gray-500 mb-1">Statut</p>{getStatusBadge(appointment.status)}</div>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter className="sm:justify-between">
            {appointment.status === 'confirmed' && (
              <Button variant="secondary" onClick={() => setRescheduleOpen(true)}>
                <Move className="mr-2 h-4 w-4" />
                Déplacer
              </Button>
            )}
            <Button variant="outline" onClick={() => onOpenChange(false)}>Fermer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <RescheduleAppointmentDialog
        appointment={appointment}
        open={isRescheduleOpen}
        onOpenChange={setRescheduleOpen}
        onRescheduled={handleRescheduled}
      />
    </>
  );
};