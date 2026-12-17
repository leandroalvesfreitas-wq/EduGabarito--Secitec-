import React, { useState, useRef } from 'react';
import {
  Users,
  BookOpen,
  GraduationCap,
  Plus,
  Search,
  Download,
  Printer,
  CheckCircle2,
  Clock,
  Sparkles,
  Info,
  FileSpreadsheet,
  FolderPlus,
  Trash2,
  Upload,
  ArrowRight,
  ExternalLink,
  UserMinus,
  AlertTriangle,
  X,
  Pencil,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import confetti from 'canvas-confetti';
import { ClassRoom, Student, CurricularComponent, getStudentComponentGrade } from '../types';
import { getComponentsForStage } from '../data/mockData';

interface TurmasAlunosTabProps {
  currentClass: ClassRoom;
  students: Student[];
  selectedComponentId: string;
  setSelectedComponentId: (id: string) => void;
  onAddStudent: (student: Student) => void;
  onDeleteStudent?: (studentId: string) => void;
  onDeleteStudents?: (studentIds: string[]) => void;
  classes?: ClassRoom[];
  onAddClass?: (newClass: ClassRoom, newStudents: Student[]) => void;
  onDeleteClass?: (classId: string) => void;
  onSelectClass?: (classId: string) => void;
  onSwitchTab?: (tab: string) => void;
  onOpenAddComponent?: () => void;
  onOpenRemoveComponent?: (componentId?: string) => void;
  onOpenEditClass?: (cls?: ClassRoom) => void;
  onOpenDeleteClass?: (cls?: ClassRoom) => void;
}

export const TurmasAlunosTab: React.FC<TurmasAlunosTabProps> = ({
  currentClass,
  students,
  selectedComponentId,
  setSelectedComponentId,
  onAddStudent,
  onDeleteStudent,
  onDeleteStudents,
  classes = [],
  onAddClass,
  onDeleteClass,
  onSelectClass,
  onSwitchTab,
  onOpenAddComponent,
  onOpenRemoveComponent,
  onOpenEditClass,
  onOpenDeleteClass,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentCode, setNewStudentCode] = useState('');

  // Remove student(s) modal state
  const [studentToRemove, setStudentToRemove] = useState<Student | null>(null);
  const [showBatchRemoveModal, setShowBatchRemoveModal] = useState(false);
  const [batchRemoveSearch, setBatchRemoveSearch] = useState('');
  const [selectedIdsToRemove, setSelectedIdsToRemove] = useState<string[]>([]);

  // Modal for New Class
  const [showNewClassModal, setShowNewClassModal] = useState(false);
  const [modalMode, setModalMode] = useState<'spreadsheet' | 'manual'>('spreadsheet');
  const [modalClassName, setModalClassName] = useState('1º Ano B - Agronegócio (Vespertino)');
  const [modalStage, setModalStage] = useState<'1º Ano' | '2º Ano' | '3º Ano' | 'Subsequente'>(
    '1º Ano'
  );
  const [modalCourse, setModalCourse] = useState(
    'Técnico em Agronegócio (Concomitante Intercomplementar)'
  );
  const [modalBimester, setModalBimester] = useState('2º Bimestre');
  const [modalParsedStudents, setModalParsedStudents] = useState<Student[]>([]);
  const [modalFileName, setModalFileName] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  const modalFileInputRef = useRef<HTMLInputElement>(null);

  const classStudents = students.filter((s) => s.classId === currentClass.id);

  const filteredStudents = classStudents.filter(
    (s) =>
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.studentCode.includes(searchTerm)
  );

  const selectedComponent =
    currentClass.components.find((c) => c.id === selectedComponentId) ||
    currentClass.components[0];

  const handleCreateStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudentName.trim()) return;

    const newStudent: Student = {
      id: `std-${Date.now()}`,
      studentCode: newStudentCode.trim() || `250${Math.floor(1000 + Math.random() * 9000)}`,
      rollNumber: classStudents.length + 1,
      name: newStudentName.trim().toUpperCase(),
      classId: currentClass.id,
      acp1: 7.5,
      acp2: 8.0,
      aa: 1.0,
      attendancePercentage: 95,
      notes: 'Aluno matriculado na ETEC Sorriso.',
    };

    onAddStudent(newStudent);
    setNewStudentName('');
    setNewStudentCode('');
    setShowAddModal(false);
  };

  const handleExportRoster = () => {
    const headers = ['Nº Chamada', 'Código do Aluno', 'Nome Completo', 'Turma', 'Frequência %'];
    const rows = classStudents.map((s) => [
      s.rollNumber,
      `"${s.studentCode}"`,
      `"${s.name}"`,
      `"${currentClass.name}"`,
      `${s.attendancePercentage}%`,
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Chamada_${currentClass.name.replace(/\s+/g, '_')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Download simple Excel template for new class
  const handleDownloadTemplate = () => {
    const headers = [
      'Nº Chamada',
      'Código do Aluno (Matrícula)',
      'Nome Completo do Aluno',
      'Nota ACP I (0 a 9)',
      'Nota ACP II (0 a 9)',
      'Nota AA (0 a 1)',
      'Frequência %',
      'Observações',
    ];

    const sampleRows = [
      [1, '2501001', 'ALINE CRISTINA FERREIRA', 8.5, 8.8, 1.0, 96, 'Matrícula Regular'],
      [2, '2501002', 'ARTHUR HENRIQUE DE SOUZA', 7.8, 8.2, 0.9, 94, 'Matrícula Regular'],
      [3, '2501003', 'BEATRIZ VITÓRIA NOGUEIRA', 6.5, 7.0, 0.8, 88, 'Acompanhar em cálculo'],
      [4, '2501004', 'BERNARDO ALVES TEIXEIRA', 9.0, 9.0, 1.0, 99, 'Destaque acadêmico'],
      [5, '2501005', 'CAMILA GOMES DA SILVA', 7.2, 7.5, 0.9, 91, 'Matrícula Regular'],
    ];

    const ws = XLSX.utils.aoa_to_sheet([
      ['TURMA: 1º ANO B - TÉCNICO EM AGRONEGÓCIO - SECITECI/MT'],
      ['Instruções: Preencha os nomes dos alunos. Notas e código são opcionais.'],
      headers,
      ...sampleRows,
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Nova_Turma');
    XLSX.writeFile(wb, 'Modelo_Cadastro_Nova_Turma_EduGabarito.xlsx');
  };

  // Parse spreadsheet in modal
  const handleModalFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setModalFileName(file.name);
    setModalError(null);

    const reader = new FileReader();

    const processMatrix = (matrix: any[][]) => {
      try {
        if (!matrix || matrix.length < 2) {
          throw new Error('A planilha está vazia ou sem linhas de alunos.');
        }

        // Detect turma name from top rows if any
        for (let r = 0; r < Math.min(8, matrix.length); r++) {
          const row = matrix[r];
          if (!row) continue;
          for (let c = 0; c < Math.min(8, row.length); c++) {
            const cell = String(row[c] || '').trim();
            if (cell.toLowerCase().startsWith('turma:')) {
              const clean = cell.replace(/^turma:\s*/i, '').trim();
              if (clean.length > 2) setModalClassName(clean);
            }
          }
        }

        // Find header row
        let headerRowIdx = -1;
        for (let r = 0; r < Math.min(10, matrix.length); r++) {
          const row = matrix[r];
          if (!row) continue;
          const text = row.map((cell) => String(cell || '').toLowerCase()).join(' ');
          if (text.includes('nome') || text.includes('aluno') || text.includes('estudante')) {
            headerRowIdx = r;
            break;
          }
        }

        if (headerRowIdx === -1) headerRowIdx = 0;

        const headerRow = matrix[headerRowIdx].map((h: any) => String(h || '').toLowerCase().trim());
        const colNome = headerRow.findIndex(
          (h) => h.includes('nome') || h.includes('aluno') || h.includes('estudante')
        );
        const colCod = headerRow.findIndex(
          (h) =>
            h.includes('matricula') ||
            h.includes('matrícula') ||
            h.includes('codigo') ||
            h.includes('código') ||
            h.includes('ra')
        );
        const colRoll = headerRow.findIndex(
          (h) => h.includes('chamada') || h.includes('nº') || h.includes('numero') || h.includes('ordem')
        );

        if (colNome === -1) {
          throw new Error('Não foi encontrada a coluna "Nome" ou "Aluno" na planilha.');
        }

        const parsed: Student[] = [];
        let roll = 1;

        for (let r = headerRowIdx + 1; r < matrix.length; r++) {
          const row = matrix[r];
          if (!row) continue;
          const rawNome = String(row[colNome] || '').trim();
          if (!rawNome || rawNome.toLowerCase() === 'nan' || rawNome.toLowerCase() === 'null') continue;

          const lower = rawNome.toLowerCase();
          if (['total', 'média', 'media', 'professor', 'data', 'assinatura'].some((k) => lower.startsWith(k))) {
            continue;
          }

          const cleanNome = rawNome.replace(/^\d+[\s\.\-]+/, '').trim().toUpperCase();
          if (cleanNome.length < 2) continue;

          let studentCode = colCod >= 0 ? String(row[colCod] || '').trim() : '';
          if (!studentCode || studentCode.toLowerCase() === 'nan') {
            studentCode = `250${Math.floor(1000 + roll * 19)}`;
          }

          let rollNumber = roll;
          if (colRoll >= 0) {
            const p = parseInt(String(row[colRoll] || '').replace(/[^\d]/g, ''), 10);
            if (!isNaN(p) && p > 0) rollNumber = p;
          }

          parsed.push({
            id: `std-m-${Date.now()}-${roll}`,
            rollNumber,
            studentCode,
            name: cleanNome,
            classId: '',
            acp1: 7.5,
            acp2: 8.0,
            aa: 1.0,
            attendancePercentage: 95,
          });

          roll++;
        }

        if (parsed.length === 0) {
          throw new Error('Nenhum aluno com nome válido foi encontrado na planilha.');
        }

        parsed.sort((a, b) => a.rollNumber - b.rollNumber);
        setModalParsedStudents(parsed);
      } catch (err: any) {
        setModalError(err.message || 'Erro ao processar arquivo.');
        setModalParsedStudents([]);
      }
    };

    if (file.name.endsWith('.csv')) {
      reader.onload = (evt) => {
        const text = evt.target?.result as string;
        const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
        const sep = lines[0]?.includes(';') ? ';' : ',';
        const matrix = lines.map((l) => l.split(sep).map((c) => c.replace(/^["']|["']$/g, '').trim()));
        processMatrix(matrix);
      };
      reader.readAsText(file, 'UTF-8');
    } else {
      reader.onload = (evt) => {
        try {
          const data = new Uint8Array(evt.target?.result as ArrayBuffer);
          const wb = XLSX.read(data, { type: 'array' });
          const firstSheet = wb.SheetNames[0];
          const matrix = XLSX.utils.sheet_to_json(wb.Sheets[firstSheet], {
            header: 1,
            defval: '',
          }) as any[][];
          processMatrix(matrix);
        } catch (e: any) {
          setModalError('Erro ao ler Excel: ' + e.message);
        }
      };
      reader.readAsArrayBuffer(file);
    }
  };

  // 1-Click quick load in modal
  const handleLoadSampleInModal = (stage: '1º Ano' | '2º Ano') => {
    const is1 = stage === '1º Ano';
    const sampleName = is1
      ? '1º Ano B - Agronegócio (Vespertino)'
      : '2º Ano B - Agronegócio (Supervisor de Exploração)';
    setModalClassName(sampleName);
    setModalStage(stage);

    const sampleNames = is1
      ? [
          'ALINE CRISTINA FERREIRA',
          'ARTHUR HENRIQUE DE SOUZA',
          'BEATRIZ VITÓRIA NOGUEIRA',
          'BERNARDO ALVES TEIXEIRA',
          'CAMILA GOMES DA SILVA',
          'DANIEL LUCAS PEREIRA',
          'DAVI LUCCA RODRIGUES',
          'EMANUELLY DIAS BARBOSA',
          'ENZO GABRIEL RIBEIRO',
          'FELIPE AUGUSTO CARDOSO',
          'GABRIEL MONTEIRO MARTINS',
          'GIOVANNA LIMA FREITAS',
          'GUILHERME HENRIQUE COSTA',
          'HELENA DUARTE CARVALHO',
          'IGOR MATHEUS VIEIRA',
          'ISABELA BEATRIZ ARAUJO',
          'JOÃO PEDRO SANTOS SILVA',
          'JULIA GABRIELLY ROCHA',
          'KAYKY FERREIRA MORAES',
          'LARISSA CRISTINA PINTO',
        ]
      : [
          'ALEXANDRE PEREIRA LIMA',
          'AMANDA VITORIA GUIMARÃES',
          'ANDRE LUIS CASTRO',
          'BIANCA SOUZA RESENDE',
          'CAIO FELIPE CORDEIRO',
          'CAMILLY VITORIA LOPES',
          'DIEGO ARMANDO SILVEIRA',
          'EDUARDO HENRIQUE TAVARES',
          'EMILLY CAROLINE FARIAS',
          'FABRICIO ANDRADE MELO',
          'GABRIELA SANTOS PAIVA',
          'GUSTAVO VINICIUS BORGES',
          'HEITOR GABRIEL COUTINHO',
          'ISADORA CRISTINA MACHADO',
          'JOÃO VITOR VALENTIM',
        ];

    const generated = sampleNames.map((name, i) => ({
      id: `std-mod-${Date.now()}-${i + 1}`,
      rollNumber: i + 1,
      studentCode: `250${2100 + i}`,
      name,
      classId: '',
      acp1: Number((7.0 + (i % 3) * 0.8).toFixed(1)),
      acp2: Number((7.5 + (i % 2) * 0.7).toFixed(1)),
      aa: 1.0,
      attendancePercentage: 92 + (i % 8),
    }));

    setModalParsedStudents(generated);
    setModalFileName(`Exemplo_${sampleName.replace(/\s+/g, '_')}.xlsx`);
    setModalError(null);
  };

  // Submit modal to create class
  const handleConfirmCreateClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalClassName.trim()) {
      setModalError('Informe o nome da turma.');
      return;
    }

    const newClassId = `class-${Date.now()}`;
    const components = getComponentsForStage(modalStage);

    const newClass: ClassRoom = {
      id: newClassId,
      name: modalClassName.trim(),
      course: modalCourse.trim() || 'Técnico em Agronegócio (Concomitante Intercomplementar)',
      stageYear: modalStage,
      institution: 'SECITECI/MT - ETEC Sorriso',
      academicYear: '2026',
      bimester: modalBimester,
      components,
    };

    const finalStudents = modalParsedStudents.map((s, idx) => ({
      ...s,
      id: `std-${newClassId}-${idx + 1}`,
      classId: newClassId,
      rollNumber: s.rollNumber || idx + 1,
    }));

    if (onAddClass) {
      onAddClass(newClass, finalStudents);
    }

    try {
      confetti({ particleCount: 75, spread: 60, origin: { y: 0.6 } });
    } catch (e) {}

    setShowNewClassModal(false);
    setModalParsedStudents([]);
    setModalFileName('');
    setModalError(null);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (Sidebar): Turmas Cadastradas */}
        {classes.length > 0 && (
          <aside className="lg:col-span-3 space-y-4 lg:sticky lg:top-20">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                      Turmas Cadastradas ({classes.length})
                    </h2>
                    <p className="text-[11px] text-slate-400">Clique para alternar</p>
                  </div>
                </div>
              </div>

              {/* Action Buttons in Left Column */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    if (onSwitchTab) {
                      onSwitchTab('import');
                    } else {
                      setShowNewClassModal(true);
                    }
                  }}
                  className="w-full px-3 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-2 shadow-xs"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-300" />
                  <span>Importar Planilha (.xlsx)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowNewClassModal(true)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 border border-slate-200"
                >
                  <FolderPlus className="w-4 h-4 text-slate-600" />
                  <span>Nova Turma</span>
                </button>
              </div>

              {/* Vertical list of classes */}
              <div className="space-y-2 pt-1 max-h-[540px] overflow-y-auto pr-0.5">
                {classes.map((cls) => {
                  const count = students.filter((s) => s.classId === cls.id).length;
                  const isSelected = cls.id === currentClass.id;
                  const canDelete = classes.length > 1 && Boolean(onOpenDeleteClass || onDeleteClass);

                  return (
                    <div
                      key={cls.id}
                      onClick={() => onSelectClass && onSelectClass(cls.id)}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition-all relative group ${
                        isSelected
                          ? 'bg-emerald-800 text-white border-emerald-800 shadow-xs ring-2 ring-emerald-600/30'
                          : 'bg-slate-50 hover:bg-slate-100/90 border-slate-200 text-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-1.5">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                            isSelected
                              ? 'bg-emerald-700 text-emerald-100'
                              : 'bg-white border border-slate-200 text-slate-600'
                          }`}
                        >
                          {cls.stageYear}
                        </span>

                        <span
                          className={`text-[11px] font-mono font-bold ${
                            isSelected ? 'text-emerald-200' : 'text-emerald-800'
                          }`}
                        >
                          {count} {count === 1 ? 'aluno' : 'alunos'}
                        </span>
                      </div>

                      <div className="font-extrabold text-xs leading-snug pr-12">
                        {cls.name}
                      </div>

                      <div
                        className={`text-[10px] mt-1 pr-12 line-clamp-1 ${
                          isSelected ? 'text-emerald-200' : 'text-slate-400'
                        }`}
                      >
                        {cls.bimester} • {cls.components.length} disciplinas
                      </div>

                      <div className="absolute right-2 bottom-2 flex items-center gap-1">
                        {onOpenEditClass && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenEditClass(cls);
                            }}
                            title={`Editar turma ${cls.name}`}
                            className={`p-1 rounded transition-colors cursor-pointer ${
                              isSelected
                                ? 'text-emerald-200 hover:text-white hover:bg-emerald-700'
                                : 'text-slate-400 hover:text-indigo-700 hover:bg-indigo-50'
                            }`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onOpenDeleteClass) {
                                onOpenDeleteClass(cls);
                              } else if (onDeleteClass) {
                                onDeleteClass(cls.id);
                              }
                            }}
                            title={`Excluir turma ${cls.name}`}
                            className={`p-1 rounded transition-colors cursor-pointer ${
                              isSelected
                                ? 'text-rose-200 hover:text-white hover:bg-rose-600'
                                : 'text-slate-400 hover:text-rose-700 hover:bg-rose-50'
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
                <span>Total de Estudantes:</span>
                <span className="font-bold text-slate-800 font-mono">{students.length} alunos</span>
              </div>
            </div>
          </aside>
        )}

        {/* Right Column: Main Class Info, Banner, Components, and Students */}
        <div className={classes.length > 0 ? 'lg:col-span-9 space-y-6' : 'lg:col-span-12 space-y-6'}>
          {/* Institutional Banner */}
          <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-slate-900 rounded-2xl p-6 text-white shadow-md">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 text-xs font-bold mb-2">
                  <GraduationCap className="w-4 h-4" />
                  {currentClass.institution}
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  {currentClass.name}
                </h1>
                <p className="text-xs sm:text-sm text-emerald-100 mt-1">
                  Curso: <strong>{currentClass.course}</strong> • Ano Letivo {currentClass.academicYear} • {currentClass.bimester} •{' '}
                  <strong>{classStudents.length} alunos matriculados</strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {onOpenEditClass && (
                  <button
                    type="button"
                    onClick={() => onOpenEditClass(currentClass)}
                    className="px-4 py-2.5 bg-white/15 hover:bg-white/25 text-white border border-white/20 font-bold rounded-xl text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                    Editar Turma
                  </button>
                )}
                {(onOpenDeleteClass || onDeleteClass) && classes.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenDeleteClass) {
                        onOpenDeleteClass(currentClass);
                      } else if (onDeleteClass) {
                        onDeleteClass(currentClass.id);
                      }
                    }}
                    className="px-4 py-2.5 bg-rose-500/25 hover:bg-rose-600 text-rose-100 hover:text-white border border-rose-400/40 font-bold rounded-xl text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    Excluir Turma
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs sm:text-sm shadow-xs flex items-center gap-2 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Adicionar Aluno
                </button>
                {classStudents.length > 0 && (onDeleteStudents || onDeleteStudent) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedIdsToRemove([]);
                      setBatchRemoveSearch('');
                      setShowBatchRemoveModal(true);
                    }}
                    className="px-4 py-2.5 bg-rose-600/90 hover:bg-rose-700 text-white font-bold rounded-xl text-xs sm:text-sm shadow-xs flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <UserMinus className="w-4 h-4" />
                    Retirar Alunos
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleExportRoster}
                  className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Exportar Lista
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Imprimir Diário
                </button>
              </div>
            </div>
          </div>

      {/* Matriz Curricular Section */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-emerald-700" />
              <h2 className="text-base font-bold text-slate-900">
                Matriz Curricular da Turma ({currentClass.stageYear})
              </h2>
            </div>
            <span className="text-xs text-slate-500">
              Total de <strong>{currentClass.components.length} disciplinas</strong> vinculadas ao componente curricular
            </span>
          </div>

          {(onOpenAddComponent || onOpenRemoveComponent) && (
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              {onOpenAddComponent && (
                <button
                  type="button"
                  onClick={onOpenAddComponent}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Adicionar Disciplina
                </button>
              )}
              {onOpenRemoveComponent && (
                <button
                  type="button"
                  onClick={() => onOpenRemoveComponent()}
                  disabled={currentClass.components.length <= 1}
                  title={
                    currentClass.components.length <= 1
                      ? 'A turma precisa manter pelo menos 1 disciplina'
                      : 'Retirar uma ou mais disciplinas da matriz curricular'
                  }
                  className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 disabled:opacity-40 disabled:cursor-not-allowed text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Retirar Disciplina
                </button>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {currentClass.components.map((comp) => {
            const isSelected = comp.id === selectedComponent.id;
            return (
              <div
                key={comp.id}
                onClick={() => setSelectedComponentId(comp.id)}
                className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all relative group ${
                  isSelected
                    ? 'border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-600 shadow-2xs'
                    : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                    {comp.code}
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-slate-500 font-semibold">
                      {comp.workloadHours}h • {comp.workloadLessons} aulas
                    </span>
                    {onOpenRemoveComponent && currentClass.components.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenRemoveComponent(comp.id);
                        }}
                        title={`Retirar disciplina ${comp.name}`}
                        className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer print:hidden"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
                <h3 className="font-bold text-xs text-slate-900 line-clamp-2 leading-snug">
                  {comp.name}
                </h3>
              </div>
            );
          })}
        </div>
      </div>

      {/* Roster Table Section */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-700" />
                Diário de Classe & Chamada Oficial
              </h2>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-300">
                Disciplina: {selectedComponent.name} ({selectedComponent.code})
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {filteredStudents.length} de {classStudents.length} alunos listados • Notas vinculadas a <strong>{selectedComponent.name}</strong> (clique em outra disciplina na matriz para alternar)
            </p>
          </div>

          <div className="relative max-w-xs w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Buscar por nome ou código..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-emerald-600 bg-slate-50 focus:bg-white"
            />
          </div>
        </div>

        {classStudents.length === 0 ? (
          <div className="py-12 text-center text-slate-400 space-y-2">
            <Users className="w-10 h-10 mx-auto opacity-40" />
            <p className="text-sm font-semibold text-slate-600">Nenhum aluno cadastrado nesta turma ainda</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Utilize o botão &ldquo;Importar Nova Turma (.xlsx)&rdquo; para carregar a lista completa ou clique em &ldquo;Adicionar Aluno&rdquo;.
            </p>
          </div>
        ) : (
          <div className="max-h-[520px] overflow-y-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 text-[10px] font-extrabold uppercase text-slate-500 sticky top-0 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 text-center w-12">Nº</th>
                  <th className="py-2.5 px-3">Código/Matrícula</th>
                  <th className="py-2.5 px-3">Nome Completo do Aluno</th>
                  <th className="py-2.5 px-2 text-center">ACP I (0-9)</th>
                  <th className="py-2.5 px-2 text-center">ACP II (0-9)</th>
                  <th className="py-2.5 px-2 text-center">AA (0-1)</th>
                  <th className="py-2.5 px-2 text-center">Média</th>
                  <th className="py-2.5 px-2 text-center">Frequência</th>
                  <th className="py-2.5 px-2 text-center">Situação</th>
                  {(onDeleteStudent || onDeleteStudents) && (
                    <th className="py-2.5 px-2 text-center w-20 print:hidden">Ações</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((std) => {
                  const grade = getStudentComponentGrade(std, selectedComponent.id);
                  const media = Number((((grade.acp1 + grade.acp2) / 2) + grade.aa).toFixed(1));
                  const isApproved = media >= 6.0 && grade.attendancePercentage >= 75;

                  return (
                    <tr key={std.id} className="hover:bg-slate-50/80">
                      <td className="py-2.5 px-3 text-center font-bold text-slate-500">
                        {std.rollNumber}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-semibold text-slate-700">
                        {std.studentCode}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900">{std.name}</div>
                        {std.notes && (
                          <div className="text-[10px] text-slate-400 truncate max-w-sm">
                            {std.notes}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-center font-semibold text-slate-700">
                        {grade.acp1.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-2 text-center font-semibold text-slate-700">
                        {grade.acp2.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-2 text-center font-semibold text-slate-700">
                        {grade.aa.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-2 text-center font-black text-emerald-800">
                        {media.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-2 text-center font-bold">
                        <span
                          className={
                            grade.attendancePercentage >= 75 ? 'text-slate-700' : 'text-rose-600'
                          }
                        >
                          {grade.attendancePercentage}%
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isApproved
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {isApproved ? 'Aprovado' : 'Recuperação'}
                        </span>
                      </td>
                      {(onDeleteStudent || onDeleteStudents) && (
                        <td className="py-2.5 px-2 text-center print:hidden">
                          <button
                            type="button"
                            onClick={() => setStudentToRemove(std)}
                            title={`Retirar ${std.name} da turma`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
                          >
                            <UserMinus className="w-3.5 h-3.5" />
                            <span>Retirar</span>
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  </div>

      {/* MODAL: Adicionar Aluno Manual */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Plus className="w-5 h-5 text-emerald-600" />
              Matricular Aluno na Turma
            </h3>

            <form onSubmit={handleCreateStudent} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nome Completo:
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: ADILA KETLYN MACEDO DIAS"
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:outline-none font-medium uppercase"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Código de Matrícula (opcional):
                </label>
                <input
                  type="text"
                  placeholder="Ex: 2500993"
                  value={newStudentCode}
                  onChange={(e) => setNewStudentCode(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-slate-600 font-bold hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-xs cursor-pointer"
                >
                  Confirmar Matrícula
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Confirmar Retirada de Aluno Individual */}
      {studentToRemove && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-extrabold text-slate-900">
                  Retirar Aluno da Turma
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Tem certeza que deseja retirar este aluno de <strong>{currentClass.name}</strong>? As notas e vistos vinculados a ele também serão removidos.
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 text-xs">
              <div className="font-extrabold text-slate-900">{studentToRemove.name}</div>
              <div className="text-slate-600 font-mono mt-0.5">
                Nº {studentToRemove.rollNumber} • Matrícula: {studentToRemove.studentCode}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 text-xs">
              <button
                type="button"
                onClick={() => setStudentToRemove(null)}
                className="px-4 py-2 text-slate-600 font-bold hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDeleteStudent) {
                    onDeleteStudent(studentToRemove.id);
                  } else if (onDeleteStudents) {
                    onDeleteStudents([studentToRemove.id]);
                  }
                  setStudentToRemove(null);
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                <UserMinus className="w-4 h-4" />
                Confirmar Retirada
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Retirar Alunos em Lote */}
      {showBatchRemoveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
                  <UserMinus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Retirar Alunos da Turma
                  </h3>
                  <p className="text-xs text-slate-500">
                    Selecione um ou mais alunos de <strong>{currentClass.name}</strong> para remover
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowBatchRemoveModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Filtrar aluno por nome ou matrícula..."
                  value={batchRemoveSearch}
                  onChange={(e) => setBatchRemoveSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-rose-500 bg-slate-50 focus:bg-white"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  const visibleIds = classStudents
                    .filter(
                      (s) =>
                        s.name.toLowerCase().includes(batchRemoveSearch.toLowerCase()) ||
                        s.studentCode.includes(batchRemoveSearch)
                    )
                    .map((s) => s.id);
                  const allSelected =
                    visibleIds.length > 0 && visibleIds.every((id) => selectedIdsToRemove.includes(id));
                  if (allSelected) {
                    setSelectedIdsToRemove((prev) => prev.filter((id) => !visibleIds.includes(id)));
                  } else {
                    setSelectedIdsToRemove((prev) => Array.from(new Set([...prev, ...visibleIds])));
                  }
                }}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer shrink-0"
              >
                Selecionar Todos
              </button>
            </div>

            <div className="max-h-72 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
              {classStudents
                .filter(
                  (s) =>
                    s.name.toLowerCase().includes(batchRemoveSearch.toLowerCase()) ||
                    s.studentCode.includes(batchRemoveSearch)
                )
                .map((std) => {
                  const isChecked = selectedIdsToRemove.includes(std.id);
                  return (
                    <label
                      key={std.id}
                      className={`flex items-center gap-3 px-3 py-2.5 text-xs cursor-pointer transition-colors ${
                        isChecked ? 'bg-rose-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {
                          setSelectedIdsToRemove((prev) =>
                            prev.includes(std.id)
                              ? prev.filter((id) => id !== std.id)
                              : [...prev, std.id]
                          );
                        }}
                        className="w-4 h-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
                      />
                      <span className="font-mono text-slate-400 font-bold w-6 text-center">
                        {std.rollNumber}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-slate-900 truncate">{std.name}</div>
                        <div className="text-[10px] font-mono text-slate-500">
                          Matrícula: {std.studentCode}
                        </div>
                      </div>
                    </label>
                  );
                })}
            </div>

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
              <span className="text-slate-500 font-semibold">
                {selectedIdsToRemove.length} selecionado(s)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowBatchRemoveModal(false)}
                  className="px-4 py-2 text-slate-600 font-bold hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={selectedIdsToRemove.length === 0}
                  onClick={() => {
                    if (onDeleteStudents) {
                      onDeleteStudents(selectedIdsToRemove);
                    } else if (onDeleteStudent) {
                      selectedIdsToRemove.forEach((id) => onDeleteStudent(id));
                    }
                    setSelectedIdsToRemove([]);
                    setShowBatchRemoveModal(false);
                  }}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold rounded-lg shadow-xs cursor-pointer disabled:cursor-not-allowed flex items-center gap-1.5"
                >
                  <UserMinus className="w-4 h-4" />
                  Retirar ({selectedIdsToRemove.length})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Cadastrar Nova Turma (via Planilha ou Manual) */}
      {showNewClassModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
                  <FolderPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Cadastrar Nova Turma & Alunos
                  </h3>
                  <p className="text-xs text-slate-500">
                    Importe uma lista do Excel (.xlsx, .csv) ou preencha os dados
                  </p>
                </div>
              </div>

              {onSwitchTab && (
                <button
                  type="button"
                  onClick={() => {
                    setShowNewClassModal(false);
                    onSwitchTab('import');
                  }}
                  className="text-xs text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1 cursor-pointer"
                >
                  Abrir Assistente Completo na Aba 4
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Modal Tabs */}
            <div className="flex items-center gap-2 mb-4 border-b border-slate-200 pb-2 text-xs">
              <button
                type="button"
                onClick={() => setModalMode('spreadsheet')}
                className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer transition-all ${
                  modalMode === 'spreadsheet'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                1. Importar via Planilha (.xlsx, .csv)
              </button>
              <button
                type="button"
                onClick={() => setModalMode('manual')}
                className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer transition-all ${
                  modalMode === 'manual'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                2. Criar Manualmente
              </button>
            </div>

            {modalError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                <Info className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleConfirmCreateClass} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nome da Turma:
                  </label>
                  <input
                    type="text"
                    required
                    value={modalClassName}
                    onChange={(e) => setModalClassName(e.target.value)}
                    placeholder="Ex: 1º Ano B - Agronegócio (Vespertino)"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 focus:outline-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Etapa / Ano Curricular:
                  </label>
                  <select
                    value={modalStage}
                    onChange={(e) => setModalStage(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 focus:outline-emerald-600 cursor-pointer"
                  >
                    <option value="1º Ano">1º Ano (8 Disciplinas)</option>
                    <option value="2º Ano">2º Ano (7 Disciplinas)</option>
                    <option value="3º Ano">3º Ano (6 Disciplinas)</option>
                    <option value="Subsequente">Subsequente (8 Disc.)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Bimestre:</label>
                  <select
                    value={modalBimester}
                    onChange={(e) => setModalBimester(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 focus:outline-emerald-600 cursor-pointer"
                  >
                    <option value="1º Bimestre">1º Bimestre</option>
                    <option value="2º Bimestre">2º Bimestre</option>
                    <option value="3º Bimestre">3º Bimestre</option>
                    <option value="4º Bimestre">4º Bimestre</option>
                    <option value="1º Semestre">1º Semestre</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Curso Técnico:
                  </label>
                  <input
                    type="text"
                    value={modalCourse}
                    onChange={(e) => setModalCourse(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-800 focus:outline-emerald-600"
                  />
                </div>
              </div>

              {/* Spreadsheet upload panel */}
              {modalMode === 'spreadsheet' && (
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 uppercase">
                      Planilha de Alunos:
                    </span>
                    <button
                      type="button"
                      onClick={handleDownloadTemplate}
                      className="text-[11px] text-emerald-700 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      Baixar Modelo .xlsx
                    </button>
                  </div>

                  <input
                    type="file"
                    ref={modalFileInputRef}
                    onChange={handleModalFileUpload}
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                  />

                  <div
                    onClick={() => modalFileInputRef.current?.click()}
                    className="border-2 border-dashed border-emerald-300 hover:border-emerald-500 bg-emerald-50/30 hover:bg-emerald-50/60 p-4 rounded-xl text-center cursor-pointer transition-all"
                  >
                    <Upload className="w-6 h-6 text-emerald-600 mx-auto mb-1" />
                    <p className="text-xs font-bold text-slate-800">
                      Clique para selecionar a planilha (.xlsx, .csv)
                    </p>
                    {modalFileName && (
                      <span className="inline-block mt-1 font-mono text-[11px] font-bold text-emerald-800 px-2 py-0.5 bg-white rounded border border-emerald-200">
                        {modalFileName}
                      </span>
                    )}
                  </div>

                  {/* 1-Click Samples inside modal */}
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-[11px] font-bold text-slate-500">Ou use um teste:</span>
                    <button
                      type="button"
                      onClick={() => handleLoadSampleInModal('1º Ano')}
                      className="px-2 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 rounded text-[11px] font-bold cursor-pointer"
                    >
                      🌱 Exemplo 1º Ano B (20 Alunos)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLoadSampleInModal('2º Ano')}
                      className="px-2 py-1 bg-teal-100 hover:bg-teal-200 text-teal-900 rounded text-[11px] font-bold cursor-pointer"
                    >
                      🚜 Exemplo 2º Ano B (15 Alunos)
                    </button>
                  </div>

                  {modalParsedStudents.length > 0 && (
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                        <span>Alunos Detectados: {modalParsedStudents.length}</span>
                        <span className="text-emerald-700">Prontos para cadastro</span>
                      </div>
                      <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 text-xs">
                        {modalParsedStudents.map((std, idx) => (
                          <div key={idx} className="py-1 flex items-center justify-between">
                            <span className="font-semibold text-slate-700">
                              {std.rollNumber}. {std.name}
                            </span>
                            <span className="font-mono text-[10px] text-slate-400">
                              {std.studentCode}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowNewClassModal(false)}
                  className="px-4 py-2 text-slate-600 font-bold hover:bg-slate-100 rounded-xl text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold rounded-xl text-xs shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Salvar Nova Turma {modalParsedStudents.length > 0 && `(${modalParsedStudents.length} alunos)`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
