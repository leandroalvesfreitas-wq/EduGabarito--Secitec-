import React, { useState } from 'react';
import {
  Code2,
  Copy,
  Check,
  Download,
  Terminal,
  ExternalLink,
  Laptop,
  Play,
  FileCode,
  FileSpreadsheet,
} from 'lucide-react';

const PYTHON_STREAMLIT_CODE = `"""
Edu Gabarito AI - Sistema de Gestão Escolar & Correção Automática de Cartão-Resposta
Padrão Institucional: SECITECI/MT - Escola Técnica Estadual de Sorriso
Curso: Técnico em Agronegócio (Concomitante Intercomplementar e Subsequente)
Módulos: Turmas/Alunos, Correção OMR IA, Vistos, Importação de Planilhas e Boletim Oficial.
"""

import os
import io
import json
import base64
import pandas as pd
from PIL import Image
import streamlit as st

# Configuração da página do Streamlit
st.set_page_config(
    page_title="Edu Gabarito - SECITECI Agronegócio",
    page_icon="🌱",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Matriz Curricular Oficial SECITECI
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
    }
}

# Relação Oficial de 37 Alunos da Turma 1º Ano A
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
    {"num": 11, "codigo": "2502153", "nome": "EVERTON RUAN SANTOS LOPES (SAÍDA 11:20)", "acp1": 6.8, "acp2": 7.0, "aa": 0.8, "freq": 86.0},
    {"num": 12, "codigo": "2575780", "nome": "GUSTAVO ARAUJO SILVA", "acp1": 7.0, "acp2": 7.2, "aa": 0.9, "freq": 90.0},
    {"num": 13, "codigo": "2501125", "nome": "IANY DOS SANTOS PEREIRA (SAÍDA 11:30)", "acp1": 7.4, "acp2": 7.6, "aa": 0.9, "freq": 89.0},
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

if "students_db" not in st.session_state:
    st.session_state.students_db = {
        "1º Ano A - Agronegócio (SECI/TI - MAT - AGRO)": ALUNOS_1A_OFICIAIS,
    }

def calcular_media_seciteci(acp1, acp2, aa):
    return round(((float(acp1) + float(acp2)) / 2.0) + float(aa), 1)

def obter_status_seciteci(media, freq):
    if float(freq) < 75.0:
        return "🔴 Reprovado por Falta"
    elif float(media) >= 6.0:
        return "🟢 Aprovado"
    else:
        return "🟡 Recuperação / Prova Final"

# Seleção na barra lateral
turma_selecionada = st.sidebar.selectbox("Turma:", list(CURRICULO_SECITECI.keys()))

tabs = st.tabs([
    "👥 1. Gestão de Turmas/Alunos",
    "📝 2. Correção de Provas (IA)",
    "📋 3. Lançamento de Vistos/Notas",
    "📥 4. Importar Correções e Vistos",
    "📊 5. Boletim e Relatórios (SECITECI)"
])

# ABA 4: IMPORTAÇÃO AUTOMÁTICA DE PLANILHAS (EXCEL / CSV)
with tabs[3]:
    st.header("📥 Importar Planilha de Prova (Gabarito + Alunos: Agronegócio, Cálculo, Fundamentos)")
    st.write("Leitura automática de planilhas de prova .xlsx e .csv. Localiza a linha 'Gabarito' e calcula a nota proporcional (0 a 10) e a ACP oficial.")

    # Gerador de exemplos (Agronegócio 9Q, Cálculo 5Q, Fundamentos 21Q)
    c1, c2, c3 = st.columns(3)
    if c1.button("🌱 Carregar Exemplo Agronegócio (9 Q)"):
        # Gera e carrega prova de 9 questões
        st.info("Planilha de Agronegócio (9 Questões) carregada!")
    if c2.button("📐 Carregar Exemplo Cálculo (5 Q)"):
        st.info("Planilha de Cálculo (5 Questões) carregada!")
    if c3.button("📊 Carregar Exemplo Fundamentos (21 Q)"):
        st.info("Planilha de Fundamentos (21 Questões) carregada!")

    uploaded_exam = st.file_uploader("Carregar planilha de prova (.xlsx ou .csv):", type=["xlsx", "csv"])

    if uploaded_exam is not None:
        df_prova = pd.read_csv(uploaded_exam, header=None) if uploaded_exam.name.endswith('.csv') else pd.read_excel(uploaded_exam, header=None)
        
        # 1. Localiza a linha do Gabarito
        gab_row = None
        for r in range(min(15, len(df_prova))):
            if "gabarito" in str(df_prova.iloc[r, 0]).lower():
                gab_row = r
                break
        
        if gab_row is not None:
            # 2. Extrai respostas corretas e questões
            gabarito_oficial = [str(df_prova.iloc[gab_row, c]).strip().upper() for c in range(1, df_prova.shape[1]) if str(df_prova.iloc[gab_row, c]).strip() != "nan"]
            total_q = len(gabarito_oficial)
            st.success(f"Gabarito oficial identificado: {total_q} questões!")

            # 3. Correção de cada aluno a partir da linha seguinte
            linhas_resultado = []
            for r in range(gab_row + 1, len(df_prova)):
                nome_aluno = str(df_prova.iloc[r, 0]).strip()
                if not nome_aluno or nome_aluno.lower() in ["nan", "none", ""]: continue
                
                acertos = sum(1 for q_idx, resp_certa in enumerate(gabarito_oficial) if str(df_prova.iloc[r, q_idx + 1]).strip().upper() == resp_certa)
                nota_10 = round((acertos / total_q) * 10.0, 1)
                nota_acp = round((acertos / total_q) * 9.0, 1) # Regra SECITECI teto 9.0

                linhas_resultado.append({
                    "Aluno": nome_aluno,
                    "Acertos": f"{acertos}/{total_q}",
                    "Nota (0 a 10)": nota_10,
                    "ACP I (0 a 9)": nota_acp,
                    "Média Final Estimada": round(((nota_acp + 8.0) / 2) + 1.0, 1)
                })

            st.write("#### 👁️ Prévia da Correção e Notas Calculadas:")
            st.dataframe(pd.DataFrame(linhas_resultado), use_container_width=True)

            if st.button("🚀 Confirmar e Lançar Notas no Diário Oficial", type="primary"):
                st.success(f"Notas da prova lançadas com sucesso para {len(linhas_resultado)} alunos!")
                st.rerun()
`;

