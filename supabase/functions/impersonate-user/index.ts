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

    // 1. Créer un client Supabase pour vérifier les droits de l'appelant (l'admin)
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

    // 2. Vérifier si l'appelant est bien un admin
    const { data: isAdmin, error: isAdminError } = await supabaseClient.rpc('is_admin');
    if (isAdminError || !isAdmin) {
      return new Response(JSON.stringify({ error: "Permission refusée." }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // 3. Créer un client admin avec les droits de service pour générer la session
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { data: targetUser, error: targetUserError } = await supabaseAdmin.auth.admin.getUserById(targetUserId);
    if (targetUserError || !targetUser) {
        throw new Error("Utilisateur cible non trouvé.");
    }

    // 4. Générer un lien magique pour obtenir les tokens de session
    const { data, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
      type: 'magiclink',
      email: targetUser.user.email!,
    });
    if (linkError) {
      throw linkError;
    }

    // 5. Enregistrer l'action dans le journal d'audit
    await supabaseAdmin.rpc('log_admin_action', {
      p_actor_id: adminUser.id,
      p_action: 'user.impersonated',
      p_target_id: targetUserId,
      p_target_type: 'profile'
    });

    // 6. Renvoyer les tokens de la nouvelle session
    return new Response(JSON.stringify(data.properties), {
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