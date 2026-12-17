import React, { useState, useRef, useEffect } from 'react';
import {
  FileSpreadsheet,
  Upload,
  CheckCircle2,
  AlertCircle,
  Download,
  Sparkles,
  RefreshCw,
  Table,
  Check,
  X,
  HelpCircle,
  Info,
  Layers,
  Award,
  ArrowRight,
  FolderPlus,
  Users,
  GraduationCap,
  BookOpen,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import confetti from 'canvas-confetti';
import { Student, ClassRoom, CurricularComponent, ComponentGrade, getStudentComponentGrade } from '../types';
import { getComponentsForStage, buildInitialStudentGrades } from '../data/mockData';

interface ImportTabProps {
  currentClass: ClassRoom;
  selectedComponent?: CurricularComponent;
  students: Student[];
  onBatchUpdateStudents: (updatedStudents: Student[]) => void;
  classes?: ClassRoom[];
  onAddClass?: (newClass: ClassRoom, newStudents: Student[]) => void;
  onSelectClass?: (classId: string) => void;
  onSwitchTab?: (tab: string) => void;
  initialMode?: 'exam_gabarito' | 'generic_notas' | 'new_class';
}

interface QuestionKey {
  colIndex: number;
  questionNumber: number;
  correctAnswer: string;
}

interface StudentExamRow {
  rowIndex: number;
  rawName: string;
  matchedStudent?: Student;
  answers: {
    questionNumber: number;
    marked: string;
    correct: string;
    isCorrect: boolean;
  }[];
  totalCorrect: number;
  totalQuestions: number;
  proportionalGrade10: number; // 0.0 - 10.0
  proportionalGradeAcp: number; // 0.0 - 9.0 (SECITECI)
  newMedia: number;
  newStatus: 'Aprovado' | 'Recuperação';
}

interface ParsedGenericRow {
  identifier: string;
  name: string;
  studentCode: string;
  acp1?: number;
  acp2?: number;
  aa?: number;
  attendancePercentage?: number;
  matchedStudent?: Student;
  status: 'matched' | 'unmatched';
}

export const ImportTab: React.FC<ImportTabProps> = ({
  currentClass,
  selectedComponent,
  students,
  onBatchUpdateStudents,
  classes = [],
  onAddClass,
  onSelectClass,
  onSwitchTab,
  initialMode = 'exam_gabarito',
}) => {
  const [activeMode, setActiveMode] = useState<'exam_gabarito' | 'generic_notas' | 'new_class'>(
    initialMode
  );
  const [fileName, setFileName] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<boolean>(false);

  // Target ACP selection: ACP I (Prova Teórica) or ACP II (Atividades)
  const [targetAcp, setTargetAcp] = useState<'acp1' | 'acp2'>('acp1');
  const [scaleTarget, setScaleTarget] = useState<'seciteci_9' | 'linear_10'>('seciteci_9');

  // Exam Gabarito Parsed Data
  const [detectedExamTitle, setDetectedExamTitle] = useState<string>('');
  const [officialKeys, setOfficialKeys] = useState<QuestionKey[]>([]);
  const [examRows, setExamRows] = useState<StudentExamRow[]>([]);
  const [selectedStudentPreview, setSelectedStudentPreview] = useState<StudentExamRow | null>(null);

  // Generic mode state
  const [genericRows, setGenericRows] = useState<ParsedGenericRow[]>([]);
  const [detectedColumns, setDetectedColumns] = useState<{ [key: string]: string }>({});

  // =========================================================================
  // STATE FOR NEW CLASS IMPORT
  // =========================================================================
  const [newClassName, setNewClassName] = useState<string>('1º Ano B - Agronegócio (Vespertino)');
  const [newClassStage, setNewClassStage] = useState<'1º Ano' | '2º Ano' | '3º Ano' | 'Subsequente'>(
    '1º Ano'
  );
  const [newClassCourse, setNewClassCourse] = useState<string>(
    'Técnico em Agronegócio (Concomitante Intercomplementar)'
  );
  const [newClassYear, setNewClassYear] = useState<string>('2026');
  const [newClassBimester, setNewClassBimester] = useState<string>('2º Bimestre');
  const [newClassStudents, setNewClassStudents] = useState<Student[]>([]);
  const [createdClassSuccess, setCreatedClassSuccess] = useState<{
    classId: string;
    className: string;
    studentCount: number;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const classStudents = students.filter((s) => s.classId === currentClass.id);

  useEffect(() => {
    if (initialMode) {
      setActiveMode(initialMode);
    }
  }, [initialMode]);

  // Helper to normalize student names for flexible matching
  const normalizeName = (str: string) => {
    if (!str) return '';
    return str
      .toUpperCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // remove accents
      .replace(/^\d+[\s\.\-]+/, '') // remove leading numbers like "1 - ", "1. "
      .replace(/\s+/g, ' ')
      .trim();
  };

  // Match raw string to a student in classStudents
  const findMatchingStudent = (raw: string): Student | undefined => {
    const cleanRaw = normalizeName(raw);
    if (!cleanRaw) return undefined;

    // Direct matricula match if digits present
    const digits = raw.match(/\b\d{6,8}\b/);
    if (digits) {
      const codeMatch = classStudents.find((s) => s.studentCode === digits[0]);
      if (codeMatch) return codeMatch;
    }

    // Substring or exact name match
    return classStudents.find((s) => {
      const cleanStd = normalizeName(s.name);
      return cleanRaw === cleanStd || cleanRaw.includes(cleanStd) || cleanStd.includes(cleanRaw);
    });
  };

  // =========================================================================
  // PARSER: Cadastrar Nova Turma a partir de Planilha
  // =========================================================================
  const parseNewClassSpreadsheet = (rawMatrix: any[][], fileLabel: string) => {
    try {
      if (!rawMatrix || rawMatrix.length < 2) {
        throw new Error('A planilha está vazia ou contém poucas linhas.');
      }

      // 1. Procurar nas primeiras linhas se há menção ao nome da Turma (Ex: "TURMA: 1º ANO B")
      let detectedTurmaName = '';
      for (let r = 0; r < Math.min(8, rawMatrix.length); r++) {
        const row = rawMatrix[r];
        if (!row) continue;
        for (let c = 0; c < Math.min(10, row.length); c++) {
          const cell = String(row[c] || '').trim();
          const lower = cell.toLowerCase();
          if (
            lower.startsWith('turma:') ||
            lower.startsWith('turma :') ||
            lower.startsWith('classe:') ||
            lower.startsWith('série:') ||
            lower.startsWith('etapa:')
          ) {
            const clean = cell.replace(/^(turma|classe|série|etapa):\s*/i, '').trim();
            if (clean.length >= 3) {
              detectedTurmaName = clean;
              break;
            }
          }
        }
        if (detectedTurmaName) break;
      }

      // 2. Identificar a linha de cabeçalho
      let headerRowIdx = -1;
      for (let r = 0; r < Math.min(12, rawMatrix.length); r++) {
        const row = rawMatrix[r];
        if (!row) continue;
        const rowText = row.map((cell) => String(cell || '').toLowerCase()).join(' ');
        if (rowText.includes('nome') || rowText.includes('aluno') || rowText.includes('estudante')) {
          headerRowIdx = r;
          break;
        }
      }

      if (headerRowIdx === -1) {
        headerRowIdx = 0;
      }

      const headerRow = rawMatrix[headerRowIdx].map((h: any) => String(h || '').trim());
      const headerLower = headerRow.map((h: string) => h.toLowerCase());

      const findCol = (terms: string[]) => {
        for (const t of terms) {
          const idx = headerLower.findIndex((h) => h.includes(t));
          if (idx >= 0) return idx;
        }
        return -1;
      };

      const colNome = findCol(['nome', 'aluno', 'estudante']);
      const colCod = findCol(['matricula', 'matrícula', 'codigo', 'código', 'ra', 'id']);
      const colRoll = findCol(['chamada', 'nº', 'numero', 'número', 'ordem']);
      const colAcp1 = findCol(['acp 1', 'acp i', 'acp1', 'prova', 'omr']);
      const colAcp2 = findCol(['acp 2', 'acp ii', 'acp2', 'visto', 'trabalho']);
      const colAa = findCol(['aa', 'atitudinal', 'atitude', 'participacao']);
      const colFreq = findCol(['freq', 'frequencia', 'frequência', 'presenca', 'presença']);

      if (colNome === -1) {
        throw new Error(
          'Não foi possível encontrar a coluna de Nome dos alunos (procure por "Nome", "Aluno" ou "Estudante").'
        );
      }

      const parsedStudents: Student[] = [];
      let rollCounter = 1;

      for (let r = headerRowIdx + 1; r < rawMatrix.length; r++) {
        const row = rawMatrix[r];
        if (!row || row.length === 0) continue;

        const rawNome = String(row[colNome] || '').trim();
        if (!rawNome || rawNome.toLowerCase() === 'nan' || rawNome.toLowerCase() === 'null') {
          continue;
        }

        const lower = rawNome.toLowerCase();
        if (
          [
            'total',
            'média',
            'media',
            'professor',
            'data',
            'assinatura',
            'observações',
            'legenda',
            'responsável',
          ].some((k) => lower.startsWith(k))
        ) {
          continue;
        }

        const cleanNome = rawNome.replace(/^\d+[\s\.\-]+/, '').trim().toUpperCase();
        if (cleanNome.length < 2) continue;

        // Extrair ou gerar matrícula
        let studentCode = colCod >= 0 ? String(row[colCod] || '').trim() : '';
        if (!studentCode || studentCode.toLowerCase() === 'nan' || studentCode === '---') {
          const digits = rawNome.match(/\b\d{6,8}\b/);
          studentCode = digits ? digits[0] : `250${Math.floor(1000 + rollCounter * 13)}`;
        }

        // Extrair ou calcular Nº de chamada
        let rollNumber = rollCounter;
        if (colRoll >= 0) {
          const parsedRoll = parseInt(String(row[colRoll] || '').replace(/[^\d]/g, ''), 10);
          if (!isNaN(parsedRoll) && parsedRoll > 0) {
            rollNumber = parsedRoll;
          }
        } else {
          const leadingNum = rawNome.match(/^(\d+)[\s\.\-]/);
          if (leadingNum) {
            rollNumber = parseInt(leadingNum[1], 10);
          }
        }

        // Parser de notas
        const parseGrade = (colIdx: number, defaultVal: number, maxVal: number) => {
          if (colIdx < 0) return defaultVal;
          const cell = String(row[colIdx] || '')
            .replace('%', '')
            .replace(',', '.')
            .trim();
          const n = parseFloat(cell);
          if (isNaN(n)) return defaultVal;
          return Math.min(maxVal, Math.max(0, Number(n.toFixed(1))));
        };

        const acp1 = parseGrade(colAcp1, 7.5, 9.0);
        const acp2 = parseGrade(colAcp2, 8.0, 9.0);
        const aa = parseGrade(colAa, 1.0, 1.0);
        const freq = parseGrade(colFreq, 95, 100);

        parsedStudents.push({
          id: `std-imp-${Date.now()}-${rollCounter}`,
          rollNumber,
          studentCode,
          name: cleanNome,
          classId: '', // preenchido ao confirmar
          acp1,
          acp2,
          aa,
          attendancePercentage: freq,
          notes: `Importado de planilha: ${fileLabel}`,
        });

        rollCounter++;
      }

      if (parsedStudents.length === 0) {
        throw new Error('Nenhum aluno com nome válido foi encontrado na planilha.');
      }

      // Ordenar por número de chamada
      parsedStudents.sort((a, b) => a.rollNumber - b.rollNumber);

      setNewClassStudents(parsedStudents);

      if (detectedTurmaName) {
        setNewClassName(detectedTurmaName);
        if (detectedTurmaName.includes('2º') || detectedTurmaName.includes('2')) {
          setNewClassStage('2º Ano');
        } else if (detectedTurmaName.includes('3º') || detectedTurmaName.includes('3')) {
          setNewClassStage('3º Ano');
        } else if (detectedTurmaName.toLowerCase().includes('subsequente')) {
          setNewClassStage('Subsequente');
        }
      } else {
        const fileBase = fileLabel.replace(/\.[^/.]+$/, '').replace(/_/g, ' ');
        if (
          fileBase.toLowerCase().includes('turma') ||
          fileBase.toLowerCase().includes('ano') ||
          fileBase.toLowerCase().includes('agro')
        ) {
          setNewClassName(fileBase);
        }
      }

      setErrorMessage(null);
      setCreatedClassSuccess(null);
    } catch (err: any) {
      setErrorMessage(err.message || 'Erro ao processar planilha de cadastro de nova turma.');
      setNewClassStudents([]);
    }
  };

  // Carregar exemplos prontos de novas turmas (1 clique)
  const handleLoadNewClassSample = (type: '1b' | '2b') => {
    let sampleClassName = '1º Ano B - Agronegócio (Vespertino)';
    let stage: '1º Ano' | '2º Ano' = '1º Ano';
    let names: string[] = [];

    if (type === '1b') {
      sampleClassName = '1º Ano B - Agronegócio (Vespertino)';
      stage = '1º Ano';
      names = [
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
        'LEONARDO HENRIQUE ALMEIDA',
        'LORENA VITORIA MOREIRA',
        'LUCAS GABRIEL MENDES',
        'MARIA CLARA DOS ANJOS',
        'MARIA EDUARDA FONSECA',
        'MATHEUS HENRIQUE NUNES',
        'MURILO AUGUSTO CAMPOS',
        'NICOLAS EDUARDO RAMOS',
        'OTAVIO HENRIQUE CARDOSO',
        'PIETRO GABRIEL LIMA',
        'RAFAEL VINICIUS SOUZA',
        'REBECA VITORIA SANTANA',
        'SAMUEL LUCAS BARROS',
        'SOPHIA CRISTINA MACIEL',
        'THIAGO HENRIQUE TOLEDO',
      ];
    } else {
      sampleClassName = '2º Ano B - Agronegócio (Supervisor de Exploração)';
      stage = '2º Ano';
      names = [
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
        'KAUAN HENRIQUE PEIXOTO',
        'LETICIA GABRIELA CORREA',
        'LUIZ FELIPE BRAGA',
        'MANUELA VITORIA NEVES',
        'MARCOS VINICIUS SALLES',
        'NATALIA CRISTINA GODOY',
        'PAULO ROBERTO FIGUEIREDO',
        'RENAN GABRIEL AZEVEDO',
        'RODRIGO CESAR DAMASCENO',
        'SARAH BEATRIZ VASCONCELOS',
        'VITOR HUGO BICALHO',
        'VINICIUS HENRIQUE PRADO',
        'YASMIN GABRIELA TELES',
        'YAGO VINICIUS FAGUNDES',
        'ZION GABRIEL XAVIER',
      ];
    }

    setNewClassName(sampleClassName);
    setNewClassStage(stage);
    setNewClassCourse('Técnico em Agronegócio (Concomitante Intercomplementar)');

    const generatedStudents = names.map((name, idx) => ({
      id: `std-sample-${Date.now()}-${idx + 1}`,
      rollNumber: idx + 1,
      studentCode: `250${2000 + idx}`,
      name,
      classId: '',
      acp1: Number((6.8 + (idx % 4) * 0.7).toFixed(1)),
      acp2: Number((7.2 + (idx % 3) * 0.6).toFixed(1)),
      aa: 1.0,
      attendancePercentage: 88 + (idx % 12),
      notes: 'Matrícula regular ETEC Sorriso 2026.',
    }));

    setNewClassStudents(generatedStudents);
    setActiveMode('new_class');
    setFileName(`Chamada_Oficial_${sampleClassName.replace(/\s+/g, '_')}.xlsx`);
    setCreatedClassSuccess(null);
    setErrorMessage(null);
  };

  // Baixar modelo oficial para cadastro de nova turma
  const handleDownloadNewClassExcelTemplate = () => {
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
      [6, '2501006', 'DANIEL LUCAS PEREIRA', 8.0, 8.4, 1.0, 95, 'Matrícula Regular'],
    ];

    const worksheetData = [
      ['TURMA: 1º ANO B - TÉCNICO EM AGRONEGÓCIO - SECITECI/MT - ETEC SORRISO'],
      ['Instruções: Preencha os nomes dos alunos. As colunas de notas e frequência são opcionais.'],
      headers,
      ...sampleRows,
    ];

    const ws = XLSX.utils.aoa_to_sheet(worksheetData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Nova_Turma');

    XLSX.writeFile(wb, 'Modelo_Cadastro_Nova_Turma_EduGabarito.xlsx');
  };

  // Salvar a nova turma e os alunos no sistema
  const handleCreateAndSaveNewClass = () => {
    if (!newClassName.trim()) {
      setErrorMessage('Por favor, informe o nome da nova turma.');
      return;
    }
    if (newClassStudents.length === 0) {
      setErrorMessage('Nenhum aluno carregado. Selecione uma planilha ou utilize os exemplos acima.');
      return;
    }

    const newClassId = `class-${Date.now()}`;
    const components = getComponentsForStage(newClassStage);

    const createdClass: ClassRoom = {
      id: newClassId,
      name: newClassName.trim(),
      course: newClassCourse.trim() || 'Técnico em Agronegócio (Concomitante Intercomplementar)',
      stageYear: newClassStage,
      institution: 'SECITECI/MT - ETEC Sorriso',
      academicYear: newClassYear || '2026',
      bimester: newClassBimester || '2º Bimestre',
      components,
    };

    const finalizedStudents: Student[] = newClassStudents.map((s, idx) => {
      const baseGrades = {
        acp1: typeof s.acp1 === 'number' ? s.acp1 : 7.5,
        acp2: typeof s.acp2 === 'number' ? s.acp2 : 8.0,
        aa: typeof s.aa === 'number' ? s.aa : 1.0,
        attendancePercentage: typeof s.attendancePercentage === 'number' ? s.attendancePercentage : 95,
      };
      return {
        ...s,
        id: `std-${newClassId}-${idx + 1}`,
        classId: newClassId,
        rollNumber: s.rollNumber || idx + 1,
        ...baseGrades,
        gradesByComponent: buildInitialStudentGrades(baseGrades),
      };
    });

    if (onAddClass) {
      onAddClass(createdClass, finalizedStudents);
    }

    try {
      confetti({
        particleCount: 85,
        spread: 70,
        origin: { y: 0.6 },
      });
    } catch (e) {}

    setCreatedClassSuccess({
      classId: newClassId,
      className: createdClass.name,
      studentCount: finalizedStudents.length,
    });
    setErrorMessage(null);
  };

  // =========================================================================
  // PARSER: Planilha de Prova (Gabarito na primeira coluna + Alunos nas linhas seguintes)
  // =========================================================================
  const parseExamGabaritoSpreadsheet = (rawMatrix: any[][], fileLabel: string) => {
    try {
      if (!rawMatrix || rawMatrix.length < 2) {
        throw new Error('A planilha está vazia ou contém poucas linhas.');
      }

      // 1. Localizar a linha que contém "Gabarito"
      let gabaritoRowIdx = -1;
      let gabaritoColIdx = 0;

      for (let r = 0; r < Math.min(25, rawMatrix.length); r++) {
        const row = rawMatrix[r];
        if (!row) continue;
        for (let c = 0; c < Math.min(5, row.length); c++) {
          const val = String(row[c] || '').trim().toLowerCase();
          if (val.includes('gabarito')) {
            gabaritoRowIdx = r;
            gabaritoColIdx = c;
            break;
          }
        }
        if (gabaritoRowIdx !== -1) break;
      }

      if (gabaritoRowIdx === -1) {
        throw new Error(
          'Não foi encontrada a linha com a palavra "Gabarito" na planilha. Verifique se existe uma linha identificada como "Gabarito" na primeira coluna.'
        );
      }

      const gabaritoRow = rawMatrix[gabaritoRowIdx];

      // 2. Extrair questões da linha de Gabarito
      const keys: QuestionKey[] = [];
      for (let c = gabaritoColIdx + 1; c < gabaritoRow.length; c++) {
        const cell = String(gabaritoRow[c] || '').trim();
        if (cell && cell.toLowerCase() !== 'nan' && cell.toLowerCase() !== 'null') {
          let qNum = keys.length + 1;
          // Verificar se a linha anterior tem número de questão
          if (gabaritoRowIdx > 0 && rawMatrix[gabaritoRowIdx - 1]) {
            const headerCell = String(rawMatrix[gabaritoRowIdx - 1][c] || '').trim();
            const cleanNum = headerCell.replace(/[^\d]/g, '');
            if (cleanNum) {
              qNum = parseInt(cleanNum, 10);
            }
          }
          keys.push({
            colIndex: c,
            questionNumber: qNum,
            correctAnswer: cell.toUpperCase(),
          });
        }
      }

      if (keys.length === 0) {
        throw new Error('Nenhuma alternativa de resposta foi identificada na linha do Gabarito.');
      }

      // 3. Extrair alunos a partir da linha seguinte ao gabarito
      const rows: StudentExamRow[] = [];
      const totalQuestions = keys.length;

      for (let r = gabaritoRowIdx + 1; r < rawMatrix.length; r++) {
        const rowData = rawMatrix[r];
        if (!rowData) continue;

        const rawName = String(rowData[gabaritoColIdx] || '').trim();
        if (!rawName || rawName.toLowerCase() === 'nan' || rawName.toLowerCase() === 'null') {
          continue;
        }

        // Pular rodapés
        const lowerRaw = rawName.toLowerCase();
        if (
          ['total', 'média', 'media', 'professor', 'data', 'nota'].some((t) =>
            lowerRaw.startsWith(t)
          )
        ) {
          continue;
        }

        let totalCorrect = 0;
        const answers = keys.map((k) => {
          const markedVal = String(rowData[k.colIndex] || '').trim().toUpperCase();
          const cleanMarked =
            markedVal && markedVal !== 'NAN' && markedVal !== 'NULL' ? markedVal : '-';
          const isCorrect = cleanMarked === k.correctAnswer;
          if (isCorrect) totalCorrect++;

          return {
            questionNumber: k.questionNumber,
            marked: cleanMarked,
            correct: k.correctAnswer,
            isCorrect,
          };
        });

        // Proporção de 0 a 10
        const proportionalGrade10 = Number(((totalCorrect / totalQuestions) * 10.0).toFixed(1));
        // Escala ACP SECITECI (max 9.0)
        const proportionalGradeAcp = Number(((totalCorrect / totalQuestions) * 9.0).toFixed(1));

        const matchedStudent = findMatchingStudent(rawName);

        // Recalcular média
        const activeAcpNota =
          scaleTarget === 'seciteci_9' ? proportionalGradeAcp : proportionalGrade10;
        const acp1Nota = targetAcp === 'acp1' ? activeAcpNota : matchedStudent?.acp1 || 0;
        const acp2Nota = targetAcp === 'acp2' ? activeAcpNota : matchedStudent?.acp2 || 0;
        const aaNota = matchedStudent?.aa || 1.0;
        const calculatedMedia = Number(((acp1Nota + acp2Nota) / 2.0 + aaNota).toFixed(1));
        const status = calculatedMedia >= 6.0 ? 'Aprovado' : 'Recuperação';

        rows.push({
          rowIndex: r,
          rawName,
          matchedStudent,
          answers,
          totalCorrect,
          totalQuestions,
          proportionalGrade10,
          proportionalGradeAcp,
          newMedia: calculatedMedia,
          newStatus: status,
        });
      }

      setOfficialKeys(keys);
      setExamRows(rows);
      setDetectedExamTitle(`${fileLabel} (${keys.length} Questões)`);
      setErrorMessage(null);
      setImportSuccess(false);
      setSelectedStudentPreview(rows[0] || null);
    } catch (err: any) {
      setErrorMessage(err.message || 'Erro ao processar planilha de gabarito.');
      setExamRows([]);
      setOfficialKeys([]);
    }
  };

  // =========================================================================
  // PARSER: Planilha Genérica (Notas, Vistos, Atitudinal)
  // =========================================================================
  const parseGenericSpreadsheet = (rawMatrix: any[][]) => {
    try {
      if (!rawMatrix || rawMatrix.length < 2) {
        throw new Error('A planilha deve conter cabeçalho e linhas de dados.');
      }

      const headers = rawMatrix[0].map((h: any) => String(h || '').trim());
      const headersLower = headers.map((h: string) => h.toLowerCase());

      const findColIdx = (terms: string[]) => {
        for (const t of terms) {
          const idx = headersLower.findIndex((h: string) => h.includes(t));
          if (idx >= 0) return { name: headers[idx], index: idx };
        }
        return null;
      };

      const colNome = findColIdx(['nome', 'aluno', 'estudante']);
      const colCod = findColIdx(['codigo', 'código', 'matricula', 'matrícula', 'ra', 'id']);
      const colAcp1 = findColIdx(['acp 1', 'acp i', 'acp1', 'acpi', 'prova', 'omr', 'nota prova']);
      const colAcp2 = findColIdx([
        'acp 2',
        'acp ii',
        'acp2',
        'acpii',
        'visto',
        'trabalho',
        'tarefa',
      ]);
      const colAa = findColIdx(['aa', 'atitudinal', 'atitude', 'participacao', 'participação']);
      const colFreq = findColIdx(['freq', 'frequencia', 'frequência', 'presenca', 'presença']);

      setDetectedColumns({
        Nome: colNome?.name || 'Não identificado',
        Código: colCod?.name || 'Não identificado',
        'ACP I (Prova)': colAcp1?.name || 'Padrão atual',
        'ACP II (Vistos)': colAcp2?.name || 'Padrão atual',
        'AA (Atitudinal)': colAa?.name || 'Padrão atual',
        Frequência: colFreq?.name || 'Padrão atual',
      });

      const parsed: ParsedGenericRow[] = [];
      for (let r = 1; r < rawMatrix.length; r++) {
        const row = rawMatrix[r];
        if (!row || row.length === 0) continue;

        const nomeVal = colNome ? String(row[colNome.index] || '').trim() : '';
        const codVal = colCod ? String(row[colCod.index] || '').trim() : '';

        if (!nomeVal && !codVal) continue;

        let matched = classStudents.find((s) => codVal && s.studentCode === codVal);
        if (!matched && nomeVal) {
          matched = findMatchingStudent(nomeVal);
        }

        const parseNum = (colInfo: { index: number } | null, maxVal: number) => {
          if (!colInfo) return undefined;
          const strVal = String(row[colInfo.index] || '')
            .replace('%', '')
            .replace(',', '.')
            .trim();
          const n = parseFloat(strVal);
          if (isNaN(n)) return undefined;
          if (n > 9.0 && n <= 10.0 && maxVal === 9.0) {
            return Number(((n / 10.0) * 9.0).toFixed(1));
          }
          return Math.min(maxVal, Math.max(0, Number(n.toFixed(1))));
        };

        parsed.push({
          identifier: codVal || nomeVal || `Linha ${r}`,
          name: nomeVal || matched?.name || 'Aluno Desconhecido',
          studentCode: codVal || matched?.studentCode || '---',
          acp1: parseNum(colAcp1, 9.0),
          acp2: parseNum(colAcp2, 9.0),
          aa: parseNum(colAa, 1.0),
          attendancePercentage: parseNum(colFreq, 100),
          matchedStudent: matched,
          status: matched ? 'matched' : 'unmatched',
        });
      }

      setGenericRows(parsed);
      setErrorMessage(null);
      setImportSuccess(false);
    } catch (e: any) {
      setErrorMessage(e.message || 'Erro ao processar dados da planilha genérica.');
      setGenericRows([]);
    }
  };

  // =========================================================================
  // HANDLERS: Upload de Arquivo (.xlsx, .xls, .csv)
  // =========================================================================
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setImportSuccess(false);
    setErrorMessage(null);

    const reader = new FileReader();

    if (file.name.endsWith('.csv')) {
      reader.onload = (evt) => {
        const text = evt.target?.result as string;
        // Parse CSV to matrix
        const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
        const sep = lines[0]?.includes(';') ? ';' : ',';
        const matrix = lines.map((line) =>
          line.split(sep).map((c) => c.replace(/^["']|["']$/g, '').trim())
        );

        if (activeMode === 'new_class') {
          parseNewClassSpreadsheet(matrix, file.name);
        } else if (activeMode === 'exam_gabarito') {
          parseExamGabaritoSpreadsheet(matrix, file.name);
        } else {
          parseGenericSpreadsheet(matrix);
        }
      };
      reader.readAsText(file, 'UTF-8');
    } else {
      // Excel .xlsx ou .xls
      reader.onload = (evt) => {
        try {
          const data = new Uint8Array(evt.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const matrix = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' }) as any[][];

          if (activeMode === 'new_class') {
            parseNewClassSpreadsheet(matrix, file.name);
          } else if (activeMode === 'exam_gabarito') {
            parseExamGabaritoSpreadsheet(matrix, file.name);
          } else {
            parseGenericSpreadsheet(matrix);
          }
        } catch (err: any) {
          setErrorMessage('Erro ao ler arquivo Excel: ' + err.message);
        }
      };
      reader.readAsArrayBuffer(file);
    }
  };

  // =========================================================================
  // GERADORES DE TESTE RÁPIDO (Agronegócio 9Q, Cálculo 5Q, Fundamentos 21Q)
  // =========================================================================
  const handleLoadSubjectSample = (subjectType: 'agro' | 'calculo' | 'fundamentos') => {
    let numQ = 9;
    let label = 'Agronegócio, Meio Ambiente e Des. Sustentável';
    let gabarito = ['A', 'B', 'C', 'D', 'A', 'B', 'C', 'D', 'E'];

    if (subjectType === 'calculo') {
      numQ = 5;
      label = 'Cálculos e Soluções Técnicas I';
      gabarito = ['B', 'C', 'A', 'D', 'E'];
    } else if (subjectType === 'fundamentos') {
      numQ = 21;
      label = 'Fundamentos de Gestão e Prática Profissional';
      gabarito = [
        'A', 'C', 'D', 'B', 'A', 'E', 'C', 'B', 'D', 'A',
        'E', 'B', 'C', 'A', 'D', 'E', 'B', 'C', 'A', 'D', 'B',
      ];
    }

    const headerRow = ['Aluno', ...Array.from({ length: numQ }, (_, i) => `Q${i + 1}`)];
    const gabaritoRow = ['Gabarito', ...gabarito];

    const options = ['A', 'B', 'C', 'D', 'E'];
    const studentRows = classStudents.map((std, idx) => {
      const answers = Array.from({ length: numQ }, (_, qIdx) => {
        if ((idx + qIdx) % 7 === 0) {
          const wrong = options.filter((o) => o !== gabarito[qIdx]);
          return wrong[idx % wrong.length];
        }
        return gabarito[qIdx];
      });

      return [`${std.rollNumber} - ${std.name}`, ...answers];
    });

    const matrix = [headerRow, gabaritoRow, ...studentRows];
    setActiveMode('exam_gabarito');
    setFileName(`Prova_${label.replace(/\s+/g, '_')}_${numQ}Q.xlsx`);
    parseExamGabaritoSpreadsheet(matrix, label);
  };

  // =========================================================================
  // CONFIRMAR E SALVAR NOTAS NO DIÁRIO DA TURMA
  // =========================================================================
  const handleApplyExamGrades = () => {
    if (examRows.length === 0) return;

    let updatedCount = 0;
    const compId = selectedComponent?.id;

    const updatedStudentsList = students.map((std) => {
      const match = examRows.find(
        (r) =>
          r.matchedStudent?.id === std.id ||
          normalizeName(r.rawName) === normalizeName(std.name) ||
          r.rawName.includes(std.name) ||
          std.name.includes(r.rawName)
      );

      if (match) {
        updatedCount++;
        const gradeToApply =
          scaleTarget === 'seciteci_9' ? match.proportionalGradeAcp : match.proportionalGrade10;

        const currentCompGrade = getStudentComponentGrade(std, compId);
        const updatedCompGrade: ComponentGrade = {
          ...currentCompGrade,
          [targetAcp]: gradeToApply,
        };

        return {
          ...std,
          [targetAcp]: gradeToApply,
          ...(compId
            ? {
                gradesByComponent: {
                  ...(std.gradesByComponent || {}),
                  [compId]: updatedCompGrade,
                },
              }
            : {}),
        };
      }
      return std;
    });

    onBatchUpdateStudents(updatedStudentsList);
    setImportSuccess(true);
  };

  const handleApplyGenericGrades = () => {
    if (genericRows.length === 0) return;
    const compId = selectedComponent?.id;

    const updatedList = students.map((std) => {
      const match = genericRows.find(
        (r) =>
          r.matchedStudent?.id === std.id ||
          (r.studentCode && r.studentCode === std.studentCode) ||
          normalizeName(r.name) === normalizeName(std.name)
      );

      if (match) {
        const currentCompGrade = getStudentComponentGrade(std, compId);
        const updatedCompGrade: ComponentGrade = {
          ...currentCompGrade,
          acp1: match.acp1 !== undefined ? match.acp1 : currentCompGrade.acp1,
          acp2: match.acp2 !== undefined ? match.acp2 : currentCompGrade.acp2,
          aa: match.aa !== undefined ? match.aa : currentCompGrade.aa,
          attendancePercentage:
            match.attendancePercentage !== undefined
              ? match.attendancePercentage
              : currentCompGrade.attendancePercentage,
        };

        return {
          ...std,
          acp1: match.acp1 !== undefined ? match.acp1 : std.acp1,
          acp2: match.acp2 !== undefined ? match.acp2 : std.acp2,
          aa: match.aa !== undefined ? match.aa : std.aa,
          attendancePercentage:
            match.attendancePercentage !== undefined
              ? match.attendancePercentage
              : std.attendancePercentage,
          ...(compId
            ? {
                gradesByComponent: {
                  ...(std.gradesByComponent || {}),
                  [compId]: updatedCompGrade,
                },
              }
            : {}),
        };
      }
      return std;
    });

    onBatchUpdateStudents(updatedList);
    setImportSuccess(true);
  };

  // Download modelo de Prova com Gabarito
  const handleDownloadExamExcelTemplate = () => {
    const numQ = 9;
    const sampleHeaders = ['Aluno', ...Array.from({ length: numQ }, (_, i) => `Q${i + 1}`)];
    const gabaritoRow = ['Gabarito', 'A', 'B', 'C', 'D', 'A', 'B', 'C', 'D', 'E'];

    const studentSampleRows = classStudents.slice(0, 10).map((s) => [
      `${s.rollNumber} - ${s.name}`,
      'A', 'B', 'C', 'D', 'A', 'B', 'C', 'D', 'E',
    ]);

    const worksheetData = [sampleHeaders, gabaritoRow, ...studentSampleRows];
    const ws = XLSX.utils.aoa_to_sheet(worksheetData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Gabarito_Prova');

    XLSX.writeFile(
      wb,
      `Modelo_Planilha_Correcao_Gabarito_${currentClass.name.replace(/\s+/g, '_')}.xlsx`
    );
  };

  const matchedExamCount = examRows.filter((r) => r.matchedStudent).length;

  return (
    <div className="space-y-6">
      {/* Top Header Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 rounded-2xl p-6 text-white shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 text-xs font-bold mb-2">
              <FileSpreadsheet className="w-4 h-4" />
              Automação de Planilhas & Turmas • SECITECI / MT
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Central de Importação de Planilhas
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100 mt-1 max-w-3xl">
              Cadastre <strong>novas turmas inteiras</strong> importando a lista de chamada/matrícula
              ou lance notas de <strong>provas por gabarito</strong> (Agronegócio, Cálculo, Fundamentos)
              e consolidados regimentais da SECITECI.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeMode === 'new_class' ? (
              <button
                onClick={handleDownloadNewClassExcelTemplate}
                className="px-3.5 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-white font-bold rounded-xl text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer border border-emerald-400/40"
              >
                <Download className="w-4 h-4" />
                Baixar Modelo de Nova Turma .xlsx
              </button>
            ) : (
              <button
                onClick={handleDownloadExamExcelTemplate}
                className="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer border border-white/20"
              >
                <Download className="w-4 h-4" />
                Baixar Modelo de Prova .xlsx
              </button>
            )}
          </div>
        </div>

        {/* 1-Click Fast Load Buttons */}
        <div className="mt-5 pt-4 border-t border-emerald-800/60 flex flex-wrap items-center gap-2">
          {activeMode === 'new_class' ? (
            <>
              <span className="text-xs font-bold text-emerald-200 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                Criar Turma de Teste com 1 Clique:
              </span>
              <button
                onClick={() => handleLoadNewClassSample('1b')}
                className="px-3 py-1.5 rounded-lg bg-emerald-700/80 hover:bg-emerald-600 text-white text-xs font-bold transition-colors cursor-pointer border border-emerald-500/40 flex items-center gap-1.5"
              >
                🌱 1º Ano B - Agronegócio (35 Alunos)
              </button>
              <button
                onClick={() => handleLoadNewClassSample('2b')}
                className="px-3 py-1.5 rounded-lg bg-teal-700/80 hover:bg-teal-600 text-white text-xs font-bold transition-colors cursor-pointer border border-teal-500/40 flex items-center gap-1.5"
              >
                🚜 2º Ano B - Supervisor de Exploração (30 Alunos)
              </button>
            </>
          ) : (
            <>
              <span className="text-xs font-bold text-emerald-200 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                Carregar Prova de Teste com 1 Clique:
              </span>
              <button
                onClick={() => handleLoadSubjectSample('agro')}
                className="px-3 py-1.5 rounded-lg bg-emerald-700/70 hover:bg-emerald-600 text-white text-xs font-bold transition-colors cursor-pointer border border-emerald-500/40"
              >
                🌱 Agronegócio (9Q)
              </button>
              <button
                onClick={() => handleLoadSubjectSample('calculo')}
                className="px-3 py-1.5 rounded-lg bg-teal-700/70 hover:bg-teal-600 text-white text-xs font-bold transition-colors cursor-pointer border border-teal-500/40"
              >
                📐 Cálculo (5Q)
              </button>
              <button
                onClick={() => handleLoadSubjectSample('fundamentos')}
                className="px-3 py-1.5 rounded-lg bg-indigo-700/70 hover:bg-indigo-600 text-white text-xs font-bold transition-colors cursor-pointer border border-indigo-500/40"
              >
                📊 Fundamentos (21Q)
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mode Selector Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => {
            setActiveMode('new_class');
            setErrorMessage(null);
            setImportSuccess(false);
          }}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer transition-all ${
            activeMode === 'new_class'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <FolderPlus className="w-4 h-4 text-emerald-300" />
          <span>Cadastrar Nova Turma via Planilha</span>
          <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-amber-400 text-amber-950 uppercase tracking-wide">
            Nova Turma
          </span>
        </button>

        <button
          onClick={() => {
            setActiveMode('exam_gabarito');
            setErrorMessage(null);
            setImportSuccess(false);
          }}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer transition-all ${
            activeMode === 'exam_gabarito'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Planilha de Correção de Prova (Gabarito)</span>
        </button>

        <button
          onClick={() => {
            setActiveMode('generic_notas');
            setErrorMessage(null);
            setImportSuccess(false);
          }}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer transition-all ${
            activeMode === 'generic_notas'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Lançar Notas / Vistos em Turma Existente</span>
        </button>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-3 text-sm animate-fadeIn">
          <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Atenção no arquivo ou dados:</p>
            <p>{errorMessage}</p>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODE 3: CADASTRAR NOVA TURMA VIA PLANILHA (.XLSX / .CSV) */}
      {/* ===================================================================== */}
      {activeMode === 'new_class' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Class Config & File Upload (5 cols) */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs font-black">
                    1
                  </span>
                  Configurações da Nova Turma
                </h2>

                <div className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nome da Nova Turma:
                    </label>
                    <input
                      type="text"
                      value={newClassName}
                      onChange={(e) => setNewClassName(e.target.value)}
                      placeholder="Ex: 1º Ano B - Agronegócio (Vespertino)"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-900 focus:outline-emerald-600 focus:bg-white transition-all"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      Se a planilha contiver &ldquo;Turma: ...&rdquo;, este campo é preenchido
                      automaticamente.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Etapa / Ano:
                      </label>
                      <select
                        value={newClassStage}
                        onChange={(e) => setNewClassStage(e.target.value as any)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-emerald-600 cursor-pointer"
                      >
                        <option value="1º Ano">1º Ano (8 Disciplinas)</option>
                        <option value="2º Ano">2º Ano (7 Disciplinas)</option>
                        <option value="3º Ano">3º Ano (6 Disciplinas)</option>
                        <option value="Subsequente">Subsequente (8 Disc.)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Bimestre / Semestre:
                      </label>
                      <select
                        value={newClassBimester}
                        onChange={(e) => setNewClassBimester(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-emerald-600 cursor-pointer"
                      >
                        <option value="1º Bimestre">1º Bimestre</option>
                        <option value="2º Bimestre">2º Bimestre</option>
                        <option value="3º Bimestre">3º Bimestre</option>
                        <option value="4º Bimestre">4º Bimestre</option>
                        <option value="1º Semestre">1º Semestre</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Curso Técnico (PPC SECITECI):
                    </label>
                    <input
                      type="text"
                      value={newClassCourse}
                      onChange={(e) => setNewClassCourse(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 focus:outline-emerald-600"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center justify-between">
                    <span>Arquivo da Planilha (.xlsx, .csv):</span>
                    <button
                      type="button"
                      onClick={handleDownloadNewClassExcelTemplate}
                      className="text-emerald-700 hover:text-emerald-800 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      Baixar Modelo .xlsx
                    </button>
                  </h3>

                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                  />

                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-emerald-300 hover:border-emerald-500 bg-emerald-50/30 hover:bg-emerald-50/60 transition-all rounded-2xl p-6 text-center cursor-pointer group"
                  >
                    <Upload className="w-10 h-10 text-emerald-600 mx-auto mb-2 group-hover:scale-110 transition-transform" />
                    <p className="text-sm font-bold text-slate-800">
                      Clique para selecionar a planilha da nova turma
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Suporta arquivos do Excel (.xlsx, .xls) e CSV com lista de alunos
                    </p>
                    {fileName && (
                      <span className="inline-block mt-3 px-3 py-1 bg-white border border-emerald-300 text-emerald-800 rounded-lg text-xs font-mono font-bold shadow-2xs">
                        {fileName}
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-200 text-xs text-emerald-900 space-y-1.5">
                  <p className="font-bold flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4 text-emerald-700" />
                    Vínculo Curricular Automático:
                  </p>
                  <p className="text-[11px] text-emerald-800">
                    Ao criar a turma no <strong>{newClassStage}</strong>, ela herdará
                    automaticamente os componentes curriculares oficiais da SECITECI/MT (ex:{' '}
                    <em>Cálculo, Agronegócio, Tecnologias Digitais, Gestão</em>) com suas cargas horárias
                    e ementas.
                  </p>
                </div>
              </div>
            </div>

            {/* Students Preview & Class Creation (7 cols) */}
            <div className="lg:col-span-7 space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs font-black">
                        2
                      </span>
                      Prévia dos Alunos a Serem Cadastrados
                    </h2>
                    <p className="text-xs text-slate-500">
                      {newClassStudents.length > 0
                        ? `${newClassStudents.length} alunos prontos para a turma "${newClassName}"`
                        : 'Carregue um arquivo .xlsx/.csv ou clique em um dos exemplos rápidos acima'}
                    </p>
                  </div>

                  {newClassStudents.length > 0 && (
                    <button
                      type="button"
                      onClick={handleCreateAndSaveNewClass}
                      className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold rounded-xl text-xs sm:text-sm shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Criar Turma e Cadastrar ({newClassStudents.length})
                    </button>
                  )}
                </div>

                {createdClassSuccess && (
                  <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-xl text-xs text-emerald-900 space-y-3 animate-fadeIn">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-extrabold text-sm text-emerald-900">
                          Turma &ldquo;{createdClassSuccess.className}&rdquo; criada com sucesso!
                        </p>
                        <p className="text-xs text-emerald-800 mt-0.5">
                          Foram matriculados <strong>{createdClassSuccess.studentCount} alunos</strong>{' '}
                          e a turma já está selecionada como ativa no topo do sistema.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-emerald-200">
                      {onSwitchTab && (
                        <>
                          <button
                            type="button"
                            onClick={() => onSwitchTab('turmas')}
                            className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
                          >
                            <Users className="w-3.5 h-3.5" />
                            Ver Alunos na Aba 1
                          </button>
                          <button
                            type="button"
                            onClick={() => onSwitchTab('vistos')}
                            className="px-3 py-1.5 rounded-lg bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Lançar Vistos na Aba 3
                          </button>
                          <button
                            type="button"
                            onClick={() => onSwitchTab('boletim')}
                            className="px-3 py-1.5 rounded-lg bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            Abrir Boletim SECITECI
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {newClassStudents.length > 0 ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-500 font-semibold px-1">
                      <span>Total de alunos extraídos: {newClassStudents.length}</span>
                      <span>Etapa: {newClassStage} • Ano 2026</span>
                    </div>

                    <div className="max-h-96 overflow-y-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="bg-slate-50 text-[10px] font-extrabold uppercase text-slate-500 sticky top-0 border-b border-slate-200">
                          <tr>
                            <th className="py-2.5 px-3 text-center w-12">Nº</th>
                            <th className="py-2.5 px-3">Código/Matrícula</th>
                            <th className="py-2.5 px-3">Nome do Aluno</th>
                            <th className="py-2.5 px-2 text-center">ACP I (0-9)</th>
                            <th className="py-2.5 px-2 text-center">ACP II (0-9)</th>
                            <th className="py-2.5 px-2 text-center">AA (0-1)</th>
                            <th className="py-2.5 px-2 text-center">Freq. %</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {newClassStudents.map((std, i) => (
                            <tr key={std.id || i} className="hover:bg-slate-50/80">
                              <td className="py-2 px-3 text-center font-bold text-slate-500">
                                {std.rollNumber || i + 1}
                              </td>
                              <td className="py-2 px-3 font-mono font-semibold text-slate-700">
                                {std.studentCode}
                              </td>
                              <td className="py-2 px-3 font-bold text-slate-900">{std.name}</td>
                              <td className="py-2 px-2 text-center font-semibold text-slate-700">
                                {std.acp1.toFixed(1)}
                              </td>
                              <td className="py-2 px-2 text-center font-semibold text-slate-700">
                                {std.acp2.toFixed(1)}
                              </td>
                              <td className="py-2 px-2 text-center font-semibold text-slate-700">
                                {std.aa.toFixed(1)}
                              </td>
                              <td className="py-2 px-2 text-center font-bold text-emerald-800">
                                {std.attendancePercentage}%
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="py-16 text-center text-slate-400 space-y-3">
                    <FolderPlus className="w-12 h-12 mx-auto opacity-30 text-emerald-700" />
                    <div>
                      <p className="text-sm font-bold text-slate-700">
                        Nenhuma planilha de turma carregada ainda
                      </p>
                      <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                        Faça o upload de uma lista de chamada em Excel (.xlsx, .csv) ou clique em um
                        dos botões de teste rápido acima (
                        <span className="font-semibold text-emerald-700">1º Ano B</span> ou{' '}
                        <span className="font-semibold text-teal-700">2º Ano B</span>) para ver o
                        cadastro em funcionamento imediato.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODE 1: CORREÇÃO DE PROVA POR GABARITO (AGRONEGÓCIO, CÁLCULO, FUNDAMENTOS) */}
      {/* ===================================================================== */}
      {activeMode === 'exam_gabarito' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Upload & Configuration Card (5 cols) */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs font-black">
                    1
                  </span>
                  Carregar Planilha (.xlsx, .xls ou .csv)
                </h2>

                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                />

                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-emerald-300 hover:border-emerald-500 bg-emerald-50/30 hover:bg-emerald-50/60 transition-all rounded-2xl p-6 text-center cursor-pointer group"
                >
                  <Upload className="w-10 h-10 text-emerald-600 mx-auto mb-2 group-hover:scale-110 transition-transform" />
                  <p className="text-sm font-bold text-slate-800">
                    Clique para selecionar planilha de prova
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Suporta arquivos Excel (.xlsx, .xls) e CSV com gabarito oficial
                  </p>
                  {fileName && (
                    <span className="inline-block mt-3 px-3 py-1 bg-white border border-emerald-300 text-emerald-800 rounded-lg text-xs font-mono font-bold shadow-2xs">
                      {fileName}
                    </span>
                  )}
                </div>

                {/* Configuration Options */}
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Configuração de Lançamento no Diário:
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Atribuir Nota da Prova como:
                      </label>
                      <select
                        value={targetAcp}
                        onChange={(e) => setTargetAcp(e.target.value as any)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-emerald-600 cursor-pointer"
                      >
                        <option value="acp1">ACP I (Prova Escrita / Teórica)</option>
                        <option value="acp2">ACP II (Avaliação Procedimental)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Escala de Conversão:
                      </label>
                      <select
                        value={scaleTarget}
                        onChange={(e) => setScaleTarget(e.target.value as any)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-emerald-600 cursor-pointer"
                      >
                        <option value="seciteci_9">SECITECI (Teto 9,0 pontos)</option>
                        <option value="linear_10">Linear (Teto 10,0 pontos)</option>
                      </select>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-1">
                    <p className="font-bold text-slate-800 flex items-center gap-1.5">
                      <Info className="w-3.5 h-3.5 text-emerald-700" />
                      Regra de Cálculo Institucional:
                    </p>
                    <p className="font-mono text-[11px] text-emerald-900 font-bold">
                      Média Final = [ (ACP I + ACP II) ÷ 2 ] + AA
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Média mínima para aprovação direta: <strong>6,0</strong>.
                    </p>
                  </div>
                </div>
              </div>

              {/* Detected Gabarito Details */}
              {officialKeys.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                      Gabarito Reconhecido ({officialKeys.length} Questões):
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                      Identificado com Sucesso
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-1 bg-slate-50 rounded-xl border border-slate-100">
                    {officialKeys.map((k) => (
                      <span
                        key={k.questionNumber}
                        className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 shadow-2xs font-mono"
                      >
                        <span className="text-slate-400">Q{k.questionNumber}:</span>
                        <span className="text-emerald-700 font-black">{k.correctAnswer}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Results Preview & Confirmation (7 cols) */}
            <div className="lg:col-span-7 space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs font-black">
                        2
                      </span>
                      Prévia dos Acertos, Notas & Médias Recalculadas
                    </h2>
                    <p className="text-xs text-slate-500">
                      {examRows.length > 0
                        ? `${matchedExamCount} de ${examRows.length} alunos vinculados à turma ativa (${currentClass.name})`
                        : 'Aguardando envio de planilha ou clique em um dos testes no topo'}
                    </p>
                  </div>

                  {examRows.length > 0 && (
                    <button
                      type="button"
                      onClick={handleApplyExamGrades}
                      className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold rounded-xl text-xs shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Salvar Notas no Diário Oficial
                    </button>
                  )}
                </div>

                {examRows.length > 0 ? (
                  <div className="space-y-4">
                    <div className="max-h-96 overflow-y-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="bg-slate-50 text-[10px] font-extrabold uppercase text-slate-500 sticky top-0 border-b border-slate-200">
                          <tr>
                            <th className="py-2.5 px-3">Aluno</th>
                            <th className="py-2.5 px-2 text-center">Acertos</th>
                            <th className="py-2.5 px-2 text-center">Nota Prova (0-10)</th>
                            <th className="py-2.5 px-2 text-center">
                              {scaleTarget === 'seciteci_9' ? 'Nota ACP (0-9)' : 'Nota ACP (0-10)'}
                            </th>
                            <th className="py-2.5 px-2 text-center">Nova Média</th>
                            <th className="py-2.5 px-2 text-center">Situação</th>
                            <th className="py-2.5 px-2 text-center">Detalhes</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {examRows.map((row) => {
                            const isSelected = selectedStudentPreview?.rawName === row.rawName;
                            const displayedAcp =
                              scaleTarget === 'seciteci_9'
                                ? row.proportionalGradeAcp
                                : row.proportionalGrade10;

                            return (
                              <tr
                                key={row.rowIndex}
                                onClick={() => setSelectedStudentPreview(row)}
                                className={`cursor-pointer transition-colors ${
                                  isSelected
                                    ? 'bg-emerald-50/70 font-semibold'
                                    : 'hover:bg-slate-50/80'
                                }`}
                              >
                                <td className="py-2.5 px-3">
                                  <div className="font-bold text-slate-900">{row.rawName}</div>
                                  <div className="text-[10px] text-slate-500 font-mono">
                                    {row.matchedStudent
                                      ? `Código: ${row.matchedStudent.studentCode} • Nº ${row.matchedStudent.rollNumber}`
                                      : 'Não vinculado diretamente'}
                                  </div>
                                </td>
                                <td className="py-2.5 px-2 text-center font-bold text-slate-800">
                                  {row.totalCorrect} / {row.totalQuestions}
                                </td>
                                <td className="py-2.5 px-2 text-center font-mono font-bold text-slate-700">
                                  {row.proportionalGrade10.toFixed(1)}
                                </td>
                                <td className="py-2.5 px-2 text-center font-bold text-emerald-800">
                                  {displayedAcp.toFixed(1)}
                                </td>
                                <td className="py-2.5 px-2 text-center">
                                  <span
                                    className={`font-black px-2 py-0.5 rounded-md text-[11px] ${
                                      row.newMedia >= 6.0
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-rose-100 text-rose-800'
                                    }`}
                                  >
                                    {row.newMedia.toFixed(1)}
                                  </span>
                                </td>
                                <td className="py-2.5 px-2 text-center">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      row.newStatus === 'Aprovado'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-amber-100 text-amber-800'
                                    }`}
                                  >
                                    {row.newStatus}
                                  </span>
                                </td>
                                <td className="py-2.5 px-2 text-center">
                                  <span className="text-[10px] text-emerald-700 font-bold hover:underline">
                                    Ver respostas
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Detailed Question Chip Breakdown for Selected Student */}
                    {selectedStudentPreview && (
                      <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-extrabold text-slate-800">
                            Espelho de Respostas: {selectedStudentPreview.rawName}
                          </h4>
                          <span className="text-xs text-slate-500 font-bold">
                            Total de Acertos: {selectedStudentPreview.totalCorrect} de{' '}
                            {selectedStudentPreview.totalQuestions}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-1">
                          {selectedStudentPreview.answers.map((ans) => (
                            <span
                              key={ans.questionNumber}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono font-bold ${
                                ans.isCorrect
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                  : 'bg-rose-100 text-rose-800 border border-rose-300'
                              }`}
                            >
                              <span>Q{ans.questionNumber}:</span>
                              <span>{ans.marked}</span>
                              {ans.isCorrect ? (
                                <Check className="w-3 h-3 text-emerald-700" />
                              ) : (
                                <span className="text-[10px] text-rose-600">({ans.correct})</span>
                              )}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="py-14 text-center text-slate-400 space-y-2">
                    <Table className="w-10 h-10 mx-auto opacity-40" />
                    <p className="text-sm font-semibold text-slate-600">
                      Nenhuma planilha de prova carregada no momento
                    </p>
                    <p className="text-xs text-slate-400 max-w-sm mx-auto">
                      Faça o upload de uma planilha no formato institucional ou clique em um dos
                      botões de exemplo rápido acima (Agronegócio, Cálculo ou Fundamentos).
                    </p>
                  </div>
                )}

                {importSuccess && (
                  <div className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl text-xs font-bold flex items-center gap-2 animate-fadeIn">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>
                      Notas de{' '}
                      {targetAcp === 'acp1'
                        ? 'ACP I (Prova Escrita)'
                        : 'ACP II (Avaliação Procedimental)'}{' '}
                      salvas com sucesso! As médias regimentais de <strong>{currentClass.name}</strong>{' '}
                      foram recalculadas pela fórmula oficial. Confira na aba{' '}
                      <strong>5. Boletim SECITECI</strong>.
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODE 2: PLANILHA CONSOLIDADA (NOTAS / VISTOS / FREQUÊNCIA) */}
      {/* ===================================================================== */}
      {activeMode === 'generic_notas' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs font-black">
                    1
                  </span>
                  Selecionar Planilha com Colunas de Notas
                </h2>

                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-emerald-300 hover:border-emerald-500 bg-emerald-50/30 hover:bg-emerald-50/60 transition-all rounded-2xl p-6 text-center cursor-pointer group"
                >
                  <Upload className="w-10 h-10 text-emerald-600 mx-auto mb-2 group-hover:scale-110 transition-transform" />
                  <p className="text-sm font-bold text-slate-800">
                    Carregar Planilha de Notas e Vistos
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Colunas aceitas: Nome, Código, ACP I, ACP II, AA e Frequência
                  </p>
                  {fileName && (
                    <span className="inline-block mt-3 px-3 py-1 bg-white border border-emerald-300 text-emerald-800 rounded-lg text-xs font-mono font-bold shadow-2xs">
                      {fileName}
                    </span>
                  )}
                </div>

                {Object.keys(detectedColumns).length > 0 && (
                  <div className="space-y-2 pt-2">
                    <h3 className="text-xs font-bold text-slate-600 uppercase">
                      Colunas Reconhecidas:
                    </h3>
                    <div className="space-y-1.5 text-xs">
                      {Object.entries(detectedColumns).map(([f, d]) => (
                        <div
                          key={f}
                          className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100"
                        >
                          <span className="font-semibold text-slate-700">{f}:</span>
                          <span
                            className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded-md ${
                              d.includes('Não')
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {d}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Prévia dos Dados Mapeados</h2>
                    <p className="text-xs text-slate-500">
                      {genericRows.length > 0
                        ? `${genericRows.filter((r) => r.status === 'matched').length} de ${genericRows.length} linhas vinculadas a alunos da turma (${currentClass.name})`
                        : 'Nenhum dado carregado ainda'}
                    </p>
                  </div>

                  {genericRows.length > 0 && (
                    <button
                      type="button"
                      onClick={handleApplyGenericGrades}
                      className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold rounded-xl text-xs shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Confirmar e Atualizar Diário
                    </button>
                  )}
                </div>

                {genericRows.length > 0 ? (
                  <div className="max-h-80 overflow-y-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="bg-slate-50 text-[10px] font-extrabold uppercase text-slate-500 sticky top-0 border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 px-3">Código</th>
                          <th className="py-2.5 px-3">Nome</th>
                          <th className="py-2.5 px-2 text-center">ACP I (0-9)</th>
                          <th className="py-2.5 px-2 text-center">ACP II (0-9)</th>
                          <th className="py-2.5 px-2 text-center">AA (0-1)</th>
                          <th className="py-2.5 px-2 text-center">Média</th>
                          <th className="py-2.5 px-2 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {genericRows.map((r, i) => {
                          const curAcp1 =
                            r.acp1 !== undefined ? r.acp1 : r.matchedStudent?.acp1 || 0;
                          const curAcp2 =
                            r.acp2 !== undefined ? r.acp2 : r.matchedStudent?.acp2 || 0;
                          const curAa = r.aa !== undefined ? r.aa : r.matchedStudent?.aa || 0;
                          const media = Number((((curAcp1 + curAcp2) / 2) + curAa).toFixed(1));

                          return (
                            <tr key={i} className="hover:bg-slate-50/80">
                              <td className="py-2 px-3 font-mono font-semibold text-slate-600">
                                {r.studentCode}
                              </td>
                              <td className="py-2 px-3 font-bold text-slate-900">{r.name}</td>
                              <td className="py-2 px-2 text-center font-bold text-slate-700">
                                {curAcp1.toFixed(1)}
                              </td>
                              <td className="py-2 px-2 text-center font-bold text-slate-700">
                                {curAcp2.toFixed(1)}
                              </td>
                              <td className="py-2 px-2 text-center font-bold text-slate-700">
                                {curAa.toFixed(1)}
                              </td>
                              <td className="py-2 px-2 text-center font-black text-emerald-800">
                                {media.toFixed(1)}
                              </td>
                              <td className="py-2 px-2 text-center">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    r.status === 'matched'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}
                                >
                                  {r.status === 'matched' ? 'Vinculado' : 'Manual'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="py-12 text-center text-slate-400 space-y-2">
                    <Table className="w-10 h-10 mx-auto opacity-40" />
                    <p className="text-sm font-semibold text-slate-600">Nenhum dado importado</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
