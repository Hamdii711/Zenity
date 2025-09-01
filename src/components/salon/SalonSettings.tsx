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
  const { salon } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleStatusChange = async () => {
    if (!salon) return;
    setLoading(true);
    const newStatus = !salon.is_active;
    const { error } = await supabase
      .from("salons")
      .update({ is_active: newStatus })
      .eq("id", salon.id);

    if (error) {
      showError(error.message);
    } else {
      showSuccess(`Établissement ${newStatus ? 'rouvert' : 'fermé'}.`);
      setTimeout(() => window.location.reload(), 1500);
    }
    setLoading(false);
  };

  return (
    <Card className="border-destructive">
      <CardHeader>
        <CardTitle>Zone de danger</CardTitle>
        <CardDescription>Ces actions peuvent avoir un impact majeur. Soyez prudent.</CardDescription>
      </CardHeader>
      <CardContent>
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
                <AlertDialogAction onClick={handleStatusChange} disabled={loading}>
                  {loading ? <Loader2 className="animate-spin" /> : "Confirmer"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  );
};