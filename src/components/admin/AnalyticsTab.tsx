import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, LineChart, Line, CartesianGrid } from 'recharts';
import { format } from "date-fns";
import { fr } from "date-fns/locale";

type AnalyticsData = {
  daily_signups: { signup_date: string; count: number }[];
  daily_appointments: { appointment_date: string; count: number }[];
  top_salons: { name: string; count: number }[];
  top_services: { name: string; count: number }[];
};

export const AnalyticsTab = () => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const { data, error } = await supabase.rpc('get_admin_analytics');
      if (error) {
        console.error("Error fetching analytics", error);
      } else {
        setData(data);
      }
      setLoading(false);
    };
    fetchData();
  }, []);

  if (loading) {
    return <div className="grid md:grid-cols-2 gap-6"><Skeleton className="h-80" /><Skeleton className="h-80" /><Skeleton className="h-80" /><Skeleton className="h-80" /></div>;
  }

  if (!data) {
    return <p>Impossible de charger les données d'analyse.</p>;
  }

  const formattedSignups = data.daily_signups?.map(d => ({ ...d, signup_date: format(new Date(d.signup_date), 'd MMM', { locale: fr }) })) || [];
  const formattedAppointments = data.daily_appointments?.map(d => ({ ...d, appointment_date: format(new Date(d.appointment_date), 'd MMM', { locale: fr }) })) || [];

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <ChartCard title="Inscriptions (30 derniers jours)">
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={formattedSignups}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="signup_date" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="count" name="Nouveaux utilisateurs" stroke="#8884d8" />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
      <ChartCard title="Rendez-vous confirmés (30 derniers jours)">
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={formattedAppointments}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="appointment_date" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="count" name="RDV confirmés" stroke="#82ca9d" />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
      <ChartCard title="Top 5 des salons (RDV confirmés)">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data.top_salons} layout="vertical">
            <XAxis type="number" />
            <YAxis type="category" dataKey="name" width={100} />
            <Tooltip />
            <Legend />
            <Bar dataKey="count" name="Nombre de RDV" fill="#ffc658" />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
      <ChartCard title="Top 5 des prestations (RDV confirmés)">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data.top_services}>
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="count" name="Nombre de réservations" fill="#ff8042" />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
};

const ChartCard = ({ title, children }: { title: string, children: React.ReactNode }) => (
  <Card>
    <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
    <CardContent>{children}</CardContent>
  </Card>
);