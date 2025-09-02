import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";

type WelcomePopupProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export const WelcomePopup = ({ open, onOpenChange }: WelcomePopupProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-primary" />
            Bienvenue sur Zenity !
          </DialogTitle>
          <DialogDescription>
            Votre nouvelle plateforme pour trouver et réserver des soins de beauté et de bien-être.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <p className="text-sm text-gray-600">
            Explorez nos salons partenaires, découvrez une large gamme de prestations et réservez votre prochain moment de détente en quelques clics.
          </p>
        </div>
        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>Commencer</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};