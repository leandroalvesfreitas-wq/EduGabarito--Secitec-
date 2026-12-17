"""
Edu Gabarito AI - Sistema de Gestão Escolar & Correção Automática de Cartão-Resposta
Padrão Institucional: SECITECI/MT - Escola Técnica Estadual de Sorriso
Curso: Técnico em Agronegócio (Concomitante Intercomplementar e Subsequente)
Módulos:
  1. Turmas/Alunos & Matriz Curricular
  2. Correção OMR com Visão Computacional (IA Multimodal)
  3. Lançamento de Vistos e Diário de Classe
  4. Importar Planilha de Prova (Gabarito + Alunos: Agronegócio, Cálculo, Fundamentos)
  5. Boletim Oficial Consolidado (Fórmula Institucional SECITECI)
"""

import os
import io
import re
import json
import base64
import pandas as pd
from PIL import Image
import streamlit as st

# =============================================================================
# CONFIGURAÇÃO GERAL DA PÁGINA STREAMLIT
# =============================================================================
st.set_page_config(
    page_title="Edu Gabarito - SECITECI Agronegócio",
    page_icon="🌱",
    layout="wide",
    initial_sidebar_state="expanded"
)

# =============================================================================
# BASE DE DADOS EMBUTIDA: MATRIZ CURRICULAR SECITECI (TÉCNICO EM AGRONEGÓCIO)
# =============================================================================
CURRICULO_SECITECI = {
    "1º Ano A - Agronegócio (SECI/TI - MAT - AGRO)": {
        "etapa": "1º Ano / Etapa I",
        "certificacao": "Assistente Administrativo",
        "disciplinas": [
            {"codigo": "CPT-I", "nome": "Comunicação Profissional e Técnica I", "ch_horas": 33, "aulas": 40},
            {"codigo": "CST-I", "nome": "Cálculos e Soluções Técnicas I", "ch_horas": 33, "aulas": 40},
            {"codigo": "FPPP", "nome": "Fundamentos para a Prática Profissional e Pesquisa", "ch_horas": 33, "aulas": 40},
            {"codigo": "TDT-I", "nome": "Tecnologias Digitais para o Trabalho I", "ch_horas": 33, "aulas": 40},
            {"codigo": "FG", "nome": "Fundamentos de Gestão", "ch_horas": 67, "aulas": 80},
            {"codigo": "FF", "nome": "Fundamentos de Finanças", "ch_horas": 67, "aulas": 80},
            {"codigo": "AMDS", "nome": "Agronegócio, Meio Ambiente e Desenvolvimento Sustentável", "ch_horas": 67, "aulas": 80},
            {"codigo": "MPCA", "nome": "Marketing e Processos Comerciais no Agronegócio", "ch_horas": 67, "aulas": 80},
        ]
    },
    "2º Ano A - Agronegócio": {
        "etapa": "2º Ano / Etapa II",
        "certificacao": "Supervisor de Exploração Agropecuária",
        "disciplinas": [
            {"codigo": "CPT-II", "nome": "Comunicação Profissional e Técnica II", "ch_horas": 33, "aulas": 40},
            {"codigo": "CST-II", "nome": "Cálculos e Soluções Técnicas II", "ch_horas": 34, "aulas": 40},
            {"codigo": "TDT-II", "nome": "Tecnologias Digitais para o Trabalho II", "ch_horas": 33, "aulas": 40},
            {"codigo": "SPA", "nome": "Sistemas de Produção Agropecuária", "ch_horas": 67, "aulas": 80},
            {"codigo": "STCA", "nome": "Segurança do Trabalho no Contexto Agroindustrial", "ch_horas": 67, "aulas": 80},
            {"codigo": "GQSPA", "nome": "Gestão da Qualidade e Sustentabilidade na Produção Agropecuária", "ch_horas": 100, "aulas": 120},
            {"codigo": "GMAUA", "nome": "Gestão da Manutenção e Automação em Unidades Armazenadoras", "ch_horas": 66, "aulas": 80},
        ]
    },
    "3º Ano A - Agronegócio": {
        "etapa": "3º Ano / Etapa III",
        "certificacao": "Assistente de Vendas",
        "disciplinas": [
            {"codigo": "CPT-III", "nome": "Comunicação Profissional e Técnica III", "ch_horas": 33, "aulas": 40},
            {"codigo": "CST-III", "nome": "Cálculos e Soluções Técnicas III", "ch_horas": 33, "aulas": 40},
            {"codigo": "ETPCGS", "nome": "Equipamentos e Tecnologias de Pós Colheita de Grãos e Sementes", "ch_horas": 67, "aulas": 80},
            {"codigo": "CGCP", "nome": "Cooperativismo e Gestão de Cadeias Produtivas", "ch_horas": 100, "aulas": 120},
            {"codigo": "LCPA", "nome": "Logística e Comercialização de Produtos Agropecuários", "ch_horas": 100, "aulas": 120},
            {"codigo": "EIT", "nome": "Empreendedorismo e Inovação Tecnológica", "ch_horas": 67, "aulas": 80},
        ]
    },
    "Subsequente - Agronegócio": {
        "etapa": "1º Semestre",
        "certificacao": "Qualificação Técnica",
        "disciplinas": [
            {"codigo": "001", "nome": "Fundamentos para a Vida Social e Profissional", "ch_horas": 40, "aulas": 48},
            {"codigo": "002", "nome": "Informática Aplicada ao Trabalho", "ch_horas": 40, "aulas": 48},
            {"codigo": "003", "nome": "Português Instrumental", "ch_horas": 40, "aulas": 48},
            {"codigo": "004", "nome": "Fundamentos de Gestão", "ch_horas": 80, "aulas": 96},
            {"codigo": "005", "nome": "Fundamentos de Finanças", "ch_horas": 60, "aulas": 72},
            {"codigo": "006", "nome": "Matemática Financeira", "ch_horas": 80, "aulas": 96},
            {"codigo": "007", "nome": "Agronegócio, Meio Ambiente e Desenvolvimento Sustentável", "ch_horas": 60, "aulas": 72},
            {"codigo": "008", "nome": "Projeto Integrador I", "ch_horas": 60, "aulas": 72},
        ]
    }
}

