import React, { useState, useEffect } from 'react';
import {
  Printer,
  Download,
  Settings2,
  FileText,
  CheckCircle2,
  HelpCircle,
  Sparkles,
  Info,
  Check,
  GraduationCap,
  Users,
  Loader2,
  Eye,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { ClassRoom, Student, CurricularComponent } from '../types';
import { generateSimulatedAnswerSheet } from '../utils/sheetGenerator';

interface PrintableSheetTabProps {
  currentClass: ClassRoom;
  students?: Student[];
  selectedComponent?: CurricularComponent;
}

export const PrintableSheetTab: React.FC<PrintableSheetTabProps> = ({
  currentClass,
  students = [],
  selectedComponent,
}) => {
  const [schoolName, setSchoolName] = useState('SECITECI/MT - ETEC Sorriso');
  const [examName, setExamName] = useState(
    selectedComponent
      ? `Avaliação - ${selectedComponent.name}`
      : 'Avaliação Bimestral - Agronegócio'
  );
  const [teacherName, setTeacherName] = useState('Prof. Leandro Alves Freitas');
  const [totalQuestions, setTotalQuestions] = useState<number>(20);
  const [optionsCount, setOptionsCount] = useState<number>(5);
  const [studentOption, setStudentOption] = useState<'blank' | 'named'>('blank');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [customStudentName, setCustomStudentName] = useState('');

  // Status & Feedback states
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  const classStudents = students.filter((s) => s.classId === currentClass.id);

  // When class or component changes, adapt defaults
  useEffect(() => {
    if (selectedComponent) {
      setExamName(`Avaliação - ${selectedComponent.name}`);
    }
  }, [selectedComponent?.id]);

  const options = optionsCount === 4 ? ['A', 'B', 'C', 'D'] : ['A', 'B', 'C', 'D', 'E'];

  // Decide layout columns for screen preview
  const numCols = totalQuestions <= 15 ? 1 : totalQuestions <= 30 ? 2 : 3;
  const perCol = Math.ceil(totalQuestions / numCols);

  // Determine current active student name for the sheet
  const getActiveStudentLabel = () => {
    if (studentOption === 'named') {
      if (selectedStudentId) {
        const found = classStudents.find((s) => s.id === selectedStudentId);
        if (found) return `${found.rollNumber} - ${found.name}`;
      }
      return customStudentName.trim();
    }
    return '';
  };

  /**
   * Helper to build the high-resolution A4 jsPDF instance
   */
  const buildJsPdfDocument = (): { doc: jsPDF; fileName: string; dataUrl: string } => {
    const studentLabel = getActiveStudentLabel();
    const dataUrl = generateSimulatedAnswerSheet(
      studentLabel,
      examName,
      totalQuestions,
      options,
      {},
      schoolName,
      currentClass.name,
      teacherName
    );

    if (!dataUrl) {
      throw new Error('Não foi possível gerar a folha gabarito no canvas.');
    }

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pageWidth = 210;
    const pageHeight = 297;
    const margin = 10;
    const printWidth = pageWidth - margin * 2; // 190 mm

    const imgProps = doc.getImageProperties(dataUrl);
    let finalWidth = printWidth;
    let finalHeight = (imgProps.height * printWidth) / imgProps.width;
    let posX = margin;
    let posY = margin;

    // Scale to fit within A4 boundaries without clipping
    if (finalHeight > pageHeight - margin * 2) {
      finalHeight = pageHeight - margin * 2;
      finalWidth = (imgProps.width * finalHeight) / imgProps.height;
      posX = (pageWidth - finalWidth) / 2;
    } else {
      posY = (pageHeight - finalHeight) / 2;
    }

    doc.addImage(dataUrl, 'JPEG', posX, posY, finalWidth, finalHeight, undefined, 'FAST');

    const cleanClassName = currentClass.name.replace(/[^a-zA-Z0-9]/g, '_');
    const fileName = `Folha_Gabarito_${totalQuestions}Q_${cleanClassName}.pdf`;

    return { doc, fileName, dataUrl };
  };

  /**
   * 1. SALVAR EM PDF E IMPRIMIR (Função solicitada pelo usuário)
   * Gera o PDF A4, faz o download automático e aciona a impressão de forma segura.
   */
  const handleSavePdfAndPrint = () => {
    setIsProcessing(true);
    setStatusMessage(null);

    try {
      const { doc, fileName } = buildJsPdfDocument();

      // 1. Download do arquivo PDF diretamente
      doc.save(fileName);

      // 2. Acionar diálogo de impressão via iframe isolado com o blob do PDF
      try {
        const blob = doc.output('blob');
        const blobUrl = URL.createObjectURL(blob);
        const printFrame = document.createElement('iframe');
        printFrame.style.position = 'fixed';
        printFrame.style.right = '0';
        printFrame.style.bottom = '0';
        printFrame.style.width = '0';
        printFrame.style.height = '0';
        printFrame.style.border = '0';
        printFrame.src = blobUrl;
        document.body.appendChild(printFrame);

        printFrame.onload = () => {
          setTimeout(() => {
            try {
              printFrame.contentWindow?.focus();
              printFrame.contentWindow?.print();
            } catch (iframeErr) {
              // Se iframe tiver restrição, tentar window.print()
              try {
                window.print();
              } catch (wErr) {}
            }
          }, 300);
        };
      } catch (blobErr) {
        // Fallback para impressão nativa da página
        try {
          window.print();
        } catch (printErr) {}
      }

      setStatusMessage({
        type: 'success',
        text: `Folha Gabarito salva e baixada em PDF com sucesso! Arquivo: "${fileName}". A caixa de impressão também foi acionada.`,
      });
    } catch (err: any) {
      console.error('Erro ao salvar em PDF/imprimir:', err);
      // Fallback garantido: tenta imprimir na tela
      try {
        window.print();
      } catch (e) {}
      setStatusMessage({
        type: 'error',
        text: `Erro ao gerar PDF: ${err.message || 'Falha ao processar'}. Tente a opção Baixar Imagem (.PNG).`,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  /**
   * 2. APENAS BAIXAR ARQUIVO PDF
   */
  const handleDownloadOnlyPDF = () => {
    setIsProcessing(true);
    setStatusMessage(null);

    try {
      const { doc, fileName } = buildJsPdfDocument();
      doc.save(fileName);

      setStatusMessage({
        type: 'success',
        text: `Arquivo PDF "${fileName}" baixado com sucesso em formato padrão A4!`,
      });
    } catch (err: any) {
      console.error('Erro ao baixar PDF:', err);
      setStatusMessage({
        type: 'error',
        text: `Erro ao baixar PDF: ${err.message}.`,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  /**
   * 3. BAIXAR EM IMAGEM (.PNG)
   */
  const handleDownloadImage = () => {
    try {
      const studentLabel = getActiveStudentLabel();
      const dataUrl = generateSimulatedAnswerSheet(
        studentLabel,
        examName,
        totalQuestions,
        options,
        {},
        schoolName,
        currentClass.name,
        teacherName
      );

      if (!dataUrl) {
        alert('Não foi possível gerar a imagem.');
        return;
      }

      const link = document.createElement('a');
      link.href = dataUrl;
      const cleanClassName = currentClass.name.replace(/[^a-zA-Z0-9]/g, '_');
      link.download = `Folha_Gabarito_${totalQuestions}Q_${cleanClassName}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setStatusMessage({
        type: 'success',
        text: `Imagem de alta resolução (.PNG) baixada com sucesso!`,
      });
    } catch (err: any) {
      console.error('Erro ao baixar imagem:', err);
      setStatusMessage({
        type: 'error',
        text: `Erro ao baixar imagem: ${err.message}`,
      });
    }
  };

  /**
   * 4. IMPRIMIR DIRETAMENTE VIA NAVEGADOR
   */
  const handleDirectPrint = () => {
    try {
      window.print();
    } catch (e: any) {
      handleSavePdfAndPrint();
    }
  };

  return (
    <div className="space-y-6">
      {/* Control Banner (hidden on print) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
              <Printer className="w-5 h-5 text-emerald-700" />
            </span>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                Baixar e Imprimir Folha de Gabarito
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Cartão-resposta oficial padronizado com alinhamento OMR e marcadores de canto para correção por IA.
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
          {/* Botão Principal solicitado pelo usuário: Salvar em PDF / Imprimir */}
          <button
            type="button"
            onClick={handleSavePdfAndPrint}
            disabled={isProcessing}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-extrabold rounded-xl text-xs sm:text-sm shadow-md flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            title="Gera o arquivo PDF pronto em formato A4, baixa imediatamente e aciona a impressão"
          >
            {isProcessing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Printer className="w-4 h-4" />
            )}
            <span>Salvar em PDF / Imprimir</span>
          </button>

          {/* Botão Baixar Arquivo PDF (.PDF) */}
          <button
            type="button"
            onClick={handleDownloadOnlyPDF}
            disabled={isProcessing}
            className="px-3.5 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-300 font-extrabold rounded-xl text-xs sm:text-sm shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
            title="Baixar apenas o arquivo PDF A4 diretamente na sua máquina"
          >
            <FileText className="w-4 h-4 text-blue-700" />
            <span>Baixar PDF (.PDF)</span>
          </button>

          {/* Botão Baixar Imagem (.PNG) */}
          <button
            type="button"
            onClick={handleDownloadImage}
            className="px-3.5 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 font-extrabold rounded-xl text-xs sm:text-sm shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer"
            title="Baixar imagem em altíssima definição (1200px) pronta para compartilhar ou imprimir"
          >
            <Download className="w-4 h-4 text-emerald-700" />
            <span>Baixar Imagem (.PNG)</span>
          </button>
        </div>
      </div>

      {/* Status & Feedback Toast */}
      {statusMessage && (
        <div
          className={`p-4 rounded-xl text-xs font-bold flex items-center justify-between gap-2 print:hidden animate-fadeIn ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 border border-emerald-300 text-emerald-900'
              : statusMessage.type === 'error'
              ? 'bg-rose-50 border border-rose-300 text-rose-900'
              : 'bg-blue-50 border border-blue-300 text-blue-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMessage.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-slate-500 hover:text-slate-800 text-[11px] underline cursor-pointer"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Explanatory Help Card */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-5 shadow-sm border border-slate-800 print:hidden">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300 shrink-0 mt-0.5">
            <HelpCircle className="w-5 h-5" />
          </div>
          <div className="space-y-2 text-xs">
            <h2 className="font-extrabold text-sm sm:text-base text-white">
              Como funciona o Salvamento em PDF e Impressão da Folha?
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-slate-300 pt-1">
              <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                <div className="font-bold text-indigo-300 flex items-center gap-1.5 mb-1">
                  <Printer className="w-4 h-4" />
                  1. Salvar em PDF / Imprimir
                </div>
                <p className="leading-relaxed">
                  Gera o documento no formato padrão A4, baixa o arquivo <strong>.pdf</strong> diretamente no seu computador e abre a caixa de diálogo de impressão automaticamente.
                </p>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                <div className="font-bold text-blue-300 flex items-center gap-1.5 mb-1">
                  <FileText className="w-4 h-4" />
                  2. Baixar PDF (.PDF)
                </div>
                <p className="leading-relaxed">
                  Gera e baixa o arquivo PDF com 1 clique direto na pasta de Downloads, sem abrir caixas de impressão do navegador.
                </p>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                <div className="font-bold text-emerald-400 flex items-center gap-1.5 mb-1">
                  <Download className="w-4 h-4" />
                  3. Baixar Imagem (.PNG)
                </div>
                <p className="leading-relaxed">
                  Exporta a folha em formato de imagem em altíssima resolução (1200x1600px), excelente para recortar, inserir no Word ou imprimir individualmente.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Settings Grid (hidden on print) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 print:hidden">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Settings2 className="w-4 h-4 text-slate-500" />
            <h3 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">
              Personalizar Cartão-Resposta
            </h3>
          </div>
          <span className="text-[11px] text-slate-400">
            Turma: <strong>{currentClass.name}</strong>
          </span>
        </div>

        {/* Quick Question Presets */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-2">
            Quantidade de Questões na Prova:
          </label>
          <div className="flex flex-wrap gap-2">
            {[5, 10, 15, 20, 25, 30, 40, 50].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setTotalQuestions(num)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  totalQuestions === num
                    ? 'bg-indigo-600 text-white shadow-xs ring-2 ring-indigo-400/40'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {num} Questões
              </button>
            ))}
          </div>
        </div>

        {/* Form Fields Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs pt-2">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Instituição / Escola:</label>
            <input
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-slate-300 font-bold focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Título da Prova:</label>
            <input
              type="text"
              value={examName}
              onChange={(e) => setExamName(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-slate-300 font-bold focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Professor(a):</label>
            <input
              type="text"
              value={teacherName}
              onChange={(e) => setTeacherName(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-slate-300 font-bold focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Alternativas por Questão:</label>
            <select
              value={optionsCount}
              onChange={(e) => setOptionsCount(Number(e.target.value))}
              className="w-full p-2.5 rounded-lg border border-slate-300 font-bold bg-white focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value={5}>5 Alternativas (A, B, C, D, E)</option>
              <option value={4}>4 Alternativas (A, B, C, D)</option>
            </select>
          </div>
        </div>

        {/* Student name customization */}
        <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-bold text-slate-700">Preenchimento do Aluno:</span>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="studentOption"
                checked={studentOption === 'blank'}
                onChange={() => setStudentOption('blank')}
                className="text-indigo-600 focus:ring-indigo-500"
              />
              <span>Em branco (Para o aluno preencher à mão)</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="studentOption"
                checked={studentOption === 'named'}
                onChange={() => setStudentOption('named')}
                className="text-indigo-600 focus:ring-indigo-500"
              />
              <span>Personalizar com Aluno da Turma</span>
            </label>
          </div>

          {studentOption === 'named' && (
            <div className="flex items-center gap-2">
              {classStudents.length > 0 ? (
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-bold text-slate-800 text-xs"
                >
                  <option value="">Selecione o aluno...</option>
                  {classStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      Nº {s.rollNumber} - {s.name} ({s.studentCode})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  placeholder="Nome do aluno..."
                  value={customStudentName}
                  onChange={(e) => setCustomStudentName(e.target.value)}
                  className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold"
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* The Printable Paper Preview (styled for screen and print) */}
      <div className="bg-white rounded-2xl border border-slate-300 p-8 shadow-lg max-w-4xl mx-auto print:border-none print:shadow-none print:p-0 print:max-w-none">
        {/* Corner registration markers for OMR */}
        <div className="relative border-4 border-slate-900 p-6 rounded-lg bg-white">
          {/* Top Corner Markers */}
          <div className="absolute top-2 left-2 w-6 h-6 bg-slate-900" />
          <div className="absolute top-2 right-2 w-6 h-6 bg-slate-900" />

          {/* Header Box */}
          <div className="border-2 border-slate-800 p-4 rounded-md mb-4 text-center">
            <h2 className="text-xl font-black tracking-wider text-slate-900 uppercase">
              {schoolName}
            </h2>
            <h3 className="text-sm font-bold text-slate-700 uppercase mt-0.5">
              CARTÃO-RESPOSTA OFICIAL • {examName}
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              {currentClass.name} • {currentClass.course} • {teacherName}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-300 text-xs font-bold text-left">
              <div>
                ALUNO(A):{' '}
                <span className="inline-block border-b-2 border-slate-400 w-44 font-mono">
                  {getActiveStudentLabel() || '____________________________'}
                </span>
              </div>
              <div>
                Nº:{' '}
                <span className="inline-block border-b-2 border-slate-400 w-16 text-center font-mono">
                  {studentOption === 'named' && selectedStudentId
                    ? classStudents.find((s) => s.id === selectedStudentId)?.rollNumber || ''
                    : ''}
                </span>
              </div>
              <div>
                DATA: ____/____/2026
              </div>
            </div>
          </div>

          {/* Instructions Box */}
          <div className="bg-slate-100 border border-slate-300 p-2.5 rounded text-center text-xs font-bold text-slate-800 mb-6">
            INSTRUÇÕES: Preencha completamente o círculo com caneta preta ou azul (●). Não rasure nem dobre esta folha.
          </div>

          {/* Question Columns Grid */}
          <div
            className={`grid gap-6 ${
              numCols === 1
                ? 'grid-cols-1 max-w-md mx-auto'
                : numCols === 2
                ? 'grid-cols-2'
                : 'grid-cols-3'
            }`}
          >
            {Array.from({ length: numCols }).map((_, colIdx) => {
              const startQ = colIdx * perCol + 1;
              const endQ = Math.min((colIdx + 1) * perCol, totalQuestions);

              return (
                <div key={colIdx} className="space-y-2">
                  {Array.from({ length: endQ - startQ + 1 }).map((_, rIdx) => {
                    const qNum = startQ + rIdx;
                    return (
                      <div
                        key={qNum}
                        className="flex items-center justify-between p-1.5 rounded bg-slate-50 border border-slate-200"
                      >
                        <span className="font-mono font-black text-xs text-slate-800 w-8">
                          {qNum < 10 ? `0${qNum}` : qNum}.
                        </span>
                        <div className="flex items-center gap-2">
                          {options.map((opt) => (
                            <div
                              key={opt}
                              className="w-6 h-6 rounded-full border-2 border-slate-800 flex items-center justify-center text-[11px] font-bold text-slate-800 bg-white"
                            >
                              {opt}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* Bottom Barcode / Footer */}
          <div className="mt-8 pt-4 border-t-2 border-slate-800 text-center text-[10px] text-slate-500 font-mono flex items-center justify-between">
            <span>OMR-EDU-SCAN v2.5</span>
            <span>PROVA PADRONIZADA COM ALINHAMENTO AUTOMÁTICO</span>
            <span>CHAVE: {totalQuestions}Q-{optionsCount}OP</span>
          </div>

          {/* Bottom Corner Markers */}
          <div className="absolute bottom-2 left-2 w-6 h-6 bg-slate-900" />
          <div className="absolute bottom-2 right-2 w-6 h-6 bg-slate-900" />
        </div>
      </div>
    </div>
  );
};
