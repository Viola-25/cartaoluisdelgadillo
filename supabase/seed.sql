-- Seed inicial gerado exatamente a partir de content/*.json
-- Nenhum texto foi alterado, resumido ou traduzido.

BEGIN;

TRUNCATE TABLE
    public.resumo_paragrafos,
    public.contatos,
    public.formacao,
    public.experiencias,
    public.links,
    public.fotos,
    public.arquivos,
    public.secoes
RESTART IDENTITY;

-- 1. Identidade (content/identidade.json)
INSERT INTO public.identidade (
    id,
    nome,
    mostrar_nome,
    foto_url,
    mostrar_foto,
    capa_url,
    mostrar_capa,
    especialidade_pt,
    especialidade_es,
    mostrar_especialidade,
    bio_pt,
    bio_es,
    mostrar_bio,
    cor_primaria,
    cor_secundaria,
    cor_fundo,
    cor_texto,
    endereco_pt,
    endereco_es,
    mapa_url,
    mostrar_localizacao,
    mostrar_salvar_contato,
    mostrar_qrcode,
    mostrar_compartilhar,
    rodape_pt,
    rodape_es
) VALUES (
    1,
    'Dr. Luis Fernando Delgadillo Trigo',
    true,
    'https://i.imgur.com/Y8LzMxj.jpg',
    true,
    '',
    false,
    'Médico Pediatra e Neonatologista',
    'Médico Pediatra y Neonatólogo',
    true,
    '',
    '',
    false,
    '#2c5aa0',
    '#4a90e2',
    '#f5f7fa',
    '#2c3e50',
    '',
    '',
    '',
    false,
    true,
    true,
    true,
    'Todos os direitos reservados.',
    'Todos los derechos reservados.'
)
ON CONFLICT (id) DO UPDATE SET
    nome = EXCLUDED.nome,
    foto_url = EXCLUDED.foto_url,
    especialidade_pt = EXCLUDED.especialidade_pt,
    especialidade_es = EXCLUDED.especialidade_es;

-- 2. Resumo profissional (content/resumo.json)
INSERT INTO public.resumo_paragrafos (ordem, pt, es, visivel) VALUES
(
    1,
    'Possui graduação em medicina pela Universidad Mayor de San Simon (1990) e Mestrado Profissional em Nutrição pelo Centro Universitário São Camilo.',
    'Graduado en medicina por la Universidad Mayor de San Simon (1990) y tiene una Maestría Profesional en Nutrición del Centro Universitário São Camilo.',
    true
),
(
    2,
    'Atualmente é coordenador da Residência de Pediatria do SUS ABC, coordenador da unidade de terapia intensiva neonatal da Intermédica ABC e do Hospital Estadual Mário Covas, médico colaborador da Faculdade de Medicina do ABC, professor da Faculdade de Medicina São Camilo e médico diarista no Complexo Hospitalar Municipal de São Bernardo do Campo.',
    'Actualmente es coordinador de la Residencia de Pediatría del SUS ABC, coordinador de la unidad de cuidados intensivos neonatales de Intermédica ABC y del Hospital Estadual Mário Covas, médico colaborador de la Facultad de Medicina del ABC, profesor de la Facultad de Medicina São Camilo y médico de planta en el Complejo Hospitalario Municipal de São Bernardo do Campo.',
    true
),
(
    3,
    'Tem vasta experiência na área de Medicina, com ênfase em Neonatologia, atuando principalmente nos temas: neonatal, recém-nascido, emergências em sala de parto, pediatria e anti-inflamatório.',
    'Tiene una vasta experiencia en el área de Medicina, con énfasis en Neonatología, actuando principalmente en los siguientes temas: neonatal, recién nacido, emergencias en la sala de partos, pediatría y antiinflamatorios.',
    true
);

-- 3. Contatos (content/contatos.json)
INSERT INTO public.contatos (ordem, tipo, icone, rotulo_pt, rotulo_es, valor_pt, valor_es, link, visivel) VALUES
(1, 'email', 'fas fa-envelope', 'Email', 'Correo electrónico', 'delgadillo@uol.com.br', 'delgadillo@uol.com.br', 'mailto:delgadillo@uol.com.br', true),
(2, 'telefone', 'fas fa-phone', 'Telefone', 'Teléfono', '(11) 99975-4297', '(11) 99975-4297', 'tel:+5511999754297', true),
(3, 'whatsapp', 'fab fa-whatsapp', 'WhatsApp', 'WhatsApp', 'Iniciar Conversa', 'Iniciar Conversación', 'https://wa.me/5511999754297', true),
(4, 'instagram', 'fab fa-instagram', 'Instagram', 'Instagram', '@luisftrigo__', '@luisftrigo__', 'https://www.instagram.com/luisftrigo__?igsh=MXM3ZDlzdHZ6YTQ1MA==', true),
(5, 'linkedin', 'fab fa-linkedin-in', 'LinkedIn', 'LinkedIn', 'Ver Perfil', 'Ver Perfil', 'https://br.linkedin.com/in/luis-fernando-delgadillo-trigo-3334a99b', true),
(6, 'lattes', 'fas fa-file-alt', 'Currículo Lattes', 'Currículum Lattes', 'Acessar Currículo', 'Acceder Currículum', 'http://lattes.cnpq.br/2943574140338588', true);

-- 4. Formação acadêmica (content/formacao.json)
INSERT INTO public.formacao (ordem, ano, curso_pt, curso_es, instituicao, visivel) VALUES
(1, '2024', 'Mestrado em Nutrição', 'Mestrado en Nutrición', 'Centro Universitário São Camilo', true),
(2, '2021', 'Gestão em Saúde', 'Gestión de la Salud', 'Fundação Getúlio Vargas', true),
(3, '1994', 'Residência em Neonatologia', 'Especialista en Neonatología', 'Santa Casa de Misericórdia de São Paulo', true),
(4, '1992', 'Residência em Pediatria', 'Especialista en Pediatría', 'Santa Casa de Misericórdia de São Paulo', true),
(5, '1990', 'Graduação em Medicina', 'Graduado en Medicina', 'Universidad Mayor de San Simon', true);

-- 5. Experiências profissionais (content/experiencias.json)
INSERT INTO public.experiencias (ordem, cargo_pt, cargo_es, instituicao, situacao_pt, situacao_es, visivel) VALUES
(1, 'Coordenador da Residência de Pediatria', 'Coordinador de la Residencia de Pediatría', 'Secretaria de Saúde de São Bernardo Do Campo', 'Atualmente', 'Actualmente', true),
(2, 'Coordenador da Neonatologia', 'Coordinador Neonatal', 'Hospital e Maternidade Notrecare Intermédica ABC', 'Atualmente', 'Actualmente', true),
(3, 'Coordenador da UTI Neonatal', 'Coordinador de Terapia Intensiva Neonatal', 'Hospital Estadual Mario Covas', 'Atualmente', 'Actualmente', true),
(4, 'Professor do Internato na área de Pediatria', 'Profesor de Prácticas en el área de Pediatría', 'Centro Universitário São Camilo', 'Atualmente', 'Actualmente', true),
(5, 'Médico preceptor', 'Médico preceptor', 'Faculdade de Medicina do ABC', 'Atualmente', 'Actualmente', true);

-- 6. Seções padrão (ordem, títulos e visibilidade configuráveis no painel)
INSERT INTO public.secoes (chave, tipo, ordem, titulo_pt, titulo_es, icone, visivel) VALUES
('contatos', 'builtin', 1, 'CONTATOS', 'CONTACTOS', 'fas fa-address-book', true),
('resumo', 'builtin', 2, 'RESUMO PROFISSIONAL', 'RESUMEN PROFESIONAL', 'fas fa-info-circle', true),
('formacao', 'builtin', 3, 'FORMAÇÃO ACADÊMICA', 'FORMACIÓN ACADÉMICA', 'fas fa-graduation-cap', true),
('experiencias', 'builtin', 4, 'EXPERIÊNCIAS PROFISSIONAIS', 'EXPERIENCIAS PROFESIONALES', 'fas fa-briefcase', true),
('links', 'builtin', 5, 'LINKS', 'ENLACES', 'fas fa-link', true),
('fotos', 'builtin', 6, 'FOTOS', 'FOTOS', 'fas fa-images', true),
('arquivos', 'builtin', 7, 'ARQUIVOS E DOCUMENTOS', 'ARCHIVOS Y DOCUMENTOS', 'fas fa-folder-open', true);

COMMIT;
