import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { showError, showSuccess } from "@/utils/toast";
import { Loader2, PlusCircle, Trash2, User } from "lucide-react";
import { Skeleton } from "../ui/skeleton";
import { ManageStaffAbsencesDialog } from "./ManageStaffAbsencesDialog";

// Schema
const staffSchema = z.object({
  name: z.string().min(2, "Le nom est requis."),
  title: z.string().optional(),
  avatar: z.any().optional(),
});

// Type
type StaffMember = { id: string; name: string; title: string | null; avatar_url: string | null };

export const ManageStaff = () => {
  const { salon, user } = useAuth();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setDialogOpen] = useState(false);

  const form = useForm<z.infer<typeof staffSchema>>({ resolver: zodResolver(staffSchema) });

  useEffect(() => {
    const fetchStaff = async () => {
      if (!salon) return;
      setLoading(true);
      const { data, error } = await supabase.from("staff_members").select("*").eq("salon_id", salon.id);
      if (error) showError("Erreur lors de la récupération de l'équipe.");
      else setStaff(data);
      setLoading(false);
    };
    fetchStaff();
  }, [salon]);

  const onSubmit = async (values: z.infer<typeof staffSchema>) => {
    if (!user || !salon) return;
    try {
      let avatarUrl = null;
      const file = values.avatar?.[0];

      if (file) {
        const filePath = `${user.id}/staff/${Date.now()}_${file.name}`;
        const { error: uploadError } = await supabase.storage.from("staff_avatars").upload(filePath, file);
        if (uploadError) throw uploadError;
        const { data: urlData } = supabase.storage.from("staff_avatars").getPublicUrl(filePath);
        avatarUrl = urlData.publicUrl;
      }

      const { data: newMember, error } = await supabase
        .from("staff_members")
        .insert({ salon_id: salon.id, user_id: user.id, name: values.name, title: values.title, avatar_url: avatarUrl })
        .select()
        .single();

      if (error) throw error;
      setStaff(prev => [...prev, newMember]);
      showSuccess("Membre ajouté !");
      form.reset({ name: "", title: "" });
      setDialogOpen(false);
    } catch (error: any) {
      showError(error.message);
    }
  };

  const onDelete = async (memberId: string) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer ce membre ?")) return;
    const { error } = await supabase.from("staff_members").delete().eq("id", memberId);
    if (error) showError(error.message);
    else {
      setStaff(prev => prev.filter(m => m.id !== memberId));
      showSuccess("Membre supprimé.");
    }
  };

  if (loading) return <Skeleton className="h-48 w-full" />;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Équipe</CardTitle>
          <CardDescription>Gérez les membres de votre équipe et leurs absences.</CardDescription>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild><Button><PlusCircle className="mr-2 h-4 w-4" />Ajouter un membre</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Nouveau membre</DialogTitle></DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField control={form.control} name="name" render={({ field }) => <FormItem><FormLabel>Nom</FormLabel><FormControl><Input placeholder="Jean Dupont" {...field} /></FormControl><FormMessage /></FormItem>} />
                <FormField control={form.control} name="title" render={({ field }) => <FormItem><FormLabel>Poste</FormLabel><FormControl><Input placeholder="Coiffeur / Esthéticienne" {...field} /></FormControl><FormMessage /></FormItem>} />
                <FormField control={form.control} name="avatar" render={({ field }) => <FormItem><FormLabel>Photo (optionnel)</FormLabel><FormControl><Input type="file" accept="image/*" onChange={(e) => field.onChange(e.target.files)} /></FormControl><FormMessage /></FormItem>} />
                <Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Ajouter</Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {staff.length > 0 ? (
          <div className="space-y-4">
            {staff.map(member => (
              <div key={member.id} className="flex items-center justify-between p-3 border rounded-md">
                <div className="flex items-center gap-4">
                  <Avatar>
                    <AvatarImage src={member.avatar_url || undefined} />
                    <AvatarFallback><User /></AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-semibold">{member.name}</p>
                    <p className="text-sm text-gray-500">{member.title}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <ManageStaffAbsencesDialog staffMember={member} />
                  <Button variant="ghost" size="icon" onClick={() => onDelete(member.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-gray-500 py-8">Aucun membre dans votre équipe pour le moment.</p>
        )}
      </CardContent>
    </Card>
  );
};