# =============================================================================
# BASE DE ALUNOS OFICIAIS (TURMA 1º ANO A - SECI/TI - MAT - AGRO)
# =============================================================================
ALUNOS_1A_OFICIAIS = [
    {"num": 1, "codigo": "2500993", "nome": "ADILA KETLYN MACEDO DIAS", "acp1": 8.5, "acp2": 8.8, "aa": 1.0, "freq": 98.0},
    {"num": 2, "codigo": "2501076", "nome": "ANDRELLY PEREIRA DE ARAUJO", "acp1": 7.2, "acp2": 7.5, "aa": 0.9, "freq": 92.0},
    {"num": 3, "codigo": "2481148", "nome": "ANGELICA GOMES MENDE", "acp1": 8.0, "acp2": 8.2, "aa": 1.0, "freq": 95.0},
    {"num": 4, "codigo": "2432671", "nome": "ANTONIO ANGELO DA SILVA SANTOS", "acp1": 6.5, "acp2": 7.0, "aa": 0.8, "freq": 88.0},
    {"num": 5, "codigo": "2502488", "nome": "BRUNO ARAUJO LIMA", "acp1": 5.8, "acp2": 6.2, "aa": 0.8, "freq": 85.0},
    {"num": 6, "codigo": "2501011", "nome": "CARLOS HENRIQUE MENDONÇA CAMARA", "acp1": 8.8, "acp2": 9.0, "aa": 1.0, "freq": 96.0},
    {"num": 7, "codigo": "2501035", "nome": "EDUARDA DOS SANTOS SOUSA", "acp1": 7.8, "acp2": 8.0, "aa": 0.9, "freq": 94.0},
    {"num": 9, "codigo": "2500849", "nome": "ERIK TRINDADE SOARES", "acp1": 6.0, "acp2": 6.5, "aa": 0.7, "freq": 82.0},
    {"num": 10, "codigo": "2433238", "nome": "EVELYN VITORIA SOUZA SILVA", "acp1": 7.5, "acp2": 7.8, "aa": 0.9, "freq": 91.0},
    {"num": 11, "codigo": "2502153", "nome": "EVERTON RUAN SANTOS LOPES", "acp1": 6.8, "acp2": 7.0, "aa": 0.8, "freq": 86.0},
    {"num": 12, "codigo": "2575780", "nome": "GUSTAVO ARAUJO SILVA", "acp1": 7.0, "acp2": 7.2, "aa": 0.9, "freq": 90.0},
    {"num": 13, "codigo": "2501125", "nome": "IANY DOS SANTOS PEREIRA", "acp1": 7.4, "acp2": 7.6, "aa": 0.9, "freq": 89.0},
    {"num": 14, "codigo": "2500852", "nome": "ISAAC MATIAS RIBEIRO", "acp1": 8.2, "acp2": 8.5, "aa": 1.0, "freq": 95.0},
    {"num": 15, "codigo": "2500959", "nome": "JUAN PABLO BARBOSA DE SOUZA", "acp1": 6.2, "acp2": 6.5, "aa": 0.8, "freq": 84.0},
    {"num": 16, "codigo": "2381690", "nome": "JULIA BELTRAME ALMEIDA", "acp1": 9.0, "acp2": 8.9, "aa": 1.0, "freq": 99.0},
    {"num": 17, "codigo": "2470791", "nome": "KAUA BATEZINI OLIVEIRA", "acp1": 7.6, "acp2": 8.0, "aa": 0.9, "freq": 93.0},
    {"num": 18, "codigo": "2434105", "nome": "KEVIN RICCIELLE DE OLIVEIRA", "acp1": 5.4, "acp2": 5.8, "aa": 0.7, "freq": 79.0},
    {"num": 19, "codigo": "2466763", "nome": "LAURA CRISTTINY GONÇALVES FROIS", "acp1": 8.7, "acp2": 8.8, "aa": 1.0, "freq": 97.0},
    {"num": 20, "codigo": "2434301", "nome": "LUANA HELENA ANJOS DE JESUS", "acp1": 7.9, "acp2": 8.1, "aa": 0.9, "freq": 94.0},
    {"num": 21, "codigo": "2501074", "nome": "MAICON OLIVEIRA RAMOS", "acp1": 6.6, "acp2": 7.0, "aa": 0.8, "freq": 87.0},
    {"num": 22, "codigo": "2501729", "nome": "MARCELA SOARES CORREA", "acp1": 8.4, "acp2": 8.6, "aa": 1.0, "freq": 96.0},
    {"num": 23, "codigo": "2501183", "nome": "MAYANE DA CONCEIÇÃO PEREIRA", "acp1": 7.5, "acp2": 7.8, "aa": 0.9, "freq": 92.0},
    {"num": 24, "codigo": "2500997", "nome": "MAYRA CAMILLA COSTA SILVA", "acp1": 8.1, "acp2": 8.4, "aa": 1.0, "freq": 95.0},
    {"num": 25, "codigo": "2501184", "nome": "MICAELLY VITORIA SILVA DOS SANTOS", "acp1": 7.8, "acp2": 8.0, "aa": 0.9, "freq": 93.0},
    {"num": 26, "codigo": "2432289", "nome": "NARA NAUANNY DO NASCIMENTO SILVA", "acp1": 8.3, "acp2": 8.5, "aa": 1.0, "freq": 96.0},
    {"num": 27, "codigo": "2500823", "nome": "PAULO CESAR DE ALMEIDA FILHO", "acp1": 7.1, "acp2": 7.4, "aa": 0.8, "freq": 89.0},
    {"num": 28, "codigo": "2501093", "nome": "PAULO HEMANUEL SOARES OLIVEIRA", "acp1": 6.9, "acp2": 7.2, "aa": 0.9, "freq": 88.0},
    {"num": 29, "codigo": "2500824", "nome": "PAULO HENRIQUE SANTOS ALVES", "acp1": 7.7, "acp2": 8.0, "aa": 0.9, "freq": 94.0},
    {"num": 30, "codigo": "2500885", "nome": "RAFAELLY GIEHL BARBOSA", "acp1": 8.6, "acp2": 8.9, "aa": 1.0, "freq": 97.0},
    {"num": 31, "codigo": "2256926", "nome": "RAYAN DE OLIVEIRA SILVA", "acp1": 6.3, "acp2": 6.8, "aa": 0.8, "freq": 85.0},
    {"num": 32, "codigo": "2501164", "nome": "REBECA SERRANI ALVES MORAES", "acp1": 8.9, "acp2": 9.0, "aa": 1.0, "freq": 98.0},
    {"num": 33, "codigo": "2433227", "nome": "RYAN DA SILVA ARAUJO DE MORAIS", "acp1": 5.6, "acp2": 6.0, "aa": 0.8, "freq": 81.0},
    {"num": 34, "codigo": "2501812", "nome": "WANDERSON DA SILVA BEZERRA", "acp1": 7.3, "acp2": 7.6, "aa": 0.9, "freq": 90.0},
    {"num": 35, "codigo": "2501201", "nome": "YASMIN CARDOSO DA CONCEIÇÃO", "acp1": 8.2, "acp2": 8.5, "aa": 1.0, "freq": 95.0},
    {"num": 36, "codigo": "2186383", "nome": "YASMIN KETLLYN QUEIROZ ALVES DOS ANJOS", "acp1": 8.7, "acp2": 8.8, "aa": 1.0, "freq": 96.0},
    {"num": 37, "codigo": "2501088", "nome": "YURI AMORIN DOS ANJOS", "acp1": 6.4, "acp2": 6.7, "aa": 0.8, "freq": 84.0}
]

