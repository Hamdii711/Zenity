import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Checkbox } from "@/components/ui/checkbox";
import { showError, showSuccess } from "@/utils/toast";
import { Loader2, AlertCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const daysOfWeek = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

const daySchema = z.object({
  day_of_week: z.number(),
  open_time: z.string().nullable(),
  close_time: z.string().nullable(),
  is_closed: z.boolean(),
}).superRefine((data, ctx) => {
  if (!data.is_closed) {
    if (!data.open_time || data.open_time.trim() === '') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Requis",
        path: ['open_time']
      });
    }
    if (!data.close_time || data.close_time.trim() === '') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Requis",
        path: ['close_time']
      });
    }
  }
});

const hoursSchema = z.object({
  hours: z.array(daySchema),
});

export const OpeningHoursForm = () => {
  const { salon, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<z.infer<typeof hoursSchema>>({
    resolver: zodResolver(hoursSchema),
    defaultValues: {
      hours: daysOfWeek.map((_, index) => ({
        day_of_week: index,
        open_time: "09:00",
        close_time: "18:00",
        is_closed: index === 0 || index === 6, // Sunday/Saturday closed by default
      })),
    },
  });

  const { fields, replace } = useFieldArray({ control: form.control, name: "hours" });

  useEffect(() => {
    const fetchHours = async () => {
      if (!salon) return;
      const { data, error } = await supabase.from("opening_hours").select("*").eq("salon_id", salon.id);
      if (error) {
        showError("Erreur lors de la récupération des horaires.");
      } else if (data) {
        const hoursData = daysOfWeek.map((_, index) => ({
          day_of_week: index,
          open_time: "09:00",
          close_time: "18:00",
          is_closed: index === 0 || index === 6,
        }));

        data.forEach(dbDay => {
          const dayIndex = dbDay.day_of_week;
          if (dayIndex >= 0 && dayIndex < 7) {
            const isClosed = dbDay.is_closed === true;
            hoursData[dayIndex].is_closed = isClosed;
            hoursData[dayIndex].open_time = !isClosed ? (dbDay.open_time?.substring(0, 5) || "09:00") : null;
            hoursData[dayIndex].close_time = !isClosed ? (dbDay.close_time?.substring(0, 5) || "18:00") : null;
          }
        });

        replace(hoursData);
      }
      setLoading(false);
    };
    if (salon) {
      fetchHours();
    }
  }, [salon]);

  const onSubmit = async (values: z.infer<typeof hoursSchema>) => {
    if (!salon || !user) return;
    setSubmitting(true);
    const recordsToUpsert = values.hours.map(day => ({
      salon_id: salon.id,
      user_id: user.id,
      day_of_week: day.day_of_week,
      open_time: day.is_closed ? null : day.open_time,
      close_time: day.is_closed ? null : day.close_time,
      is_closed: day.is_closed,
    }));

    const { error } = await supabase.from("opening_hours").upsert(recordsToUpsert, { onConflict: 'salon_id,day_of_week' });
    if (error) {
      showError(error.message);
    } else {
      showSuccess("Horaires mis à jour avec succès !");
    }
    setSubmitting(false);
  };

  if (loading) {
    return <Card><CardHeader><CardTitle>Horaires d'ouverture</CardTitle></CardHeader><CardContent><Skeleton className="h-48 w-full" /></CardContent></Card>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Horaires d'ouverture</CardTitle>
        <CardDescription>Définissez quand votre salon est ouvert aux clients.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {fields.map((field, index) => (
              <div key={field.id} className="flex flex-col sm:flex-row items-center gap-4 p-3 border rounded-md">
                <FormLabel className="w-full sm:w-24">{daysOfWeek[index]}</FormLabel>
                <div className="flex items-center gap-2">
                  <FormField
                    control={form.control}
                    name={`hours.${index}.open_time`}
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input type="time" {...field} value={field.value || ""} disabled={form.watch(`hours.${index}.is_closed`)} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <span>-</span>
                  <FormField
                    control={form.control}
                    name={`hours.${index}.close_time`}
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input type="time" {...field} value={field.value || ""} disabled={form.watch(`hours.${index}.is_closed`)} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="flex items-center gap-2 ml-auto">
                  <FormField
                    control={form.control}
                    name={`hours.${index}.is_closed`}
                    render={({ field }) => (
                      <FormItem className="flex items-center space-x-2">
                        <FormControl>
                          <Checkbox 
                            checked={field.value} 
                            onCheckedChange={(checked) => {
                              const isClosing = !!checked;
                              field.onChange(isClosing);
                              if (isClosing) {
                                form.setValue(`hours.${index}.open_time`, null);
                                form.setValue(`hours.${index}.close_time`, null);
                                form.clearErrors([`hours.${index}.open_time`, `hours.${index}.close_time`]);
                              } else {
                                form.setValue(`hours.${index}.open_time`, '09:00');
                                form.setValue(`hours.${index}.close_time`, '18:00');
                              }
                            }}
                          />
                        </FormControl>
                        <FormLabel>Fermé</FormLabel>
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            ))}
            
            <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Enregistrer les horaires
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
};