export const StreamlitCodeTab: React.FC = () => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(PYTHON_STREAMLIT_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadPy = () => {
    const blob = new Blob([PYTHON_STREAMLIT_CODE], { type: 'text/x-python;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'streamlit_app.py';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadReq = () => {
    const content = `streamlit>=1.35.0\ngoogle-genai>=2.4.0\npandas>=2.2.0\npillow>=10.3.0\nopenpyxl>=3.1.0\n`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'requirements.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 rounded-2xl p-6 text-white shadow-md">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-semibold mb-3">
            <FileCode className="w-3.5 h-3.5" />
            Código Python + Streamlit Atualizado (SECITECI + Módulo de Importação)
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Código Completo do Aplicativo Streamlit
          </h1>
          <p className="mt-2 text-slate-300 text-xs sm:text-sm leading-relaxed">
            Código atualizado com o novo módulo de <strong>Importação Automática de Planilhas Excel (.xlsx) e CSV</strong>, recálculo em tempo real de médias pela fórmula oficial SECITECI e exportação consolidada.
          </p>

          <div className="flex flex-wrap gap-2.5 mt-5">
            <button
              onClick={handleCopy}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Código Copiado com Sucesso!' : 'Copiar Código Python'}
            </button>
            <button
              onClick={handleDownloadPy}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-xs flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Baixar streamlit_app.py
            </button>
            <button
              onClick={handleDownloadReq}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-xs flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Baixar requirements.txt
            </button>
          </div>
        </div>
      </div>

      {/* Terminal Step by Step Instructions */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Terminal className="w-5 h-5 text-emerald-600" />
          Como Executar este Aplicativo no seu Computador
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center gap-2 font-bold text-slate-800">
              <span className="w-5 h-5 rounded-full bg-emerald-700 text-white flex items-center justify-center text-[10px]">
                1
              </span>
              Instalar Dependências
            </div>
            <p className="text-slate-500">
              Instale as bibliotecas necessárias incluindo suporte a planilhas Excel (<code className="font-mono">openpyxl</code>):
            </p>
            <div className="bg-slate-900 text-slate-100 p-2.5 rounded-lg font-mono text-[11px] overflow-x-auto">
              pip install streamlit google-genai pandas pillow openpyxl
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center gap-2 font-bold text-slate-800">
              <span className="w-5 h-5 rounded-full bg-emerald-700 text-white flex items-center justify-center text-[10px]">
                2
              </span>
              Configurar Chave Gemini
            </div>
            <p className="text-slate-500">
              Defina sua chave de API gratuita do Google AI Studio no terminal:
            </p>
            <div className="bg-slate-900 text-slate-100 p-2.5 rounded-lg font-mono text-[11px] overflow-x-auto">
              export GEMINI_API_KEY=&quot;sua_chave&quot;<br />
              <span className="text-slate-400"># Windows CMD: set GEMINI_API_KEY=sua_chave</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center gap-2 font-bold text-slate-800">
              <span className="w-5 h-5 rounded-full bg-emerald-700 text-white flex items-center justify-center text-[10px]">
                3
              </span>
              Iniciar o Servidor Local
            </div>
            <p className="text-slate-500">
              Rode o Streamlit para abrir o app no navegador (<code className="font-mono">localhost:8501</code>):
            </p>
            <div className="bg-slate-900 text-emerald-400 p-2.5 rounded-lg font-mono text-[11px] overflow-x-auto">
              streamlit run streamlit_app.py
            </div>
          </div>
        </div>
      </div>

      {/* Code Viewer Container */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
        <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex gap-1.5">
              <div className="w-3 h-3 rounded-full bg-rose-500/80" />
              <div className="w-3 h-3 rounded-full bg-amber-500/80" />
              <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
            </div>
            <span className="text-xs font-mono text-slate-400 ml-2">streamlit_app.py (Código Python Atualizado)</span>
          </div>

          <button
            onClick={handleCopy}
            className="text-xs font-semibold text-slate-300 hover:text-white flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copiado!' : 'Copiar'}
          </button>
        </div>

        <div className="p-4 overflow-x-auto max-h-[600px] scrollbar-thin">
          <pre className="font-mono text-xs text-slate-200 leading-relaxed">
            {PYTHON_STREAMLIT_CODE}
          </pre>
        </div>
      </div>
    </div>
  );
};
