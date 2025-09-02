import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Building, Clock, MapPin, Phone, Scissors, CalendarX2, Users, User } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { BookingWidget } from "@/components/salon/BookingWidget";
import { Badge } from "@/components/ui/badge";

type Salon = { id: string; name: string; logo_url: string; address_line: string; city: string; postal_code: string; country: string; phone_number: string; category: string | null; badge: string | null; };
type Service = { id: string; name: string; price: number; duration_minutes: number; };
type Category = { id: string; name: string; services: Service[]; };
type OpeningHour = { day_of_week: number; open_time: string; close_time: string; is_closed: boolean; };
type ClosingDay = { date: string; reason: string | null; };
type StaffMember = { id: string; name: string; title: string | null; avatar_url: string | null };

const daysOfWeek = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

const PublicSalonPage = () => {
    const { salonId } = useParams<{ salonId: string }>();
    const [salon, setSalon] = useState<Salon | null>(null);
    const [categories, setCategories] = useState<Category[]>([]);
    const [openingHours, setOpeningHours] = useState<OpeningHour[]>([]);
    const [closingDays, setClosingDays] = useState<ClosingDay[]>([]);
    const [staff, setStaff] = useState<StaffMember[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchSalonData = async () => {
            if (!salonId) return;
            setLoading(true);
            
            const { data: salonData, error: salonError } = await supabase.from("salons").select("*, badge").eq("id", salonId).single();
            if (salonError || !salonData) {
                setError("Salon non trouvé.");
                setLoading(false);
                return;
            }
            setSalon(salonData);

            const [catRes, srvRes, hoursRes, closingDaysRes, staffRes] = await Promise.all([
                supabase.from("service_categories").select("*").eq("salon_id", salonId),
                supabase.from("services").select("*").eq("salon_id", salonId),
                supabase.from("opening_hours").select("*").eq("salon_id", salonId),
                supabase.from("special_closing_days").select("*").eq("salon_id", salonId),
                supabase.from("staff_members").select("*").eq("salon_id", salonId)
            ]);

            if (catRes.error || srvRes.error || hoursRes.error || closingDaysRes.error || staffRes.error) {
                setError("Erreur lors de la récupération des informations du salon.");
            } else {
                const groupedServices = catRes.data.map(cat => ({
                    ...cat,
                    services: srvRes.data.filter(srv => srv.category_id === cat.id),
                }));
                setCategories(groupedServices);
                setOpeningHours(hoursRes.data.sort((a, b) => a.day_of_week - b.day_of_week));
                setClosingDays(closingDaysRes.data);
                setStaff(staffRes.data);
            }
            setLoading(false);
        };
        fetchSalonData();
    }, [salonId]);

    if (loading) return <div className="p-8 space-y-4"><Skeleton className="h-32 w-full" /><Skeleton className="h-64 w-full" /><Skeleton className="h-48 w-full" /></div>;
    if (error) return <div className="min-h-screen flex items-center justify-center"><p className="text-destructive">{error}</p></div>;
    if (!salon) return null;

    const fullAddress = [salon.address_line, salon.postal_code, salon.city, salon.country].filter(Boolean).join(', ');

    return (
        <div className="min-h-screen bg-gray-50">
            <header className="bg-white shadow-sm">
                <div className="max-w-5xl mx-auto p-4 sm:p-6 flex items-center gap-6">
                    <Avatar className="h-24 w-24">
                        <AvatarImage src={salon.logo_url} alt={salon.name} />
                        <AvatarFallback><Building /></AvatarFallback>
                    </Avatar>
                    <div>
                        <div className="flex items-center gap-3">
                          <h1 className="text-3xl font-bold text-gray-900">{salon.name}</h1>
                          {salon.badge && <Badge variant="secondary">{salon.badge}</Badge>}
                        </div>
                        {salon.category && <p className="text-lg text-primary font-medium">{salon.category}</p>}
                        {fullAddress && <p className="text-gray-600 mt-1 flex items-center"><MapPin className="h-4 w-4 mr-2" />{fullAddress}</p>}
                        {salon.phone_number && <p className="text-gray-600 mt-1 flex items-center"><Phone className="h-4 w-4 mr-2" />{salon.phone_number}</p>}
                    </div>
                </div>
            </header>
            <main className="max-w-5xl mx-auto p-4 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2 space-y-6">
                    <BookingWidget 
                        salonId={salon.id}
                        categories={categories}
                        staff={staff}
                        openingHours={openingHours}
                        closingDays={closingDays}
                    />
                    {staff.length > 0 && (
                        <Card>
                            <CardHeader><CardTitle className="flex items-center"><Users className="h-5 w-5 mr-2" />Notre équipe</CardTitle></CardHeader>
                            <CardContent className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                                {staff.map(member => (
                                    <div key={member.id} className="text-center">
                                        <Avatar className="h-20 w-20 mx-auto">
                                            <AvatarImage src={member.avatar_url || undefined} />
                                            <AvatarFallback><User /></AvatarFallback>
                                        </Avatar>
                                        <p className="font-semibold mt-2">{member.name}</p>
                                        <p className="text-sm text-gray-500">{member.title}</p>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    )}
                </div>
                <div className="space-y-6">
                    <Card>
                        <CardHeader><CardTitle className="flex items-center"><Clock className="h-5 w-5 mr-2" />Horaires</CardTitle></CardHeader>
                        <CardContent>
                            <ul className="space-y-1 text-sm">
                                {daysOfWeek.map((day, index) => {
                                    const hours = openingHours.find(h => h.day_of_week === index);
                                    return (
                                        <li key={index} className="flex justify-between">
                                            <span>{day}</span>
                                            <span className="font-medium">{hours && !hours.is_closed ? `${hours.open_time.substring(0,5)} - ${hours.close_time.substring(0,5)}` : "Fermé"}</span>
                                        </li>
                                    );
                                })}
                            </ul>
                        </CardContent>
                    </Card>
                    {closingDays.length > 0 && (
                        <Card>
                            <CardHeader><CardTitle className="flex items-center"><CalendarX2 className="h-5 w-5 mr-2" />Fermetures exceptionnelles</CardTitle></CardHeader>
                            <CardContent>
                                <ul className="space-y-2 text-sm">
                                    {closingDays.map(day => (
                                        <li key={day.date}>
                                            <p className="font-medium">{format(new Date(day.date), "EEEE d MMMM yyyy", { locale: fr })}</p>
                                            {day.reason && <p className="text-gray-500 pl-2">- {day.reason}</p>}
                                        </li>
                                    ))}
                                </ul>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </main>
        </div>
    );
};

export default PublicSalonPage;