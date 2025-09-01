import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, CheckCircle } from "lucide-react";
import { showError, showSuccess } from "@/utils/toast";
import { addMinutes, format, startOfDay, isToday } from "date-fns";
import { fr } from "date-fns/locale";
import { BookingPromptDialog } from "@/components/BookingPromptDialog";

type Service = { id: string; name: string; price: number; duration_minutes: number; };
type Category = { id: string; name: string; services: Service[]; };
type StaffMember = { id: string; name: string; };
type OpeningHour = { day_of_week: number; open_time: string; close_time: string; is_closed: boolean; };
type ClosingDay = { date: string; };

type BookingWidgetProps = {
  salonId: string;
  categories: Category[];
  staff: StaffMember[];
  openingHours: OpeningHour[];
  closingDays: ClosingDay[];
};

export const BookingWidget = ({ salonId, categories, staff, openingHours, closingDays }: BookingWidgetProps) => {
  const { session, user } = useAuth();
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [availableStaff, setAvailableStaff] = useState<StaffMember[]>([]);
  const [loadingStaff, setLoadingStaff] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
  const [availableSlots, setAvailableSlots] = useState<Date[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<Date | null>(null);
  const [booking, setBooking] = useState(false);
  const [isBookingPromptOpen, setBookingPromptOpen] = useState(false);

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
    setSelectedDate(undefined);
    setSelectedStaff(null);
    setAvailableStaff([]);
    setAvailableSlots([]);
    setSelectedSlot(null);
  }, [selectedService]);

  useEffect(() => {
    setSelectedStaff(null);
    setAvailableSlots([]);
    setSelectedSlot(null);
  }, [selectedDate]);

  useEffect(() => {
    setSelectedSlot(null);
  }, [selectedStaff]);

  useEffect(() => {
    if (!selectedDate) {
      setAvailableStaff([]);
      return;
    }
    
    const findAvailableStaff = async () => {
      setLoadingStaff(true);
      const dateStr = format(selectedDate, "yyyy-MM-dd");

      const { data: absences, error } = await supabase
        .from("staff_absences")
        .select("staff_member_id")
        .eq("absence_date", dateStr);

      if (error) {
        showError("Erreur lors de la vérification du personnel disponible.");
        setAvailableStaff([]);
      } else {
        const absentStaffIds = absences.map(a => a.staff_member_id);
        const available = staff.filter(s => !absentStaffIds.includes(s.id));
        setAvailableStaff(available);
      }
      setLoadingStaff(false);
    };

    findAvailableStaff();
  }, [selectedDate, staff]);

  useEffect(() => {
    const calculateSlots = async () => {
      if (!selectedDate || !selectedStaff || !selectedService) {
        setAvailableSlots([]);
        return;
      }
      setLoadingSlots(true);

      const dateStr = format(selectedDate, "yyyy-MM-dd");

      const { data: absence, error: absenceError } = await supabase
        .from("staff_absences")
        .select("id")
        .eq("staff_member_id", selectedStaff.id)
        .eq("absence_date", dateStr)
        .maybeSingle();

      if (absenceError) {
        showError("Erreur lors de la vérification des absences du personnel.");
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

      const { data: appointments, error } = await supabase
        .from("appointments")
        .select("appointment_time, duration_minutes")
        .eq("staff_member_id", selectedStaff.id)
        .gte("appointment_time", startOfDay(selectedDate).toISOString())
        .lt("appointment_time", addMinutes(startOfDay(selectedDate), 24 * 60).toISOString());

      if (error) {
        showError("Erreur lors de la récupération des disponibilités.");
        setLoadingSlots(false);
        return;
      }

      const busySlots = appointments.map(a => ({
        start: new Date(a.appointment_time),
        end: addMinutes(new Date(a.appointment_time), a.duration_minutes),
      }));

      const slots: Date[] = [];
      const [openH, openM] = hours.open_time.split(':').map(Number);
      const [closeH, closeM] = hours.close_time.split(':').map(Number);
      
      const now = new Date();
      let startTime = new Date(selectedDate);
      startTime.setHours(openH, openM, 0, 0);

      if (isToday(selectedDate) && now > startTime) {
        startTime = now;
        const minutes = startTime.getMinutes();
        const roundedMinutes = Math.ceil(minutes / 15) * 15;
        startTime.setMinutes(roundedMinutes, 0, 0);
      }

      let currentTime = startTime;
      const endTime = new Date(selectedDate);
      endTime.setHours(closeH, closeM, 0, 0);

      while (currentTime < endTime) {
        const slotEnd = addMinutes(currentTime, selectedService.duration_minutes);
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
  }, [selectedDate, selectedStaff, selectedService, openingHours]);

  const handleBookAppointment = async () => {
    if (!session || !user) {
      setBookingPromptOpen(true);
      return;
    }
    if (!selectedService || !selectedStaff || !salonId || !selectedSlot) return;

    setBooking(true);

    const { data: blockedStatus, error: blockError } = await supabase
      .from("blocked_clients")
      .select('id')
      .eq('salon_id', salonId)
      .eq('client_id', user.id)
      .maybeSingle();

    if (blockError || blockedStatus) {
      showError("Vous n'êtes pas autorisé à réserver dans ce salon.");
      setBooking(false);
      return;
    }

    const { error } = await supabase.from("appointments").insert({
      salon_id: salonId,
      client_id: user.id,
      staff_member_id: selectedStaff.id,
      service_id: selectedService.id,
      appointment_time: selectedSlot.toISOString(),
      duration_minutes: selectedService.duration_minutes,
    });

    if (error) {
      showError(error.message);
    } else {
      showSuccess(`Rendez-vous confirmé pour ${selectedService.name} le ${format(selectedSlot, "PPP 'à' HH:mm", { locale: fr })} !`);
      setSelectedService(null);
      setSelectedDate(undefined);
      setSelectedStaff(null);
      setSelectedSlot(null);
    }
    setBooking(false);
  };

  return (
    <Card>
      <BookingPromptDialog open={isBookingPromptOpen} onOpenChange={setBookingPromptOpen} />
      <CardHeader><CardTitle>Réserver une prestation</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div>
          <label className="font-medium text-sm">1. Choisissez une prestation</label>
          <Select onValueChange={val => setSelectedService(JSON.parse(val))}>
            <SelectTrigger><SelectValue placeholder="Sélectionner..." /></SelectTrigger>
            <SelectContent>
              {categories.map(cat => (
                <div key={cat.id}>
                  <p className="font-semibold p-2 text-sm">{cat.name}</p>
                  {cat.services.map(srv => <SelectItem key={srv.id} value={JSON.stringify(srv)}>{srv.name} ({srv.duration_minutes} min)</SelectItem>)}
                </div>
              ))}
            </SelectContent>
          </Select>
        </div>

        {selectedService && (
          <div>
            <label className="font-medium text-sm">2. Choisissez une date</label>
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              disabled={disabledDays}
              className="rounded-md border"
              locale={fr}
            />
          </div>
        )}

        {selectedDate && (
          <div>
            <label className="font-medium text-sm">3. Choisissez un membre de l'équipe</label>
            {loadingStaff ? <div className="flex items-center p-2"><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Recherche...</div> :
              <Select onValueChange={val => setSelectedStaff(JSON.parse(val))} disabled={availableStaff.length === 0}>
                <SelectTrigger><SelectValue placeholder={availableStaff.length > 0 ? "Sélectionner..." : "Aucun membre disponible"} /></SelectTrigger>
                <SelectContent>
                  {availableStaff.map(s => <SelectItem key={s.id} value={JSON.stringify(s)}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            }
          </div>
        )}

        {selectedStaff && (
          <div>
            <label className="font-medium text-sm">4. Choisissez une heure</label>
            {loadingSlots ? <div className="flex justify-center p-4"><Loader2 className="animate-spin" /></div> :
              availableSlots.length > 0 ? (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-2">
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
              ) : <p className="text-sm text-center text-gray-500 p-4">Aucun créneau disponible pour ce membre à cette date.</p>
            }
          </div>
        )}

        {selectedSlot && (
          <div className="p-4 border-t mt-4 space-y-4">
            <h3 className="font-semibold">Confirmer votre rendez-vous</h3>
            <p className="text-sm">
              Vous réservez : <span className="font-medium">{selectedService?.name}</span> avec <span className="font-medium">{selectedStaff?.name}</span> le <span className="font-medium">{format(selectedSlot, "EEEE d MMMM yyyy 'à' HH:mm", { locale: fr })}</span>.
            </p>
            <div className="flex gap-2">
              <Button onClick={handleBookAppointment} disabled={booking} className="w-full">
                {booking ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle className="mr-2 h-4 w-4" />}
                Confirmer la réservation
              </Button>
              <Button variant="outline" onClick={() => setSelectedSlot(null)}>Annuler</Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
