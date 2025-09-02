import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { showError, showSuccess } from "@/utils/toast";
import { Loader2 } from "lucide-react";

const reportSchema = z.object({
  reason: z.string().min(10, "Veuillez fournir une raison d'au moins 10 caractères."),
});

type ReportReviewDialogProps = {
  reviewId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReported: () => void;
};

export const ReportReviewDialog = ({ reviewId, open, onOpenChange, onReported }: ReportReviewDialogProps) => {
  const { user } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<z.infer<typeof reportSchema>>({
    resolver: zodResolver(reportSchema),
    defaultValues: { reason: "" },
  });

  const onSubmit = async (values: z.infer<typeof reportSchema>) => {
    if (!reviewId || !user) return;
    setSubmitting(true);

    const { error } = await supabase.from("review_reports").insert({
      review_id: reviewId,
      reporter_id: user.id,
      reason: values.reason,
    });

    if (error) {
      showError(error.message);
    } else {
      showSuccess("Avis signalé avec succès. Il sera examiné par notre équipe.");
      onReported();
      form.reset();
    }
    setSubmitting(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Signaler cet avis</DialogTitle>
          <DialogDescription>
            Expliquez pourquoi vous pensez que cet avis enfreint nos conditions. Votre signalement est anonyme pour le client.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Raison du signalement</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Ex: Contient des informations personnelles, est un spam, etc." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Envoyer le signalement
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};