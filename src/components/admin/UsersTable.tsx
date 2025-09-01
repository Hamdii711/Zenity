import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { MoreHorizontal, Trash2, Ban, CheckCircle2 } from "lucide-react";
import { showError, showSuccess } from "@/utils/toast";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { UserData } from "@/pages/admin/Dashboard";

type AdminUsersTableProps = {
  users: UserData[];
  onUserUpdate: () => void;
};

export const AdminUsersTable = ({ users, onUserUpdate }: AdminUsersTableProps) => {
  const [isAlertOpen, setAlertOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserData | null>(null);
  const [actionType, setActionType] = useState<"blockProfile" | "unblockProfile" | "blockSalon" | "unblockSalon" | "delete">("delete");

  const handleActionClick = (user: UserData, action: typeof actionType) => {
    setSelectedUser(user);
    setActionType(action);
    setAlertOpen(true);
  };

  const handleConfirmAction = async () => {
    if (!selectedUser) return;

    let error = null;
    let successMessage = "";

    switch (actionType) {
      case "blockProfile":
      case "unblockProfile":
        const newProfileStatus = actionType === "blockProfile";
        const { error: profileError } = await supabase.from("profiles").update({ is_active: !newProfileStatus }).eq("id", selectedUser.id);
        error = profileError;
        successMessage = `Profil ${newProfileStatus ? 'bloqué' : 'débloqué'}.`;
        break;
      
      case "blockSalon":
      case "unblockSalon":
        if (!selectedUser.salon_id) return;
        const newSalonStatus = actionType === "blockSalon";
        const { error: salonError } = await supabase.from("salons").update({ is_active: !newSalonStatus }).eq("id", selectedUser.salon_id);
        error = salonError;
        successMessage = `Salon ${newSalonStatus ? 'désactivé' : 'activé'}.`;
        break;

      case "delete":
        // Note: Deleting from auth.users requires service_role key, best done in an edge function.
        // For now, we'll just deactivate the profile as a safer alternative.
        showError("La suppression n'est pas implémentée. Veuillez bloquer l'utilisateur à la place.");
        break;
    }

    if (error) {
      showError(error.message);
    } else {
      showSuccess(successMessage);
      onUserUpdate();
    }
    setAlertOpen(false);
    setSelectedUser(null);
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin': return <Badge variant="destructive">Admin</Badge>;
      case 'salon': return <Badge variant="secondary">Salon</Badge>;
      default: return <Badge variant="outline">Client</Badge>;
    }
  };

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Utilisateur</TableHead>
            <TableHead>Rôle</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead>Inscrit le</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id}>
              <TableCell>
                <div className="font-medium">{user.full_name}</div>
                <div className="text-sm text-muted-foreground">{user.email}</div>
                {user.role === 'salon' && <div className="text-xs text-blue-600">{user.salon_name}</div>}
              </TableCell>
              <TableCell>{getRoleBadge(user.role)}</TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  {user.is_active ? <CheckCircle2 className="h-4 w-4 text-green-500" /> : <Ban className="h-4 w-4 text-red-500" />}
                  <span className="text-xs">{user.is_active ? 'Actif' : 'Bloqué'}</span>
                </div>
                {user.role === 'salon' && (
                  <div className="flex items-center gap-2 mt-1">
                    {user.salon_is_active ? <CheckCircle2 className="h-4 w-4 text-green-500" /> : <Ban className="h-4 w-4 text-red-500" />}
                    <span className="text-xs">Salon {user.salon_is_active ? 'Actif' : 'Inactif'}</span>
                  </div>
                )}
              </TableCell>
              <TableCell>{format(new Date(user.created_at), "d MMM yyyy", { locale: fr })}</TableCell>
              <TableCell className="text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="h-8 w-8 p-0"><MoreHorizontal className="h-4 w-4" /></Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {user.is_active ? 
                      <DropdownMenuItem onClick={() => handleActionClick(user, "blockProfile")}><Ban className="mr-2 h-4 w-4" />Bloquer le profil</DropdownMenuItem> :
                      <DropdownMenuItem onClick={() => handleActionClick(user, "unblockProfile")}><CheckCircle2 className="mr-2 h-4 w-4" />Débloquer le profil</DropdownMenuItem>
                    }
                    {user.role === 'salon' && user.salon_id && (
                      user.salon_is_active ?
                      <DropdownMenuItem onClick={() => handleActionClick(user, "blockSalon")}><Ban className="mr-2 h-4 w-4" />Désactiver le salon</DropdownMenuItem> :
                      <DropdownMenuItem onClick={() => handleActionClick(user, "unblockSalon")}><CheckCircle2 className="mr-2 h-4 w-4" />Activer le salon</DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-destructive" onClick={() => handleActionClick(user, "delete")}><Trash2 className="mr-2 h-4 w-4" />Supprimer (bientôt)</DropdownMenuItem>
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
            <AlertDialogDescription>
              Cette action va modifier le statut de l'utilisateur/salon.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmAction}>Confirmer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};