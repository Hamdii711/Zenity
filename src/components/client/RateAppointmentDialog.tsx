import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { StarRating } from "@/components/StarRating";
import { showError, showSuccess } from "@/utils/toast";
import { Loader2 } from "lucide-react";

const reviewSchema = z.object({
  rating: z.number().min(1, "Veuillez sélectionner au moins une étoile."),
  comment: z.string().optional(),
});

type Appointment = {
  id: string;
  salons: { id: string; name: string; } | null;
  services: { name: string; } | null;
};

type RateAppointmentDialogProps = {
  appointment: Appointment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRated: () => void;
};

export const RateAppointmentDialog = ({ appointment, open, onOpenChange, onRated }: RateAppointmentDialogProps) => {
  const { user } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<z.infer<typeof reviewSchema>>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 0, comment: "" },
  });

  const onSubmit = async (values: z.infer<typeof reviewSchema>) => {
    if (!appointment || !appointment.salons || !user) return;
    setSubmitting(true);

    const { error } = await supabase.from("reviews").insert({
      appointment_id: appointment.id,
      salon_id: appointment.salons.id,
      client_id: user.id, // <-- LA CORRECTION EST ICI
      rating: values.rating,
      comment: values.comment,
    });

    if (error) {
      showError(error.message);
    } else {
      showSuccess("Merci pour votre avis !");
      onRated();
    }
    setSubmitting(false);
  };

  if (!appointment) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Évaluer votre rendez-vous</DialogTitle>
          <DialogDescription>
            Votre avis sur "{appointment.services?.name}" chez {appointment.salons?.name} nous intéresse.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="rating"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Votre note</FormLabel>
                  <FormControl>
                    <StarRating rating={field.value} onRatingChange={field.onChange} readonly={false} size="lg" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="comment"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Votre commentaire (optionnel)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Parlez-nous de votre expérience..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Envoyer mon avis
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};