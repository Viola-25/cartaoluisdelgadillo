-- Migration 001: Criação das tabelas, índices, RLS e buckets de Storage
-- Projeto: Cartão de Visita Digital — Dr. Luis Fernando Delgadillo Trigo

-- 1. Identidade e configurações globais do cartão (linha única: id = 1)
CREATE TABLE IF NOT EXISTS public.identidade (
    id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    nome text NOT NULL DEFAULT '',
    mostrar_nome boolean NOT NULL DEFAULT true,
    foto_url text NOT NULL DEFAULT '',
    mostrar_foto boolean NOT NULL DEFAULT true,
    capa_url text NOT NULL DEFAULT '',
    mostrar_capa boolean NOT NULL DEFAULT false,
    especialidade_pt text NOT NULL DEFAULT '',
    especialidade_es text NOT NULL DEFAULT '',
    mostrar_especialidade boolean NOT NULL DEFAULT true,
    bio_pt text NOT NULL DEFAULT '',
    bio_es text NOT NULL DEFAULT '',
    mostrar_bio boolean NOT NULL DEFAULT false,
    cor_primaria text NOT NULL DEFAULT '#2c5aa0',
    cor_secundaria text NOT NULL DEFAULT '#4a90e2',
    cor_fundo text NOT NULL DEFAULT '#f5f7fa',
    cor_texto text NOT NULL DEFAULT '#2c3e50',
    endereco_pt text NOT NULL DEFAULT '',
    endereco_es text NOT NULL DEFAULT '',
    mapa_url text NOT NULL DEFAULT '',
    mostrar_localizacao boolean NOT NULL DEFAULT false,
    mostrar_salvar_contato boolean NOT NULL DEFAULT true,
    mostrar_qrcode boolean NOT NULL DEFAULT true,
    mostrar_compartilhar boolean NOT NULL DEFAULT true,
    rodape_pt text NOT NULL DEFAULT 'Todos os direitos reservados.',
    rodape_es text NOT NULL DEFAULT 'Todos los derechos reservados.',
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Resumo profissional (parágrafos)
CREATE TABLE IF NOT EXISTS public.resumo_paragrafos (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ordem integer NOT NULL DEFAULT 0,
    pt text NOT NULL,
    es text NOT NULL DEFAULT '',
    visivel boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Contatos
CREATE TABLE IF NOT EXISTS public.contatos (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ordem integer NOT NULL DEFAULT 0,
    tipo text NOT NULL DEFAULT 'site',
    icone text NOT NULL DEFAULT '',
    rotulo_pt text NOT NULL,
    rotulo_es text NOT NULL DEFAULT '',
    valor_pt text NOT NULL,
    valor_es text NOT NULL DEFAULT '',
    link text NOT NULL DEFAULT '',
    visivel boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Formação acadêmica
CREATE TABLE IF NOT EXISTS public.formacao (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ordem integer NOT NULL DEFAULT 0,
    ano text NOT NULL DEFAULT '',
    curso_pt text NOT NULL,
    curso_es text NOT NULL DEFAULT '',
    instituicao text NOT NULL DEFAULT '',
    visivel boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Experiências profissionais
CREATE TABLE IF NOT EXISTS public.experiencias (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ordem integer NOT NULL DEFAULT 0,
    cargo_pt text NOT NULL,
    cargo_es text NOT NULL DEFAULT '',
    instituicao text NOT NULL DEFAULT '',
    situacao_pt text NOT NULL DEFAULT '',
    situacao_es text NOT NULL DEFAULT '',
    visivel boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Links adicionais (tipo e ícone livres)
CREATE TABLE IF NOT EXISTS public.links (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ordem integer NOT NULL DEFAULT 0,
    tipo text NOT NULL DEFAULT 'link',
    icone text NOT NULL DEFAULT 'fas fa-link',
    rotulo_pt text NOT NULL,
    rotulo_es text NOT NULL DEFAULT '',
    valor_pt text NOT NULL,
    valor_es text NOT NULL DEFAULT '',
    url text NOT NULL,
    visivel boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- 7. Galeria de fotos
CREATE TABLE IF NOT EXISTS public.fotos (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ordem integer NOT NULL DEFAULT 0,
    url text NOT NULL,
    storage_path text NOT NULL DEFAULT '',
    legenda_pt text NOT NULL DEFAULT '',
    legenda_es text NOT NULL DEFAULT '',
    visivel boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- 8. Arquivos e documentos (PDF, certificados, apresentações, etc.)
CREATE TABLE IF NOT EXISTS public.arquivos (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ordem integer NOT NULL DEFAULT 0,
    titulo_pt text NOT NULL,
    titulo_es text NOT NULL DEFAULT '',
    descricao_pt text NOT NULL DEFAULT '',
    descricao_es text NOT NULL DEFAULT '',
    url text NOT NULL,
    storage_path text NOT NULL DEFAULT '',
    nome_arquivo text NOT NULL DEFAULT '',
    tipo_mime text NOT NULL DEFAULT '',
    visivel boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- 9. Seções do cartão (ordem, visibilidade, títulos PT/ES e seções livres)
CREATE TABLE IF NOT EXISTS public.secoes (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    chave text NOT NULL UNIQUE,
    tipo text NOT NULL DEFAULT 'custom' CHECK (tipo IN ('builtin', 'custom')),
    ordem integer NOT NULL DEFAULT 0,
    titulo_pt text NOT NULL,
    titulo_es text NOT NULL DEFAULT '',
    icone text NOT NULL DEFAULT 'fas fa-layer-group',
    visivel boolean NOT NULL DEFAULT true,
    conteudo_pt text NOT NULL DEFAULT '',
    conteudo_es text NOT NULL DEFAULT '',
    link_texto_pt text NOT NULL DEFAULT '',
    link_texto_es text NOT NULL DEFAULT '',
    link_url text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now()
);

-- Índices para ordenação e filtragem
CREATE INDEX IF NOT EXISTS idx_resumo_paragrafos_ordem ON public.resumo_paragrafos (ordem, id);
CREATE INDEX IF NOT EXISTS idx_contatos_ordem ON public.contatos (ordem, id);
CREATE INDEX IF NOT EXISTS idx_formacao_ordem ON public.formacao (ordem, id);
CREATE INDEX IF NOT EXISTS idx_experiencias_ordem ON public.experiencias (ordem, id);
CREATE INDEX IF NOT EXISTS idx_links_ordem ON public.links (ordem, id);
CREATE INDEX IF NOT EXISTS idx_fotos_ordem ON public.fotos (ordem, id);
CREATE INDEX IF NOT EXISTS idx_arquivos_ordem ON public.arquivos (ordem, id);
CREATE INDEX IF NOT EXISTS idx_secoes_ordem ON public.secoes (ordem, id);

-- Trigger para atualizar updated_at em identidade
CREATE OR REPLACE FUNCTION public.atualizar_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_identidade_updated_at ON public.identidade;
CREATE TRIGGER trg_identidade_updated_at
    BEFORE UPDATE ON public.identidade
    FOR EACH ROW
    EXECUTE FUNCTION public.atualizar_updated_at();

-- Permissões explícitas na API Data (PostgREST)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Ativar Row Level Security (RLS) em todas as tabelas
ALTER TABLE public.identidade ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resumo_paragrafos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contatos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.formacao ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experiencias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fotos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.arquivos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.secoes ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS: leitura pública (anon e authenticated); escrita apenas authenticated
-- identidade
DROP POLICY IF EXISTS "Leitura pública de identidade" ON public.identidade;
CREATE POLICY "Leitura pública de identidade"
    ON public.identidade FOR SELECT
    TO anon, authenticated
    USING (true);

DROP POLICY IF EXISTS "Inserção autenticada de identidade" ON public.identidade;
CREATE POLICY "Inserção autenticada de identidade"
    ON public.identidade FOR INSERT
    TO authenticated
    WITH CHECK (true);

DROP POLICY IF EXISTS "Atualização autenticada de identidade" ON public.identidade;
CREATE POLICY "Atualização autenticada de identidade"
    ON public.identidade FOR UPDATE
    TO authenticated
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Remoção autenticada de identidade" ON public.identidade;
CREATE POLICY "Remoção autenticada de identidade"
    ON public.identidade FOR DELETE
    TO authenticated
    USING (true);

-- resumo_paragrafos
DROP POLICY IF EXISTS "Leitura pública de resumo_paragrafos" ON public.resumo_paragrafos;
CREATE POLICY "Leitura pública de resumo_paragrafos"
    ON public.resumo_paragrafos FOR SELECT
    TO anon, authenticated
    USING (true);

DROP POLICY IF EXISTS "Inserção autenticada de resumo_paragrafos" ON public.resumo_paragrafos;
CREATE POLICY "Inserção autenticada de resumo_paragrafos"
    ON public.resumo_paragrafos FOR INSERT
    TO authenticated
    WITH CHECK (true);

DROP POLICY IF EXISTS "Atualização autenticada de resumo_paragrafos" ON public.resumo_paragrafos;
CREATE POLICY "Atualização autenticada de resumo_paragrafos"
    ON public.resumo_paragrafos FOR UPDATE
    TO authenticated
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Remoção autenticada de resumo_paragrafos" ON public.resumo_paragrafos;
CREATE POLICY "Remoção autenticada de resumo_paragrafos"
    ON public.resumo_paragrafos FOR DELETE
    TO authenticated
    USING (true);

-- contatos
DROP POLICY IF EXISTS "Leitura pública de contatos" ON public.contatos;
CREATE POLICY "Leitura pública de contatos"
    ON public.contatos FOR SELECT
    TO anon, authenticated
    USING (true);

DROP POLICY IF EXISTS "Inserção autenticada de contatos" ON public.contatos;
CREATE POLICY "Inserção autenticada de contatos"
    ON public.contatos FOR INSERT
    TO authenticated
    WITH CHECK (true);

DROP POLICY IF EXISTS "Atualização autenticada de contatos" ON public.contatos;
CREATE POLICY "Atualização autenticada de contatos"
    ON public.contatos FOR UPDATE
    TO authenticated
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Remoção autenticada de contatos" ON public.contatos;
CREATE POLICY "Remoção autenticada de contatos"
    ON public.contatos FOR DELETE
    TO authenticated
    USING (true);

-- formacao
DROP POLICY IF EXISTS "Leitura pública de formacao" ON public.formacao;
CREATE POLICY "Leitura pública de formacao"
    ON public.formacao FOR SELECT
    TO anon, authenticated
    USING (true);

DROP POLICY IF EXISTS "Inserção autenticada de formacao" ON public.formacao;
CREATE POLICY "Inserção autenticada de formacao"
    ON public.formacao FOR INSERT
    TO authenticated
    WITH CHECK (true);

DROP POLICY IF EXISTS "Atualização autenticada de formacao" ON public.formacao;
CREATE POLICY "Atualização autenticada de formacao"
    ON public.formacao FOR UPDATE
    TO authenticated
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Remoção autenticada de formacao" ON public.formacao;
CREATE POLICY "Remoção autenticada de formacao"
    ON public.formacao FOR DELETE
    TO authenticated
    USING (true);

-- experiencias
DROP POLICY IF EXISTS "Leitura pública de experiencias" ON public.experiencias;
CREATE POLICY "Leitura pública de experiencias"
    ON public.experiencias FOR SELECT
    TO anon, authenticated
    USING (true);

DROP POLICY IF EXISTS "Inserção autenticada de experiencias" ON public.experiencias;
CREATE POLICY "Inserção autenticada de experiencias"
    ON public.experiencias FOR INSERT
    TO authenticated
    WITH CHECK (true);

DROP POLICY IF EXISTS "Atualização autenticada de experiencias" ON public.experiencias;
CREATE POLICY "Atualização autenticada de experiencias"
    ON public.experiencias FOR UPDATE
    TO authenticated
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Remoção autenticada de experiencias" ON public.experiencias;
CREATE POLICY "Remoção autenticada de experiencias"
    ON public.experiencias FOR DELETE
    TO authenticated
    USING (true);

-- links
DROP POLICY IF EXISTS "Leitura pública de links" ON public.links;
CREATE POLICY "Leitura pública de links"
    ON public.links FOR SELECT
    TO anon, authenticated
    USING (true);

DROP POLICY IF EXISTS "Inserção autenticada de links" ON public.links;
CREATE POLICY "Inserção autenticada de links"
    ON public.links FOR INSERT
    TO authenticated
    WITH CHECK (true);

DROP POLICY IF EXISTS "Atualização autenticada de links" ON public.links;
CREATE POLICY "Atualização autenticada de links"
    ON public.links FOR UPDATE
    TO authenticated
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Remoção autenticada de links" ON public.links;
CREATE POLICY "Remoção autenticada de links"
    ON public.links FOR DELETE
    TO authenticated
    USING (true);

-- fotos
DROP POLICY IF EXISTS "Leitura pública de fotos" ON public.fotos;
CREATE POLICY "Leitura pública de fotos"
    ON public.fotos FOR SELECT
    TO anon, authenticated
    USING (true);

DROP POLICY IF EXISTS "Inserção autenticada de fotos" ON public.fotos;
CREATE POLICY "Inserção autenticada de fotos"
    ON public.fotos FOR INSERT
    TO authenticated
    WITH CHECK (true);

DROP POLICY IF EXISTS "Atualização autenticada de fotos" ON public.fotos;
CREATE POLICY "Atualização autenticada de fotos"
    ON public.fotos FOR UPDATE
    TO authenticated
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Remoção autenticada de fotos" ON public.fotos;
CREATE POLICY "Remoção autenticada de fotos"
    ON public.fotos FOR DELETE
    TO authenticated
    USING (true);

-- arquivos
DROP POLICY IF EXISTS "Leitura pública de arquivos" ON public.arquivos;
CREATE POLICY "Leitura pública de arquivos"
    ON public.arquivos FOR SELECT
    TO anon, authenticated
    USING (true);

DROP POLICY IF EXISTS "Inserção autenticada de arquivos" ON public.arquivos;
CREATE POLICY "Inserção autenticada de arquivos"
    ON public.arquivos FOR INSERT
    TO authenticated
    WITH CHECK (true);

DROP POLICY IF EXISTS "Atualização autenticada de arquivos" ON public.arquivos;
CREATE POLICY "Atualização autenticada de arquivos"
    ON public.arquivos FOR UPDATE
    TO authenticated
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Remoção autenticada de arquivos" ON public.arquivos;
CREATE POLICY "Remoção autenticada de arquivos"
    ON public.arquivos FOR DELETE
    TO authenticated
    USING (true);

-- secoes
DROP POLICY IF EXISTS "Leitura pública de secoes" ON public.secoes;
CREATE POLICY "Leitura pública de secoes"
    ON public.secoes FOR SELECT
    TO anon, authenticated
    USING (true);

DROP POLICY IF EXISTS "Inserção autenticada de secoes" ON public.secoes;
CREATE POLICY "Inserção autenticada de secoes"
    ON public.secoes FOR INSERT
    TO authenticated
    WITH CHECK (true);

DROP POLICY IF EXISTS "Atualização autenticada de secoes" ON public.secoes;
CREATE POLICY "Atualização autenticada de secoes"
    ON public.secoes FOR UPDATE
    TO authenticated
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Remoção autenticada de secoes" ON public.secoes;
CREATE POLICY "Remoção autenticada de secoes"
    ON public.secoes FOR DELETE
    TO authenticated
    USING (true);

-- Buckets de Storage: fotos e arquivos (leitura pública, escrita autenticada)
INSERT INTO storage.buckets (id, name, public)
VALUES
    ('fotos', 'fotos', true),
    ('arquivos', 'arquivos', true)
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public;

DROP POLICY IF EXISTS "Leitura pública dos buckets fotos e arquivos" ON storage.objects;
CREATE POLICY "Leitura pública dos buckets fotos e arquivos"
    ON storage.objects FOR SELECT
    TO anon, authenticated
    USING (bucket_id IN ('fotos', 'arquivos'));

DROP POLICY IF EXISTS "Upload autenticado nos buckets fotos e arquivos" ON storage.objects;
CREATE POLICY "Upload autenticado nos buckets fotos e arquivos"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (bucket_id IN ('fotos', 'arquivos'));

DROP POLICY IF EXISTS "Atualização autenticada nos buckets fotos e arquivos" ON storage.objects;
CREATE POLICY "Atualização autenticada nos buckets fotos e arquivos"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (bucket_id IN ('fotos', 'arquivos'))
    WITH CHECK (bucket_id IN ('fotos', 'arquivos'));

DROP POLICY IF EXISTS "Remoção autenticada nos buckets fotos e arquivos" ON storage.objects;
CREATE POLICY "Remoção autenticada nos buckets fotos e arquivos"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (bucket_id IN ('fotos', 'arquivos'));
