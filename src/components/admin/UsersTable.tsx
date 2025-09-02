import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { MoreHorizontal, Trash2, Ban, CheckCircle2, Shield, User, LogIn } from "lucide-react";
import { showError, showSuccess, showLoading, dismissToast } from "@/utils/toast";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { UserData } from "@/pages/admin/Dashboard";
import { useAuth } from "@/context/AuthContext";

type AdminUsersTableProps = {
  users: UserData[];
  onUserUpdate: () => void;
};

export const AdminUsersTable = ({ users, onUserUpdate }: AdminUsersTableProps) => {
  const { user: currentUser } = useAuth();
  const [isAlertOpen, setAlertOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserData | null>(null);
  const [actionType, setActionType] = useState<"blockProfile" | "unblockProfile" | "blockSalon" | "unblockSalon" | "delete" | "promoteAdmin" | "demoteClient">("delete");

  const handleActionClick = (user: UserData, action: typeof actionType) => {
    setSelectedUser(user);
    setActionType(action);
    setAlertOpen(true);
  };

  const handleImpersonate = async (user: UserData) => {
    const toastId = showLoading("Démarrage de l'impersonation...");
    let originalSessionStored = false;
    try {
      const { data: currentSession, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !currentSession.session) {
        throw new Error("Impossible de sauvegarder la session admin.");
      }

      localStorage.setItem('admin-original-session', JSON.stringify(currentSession.session));
      originalSessionStored = true;

      const { data, error: functionError } = await supabase.functions.invoke('impersonate-user', {
        body: { user_id: user.id },
      });

      if (functionError) {
        const errorMessage = functionError.context?.error?.message || functionError.message;
        throw new Error(errorMessage || "L'opération a échoué.");
      }
      
      if (!data || !data.access_token || !data.refresh_token) {
        if (data && data.error) {
            throw new Error(data.error);
        }
        throw new Error("Réponse invalide du serveur d'impersonation. La fonction n'a pas retourné de session valide.");
      }

      const { access_token, refresh_token } = data;
      const { error: setSessionError } = await supabase.auth.setSession({ access_token, refresh_token });
      if (setSessionError) {
        throw new Error("Impossible de changer de session : " + setSessionError.message);
      }

      dismissToast(toastId);
      showSuccess(`Vous naviguez maintenant en tant que ${user.full_name}.`);
      window.location.href = '/';

    } catch (error: any) {
      dismissToast(toastId);
      showError(error.message);
      if (originalSessionStored) {
        localStorage.removeItem('admin-original-session');
      }
    }
  };

  const handleConfirmAction = async () => {
    if (!selectedUser) return;

    let error = null;
    let successMessage = "";

    switch (actionType) {
      case "blockProfile":
      case "unblockProfile":
        const { error: profileError } = await supabase.rpc('admin_update_user_active_status', { p_user_id: selectedUser.id, p_is_active: actionType === "unblockProfile" });
        error = profileError;
        successMessage = `Profil ${actionType === "blockProfile" ? 'bloqué' : 'débloqué'}.`;
        break;
      
      case "blockSalon":
      case "unblockSalon":
        if (!selectedUser.salon_id) return;
        const { error: salonError } = await supabase.rpc('admin_update_salon_active_status', { p_salon_id: selectedUser.salon_id, p_is_active: actionType === "unblockSalon" });
        error = salonError;
        successMessage = `Salon ${actionType === "blockSalon" ? 'désactivé' : 'activé'}.`;
        break;

      case "promoteAdmin":
        const { error: promoteError } = await supabase.rpc('set_user_role', { p_user_id: selectedUser.id, p_new_role: 'admin' });
        error = promoteError;
        successMessage = `${selectedUser.full_name} est maintenant administrateur.`;
        break;

      case "demoteClient":
        const { error: demoteError } = await supabase.rpc('set_user_role', { p_user_id: selectedUser.id, p_new_role: 'client' });
        error = demoteError;
        successMessage = `${selectedUser.full_name} est maintenant un client.`;
        break;

      case "delete":
        showError("La suppression n'est pas implémentée. Veuillez bloquer l'utilisateur à la place.");
        break;
    }

    if (error) {
      showError(error.message);
    } else if (successMessage) {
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

  const getAlertDescription = () => {
    switch (actionType) {
      case 'promoteAdmin': return `L'utilisateur ${selectedUser?.full_name} aura un accès complet au panneau d'administration.`;
      case 'demoteClient': return `L'utilisateur ${selectedUser?.full_name} perdra son accès au panneau d'administration.`;
      case 'blockProfile': return `L'utilisateur ${selectedUser?.full_name} ne pourra plus se connecter à son compte.`;
      case 'unblockProfile': return `L'utilisateur ${selectedUser?.full_name} pourra de nouveau se connecter à son compte.`;
      default: return "Cette action va modifier le statut de l'utilisateur/salon.";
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
                {user.role === 'salon' && user.salon_id && (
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
                    <Button variant="ghost" className="h-8 w-8 p-0" disabled={user.id === currentUser?.id}><MoreHorizontal className="h-4 w-4" /></Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                    <DropdownMenuItem onClick={() => handleImpersonate(user)}><LogIn className="mr-2 h-4 w-4" />Se connecter en tant que</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    {user.role !== 'admin' ?
                      <DropdownMenuItem onClick={() => handleActionClick(user, "promoteAdmin")}><Shield className="mr-2 h-4 w-4" />Promouvoir en Admin</DropdownMenuItem> :
                      <DropdownMenuItem onClick={() => handleActionClick(user, "demoteClient")}><User className="mr-2 h-4 w-4" />Rétrograder en Client</DropdownMenuItem>
                    }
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
            <AlertDialogDescription>{getAlertDescription()}</AlertDialogDescription>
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