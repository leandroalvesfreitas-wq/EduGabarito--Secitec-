export interface QuestionResult {
  questionNumber: number;
  markedOption: string; // 'A' | 'B' | 'C' | 'D' | 'E' | 'BLANK' | 'MULTIPLE'
  correctOption: string;
  isCorrect: boolean;
  status: 'CORRECT' | 'INCORRECT' | 'BLANK' | 'MULTIPLE';
  observation?: string;
}

export interface CorrectionReport {
  id: string;
  studentId?: string;
  detectedStudentName: string;
  examTitle: string;
  totalQuestions: number;
  totalCorrect: number;
  totalIncorrect: number;
  totalBlank: number;
  totalMultiple: number;
  proportionalGrade: number; // 0.0 - 10.0 (converted to ACP scale 0.0 - 9.0 or 0.0 - 10.0)
  answers: QuestionResult[];
  pedagogicalFeedback: string;
  createdAt: string;
  imageThumbnail?: string;
}

export interface OfficialKeyItem {
  questionNumber: number;
  correctOption: string;
}

export interface CurricularComponent {
  id: string;
  code: string;
  name: string;
  yearStage: '1º Ano' | '2º Ano' | '3º Ano' | 'Subsequente';
  workloadHours: number;
  workloadLessons: number;
  teacherProfile?: string;
  ementaSummary?: string;
}

export interface ComponentGrade {
  acp1: number; // Avaliação Conceitual e Procedimental I (Provas) - Max 9.0
  acp2: number; // Avaliação Conceitual e Procedimental II (Trabalhos/Vistos) - Max 9.0
  aa: number; // Avaliação Atitudinal (Assiduidade, pontualidade, disciplina) - Max 1.0
  recuperacao?: number; // Prova de Recuperação se necessário
  attendancePercentage: number; // Frequência em aulas (Mínimo 75% para aprovação)
  notes?: string;
  reports?: CorrectionReport[];
}

export interface Student {
  id: string;
  studentCode: string; // e.g. "2500993"
  rollNumber: number;
  name: string;
  classId: string;
  acp1: number; // Avaliação Conceitual e Procedimental I (Provas) - Max 9.0
  acp2: number; // Avaliação Conceitual e Procedimental II (Trabalhos/Vistos) - Max 9.0
  aa: number; // Avaliação Atitudinal (Assiduidade, pontualidade, disciplina) - Max 1.0
  recuperacao?: number; // Prova de Recuperação se necessário
  attendancePercentage: number; // Frequência em aulas (Mínimo 75% para aprovação)
  notes?: string;
  reports?: CorrectionReport[];
  // Map of grades per curricular component: componentId -> ComponentGrade
  gradesByComponent?: Record<string, ComponentGrade>;
}

// Helper to get a student's grades for a specific curricular component with fallback
export function getStudentComponentGrade(student: Student, componentId?: string): ComponentGrade {
  if (componentId && student.gradesByComponent && student.gradesByComponent[componentId]) {
    const cg = student.gradesByComponent[componentId];
    return {
      acp1: typeof cg.acp1 === 'number' ? cg.acp1 : (student.acp1 ?? 7.0),
      acp2: typeof cg.acp2 === 'number' ? cg.acp2 : (student.acp2 ?? 7.0),
      aa: typeof cg.aa === 'number' ? cg.aa : (student.aa ?? 1.0),
      recuperacao: cg.recuperacao ?? student.recuperacao,
      attendancePercentage: typeof cg.attendancePercentage === 'number' ? cg.attendancePercentage : (student.attendancePercentage ?? 90),
      notes: cg.notes || student.notes,
      reports: cg.reports || (componentId === 'cst-1' ? student.reports || [] : []),
    };
  }

  // If no componentId is specified or it's the primary default component (cst-1)
  if (!componentId || componentId === 'cst-1') {
    return {
      acp1: student.acp1 ?? 7.0,
      acp2: student.acp2 ?? 7.0,
      aa: student.aa ?? 1.0,
      recuperacao: student.recuperacao,
      attendancePercentage: student.attendancePercentage ?? 90,
      notes: student.notes,
      reports: student.reports || [],
    };
  }

  // Provide deterministic realistic variation when grades have not yet been explicitly edited for this discipline
  const charSum = componentId.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const delta1 = ((charSum % 7) - 3) * 0.3; // -0.9 to +0.9
  const delta2 = (((charSum + 2) % 7) - 3) * 0.25;
  const acp1 = Math.min(9.0, Math.max(2.0, Number(((student.acp1 ?? 7.0) + delta1).toFixed(1))));
  const acp2 = Math.min(9.0, Math.max(2.0, Number(((student.acp2 ?? 7.0) + delta2).toFixed(1))));
  const freq = Math.min(100, Math.max(65, (student.attendancePercentage ?? 90) + ((charSum % 5) - 2)));

  return {
    acp1,
    acp2,
    aa: student.aa ?? 1.0,
    recuperacao: student.recuperacao,
    attendancePercentage: freq,
    notes: student.notes,
    reports: [],
  };
}

export interface ClassRoom {
  id: string;
  name: string;
  course: string;
  stageYear: '1º Ano' | '2º Ano' | '3º Ano' | 'Subsequente';
  institution: string; // e.g. "SECITECI/MT - ETEC Sorriso"
  academicYear: string;
  bimester: string;
  components: CurricularComponent[];
}

export interface HomeworkTask {
  id: string;
  classId: string;
  componentId?: string;
  title: string;
  date: string;
  weight: number;
  category: 'ACP1' | 'ACP2' | 'AA';
}

export type VistoStatus = 'complete' | 'half' | 'none';

export interface VistoRecord {
  studentId: string;
  taskId: string;
  status: VistoStatus;
}

export interface GradingConfig {
  calculationFormula: 'SECITECI_OFFICIAL' | 'ARITHMETIC';
  passingGrade: number; // 6.0
  minimumAttendance: number; // 75%
  maxACP1: number; // 9.0
  maxACP2: number; // 9.0
  maxAA: number; // 1.0
}
