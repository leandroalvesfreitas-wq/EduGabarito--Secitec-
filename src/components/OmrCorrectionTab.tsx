import React, { useState, useRef } from 'react';
import {
  Upload,
  CheckCircle2,
  XCircle,
  AlertCircle,
  HelpCircle,
  RefreshCw,
  FileText,
  Save,
  Wand2,
  Image as ImageIcon,
  Printer,
  ChevronRight,
  User,
  Sparkles,
  Camera,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  Student,
  OfficialKeyItem,
  CorrectionReport,
  QuestionResult,
  CurricularComponent,
} from '../types';
import { generateSimulatedAnswerSheet } from '../utils/sheetGenerator';

interface OmrCorrectionTabProps {
  students: Student[];
  currentClassId: string;
  selectedComponent?: CurricularComponent;
  selectedComponentId?: string;
  onSaveReportToStudent: (studentId: string, report: CorrectionReport) => void;
}

export const OmrCorrectionTab: React.FC<OmrCorrectionTabProps> = ({
  students,
  currentClassId,
  selectedComponent,
  selectedComponentId,
  onSaveReportToStudent,
}) => {
  // Exam Configuration
  const [examTitle, setExamTitle] = useState(
    selectedComponent
      ? `Avaliação Bimestral - ${selectedComponent.name}`
      : 'Avaliação Bimestral'
  );

  // Sync exam title when selectedComponent changes
  React.useEffect(() => {
    if (selectedComponent) {
      setExamTitle(`Avaliação Bimestral - ${selectedComponent.name}`);
    }
  }, [selectedComponent?.id]);
  const [totalQuestions, setTotalQuestions] = useState<number>(10);
  const [optionsCount, setOptionsCount] = useState<number>(5); // 4 = A-D, 5 = A-E
  const optionsList = optionsCount === 4 ? ['A', 'B', 'C', 'D'] : ['A', 'B', 'C', 'D', 'E'];

  // Official Key state
  const [officialKey, setOfficialKey] = useState<OfficialKeyItem[]>([
    { questionNumber: 1, correctOption: 'A' },
    { questionNumber: 2, correctOption: 'C' },
    { questionNumber: 3, correctOption: 'B' },
    { questionNumber: 4, correctOption: 'D' },
    { questionNumber: 5, correctOption: 'A' },
    { questionNumber: 6, correctOption: 'E' },
    { questionNumber: 7, correctOption: 'B' },
    { questionNumber: 8, correctOption: 'C' },
    { questionNumber: 9, correctOption: 'D' },
    { questionNumber: 10, correctOption: 'E' },
  ]);

  const [keyInputMode, setKeyInputMode] = useState<'grid' | 'text' | 'image'>('grid');
  const [keyTextString, setKeyTextString] = useState('');

  // Upload & Student Sheet State
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    students[0]?.id || ''
  );
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [imageMime, setImageMime] = useState<string>('image/jpeg');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isExtractingKey, setIsExtractingKey] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Correction Result
  const [currentReport, setCurrentReport] = useState<CorrectionReport | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const keyFileInputRef = useRef<HTMLInputElement>(null);

  // Helper: resize very large phone photos to max 1800px so OMR processing is fast and reliable
  const prepareFilePayload = (file: File): Promise<{ dataUrl: string; mime: string }> => {
    return new Promise((resolve, reject) => {
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Falha ao ler o arquivo selecionado.'));
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (!result) {
          reject(new Error('Arquivo vazio ou ilegível.'));
          return;
        }
        if (isPdf) {
          const normalizedPdf = result.startsWith('data:application/pdf')
            ? result
            : result.replace(/^data:[^;]*;/, 'data:application/pdf;');
          resolve({ dataUrl: normalizedPdf, mime: 'application/pdf' });
          return;
        }

        const img = new Image();
        img.onload = () => {
          const maxDim = 1800;
          if (img.width <= maxDim && img.height <= maxDim && file.size <= 1_500_000) {
            resolve({ dataUrl: result, mime: file.type || 'image/jpeg' });
            return;
          }
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve({ dataUrl: result, mime: file.type || 'image/jpeg' });
            return;
          }
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve({ dataUrl: canvas.toDataURL('image/jpeg', 0.9), mime: 'image/jpeg' });
        };
        img.onerror = () => resolve({ dataUrl: result, mime: file.type || 'image/jpeg' });
        img.src = result;
      };
      reader.readAsDataURL(file);
    });
  };

  // Update total questions in key if count changes
  const handleTotalQuestionsChange = (newCount: number) => {
    setTotalQuestions(newCount);
    setOfficialKey((prev) => {
      const next: OfficialKeyItem[] = [];
      for (let i = 1; i <= newCount; i++) {
        const existing = prev.find((k) => k.questionNumber === i);
        next.push(
          existing || {
            questionNumber: i,
            correctOption: optionsList[(i - 1) % optionsList.length],
          }
        );
      }
      return next;
    });
  };

  // Set single question in official key
  const setKeyOption = (questionNumber: number, option: string) => {
    setOfficialKey((prev) =>
      prev.map((k) => (k.questionNumber === questionNumber ? { ...k, correctOption: option } : k))
    );
  };

  // Generate a random answer key
  const handleRandomizeKey = () => {
    const letters = optionsList;
    const newKey: OfficialKeyItem[] = [];
    for (let i = 1; i <= totalQuestions; i++) {
      const randomLetter = letters[Math.floor(Math.random() * letters.length)];
      newKey.push({ questionNumber: i, correctOption: randomLetter });
    }
    setOfficialKey(newKey);
  };

  // Apply batch text string to key
  const handleApplyTextKey = () => {
    // Format could be 'ABCDE' or '1:A, 2:B'
    const clean = keyTextString.replace(/\s+/g, '');
    if (clean.includes(':') || clean.includes('-')) {
      const parts = clean.split(/[,;]/);
      const newKey = [...officialKey];
      parts.forEach((p) => {
        const [qStr, letter] = p.split(/[:=-]/);
        const qNum = parseInt(qStr, 10);
        if (qNum && letter && optionsList.includes(letter.toUpperCase())) {
          const idx = newKey.findIndex((k) => k.questionNumber === qNum);
          if (idx >= 0) newKey[idx].correctOption = letter.toUpperCase();
        }
      });
      setOfficialKey(newKey);
    } else {
      // Direct string of letters like "ACBDAE..."
      const upper = clean.toUpperCase();
      const newKey = [...officialKey];
      for (let i = 0; i < Math.min(upper.length, totalQuestions); i++) {
        const char = upper[i];
        if (optionsList.includes(char)) {
          newKey[i].correctOption = char;
        }
      }
      setOfficialKey(newKey);
    }
  };

  // Handle student answer sheet file upload (supports JPG, PNG, and PDF)
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setErrorMessage(null);
      setUploadedFileName(file.name);
      const { dataUrl, mime } = await prepareFilePayload(file);
      setImageMime(mime);
      setUploadedImage(dataUrl);
      setCurrentReport(null);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Erro ao carregar o arquivo do cartão-resposta.');
    }
  };

  // Generate simulated realistic student answer sheet
  const handleGenerateSimulatedSheet = (targetScorePct: number = 0.8) => {
    const targetStudent = students.find((s) => s.id === selectedStudentId) || students[0];
    const studentName = targetStudent?.name || 'Ana Carolina Souza';

    // Build marked answers matching ~targetScorePct of official key
    const marks: { [q: number]: string } = {};
    officialKey.forEach((k) => {
      const isCorrect = Math.random() < targetScorePct;
      if (isCorrect) {
        marks[k.questionNumber] = k.correctOption;
      } else {
        // pick another random option or leave blank
        if (Math.random() < 0.15) {
          // Leave blank
        } else {
          const wrongOpts = optionsList.filter((o) => o !== k.correctOption);
          marks[k.questionNumber] = wrongOpts[Math.floor(Math.random() * wrongOpts.length)];
        }
      }
    });

    const dataUrl = generateSimulatedAnswerSheet(
      studentName,
      examTitle,
      totalQuestions,
      optionsList,
      marks
    );

    setUploadedImage(dataUrl);
    setUploadedFileName(`Simulado_${studentName.replace(/\s+/g, '_')}.jpg`);
    setImageMime('image/jpeg');
    setCurrentReport(null);
    setErrorMessage(null);
  };

  // Call Server-Side Gemini Vision OMR
  const handleAnalyzeSheet = async () => {
    if (!uploadedImage) {
      setErrorMessage('Por favor, faça upload ou gere um exemplo de cartão-resposta primeiro.');
      return;
    }

    setIsAnalyzing(true);
    setErrorMessage(null);
    setSaveSuccess(false);

    try {
      const selectedStudent = students.find((s) => s.id === selectedStudentId);

      const response = await fetch('/api/analyze-sheet', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          imageBase64: uploadedImage,
          mimeType: imageMime,
          officialKey: officialKey,
          totalQuestions: totalQuestions,
          optionsPerQuestion: optionsCount,
          examTitle: examTitle,
          studentNameHint: selectedStudent?.name || '',
        }),
      });

      const rawText = await response.text();
      let data: any = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(`Resposta inesperada do servidor (HTTP ${response.status}). Tente novamente.`);
      }

      if (!response.ok || !data.success) {
        throw new Error(data.error || data.details || 'Falha ao processar o cartão com a IA.');
      }

      // Build structured report
      const report: CorrectionReport = {
        id: `rep-${Date.now()}`,
        studentId: selectedStudentId,
        detectedStudentName: data.detectedStudentName || selectedStudent?.name || 'Aluno Não Identificado',
        examTitle: examTitle,
        totalQuestions: data.totalQuestions || totalQuestions,
        totalCorrect: data.totalCorrect ?? 0,
        totalIncorrect: data.totalIncorrect ?? 0,
        totalBlank: data.totalBlank ?? 0,
        totalMultiple: data.totalMultiple ?? 0,
        proportionalGrade:
          data.proportionalGrade ?? Number((((data.totalCorrect ?? 0) / totalQuestions) * 10).toFixed(1)),
        answers: data.answers || [],
        pedagogicalFeedback:
          data.pedagogicalFeedback ||
          'O aluno demonstrou bom domínio geral dos conteúdos avaliados, com atenção recomendada nas questões erradas.',
        createdAt: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        imageThumbnail: imageMime === 'application/pdf' ? undefined : uploadedImage,
      };

      setCurrentReport(report);

      // Trigger confetti if high grade
      if (report.proportionalGrade >= 7.0) {
        try {
          confetti({
            particleCount: 50,
            spread: 60,
            origin: { y: 0.6 },
          });
        } catch (_) {}
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Erro ao conectar com a IA de correção.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Save report and grade to student
  const handleSaveToGradebook = () => {
    if (!currentReport) return;
    const studentToUpdate = selectedStudentId || students[0]?.id;
    if (studentToUpdate) {
      onSaveReportToStudent(studentToUpdate, currentReport);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    }
  };

  // Extract key from photo or PDF of answer key
  const handleKeyPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsExtractingKey(true);
    setErrorMessage(null);

    try {
      const { dataUrl, mime } = await prepareFilePayload(file);
      const res = await fetch('/api/extract-key-from-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: dataUrl,
          mimeType: mime,
          totalQuestions: totalQuestions,
          optionsPerQuestion: optionsCount,
        }),
      });
      const rawText = await res.text();
      let data: any = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(`Resposta inesperada do servidor (HTTP ${res.status}).`);
      }

      if (res.ok && data.success && Array.isArray(data.key) && data.key.length > 0) {
        const extractedMap = new Map<number, string>();
        data.key.forEach((item: any) => {
          const qn = Number(item.questionNumber);
          const opt = String(item.correctOption || '').toUpperCase().trim();
          if (qn >= 1 && optionsList.includes(opt)) {
            extractedMap.set(qn, opt);
          }
        });

        setOfficialKey((prev) => {
          const next: OfficialKeyItem[] = [];
          for (let i = 1; i <= totalQuestions; i++) {
            const existing = prev.find((k) => k.questionNumber === i);
            next.push({
              questionNumber: i,
              correctOption: extractedMap.get(i) || existing?.correctOption || optionsList[(i - 1) % optionsList.length],
            });
          }
          return next;
        });
        setKeyInputMode('grid');
      } else {
        setErrorMessage(data.error || 'Não foi possível ler as respostas do gabarito enviado.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Erro ao ler arquivo do gabarito.');
    } finally {
      setIsExtractingKey(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Guidance */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-200 border border-indigo-400/30 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
            Visão Computacional Multimodal (Gemini Vision AI)
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Correção Automática de Cartão-Resposta
          </h1>
          <p className="mt-2 text-indigo-100 text-sm sm:text-base leading-relaxed">
            Faça upload da foto ou escaneamento do cartão do aluno e informe o gabarito. O sistema lê as marcações com precisão, identifica acertos e erros, calcula a nota proporcional de 0 a 10 e gera um relatório individual pronto para o diário.
          </p>
        </div>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-3 text-sm">
          <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">Erro no processamento:</p>
            <p>{errorMessage}</p>
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            className="text-rose-500 hover:text-rose-700 text-xs font-bold"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Main Grid: Left Setup vs Right Result */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: Setup & Upload (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Card 1: Exam Settings */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
              <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-black">
                1
              </span>
              Parâmetros da Avaliação
            </h2>

            <div className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Título da Prova / Avaliação:
                </label>
                <input
                  type="text"
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  placeholder="Ex: Prova Mensal de Matemática"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Total de Questões:
                  </label>
                  <select
                    value={totalQuestions}
                    onChange={(e) => handleTotalQuestionsChange(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-semibold bg-white focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value={10}>10 Questões</option>
                    <option value={15}>15 Questões</option>
                    <option value={20}>20 Questões</option>
                    <option value={25}>25 Questões</option>
                    <option value={30}>30 Questões</option>
                    <option value={40}>40 Questões</option>
                    <option value={50}>50 Questões</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Alternativas por Questão:
                  </label>
                  <select
                    value={optionsCount}
                    onChange={(e) => setOptionsCount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-semibold bg-white focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value={5}>5 Letras (A, B, C, D, E)</option>
                    <option value={4}>4 Letras (A, B, C, D)</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Escala de Conversão:</span>
                <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
                  Proporcional 0.0 a 10.0
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Official Answer Key */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-black">
                  2
                </span>
                Gabarito Oficial do Professor
              </h2>
              <button
                type="button"
                onClick={handleRandomizeKey}
                className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1"
                title="Preencher com respostas aleatórias para teste rápido"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Sortear
              </button>
            </div>

            {/* Sub-tabs for Key input mode */}
            <div className="flex rounded-lg bg-slate-100 p-1 mb-4 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setKeyInputMode('grid')}
                className={`flex-1 py-1.5 rounded-md transition-all ${
                  keyInputMode === 'grid'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Grade Interativa
              </button>
              <button
                type="button"
                onClick={() => setKeyInputMode('text')}
                className={`flex-1 py-1.5 rounded-md transition-all ${
                  keyInputMode === 'text'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Digitar em Lote
              </button>
              <button
                type="button"
                onClick={() => setKeyInputMode('image')}
                className={`flex-1 py-1.5 rounded-md transition-all ${
                  keyInputMode === 'image'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Foto do Gabarito (IA)
              </button>
            </div>

            {/* Mode 1: Interactive Grid */}
            {keyInputMode === 'grid' && (
              <div className="max-h-56 overflow-y-auto pr-1 space-y-2 scrollbar-thin">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {officialKey.slice(0, totalQuestions).map((item) => (
                    <div
                      key={item.questionNumber}
                      className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200/80"
                    >
                      <span className="font-bold text-slate-700 w-8">
                        Q{item.questionNumber < 10 ? `0${item.questionNumber}` : item.questionNumber}:
                      </span>
                      <div className="flex gap-1">
                        {optionsList.map((opt) => {
                          const isSelected = item.correctOption === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setKeyOption(item.questionNumber, opt)}
                              className={`w-6 h-6 rounded-full text-[11px] font-bold transition-all ${
                                isSelected
                                  ? 'bg-indigo-600 text-white shadow-xs scale-105'
                                  : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-300'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Mode 2: Batch Text */}
            {keyInputMode === 'text' && (
              <div className="space-y-3 text-xs">
                <p className="text-slate-500">
                  Cole uma sequência direta (ex: <code className="bg-slate-100 px-1 py-0.5 rounded">ACBDAEBCDE</code>) ou formato por questão (ex: <code className="bg-slate-100 px-1 py-0.5 rounded">1:A, 2:C, 3:B</code>):
                </p>
                <textarea
                  rows={3}
                  value={keyTextString}
                  onChange={(e) => setKeyTextString(e.target.value)}
                  placeholder="Ex: ABCDEABCDE ou 1:A, 2:B, 3:C..."
                  className="w-full p-2.5 rounded-lg border border-slate-300 font-mono text-xs focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={handleApplyTextKey}
                  className="w-full py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold rounded-lg transition-colors"
                >
                  Aplicar ao Gabarito
                </button>
              </div>
            )}

            {/* Mode 3: Upload Photo or PDF of Key */}
            {keyInputMode === 'image' && (
              <div className="space-y-3 text-xs text-center p-4 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50">
                <input
                  type="file"
                  ref={keyFileInputRef}
                  onChange={handleKeyPhotoUpload}
                  accept="image/*,application/pdf"
                  className="hidden"
                />
                <ImageIcon className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="font-semibold text-slate-700">
                  Tire uma foto ou envie o PDF do gabarito preenchido
                </p>
                <button
                  type="button"
                  disabled={isExtractingKey}
                  onClick={() => keyFileInputRef.current?.click()}
                  className="px-4 py-2 bg-white text-indigo-600 border border-indigo-200 rounded-lg font-bold shadow-xs hover:bg-indigo-50 cursor-pointer"
                >
                  {isExtractingKey ? 'Extraindo respostas com IA...' : 'Selecionar Foto ou PDF do Gabarito'}
                </button>
              </div>
            )}
          </div>

          {/* Card 3: Student Sheet Upload */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-3">
              <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-black">
                3
              </span>
              Cartão-Resposta do Aluno
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Vincular ao Aluno da Turma:
                </label>
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-semibold bg-white focus:ring-2 focus:ring-indigo-500"
                >
                  {students.map((std) => (
                    <option key={std.id} value={std.id}>
                      Nº {std.rollNumber} • [{std.studentCode}] {std.name}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-400 mt-1">
                  A IA também tentará ler o nome manuscrito no cabeçalho do cartão.
                </p>
              </div>

              {/* Upload Dropzone */}
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*,application/pdf"
                className="hidden"
              />

              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-indigo-200 hover:border-indigo-400 bg-indigo-50/40 hover:bg-indigo-50/70 transition-all rounded-xl p-5 text-center cursor-pointer group"
              >
                <Upload className="w-8 h-8 text-indigo-500 mx-auto mb-2 group-hover:scale-110 transition-transform" />
                <p className="text-sm font-bold text-slate-800">
                  Clique para carregar Foto ou PDF do Cartão
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  JPG, PNG ou PDF (tire foto reta com o celular ou scanner)
                </p>
              </div>

              {/* Quick Simulator Buttons */}
              <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200 text-xs text-amber-900">
                <div className="flex items-center gap-1.5 font-bold mb-1">
                  <Wand2 className="w-4 h-4 text-amber-600" />
                  Sem cartão físico agora? Teste com 1 clique:
                </div>
                <p className="text-amber-800/90 text-[11px] mb-2.5">
                  Gere instantaneamente uma folha escaneada realista com bolinhas preenchidas a caneta:
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleGenerateSimulatedSheet(0.85)}
                    className="flex-1 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg transition-colors text-center shadow-xs"
                  >
                    Cartão Nota Alta (~8.5)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGenerateSimulatedSheet(0.5)}
                    className="flex-1 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold rounded-lg transition-colors text-center"
                  >
                    Cartão Nota Média (~5.0)
                  </button>
                </div>
              </div>

              {/* Action Button: Analyze */}
              <button
                type="button"
                disabled={isAnalyzing || !uploadedImage}
                onClick={handleAnalyzeSheet}
                className={`w-full py-3.5 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 shadow-md transition-all ${
                  isAnalyzing
                    ? 'bg-indigo-400 text-white cursor-wait'
                    : !uploadedImage
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200 active:scale-[0.99]'
                }`}
              >
                {isAnalyzing ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    <span>Lendo bolinhas com Gemini Vision...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    <span>Processar & Corrigir Cartão com IA</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Diagnostic & Results (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Card: Current Image / PDF Sheet Preview */}
          {uploadedImage ? (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-indigo-600" />
                  <span className="text-xs font-bold text-slate-800 truncate max-w-[260px]">
                    {uploadedFileName || 'Visualização do Cartão-Resposta Enviado'}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-slate-500">
                  {imageMime === 'application/pdf' ? 'Documento PDF' : 'Imagem'} •{' '}
                  {currentReport ? 'Corrigido' : 'Pronto para leitura'}
                </span>
              </div>
              <div className="p-4 bg-slate-900/5 flex items-center justify-center max-h-96 overflow-hidden">
                {imageMime === 'application/pdf' ? (
                  <iframe
                    src={uploadedImage}
                    title="Pré-visualização do Cartão PDF"
                    className="w-full h-80 rounded-lg border border-slate-200 bg-white"
                  />
                ) : (
                  <img
                    src={uploadedImage}
                    alt="Cartão-Resposta"
                    className="max-h-80 w-auto object-contain rounded-lg border border-slate-200 shadow-sm"
                  />
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 p-12 text-center text-slate-400">
              <ImageIcon className="w-12 h-12 mx-auto mb-3 opacity-40" />
              <h3 className="text-base font-bold text-slate-700">Nenhum cartão selecionado</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Faça o upload da foto do cartão do aluno ou clique em &quot;Teste com 1 clique&quot; para gerar um exemplo pré-preenchido.
              </p>
            </div>
          )}

          {/* Card: Correction Result / Scorecard */}
          {currentReport && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-md space-y-6 animate-fadeIn">
              {/* Header with Student Name & Big Score */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-indigo-600" />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Aluno(a) Avaliado(a)
                    </span>
                  </div>
                  <h3 className="text-xl font-extrabold text-slate-900 mt-0.5">
                    {currentReport.detectedStudentName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {currentReport.examTitle} • Corrigido às {currentReport.createdAt}
                  </p>
                </div>

                {/* Score Pill */}
                <div className="flex items-center gap-4 bg-gradient-to-r from-slate-50 to-indigo-50/50 p-3.5 rounded-2xl border border-indigo-100">
                  <div className="text-right">
                    <span className="text-[11px] font-bold text-indigo-700 block uppercase tracking-wider">
                      Nota Proporcional
                    </span>
                    <span className="text-xs text-slate-500 font-mono">
                      ({currentReport.totalCorrect}/{currentReport.totalQuestions}) × 10
                    </span>
                  </div>
                  <div
                    className={`text-3xl font-black px-4 py-2 rounded-xl text-white shadow-xs ${
                      currentReport.proportionalGrade >= 7.0
                        ? 'bg-emerald-600'
                        : currentReport.proportionalGrade >= 5.0
                        ? 'bg-amber-600'
                        : 'bg-rose-600'
                    }`}
                  >
                    {currentReport.proportionalGrade.toFixed(1)}
                  </div>
                </div>
              </div>

              {/* Counter Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-emerald-50 border border-emerald-200/80 rounded-xl p-3 text-center">
                  <div className="flex items-center justify-center gap-1 text-emerald-700 text-xs font-bold mb-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Acertos
                  </div>
                  <div className="text-2xl font-black text-emerald-800">
                    {currentReport.totalCorrect}
                  </div>
                  <span className="text-[10px] text-emerald-600 font-medium">
                    {((currentReport.totalCorrect / currentReport.totalQuestions) * 100).toFixed(0)}% da prova
                  </span>
                </div>

                <div className="bg-rose-50 border border-rose-200/80 rounded-xl p-3 text-center">
                  <div className="flex items-center justify-center gap-1 text-rose-700 text-xs font-bold mb-1">
                    <XCircle className="w-3.5 h-3.5" />
                    Erros
                  </div>
                  <div className="text-2xl font-black text-rose-800">
                    {currentReport.totalIncorrect}
                  </div>
                  <span className="text-[10px] text-rose-600 font-medium">
                    {((currentReport.totalIncorrect / currentReport.totalQuestions) * 100).toFixed(0)}% da prova
                  </span>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
                  <div className="flex items-center justify-center gap-1 text-slate-700 text-xs font-bold mb-1">
                    <HelpCircle className="w-3.5 h-3.5" />
                    Em Branco
                  </div>
                  <div className="text-2xl font-black text-slate-800">
                    {currentReport.totalBlank}
                  </div>
                  <span className="text-[10px] text-slate-500 font-medium">Sem resposta</span>
                </div>

                <div className="bg-amber-50 border border-amber-200/80 rounded-xl p-3 text-center">
                  <div className="flex items-center justify-center gap-1 text-amber-700 text-xs font-bold mb-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Rasuras
                  </div>
                  <div className="text-2xl font-black text-amber-800">
                    {currentReport.totalMultiple}
                  </div>
                  <span className="text-[10px] text-amber-600 font-medium">Dupla marcação</span>
                </div>
              </div>

              {/* AI Pedagogical Feedback */}
              <div className="bg-indigo-50/60 border border-indigo-200/70 rounded-xl p-4 text-xs text-indigo-950">
                <div className="flex items-center gap-2 font-bold text-indigo-900 mb-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  Diagnóstico Pedagógico da IA:
                </div>
                <p className="leading-relaxed">{currentReport.pedagogicalFeedback}</p>
              </div>

              {/* Question-by-Question Breakdown */}
              <div>
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                  Detalhamento Questão a Questão:
                </h4>
                <div className="max-h-64 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {currentReport.answers.map((ans) => {
                    const isCorrect = ans.isCorrect;
                    const isBlank = ans.markedOption === 'BLANK';
                    const isMultiple = ans.markedOption === 'MULTIPLE';

                    return (
                      <div
                        key={ans.questionNumber}
                        className={`flex items-center justify-between p-2.5 text-xs ${
                          isCorrect ? 'bg-emerald-50/30' : 'bg-rose-50/20'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-extrabold text-slate-700 w-8">
                            Q{ans.questionNumber < 10 ? `0${ans.questionNumber}` : ans.questionNumber}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-slate-500">Marcou:</span>
                            <span
                              className={`font-bold px-2 py-0.5 rounded-md ${
                                isCorrect
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : isBlank
                                  ? 'bg-slate-200 text-slate-700'
                                  : isMultiple
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {ans.markedOption}
                            </span>
                            <span className="text-slate-400">|</span>
                            <span className="text-slate-500">Gabarito:</span>
                            <span className="font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md">
                              {ans.correctOption}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {ans.observation && (
                            <span className="text-[11px] text-slate-400 hidden sm:inline">
                              {ans.observation}
                            </span>
                          )}
                          {isCorrect ? (
                            <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-md text-[11px]">
                              <CheckCircle2 className="w-3 h-3" />
                              Acertou
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-bold text-rose-700 bg-rose-100/70 px-2 py-0.5 rounded-md text-[11px]">
                              <XCircle className="w-3 h-3" />
                              {isBlank ? 'Em branco' : isMultiple ? 'Rasura' : 'Errou'}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Action Buttons: Save to Gradebook / Print Report */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleSaveToGradebook}
                  className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 text-sm"
                >
                  <Save className="w-4 h-4" />
                  Salvar Nota ({currentReport.proportionalGrade.toFixed(1)}) no Boletim
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors flex items-center justify-center gap-2 text-sm"
                >
                  <Printer className="w-4 h-4" />
                  Imprimir Ficha
                </button>
              </div>

              {saveSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold text-center animate-fadeIn">
                  🎉 Nota lançada com sucesso no diário escolar do aluno!
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
