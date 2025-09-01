import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { user_id: targetUserId } = await req.json();
    if (!targetUserId) {
      throw new Error("L'ID de l'utilisateur est manquant.");
    }

    // 1. Create a client to verify the caller's (admin's) rights
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error("En-tête d'autorisation manquant.");
    }
    
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user: adminUser } } = await supabaseClient.auth.getUser();
    if (!adminUser) {
      return new Response(JSON.stringify({ error: "Authentification de l'admin échouée." }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // 2. Verify if the caller is an admin
    const { data: isAdmin, error: isAdminError } = await supabaseClient.rpc('is_admin');
    if (isAdminError || !isAdmin) {
      return new Response(JSON.stringify({ error: "Permission refusée." }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // 3. Create an admin client with service role rights
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { data: targetUserData, error: targetUserError } = await supabaseAdmin.auth.admin.getUserById(targetUserId);
    if (targetUserError || !targetUserData.user) {
        throw new Error("Utilisateur cible non trouvé.");
    }
    const targetUserEmail = targetUserData.user.email;
    if (!targetUserEmail) {
        throw new Error("L'utilisateur cible n'a pas d'email.");
    }

    // 4. Generate a magic link to get a one-time token
    const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
      type: 'magiclink',
      email: targetUserEmail,
    });
    if (linkError || !linkData.properties.email_otp) {
      throw new Error("Impossible de générer le token d'impersonation.");
    }
    const token = linkData.properties.email_otp;

    // 5. Use the token to get a session for the target user
    const { data: sessionData, error: otpError } = await supabaseAdmin.auth.verifyOtp({
        email: targetUserEmail,
        token: token,
        type: 'magiclink'
    });

    if (otpError) {
        throw new Error(`Erreur de vérification du token: ${otpError.message}`);
    }
    if (!sessionData.session) {
        throw new Error("La vérification du token a échoué, session non créée.");
    }

    // 6. Log the action in the audit log
    await supabaseAdmin.rpc('log_admin_action', {
      p_actor_id: adminUser.id,
      p_action: 'user.impersonated',
      p_target_id: targetUserId,
      p_target_type: 'profile'
    });

    // 7. Return the new session
    return new Response(JSON.stringify(sessionData.session), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});