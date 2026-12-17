import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

// Support large image payloads (e.g. high-resolution photos of answer sheets)
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Server-side Google GenAI initialization with User-Agent header as required
const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({
  apiKey: apiKey || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

/**
 * Health check
 */
app.get('/api/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

// Helper: call Gemini with exponential backoff retry and fallback model on transient 503/429 errors
async function generateContentWithRetry(params: {
  contents: any;
  config?: any;
  primaryModel?: string;
  fallbackModel?: string;
}) {
  const {
    contents,
    config,
    primaryModel = 'gemini-4-hydrogen',
    fallbackModel = 'gemini-3.1-flash-lite',
  } = params;

  const modelsToTry = [primaryModel, primaryModel, fallbackModel];
  let lastError: any = null;

  for (let attempt = 0; attempt < modelsToTry.length; attempt++) {
    const model = modelsToTry[attempt];
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        ...(config ? { config } : {}),
      });
      return response;
    } catch (err: any) {
      lastError = err;
      const status = err?.status || err?.code || 0;
      const msg = String(err?.message || err || '');
      const isTransient =
        status === 503 ||
        status === 429 ||
        status === 500 ||
        msg.includes('503') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('high demand') ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('429');

      console.warn(
        `[Gemini attempt ${attempt + 1}/${modelsToTry.length}] model=${model} failed:`,
        msg.slice(0, 220)
      );

      if (!isTransient && attempt === 0) {
        // Non-transient error (e.g. invalid argument or bad MIME), still try fallback once if model 404
        const isNotFound = status === 404 || msg.includes('NOT_FOUND');
        if (!isNotFound) throw err;
      }

      if (attempt < modelsToTry.length - 1) {
        const delayMs = 900 * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }

  throw lastError;
}

function parseJsonSafely(rawText: string | undefined): any {
  const cleaned = (rawText || '{}')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return JSON.parse(cleaned || '{}');
}

function formatGeminiError(err: any): { statusCode: number; error: string; details: string } {
  const rawMsg = err?.message || String(err);
  if (rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('403')) {
    return {
      statusCode: 403,
      error: 'Chave da API Gemini inválida ou sem permissão. Verifique Settings > Secrets.',
      details: rawMsg,
    };
  }
  if (rawMsg.includes('503') || rawMsg.includes('UNAVAILABLE') || rawMsg.includes('high demand')) {
    return {
      statusCode: 503,
      error: 'Os servidores de IA estão com alta demanda temporária. Tente novamente em alguns segundos.',
      details: rawMsg,
    };
  }
  if (rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED')) {
    return {
      statusCode: 429,
      error: 'Limite temporário de requisições da API atingido. Aguarde alguns segundos e tente novamente.',
      details: rawMsg,
    };
  }
  return {
    statusCode: 500,
    error: 'Falha ao processar o cartão-resposta com a IA.',
    details: rawMsg,
  };
}

/**
 * Endpoint 1: Analyze student answer sheet (OMR) using Gemini Vision
 */
app.post('/api/analyze-sheet', async (req: Request, res: Response) => {
  try {
    const {
      imageBase64,
      mimeType = 'image/jpeg',
      officialKey, // Array of { questionNumber: number, correctOption: string }
      totalQuestions = 10,
      optionsPerQuestion = 5, // 4 for A-D, 5 for A-E
      examTitle = 'Avaliação Escolar',
      studentNameHint = '',
    } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'Nenhuma imagem ou PDF de cartão-resposta foi enviado.' });
    }

    if (!process.env.GEMINI_API_KEY && !apiKey) {
      return res.status(500).json({
        error: 'Chave GEMINI_API_KEY não configurada no ambiente.',
      });
    }

    // Clean base64 string if it contains data URI prefix
    let cleanBase64 = imageBase64;
    let actualMime = mimeType;
    if (imageBase64.includes(';base64,')) {
      const parts = imageBase64.split(';base64,');
      actualMime = parts[0].replace('data:', '') || mimeType;
      cleanBase64 = parts[1];
    }

    if (!actualMime || actualMime === 'application/octet-stream') {
      actualMime = cleanBase64.startsWith('JVBERi') ? 'application/pdf' : 'image/jpeg';
    }

    const validOptions = optionsPerQuestion === 4 ? ['A', 'B', 'C', 'D'] : ['A', 'B', 'C', 'D', 'E'];
    const optionsList = validOptions.join(', ');
    const officialKeyList: { questionNumber: number; correctOption: string }[] = Array.isArray(officialKey)
      ? officialKey
      : [];

    const officialKeySummary =
      officialKeyList.length > 0
        ? officialKeyList
            .slice(0, totalQuestions)
            .map((k) => `Q${k.questionNumber}:${k.correctOption}`)
            .join(', ')
        : 'Não fornecido explicitamente';

    const systemPrompt = `Você é um sistema especialista em visão computacional e OMR (Optical Mark Recognition) para correção de cartões-resposta escolares (fotos de celular ou PDFs digitalizados como CamScanner).
Sua missão é ler com extrema precisão as marcações feitas à caneta ou lápis para as questões de 1 a ${totalQuestions} (alternativas possíveis: ${optionsList}), identificar o nome do aluno se estiver preenchido no cabeçalho, e comparar com o gabarito oficial.

GABARITO OFICIAL FORNECIDO:
${officialKeySummary}

INSTRUÇÕES RIGOROSAS DE LEITURA VISUAL (OMR):
1. Observe todas as colunas de questões da folha (ex: Q01-Q10 na coluna esquerda, Q11-Q20 na coluna direita, etc.). Mesmo que a folha tenha mais questões impressas (ex: 20 linhas), analise cuidadosamente da questão 1 até a questão ${totalQuestions}.
2. Para cada questão de 1 até ${totalQuestions}, olhe cada círculo (${optionsList}) na respectiva linha:
   - Uma alternativa é MARCADA se o círculo estiver preenchido/pintado/escurecido à caneta azul/preta ou lápis, com 'X' ou risco forte dentro do círculo.
   - Se NENHUM círculo estiver marcado na linha da questão, retorne markedOption = "BLANK".
   - Se DOIS OU MAIS círculos estiverem preenchidos/rasurados na mesma questão, retorne markedOption = "MULTIPLE".
   - Caso contrário, retorne exatamente a letra em maiúsculo (${optionsList}).
3. Não confunda a letra impressa fina dentro do círculo vazio com uma marcação preenchida! Círculo vazio tem fundo branco/claro e apenas a letra impressa no centro; círculo marcado está pintado/escurecido.
4. No campo detectedStudentName, leia o nome manuscrito após "ALUNO(A):" se estiver preenchido; se a linha estiver em branco, use "${studentNameHint || 'Aluno Não Identificado'}".
5. Gere um parecer pedagógico breve (2 a 3 frases) em português.`;

    const response = await generateContentWithRetry({
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: actualMime,
              data: cleanBase64,
            },
          },
          {
            text: `Analise este cartão-resposta escolar da avaliação "${examTitle}".
Quantidade de questões a corrigir: ${totalQuestions} (Q1 até Q${totalQuestions}).
Alternativas válidas por questão: ${optionsList}.
Nome cadastrado/sugerido: "${studentNameHint}".

Retorne o JSON estritamente conforme o schema especificado.`,
          },
        ],
      },
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detectedStudentName: {
              type: Type.STRING,
              description: 'Nome do aluno lido no cabeçalho do cartão, ou o nome sugerido se não houver nome escrito.',
            },
            totalQuestions: {
              type: Type.INTEGER,
              description: 'Total de questões analisadas.',
            },
            answers: {
              type: Type.ARRAY,
              description: 'Lista com o resultado detalhado de cada questão de 1 a N.',
              items: {
                type: Type.OBJECT,
                properties: {
                  questionNumber: { type: Type.INTEGER },
                  markedOption: {
                    type: Type.STRING,
                    description: 'Opção marcada pelo aluno: A, B, C, D, E, BLANK ou MULTIPLE.',
                  },
                  correctOption: {
                    type: Type.STRING,
                    description: 'Gabarito oficial para esta questão.',
                  },
                  isCorrect: {
                    type: Type.BOOLEAN,
                    description: 'True se o aluno acertou, False caso contrário.',
                  },
                  status: {
                    type: Type.STRING,
                    description: 'CORRECT, INCORRECT, BLANK ou MULTIPLE.',
                  },
                  observation: {
                    type: Type.STRING,
                    description: 'Breve nota visual sobre a marcação (ex: "Círculo preenchido", "Em branco", "Rasura").',
                  },
                },
                required: ['questionNumber', 'markedOption', 'correctOption', 'isCorrect', 'status'],
              },
            },
            totalCorrect: { type: Type.INTEGER },
            totalBlank: { type: Type.INTEGER },
            totalMultiple: { type: Type.INTEGER },
            totalIncorrect: { type: Type.INTEGER },
            proportionalGrade: { type: Type.NUMBER },
            pedagogicalFeedback: {
              type: Type.STRING,
              description: 'Parecer pedagógico sintetizado em português sobre o desempenho do aluno.',
            },
          },
          required: [
            'totalQuestions',
            'answers',
            'totalCorrect',
            'totalIncorrect',
            'proportionalGrade',
            'pedagogicalFeedback',
          ],
        },
      },
    });

    const parsedData = parseJsonSafely(response.text);

    // Deterministic verification of all answers against officialKey so counts and grade are 100% exact
    const rawAnswers: any[] = Array.isArray(parsedData.answers) ? parsedData.answers : [];
    const normalizedAnswers = [];
    let totalCorrect = 0;
    let totalBlank = 0;
    let totalMultiple = 0;
    let totalIncorrect = 0;

    for (let q = 1; q <= totalQuestions; q++) {
      const aiItem = rawAnswers.find((a) => Number(a.questionNumber) === q);
      const keyItem = officialKeyList.find((k) => Number(k.questionNumber) === q);
      const correctOption = (keyItem?.correctOption || aiItem?.correctOption || 'A').toUpperCase().trim();

      let marked = String(aiItem?.markedOption || 'BLANK').toUpperCase().trim();
      if (marked === '' || marked === 'N/A' || marked === 'NONE' || marked === 'EM BRANCO') {
        marked = 'BLANK';
      } else if (marked.includes('MULT') || marked.includes('RASUR')) {
        marked = 'MULTIPLE';
      } else if (!validOptions.includes(marked) && marked !== 'BLANK' && marked !== 'MULTIPLE') {
        // Check if string contains a single valid letter like "D)" or "Letra D"
        const letterMatch = marked.match(new RegExp(`\\b([${validOptions.join('')}])\\b`));
        marked = letterMatch ? letterMatch[1] : 'BLANK';
      }

      const isBlank = marked === 'BLANK';
      const isMultiple = marked === 'MULTIPLE';
      const isCorrect = !isBlank && !isMultiple && marked === correctOption;

      if (isCorrect) totalCorrect++;
      else if (isBlank) totalBlank++;
      else if (isMultiple) totalMultiple++;
      else totalIncorrect++;

      const status = isCorrect ? 'CORRECT' : isBlank ? 'BLANK' : isMultiple ? 'MULTIPLE' : 'INCORRECT';

      normalizedAnswers.push({
        questionNumber: q,
        markedOption: marked,
        correctOption,
        isCorrect,
        status,
        observation: aiItem?.observation || (isBlank ? 'Em branco' : isMultiple ? 'Dupla marcação' : 'Leitura OMR'),
      });
    }

    const computedGrade = totalQuestions > 0 ? Number(((totalCorrect / totalQuestions) * 10).toFixed(1)) : 0;

    return res.json({
      success: true,
      detectedStudentName: parsedData.detectedStudentName || studentNameHint || 'Aluno Não Identificado',
      totalQuestions,
      answers: normalizedAnswers,
      totalCorrect,
      totalBlank,
      totalMultiple,
      totalIncorrect,
      proportionalGrade: computedGrade,
      pedagogicalFeedback:
        parsedData.pedagogicalFeedback ||
        `O aluno acertou ${totalCorrect} de ${totalQuestions} questões, obtendo nota ${computedGrade.toFixed(1)}.`,
    });
  } catch (err: any) {
    console.error('Erro ao processar cartão com Gemini:', err);
    const formatted = formatGeminiError(err);
    return res.status(formatted.statusCode).json({
      error: formatted.error,
      details: formatted.details,
    });
  }
});

