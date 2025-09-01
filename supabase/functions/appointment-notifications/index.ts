import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

// --- CONFIGURATION REQUISE ---
// Remplacez cette adresse par l'e-mail que vous avez vérifié dans votre compte Resend.
// Exemple : "Zenity <noreply@votre-domaine.com>"
const RESEND_FROM_EMAIL = "Zenity <onboarding@resend.dev>";
// --------------------------

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

async function sendEmail(to: string, subject: string, html: string) {
  if (!RESEND_API_KEY) {
    console.error("Resend API key is not configured.");
    return;
  }
  
  console.log(`Sending email to: ${to} with subject: ${subject}`);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${RESEND_API_KEY}`,
    },
    body: JSON.stringify({
      from: RESEND_FROM_EMAIL,
      to: to,
      subject: subject,
      html: html,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    console.error(`Failed to send email to ${to}: ${response.status} ${response.statusText}`, errorBody);
  } else {
    console.log(`Email sent successfully to ${to}`);
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { record, old_record, type } = await req.json();
    if (!record) throw new Error("Record not found in payload");

    // --- Fetch all necessary data robustly ---

    // 1. Get client user info from auth
    const { data: clientUser, error: clientUserError } = await supabaseAdmin.auth.admin.getUserById(record.client_id);
    if (clientUserError || !clientUser) throw new Error(`Could not fetch client user ${record.client_id}`);
    const clientEmail = clientUser.user.email;

    // 2. Get client profile (full_name) from public profiles, with a fallback
    const { data: clientProfile } = await supabaseAdmin
      .from('profiles')
      .select('full_name')
      .eq('id', record.client_id)
      .single();
    const clientFullName = clientProfile?.full_name || clientEmail; // Fallback to email if no profile/name

    // 3. Get other related data for the appointment
    const { data: relatedData, error: relatedError } = await supabaseAdmin
      .from('appointments')
      .select(`
        salon:salons(name, user_id),
        service:services(name),
        staff:staff_members(name)
      `)
      .eq('id', record.id)
      .single();
    if (relatedError || !relatedData) throw new Error(`Could not fetch related data for appointment ${record.id}`);
    
    const { salon, service, staff } = relatedData;

    // 4. Get salon owner email for notifications
    const { data: ownerUser, error: ownerUserError } = await supabaseAdmin.auth.admin.getUserById(salon.user_id);
    const salonOwnerEmail = ownerUser?.user?.email;

    if (!clientEmail) {
      console.warn(`No email found for client ${record.client_id}`);
      return new Response(JSON.stringify({ message: "Client email not found." }), { headers: { ...corsHeaders, "Content-Type": "application/json" }});
    }

    // --- Determine which email to send ---
    let emailSubject = "";
    let emailHtmlBody = "";
    const appointmentTime = new Date(record.appointment_time).toLocaleString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });

    if (type === 'INSERT' && record.status === 'confirmed') {
      emailSubject = `Confirmation de votre rendez-vous chez ${salon.name}`;
      emailHtmlBody = `<p>Bonjour ${clientFullName},</p><p>Votre rendez-vous pour <strong>${service.name}</strong> chez <strong>${salon.name}</strong> est confirmé pour le ${appointmentTime} avec ${staff.name}.</p><p>Nous avons hâte de vous voir !</p>`;
    } else if (type === 'UPDATE') {
      if (record.status !== old_record.status) {
        if (record.status === 'cancelled') {
          emailSubject = `Annulation de votre rendez-vous`;
          emailHtmlBody = `<p>Bonjour ${clientFullName},</p><p>Nous vous confirmons l'annulation de votre rendez-vous pour <strong>${service.name}</strong> qui était prévu le ${appointmentTime}.</p><p>Nous espérons vous revoir bientôt.</p>`;
          if (salonOwnerEmail) {
            await sendEmail(salonOwnerEmail, `Annulation de RDV : ${clientFullName}`, `<p>Le rendez-vous pour ${service.name} avec ${clientFullName} le ${appointmentTime} a été annulé par le client.</p>`);
          }
        } else if (record.status === 'cancelled_by_salon') {
          emailSubject = `Information concernant votre rendez-vous`;
          emailHtmlBody = `<p>Bonjour ${clientFullName},</p><p>Nous sommes au regret de vous informer que votre rendez-vous pour <strong>${service.name}</strong> prévu le ${appointmentTime} a dû être annulé par le salon.</p><p>N'hésitez pas à nous contacter ou à reprendre rendez-vous en ligne.</p>`;
        }
      } else if (record.appointment_time !== old_record.appointment_time) {
        const oldTime = new Date(old_record.appointment_time).toLocaleString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        emailSubject = `Modification de votre rendez-vous`;
        emailHtmlBody = `<p>Bonjour ${clientFullName},</p><p>Votre rendez-vous pour <strong>${service.name}</strong> a été déplacé.</p><p><strong>Ancien créneau :</strong> ${oldTime}</p><p><strong>Nouveau créneau :</strong> ${appointmentTime}</p>`;
      }
    }

    if (emailHtmlBody) {
      await sendEmail(clientEmail, emailSubject, emailHtmlBody);
    }

    return new Response(JSON.stringify({ message: "Notification processed." }), { headers: { ...corsHeaders, "Content-Type": "application/json" }});
  } catch (error) {
    console.error("Error processing notification:", error);
    return new Response(JSON.stringify({ error: error.message }), { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 });
  }
});