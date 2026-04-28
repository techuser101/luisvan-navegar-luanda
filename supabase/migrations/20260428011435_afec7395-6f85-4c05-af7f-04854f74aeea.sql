CREATE TABLE public.perfis (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT,
  telefone TEXT,
  avatar_url TEXT,
  pontos INTEGER NOT NULL DEFAULT 0,
  nivel TEXT NOT NULL DEFAULT 'Iniciante' CHECK (nivel IN ('Iniciante','Colaborador','Expert','Guardião')),
  criado_em TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.incidentes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  utilizador_id UUID NOT NULL REFERENCES public.perfis(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('engarrafamento','acidente','obras','buraco','alagamento','outro')),
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  descricao TEXT,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  confirmacoes INTEGER NOT NULL DEFAULT 0,
  negacoes INTEGER NOT NULL DEFAULT 0,
  expira_em TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '2 hours'),
  criado_em TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.votos_incidentes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incidente_id UUID NOT NULL REFERENCES public.incidentes(id) ON DELETE CASCADE,
  utilizador_id UUID NOT NULL REFERENCES public.perfis(id) ON DELETE CASCADE,
  tipo_voto TEXT NOT NULL CHECK (tipo_voto IN ('confirmar','negar')),
  criado_em TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(incidente_id, utilizador_id)
);

CREATE TABLE public.historico_pontos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  utilizador_id UUID NOT NULL REFERENCES public.perfis(id) ON DELETE CASCADE,
  pontos INTEGER NOT NULL,
  motivo TEXT NOT NULL,
  criado_em TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_incidentes_activos_expira ON public.incidentes (activo, expira_em DESC);
CREATE INDEX idx_incidentes_tipo ON public.incidentes (tipo);
CREATE INDEX idx_incidentes_utilizador ON public.incidentes (utilizador_id);
CREATE INDEX idx_votos_incidente ON public.votos_incidentes (incidente_id);
CREATE INDEX idx_historico_utilizador ON public.historico_pontos (utilizador_id, criado_em DESC);
CREATE INDEX idx_perfis_pontos ON public.perfis (pontos DESC);

CREATE OR REPLACE FUNCTION public.calcular_nivel_utilizador(_pontos integer)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT CASE
    WHEN _pontos >= 1000 THEN 'Guardião'
    WHEN _pontos >= 500 THEN 'Expert'
    WHEN _pontos >= 100 THEN 'Colaborador'
    ELSE 'Iniciante'
  END;
$$;

CREATE OR REPLACE FUNCTION public.criar_perfil_apos_registo()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.perfis (id, nome, telefone)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'nome', NEW.raw_user_meta_data->>'telefone')
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER ao_criar_utilizador
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.criar_perfil_apos_registo();

CREATE OR REPLACE FUNCTION public.actualizar_nivel_apos_pontos()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.nivel = public.calcular_nivel_utilizador(NEW.pontos);
  RETURN NEW;
END;
$$;

CREATE TRIGGER ao_actualizar_pontos_perfil
  BEFORE INSERT OR UPDATE OF pontos ON public.perfis
  FOR EACH ROW EXECUTE FUNCTION public.actualizar_nivel_apos_pontos();

CREATE OR REPLACE FUNCTION public.registar_pontos(_utilizador_id uuid, _pontos integer, _motivo text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.perfis
  SET pontos = GREATEST(0, pontos + _pontos)
  WHERE id = _utilizador_id;

  INSERT INTO public.historico_pontos (utilizador_id, pontos, motivo)
  VALUES (_utilizador_id, _pontos, _motivo);
END;
$$;

CREATE OR REPLACE FUNCTION public.pontuar_reporte_incidente()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.registar_pontos(NEW.utilizador_id, 10, 'Reportou incidente');
  RETURN NEW;
END;
$$;

CREATE TRIGGER ao_reportar_incidente
  AFTER INSERT ON public.incidentes
  FOR EACH ROW EXECUTE FUNCTION public.pontuar_reporte_incidente();

CREATE OR REPLACE FUNCTION public.actualizar_contadores_voto()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _autor_id uuid;
  _confirmacoes integer;
  _negacoes integer;
BEGIN
  UPDATE public.incidentes
  SET
    confirmacoes = (
      SELECT COUNT(*)::integer FROM public.votos_incidentes
      WHERE incidente_id = NEW.incidente_id AND tipo_voto = 'confirmar'
    ),
    negacoes = (
      SELECT COUNT(*)::integer FROM public.votos_incidentes
      WHERE incidente_id = NEW.incidente_id AND tipo_voto = 'negar'
    )
  WHERE id = NEW.incidente_id
  RETURNING utilizador_id, confirmacoes, negacoes INTO _autor_id, _confirmacoes, _negacoes;

  PERFORM public.registar_pontos(NEW.utilizador_id, 2, 'Votou num incidente');

  IF NEW.tipo_voto = 'confirmar' AND _confirmacoes = 3 THEN
    PERFORM public.registar_pontos(_autor_id, 5, 'Incidente confirmado pela comunidade');
  END IF;

  IF NEW.tipo_voto = 'negar' AND _negacoes = 5 THEN
    PERFORM public.registar_pontos(_autor_id, -5, 'Incidente negado pela comunidade');
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER ao_votar_incidente
  AFTER INSERT ON public.votos_incidentes
  FOR EACH ROW EXECUTE FUNCTION public.actualizar_contadores_voto();

ALTER TABLE public.perfis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incidentes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.votos_incidentes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.historico_pontos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Utilizador vê o próprio perfil"
  ON public.perfis FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Utilizador actualiza o próprio perfil"
  ON public.perfis FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Perfis são públicos para leitura do ranking"
  ON public.perfis FOR SELECT
  USING (TRUE);

CREATE POLICY "Incidentes activos são públicos"
  ON public.incidentes FOR SELECT
  USING (activo = TRUE AND expira_em > NOW());

CREATE POLICY "Utilizador autenticado reporta incidente"
  ON public.incidentes FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = utilizador_id);

CREATE POLICY "Utilizador desactiva o seu incidente"
  ON public.incidentes FOR UPDATE
  TO authenticated
  USING (auth.uid() = utilizador_id)
  WITH CHECK (auth.uid() = utilizador_id);

CREATE POLICY "Votos são públicos"
  ON public.votos_incidentes FOR SELECT
  USING (TRUE);

CREATE POLICY "Utilizador vota uma vez por incidente"
  ON public.votos_incidentes FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = utilizador_id);

CREATE POLICY "Utilizador vê o próprio histórico"
  ON public.historico_pontos FOR SELECT
  TO authenticated
  USING (auth.uid() = utilizador_id);

ALTER PUBLICATION supabase_realtime ADD TABLE public.incidentes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.votos_incidentes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.perfis;