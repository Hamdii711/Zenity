import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SalonData } from "./SalonsTab";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { User, Scissors } from "lucide-react";

type Service = { name: string; price: number; duration_minutes: number; service_categories: { name: string } | null };
type StaffMember = { name: string; title: string | null; avatar_url: string | null };

type AdminSalonDetailsDialogProps = {
  salon: SalonData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export const AdminSalonDetailsDialog = ({ salon, open, onOpenChange }: AdminSalonDetailsDialogProps) => {
  const [services, setServices] = useState<Service[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!salon) return;

    const fetchData = async () => {
      setLoading(true);
      const servicesPromise = supabase.from("services").select("name, price, duration_minutes, service_categories(name)").eq("salon_id", salon.id);
      const staffPromise = supabase.from("staff_members").select("name, title, avatar_url").eq("salon_id", salon.id);
      
      const [servicesRes, staffRes] = await Promise.all([servicesPromise, staffPromise]);

      if (servicesRes.data) setServices(servicesRes.data as Service[]);
      if (staffRes.data) setStaff(staffRes.data);
      setLoading(false);
    };

    fetchData();
  }, [salon]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Détails du salon : {salon?.name}</DialogTitle>
          <DialogDescription>Consultez les services et l'équipe de cet établissement.</DialogDescription>
        </DialogHeader>
        {loading ? <Skeleton className="h-64 w-full" /> : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4 max-h-[60vh] overflow-y-auto">
            <Card>
              <CardHeader><CardTitle className="flex items-center"><Scissors className="mr-2 h-5 w-5" />Services</CardTitle></CardHeader>
              <CardContent>
                {services.length > 0 ? (
                  <ul className="space-y-2 text-sm">
                    {services.map((service, i) => (
                      <li key={i} className="border-b pb-1">
                        <p className="font-semibold">{service.name}</p>
                        <p className="text-xs text-gray-500">{service.service_categories?.name} - {service.price}€ - {service.duration_minutes} min</p>
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-sm text-center text-gray-500">Aucun service configuré.</p>}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="flex items-center"><User className="mr-2 h-5 w-5" />Équipe</CardTitle></CardHeader>
              <CardContent>
                {staff.length > 0 ? (
                  <ul className="space-y-3">
                    {staff.map((member, i) => (
                      <li key={i} className="flex items-center gap-3">
                        <Avatar><AvatarImage src={member.avatar_url || undefined} /><AvatarFallback>{member.name.charAt(0)}</AvatarFallback></Avatar>
                        <div>
                          <p className="font-semibold text-sm">{member.name}</p>
                          <p className="text-xs text-gray-500">{member.title}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-sm text-center text-gray-500">Aucun membre d'équipe ajouté.</p>}
              </CardContent>
            </Card>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Fermer</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};