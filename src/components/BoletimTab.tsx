import React, { useState } from 'react';
import {
  BarChart3,
  Download,
  Printer,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Eye,
  FileSpreadsheet,
  Award,
  Search,
  Filter,
  GraduationCap,
  BookOpen,
  Layers,
} from 'lucide-react';
import {
  Student,
  ClassRoom,
  GradingConfig,
  CurricularComponent,
  getStudentComponentGrade,
} from '../types';

interface BoletimTabProps {
  students: Student[];
  currentClass: ClassRoom;
  selectedComponent?: CurricularComponent;
  selectedComponentId?: string;
  onSelectComponent?: (id: string) => void;
  gradingConfig: GradingConfig;
  onUpdateGradingConfig: (config: GradingConfig) => void;
  onUpdateStudentGradeField: (
    studentId: string,
    field: 'acp1' | 'acp2' | 'aa' | 'attendancePercentage' | 'recuperacao',
    value: number,
    componentId?: string
  ) => void;
}

export const BoletimTab: React.FC<BoletimTabProps> = ({
  students,
  currentClass,
  selectedComponent,
  selectedComponentId,
  onSelectComponent,
  gradingConfig,
  onUpdateGradingConfig,
  onUpdateStudentGradeField,
}) => {
  const activeComponent =
    selectedComponent ||
    currentClass.components.find((c) => c.id === selectedComponentId) ||
    currentClass.components[0];
  const activeComponentId =
    activeComponent?.id || selectedComponentId || currentClass.components[0]?.id;

  const [viewMode, setViewMode] = useState<'discipline' | 'multidisciplinary'>('discipline');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'APPROVED' | 'RECOVERY' | 'FAILED_FREQ'>('ALL');
  const [selectedStudentForModal, setSelectedStudentForModal] = useState<Student | null>(null);

  const [aiReportModalOpen, setAiReportModalOpen] = useState(false);
  const [aiReportContent, setAiReportContent] = useState('');
  const [isGeneratingAiReport, setIsGeneratingAiReport] = useState(false);

  // Filter students for the active class
  const classStudents = students.filter((s) => s.classId === currentClass.id);

  // SECITECI Official Formula: Media = [(ACP I + ACP II) / 2] + AA
  const computeSeciteciAverage = (student: Student, componentId?: string): number => {
    const compId = componentId || activeComponentId;
    const cg = getStudentComponentGrade(student, compId);
    const acp1 = Math.min(9.0, Math.max(0, cg.acp1));
    const acp2 = Math.min(9.0, Math.max(0, cg.acp2));
    const aa = Math.min(1.0, Math.max(0, cg.aa));

    const media = ((acp1 + acp2) / 2) + aa;
    return Number(media.toFixed(1));
  };

  // Helper to determine status based on SECITECI resolution
  const getSeciteciStatus = (
    student: Student,
    componentId?: string
  ): {
    label: string;
    code: 'APPROVED' | 'RECOVERY' | 'FAILED_FREQ';
    colorClass: string;
    icon: any;
    desc: string;
  } => {
    const compId = componentId || activeComponentId;
    const cg = getStudentComponentGrade(student, compId);
    const media = computeSeciteciAverage(student, compId);
    const freq = cg.attendancePercentage;

    if (freq < gradingConfig.minimumAttendance) {
      return {
        label: 'Reprovado por Falta',
        code: 'FAILED_FREQ',
        colorClass: 'bg-rose-100 text-rose-800 border-rose-300',
        icon: XCircle,
        desc: `Frequência ${freq}% inferior ao mínimo de 75% exigido.`,
      };
    }

    if (media >= gradingConfig.passingGrade) {
      return {
        label: 'Aprovado',
        code: 'APPROVED',
        colorClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        icon: CheckCircle2,
        desc: `Média ${media.toFixed(1)} igual ou superior a 6,0.`,
      };
    }

    return {
      label: 'Recuperação / Prova Final',
      code: 'RECOVERY',
      colorClass: 'bg-amber-100 text-amber-800 border-amber-300',
      icon: AlertTriangle,
      desc: `Média ${media.toFixed(1)} abaixo de 6,0. Direito a estudos de recuperação paralela / prova final.`,
    };
  };

  // Filter and search
  const filteredStudents = classStudents.filter((student) => {
    const matchesSearch =
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.studentCode.includes(searchTerm);
    const st = getSeciteciStatus(student);

    if (!matchesSearch) return false;
    if (statusFilter === 'ALL') return true;
    return st.code === statusFilter;
  });

  // Statistics KPIs
  const totalCount = classStudents.length;
  const averages = classStudents.map((s) => computeSeciteciAverage(s));
  const classGeneralAverage =
    totalCount > 0 ? (averages.reduce((a, b) => a + b, 0) / totalCount).toFixed(1) : '0.0';

  const approvedCount = classStudents.filter((s) => getSeciteciStatus(s).code === 'APPROVED').length;
  const recoveryCount = classStudents.filter((s) => getSeciteciStatus(s).code === 'RECOVERY').length;
  const failedFreqCount = classStudents.filter((s) => getSeciteciStatus(s).code === 'FAILED_FREQ').length;

  const approvalRate = totalCount > 0 ? ((approvedCount / totalCount) * 100).toFixed(0) : '0';

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      'Nº Chamada',
      'Código de Matrícula',
      'Nome do Aluno',
      'Turma',
      'Componente Curricular',
      'ACP I (Max 9.0)',
      'ACP II (Max 9.0)',
      'AA (Max 1.0)',
      'Média Final',
      'Frequência %',
      'Situação Oficial SECITECI',
    ];

    const rows = classStudents.map((s) => {
      const compGrade = getStudentComponentGrade(s, activeComponentId);
      const avg = computeSeciteciAverage(s, activeComponentId);
      const st = getSeciteciStatus(s, activeComponentId);
      return [
        s.rollNumber,
        `"${s.studentCode}"`,
        `"${s.name}"`,
        `"${currentClass.name}"`,
        `"${activeComponent?.name || currentClass.course}"`,
        compGrade.acp1.toFixed(1),
        compGrade.acp2.toFixed(1),
        compGrade.aa.toFixed(1),
        avg.toFixed(1),
        `${compGrade.attendancePercentage}%`,
        `"${st.label}"`,
      ].join(',');
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Boletim_${currentClass.name.replace(/\s+/g, '_')}_SECITECI.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Generate Class Pedagogical Report via Gemini
  const handleGenerateClassAiReport = async () => {
    setIsGeneratingAiReport(true);
    setAiReportModalOpen(true);
    setAiReportContent('Processando dados pedagógicos da turma conforme o PPC do curso Técnico em Agronegócio...');

    try {
      const resultsPayload = classStudents.map((s) => ({
        codigo: s.studentCode,
        nome: s.name,
        acp1: s.acp1,
        acp2: s.acp2,
        aa: s.aa,
        mediaFinal: computeSeciteciAverage(s),
        frequencia: s.attendancePercentage,
        status: getSeciteciStatus(s).label,
      }));

      const res = await fetch('/api/generate-class-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          className: currentClass.name,
          subject: selectedComponent?.name || currentClass.course,
          studentsResults: resultsPayload,
          gradingCriteria: {
            formula: 'Média = [(ACP I + ACP II) / 2] + AA',
            passingGrade: 6.0,
            minimumAttendance: 75.0,
          },
        }),
      });

      const data = await res.json();
      if (data.success && data.report) {
        setAiReportContent(data.report);
      } else {
        setAiReportContent('Não foi possível gerar o parecer pedagógico no momento.');
      }
    } catch (e: any) {
      setAiReportContent('Erro ao comunicar com a IA pedagógica.');
    } finally {
      setIsGeneratingAiReport(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Actions */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
              <BarChart3 className="w-5 h-5" />
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Boletim Consolidado • Padrão Oficial SECITECI/MT
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {currentClass.name} • {activeComponent ? activeComponent.name : currentClass.course} • {currentClass.bimester}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleGenerateClassAiReport}
            className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center gap-1.5 transition-colors border border-emerald-300 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-emerald-600" />
            Parecer da Turma (IA)
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Imprimir Boletim
          </button>
        </div>
      </div>

      {/* Active Curricular Component Indicator & Switcher */}
      {currentClass && currentClass.components.length > 0 && (
        <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white rounded-2xl p-4 shadow-md border border-slate-800">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    Componente Curricular / Disciplina:
                  </span>
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-500/30 text-emerald-200 border border-emerald-400/30 font-bold">
                    {activeComponent?.code}
                  </span>
                </div>
                <h2 className="text-base sm:text-lg font-extrabold text-white">
                  {activeComponent?.name}
                </h2>
                <p className="text-[11px] text-slate-300">
                  {activeComponent?.workloadHours} horas • {activeComponent?.workloadLessons} aulas • Carga horária oficial SECITECI/MT
                </p>
              </div>
            </div>

            {/* Quick Switcher dropdown & View Mode Toggle */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center bg-slate-800/90 rounded-xl p-1 border border-slate-700">
                <button
                  type="button"
                  onClick={() => setViewMode('discipline')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    viewMode === 'discipline'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Disciplina Ativa
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('multidisciplinary')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                    viewMode === 'multidisciplinary'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  Conselho (Todas)
                </button>
              </div>

              <select
                value={activeComponentId}
                onChange={(e) => onSelectComponent && onSelectComponent(e.target.value)}
                className="bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-400 cursor-pointer max-w-[240px] truncate"
              >
                {currentClass.components.map((comp) => (
                  <option key={comp.id} value={comp.id} className="bg-slate-900 text-white">
                    {comp.code} - {comp.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick clickable chips for all disciplines */}
          <div className="mt-3 pt-3 border-t border-slate-800/80 flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            <span className="text-[11px] text-slate-400 font-bold shrink-0 mr-1">Disciplinas da Matriz:</span>
            {currentClass.components.map((comp) => {
              const isSelected = comp.id === activeComponentId;
              return (
                <button
                  key={comp.id}
                  type="button"
                  onClick={() => onSelectComponent && onSelectComponent(comp.id)}
                  className={`shrink-0 px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-600 text-white shadow-xs ring-1 ring-emerald-400'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700/60'
                  }`}
                >
                  <span className="font-mono text-[10px] opacity-80">{comp.code}</span>
                  <span className="truncate max-w-[130px]">{comp.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Média Geral
          </span>
          <div className="text-2xl font-black text-emerald-700 mt-0.5">
            {classGeneralAverage}
          </div>
          <span className="text-[10px] text-slate-500">Média da turma no componente</span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Aprovação
          </span>
          <div className="text-2xl font-black text-emerald-600 mt-0.5">
            {approvalRate}%
          </div>
          <span className="text-[10px] text-emerald-700 font-medium">
            {approvedCount} de {totalCount} alunos
          </span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Recuperação / PF
          </span>
          <div className="text-2xl font-black text-amber-600 mt-0.5">
            {recoveryCount}
          </div>
          <span className="text-[10px] text-amber-700 font-medium">Média abaixo de 6,0</span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Infrequência
          </span>
          <div className="text-2xl font-black text-rose-600 mt-0.5">
            {failedFreqCount}
          </div>
          <span className="text-[10px] text-rose-700 font-medium">Frequência &lt; 75%</span>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs col-span-2 lg:col-span-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Total Matriculado
          </span>
          <div className="text-2xl font-black text-slate-800 mt-0.5">
            {totalCount}
          </div>
          <span className="text-[10px] text-slate-500">Alunos no diário oficial</span>
        </div>
      </div>

      {/* Official SECITECI Formula Card */}
      <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-slate-50 rounded-2xl border border-emerald-200 p-5 shadow-xs text-xs space-y-2">
        <div className="flex items-center gap-2 text-emerald-950 font-bold">
          <GraduationCap className="w-4 h-4 text-emerald-700" />
          <span>Fórmula Regimental Oficial de Avaliação (SECITECI/MT - PPC Agronegócio)</span>
        </div>
        <div className="bg-white p-3 rounded-xl border border-emerald-200 font-mono text-xs sm:text-sm text-emerald-900 font-bold text-center">
          Média Final = [ (ACP I + ACP II) ÷ 2 ] + AA
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-slate-600 pt-1 text-[11px]">
          <div>
            <strong>ACP I (Max 9,0):</strong> Provas escritas discursivas/objetivas (OMR)
          </div>
          <div>
            <strong>ACP II (Max 9,0):</strong> Exercícios, relatórios, seminários e vistos
          </div>
          <div>
            <strong>AA (Max 1,0):</strong> Avaliação Atitudinal (assiduidade, disciplina, interesse)
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Buscar por nome ou código..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="flex items-center gap-1.5 self-start sm:self-auto text-xs font-semibold">
          <span className="text-slate-400 mr-1 flex items-center gap-1">
            <Filter className="w-3 h-3" /> Filtrar:
          </span>
          <button
            onClick={() => setStatusFilter('ALL')}
            className={`px-2.5 py-1 rounded-lg cursor-pointer ${
              statusFilter === 'ALL'
                ? 'bg-slate-800 text-white'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            Todos ({classStudents.length})
          </button>
          <button
            onClick={() => setStatusFilter('APPROVED')}
            className={`px-2.5 py-1 rounded-lg cursor-pointer ${
              statusFilter === 'APPROVED'
                ? 'bg-emerald-600 text-white'
                : 'bg-white text-emerald-700 hover:bg-emerald-50 border border-emerald-200'
            }`}
          >
            Aprovados ({approvedCount})
          </button>
          <button
            onClick={() => setStatusFilter('RECOVERY')}
            className={`px-2.5 py-1 rounded-lg cursor-pointer ${
              statusFilter === 'RECOVERY'
                ? 'bg-amber-600 text-white'
                : 'bg-white text-amber-700 hover:bg-amber-50 border border-amber-200'
            }`}
          >
            Recuperação ({recoveryCount})
          </button>
          <button
            onClick={() => setStatusFilter('FAILED_FREQ')}
            className={`px-2.5 py-1 rounded-lg cursor-pointer ${
              statusFilter === 'FAILED_FREQ'
                ? 'bg-rose-600 text-white'
                : 'bg-white text-rose-700 hover:bg-rose-50 border border-rose-200'
            }`}
          >
            Infrequência ({failedFreqCount})
          </button>
        </div>
      </div>

      {/* Main Gradebook or Multidisciplinary View */}
      {viewMode === 'multidisciplinary' ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-700" />
                Quadro Multidisciplinar de Rendimento Escolar (Conselho de Classe)
              </h2>
              <p className="text-xs text-slate-500">
                Visualização simultânea das médias dos alunos em todos os {currentClass.components.length} componentes da matriz curricular
              </p>
            </div>
            <span className="text-xs text-slate-400 font-medium">Média mínima de aprovação: 6,0</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[900px]">
              <thead className="bg-slate-100 text-[10px] font-extrabold uppercase text-slate-600 tracking-wider sticky top-0 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 w-12 text-center">Nº</th>
                  <th className="py-2.5 px-3">Nome do Aluno</th>
                  {currentClass.components.map((comp) => (
                    <th
                      key={comp.id}
                      className={`py-2.5 px-2 text-center min-w-[70px] ${
                        comp.id === activeComponentId ? 'bg-emerald-100/70 text-emerald-900 font-black' : ''
                      }`}
                      title={comp.name}
                    >
                      <div className="font-mono text-[10px]">{comp.code}</div>
                    </th>
                  ))}
                  <th className="py-2.5 px-3 text-center bg-slate-200 font-black text-slate-900">
                    Média Geral
                  </th>
                  <th className="py-2.5 px-3 text-center">Situação Geral</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((std) => {
                  let totalAvg = 0;
                  let hasRecovery = false;
                  currentClass.components.forEach((comp) => {
                    const avg = computeSeciteciAverage(std, comp.id);
                    totalAvg += avg;
                    if (avg < 6.0) hasRecovery = true;
                  });
                  const overallAvg = (totalAvg / currentClass.components.length).toFixed(1);

                  return (
                    <tr key={std.id} className="hover:bg-slate-50/80">
                      <td className="py-2 px-3 text-center font-bold text-slate-400">
                        {std.rollNumber}
                      </td>
                      <td className="py-2 px-3 font-bold text-slate-900 truncate max-w-[200px]">
                        {std.name}
                      </td>
                      {currentClass.components.map((comp) => {
                        const avg = computeSeciteciAverage(std, comp.id);
                        const isApproved = avg >= 6.0;
                        const isSelectedComp = comp.id === activeComponentId;
                        return (
                          <td
                            key={comp.id}
                            className={`py-2 px-2 text-center font-bold ${
                              isSelectedComp ? 'bg-emerald-50/40' : ''
                            } ${isApproved ? 'text-slate-800' : 'text-rose-600'}`}
                          >
                            <span
                              className={`px-1.5 py-0.5 rounded text-[11px] font-mono ${
                                isApproved
                                  ? 'bg-slate-100 text-slate-800'
                                  : 'bg-rose-100 text-rose-700 font-black'
                              }`}
                            >
                              {avg.toFixed(1)}
                            </span>
                          </td>
                        );
                      })}
                      <td className="py-2 px-3 text-center font-black text-emerald-800 bg-slate-50 font-mono text-xs">
                        {overallAvg}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            !hasRecovery
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {!hasRecovery ? 'Aprovado em Todas' : 'Dependência/Rec'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold uppercase text-slate-500 tracking-wider">
                  <th className="py-3 px-3 w-12 text-center">Nº</th>
                  <th className="py-3 px-3 w-28">Código</th>
                  <th className="py-3 px-4">Nome do Aluno</th>
                  <th className="py-3 px-3 text-center w-24">ACP I (0-9)</th>
                  <th className="py-3 px-3 text-center w-24">ACP II (0-9)</th>
                  <th className="py-3 px-3 text-center w-20">AA (0-1)</th>
                  <th className="py-3 px-4 text-center bg-emerald-50/50 text-emerald-950 font-black">Média Final</th>
                  <th className="py-3 px-3 text-center">Frequência</th>
                  <th className="py-3 px-4 text-center">Situação Oficial</th>
                  <th className="py-3 px-3 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredStudents.map((student) => {
                  const compGrade = getStudentComponentGrade(student, activeComponentId);
                  const acp1 = compGrade.acp1;
                  const acp2 = compGrade.acp2;
                  const aa = compGrade.aa;
                  const freq = compGrade.attendancePercentage;
                  const finalAvg = computeSeciteciAverage(student, activeComponentId);
                  const statusObj = getSeciteciStatus(student, activeComponentId);
                  const StatusIcon = statusObj.icon;

                  return (
                    <tr key={student.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-3 text-center font-bold text-slate-400">
                        {student.rollNumber < 10 ? `0${student.rollNumber}` : student.rollNumber}
                      </td>
                      <td className="py-3 px-3 font-mono font-semibold text-slate-600">
                        {student.studentCode}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">
                        <div>{student.name}</div>
                        {student.notes && (
                          <div className="text-[10px] text-slate-400 font-normal truncate max-w-xs">
                            {student.notes}
                          </div>
                        )}
                      </td>

                      {/* ACP I */}
                      <td className="py-3 px-3 text-center">
                        <input
                          type="number"
                          min="0"
                          max="9.0"
                          step="0.1"
                          value={acp1}
                          onChange={(e) =>
                            onUpdateStudentGradeField(
                              student.id,
                              'acp1',
                              Math.min(9.0, Math.max(0, parseFloat(e.target.value) || 0)),
                              activeComponentId
                            )
                          }
                          className="w-14 text-center font-bold text-xs bg-slate-50 border border-slate-300 rounded-lg py-1 px-1 focus:ring-2 focus:ring-emerald-500"
                        />
                      </td>

                      {/* ACP II */}
                      <td className="py-3 px-3 text-center">
                        <input
                          type="number"
                          min="0"
                          max="9.0"
                          step="0.1"
                          value={acp2}
                          onChange={(e) =>
                            onUpdateStudentGradeField(
                              student.id,
                              'acp2',
                              Math.min(9.0, Math.max(0, parseFloat(e.target.value) || 0)),
                              activeComponentId
                            )
                          }
                          className="w-14 text-center font-bold text-xs bg-slate-50 border border-slate-300 rounded-lg py-1 px-1 focus:ring-2 focus:ring-emerald-500"
                        />
                      </td>

                      {/* AA */}
                      <td className="py-3 px-3 text-center">
                        <input
                          type="number"
                          min="0"
                          max="1.0"
                          step="0.1"
                          value={aa}
                          onChange={(e) =>
                            onUpdateStudentGradeField(
                              student.id,
                              'aa',
                              Math.min(1.0, Math.max(0, parseFloat(e.target.value) || 0)),
                              activeComponentId
                            )
                          }
                          className="w-12 text-center font-bold text-xs bg-slate-50 border border-slate-300 rounded-lg py-1 px-0.5 focus:ring-2 focus:ring-emerald-500"
                        />
                      </td>

                      {/* Média Final */}
                      <td className="py-3 px-4 text-center bg-emerald-50/30">
                        <span
                          className={`text-sm font-black px-2.5 py-1 rounded-xl shadow-2xs ${
                            finalAvg >= gradingConfig.passingGrade && freq >= 75
                              ? 'text-emerald-800 bg-emerald-100'
                              : 'text-rose-800 bg-rose-100'
                          }`}
                        >
                          {finalAvg.toFixed(1)}
                        </span>
                      </td>

                      {/* Frequência */}
                      <td className="py-3 px-3 text-center">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="1"
                          value={freq}
                          onChange={(e) =>
                            onUpdateStudentGradeField(
                              student.id,
                              'attendancePercentage',
                              Math.min(100, Math.max(0, parseInt(e.target.value, 10) || 0)),
                              activeComponentId
                            )
                          }
                          className="w-14 text-center font-semibold text-xs bg-slate-50 border border-slate-300 rounded-lg py-1 px-1 focus:ring-2 focus:ring-emerald-500"
                        />
                        <span className="text-[10px] text-slate-400 ml-0.5">%</span>
                      </td>

                      {/* Situação Oficial */}
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${statusObj.colorClass}`}
                        >
                          <StatusIcon className="w-3 h-3" />
                          {statusObj.label}
                        </span>
                      </td>

                      {/* Ações */}
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => setSelectedStudentForModal(student)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Ver Boletim Individual do Aluno"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Individual Student Report Card */}
      {selectedStudentForModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Boletim Escolar Oficial • SECITECI/MT
                </span>
                <h3 className="text-xl font-extrabold text-slate-900">
                  {selectedStudentForModal.name}
                </h3>
                <p className="text-xs text-slate-500">
                  Matrícula: {selectedStudentForModal.studentCode} • Nº {selectedStudentForModal.rollNumber} • {currentClass.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudentForModal(null)}
                className="text-slate-400 hover:text-slate-600 font-black text-xl p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Scores summary */}
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 block uppercase">ACP I (Max 9)</span>
                <span className="text-lg font-black text-slate-800">
                  {selectedStudentForModal.acp1.toFixed(1)}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 block uppercase">ACP II (Max 9)</span>
                <span className="text-lg font-black text-slate-800">
                  {selectedStudentForModal.acp2.toFixed(1)}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 block uppercase">AA (Max 1)</span>
                <span className="text-lg font-black text-slate-800">
                  {selectedStudentForModal.aa.toFixed(1)}
                </span>
              </div>
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-300">
                <span className="text-[10px] font-bold text-emerald-800 block uppercase">Média Final</span>
                <span className="text-xl font-black text-emerald-800">
                  {computeSeciteciAverage(selectedStudentForModal).toFixed(1)}
                </span>
              </div>
            </div>

            {/* Status and Notes */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700">Situação Regimental:</span>
                <span
                  className={`font-black px-2.5 py-0.5 rounded-full ${
                    getSeciteciStatus(selectedStudentForModal).colorClass
                  }`}
                >
                  {getSeciteciStatus(selectedStudentForModal).label}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700">Frequência em Aulas:</span>
                <span className="font-bold text-slate-800">
                  {selectedStudentForModal.attendancePercentage}% (Mínimo: 75%)
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200 text-slate-600">
                {getSeciteciStatus(selectedStudentForModal).desc}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Imprimir Este Boletim
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: AI Class Report */}
      {aiReportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-600" />
                <h3 className="text-lg font-bold text-slate-900">
                  Parecer Diagnóstico da Turma (SECITECI/MT)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAiReportModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-black text-xl p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="prose prose-sm max-w-none text-slate-700 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap">
              {isGeneratingAiReport ? (
                <div className="py-12 text-center text-slate-500 space-y-2">
                  <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
                  <p>Processando diagnóstico pedagógico da turma...</p>
                </div>
              ) : (
                aiReportContent
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Imprimir Parecer
              </button>
              <button
                type="button"
                onClick={() => setAiReportModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
