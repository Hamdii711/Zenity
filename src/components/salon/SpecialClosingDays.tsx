import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Loader2, Trash2, CalendarIcon } from "lucide-react";
import { showError, showSuccess } from "@/utils/toast";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

type ClosingDay = {
  id: string;
  date: string;
  reason: string | null;
};

export const SpecialClosingDays = () => {
  const { salon, user } = useAuth();
  const [closingDays, setClosingDays] = useState<ClosingDay[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchClosingDays = async () => {
      if (!salon) return;
      const { data, error } = await supabase
        .from("special_closing_days")
        .select("*")
        .eq("salon_id", salon.id)
        .order("date", { ascending: true });
      
      if (error) {
        showError("Erreur lors de la récupération des jours de fermeture.");
      } else {
        setClosingDays(data.map(d => ({...d, date: d.date})));
      }
      setLoading(false);
    };
    fetchClosingDays();
  }, [salon]);

  const handleAddDay = async () => {
    if (!selectedDate || !user || !salon) return;
    setSubmitting(true);
    const formattedDate = format(selectedDate, "yyyy-MM-dd");

    const { data: newDay, error } = await supabase
      .from("special_closing_days")
      .insert({
        salon_id: salon.id,
        user_id: user.id,
        date: formattedDate,
        reason: reason || null,
      })
      .select()
      .single();

    if (error) {
      showError(error.code === '23505' ? "Cette date est déjà marquée comme fermée." : error.message);
    } else {
      setClosingDays(prev => [...prev, {...newDay, date: newDay.date}].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
      showSuccess("Jour de fermeture ajouté.");
      setSelectedDate(undefined);
      setReason("");
    }
    setSubmitting(false);
  };

  const handleDeleteDay = async (dayId: string) => {
    const { error } = await supabase.from("special_closing_days").delete().eq("id", dayId);
    if (error) {
      showError(error.message);
    } else {
      setClosingDays(prev => prev.filter(d => d.id !== dayId));
      showSuccess("Jour de fermeture supprimé.");
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Fermetures exceptionnelles</CardTitle>
        <CardDescription>Ajoutez des dates spécifiques où votre salon sera fermé.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row gap-2 mb-4">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant={"outline"} className="w-full sm:w-auto justify-start text-left font-normal">
                <CalendarIcon className="mr-2 h-4 w-4" />
                {selectedDate ? format(selectedDate, "PPP", { locale: fr }) : <span>Choisir une date</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar mode="single" selected={selectedDate} onSelect={setSelectedDate} initialFocus />
            </PopoverContent>
          </Popover>
          <Input
            placeholder="Raison (optionnel)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="flex-grow"
          />
          <Button onClick={handleAddDay} disabled={!selectedDate || submitting} className="w-full sm:w-auto">
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Ajouter
          </Button>
        </div>
        <div className="space-y-2">
          {loading ? <p>Chargement...</p> : closingDays.length > 0 ? (
            closingDays.map(day => (
              <div key={day.id} className="flex items-center justify-between p-2 border rounded-md">
                <div>
                  <p className="font-medium">{format(new Date(day.date), "EEEE d MMMM yyyy", { locale: fr })}</p>
                  {day.reason && <p className="text-sm text-gray-500">{day.reason}</p>}
                </div>
                <Button variant="ghost" size="icon" onClick={() => handleDeleteDay(day.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))
          ) : (
            <p className="text-sm text-center text-gray-500 py-4">Aucun jour de fermeture exceptionnel.</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};