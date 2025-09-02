import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

type Appointment = {
  id: string;
  salons: { name: string; } | null;
  services: { name: string; } | null;
  appointment_time: string;
  completed_at: string | null;
  status: string;
  service_id: string;
  staff_member_id: string;
};

type AppointmentsToRateDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointments: Appointment[];
  onSelectAppointment: (appointment: Appointment) => void;
};

export const AppointmentsToRateDialog = ({ open, onOpenChange, appointments, onSelectAppointment }: AppointmentsToRateDialogProps) => {
  if (appointments.length === 0) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Vous avez {appointments.length} rendez-vous à évaluer !</DialogTitle>
          <DialogDescription>
            Votre avis est précieux. Partagez votre expérience pour aider la communauté et nos partenaires.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 max-h-80 overflow-y-auto">
          <ul className="space-y-3">
            {appointments.map(app => (
              <li key={app.id} className="flex justify-between items-center p-3 border rounded-md">
                <div>
                  <p className="font-medium">{app.services?.name} chez {app.salons?.name}</p>
                  <p className="text-sm text-gray-500">{format(new Date(app.appointment_time), "d MMMM yyyy", { locale: fr })}</p>
                </div>
                <Button size="sm" onClick={() => {
                  onSelectAppointment(app);
                  onOpenChange(false);
                }}>
                  Noter
                </Button>
              </li>
            ))}
          </ul>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Plus tard</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};