REVOKE EXECUTE ON FUNCTION public.criar_perfil_apos_registo() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.registar_pontos(uuid, integer, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.pontuar_reporte_incidente() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.actualizar_contadores_voto() FROM PUBLIC, anon, authenticated;