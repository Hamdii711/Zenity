import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { Loader2, Copy, Check } from "lucide-react";

export const SalonSettings = () => {
  const { salon, updateSalon } = useAuth();
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [loadingVisibility, setLoadingVisibility] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!salon) return null;

  const publicUrl = `${window.location.origin}/salon/${salon.id}`;

  const handleCopy = () => {
    // Utilise l'API moderne si disponible (contexte sécurisé)
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(publicUrl).then(() => {
        showSuccess("Lien copié dans le presse-papiers !");
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }).catch(() => {
        showError("Impossible de copier le lien.");
      });
    } else {
      // Méthode de secours pour les contextes non sécurisés (HTTP, iframes)
      const textArea = document.createElement("textarea");
      textArea.value = publicUrl;
      textArea.style.position = "absolute";
      textArea.style.left = "-9999px";
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand('copy');
        showSuccess("Lien copié dans le presse-papiers !");
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (err) {
        showError("Impossible de copier le lien.");
      } finally {
        document.body.removeChild(textArea);
      }
    }
  };

  const handleStatusChange = async () => {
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
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Lien Public de votre Salon</CardTitle>
          <CardDescription>Partagez ce lien pour permettre aux clients de voir votre page et de réserver.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2">
            <Input readOnly value={publicUrl} />
            <Button variant="outline" size="icon" onClick={handleCopy}>
              {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Actuellement, votre salon est{' '}
            <span className="font-semibold">{salon.is_public ? "public et visible par tous." : "privé. Seules les personnes avec ce lien peuvent le voir."}</span>
          </p>
        </CardContent>
      </Card>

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
                <span className={`font-semibold ${salon.is_public ? "text-green-600" : "text-orange-600"}`}>
                  {salon.is_public ? " Public" : " Privé"}
                </span>
              </p>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant={salon.is_public ? "secondary" : "default"} className="mt-2 sm:mt-0">
                  {salon.is_public ? "Rendre Privé" : "Rendre Public"}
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
                <span className={`font-semibold ${salon.is_active ? "text-green-600" : "text-red-600"}`}>
                  {salon.is_active ? " Ouvert" : " Fermé"}
                </span>
              </p>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant={salon.is_active ? "destructive" : "default"} className="mt-2 sm:mt-0">
                  {salon.is_active ? "Fermer" : "Rouvrir"} l'établissement
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Êtes-vous absolument sûr(e) ?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Cette action va {salon.is_active ? "fermer" : "rouvrir"} votre établissement. Les clients ne pourront {salon.is_active ? "plus" : ""} prendre de rendez-vous.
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
    </div>
  );
};