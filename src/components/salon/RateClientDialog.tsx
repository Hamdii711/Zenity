import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { supabase } from "@/integrations/supabase/client";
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
  client_id: string;
  salon_id: string;
  profiles: { full_name: string; } | null;
};

type RateClientDialogProps = {
  appointment: Appointment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRated: () => void;
};

export const RateClientDialog = ({ appointment, open, onOpenChange, onRated }: RateClientDialogProps) => {
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<z.infer<typeof reviewSchema>>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 0, comment: "" },
  });

  const onSubmit = async (values: z.infer<typeof reviewSchema>) => {
    if (!appointment) return;
    setSubmitting(true);

    const { error } = await supabase.from("client_ratings").insert({
      appointment_id: appointment.id,
      salon_id: appointment.salon_id,
      client_id: appointment.client_id,
      rating: values.rating,
      comment: values.comment,
    });

    if (error) {
      showError(error.message);
    } else {
      showSuccess("Client évalué avec succès !");
      onRated();
    }
    setSubmitting(false);
  };

  if (!appointment) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Évaluer le client</DialogTitle>
          <DialogDescription>
            Laissez une évaluation pour {appointment.profiles?.full_name}. Cette note restera privée.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="rating"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Note globale</FormLabel>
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
                  <FormLabel>Commentaire (optionnel)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Ajoutez des notes sur le client..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Envoyer l'évaluation
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};