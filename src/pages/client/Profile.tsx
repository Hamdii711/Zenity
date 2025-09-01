import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { showError, showSuccess } from "@/utils/toast";
import { Loader2, User } from "lucide-react";
import { Link } from "react-router-dom";

const profileSchema = z.object({
  full_name: z.string().min(2, { message: "Le nom complet est requis." }),
  phone_number: z.string().optional(),
  avatar: z.any().optional(),
  is_public: z.boolean(),
});

const ClientProfile = () => {
  const { profile, user } = useAuth();
  const [loading, setLoading] = useState(false);

  const form = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: profile?.full_name || "",
      phone_number: profile?.phone_number || "",
      is_public: (profile as any)?.is_public || false,
    },
  });

  const onSubmit = async (values: z.infer<typeof profileSchema>) => {
    if (!user || !profile) return;
    setLoading(true);
    try {
      let avatarUrl = profile.avatar_url;
      const file = values.avatar?.[0];

      if (file) {
        if (profile.avatar_url) {
          const oldAvatarPath = profile.avatar_url.split('/').slice(-2).join('/');
          await supabase.storage.from("profile_avatars").remove([oldAvatarPath]);
        }

        const filePath = `${user.id}/${Date.now()}_${file.name}`;
        const { error: uploadError } = await supabase.storage.from("profile_avatars").upload(filePath, file);
        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage.from("profile_avatars").getPublicUrl(filePath);
        avatarUrl = urlData.publicUrl;
      }

      const { full_name, phone_number, is_public } = values;
      const { error } = await supabase
        .from("profiles")
        .update({ full_name, phone_number, is_public, avatar_url: avatarUrl })
        .eq("id", user.id);

      if (error) throw error;
      showSuccess("Profil mis à jour avec succès !");
      setTimeout(() => window.location.reload(), 1500);
    } catch (error: any) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
            <Button asChild variant="outline" size="sm">
                <Link to="/">Retour à l'accueil</Link>
            </Button>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Mon Profil</CardTitle>
            <CardDescription>Gérez vos informations personnelles et vos préférences.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="flex items-center gap-4">
                  <Avatar className="h-20 w-20">
                    <AvatarImage src={profile?.avatar_url} alt={profile?.full_name} />
                    <AvatarFallback><User /></AvatarFallback>
                  </Avatar>
                  <FormField
                    control={form.control}
                    name="avatar"
                    render={({ field }) => (
                      <FormItem className="flex-grow">
                        <FormLabel>Photo de profil</FormLabel>
                        <FormControl>
                          <Input type="file" accept="image/*" onChange={(e) => field.onChange(e.target.files)} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="full_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nom complet</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="phone_number"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Numéro de téléphone</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="is_public"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                      <div className="space-y-0.5">
                        <FormLabel>Profil Public</FormLabel>
                        <FormMessage>
                          Si activé, d'autres utilisateurs pourront voir votre nom et photo.
                        </FormMessage>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <Button type="submit" disabled={loading} className="w-full sm:w-auto">
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Enregistrer les modifications
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ClientProfile;