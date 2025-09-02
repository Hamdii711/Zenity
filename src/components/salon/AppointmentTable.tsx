import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { showError, showSuccess } from "@/utils/toast";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { AppointmentDetailsDialog } from "./AppointmentDetailsDialog";
import { RescheduleAppointmentDialog } from "./RescheduleAppointmentDialog";
import { ClientProfileDialog } from "./ClientProfileDialog";
import { RateClientDialog } from "./RateClientDialog";

type Appointment = {
  id: string;
  appointment_time: string;
  client_id: string;
  status: string;
  completed_at: string | null;
  profiles: { full_name: string; email: string | null; phone_number: string | null; } | null;
  services: { name: string; price: number; duration_minutes: number; } | null;
  staff_members: { name: string } | null;
  service_id: string;
  staff_member_id: string;
  salon_id: string;
};

type AppointmentTableProps = {
  appointments: Appointment[];
  onAppointmentUpdate: () => void;
  ratedClientAppointmentIds: Set<string>;
};

export const AppointmentTable = ({ appointments, onAppointmentUpdate, ratedClientAppointmentIds }: AppointmentTableProps) => {
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [viewingClientId, setViewingClientId] = useState<string | null>(null);
  const [ratingTarget, setRatingTarget] = useState<Appointment | null>(null);

  const handleStatusUpdate = async (appointmentId: string, status: 'cancelled_by_salon' | 'completed' | 'confirmed') => {
    const { error } = await supabase
      .from("appointments")
      .update({ status })
      .eq("id", appointmentId);

    if (error) {
      showError("Impossible de mettre à jour le rendez-vous.");
    } else {
      let message = "Rendez-vous mis à jour.";
      if (status === 'completed') message = 'Rendez-vous marqué comme terminé.';
      if (status === 'cancelled_by_salon') message = 'Rendez-vous annulé.';
      if (status === 'confirmed') message = 'Rendez-vous confirmé.';
      showSuccess(message);
      onAppointmentUpdate();
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline">En attente</Badge>;
      case 'confirmed':
        return <Badge variant="default">Confirmé</Badge>;
      case 'completed':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100/80">Terminé</Badge>;
      case 'cancelled':
        return <Badge variant="destructive">Annulé (Client)</Badge>;
      case 'cancelled_by_salon':
        return <Badge variant="destructive">Annulé (Salon)</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Client</TableHead>
            <TableHead>Prestation</TableHead>
            <TableHead>Équipe</TableHead>
            <TableHead>Date & Heure</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {appointments.length > 0 ? (
            appointments.map((app) => {
              const isCompleted = app.status === 'completed';
              const isRated = ratedClientAppointmentIds.has(app.id);

              return (
                <TableRow key={app.id} onClick={() => setSelectedAppointment(app)} className="cursor-pointer hover:bg-muted/50">
                  <TableCell>
                    <button 
                      onClick={(e) => { e.stopPropagation(); setViewingClientId(app.client_id); }} 
                      className="hover:underline"
                    >
                      {app.profiles?.full_name || 'N/A'}
                    </button>
                  </TableCell>
                  <TableCell>{app.services?.name || 'N/A'}</TableCell>
                  <TableCell>{app.staff_members?.name || 'N/A'}</TableCell>
                  <TableCell>{format(new Date(app.appointment_time), "d MMMM yyyy 'à' HH:mm", { locale: fr })}</TableCell>
                  <TableCell>{getStatusBadge(app.status)}</TableCell>
                  <TableCell className="text-right space-x-2" onClick={(e) => e.stopPropagation()}>
                    {app.status === 'pending' && (
                      <Button size="sm" onClick={() => handleStatusUpdate(app.id, 'confirmed')}>Confirmer</Button>
                    )}
                    {app.status === 'confirmed' && (
                      <>
                        <Button variant="outline" size="sm" onClick={() => handleStatusUpdate(app.id, 'completed')}>Terminé</Button>
                        <Button variant="outline" size="sm" onClick={() => setRescheduleTarget(app)}>Déplacer</Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="sm">Annuler</Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Annuler ce rendez-vous ?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Cette action est irréversible. Le client sera notifié.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Non</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleStatusUpdate(app.id, 'cancelled_by_salon')}>Oui, annuler</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </>
                    )}
                    {isCompleted && !isRated && (
                      <Button size="sm" onClick={() => setRatingTarget(app)}>Noter le client</Button>
                    )}
                    {isCompleted && isRated && <Badge variant="secondary">Client noté</Badge>}
                  </TableCell>
                </TableRow>
              );
            })
          ) : (
            <TableRow>
              <TableCell colSpan={6} className="h-24 text-center">
                Aucun rendez-vous à afficher.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      <AppointmentDetailsDialog
        appointment={selectedAppointment}
        open={!!selectedAppointment}
        onOpenChange={(isOpen) => !isOpen && setSelectedAppointment(null)}
      />
      <RescheduleAppointmentDialog
        appointment={rescheduleTarget}
        open={!!rescheduleTarget}
        onOpenChange={(isOpen) => !isOpen && setRescheduleTarget(null)}
        onRescheduled={() => {
          setRescheduleTarget(null);
          onAppointmentUpdate();
        }}
      />
      <ClientProfileDialog
        clientId={viewingClientId}
        open={!!viewingClientId}
        onOpenChange={() => setViewingClientId(null)}
      />
      <RateClientDialog
        appointment={ratingTarget}
        open={!!ratingTarget}
        onOpenChange={(isOpen) => !isOpen && setRatingTarget(null)}
        onRated={() => {
          setRatingTarget(null);
          onAppointmentUpdate();
        }}
      />
    </>
  );
};