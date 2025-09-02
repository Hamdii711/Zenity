import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { Check, Star } from "lucide-react";

type SalonBadgeProps = {
  badge: string | null;
  className?: string;
};

export const SalonBadge = ({ badge, className }: SalonBadgeProps) => {
  if (!badge) return null;

  let icon = null;
  let tooltipText = "";
  let badgeClassName = "";

  if (badge === "Vérifié") {
    icon = <Check className="h-3.5 w-3.5" />;
    tooltipText = "Salon Vérifié";
    badgeClassName = "bg-blue-500 hover:bg-blue-600 text-white";
  } else if (badge === "Recommandé") {
    icon = <Star className="h-3.5 w-3.5 fill-white" />;
    tooltipText = "Salon Recommandé";
    badgeClassName = "bg-amber-500 hover:bg-amber-600 text-white";
  } else {
    return null; // Ne rien afficher pour les autres types de badges
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className={className}>
          <Badge className={`p-1.5 rounded-full ${badgeClassName}`}>
            {icon}
          </Badge>
        </div>
      </TooltipTrigger>
      <TooltipContent>
        <p>{tooltipText}</p>
      </TooltipContent>
    </Tooltip>
  );
};