import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Building, Clock, MapPin, Phone, Scissors, CalendarX2, Users, User, MessageSquare, Flag } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { BookingWidget } from "@/components/salon/BookingWidget";
import { SalonBadge } from "@/components/SalonBadge";
import { StarRating } from "@/components/StarRating";
import { useAuth } from "@/context/AuthContext";
import { ReportReviewDialog } from "@/components/salon/ReportReviewDialog";
import { Button } from "@/components/ui/button";

type Salon = { 
  id: string; 
  user_id: string;
  name: string; 
  logo_url: string; 
  address_line: string; 
  city: string; 
  postal_code: string; 
  country: string; 
  phone_number: string; 
  category: string | null; 
  badge: string | null; 
  slug: string | null;
};

type Service = { id: string; name: string; price: number; duration_minutes: number; };
type Category = { id: string; name: string; services: Service[]; };
type OpeningHour = { day_of_week: number; open_time: string; close_time: string; is_closed: boolean; };
type ClosingDay = { date: string; reason: string | null; };
type StaffMember = { id: string; name: string; title: string | null; avatar_url: string | null };
type Review = {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  profiles: {
    full_name: string;
    avatar_url: string | null;
  } | null;
};

const daysOfWeek = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

const anonymizeName = (name: string | null | undefined): string => {
  if (!name) return "Client anonyme";
  const parts = name.trim().split(/\s+/);
  return parts.map(part => {
    if (!part) return '';
    return part.charAt(0) + '***';
  }).join(' ');
};

const isUUID = (str: string) => {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    return uuidRegex.test(str);
}

const PublicSalonPage = () => {
    const { salonId: identifier } = useParams<{ salonId: string }>();
    const { user } = useAuth();
    const [salon, setSalon] = useState<Salon | null>(null);
    const [categories, setCategories] = useState<Category[]>([]);
    const [openingHours, setOpeningHours] = useState<OpeningHour[]>([]);
    const [closingDays, setClosingDays] = useState<ClosingDay[]>([]);
    const [staff, setStaff] = useState<StaffMember[]>([]);
    const [reviews, setReviews] = useState<Review[]>([]);
    const [averageRating, setAverageRating] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [reportingReviewId, setReportingReviewId] = useState<string | null>(null);

    useEffect(() => {
        const fetchSalonData = async () => {
            if (!identifier) return;
            setLoading(true);
            
            const isId = isUUID(identifier);
            const query = supabase.from("salons").select("*, badge");
            
            if (isId) {
                query.eq("id", identifier);
            } else {
                query.eq("slug", identifier);
            }

            const { data: salonData, error: salonError } = await query.single();
                
            if (salonError || !salonData) {
                setError("Salon non trouvé.");
                setLoading(false);
                return;
            }
            setSalon(salonData);

            const [catRes, srvRes, hoursRes, closingDaysRes, staffRes, reviewsRes] = await Promise.all([
                supabase.from("service_categories").select("*").eq("salon_id", salonData.id),
                supabase.from("services").select("*").eq("salon_id", salonData.id),
                supabase.from("opening_hours").select("*").eq("salon_id", salonData.id),
                supabase.from("special_closing_days").select("*").eq("salon_id", salonData.id),
                supabase.from("staff_members").select("*").eq("salon_id", salonData.id),
                supabase.from("reviews").select(`
                    id, rating, comment, created_at,
                    profiles!inner(full_name, avatar_url, is_public)
                `).eq("salon_id", salonData.id).order("created_at", { ascending: false })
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
                
                if (reviewsRes.data) {
                    const publicReviews = reviewsRes.data.filter(review => 
                        review.profiles && review.profiles.is_public
                    );
                    setReviews(publicReviews as Review[]);
                    
                    const allRatings = reviewsRes.data.map(r => r.rating);
                    const avgRating = allRatings.length > 0 
                        ? allRatings.reduce((sum, rating) => sum + rating, 0) / allRatings.length 
                        : 0;
                    setAverageRating(avgRating);
                }
            }
            setLoading(false);
        };
        fetchSalonData();
    }, [identifier]);

    if (loading) return <div className="p-8 space-y-4"><Skeleton className="h-32 w-full" /><Skeleton className="h-64 w-full" /><Skeleton className="h-48 w-full" /></div>;
    if (error) return <div className="min-h-screen flex items-center justify-center"><p className="text-destructive">{error}</p></div>;
    if (!salon) return null;

    const isOwner = user?.id === salon.user_id;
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
                          <SalonBadge badge={salon.badge} />
                        </div>
                        {salon.category && <p className="text-lg text-primary font-medium">{salon.category}</p>}
                        {averageRating > 0 && (
                            <div className="flex items-center gap-2 mt-2">
                                <StarRating rating={averageRating} readonly />
                                <span className="text-sm text-gray-600">
                                    {averageRating.toFixed(1)} ({reviews.length} avis)
                                </span>
                            </div>
                        )}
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
                    
                    {reviews.length > 0 && (
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center">
                                    <MessageSquare className="h-5 w-5 mr-2" />
                                    Avis clients
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {reviews.map(review => (
                                    <div key={review.id} className="border-b pb-4 last:border-b-0">
                                        <div className="flex items-start gap-3">
                                            <Avatar className="h-10 w-10">
                                                <AvatarImage src={review.profiles?.avatar_url || undefined} />
                                                <AvatarFallback><User /></AvatarFallback>
                                            </Avatar>
                                            <div className="flex-1">
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <p className="font-semibold">{anonymizeName(review.profiles?.full_name)}</p>
                                                            <StarRating rating={review.rating} readonly size="sm" />
                                                        </div>
                                                        <p className="text-sm text-gray-600 mb-1">
                                                            {format(new Date(review.created_at), "d MMMM yyyy", { locale: fr })}
                                                        </p>
                                                    </div>
                                                    {isOwner && (
                                                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setReportingReviewId(review.id)}>
                                                            <Flag className="h-4 w-4 text-gray-500" />
                                                        </Button>
                                                    )}
                                                </div>
                                                {review.comment && (
                                                    <p className="text-sm text-gray-800">{review.comment}</p>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    )}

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
            <ReportReviewDialog
                reviewId={reportingReviewId}
                open={!!reportingReviewId}
                onOpenChange={(isOpen) => !isOpen && setReportingReviewId(null)}
                onReported={() => setReportingReviewId(null)}
            />
        </div>
    );
};

export default PublicSalonPage;