# Inicialização do session_state
if "students_db" not in st.session_state:
    st.session_state.students_db = {
        "1º Ano A - Agronegócio (SECI/TI - MAT - AGRO)": [dict(a) for a in ALUNOS_1A_OFICIAIS],
        "2º Ano A - Agronegócio": [
            {"num": 1, "codigo": "2401120", "nome": "ALAN CARDOSO NOGUEIRA", "acp1": 7.8, "acp2": 8.0, "aa": 0.9, "freq": 94.0},
            {"num": 2, "codigo": "2401121", "nome": "BEATRIZ SILVEIRA MENDES", "acp1": 8.5, "acp2": 8.9, "aa": 1.0, "freq": 98.0},
            {"num": 3, "codigo": "2401122", "nome": "CAIO EDUARDO PAIVA", "acp1": 5.5, "acp2": 6.0, "aa": 0.7, "freq": 80.0},
        ],
        "3º Ano A - Agronegócio": [
            {"num": 1, "codigo": "2301010", "nome": "DIEGO SOUZA PINTO", "acp1": 8.8, "acp2": 9.0, "aa": 1.0, "freq": 96.0},
            {"num": 2, "codigo": "2301011", "nome": "ELISA MARTINS COSTA", "acp1": 9.0, "acp2": 8.9, "aa": 1.0, "freq": 99.0},
        ],
        "Subsequente - Agronegócio": [
            {"num": 1, "codigo": "2502001", "nome": "FABIO JUNIOR BATISTA", "acp1": 7.0, "acp2": 7.5, "aa": 0.8, "freq": 88.0},
            {"num": 2, "codigo": "2502002", "nome": "GISELE CORREIA LIMA", "acp1": 8.5, "acp2": 8.7, "aa": 1.0, "freq": 95.0},
        ]
    }

if "vistos_db" not in st.session_state:
    st.session_state.vistos_db = {
        "Dever 1 - Conversão de Medidas": {a["codigo"]: "✓" for a in ALUNOS_1A_OFICIAIS},
        "Dever 2 - Proporções e Escalas": {a["codigo"]: "✓" for a in ALUNOS_1A_OFICIAIS},
        "Relatório Prático de Campo": {a["codigo"]: "✓" if a["num"] % 4 != 0 else "½" for a in ALUNOS_1A_OFICIAIS},
    }

# =============================================================================
# FUNÇÕES INSTITUCIONAIS SECITECI / MT
# =============================================================================
def calcular_media_seciteci(acp1, acp2, aa):
    """Calcula a média regimental oficial da SECITECI: [(ACP I + ACP II) / 2] + AA"""
    return round(((float(acp1) + float(acp2)) / 2.0) + float(aa), 1)

def obter_status_seciteci(media, freq):
    """Retorna a situação regimental do estudante."""
    if float(freq) < 75.0:
        return "🔴 Reprovado por Falta"
    elif float(media) >= 6.0:
        return "🟢 Aprovado"
    else:
        return "🟡 Recuperação / Prova Final"

def normalizar_texto(texto):
    """Remove pontuações iniciais (ex: '1 - ', '1. ') e espaços extras para matching."""
    if not texto:
        return ""
    t = str(texto).strip().upper()
    t = re.sub(r'^\d+[\s\.\-]+', '', t)
    return t.strip()

# =============================================================================
# BARRA LATERAL (SIDEBAR): TURMA, DISCIPLINA & STATUS
# =============================================================================
st.sidebar.image("https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=400&auto=format&fit=crop&q=80", use_container_width=True)
st.sidebar.title("🌱 Edu Gabarito")
st.sidebar.caption("SECITECI/MT • ETEC Sorriso • Agronegócio")

turma_selecionada = st.sidebar.selectbox(
    "🏫 Selecione a Turma:",
    list(CURRICULO_SECITECI.keys()),
    index=0
)

