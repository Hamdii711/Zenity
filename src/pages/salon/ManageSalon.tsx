import { useAuth } from "@/context/AuthContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EditInfoForm } from "@/components/salon/EditInfoForm";
import { OpeningHoursForm } from "@/components/salon/OpeningHoursForm";
import { PhotoManager } from "@/components/salon/PhotoManager";
import { SalonSettings } from "@/components/salon/SalonSettings";
import { SpecialClosingDays } from "@/components/salon/SpecialClosingDays";
import { ManageServices } from "@/components/salon/ManageServices";
import { ManageStaff } from "@/components/salon/ManageStaff";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

const ManageSalon = () => {
  const { salon } = useAuth();

  if (!salon) return null;

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        <Link to="/salon/dashboard" className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Retour au tableau de bord
        </Link>
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Gérer {salon.name}</h1>

        <Tabs defaultValue="info" className="w-full">
          <TabsList className="grid w-full grid-cols-3 sm:grid-cols-6">
            <TabsTrigger value="info">Informations</TabsTrigger>
            <TabsTrigger value="services">Services</TabsTrigger>
            <TabsTrigger value="team">Équipe</TabsTrigger>
            <TabsTrigger value="hours">Horaires</TabsTrigger>
            <TabsTrigger value="photos">Photos</TabsTrigger>
            <TabsTrigger value="settings">Paramètres</TabsTrigger>
          </TabsList>
          <TabsContent value="info" className="mt-6">
            <EditInfoForm />
          </TabsContent>
          <TabsContent value="services" className="mt-6">
            <ManageServices />
          </TabsContent>
           <TabsContent value="team" className="mt-6">
            <ManageStaff />
          </TabsContent>
          <TabsContent value="hours" className="mt-6 space-y-6">
            <OpeningHoursForm />
            <SpecialClosingDays />
          </TabsContent>
          <TabsContent value="photos" className="mt-6">
            <PhotoManager />
          </TabsContent>
          <TabsContent value="settings" className="mt-6">
            <SalonSettings />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default ManageSalon;