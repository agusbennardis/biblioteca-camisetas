const SUPABASE_URL = 'https://apljotqzaasqffckzeva.supabase.co';

const SUPABASE_KEY = 'sb_publishable_0TpoNJp9coMD7S8yDZ5sTg_ud3cRftQ';

window.supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);