info_turma = CURRICULO_SECITECI[turma_selecionada]
disciplinas_opcoes = [f"{d['codigo']} - {d['nome']}" for d in info_turma["disciplinas"]]

disciplina_selecionada = st.sidebar.selectbox(
    "📚 Componente Curricular:",
    disciplinas_opcoes,
    index=1 if "1º Ano" in turma_selecionada else 0
)

st.sidebar.markdown(f"""
**Etapa:** {info_turma['etapa']}  
**Certificação:** {info_turma['certificacao']}  
**Professor:** Leandro Alves Freitas  
**Ano Letivo:** 2026 - 2º Bimestre  
**Regra Oficial:** `Média = [(ACP I + ACP II) / 2] + AA`
""")

st.sidebar.markdown("---")
api_key = os.getenv("GEMINI_API_KEY", "")
if not api_key:
    user_key = st.sidebar.text_input("🔑 Gemini API Key (IA Multimodal):", type="password")
    if user_key:
        api_key = user_key

# Navegação por Abas Principais
tabs = st.tabs([
    "👥 1. Turmas & Alunos",
    "📝 2. Correção de Provas (IA)",
    "📋 3. Lançamento de Vistos",
    "📥 4. Importar Planilha de Prova",
    "📊 5. Boletim Oficial (SECITECI)"
])

# =============================================================================
# ABA 1: GESTÃO DE TURMAS E ALUNOS & MATRIZ CURRICULAR
# =============================================================================
with tabs[0]:
    st.header(f"👥 Gestão de Turmas e Alunos • {turma_selecionada}")
    st.write(f"Matriz Oficial SECITECI para o curso Técnico em Agronegócio ({info_turma['etapa']}).")

    col_matriz, col_alunos = st.columns([1, 2], gap="large")

    with col_matriz:
        st.subheader("📚 Matriz Curricular da Etapa")
        df_disc = pd.DataFrame(info_turma["disciplinas"])
        df_disc.columns = ["Código", "Componente Curricular", "Carga (h)", "Aulas"]
        st.dataframe(df_disc, use_container_width=True, hide_index=True)

    with col_alunos:
        st.subheader("📋 Relação Oficial de Alunos Matriculados")
        alunos_atuais = st.session_state.students_db[turma_selecionada]
        
        busca = st.text_input("🔍 Filtrar aluno por nome ou código:", "")
        if busca:
            alunos_filtrados = [a for a in alunos_atuais if busca.lower() in a["nome"].lower() or busca in a["codigo"]]
        else:
            alunos_filtrados = alunos_atuais

        df_alunos_view = pd.DataFrame([
            {
                "Nº": a["num"],
                "Código": a["codigo"],
                "Nome Completo": a["nome"],
                "ACP I (0-9)": f"{a['acp1']:.1f}",
                "ACP II (0-9)": f"{a['acp2']:.1f}",
                "AA (0-1)": f"{a['aa']:.1f}",
                "Média": f"{calcular_media_seciteci(a['acp1'], a['acp2'], a['aa']):.1f}",
                "Freq. (%)": f"{a['freq']:.0f}%"
            }
            for a in alunos_filtrados
        ])
        st.dataframe(df_alunos_view, use_container_width=True, hide_index=True)

        with st.expander("➕ Matricular Novo Aluno nesta Turma"):
            with st.form("form_add_aluno"):
                c1, c2 = st.columns([1, 2])
                with c1:
                    novo_cod = st.text_input("Código de Matrícula:", value=f"250{len(alunos_atuais)+1000}")
                with c2:
                    novo_nome = st.text_input("Nome Completo do Aluno:")
                btn_salvar_aluno = st.form_submit_button("Confirmar Matrícula")

                if btn_salvar_aluno and novo_nome:
                    novo_item = {
                        "num": len(alunos_atuais) + 1,
                        "codigo": novo_cod,
                        "nome": novo_nome.upper(),
                        "acp1": 7.0,
                        "acp2": 7.5,
                        "aa": 1.0,
                        "freq": 95.0
                    }
                    st.session_state.students_db[turma_selecionada].append(novo_item)
                    st.success(f"Aluno {novo_nome.upper()} matriculado com sucesso!")
                    st.rerun()

