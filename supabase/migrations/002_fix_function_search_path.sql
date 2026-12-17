-- Fija el search_path de la función del trigger (aviso de seguridad 0011 de Supabase)
alter function public.enforce_max_five_wishes() set search_path = '';
