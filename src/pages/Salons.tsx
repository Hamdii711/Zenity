import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Building, MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

type Salon = {
  id: string;
  name: string;
  category: string | null;
  city: string | null;
  logo_url: string | null;
  badge: string | null;
};

const Salons = () => {
  const [salons, setSalons] = useState<Salon[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    const fetchSalons = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("salons")
        .select("id, name, category, city, logo_url, badge")
        .eq("is_active", true)
        .eq("is_public", true);

      if (error) {
        console.error("Error fetching salons:", error);
      } else {
        setSalons(data);
      }
      setLoading(false);
    };
    fetchSalons();
  }, []);

  const filteredSalons = salons.filter(salon =>
    salon.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    salon.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    salon.category?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Trouver un salon</h1>
        <p className="text-gray-600 mb-6">Explorez nos partenaires et réservez votre prochain soin.</p>
        
        <div className="mb-6">
          <Input 
            placeholder="Rechercher par nom, ville, catégorie..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-48 w-full" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSalons.map(salon => (
              <Link to={`/salon/${salon.id}`} key={salon.id} className="group">
                <Card className="h-full transition-all group-hover:shadow-lg relative">
                  {salon.badge && <Badge className="absolute top-3 right-3">{salon.badge}</Badge>}
                  <CardHeader className="flex-row items-center gap-4">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={salon.logo_url || undefined} />
                      <AvatarFallback><Building /></AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-lg">{salon.name}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-primary">{salon.category}</p>
                    <p className="text-sm text-gray-500 flex items-center mt-1">
                      <MapPin className="h-4 w-4 mr-1" /> {salon.city}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Salons;