# =============================================================================
# ABA 2: CORREÇÃO AUTOMÁTICA DE CARTÃO-RESPOSTA (MULTIMODAL COM GEMINI)
# =============================================================================
with tabs[1]:
    st.header("📝 Correção Automática de Cartão-Resposta (Multimodal)")
    st.write(f"Componente Ativo: **{disciplina_selecionada}** • Turma: **{turma_selecionada}**")

    col_cfg, col_result = st.columns([1, 1], gap="large")

    with col_cfg:
        st.subheader("1. Configurações da Prova & Gabarito")
        num_questoes = st.selectbox("Total de Questões da Prova:", [5, 9, 10, 15, 20, 21, 25, 30, 40, 50], index=2)
        
        gabarito_default = ", ".join([f"{i}:A" for i in range(1, num_questoes + 1)])
        gabarito_input = st.text_area(
            "Gabarito Oficial:",
            value=gabarito_default,
            help="Formato: 1:A, 2:B, 3:C ou sequencial ABCDE..."
        )

        st.subheader("2. Upload do Cartão do Aluno")
        uploaded_file = st.file_uploader(
            "Selecione uma imagem ou PDF do cartão:",
            type=["png", "jpg", "jpeg", "webp", "pdf"],
            key="omr_uploader"
        )

        alunos_lista = st.session_state.students_db[turma_selecionada]
        aluno_selecionado_nome = st.selectbox(
            "Vincular ao Aluno:",
            [f"Nº {a['num']} • [{a['codigo']}] {a['nome']}" for a in alunos_lista]
        )

        btn_processar = st.button("🚀 Processar e Corrigir com IA", type="primary", use_container_width=True)

    with col_result:
        st.subheader("3. Resultado & Diagnóstico Pedagógico")
        if uploaded_file is not None:
            image_bytes = uploaded_file.read()
            st.image(image_bytes, caption="Cartão-Resposta Carregado", use_container_width=True)

            if btn_processar:
                if not api_key:
                    st.warning("⚠️ Insira sua Gemini API Key na barra lateral para ativar a leitura com visão computacional.")
                else:
                    with st.spinner("Analisando cartão com visão computacional (Gemini 2.5 Flash)..."):
                        try:
                            from google import genai
                            from google.genai import types

                            client = genai.Client(api_key=api_key)
                            prompt = f"""
Você é um especialista em OCR e OMR para correção de cartões-resposta da SECITECI.
Número de questões da prova: {num_questoes}.
Gabarito oficial: {gabarito_input}.

Analise a imagem, identifique as bolinhas preenchidas para cada questão de 1 a {num_questoes}.
Marque 'BLANK' se em branco e 'MULTIPLE' se rasurada ou com mais de uma marcação.
Calcule o total de acertos.
Converta proporcionalmente para a escala de 0.0 a 10.0: (total_acertos / {num_questoes}) * 10.
Retorne estritamente em JSON:
{{
  "total_questoes": {num_questoes},
  "total_acertos": 0,
  "nota_proporcional_dez": 0.0,
  "questoes": [
    {{"numero": 1, "marcada": "A", "gabarito": "A", "acertou": true}}
  ],
  "parecer_pedagogico": "Comentário sobre o desempenho."
}}
"""
                            resp = client.models.generate_content(
                                model='gemini-2.5-flash',
                                contents=[
                                    types.Part.from_bytes(data=image_bytes, mime_type=uploaded_file.type),
                                    prompt
                                ],
                                config=types.GenerateContentConfig(response_mime_type="application/json")
                            )
                            res_json = json.loads(resp.text)
                            st.success("✅ Cartão corrigido com sucesso!")

                            total_q = res_json.get("total_questoes", num_questoes)
                            acertos = res_json.get("total_acertos", 0)
                            nota_10 = res_json.get("nota_proporcional_dez", (acertos / total_q) * 10)
                            # Conversão para nota ACP I da SECITECI (escala máxima 9,0)
                            nota_acp1 = round((nota_10 / 10.0) * 9.0, 1)

                            m1, m2, m3 = st.columns(3)
                            m1.metric("Acertos", f"{acertos} / {total_q}")
                            m2.metric("Nota (Escala 0-10)", f"{nota_10:.1f}")
                            m3.metric("Nota ACP I (Max 9.0)", f"{nota_acp1:.1f}")

                            st.info(f"💡 **Parecer:** {res_json.get('parecer_pedagogico')}")

                            codigo_aluno = aluno_selecionado_nome.split("[")[1].split("]")[0]
                            for a in st.session_state.students_db[turma_selecionada]:
                                if a["codigo"] == codigo_aluno:
                                    a["acp1"] = nota_acp1
                            st.success(f"Nota ACP I ({nota_acp1:.1f}) lançada automaticamente no diário de {aluno_selecionado_nome}!")

                        except Exception as e:
                            st.error(f"Erro no processamento da IA: {e}")
        else:
            st.info("Aguardando o envio do cartão-resposta. Tire uma foto ou escaneie a folha de respostas.")

# =============================================================================
# ABA 3: LANÇAMENTO DE VISTOS E NOTAS (ACP I, ACP II, AA)
# =============================================================================
with tabs[2]:
    st.header("📋 Lançamento de Vistos e Avaliações Parciais (Padrão SECITECI)")
    st.write("A nota bimestral é composta por: **ACP I** (Provas até 9,0), **ACP II** (Atividades/Vistos até 9,0) e **AA** (Avaliação Atitudinal até 1,0).")

    st.subheader("Matriz de Vistos e Tarefas de Casa")
    
    col_t1, col_t2 = st.columns([3, 1])
    with col_t2:
        nova_tarefa = st.text_input("Criar nova coluna de visto:")
        if st.button("➕ Adicionar Tarefa") and nova_tarefa:
            st.session_state.vistos_db[nova_tarefa] = {a["codigo"]: "✓" for a in st.session_state.students_db[turma_selecionada]}
            st.rerun()

    vistos_data = []
    for a in st.session_state.students_db[turma_selecionada]:
        row = {"Código": a["codigo"], "Aluno": a["nome"]}
        for tarefa_nome, notas_tarefa in st.session_state.vistos_db.items():
            row[tarefa_nome] = notas_tarefa.get(a["codigo"], "✓")
        vistos_data.append(row)

    df_vistos = pd.DataFrame(vistos_data)
    st.dataframe(df_vistos, use_container_width=True, hide_index=True)

    st.markdown("---")
    st.subheader("Lançamento Rápido de Notas Parciais")

    col_l1, col_l2, col_l3, col_l4 = st.columns(4)
    with col_l1:
        aluno_edit = st.selectbox(
            "Aluno para edição:",
            [f"{a['num']}. {a['nome']} ({a['codigo']})" for a in st.session_state.students_db[turma_selecionada]],
            key="sel_edit_student"
        )
        cod_edit = aluno_edit.split("(")[1].replace(")", "")
        aluno_obj = next(a for a in st.session_state.students_db[turma_selecionada] if a["codigo"] == cod_edit)

    with col_l2:
        novo_acp1 = st.number_input("ACP I - Prova Escrita (0 a 9,0):", min_value=0.0, max_value=9.0, value=float(aluno_obj["acp1"]), step=0.1)
    with col_l3:
        novo_acp2 = st.number_input("ACP II - Trabalhos e Vistos (0 a 9,0):", min_value=0.0, max_value=9.0, value=float(aluno_obj["acp2"]), step=0.1)
    with col_l4:
        novo_aa = st.number_input("AA - Atitudinal (0 a 1,0):", min_value=0.0, max_value=1.0, value=float(aluno_obj["aa"]), step=0.1)

    if st.button("💾 Salvar Notas do Aluno"):
        aluno_obj["acp1"] = novo_acp1
        aluno_obj["acp2"] = novo_acp2
        aluno_obj["aa"] = novo_aa
        st.success(f"Notas de {aluno_obj['nome']} atualizadas com sucesso!")
        st.rerun()

