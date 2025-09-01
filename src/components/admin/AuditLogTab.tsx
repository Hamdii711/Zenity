import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Badge } from "../ui/badge";

type AuditLog = {
  id: number;
  created_at: string;
  actor_email: string;
  action: string;
  details: {
    old_role?: string;
    new_role?: string;
  } | null;
};

export const AuditLogTab = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      const { data, error } = await supabase
        .from("audit_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      
      if (error) {
        console.error("Error fetching audit logs", error);
      } else {
        setLogs(data);
      }
      setLoading(false);
    };
    fetchLogs();
  }, []);

  const formatAction = (action: string, details: AuditLog['details']) => {
    switch (action) {
      case 'user.role_changed':
        return `Rôle changé de ${details?.old_role} à ${details?.new_role}`;
      case 'user.blocked':
        return <Badge variant="destructive">Utilisateur bloqué</Badge>;
      case 'user.unblocked':
        return <Badge variant="secondary">Utilisateur débloqué</Badge>;
      case 'salon.activated':
        return <Badge variant="secondary">Salon activé</Badge>;
      case 'salon.deactivated':
        return <Badge variant="destructive">Salon désactivé</Badge>;
      default:
        return action;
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
          <TableHead>Administrateur</TableHead>
          <TableHead>Action</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {logs.map(log => (
          <TableRow key={log.id}>
            <TableCell>{format(new Date(log.created_at), "d MMM yyyy, HH:mm:ss", { locale: fr })}</TableCell>
            <TableCell>{log.actor_email}</TableCell>
            <TableCell>{formatAction(log.action, log.details)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};