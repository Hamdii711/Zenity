import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Loader2, Trash2, CalendarIcon, CalendarDays } from "lucide-react";
import { showError, showSuccess } from "@/utils/toast";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

type StaffMember = {
  id: string;
  name: string;
};

type Absence = {
  id: string;
  absence_date: string;
  reason: string | null;
};

export const ManageStaffAbsencesDialog = ({ staffMember }: { staffMember: StaffMember }) => {
  const { salon, user } = useAuth();
  const [absences, setAbsences] = useState<Absence[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const fetchAbsences = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("staff_absences")
        .select("*")
        .eq("staff_member_id", staffMember.id)
        .order("absence_date", { ascending: true });

      if (error) {
        showError("Erreur lors de la récupération des absences.");
      } else {
        setAbsences(data);
      }
      setLoading(false);
    };
    fetchAbsences();
  }, [staffMember.id, isOpen]);

  const handleAddAbsence = async () => {
    if (!selectedDate || !user || !salon) return;
    setSubmitting(true);
    const formattedDate = format(selectedDate, "yyyy-MM-dd");

    const { data: newAbsence, error } = await supabase
      .from("staff_absences")
      .insert({
        staff_member_id: staffMember.id,
        salon_id: salon.id,
        user_id: user.id,
        absence_date: formattedDate,
        reason: reason || null,
      })
      .select()
      .single();

    if (error) {
      showError(error.code === '23505' ? "Ce membre est déjà absent à cette date." : error.message);
    } else {
      setAbsences(prev => [...prev, newAbsence].sort((a, b) => new Date(a.absence_date).getTime() - new Date(b.absence_date).getTime()));
      showSuccess("Absence ajoutée.");
      setSelectedDate(undefined);
      setReason("");
    }
    setSubmitting(false);
  };

  const handleDeleteAbsence = async (absenceId: string) => {
    const { error } = await supabase.from("staff_absences").delete().eq("id", absenceId);
    if (error) {
      showError(error.message);
    } else {
      setAbsences(prev => prev.filter(d => d.id !== absenceId));
      showSuccess("Absence supprimée.");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <CalendarDays className="mr-2 h-4 w-4" />
          Gérer les congés
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Congés de {staffMember.name}</DialogTitle>
          <DialogDescription>
            Ajoutez ou supprimez des jours d'absence.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-4">
          <div className="flex flex-col sm:flex-row gap-2">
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
          </div>
          <Button onClick={handleAddAbsence} disabled={!selectedDate || submitting} className="w-full">
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Ajouter l'absence
          </Button>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            <h4 className="font-medium text-sm">Absences planifiées</h4>
            {loading ? <p>Chargement...</p> : absences.length > 0 ? (
              absences.map(day => (
                <div key={day.id} className="flex items-center justify-between p-2 border rounded-md">
                  <div>
                    <p className="font-medium">{format(new Date(day.absence_date), "EEEE d MMMM yyyy", { locale: fr })}</p>
                    {day.reason && <p className="text-sm text-gray-500">{day.reason}</p>}
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => handleDeleteAbsence(day.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))
            ) : (
              <p className="text-sm text-center text-gray-500 py-4">Aucune absence planifiée.</p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};