# =============================================================================
# ABA 4: IMPORTAR PLANILHA DE PROVA (GABARITO + ALUNOS - AGRONEGÓCIO, CÁLCULO, FUNDAMENTOS)
# =============================================================================
with tabs[3]:
    st.header("📥 Importar Planilha de Prova (Correção Automática por Gabarito)")
    st.markdown(f"""
    Processador inteligente de planilhas de prova (.xlsx / .csv) no formato padrão dos professores.  
    **Turma Ativa:** `{turma_selecionada}` • **Componente:** `{disciplina_selecionada}`
    """)

    # Função interna para gerar planilhas de teste (Agronegócio 9Q, Cálculo 5Q, Fundamentos 21Q)
    def gerar_planilha_exemplo(tipo="agro"):
        if tipo == "calculo":
            num_q = 5
            titulo = "Cálculos e Soluções Técnicas I (5 Questões)"
            gabarito = ["B", "C", "A", "D", "E"]
        elif tipo == "fundamentos":
            num_q = 21
            titulo = "Fundamentos de Gestão e Prática Profissional (21 Questões)"
            gabarito = ["A", "C", "D", "B", "A", "E", "C", "B", "D", "A", "E", "B", "C", "A", "D", "E", "B", "C", "A", "D", "B"]
        else: # agro
            num_q = 9
            titulo = "Agronegócio, Meio Ambiente e Des. Sustentável (9 Questões)"
            gabarito = ["A", "B", "C", "D", "A", "B", "C", "D", "E"]

        colunas = ["Aluno"] + [f"Q{i+1}" for i in range(num_q)]
        linhas = []
        
        # Linha do Gabarito Oficial
        linha_gab = ["Gabarito"] + gabarito
        linhas.append(linha_gab)

        # Alunos da turma atual
        alunos_lista = st.session_state.students_db[turma_selecionada]
        import random
        random.seed(42)

        opcoes = ["A", "B", "C", "D", "E"]
        for idx, a in enumerate(alunos_lista):
            respostas_aluno = []
            for q_idx in range(num_q):
                gab_certa = gabarito[q_idx]
                # Simula uma taxa de acerto realista de 70-95%
                if (idx + q_idx) % 7 == 0:
                    outras = [o for o in opcoes if o != gab_certa]
                    respostas_aluno.append(outras[idx % len(outras)])
                else:
                    respostas_aluno.append(gab_certa)
            linhas.append([f"{a['num']} - {a['nome']}"] + respostas_aluno)

        df_exemplo = pd.DataFrame(linhas, columns=colunas)
        return df_exemplo, titulo

    # Botões rápidos para testes e modelos
    col_demo1, col_demo2, col_demo3, col_demo4 = st.columns(4)
    with col_demo1:
        if st.button("🌱 Carregar Agronegócio (9 Q)", use_container_width=True):
            df_gerado, _ = gerar_planilha_exemplo("agro")
            st.session_state["planilha_carregada_df"] = df_gerado
            st.session_state["planilha_nome"] = "Prova_Agronegocio_9Q.xlsx"
            st.rerun()

    with col_demo2:
        if st.button("📐 Carregar Cálculo (5 Q)", use_container_width=True):
            df_gerado, _ = gerar_planilha_exemplo("calculo")
            st.session_state["planilha_carregada_df"] = df_gerado
            st.session_state["planilha_nome"] = "Prova_Calculo_5Q.xlsx"
            st.rerun()

    with col_demo3:
        if st.button("📊 Carregar Fundamentos (21 Q)", use_container_width=True):
            df_gerado, _ = gerar_planilha_exemplo("fundamentos")
            st.session_state["planilha_carregada_df"] = df_gerado
            st.session_state["planilha_nome"] = "Prova_Fundamentos_21Q.xlsx"
            st.rerun()

    with col_demo4:
        # Download modelo Excel
        df_mod, tit_mod = gerar_planilha_exemplo("agro")
        buf = io.BytesIO()
        with pd.ExcelWriter(buf, engine='openpyxl') as writer:
            df_mod.to_excel(writer, index=False, sheet_name='Gabarito_Prova')
        st.download_button(
            label="📥 Baixar Modelo (.xlsx)",
            data=buf.getvalue(),
            file_name="Modelo_Planilha_Correcao_Gabarito.xlsx",
            mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            use_container_width=True
        )

    st.markdown("---")

    col_up_area, col_help_area = st.columns([2, 1], gap="large")

    with col_help_area:
        st.subheader("📖 Regras de Estrutura da Planilha")
        st.markdown("""
        **1. Linha do Gabarito:**
        - A linha oficial de respostas deve conter a palavra **`Gabarito`** na primeira coluna.
        - As colunas seguintes contêm as alternativas corretas (`A, B, C, D, E...`).

        **2. Linhas dos Alunos:**
        - A partir da linha seguinte ao gabarito, cada linha contém o **Nome do Aluno** na primeira coluna e as alternativas marcadas nas colunas seguintes.

        **3. Correção e Escala Proporcional:**
        - Comparação *case-insensitive* (`a` == `A`).
        - Independente de ter **5, 9, 21 ou mais questões**, a nota é convertida proporcionalmente para **0,0 a 10,0** e para a escala oficial da **ACP I da SECITECI (0,0 a 9,0)**.
        - A média regimental é recalculada automaticamente:  
          $$\\text{Média} = \\left[\\frac{\\text{ACP I} + \\text{ACP II}}{2}\\right] + \\text{AA}$$
        """)

    with col_up_area:
        st.subheader("1. Carregar Arquivo de Correção (.xlsx ou .csv)")
        uploaded_exam_file = st.file_uploader(
            "Selecione o arquivo da disciplina:",
            type=["xlsx", "xls", "csv"],
            key="exam_spreadsheet_uploader"
        )

        df_para_processar = None
        nome_arquivo_ativo = ""

        if uploaded_exam_file is not None:
            nome_arquivo_ativo = uploaded_exam_file.name
            try:
                if uploaded_exam_file.name.endswith(".csv"):
                    df_para_processar = pd.read_csv(uploaded_exam_file, header=None)
                else:
                    df_para_processar = pd.read_excel(uploaded_exam_file, header=None)
                st.session_state["planilha_carregada_df"] = df_para_processar
                st.session_state["planilha_nome"] = nome_arquivo_ativo
            except Exception as e:
                st.error(f"Erro ao ler arquivo: {e}")

        elif "planilha_carregada_df" in st.session_state:
            df_para_processar = st.session_state["planilha_carregada_df"]
            nome_arquivo_ativo = st.session_state.get("planilha_nome", "Planilha Exemplo")

        # Processamento e Extração
        if df_para_processar is not None:
            st.success(f"📄 Arquivo ativo: **{nome_arquivo_ativo}** ({len(df_para_processar)} linhas)")

            # Localiza a linha com a palavra "Gabarito"
            gabarito_row_idx = None
            gabarito_col_idx = 0

            for r in range(min(15, len(df_para_processar))):
                for c in range(min(4, df_para_processar.shape[1])):
                    val = str(df_para_processar.iloc[r, c]).strip().lower()
                    if "gabarito" in val:
                        gabarito_row_idx = r
                        gabarito_col_idx = c
                        break
                if gabarito_row_idx is not None:
                    break

            if gabarito_row_idx is None:
                st.error("❌ Não foi encontrada a linha com a palavra 'Gabarito' nas primeiras colunas. Verifique a estrutura da planilha.")
            else:
                # Extrai as questões e o gabarito oficial
                questoes_detectadas = []
                for c in range(gabarito_col_idx + 1, df_para_processar.shape[1]):
                    ans = str(df_para_processar.iloc[gabarito_row_idx, c]).strip()
                    if ans and ans.lower() not in ["nan", "none", ""]:
                        q_num = len(questoes_detectadas) + 1
                        # Tenta pegar cabeçalho da linha anterior se houver
                        if gabarito_row_idx > 0:
                            header_val = str(df_para_processar.iloc[gabarito_row_idx - 1, c]).strip()
                            if header_val.replace("Q", "").replace("q", "").isdigit():
                                q_num = int(header_val.replace("Q", "").replace("q", ""))
                        questoes_detectadas.append({
                            "col": c,
                            "numero": q_num,
                            "gabarito": ans.upper()
                        })

                num_total_questoes = len(questoes_detectadas)
                st.info(f"🎯 **Gabarito Reconhecido:** {num_total_questoes} Questões identificadas: " +
                        ", ".join([f"Q{q['numero']}={q['gabarito']}" for q in questoes_detectadas[:10]]) +
                        ("..." if num_total_questoes > 10 else ""))

                # Opção de atribuição
                col_sel_acp, col_peso = st.columns([2, 1])
                with col_sel_acp:
                    destino_acp = st.selectbox(
                        "📌 Atribuir notas da prova como:",
                        ["ACP I - Avaliação Conceitual/Teórica (Provas)", "ACP II - Avaliação Procedimental/Prática"],
                        index=0
                    )
                with col_peso:
                    escala_destino = st.selectbox(
                        "📏 Escala de Destino:",
                        ["SECITECI (Teto 9,0 pontos)", "Linear (Teto 10,0 pontos)"],
                        index=0
                    )

                # Processar alunos a partir da linha seguinte ao gabarito
                alunos_turma = st.session_state.students_db[turma_selecionada]
                linhas_preview = []
                dados_atualizacao = []

                for r in range(gabarito_row_idx + 1, len(df_para_processar)):
                    nome_aluno_raw = str(df_para_processar.iloc[r, gabarito_col_idx]).strip()
                    if not nome_aluno_raw or nome_aluno_raw.lower() in ["nan", "none", ""]:
                        continue
                    if any(term in nome_aluno_raw.lower() for term in ["total", "média", "media", "data", "prof"]):
                        continue

                    # Identificar acertos
                    acertos = 0
                    respostas_str = []
                    for q in questoes_detectadas:
                        resp = str(df_para_processar.iloc[r, q["col"]]).strip().upper()
                        if resp in ["NAN", "NONE", ""]:
                            resp = "-"
                        acertou = (resp == q["gabarito"])
                        if acertou:
                            acertos += 1
                        respostas_str.append(f"Q{q['numero']}:{resp}{'✓' if acertou else '✗'}")

                    # Cálculo da nota proporcional de 0 a 10
                    nota_10 = round((acertos / num_total_questoes) * 10.0, 1)
                    
                    # Converte para ACP
                    if "9,0" in escala_destino:
                        nota_acp = round((acertos / num_total_questoes) * 9.0, 1)
                    else:
                        nota_acp = nota_10

                    # Matching com aluno da turma
                    aluno_nome_norm = normalizar_texto(nome_aluno_raw)
                    aluno_matched = None

                    for a in alunos_turma:
                        nome_db_norm = normalizar_texto(a["nome"])
                        if (nome_db_norm in aluno_nome_norm or 
                            aluno_nome_norm in nome_db_norm or 
                            a["codigo"] in nome_aluno_raw):
                            aluno_matched = a
                            break

                    # Cálculo da nova média com a nota da prova
                    if aluno_matched:
                        if "ACP I" in destino_acp:
                            nova_acp1 = nota_acp
                            nova_acp2 = aluno_matched["acp2"]
                        else:
                            nova_acp1 = aluno_matched["acp1"]
                            nova_acp2 = nota_acp
                        nova_media = calcular_media_seciteci(nova_acp1, nova_acp2, aluno_matched["aa"])
                        status_novo = "🟢 Aprovado" if nova_media >= 6.0 else "🟡 Recuperação"
                        codigo_display = aluno_matched["codigo"]
                        nome_display = aluno_matched["nome"]
                    else:
                        nova_media = round((nota_acp / 2.0) + 1.0, 1)
                        status_novo = "⚪ Não Vinculado"
                        codigo_display = "---"
                        nome_display = nome_aluno_raw

                    linhas_preview.append({
                        "Código": codigo_display,
                        "Nome do Aluno": nome_display,
                        "Acertos": f"{acertos}/{num_total_questoes}",
                        "Nota Prova (0-10)": f"{nota_10:.1f}",
                        "Nota ACP Atribuída": f"{nota_acp:.1f}",
                        "Nova Média Final": f"{nova_media:.1f}",
                        "Status Média": status_novo,
                        "Vinculado": "✅ Sim" if aluno_matched else "⚠️ Manual"
                    })

                    dados_atualizacao.append({
                        "aluno_matched": aluno_matched,
                        "nota_acp": nota_acp,
                        "nota_10": nota_10
                    })

                # Tabela de Pré-visualização
                st.subheader("2. Tabela de Prévia da Correção & Impacto nas Médias")
                df_preview = pd.DataFrame(linhas_preview)
                st.dataframe(df_preview, use_container_width=True, hide_index=True)

                total_vinculados = sum(1 for d in dados_atualizacao if d["aluno_matched"] is not None)
                media_geral_prova = df_preview["Nota Prova (0-10)"].astype(float).mean() if len(df_preview) > 0 else 0

                k_p1, k_p2, k_p3 = st.columns(3)
                k_p1.metric("Alunos Corrigidos", len(linhas_preview))
                k_p2.metric("Alunos Vinculados à Turma", f"{total_vinculados} de {len(linhas_preview)}")
                k_p3.metric("Média Geral da Prova (0 a 10)", f"{media_geral_prova:.1f}")

                # Botão de Salvar no Diário
                st.markdown("---")
                if st.button("🚀 Confirmar e Salvar Notas na Turma Ativa", type="primary", use_container_width=True):
                    salvos = 0
                    for item in dados_atualizacao:
                        al = item["aluno_matched"]
                        if al:
                            if "ACP I" in destino_acp:
                                al["acp1"] = item["nota_acp"]
                            else:
                                al["acp2"] = item["nota_acp"]
                            salvos += 1

                    st.success(f"🎉 Sucesso! {salvos} notas de ACP foram lançadas na disciplina **{disciplina_selecionada}**!")
                    st.info("As médias regimentais foram recalculadas instantaneamente com base na regra `[(ACP I + ACP II) / 2] + AA`. Acesse a aba **5. Boletim Oficial** para emitir os boletins.")
                    st.rerun()

