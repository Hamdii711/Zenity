import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Store, CalendarCheck } from "lucide-react";
import { AdminUsersTable } from "@/components/admin/UsersTable";
import { showError } from "@/utils/toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AnalyticsTab } from "@/components/admin/AnalyticsTab";
import { AuditLogTab } from "@/components/admin/AuditLogTab";
import { SalonsTab, SalonData } from "@/components/admin/SalonsTab";
import { ReportsTab } from "@/components/admin/ReportsTab";

type AdminStats = {
  total_users: number;
  total_salons: number;
  total_appointments: number;
};

export type UserData = {
  id: string;
  full_name: string;
  email: string;
  role: string;
  is_active: boolean;
  created_at: string;
  salon_id: string | null;
  salon_name: string | null;
  salon_is_active: boolean | null;
};

const AdminDashboard = () => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<UserData[]>([]);
  const [salons, setSalons] = useState<SalonData[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    const statsPromise = supabase.rpc('get_admin_stats');
    const usersPromise = supabase.rpc('get_all_users_and_salons');
    const salonsPromise = supabase.rpc('get_all_salons_for_admin');

    const [statsRes, usersRes, salonsRes] = await Promise.all([statsPromise, usersPromise, salonsPromise]);

    if (statsRes.error) {
      showError("Erreur de chargement des statistiques.");
      console.error(statsRes.error);
    } else {
      setStats(statsRes.data);
    }

    if (usersRes.error) {
      showError("Erreur de chargement des utilisateurs.");
      console.error(usersRes.error);
    } else {
      setUsers(usersRes.data as UserData[]);
    }

    if (salonsRes.error) {
      showError("Erreur de chargement des salons.");
      console.error(salonsRes.error);
    } else {
      setSalons(salonsRes.data as SalonData[]);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Tableau de bord Administrateur</h1>
        
        <Tabs defaultValue="overview">
          <TabsList className="mb-6 grid w-full grid-cols-2 sm:grid-cols-5">
            <TabsTrigger value="overview">Vue d'ensemble</TabsTrigger>
            <TabsTrigger value="salons">Salons</TabsTrigger>
            <TabsTrigger value="reports">Signalements</TabsTrigger>
            <TabsTrigger value="analytics">Analyse</TabsTrigger>
            <TabsTrigger value="audit">Journal d'audit</TabsTrigger>
          </TabsList>
          <TabsContent value="overview">
            <div className="grid gap-6 mb-8 md:grid-cols-3">
              <StatCard title="Utilisateurs" value={stats?.total_users} icon={<Users />} loading={loading} />
              <StatCard title="Salons" value={stats?.total_salons} icon={<Store />} loading={loading} />
              <StatCard title="Rendez-vous" value={stats?.total_appointments} icon={<CalendarCheck />} loading={loading} />
            </div>
            <Card>
              <CardHeader>
                <CardTitle>Gestion des utilisateurs</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? <Skeleton className="h-96 w-full" /> : <AdminUsersTable users={users} onUserUpdate={fetchData} />}
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="salons">
            <Card>
              <CardHeader>
                <CardTitle>Gestion des Salons</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? <Skeleton className="h-96 w-full" /> : <SalonsTab salons={salons} onSalonUpdate={fetchData} />}
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="reports">
            <Card>
              <CardHeader>
                <CardTitle>Gestion des Signalements</CardTitle>
                <CardDescription>Examinez les avis signalés par les propriétaires de salon.</CardDescription>
              </CardHeader>
              <CardContent>
                <ReportsTab />
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="analytics">
            <AnalyticsTab />
          </TabsContent>
          <TabsContent value="audit">
            <AuditLogTab />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon, loading }: { title: string, value?: number, icon: React.ReactNode, loading: boolean }) => (
  <Card>
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium">{title}</CardTitle>
      <div className="text-muted-foreground">{icon}</div>
    </CardHeader>
    <CardContent>
      {loading ? <Skeleton className="h-8 w-1/2" /> : <div className="text-2xl font-bold">{value ?? 0}</div>}
    </CardContent>
  </Card>
);

export default AdminDashboard;