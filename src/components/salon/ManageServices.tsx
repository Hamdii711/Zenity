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
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { showError, showSuccess } from "@/utils/toast";
import { Loader2, PlusCircle, Trash2 } from "lucide-react";
import { Skeleton } from "../ui/skeleton";

// Schemas
const categorySchema = z.object({ name: z.string().min(2, "Le nom doit faire au moins 2 caractères.") });
const serviceSchema = z.object({
  name: z.string().min(2, "Le nom doit faire au moins 2 caractères."),
  price: z.coerce.number().positive("Le prix doit être un nombre positif."),
  duration_minutes: z.coerce.number().int().positive("La durée doit être un nombre entier positif."),
});

// Types
type Category = { id: string; name: string; services: Service[] };
type Service = { id: string; name: string; price: number; duration_minutes: number };

export const ManageServices = () => {
  const { salon, user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCategoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [isServiceDialogOpen, setServiceDialogOpen] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  // Forms
  const categoryForm = useForm<z.infer<typeof categorySchema>>({ resolver: zodResolver(categorySchema) });
  const serviceForm = useForm<z.infer<typeof serviceSchema>>({ resolver: zodResolver(serviceSchema) });

  useEffect(() => {
    const fetchData = async () => {
      if (!salon) return;
      setLoading(true);
      const { data: categoriesData, error: catError } = await supabase.from("service_categories").select("*").eq("salon_id", salon.id);
      const { data: servicesData, error: srvError } = await supabase.from("services").select("*").eq("salon_id", salon.id);

      if (catError || srvError) {
        showError("Erreur lors de la récupération des données.");
      } else {
        const groupedData = categoriesData.map(cat => ({
          ...cat,
          services: servicesData.filter(srv => srv.category_id === cat.id),
        }));
        setCategories(groupedData);
      }
      setLoading(false);
    };
    fetchData();
  }, [salon]);

  const onAddCategory = async (values: z.infer<typeof categorySchema>) => {
    if (!salon || !user) return;
    const { data, error } = await supabase.from("service_categories").insert({ ...values, salon_id: salon.id, user_id: user.id }).select().single();
    if (error) {
      showError(error.message);
    } else {
      setCategories(prev => [...prev, { ...data, services: [] }]);
      showSuccess("Catégorie ajoutée !");
      categoryForm.reset({ name: "" });
      setCategoryDialogOpen(false);
    }
  };

  const onDeleteCategory = async (categoryId: string) => {
    if (!window.confirm("Êtes-vous sûr ? La suppression d'une catégorie supprime aussi tous ses services.")) return;
    const { error } = await supabase.from("service_categories").delete().eq("id", categoryId);
    if (error) {
      showError(error.message);
    } else {
      setCategories(prev => prev.filter(c => c.id !== categoryId));
      showSuccess("Catégorie supprimée.");
    }
  };

  const onAddService = async (values: z.infer<typeof serviceSchema>) => {
    if (!salon || !user || !selectedCategoryId) return;
    const { data, error } = await supabase.from("services").insert({ ...values, salon_id: salon.id, user_id: user.id, category_id: selectedCategoryId }).select().single();
    if (error) {
      showError(error.message);
    } else {
      setCategories(prev => prev.map(cat => cat.id === selectedCategoryId ? { ...cat, services: [...cat.services, data] } : cat));
      showSuccess("Service ajouté !");
      serviceForm.reset({ name: "", price: undefined, duration_minutes: undefined });
      setServiceDialogOpen(false);
    }
  };

  const onDeleteService = async (serviceId: string) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer ce service ?")) return;
    const { error } = await supabase.from("services").delete().eq("id", serviceId);
    if (error) {
      showError(error.message);
    } else {
      setCategories(prev => prev.map(cat => ({ ...cat, services: cat.services.filter(s => s.id !== serviceId) })));
      showSuccess("Service supprimé.");
    }
  };

  if (loading) return <Skeleton className="h-64 w-full" />;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Services et Prestations</CardTitle>
          <CardDescription>Gérez les catégories et les services que vous proposez.</CardDescription>
        </div>
        <Dialog open={isCategoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
          <DialogTrigger asChild><Button><PlusCircle className="mr-2 h-4 w-4" />Ajouter une catégorie</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Nouvelle catégorie</DialogTitle></DialogHeader>
            <Form {...categoryForm}>
              <form onSubmit={categoryForm.handleSubmit(onAddCategory)} className="space-y-4">
                <FormField control={categoryForm.control} name="name" render={({ field }) => <FormItem><FormLabel>Nom de la catégorie</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>} />
                <Button type="submit" disabled={categoryForm.formState.isSubmitting}>{categoryForm.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Ajouter</Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {categories.length > 0 ? (
          <Accordion type="single" collapsible className="w-full">
            {categories.map(category => (
              <AccordionItem value={category.id} key={category.id}>
                <AccordionTrigger>
                  <div className="flex justify-between items-center w-full pr-4">
                    <span className="font-semibold">{category.name}</span>
                    <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); onDeleteCategory(category.id); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-2 pl-4">
                    {category.services.map(service => (
                      <div key={service.id} className="flex justify-between items-center p-2 border-b">
                        <div>
                          <p>{service.name}</p>
                          <p className="text-sm text-gray-500">{service.price} € - {service.duration_minutes} min</p>
                        </div>
                        <Button variant="ghost" size="icon" onClick={() => onDeleteService(service.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                      </div>
                    ))}
                    <Dialog open={isServiceDialogOpen && selectedCategoryId === category.id} onOpenChange={(open) => { if (!open) setSelectedCategoryId(null); setServiceDialogOpen(open); }}>
                      <DialogTrigger asChild><Button variant="outline" size="sm" className="mt-2" onClick={() => setSelectedCategoryId(category.id)}><PlusCircle className="mr-2 h-4 w-4" />Ajouter un service</Button></DialogTrigger>
                      <DialogContent>
                        <DialogHeader><DialogTitle>Nouveau service dans "{category.name}"</DialogTitle></DialogHeader>
                        <Form {...serviceForm}>
                          <form onSubmit={serviceForm.handleSubmit(onAddService)} className="space-y-4">
                            <FormField control={serviceForm.control} name="name" render={({ field }) => <FormItem><FormLabel>Nom du service</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>} />
                            <FormField control={serviceForm.control} name="price" render={({ field }) => <FormItem><FormLabel>Prix (€)</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>} />
                            <FormField control={serviceForm.control} name="duration_minutes" render={({ field }) => <FormItem><FormLabel>Durée (minutes)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>} />
                            <Button type="submit" disabled={serviceForm.formState.isSubmitting}>{serviceForm.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Ajouter</Button>
                          </form>
                        </Form>
                      </DialogContent>
                    </Dialog>
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        ) : (
          <p className="text-center text-gray-500 py-8">Aucune catégorie de services. Commencez par en ajouter une.</p>
        )}
      </CardContent>
    </Card>
  );
};