/**
 * Endpoint 2: Extract official answer key from an image or PDF of an answer key sheet
 */
app.post('/api/extract-key-from-image', async (req: Request, res: Response) => {
  try {
    const { imageBase64, mimeType = 'image/jpeg', totalQuestions = 10, optionsPerQuestion = 5 } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'Nenhuma imagem ou PDF de gabarito enviada.' });
    }

    let cleanBase64 = imageBase64;
    let actualMime = mimeType;
    if (imageBase64.includes(';base64,')) {
      const parts = imageBase64.split(';base64,');
      actualMime = parts[0].replace('data:', '') || mimeType;
      cleanBase64 = parts[1];
    }

    if (!actualMime || actualMime === 'application/octet-stream') {
      actualMime = cleanBase64.startsWith('JVBERi') ? 'application/pdf' : 'image/jpeg';
    }

    const validOptions = optionsPerQuestion === 4 ? ['A', 'B', 'C', 'D'] : ['A', 'B', 'C', 'D', 'E'];

    const response = await generateContentWithRetry({
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: actualMime,
              data: cleanBase64,
            },
          },
          {
            text: `Você é um assistente escolar especialista em OMR. Extraia o gabarito oficial desta folha (imagem ou PDF).
Esperamos até ${totalQuestions} questões (alternativas válidas: ${validOptions.join(', ')}).
Para cada questão marcada no cartão, identifique o número da questão (1..${totalQuestions}) e a letra marcada (${validOptions.join(', ')}).
Se uma questão estiver em branco, não invente resposta — foque nas questões efetivamente marcadas ou preenchidas.
Retorne no formato JSON com lista de { questionNumber: number, correctOption: string }.`,
          },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detectedTitle: { type: Type.STRING },
            totalQuestionsDetected: { type: Type.INTEGER },
            key: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  questionNumber: { type: Type.INTEGER },
                  correctOption: { type: Type.STRING },
                },
                required: ['questionNumber', 'correctOption'],
              },
            },
          },
          required: ['key'],
        },
      },
    });

    const parsed = parseJsonSafely(response.text);
    return res.json({ success: true, ...parsed });
  } catch (err: any) {
    console.error('Erro ao extrair gabarito:', err);
    const formatted = formatGeminiError(err);
    return res.status(formatted.statusCode).json({
      error: formatted.error,
      details: formatted.details,
    });
  }
});