# =============================================================================
# ABA 5: BOLETIM CONSOLIDADO & RELATÓRIOS (REGRA OFICIAL SECITECI)
# =============================================================================
with tabs[4]:
    st.header("📊 Boletim Consolidado da Turma • Padrão SECITECI/MT")
    st.markdown("""
    **Fórmula Oficial de Avaliação (PPC Agronegócio):**
    $$\\text{Média Final} = \\left[\\frac{\\text{ACP I} + \\text{ACP II}}{2}\\right] + \\text{AA}$$
    - **ACP I (Max 9,0):** Provas escritas discursivas e/ou objetivas (OMR)
    - **ACP II (Max 9,0):** Trabalhos, relatórios, seminários e vistos de atividades
    - **AA (Max 1,0):** Avaliação Atitudinal (assiduidade, pontualidade, disciplina e participação)
    - **Critério de Aprovação:** $\\text{Média} \\ge 6,0$ e $\\text{Frequência} \\ge 75\\%$.
    """)

    alunos_turma = st.session_state.students_db[turma_selecionada]
    boletim_rows = []

    for a in alunos_turma:
        media = calcular_media_seciteci(a["acp1"], a["acp2"], a["aa"])
        status = obter_status_seciteci(media, a["freq"])

        boletim_rows.append({
            "Nº": a["num"],
            "Código": a["codigo"],
            "Aluno(a)": a["nome"],
            "ACP I (Max 9.0)": f"{a['acp1']:.1f}",
            "ACP II (Max 9.0)": f"{a['acp2']:.1f}",
            "AA (Max 1.0)": f"{a['aa']:.1f}",
            "Média Final": f"{media:.1f}",
            "Freq. (%)": f"{a['freq']:.0f}%",
            "Situação Oficial": status
        })

    df_boletim = pd.DataFrame(boletim_rows)
    st.dataframe(df_boletim, use_container_width=True, hide_index=True)

    # Indicadores
    total_alunos = len(alunos_turma)
    aprovados = sum(1 for b in boletim_rows if "Aprovado" in b["Situação Oficial"])
    recuperacao = sum(1 for b in boletim_rows if "Recuperação" in b["Situação Oficial"])
    reprovados_falta = sum(1 for b in boletim_rows if "Falta" in b["Situação Oficial"])

    k1, k2, k3, k4 = st.columns(4)
    k1.metric("Total de Alunos", total_alunos)
    k2.metric("Aprovados", f"{aprovados} ({aprovados/total_alunos*100:.0f}%)")
    k3.metric("Em Recuperação / Prova Final", f"{recuperacao} ({recuperacao/total_alunos*100:.0f}%)")
    k4.metric("Infrequência (< 75%)", f"{reprovados_falta}")

    # Exportação em CSV
    csv_bytes = df_boletim.to_csv(index=False).encode('utf-8-sig')
    st.download_button(
        label="📥 Exportar Boletim Oficial Consolidado em CSV / Excel",
        data=csv_bytes,
        file_name=f"Boletim_{turma_selecionada.replace(' ', '_')}.csv",
        mime="text/csv",
        use_container_width=True
    )
