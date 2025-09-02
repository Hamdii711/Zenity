import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { MoreHorizontal, Ban, CheckCircle2, Eye, LogIn, Globe, Lock, Star, Info } from "lucide-react";
import { showError, showSuccess, showLoading, dismissToast } from "@/utils/toast";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Link } from "react-router-dom";
import { AdminSalonDetailsDialog } from "./AdminSalonDetailsDialog";
import { SalonBadge } from "../SalonBadge";

export type SalonData = {
  id: string;
  name: string;
  city: string | null;
  is_active: boolean;
  is_public: boolean;
  created_at: string;
  user_id: string;
  owner_name: string;
  owner_email: string;
  badge: string | null;
};

type SalonsTabProps = {
  salons: SalonData[];
  onSalonUpdate: () => void;
};

export const SalonsTab = ({ salons, onSalonUpdate }: SalonsTabProps) => {
  const [isAlertOpen, setAlertOpen] = useState(false);
  const [selectedSalon, setSelectedSalon] = useState<SalonData | null>(null);
  const [detailsSalon, setDetailsSalon] = useState<SalonData | null>(null);
  const [actionType, setActionType] = useState<"activate" | "deactivate" | "makePublic" | "makePrivate">("activate");

  const handleActionClick = (salon: SalonData, action: typeof actionType) => {
    setSelectedSalon(salon);
    setActionType(action);
    setAlertOpen(true);
  };

  const handleBadgeUpdate = async (salon: SalonData, badge: string | null) => {
    const { error } = await supabase.rpc('admin_update_salon_badge', { p_salon_id: salon.id, p_badge_text: badge });
    if (error) {
      showError(error.message);
    } else {
      showSuccess("Badge du salon mis à jour.");
      onSalonUpdate();
    }
  };

  const handleImpersonate = async (user: { id: string, name: string }) => {
    const toastId = showLoading("Démarrage de l'impersonation...");
    try {
      const { data: currentSession } = await supabase.auth.getSession();
      localStorage.setItem('admin-original-session', JSON.stringify(currentSession.session));
      const { data, error } = await supabase.functions.invoke('impersonate-user', { body: { user_id: user.id } });
      if (error || (data && data.error)) throw new Error(error?.message || data.error);
      await supabase.auth.setSession(data);
      dismissToast(toastId);
      showSuccess(`Vous naviguez maintenant en tant que ${user.name}.`);
      window.location.href = '/';
    } catch (error: any) {
      dismissToast(toastId);
      showError(error.message);
      localStorage.removeItem('admin-original-session');
    }
  };

  const handleConfirmAction = async () => {
    if (!selectedSalon) return;

    let rpcName: string | null = null;
    let params: any = {};
    let successMessage = "";

    switch (actionType) {
      case "activate":
      case "deactivate":
        rpcName = 'admin_update_salon_active_status';
        params = { p_salon_id: selectedSalon.id, p_is_active: actionType === "activate" };
        successMessage = `Salon ${actionType === "activate" ? 'activé' : 'désactivé'}.`;
        break;
      case "makePublic":
      case "makePrivate":
        rpcName = 'admin_update_salon_public_status';
        params = { p_salon_id: selectedSalon.id, p_is_public: actionType === "makePublic" };
        successMessage = `Salon rendu ${actionType === "makePublic" ? 'public' : 'privé'}.`;
        break;
    }

    if (rpcName) {
      const { error } = await supabase.rpc(rpcName, params);
      if (error) {
        showError(error.message);
      } else {
        showSuccess(successMessage);
        onSalonUpdate();
      }
    }
    setAlertOpen(false);
    setSelectedSalon(null);
  };

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Salon</TableHead>
            <TableHead>Propriétaire</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead>Créé le</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {salons.map((salon) => (
            <TableRow key={salon.id}>
              <TableCell>
                <div className="font-medium flex items-center gap-2">
                  {salon.name}
                  <SalonBadge badge={salon.badge} />
                </div>
                <div className="text-sm text-muted-foreground">{salon.city || 'Ville non spécifiée'}</div>
              </TableCell>
              <TableCell>
                <div className="font-medium">{salon.owner_name}</div>
                <div className="text-sm text-muted-foreground">{salon.owner_email}</div>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  {salon.is_active ? <Badge variant="secondary">Actif</Badge> : <Badge variant="destructive">Inactif</Badge>}
                  {salon.is_public ? <Badge variant="outline">Public</Badge> : <Badge variant="outline">Privé</Badge>}
                </div>
              </TableCell>
              <TableCell>{format(new Date(salon.created_at), "d MMM yyyy", { locale: fr })}</TableCell>
              <TableCell className="text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                    <DropdownMenuItem onClick={() => setDetailsSalon(salon)}><Info className="mr-2 h-4 w-4" />Voir les détails</DropdownMenuItem>
                    <DropdownMenuItem asChild><Link to={`/salon/${salon.id}`} target="_blank"><Eye className="mr-2 h-4 w-4" />Voir la page</Link></DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleImpersonate({ id: salon.user_id, name: salon.owner_name })}><LogIn className="mr-2 h-4 w-4" />Se connecter en tant que</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel>Badges</DropdownMenuLabel>
                    <DropdownMenuItem onClick={() => handleBadgeUpdate(salon, "Vérifié")}><Star className="mr-2 h-4 w-4" />Marquer "Vérifié"</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleBadgeUpdate(salon, "Recommandé")}><Star className="mr-2 h-4 w-4" />Marquer "Recommandé"</DropdownMenuItem>
                    {salon.badge && <DropdownMenuItem onClick={() => handleBadgeUpdate(salon, null)}>Retirer le badge</DropdownMenuItem>}
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel>Statut</DropdownMenuLabel>
                    {salon.is_active ? 
                      <DropdownMenuItem onClick={() => handleActionClick(salon, "deactivate")}><Ban className="mr-2 h-4 w-4" />Désactiver le salon</DropdownMenuItem> :
                      <DropdownMenuItem onClick={() => handleActionClick(salon, "activate")}><CheckCircle2 className="mr-2 h-4 w-4" />Activer le salon</DropdownMenuItem>
                    }
                    {salon.is_public ?
                      <DropdownMenuItem onClick={() => handleActionClick(salon, "makePrivate")}><Lock className="mr-2 h-4 w-4" />Rendre privé</DropdownMenuItem> :
                      <DropdownMenuItem onClick={() => handleActionClick(salon, "makePublic")}><Globe className="mr-2 h-4 w-4" />Rendre public</DropdownMenuItem>
                    }
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <AlertDialog open={isAlertOpen} onOpenChange={setAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Êtes-vous sûr(e) ?</AlertDialogTitle>
            <AlertDialogDescription>Cette action va modifier le statut du salon "{selectedSalon?.name}".</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmAction}>Confirmer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AdminSalonDetailsDialog
        salon={detailsSalon}
        open={!!detailsSalon}
        onOpenChange={(isOpen) => !isOpen && setDetailsSalon(null)}
      />
    </>
  );
};