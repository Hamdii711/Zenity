import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, AlertCircle } from "lucide-react";
import { showError, showSuccess } from "@/utils/toast";
import { addMinutes, format, startOfDay } from "date-fns";
import { fr } from "date-fns/locale";
import { BookingPromptDialog } from "@/components/BookingPromptDialog";

type Service = { id: string; name: string; price: number; duration_minutes: number; };
type Category = { id: string; name: string; services: Service[]; };
type StaffMember = { id: string; name: string; };
type OpeningHour = { day_of_week: number; open_time: string; close_time: string; is_closed: boolean; };
type ClosingDay = { date: string; };
type Absence = { absence_date: string; };
type Appointment = { appointment_time: string; duration_minutes: number; };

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
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
  const [availableSlots, setAvailableSlots] = useState<Date[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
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
    const calculateSlots = async () => {
      if (!selectedDate || !selectedStaff || !selectedService) {
        setAvailableSlots([]);
        return;
      }
      setLoadingSlots(true);

      const dateStr = format(selectedDate, "yyyy-MM-dd");
      
      // Security check: ensure date is not a special closing day
      if (closingDays.some(d => d.date === dateStr)) {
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

      const [absencesRes, appointmentsRes] = await Promise.all([
        supabase.from("staff_absences").select("absence_date").eq("staff_member_id", selectedStaff.id).eq("absence_date", dateStr),
        supabase.from("appointments").select("appointment_time, duration_minutes").eq("staff_member_id", selectedStaff.id).gte("appointment_time", `${dateStr}T00:00:00Z`).lt("appointment_time", `${dateStr}T23:59:59Z`)
      ]);

      if (absencesRes.error || appointmentsRes.error) {
        showError("Erreur lors de la récupération des disponibilités.");
        setLoadingSlots(false);
        return;
      }

      if (absencesRes.data.length > 0) {
        setAvailableSlots([]);
        setLoadingSlots(false);
        return;
      }

      const busySlots = appointmentsRes.data.map(a => ({
        start: new Date(a.appointment_time),
        end: addMinutes(new Date(a.appointment_time), a.duration_minutes),
      }));

      const slots: Date[] = [];
      const [openH, openM] = hours.open_time.split(':').map(Number);
      const [closeH, closeM] = hours.close_time.split(':').map(Number);
      let currentTime = new Date(selectedDate);
      currentTime.setHours(openH, openM, 0, 0);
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
        currentTime = addMinutes(currentTime, 15); // Check every 15 minutes
      }

      setAvailableSlots(slots);
      setLoadingSlots(false);
    };

    calculateSlots();
  }, [selectedDate, selectedStaff, selectedService, openingHours, closingDays]);

  const handleBookAppointment = async (slot: Date) => {
    if (!session || !user) {
      setBookingPromptOpen(true);
      return;
    }
    if (!selectedService || !selectedStaff || !salonId) return;

    setBooking(true);
    const { error } = await supabase.from("appointments").insert({
      salon_id: salonId,
      client_id: user.id,
      staff_member_id: selectedStaff.id,
      service_id: selectedService.id,
      appointment_time: slot.toISOString(),
      duration_minutes: selectedService.duration_minutes,
    });

    if (error) {
      showError(error.message);
    } else {
      showSuccess(`Rendez-vous confirmé pour ${selectedService.name} le ${format(slot, "PPP 'à' HH:mm", { locale: fr })} !`);
      setSelectedService(null);
      setSelectedDate(undefined);
      setSelectedStaff(null);
    }
    setBooking(false);
  };

  return (
    <Card>
      <BookingPromptDialog open={isBookingPromptOpen} onOpenChange={setBookingPromptOpen} />
      <CardHeader><CardTitle>Réserver une prestation</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        {/* Step 1: Select Service */}
        <div>
          <label className="font-medium">1. Choisissez une prestation</label>
          <Select onValueChange={val => setSelectedService(JSON.parse(val))}>
            <SelectTrigger><SelectValue placeholder="Sélectionner..." /></SelectTrigger>
            <SelectContent>
              {categories.map(cat => (
                <div key={cat.id}>
                  <p className="font-semibold p-2">{cat.name}</p>
                  {cat.services.map(srv => <SelectItem key={srv.id} value={JSON.stringify(srv)}>{srv.name} ({srv.duration_minutes} min)</SelectItem>)}
                </div>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Step 2: Select Staff */}
        {selectedService && (
          <div>
            <label className="font-medium">2. Choisissez un membre de l'équipe</label>
            <Select onValueChange={val => setSelectedStaff(JSON.parse(val))} disabled={staff.length === 0}>
              <SelectTrigger><SelectValue placeholder={staff.length > 0 ? "Sélectionner..." : "Aucun membre disponible"} /></SelectTrigger>
              <SelectContent>
                {staff.map(s => <SelectItem key={s.id} value={JSON.stringify(s)}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Step 3: Select Date */}
        {selectedStaff && (
          <div>
            <label className="font-medium">3. Choisissez une date</label>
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

        {/* Step 4: Select Time */}
        {selectedDate && (
          <div>
            <label className="font-medium">4. Choisissez une heure</label>
            {loadingSlots ? <div className="flex justify-center p-4"><Loader2 className="animate-spin" /></div> :
              availableSlots.length > 0 ? (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-2">
                  {availableSlots.map(slot => (
                    <Button key={slot.toISOString()} variant="outline" onClick={() => handleBookAppointment(slot)} disabled={booking}>
                      {booking ? <Loader2 className="animate-spin h-4 w-4" /> : format(slot, "HH:mm")}
                    </Button>
                  ))}
                </div>
              ) : <p className="text-sm text-center text-gray-500 p-4">Aucun créneau disponible pour cette journée.</p>
            }
          </div>
        )}
      </CardContent>
    </Card>
  );
};