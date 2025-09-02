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
import { showError, showSuccess } from "@/utils/toast";
import { Loader2, Building } from "lucide-react";

const editInfoSchema = z.object({
  name: z.string().min(2, { message: "Le nom du salon est requis." }),
  category: z.string().optional(),
  phone_number: z.string().optional(),
  address_line: z.string().optional(),
  city: z.string().optional(),
  postal_code: z.string().optional(),
  country: z.string().optional(),
  logo: z.any().optional(),
});

export const EditInfoForm = () => {
  const { salon, user, updateSalon } = useAuth();
  const [loading, setLoading] = useState(false);

  const form = useForm<z.infer<typeof editInfoSchema>>({
    resolver: zodResolver(editInfoSchema),
    defaultValues: {
      name: salon?.name || "",
      category: salon?.category || "",
      phone_number: salon?.phone_number || "",
      address_line: salon?.address_line || "",
      city: salon?.city || "",
      postal_code: salon?.postal_code || "",
      country: salon?.country || "",
    },
  });

  const onSubmit = async (values: z.infer<typeof editInfoSchema>) => {
    if (!user || !salon) return;
    setLoading(true);
    try {
      let logoUrl = salon.logo_url;
      const file = values.logo?.[0];

      if (file) {
        if (salon.logo_url) {
          const oldLogoPath = salon.logo_url.split('/').slice(-2).join('/');
          await supabase.storage.from("salon_logos").remove([oldLogoPath]);
        }

        const filePath = `${user.id}/${Date.now()}_${file.name}`;
        const { error: uploadError } = await supabase.storage.from("salon_logos").upload(filePath, file);
        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage.from("salon_logos").getPublicUrl(filePath);
        logoUrl = urlData.publicUrl;
      }

      const { name, category, phone_number, address_line, city, postal_code, country } = values;
      const { data: updatedSalon, error } = await supabase
        .from("salons")
        .update({ name, category, phone_number, address_line, city, postal_code, country, logo_url: logoUrl })
        .eq("id", salon.id)
        .select()
        .single();

      if (error) throw error;
      
      showSuccess("Informations mises à jour avec succès !");
      if (updatedSalon) {
        updateSalon(updatedSalon);
      }
    } catch (error: any) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Informations de l'établissement</CardTitle>
        <CardDescription>Modifiez les détails publics de votre salon.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="flex items-center gap-4">
              <Avatar className="h-20 w-20">
                <AvatarImage src={salon?.logo_url} alt={salon?.name} />
                <AvatarFallback><Building /></AvatarFallback>
              </Avatar>
              <FormField
                control={form.control}
                name="logo"
                render={({ field }) => (
                  <FormItem className="flex-grow">
                    <FormLabel>Logo</FormLabel>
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
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nom du salon</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Catégorie</FormLabel>
                  <FormControl><Input placeholder="Salon de coiffure, Institut de beauté..." {...field} /></FormControl>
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
              name="address_line"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Adresse</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="city"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ville</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="postal_code"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Code Postal</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="country"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Pays</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                  <FormMessage />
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
  );
};