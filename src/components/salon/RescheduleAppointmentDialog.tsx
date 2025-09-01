import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Loader2, CheckCircle } from "lucide-react";
import { showError, showSuccess } from "@/utils/toast";
import { addMinutes, format, startOfDay, isToday } from "date-fns";
import { fr } from "date-fns/locale";

type Appointment = {
  id: string;
  appointment_time: string;
  service_id: string;
  staff_member_id: string;
  profiles: { full_name: string } | null;
  services: { name: string; duration_minutes: number } | null;
};

type OpeningHour = { day_of_week: number; open_time: string; close_time: string; is_closed: boolean; };

type RescheduleAppointmentDialogProps = {
  appointment: Appointment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRescheduled: () => void;
};

export const RescheduleAppointmentDialog = ({ appointment, open, onOpenChange, onRescheduled }: RescheduleAppointmentDialogProps) => {
  const { salon } = useAuth();
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [availableSlots, setAvailableSlots] = useState<Date[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<Date | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [openingHours, setOpeningHours] = useState<OpeningHour[]>([]);
  const [closingDays, setClosingDays] = useState<{ date: string }[]>([]);

  useEffect(() => {
    if (!salon || !open) return;
    const fetchSchedule = async () => {
      const { data: hoursData } = await supabase.from("opening_hours").select("*").eq("salon_id", salon.id);
      const { data: closingDaysData } = await supabase.from("special_closing_days").select("date").eq("salon_id", salon.id);
      setOpeningHours(hoursData || []);
      setClosingDays(closingDaysData || []);
    };
    fetchSchedule();
  }, [salon, open]);

  const disabledDays = useMemo(() => {
    const closedDaysOfWeek = openingHours.filter(h => h.is_closed).map(h => h.day_of_week);
    const specialClosingDates = closingDays.map(d => startOfDay(new Date(d.date)));
    return [
      ...specialClosingDates,
      { dayOfWeek: closedDaysOfWeek },
      { before: startOfDay(new Date()) }
    ];
  }, [openingHours, closingDays]);

  useEffect(() => {
    setSelectedSlot(null);
    if (!selectedDate || !appointment || !salon) {
      setAvailableSlots([]);
      return;
    }

    const calculateSlots = async () => {
      setLoadingSlots(true);

      const dateStr = format(selectedDate, "yyyy-MM-dd");
      const { data: absence, error: absenceError } = await supabase
        .from("staff_absences")
        .select("id")
        .eq("staff_member_id", appointment.staff_member_id)
        .eq("absence_date", dateStr)
        .maybeSingle();

      if (absenceError) {
        showError("Erreur lors de la vérification des absences.");
        setAvailableSlots([]);
        setLoadingSlots(false);
        return;
      }

      if (absence) {
        setAvailableSlots([]);
        setLoadingSlots(false);
        return;
      }

      const dayOfWeek = selectedDate.getDay();
      const hours = openingHours.find(h => h.day_of_week === dayOfWeek);
      if (!hours || hours.is_closed) {
        setAvailableSlots([]);
        setLoadingSlots(false);
        return;
      }

      const { data: appointments } = await supabase
        .from("appointments")
        .select("appointment_time, duration_minutes")
        .eq("staff_member_id", appointment.staff_member_id)
        .neq("id", appointment.id) // Exclude the current appointment
        .gte("appointment_time", startOfDay(selectedDate).toISOString())
        .lt("appointment_time", addMinutes(startOfDay(selectedDate), 24 * 60).toISOString());

      const busySlots = (appointments || []).map(a => ({
        start: new Date(a.appointment_time),
        end: addMinutes(new Date(a.appointment_time), a.duration_minutes),
      }));

      const slots: Date[] = [];
      const [openH, openM] = hours.open_time.split(':').map(Number);
      const [closeH, closeM] = hours.close_time.split(':').map(Number);
      
      let startTime = new Date(selectedDate);
      startTime.setHours(openH, openM, 0, 0);
      
      if (isToday(selectedDate) && new Date() > startTime) {
        startTime = new Date();
        startTime.setMinutes(Math.ceil(startTime.getMinutes() / 15) * 15, 0, 0);
      }

      let currentTime = startTime;
      const endTime = new Date(selectedDate);
      endTime.setHours(closeH, closeM, 0, 0);

      while (currentTime < endTime) {
        const slotEnd = addMinutes(currentTime, appointment.services?.duration_minutes || 30);
        if (slotEnd > endTime) break;

        const isOverlapping = busySlots.some(busy =>
          (currentTime >= busy.start && currentTime < busy.end) ||
          (slotEnd > busy.start && slotEnd <= busy.end) ||
          (currentTime <= busy.start && slotEnd >= busy.end)
        );

        if (!isOverlapping) {
          slots.push(new Date(currentTime));
        }
        currentTime = addMinutes(currentTime, 15);
      }
      setAvailableSlots(slots);
      setLoadingSlots(false);
    };

    calculateSlots();
  }, [selectedDate, appointment, salon, openingHours]);

  const handleReschedule = async () => {
    if (!appointment || !selectedSlot) return;
    setSubmitting(true);
    const { error } = await supabase
      .from("appointments")
      .update({ appointment_time: selectedSlot.toISOString() })
      .eq("id", appointment.id);

    if (error) {
      showError("Erreur lors du déplacement du rendez-vous.");
    } else {
      showSuccess("Rendez-vous déplacé avec succès !");
      onRescheduled();
    }
    setSubmitting(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Déplacer le rendez-vous</DialogTitle>
          <DialogDescription>
            Déplacement pour {appointment?.profiles?.full_name} - {appointment?.services?.name}.
            <br />
            Actuellement le {appointment ? format(new Date(appointment.appointment_time), "d MMMM yyyy 'à' HH:mm", { locale: fr }) : ''}.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
          <div>
            <h4 className="text-sm font-medium mb-2 text-center">1. Choisissez une nouvelle date</h4>
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              disabled={disabledDays}
              className="rounded-md border"
              locale={fr}
            />
          </div>
          <div>
            <h4 className="text-sm font-medium mb-2 text-center">2. Choisissez un créneau</h4>
            {loadingSlots ? <div className="flex justify-center items-center h-full"><Loader2 className="animate-spin" /></div> :
              availableSlots.length > 0 ? (
                <div className="grid grid-cols-3 gap-2 pt-2 max-h-72 overflow-y-auto">
                  {availableSlots.map(slot => (
                    <Button 
                      key={slot.toISOString()} 
                      variant={selectedSlot?.getTime() === slot.getTime() ? "default" : "outline"} 
                      onClick={() => setSelectedSlot(slot)}
                    >
                      {format(slot, "HH:mm")}
                    </Button>
                  ))}
                </div>
              ) : <p className="text-sm text-center text-gray-500 pt-4">
                  {selectedDate ? "Aucun créneau disponible." : "Veuillez choisir une date."}
                </p>
            }
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
          <Button onClick={handleReschedule} disabled={!selectedSlot || submitting}>
            {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle className="mr-2 h-4 w-4" />}
            Confirmer le déplacement
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
