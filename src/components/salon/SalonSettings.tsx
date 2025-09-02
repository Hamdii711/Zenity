import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { showError, showSuccess } from "@/utils/toast";
import { Loader2 } from "lucide-react";

export const SalonSettings = () => {
  const { salon, updateSalon } = useAuth();
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [loadingVisibility, setLoadingVisibility] = useState(false);

  const handleStatusChange = async () => {
    if (!salon) return;
    setLoadingStatus(true);
    const newStatus = !salon.is_active;
    const { data: updatedSalon, error } = await supabase
      .from("salons")
      .update({ is_active: newStatus })
      .eq("id", salon.id)
      .select()
      .single();

    if (error) {
      showError(error.message);
    } else {
      showSuccess(`Établissement ${newStatus ? 'rouvert' : 'fermé'}.`);
      if (updatedSalon) {
        updateSalon(updatedSalon);
      }
    }
    setLoadingStatus(false);
  };

  const handleVisibilityChange = async () => {
    if (!salon) return;
    setLoadingVisibility(true);
    const newVisibility = !salon.is_public;
    const { data: updatedSalon, error } = await supabase
      .from("salons")
      .update({ is_public: newVisibility })
      .eq("id", salon.id)
      .select()
      .single();

    if (error) {
      showError(error.message);
    } else {
      showSuccess(`Visibilité changée en : ${newVisibility ? 'Public' : 'Privé'}.`);
      if (updatedSalon) {
        updateSalon(updatedSalon);
      }
    }
    setLoadingVisibility(false);
  };

  return (
    <Card className="border-destructive">
      <CardHeader>
        <CardTitle>Zone de danger</CardTitle>
        <CardDescription>Ces actions peuvent avoir un impact majeur. Soyez prudent.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 border rounded-md">
          <div>
            <h3 className="font-bold">Visibilité du salon</h3>
            <p className="text-sm text-gray-500">
              Actuellement : 
              <span className={`font-semibold ${salon?.is_public ? "text-green-600" : "text-orange-600"}`}>
                {salon?.is_public ? " Public" : " Privé"}
              </span>
            </p>
          </div>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant={salon?.is_public ? "secondary" : "default"} className="mt-2 sm:mt-0">
                {salon?.is_public ? "Rendre Privé" : "Rendre Public"}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Changer la visibilité ?</AlertDialogTitle>
                <AlertDialogDescription>
                  Un salon <span className="font-bold">privé</span> n'apparaît pas dans la liste publique mais reste accessible via son lien direct.
                  Un salon <span className="font-bold">public</span> est visible par tous les clients.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Annuler</AlertDialogCancel>
                <AlertDialogAction onClick={handleVisibilityChange} disabled={loadingVisibility}>
                  {loadingVisibility ? <Loader2 className="animate-spin" /> : "Confirmer"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 border rounded-md">
          <div>
            <h3 className="font-bold">Statut de l'établissement</h3>
            <p className="text-sm text-gray-500">
              Actuellement : 
              <span className={`font-semibold ${salon?.is_active ? "text-green-600" : "text-red-600"}`}>
                {salon?.is_active ? " Ouvert" : " Fermé"}
              </span>
            </p>
          </div>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant={salon?.is_active ? "destructive" : "default"} className="mt-2 sm:mt-0">
                {salon?.is_active ? "Fermer" : "Rouvrir"} l'établissement
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Êtes-vous absolument sûr(e) ?</AlertDialogTitle>
                <AlertDialogDescription>
                  Cette action va {salon?.is_active ? "fermer" : "rouvrir"} votre établissement. Les clients ne pourront {salon?.is_active ? "plus" : ""} prendre de rendez-vous.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Annuler</AlertDialogCancel>
                <AlertDialogAction onClick={handleStatusChange} disabled={loadingStatus}>
                  {loadingStatus ? <Loader2 className="animate-spin" /> : "Confirmer"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  );
};