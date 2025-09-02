import { Badge } from "@/components/ui/badge";
import { Check, Star } from "lucide-react";

type SalonBadgeProps = {
  badge: string | null;
  className?: string;
};

export const SalonBadge = ({ badge, className }: SalonBadgeProps) => {
  if (!badge) return null;

  if (badge === "Vérifié") {
    return (
      <Badge className={`bg-blue-100 text-blue-800 hover:bg-blue-100 border-blue-200 font-semibold ${className}`}>
        <Check className="mr-1.5 h-3.5 w-3.5" />
        {badge}
      </Badge>
    );
  }

  if (badge === "Recommandé") {
    return (
      <Badge className={`bg-amber-100 text-amber-800 hover:bg-amber-100 border-amber-200 font-semibold ${className}`}>
        <Star className="mr-1.5 h-3.5 w-3.5" />
        {badge}
      </Badge>
    );
  }

  // Fallback pour d'autres badges
  return <Badge variant="secondary" className={className}>{badge}</Badge>;
};