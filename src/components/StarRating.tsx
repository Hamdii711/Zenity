import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

type StarRatingProps = {
  rating: number;
  maxRating?: number;
  size?: "sm" | "md" | "lg";
  readonly?: boolean;
  onRatingChange?: (rating: number) => void;
  className?: string;
};

export const StarRating = ({ 
  rating, 
  maxRating = 5, 
  size = "md", 
  readonly = true,
  onRatingChange,
  className 
}: StarRatingProps) => {
  const sizeClasses = {
    sm: "h-3 w-3",
    md: "h-4 w-4",
    lg: "h-5 w-5"
  };

  return (
    <div className={cn("flex items-center gap-1", className)}>
      {Array.from({ length: maxRating }, (_, i) => (
        <Star
          key={i}
          onClick={() => !readonly && onRatingChange?.(i + 1)}
          className={cn(
            sizeClasses[size],
            !readonly && "cursor-pointer",
            i < rating
              ? "fill-yellow-400 text-yellow-400"
              : "text-gray-300"
          )}
        />
      ))}
    </div>
  );
};