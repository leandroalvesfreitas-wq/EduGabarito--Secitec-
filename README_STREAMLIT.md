# EduGabarito AI - Sistema de Gestão Escolar & Correção de Cartão-Resposta

Aplicativo em **Python + Streamlit + Google Gemini Vision API** desenvolvido para professores gerenciarem suas turmas com correção automatizada de cartões-resposta (OMR), diário de vistos/atividades e cálculo do boletim escolar.

---

## 🚀 Funcionalidades Principais

1. **Correção Automática de Cartão-Resposta (Multimodal):**
   - Leitura de fotos ou PDFs de cartões-resposta (folhas de respostas com bolinhas A, B, C, D, E).
   - Suporte a qualquer número de questões (10, 15, 20, 50, etc.).
   - Conversão proporcional para a escala de **0 a 10** e escala oficial da **ACP I (teto 9,0)**.
   - Relatório detalhado questão a questão com parecer pedagógico.

2. **Importação Automática de Planilhas de Prova (.xlsx e .csv):**
   - Leitura direta com `pandas` de arquivos de prova das disciplinas (Agronegócio, Cálculo, Fundamentos, etc.).
   - Detecção automática da linha com a palavra **Gabarito**.
   - Identificação das colunas de questões (1, 2, 3...) e respostas de cada aluno.
   - Comparação *case-insensitive* e cálculo de nota proporcional (0 a 10) para qualquer quantidade de questões (5, 9, 21...).
   - Atribuição automática à ACP e recálculo instantâneo das médias (`[(ACP I + ACP II) / 2] + AA`).

3. **Gestão de Atividades e Vistos:**
   - Registro de vistos em tarefas de casa, participação e trabalhos.
   - Cálculo automático da nota consolidada do bimestre.

4. **Cálculo da Média e Boletim Consolidado (SECITECI):**
   - Regra Oficial: `Média = [(ACP I + ACP II) / 2] + AA`.
   - Status automático: **Aprovado** (>= 6,0), **Recuperação** ou **Reprovado por Falta** (< 75%).
   - Exportação para planilha CSV / Excel.

---

## 🛠️ Como Executar no seu Computador

### 1. Pré-requisitos
- Python 3.9 ou superior instalado ([python.org](https://www.python.org/downloads/)).

### 2. Instalação das Bibliotecas
Abra o terminal na pasta do projeto e execute:
```bash
pip install -r requirements.txt
```
Ou manualmente:
```bash
pip install streamlit google-genai pandas pillow openpyxl
```

### 3. Configurar sua Chave Gemini
Obtenha uma chave gratuita no [Google AI Studio](https://aistudio.google.com/).

- **No Windows (Prompt de Comando):**
  ```cmd
  set GEMINI_API_KEY=sua_chave_aqui
  ```
- **No Windows (PowerShell):**
  ```powershell
  $env:GEMINI_API_KEY="sua_chave_aqui"
  ```
- **No Linux / macOS:**
  ```bash
  export GEMINI_API_KEY="sua_chave_aqui"
  ```

*(Alternativamente, você pode digitar a chave diretamente na barra lateral do app).*

### 4. Rodar a Aplicação
```bash
streamlit run streamlit_app.py
```
O aplicativo abrirá automaticamente no seu navegador em `http://localhost:8501`.
