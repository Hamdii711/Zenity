import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Button } from "../ui/button";
import { showError, showSuccess } from "@/utils/toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "../ui/alert-dialog";
import { StarRating } from "../StarRating";
import { Link } from "react-router-dom";

type Report = {
  report_id: string;
  reason: string;
  report_created_at: string;
  review_id: string;
  review_rating: number;
  review_comment: string;
  reviewer_name: string;
  salon_id: string;
  salon_name: string;
};

export const ReportsTab = () => {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchReports = async () => {
    const { data, error } = await supabase.rpc('get_pending_review_reports');
    if (error) {
      showError("Erreur lors de la récupération des signalements.");
      console.error(error);
    } else {
      setReports(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleDismiss = async (reportId: string) => {
    const { error } = await supabase.from("review_reports").update({ status: 'dismissed' }).eq("id", reportId);
    if (error) {
      showError(error.message);
    } else {
      showSuccess("Signalement rejeté.");
      fetchReports();
    }
  };

  const handleDeleteReview = async (reviewId: string, reportId: string) => {
    const { error: deleteError } = await supabase.from("reviews").delete().eq("id", reviewId);
    if (deleteError) {
      showError(deleteError.message);
      return;
    }
    const { error: updateError } = await supabase.from("review_reports").update({ status: 'resolved' }).eq("id", reportId);
    if (updateError) {
      showError("Avis supprimé, mais impossible de mettre à jour le statut du signalement.");
    } else {
      showSuccess("Avis supprimé et signalement résolu.");
      fetchReports();
    }
  };

  if (loading) {
    return <Skeleton className="h-96 w-full" />;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Salon</TableHead>
          <TableHead>Avis signalé</TableHead>
          <TableHead>Raison du signalement</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {reports.length > 0 ? reports.map(report => (
          <TableRow key={report.report_id}>
            <TableCell>{format(new Date(report.report_created_at), "d MMM yyyy", { locale: fr })}</TableCell>
            <TableCell>
              <Button variant="link" asChild className="p-0 h-auto"><Link to={`/salon/${report.salon_id}`} target="_blank">{report.salon_name}</Link></Button>
            </TableCell>
            <TableCell>
              <StarRating rating={report.review_rating} size="sm" />
              <p className="text-xs text-muted-foreground mt-1 italic">"{report.review_comment || 'Aucun commentaire'}"</p>
              <p className="text-xs mt-1">par {report.reviewer_name}</p>
            </TableCell>
            <TableCell className="max-w-xs whitespace-pre-wrap">{report.reason}</TableCell>
            <TableCell className="text-right space-x-2">
              <Button variant="secondary" size="sm" onClick={() => handleDismiss(report.report_id)}>Rejeter</Button>
              <AlertDialog>
                <AlertDialogTrigger asChild><Button variant="destructive" size="sm">Supprimer l'avis</Button></AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Supprimer cet avis ?</AlertDialogTitle>
                    <AlertDialogDescription>Cette action est irréversible et supprimera définitivement l'avis de la plateforme.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Annuler</AlertDialogCancel>
                    <AlertDialogAction onClick={() => handleDeleteReview(report.review_id, report.report_id)}>Confirmer</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </TableCell>
          </TableRow>
        )) : (
          <TableRow>
            <TableCell colSpan={5} className="h-24 text-center">Aucun signalement en attente.</TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
};