import React, { useState, useRef } from 'react';
import {
  CheckSquare,
  Plus,
  Trash2,
  Calendar,
  Sparkles,
  Save,
  HelpCircle,
  Pencil,
  FileSpreadsheet,
  Upload,
  Download,
  CheckCircle2,
  AlertCircle,
  X,
  Check,
  Layers,
  Info,
  BookOpen,
  UserMinus,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import confetti from 'canvas-confetti';
import {
  Student,
  HomeworkTask,
  VistoRecord,
  VistoStatus,
  ClassRoom,
  CurricularComponent,
  getStudentComponentGrade,
} from '../types';

interface VistosTabProps {
  students: Student[];
  tasks: HomeworkTask[];
  vistos: VistoRecord[];
  currentClassId: string;
  selectedComponentId?: string;
  currentClass?: ClassRoom;
  onSelectComponent?: (id: string) => void;
  onUpdateVisto: (studentId: string, taskId: string, nextStatus: VistoStatus) => void;
  onAddTask: (task: HomeworkTask) => void;
  onUpdateTask?: (task: HomeworkTask) => void;
  onDeleteTask: (taskId: string) => void;
  onBatchImportVistos?: (
    newVistos: VistoRecord[],
    newTasks?: HomeworkTask[],
    componentId?: string
  ) => void;
  onUpdateStudentGradeField: (
    studentId: string,
    field: 'acp1' | 'acp2' | 'aa' | 'attendancePercentage' | 'recuperacao',
    value: number,
    componentId?: string
  ) => void;
  onBatchSetVistos: (taskId: string, status: VistoStatus) => void;
  onAddStudent?: (student: Student) => void;
  onDeleteStudent?: (studentId: string) => void;
}

interface ParsedImportTask {
  key: string;
  colIndex: number;
  title: string;
  date: string;
  isNew: boolean;
  existingTaskId?: string;
}

interface ParsedImportStudentRow {
  student: Student;
  rawName: string;
  marks: {
    taskKey: string;
    taskTitle: string;
    status: VistoStatus;
  }[];
}

export const VistosTab: React.FC<VistosTabProps> = ({
  students,
  tasks,
  vistos,
  currentClassId,
  selectedComponentId,
  currentClass,
  onSelectComponent,
  onUpdateVisto,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onBatchImportVistos,
  onUpdateStudentGradeField,
  onBatchSetVistos,
  onAddStudent,
  onDeleteStudent,
}) => {
  const [studentToRemove, setStudentToRemove] = useState<Student | null>(null);
  // Active curricular component
  const activeComponent =
    currentClass?.components.find((c) => c.id === selectedComponentId) ||
    currentClass?.components[0];
  const activeComponentId = activeComponent?.id || selectedComponentId;

  // New task form state
  const [showNewTaskModal, setShowNewTaskModal] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDate, setNewTaskDate] = useState(
    new Date().toLocaleDateString('pt-BR')
  );
  const [newTaskWeight, setNewTaskWeight] = useState(1);
  const [newTaskCategory, setNewTaskCategory] = useState<'ACP2' | 'AA'>('ACP2');

  // Edit task form state
  const [editingTask, setEditingTask] = useState<HomeworkTask | null>(null);
  const [editTaskTitle, setEditTaskTitle] = useState('');
  const [editTaskDate, setEditTaskDate] = useState('');
  const [editTaskWeight, setEditTaskWeight] = useState(1);
  const [editTaskCategory, setEditTaskCategory] = useState<'ACP2' | 'AA'>('ACP2');

  // Spreadsheet import modal state
  const [showImportModal, setShowImportModal] = useState(false);
  const [importFileName, setImportFileName] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccessMessage, setImportSuccessMessage] = useState<string | null>(null);
  const [detectedImportTasks, setDetectedImportTasks] = useState<ParsedImportTask[]>([]);
  const [parsedImportRows, setParsedImportRows] = useState<ParsedImportStudentRow[]>([]);
  const importFileInputRef = useRef<HTMLInputElement>(null);

  // New student form state
  const [showNewStudentModal, setShowNewStudentModal] = useState(false);
  const [newStudentName, setNewStudentName] = useState('');

  // Filter tasks specifically for current class AND active curricular component
  const classTasks = tasks.filter(
    (t) => t.classId === currentClassId && (!t.componentId || t.componentId === activeComponentId)
  );
  const classStudents = students.filter((s) => s.classId === currentClassId);

  // Helper to get visto status
  const getStatus = (studentId: string, taskId: string): VistoStatus => {
    const record = vistos.find((v) => v.studentId === studentId && v.taskId === taskId);
    return record?.status || 'none';
  };

  // Next status cycle on click
  const cycleStatus = (current: VistoStatus): VistoStatus => {
    if (current === 'none') return 'complete';
    if (current === 'complete') return 'half';
    return 'none';
  };

  // Calculate homework score for a student based on vistos (scaled to ACP II max 9.0)
  const calculateStudentVistoScore = (studentId: string): number => {
    if (classTasks.length === 0) {
      const std = students.find((s) => s.id === studentId);
      if (std) {
        return getStudentComponentGrade(std, activeComponentId).acp2;
      }
      return 9.0;
    }

    let totalEarned = 0;
    let totalPossible = 0;

    classTasks.forEach((task) => {
      const weight = task.weight || 1;
      totalPossible += weight;
      const status = getStatus(studentId, task.id);
      if (status === 'complete') totalEarned += weight;
      else if (status === 'half') totalEarned += weight * 0.5;
    });

    if (totalPossible === 0) return 9.0;
    return Number(((totalEarned / totalPossible) * 9.0).toFixed(1));
  };

  // Handle Create Task
  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    const newTask: HomeworkTask = {
      id: `task-${Date.now()}`,
      classId: currentClassId,
      componentId: activeComponentId,
      title: newTaskTitle.trim(),
      date: newTaskDate,
      weight: newTaskWeight,
      category: newTaskCategory,
    };

    onAddTask(newTask);
    setNewTaskTitle('');
    setShowNewTaskModal(false);
  };

  // Open Edit Task Modal
  const handleOpenEditTask = (task: HomeworkTask) => {
    setEditingTask(task);
    setEditTaskTitle(task.title);
    setEditTaskDate(task.date || new Date().toLocaleDateString('pt-BR'));
    setEditTaskWeight(task.weight || 1);
    setEditTaskCategory((task.category as 'ACP2' | 'AA') || 'ACP2');
  };

  // Save Edit Task
  const handleSaveEditTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask || !editTaskTitle.trim()) return;

    const updatedTask: HomeworkTask = {
      ...editingTask,
      title: editTaskTitle.trim(),
      date: editTaskDate.trim() || editingTask.date,
      weight: editTaskWeight,
      category: editTaskCategory,
    };

    if (onUpdateTask) {
      onUpdateTask(updatedTask);
    }
    setEditingTask(null);
  };

  // Handle Create Student
  const handleCreateStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudentName.trim()) return;

    const newStudent: Student = {
      id: `std-${Date.now()}`,
      studentCode: `250${Math.floor(1000 + Math.random() * 9000)}`,
      rollNumber: classStudents.length + 1,
      name: newStudentName.trim().toUpperCase(),
      classId: currentClassId,
      acp1: 7.5,
      acp2: 8.0,
      aa: 1.0,
      attendancePercentage: 95,
      notes: 'Aluno matriculado na turma.',
    };

    if (onAddStudent) {
      onAddStudent(newStudent);
    }
    setNewStudentName('');
    setShowNewStudentModal(false);
  };

  // =========================================================================
  // SPREADSHEET IMPORT FOR VISTOS & TAREFAS
  // =========================================================================
  const normalizeText = (str: string) => {
    if (!str) return '';
    return str
      .toUpperCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/^\d+[\s\.\-]+/, '')
      .replace(/\s+/g, ' ')
      .trim();
  };

  const parseVistoValue = (val: any): VistoStatus => {
    if (val === undefined || val === null) return 'none';
    const s = String(val).trim().toLowerCase();
    if (!s) return 'none';

    // Complete indicators
    if (
      s === '✓' ||
      s === 'v' ||
      s === 'c' ||
      s === '1' ||
      s === 'ok' ||
      s === 'sim' ||
      s === 'visto' ||
      s === 'completo' ||
      s === 'total' ||
      s === '100' ||
      s === '100%' ||
      s === 'sim'
    ) {
      return 'complete';
    }

    // Half indicators
    if (
      s === '½' ||
      s === '1/2' ||
      s === 'm' ||
      s === '0.5' ||
      s === '0,5' ||
      s === 'meio' ||
      s === 'metade' ||
      s === 'parcial' ||
      s === '50' ||
      s === '50%'
    ) {
      return 'half';
    }

    // None indicators
    return 'none';
  };

  // Process matrix into students and tasks marks
  const processVistosMatrix = (matrix: any[][], fileLabel: string) => {
    try {
      if (!matrix || matrix.length < 2) {
        throw new Error('A planilha está vazia ou contém poucas linhas.');
      }

      // 1. Encontrar linha de cabeçalho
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

      const headerRow = matrix[headerRowIdx].map((h: any) => String(h || '').trim());
      const headerLower = headerRow.map((h: string) => h.toLowerCase());

      // Localizar coluna de nome e código
      const colNomeIdx = headerLower.findIndex(
        (h) => h.includes('nome') || h.includes('aluno') || h.includes('estudante')
      );
      const colCodIdx = headerLower.findIndex(
        (h) =>
          h.includes('matricula') ||
          h.includes('matrícula') ||
          h.includes('codigo') ||
          h.includes('código') ||
          h.includes('ra')
      );

      if (colNomeIdx === -1) {
        throw new Error('Não foi encontrada a coluna de "Nome" dos alunos.');
      }

      // 2. Colunas de tarefas: qualquer coluna após nome e código que não seja total/média/chamada
      const ignoredTerms = [
        'chamada',
        'nº',
        'numero',
        'número',
        'total',
        'média',
        'media',
        'acp',
        'aa',
        'freq',
        'observaç',
      ];
      const detectedTasks: ParsedImportTask[] = [];

      for (let c = 0; c < headerRow.length; c++) {
        if (c === colNomeIdx || c === colCodIdx) continue;
        const hTitle = headerRow[c];
        if (!hTitle || hTitle.toLowerCase() === 'nan' || hTitle.toLowerCase() === 'null') continue;

        const hLower = hTitle.toLowerCase();
        if (ignoredTerms.some((term) => hLower.startsWith(term))) continue;

        // Extrair data do cabeçalho se houver (ex: "Tarefa 1 (10/02/2026)" ou "Lista 2 - 25/02")
        let taskDate = new Date().toLocaleDateString('pt-BR');
        const dateMatch = hTitle.match(/(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)/);
        if (dateMatch) {
          taskDate = dateMatch[1];
        }

        // Verificar se bate com tarefa existente da turma
        const cleanTitle = hTitle.replace(/[\(\[\{].*?[\)\]\}]/g, '').trim();
        const existingTask = classTasks.find(
          (t) =>
            normalizeText(t.title) === normalizeText(cleanTitle) ||
            normalizeText(t.title).includes(normalizeText(cleanTitle)) ||
            normalizeText(cleanTitle).includes(normalizeText(t.title))
        );

        detectedTasks.push({
          key: `task-col-${c}`,
          colIndex: c,
          title: existingTask ? existingTask.title : hTitle,
          date: existingTask ? existingTask.date : taskDate,
          isNew: !existingTask,
          existingTaskId: existingTask?.id,
        });
      }

      if (detectedTasks.length === 0) {
        throw new Error(
          'Nenhuma coluna de tarefa/visto foi identificada após a coluna de nomes dos alunos.'
        );
      }

      // 3. Mapear linhas para os estudantes da turma
      const parsedRows: ParsedImportStudentRow[] = [];

      for (let r = headerRowIdx + 1; r < matrix.length; r++) {
        const row = matrix[r];
        if (!row || row.length === 0) continue;

        const rawNome = String(row[colNomeIdx] || '').trim();
        if (!rawNome || rawNome.toLowerCase() === 'nan' || rawNome.toLowerCase() === 'null') {
          continue;
        }

        // Pular rodapés
        const lower = rawNome.toLowerCase();
        if (['total', 'média', 'media', 'professor', 'data', 'assinatura'].some((k) => lower.startsWith(k))) {
          continue;
        }

        const rawCod = colCodIdx >= 0 ? String(row[colCodIdx] || '').trim() : '';

        // Encontrar estudante correspondente
        let matchedStudent = classStudents.find((s) => rawCod && s.studentCode === rawCod);
        if (!matchedStudent) {
          const normRaw = normalizeText(rawNome);
          matchedStudent = classStudents.find((s) => {
            const normStd = normalizeText(s.name);
            return normRaw === normStd || normRaw.includes(normStd) || normStd.includes(normRaw);
          });
        }

        if (matchedStudent) {
          const marks = detectedTasks.map((t) => {
            const rawCell = row[t.colIndex];
            const status = parseVistoValue(rawCell);
            return {
              taskKey: t.key,
              taskTitle: t.title,
              status,
            };
          });

          parsedRows.push({
            student: matchedStudent,
            rawName: rawNome,
            marks,
          });
        }
      }

      if (parsedRows.length === 0) {
        throw new Error(
          'Nenhum aluno da turma ativa foi identificado na planilha. Verifique se os nomes batem com a chamada.'
        );
      }

      setDetectedImportTasks(detectedTasks);
      setParsedImportRows(parsedRows);
      setImportError(null);
      setImportSuccessMessage(null);
    } catch (err: any) {
      setImportError(err.message || 'Erro ao processar planilha de vistos.');
      setDetectedImportTasks([]);
      setParsedImportRows([]);
    }
  };

  // Upload handler
  const handleVistosFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportFileName(file.name);
    setImportError(null);
    setImportSuccessMessage(null);

    const reader = new FileReader();

    if (file.name.endsWith('.csv')) {
      reader.onload = (evt) => {
        const text = evt.target?.result as string;
        const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
        const sep = lines[0]?.includes(';') ? ';' : ',';
        const matrix = lines.map((l) =>
          l.split(sep).map((c) => c.replace(/^["']|["']$/g, '').trim())
        );
        processVistosMatrix(matrix, file.name);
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
          processVistosMatrix(matrix, file.name);
        } catch (err: any) {
          setImportError('Erro ao ler Excel: ' + err.message);
        }
      };
      reader.readAsArrayBuffer(file);
    }
  };

  // 1-Click Sample Generator for Vistos
  const handleLoadVistosSample = () => {
    const sampleTaskHeaders = [
      { key: 'task-col-sample-1', colIndex: 3, title: 'Atividade 1: Levantamento de Solos', date: '12/03/2026', isNew: true },
      { key: 'task-col-sample-2', colIndex: 4, title: 'Atividade 2: Cálculos e Proporções', date: '20/03/2026', isNew: true },
      { key: 'task-col-sample-3', colIndex: 5, title: 'Relatório Técnico de Campo', date: '28/03/2026', isNew: true },
    ];

    const sampleRows: ParsedImportStudentRow[] = classStudents.map((std, idx) => {
      return {
        student: std,
        rawName: std.name,
        marks: [
          {
            taskKey: sampleTaskHeaders[0].key,
            taskTitle: sampleTaskHeaders[0].title,
            status: idx % 7 === 0 ? 'half' : idx % 11 === 0 ? 'none' : 'complete',
          },
          {
            taskKey: sampleTaskHeaders[1].key,
            taskTitle: sampleTaskHeaders[1].title,
            status: idx % 5 === 0 ? 'half' : idx % 13 === 0 ? 'none' : 'complete',
          },
          {
            taskKey: sampleTaskHeaders[2].key,
            taskTitle: sampleTaskHeaders[2].title,
            status: idx % 4 === 0 ? 'half' : idx % 9 === 0 ? 'none' : 'complete',
          },
        ],
      };
    });

    setDetectedImportTasks(sampleTaskHeaders);
    setParsedImportRows(sampleRows);
    setImportFileName('Exemplo_Vistos_3_Tarefas.xlsx');
    setImportError(null);
    setImportSuccessMessage(null);
  };

  // Download Excel Model for Vistos
  const handleDownloadVistosTemplate = () => {
    // Usar tarefas existentes da turma ou cabeçalhos padrão
    const taskHeaders =
      classTasks.length > 0
        ? classTasks.map((t) => `${t.title} (${t.date})`)
        : ['Atividade 1 (10/02)', 'Atividade 2 (20/02)', 'Relatório de Campo (15/03)'];

    const headers = ['Nº Chamada', 'Código', 'Nome Completo do Aluno', ...taskHeaders];

    const sampleRows = classStudents.map((s, idx) => [
      s.rollNumber,
      s.studentCode,
      s.name,
      idx % 6 === 0 ? '½' : idx % 10 === 0 ? '✕' : '✓',
      idx % 5 === 0 ? '½' : '✓',
      '✓',
    ]);

    const worksheetData = [
      ['CONTROLE DE VISTOS E ATIVIDADES - SECITECI/MT'],
      ['Instruções: Preencha com ✓ (ou C) para Completo, ½ (ou M) para Meio Visto, e ✕ (ou N) para Não Fez.'],
      headers,
      ...sampleRows,
    ];

    const ws = XLSX.utils.aoa_to_sheet(worksheetData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Vistos');
    XLSX.writeFile(wb, `Modelo_Planilha_Vistos_${currentClassId}.xlsx`);
  };

  // Confirm and Apply Imported Vistos
  const handleConfirmImportVistos = () => {
    if (parsedImportRows.length === 0 || detectedImportTasks.length === 0) return;

    // 1. Criar novas tarefas se houver
    const newTasksToCreate: HomeworkTask[] = [];
    const taskKeyToIdMap: { [key: string]: string } = {};

    detectedImportTasks.forEach((dt) => {
      if (dt.isNew) {
        const newId = `task-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        taskKeyToIdMap[dt.key] = newId;
        newTasksToCreate.push({
          id: newId,
          classId: currentClassId,
          componentId: activeComponentId,
          title: dt.title,
          date: dt.date,
          weight: 1,
          category: 'ACP2',
        });
      } else {
        taskKeyToIdMap[dt.key] = dt.existingTaskId!;
      }
    });

    // 2. Construir lista de VistoRecord
    const newVistosList: VistoRecord[] = [];
    parsedImportRows.forEach((row) => {
      row.marks.forEach((mark) => {
        const taskId = taskKeyToIdMap[mark.taskKey];
        if (taskId) {
          newVistosList.push({
            studentId: row.student.id,
            taskId: taskId,
            status: mark.status,
          });
        }
      });
    });

    if (onBatchImportVistos) {
      onBatchImportVistos(newVistosList, newTasksToCreate, activeComponentId);
    }

    try {
      confetti({ particleCount: 75, spread: 60, origin: { y: 0.6 } });
    } catch (e) {}

    setImportSuccessMessage(
      `Vistos de ${parsedImportRows.length} alunos aplicados com sucesso! As notas da ACP II foram recalculadas no diário.`
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
              <CheckSquare className="w-5 h-5" />
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Lançamento de Vistos e Avaliações Parciais
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-3xl">
            Composição oficial da nota SECITECI/MT: <strong>ACP I</strong> (Provas escritas até 9,0),{' '}
            <strong>ACP II</strong> (Vistos em tarefas e relatórios até 9,0) e <strong>AA</strong> (Atitudinal até 1,0).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {classTasks.length > 0 && (
            <button
              type="button"
              onClick={() => handleOpenEditTask(classTasks[0])}
              className="px-3.5 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 font-bold rounded-xl text-xs sm:text-sm shadow-2xs flex items-center gap-2 transition-all cursor-pointer"
              title="Editar nome, data e peso das tarefas desta disciplina"
            >
              <Pencil className="w-4 h-4 text-indigo-700" />
              Editar Tarefas ({classTasks.length})
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setShowImportModal(true);
              setImportError(null);
              setImportSuccessMessage(null);
            }}
            className="px-3.5 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 font-bold rounded-xl text-xs sm:text-sm shadow-2xs flex items-center gap-2 transition-all cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            Importar Planilha de Vistos
          </button>

          <button
            type="button"
            onClick={() => setShowNewTaskModal(true)}
            className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs sm:text-sm shadow-xs flex items-center gap-2 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Nova Tarefa / Visto
          </button>
        </div>
      </div>

      {/* Active Curricular Component Indicator & Switcher */}
      {currentClass && currentClass.components.length > 0 && (
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-4 shadow-md border border-slate-800">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                    Componente Curricular / Disciplina:
                  </span>
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 font-bold">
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

            {/* Quick Switcher dropdown */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-300 hidden sm:inline">
                Alternar Disciplina:
              </span>
              <select
                value={activeComponentId}
                onChange={(e) => onSelectComponent && onSelectComponent(e.target.value)}
                className="bg-slate-800 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-400 cursor-pointer max-w-[280px] truncate"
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
              const count = tasks.filter(
                (t) => t.classId === currentClassId && (!t.componentId || t.componentId === comp.id)
              ).length;
              return (
                <button
                  key={comp.id}
                  type="button"
                  onClick={() => onSelectComponent && onSelectComponent(comp.id)}
                  className={`shrink-0 px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-600 text-white shadow-xs ring-1 ring-indigo-400'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700/60'
                  }`}
                >
                  <span className="font-mono text-[10px] opacity-80">{comp.code}</span>
                  <span className="truncate max-w-[130px]">{comp.name}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      isSelected ? 'bg-indigo-700 text-indigo-100' : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Legend & Instructions */}
      <div className="bg-slate-100/70 border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 font-bold text-slate-700">
          <span>Legenda de Toque Rápido:</span>
          <span className="text-slate-400 font-normal">
            (Clique no botão para alternar o status do visto)
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1.5 font-medium text-emerald-800">
            <span className="w-5 h-5 rounded-md bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shadow-xs">
              ✓
            </span>
            <span>Visto Completo (100%)</span>
          </div>
          <div className="flex items-center gap-1.5 font-medium text-amber-800">
            <span className="w-5 h-5 rounded-md bg-amber-500 text-white flex items-center justify-center text-xs font-bold shadow-xs">
              ½
            </span>
            <span>Meio Visto (50%)</span>
          </div>
          <div className="flex items-center gap-1.5 font-medium text-rose-800">
            <span className="w-5 h-5 rounded-md bg-rose-600 text-white flex items-center justify-center text-xs font-bold shadow-xs">
              ✕
            </span>
            <span>Não Fez (0%)</span>
          </div>
        </div>
      </div>

      {/* Main Vistos Matrix Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[850px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold uppercase text-slate-500 tracking-wider">
                <th className="py-3.5 px-3 w-12 text-center">Nº</th>
                <th className="py-3.5 px-3 w-28">Código</th>
                <th className="py-3.5 px-3 w-56">
                  <div className="flex items-center justify-between">
                    <span>Nome do Aluno</span>
                    <button
                      type="button"
                      onClick={() => {
                        setNewStudentName('');
                        setShowNewStudentModal(true);
                      }}
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-md transition-colors cursor-pointer"
                      title="Adicionar novo aluno"
                    >
                      <Plus className="w-3 h-3" />
                      + Aluno
                    </button>
                  </div>
                </th>

                {/* Columns for each homework task */}
                {classTasks.map((t) => (
                  <th key={t.id} className="py-3.5 px-2 text-center min-w-[125px] border-l border-slate-100">
                    <div className="flex flex-col items-center">
                      <div className="flex items-center gap-1 justify-center max-w-[130px]">
                        <span className="text-slate-800 font-extrabold truncate" title={t.title}>
                          {t.title}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-1">
                        <Calendar className="w-2.5 h-2.5" />
                        {t.date} {t.weight > 1 && `• peso ${t.weight}`}
                      </span>

                      {/* Action buttons: Todos, Editar, Excluir */}
                      <div className="flex items-center gap-1 mt-2">
                        <button
                          type="button"
                          onClick={() => onBatchSetVistos(t.id, 'complete')}
                          title="Dar visto para todos os alunos nesta tarefa"
                          className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-extrabold hover:bg-emerald-200 cursor-pointer shadow-2xs"
                        >
                          Todos ✓
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEditTask(t)}
                          title="Editar nome e data desta tarefa"
                          className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold transition-all cursor-pointer shadow-2xs"
                        >
                          <Pencil className="w-2.5 h-2.5" />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTask(t.id)}
                          title="Excluir tarefa"
                          className="p-1 rounded bg-slate-100 hover:bg-rose-100 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer shadow-2xs"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </th>
                ))}

                <th className="py-3.5 px-3 text-center w-24 bg-emerald-50/50 text-emerald-900 font-black border-l border-slate-200">
                  ACP II (0-9)
                </th>
                <th className="py-3.5 px-3 text-center w-24 bg-indigo-50/50 text-indigo-900 font-black">
                  ACP I (0-9)
                </th>
                <th className="py-3.5 px-3 text-center w-20 bg-amber-50/50 text-amber-900 font-black">
                  AA (0-1)
                </th>
                <th className="py-3.5 px-3 text-center w-24 bg-slate-100 text-slate-900 font-black">
                  Média
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {classStudents.map((student) => {
                const autoAcp2 = calculateStudentVistoScore(student.id);
                const compGrade = getStudentComponentGrade(student, activeComponentId);
                const acp1 = compGrade.acp1;
                const acp2 = compGrade.acp2 || autoAcp2;
                const aa = compGrade.aa;
                const media = Number((((acp1 + acp2) / 2) + aa).toFixed(1));

                return (
                  <tr key={student.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-3 text-center font-bold text-slate-400">
                      {student.rollNumber < 10 ? `0${student.rollNumber}` : student.rollNumber}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-600 font-semibold">
                      {student.studentCode}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">
                      <div className="flex items-center justify-between gap-2">
                        <span>{student.name}</span>
                        {onDeleteStudent && (
                          <button
                            type="button"
                            onClick={() => setStudentToRemove(student)}
                            title={`Retirar ${student.name} da turma`}
                            className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                          >
                            <UserMinus className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>

                    {/* Vistos click buttons */}
                    {classTasks.map((t) => {
                      const status = getStatus(student.id, t.id);

                      return (
                        <td key={t.id} className="py-2 px-2 text-center border-l border-slate-100">
                          <button
                            type="button"
                            onClick={() => onUpdateVisto(student.id, t.id, cycleStatus(status))}
                            className={`w-8 h-8 rounded-xl font-black text-xs flex items-center justify-center mx-auto transition-transform active:scale-90 shadow-2xs cursor-pointer ${
                              status === 'complete'
                                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                : status === 'half'
                                ? 'bg-amber-500 text-white hover:bg-amber-600'
                                : 'bg-rose-100 text-rose-700 hover:bg-rose-200'
                            }`}
                            title={`Status: ${
                              status === 'complete'
                                ? 'Visto Completo (100%)'
                                : status === 'half'
                                ? 'Meio Visto (50%)'
                                : 'Não fez (0%)'
                            }`}
                          >
                            {status === 'complete' && '✓'}
                            {status === 'half' && '½'}
                            {status === 'none' && '✕'}
                          </button>
                        </td>
                      );
                    })}

                    {/* ACP II (Max 9.0) */}
                    <td className="py-2 px-2 text-center bg-emerald-50/20 border-l border-slate-200">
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
                        className="w-14 text-center font-bold text-xs bg-white border border-emerald-300 rounded-lg py-1 px-1 focus:ring-2 focus:ring-emerald-500"
                        title="Avaliação Conceitual e Procedimental II (Vistos/Trabalhos - Max 9.0)"
                      />
                    </td>

                    {/* ACP I (Max 9.0) */}
                    <td className="py-2 px-2 text-center bg-indigo-50/20">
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
                        className="w-14 text-center font-bold text-xs bg-white border border-indigo-300 rounded-lg py-1 px-1 focus:ring-2 focus:ring-indigo-500"
                        title="Avaliação Conceitual e Procedimental I (Provas - Max 9.0)"
                      />
                    </td>

                    {/* AA (Max 1.0) */}
                    <td className="py-2 px-2 text-center bg-amber-50/20">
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
                        className="w-12 text-center font-bold text-xs bg-white border border-amber-300 rounded-lg py-1 px-0.5 focus:ring-2 focus:ring-amber-500"
                        title="Avaliação Atitudinal (Assiduidade, pontualidade, disciplina - Max 1.0)"
                      />
                    </td>

                    {/* Final Average */}
                    <td className="py-2 px-2 text-center bg-slate-50">
                      <span
                        className={`inline-block font-black text-xs px-2 py-0.5 rounded-lg ${
                          media >= 6.0
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {media.toFixed(1)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* MODAL: EDITAR TAREFA (NOME E DATA) */}
      {/* ===================================================================== */}
      {editingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                  <Pencil className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Editar Tarefa / Visto
                  </h3>
                  <p className="text-xs text-slate-500">Altere o nome, data ou peso da atividade</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingTask(null)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditTask} className="space-y-4 text-xs">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nome da Atividade / Tarefa:
                </label>
                <input
                  type="text"
                  required
                  value={editTaskTitle}
                  onChange={(e) => setEditTaskTitle(e.target.value)}
                  placeholder="Ex: Exercícios Pág. 32 - Solos e Fertilidade"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-slate-900 focus:outline-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Data da Realização / Entrega:
                  </label>
                  <input
                    type="text"
                    required
                    value={editTaskDate}
                    onChange={(e) => setEditTaskDate(e.target.value)}
                    placeholder="Ex: 15/03/2026"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-semibold text-slate-800 focus:outline-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Peso da Atividade:
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={editTaskWeight}
                    onChange={(e) => setEditTaskWeight(parseInt(e.target.value, 10) || 1)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-semibold text-slate-800 focus:outline-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Categoria da Nota Oficial:
                </label>
                <select
                  value={editTaskCategory}
                  onChange={(e) => setEditTaskCategory(e.target.value as 'ACP2' | 'AA')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-slate-800 focus:outline-emerald-600 cursor-pointer bg-white"
                >
                  <option value="ACP2">ACP II (Avaliação Procedimental - Vistos até 9,0)</option>
                  <option value="AA">AA (Avaliação Atitudinal - até 1,0)</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingTask(null)}
                  className="px-4 py-2 text-slate-600 font-bold hover:bg-slate-100 rounded-xl text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold rounded-xl text-xs shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: IMPORTAÇÃO DE PLANILHA DE VISTOS */}
      {/* ===================================================================== */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Importar Vistos & Tarefas via Planilha
                  </h3>
                  <p className="text-xs text-slate-500">
                    Carregue um arquivo Excel (.xlsx, .xls) ou CSV com as colunas de atividades
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {importError && (
              <div className="mb-4 p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{importError}</span>
              </div>
            )}

            {importSuccessMessage && (
              <div className="mb-4 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{importSuccessMessage}</span>
              </div>
            )}

            <div className="space-y-4 text-xs">
              {/* Upload Box */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
                    1. Selecione a Planilha:
                  </span>
                  <button
                    type="button"
                    onClick={handleDownloadVistosTemplate}
                    className="text-emerald-700 hover:text-emerald-800 font-bold text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Baixar Modelo .xlsx com Alunos da Turma
                  </button>
                </div>

                <input
                  type="file"
                  ref={importFileInputRef}
                  onChange={handleVistosFileUpload}
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                />

                <div
                  onClick={() => importFileInputRef.current?.click()}
                  className="border-2 border-dashed border-emerald-300 hover:border-emerald-500 bg-emerald-50/30 hover:bg-emerald-50/60 p-5 rounded-2xl text-center cursor-pointer transition-all"
                >
                  <Upload className="w-8 h-8 text-emerald-600 mx-auto mb-1.5" />
                  <p className="font-extrabold text-sm text-slate-800">
                    Clique para selecionar planilha de vistos
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Aceita colunas com ✓ ou C (completo), ½ ou M (meio visto), ✕ ou N (não fez)
                  </p>
                  {importFileName && (
                    <span className="inline-block mt-2 font-mono font-bold text-emerald-800 px-2.5 py-1 bg-white rounded-lg border border-emerald-300 shadow-2xs">
                      {importFileName}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 mt-2 pt-1">
                  <span className="text-[11px] text-slate-500">Ou teste agora com 1 clique:</span>
                  <button
                    type="button"
                    onClick={handleLoadVistosSample}
                    className="px-2.5 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 rounded-lg text-[11px] font-bold cursor-pointer flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3 text-amber-500" />
                    Carregar Exemplo (3 Tarefas Preenchidas)
                  </button>
                </div>
              </div>

              {/* Preview of Detected Tasks & Students */}
              {parsedImportRows.length > 0 && (
                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-800 text-xs">
                        Prévia dos Dados Mapeados:
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        {parsedImportRows.length} alunos vinculados • {detectedImportTasks.length} tarefas identificadas
                      </p>
                    </div>

                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      Mapeamento Concluído
                    </span>
                  </div>

                  {/* Tasks chips */}
                  <div className="flex flex-wrap gap-1.5 p-2 bg-slate-50 rounded-xl border border-slate-200">
                    {detectedImportTasks.map((t) => (
                      <span
                        key={t.key}
                        className={`text-[10px] px-2 py-1 rounded-lg font-bold flex items-center gap-1 ${
                          t.isNew
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                        }`}
                      >
                        <span>{t.title}</span>
                        <span className="text-[9px] font-normal opacity-80">({t.date})</span>
                        {t.isNew && (
                          <span className="ml-1 text-[8px] uppercase bg-amber-400 text-amber-950 font-black px-1 rounded">
                            Nova
                          </span>
                        )}
                      </span>
                    ))}
                  </div>

                  {/* Students Table Preview */}
                  <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="bg-slate-50 text-[10px] font-bold uppercase text-slate-500 sticky top-0 border-b border-slate-200">
                        <tr>
                          <th className="py-2 px-3">Aluno</th>
                          {detectedImportTasks.map((t) => (
                            <th key={t.key} className="py-2 px-2 text-center">
                              {t.title.slice(0, 15)}...
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {parsedImportRows.slice(0, 15).map((row, idx) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="py-1.5 px-3 font-semibold text-slate-800">
                              {row.student.name}
                            </td>
                            {row.marks.map((m, mIdx) => (
                              <td key={mIdx} className="py-1.5 px-2 text-center">
                                <span
                                  className={`inline-block w-5 h-5 rounded text-[11px] font-black leading-5 text-center ${
                                    m.status === 'complete'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : m.status === 'half'
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-rose-100 text-rose-800'
                                  }`}
                                >
                                  {m.status === 'complete' ? '✓' : m.status === 'half' ? '½' : '✕'}
                                </span>
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {parsedImportRows.length > 15 && (
                    <p className="text-[10px] text-slate-400 text-center">
                      Exibindo os primeiros 15 de {parsedImportRows.length} alunos
                    </p>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className="px-4 py-2 text-slate-600 font-bold hover:bg-slate-100 rounded-xl text-xs cursor-pointer"
                >
                  Fechar
                </button>

                {parsedImportRows.length > 0 && (
                  <button
                    type="button"
                    onClick={handleConfirmImportVistos}
                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold rounded-xl text-xs shadow-xs cursor-pointer flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Confirmar e Lançar Vistos no Diário
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: NOVA TAREFA / VISTO */}
      {/* ===================================================================== */}
      {showNewTaskModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Plus className="w-5 h-5 text-emerald-600" />
              Adicionar Nova Tarefa / Visto
            </h3>

            <form onSubmit={handleCreateTask} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Título da Atividade:
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Exercícios Pág. 32 - Solos e Fertilidade"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Data da Entrega:
                  </label>
                  <input
                    type="text"
                    value={newTaskDate}
                    onChange={(e) => setNewTaskDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Categoria da Nota:
                  </label>
                  <select
                    value={newTaskCategory}
                    onChange={(e) => setNewTaskCategory(e.target.value as 'ACP2' | 'AA')}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    <option value="ACP2">ACP II (Procedimental - até 9,0)</option>
                    <option value="AA">AA (Atitudinal - até 1,0)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowNewTaskModal(false)}
                  className="px-4 py-2 text-slate-600 font-bold hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg shadow-xs cursor-pointer"
                >
                  Salvar Tarefa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: EDITAR TAREFA / VISTO EXISTENTE */}
      {/* ===================================================================== */}
      {editingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Pencil className="w-5 h-5 text-indigo-600" />
                Editar Tarefa / Visto
              </h3>
              <button
                type="button"
                onClick={() => setEditingTask(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditTask} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nome / Título da Tarefa:
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Exercícios Pág. 32 - Solos e Fertilidade"
                  value={editTaskTitle}
                  onChange={(e) => setEditTaskTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Data de Realização/Entrega:
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: 24/03/2026"
                    value={editTaskDate}
                    onChange={(e) => setEditTaskDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Peso da Atividade:
                  </label>
                  <select
                    value={editTaskWeight}
                    onChange={(e) => setEditTaskWeight(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    <option value={1}>1x (Padrão)</option>
                    <option value={2}>2x (Relevante)</option>
                    <option value={3}>3x (Trabalho Bimestral)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Categoria da Avaliação:
                </label>
                <select
                  value={editTaskCategory}
                  onChange={(e) => setEditTaskCategory(e.target.value as 'ACP2' | 'AA')}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 bg-white"
                >
                  <option value="ACP2">ACP II (Vistos em Caderno/Tarefas - até 9,0)</option>
                  <option value="AA">AA (Atitudinal / Assiduidade - até 1,0)</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingTask(null)}
                  className="px-4 py-2 text-slate-600 font-bold hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: NOVO ALUNO */}
      {/* ===================================================================== */}
      {showNewStudentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Plus className="w-5 h-5 text-emerald-600" />
              Adicionar Aluno(a) à Turma
            </h3>

            <form onSubmit={handleCreateStudent} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nome Completo do Aluno:
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: ÁDILA KETLYN MACEDO DIAS"
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:outline-none font-medium uppercase"
                  autoFocus
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowNewStudentModal(false)}
                  className="px-4 py-2 text-slate-600 font-bold hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg shadow-xs cursor-pointer"
                >
                  Adicionar Aluno
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: CONFIRMAR RETIRADA DE ALUNO */}
      {/* ===================================================================== */}
      {studentToRemove && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <UserMinus className="w-5 h-5 text-rose-600" />
              Retirar Aluno da Turma
            </h3>
            <p className="text-xs text-slate-600">
              Deseja retirar <strong>{studentToRemove.name}</strong> (Matrícula: <span className="font-mono">{studentToRemove.studentCode}</span>) desta turma? Seus vistos e notas também serão removidos.
            </p>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 text-xs">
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
                  if (onDeleteStudent) onDeleteStudent(studentToRemove.id);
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
    </div>
  );
};