/**
 * Endpoint 3: Generate diagnostic class report
 */
app.post('/api/generate-class-report', async (req: Request, res: Response) => {
  try {
    const { className, subject, studentsResults, gradingCriteria } = req.body;

    const prompt = `Como Especialista em Educação e Coordenador Pedagógico, analise os seguintes resultados da turma "${className}" na disciplina "${subject}":
Dados dos alunos: ${JSON.stringify(studentsResults)}
Critérios de avaliação: ${JSON.stringify(gradingCriteria)}

Forneça um relatório pedagógico conciso em português, estruturado em:
1. Visão Geral do Rendimento da Turma (média, taxa de aprovação).
2. Diagnóstico de Dificuldades (questões ou conteúdos que exigem retomada).
3. Recomendações de Intervenção Pedagógica (estratégias práticas para o professor antes do fechamento do bimestre).`;

    const response = await generateContentWithRetry({
      contents: prompt,
    });

    return res.json({
      success: true,
      report: response.text,
    });
  } catch (err: any) {
    console.error('Erro ao gerar relatório da turma:', err);
    const formatted = formatGeminiError(err);
    return res.status(formatted.statusCode).json({
      error: formatted.error,
      details: formatted.details,
    });
  }
});

// Production static assets or Vite middleware for dev
async function setupViteOrStatic() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }
}

setupViteOrStatic().then(() => {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EduGabarito backend listening on port ${PORT}`);
  });
});
