import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Link } from "react-router-dom";

type BookingPromptDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export const BookingPromptDialog = ({ open, onOpenChange }: BookingPromptDialogProps) => {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Connectez-vous pour réserver</AlertDialogTitle>
          <AlertDialogDescription>
            Vous devez avoir un compte client pour pouvoir réserver une prestation. Créez un compte ou connectez-vous pour continuer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Annuler</AlertDialogCancel>
          <AlertDialogAction asChild>
            <Link to="/login/client">Se connecter / S'inscrire</Link>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};