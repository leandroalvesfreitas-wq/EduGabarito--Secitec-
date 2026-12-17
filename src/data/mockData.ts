import {
  ClassRoom,
  Student,
  HomeworkTask,
  VistoRecord,
  GradingConfig,
  OfficialKeyItem,
  CurricularComponent,
  ComponentGrade,
} from '../types';

export const SECITECI_COMPONENTS_1_ANO: CurricularComponent[] = [
  {
    id: 'cpt-1',
    code: 'CPT-I',
    name: 'Comunicação Profissional e Técnica I',
    yearStage: '1º Ano',
    workloadHours: 33,
    workloadLessons: 40,
    teacherProfile: 'Graduação em Letras, Administração ou Agronegócio',
    ementaSummary: 'Elaboração de textos técnicos (relatórios, laudos), oratória e comunicação para Recursos Naturais.',
  },
  {
    id: 'cst-1',
    code: 'CST-I',
    name: 'Cálculos e Soluções Técnicas I',
    yearStage: '1º Ano',
    workloadHours: 33,
    workloadLessons: 40,
    teacherProfile: 'Graduação em Matemática, Administração ou Contabilidade',
    ementaSummary: 'Sistemas de medidas rurais (hectare, alqueire, volume), proporções, regra de três e escalas agrícolas.',
  },
  {
    id: 'fpp-1',
    code: 'FPPP',
    name: 'Fundamentos para a Prática Profissional e Pesquisa',
    yearStage: '1º Ano',
    workloadHours: 33,
    workloadLessons: 40,
    teacherProfile: 'Graduação em qualquer área do conhecimento',
    ementaSummary: 'Ética profissional, direitos humanos, segurança no trabalho, NR-17, EPIs/EPCs e metodologia.',
  },
  {
    id: 'tdt-1',
    code: 'TDT-I',
    name: 'Tecnologias Digitais para o Trabalho I',
    yearStage: '1º Ano',
    workloadHours: 33,
    workloadLessons: 40,
    teacherProfile: 'Graduação em Informática, Administração ou Agronegócio',
    ementaSummary: 'Ferramentas digitais de pesquisa, softwares de texto, planilhas, apresentações e ética digital.',
  },
  {
    id: 'fg-1',
    code: 'FG',
    name: 'Fundamentos de Gestão',
    yearStage: '1º Ano',
    workloadHours: 67,
    workloadLessons: 80,
    teacherProfile: 'Graduação em Administração, Agronegócio ou áreas afins',
    ementaSummary: 'Teoria da administração, processos administrativos (PODC), ferramentas da qualidade, 5S e gestão do tempo.',
  },
  {
    id: 'ff-1',
    code: 'FF',
    name: 'Fundamentos de Finanças',
    yearStage: '1º Ano',
    workloadHours: 67,
    workloadLessons: 80,
    teacherProfile: 'Graduação em Administração, Contabilidade ou Agronegócio',
    ementaSummary: 'Gestão financeira, ciclo operacional, demonstrações contábeis rurais, índices de endividamento e liquidez.',
  },
  {
    id: 'amds-1',
    code: 'AMDS',
    name: 'Agronegócio, Meio Ambiente e Desenvolvimento Sustentável',
    yearStage: '1º Ano',
    workloadHours: 67,
    workloadLessons: 80,
    teacherProfile: 'Graduação em Administração, Agronomia ou Agronegócio',
    ementaSummary: 'Legislação ambiental, gestão de resíduos rurais, ILPF, agricultura de baixo carbono e sustentabilidade.',
  },
  {
    id: 'mpca-1',
    code: 'MPCA',
    name: 'Marketing e Processos Comerciais no Agronegócio',
    yearStage: '1º Ano',
    workloadHours: 67,
    workloadLessons: 80,
    teacherProfile: 'Graduação em Administração, Agronegócio ou áreas afins',
    ementaSummary: 'Pesquisa de mercado rural, 4 Ps no agronegócio, canais de distribuição, precificação e comercialização de commodities.',
  },
];

export const SECITECI_COMPONENTS_2_ANO: CurricularComponent[] = [
  {
    id: 'cpt-2',
    code: 'CPT-II',
    name: 'Comunicação Profissional e Técnica II',
    yearStage: '2º Ano',
    workloadHours: 33,
    workloadLessons: 40,
    teacherProfile: 'Graduação em Letras, Administração ou Agronegócio',
  },
  {
    id: 'cst-2',
    code: 'CST-II',
    name: 'Cálculos e Soluções Técnicas II',
    yearStage: '2º Ano',
    workloadHours: 34,
    workloadLessons: 40,
    teacherProfile: 'Graduação em Matemática, Administração ou Contabilidade',
  },
  {
    id: 'tdt-2',
    code: 'TDT-II',
    name: 'Tecnologias Digitais para o Trabalho II',
    yearStage: '2º Ano',
    workloadHours: 33,
    workloadLessons: 40,
    teacherProfile: 'Graduação em Informática, Administração ou Agronegócio',
  },
  {
    id: 'spa-2',
    code: 'SPA',
    name: 'Sistemas de Produção Agropecuária',
    yearStage: '2º Ano',
    workloadHours: 67,
    workloadLessons: 80,
    teacherProfile: 'Graduação em Agronomia, Agronegócio ou áreas afins',
  },
  {
    id: 'st-2',
    code: 'STCA',
    name: 'Segurança do Trabalho no Contexto Agroindustrial',
    yearStage: '2º Ano',
    workloadHours: 67,
    workloadLessons: 80,
    teacherProfile: 'Graduação em Segurança do Trabalho, Agronegócio ou afins',
  },
  {
    id: 'gqs-2',
    code: 'GQSPA',
    name: 'Gestão da Qualidade e Sustentabilidade na Produção Agropecuária',
    yearStage: '2º Ano',
    workloadHours: 100,
    workloadLessons: 120,
    teacherProfile: 'Graduação em Agronomia, Agronegócio ou áreas afins',
  },
  {
    id: 'gm-2',
    code: 'GMAUA',
    name: 'Gestão da Manutenção e Automação em Unidades Armazenadoras',
    yearStage: '2º Ano',
    workloadHours: 66,
    workloadLessons: 80,
    teacherProfile: 'Graduação em Automação, Agronomia, Agronegócio',
  },
];

export const SECITECI_COMPONENTS_3_ANO: CurricularComponent[] = [
  {
    id: 'cpt-3',
    code: 'CPT-III',
    name: 'Comunicação Profissional e Técnica III',
    yearStage: '3º Ano',
    workloadHours: 33,
    workloadLessons: 40,
  },
  {
    id: 'cst-3',
    code: 'CST-III',
    name: 'Cálculos e Soluções Técnicas III',
    yearStage: '3º Ano',
    workloadHours: 33,
    workloadLessons: 40,
  },
  {
    id: 'etp-3',
    code: 'ETPCGS',
    name: 'Equipamentos e Tecnologias de Pós Colheita de Grãos e Sementes',
    yearStage: '3º Ano',
    workloadHours: 67,
    workloadLessons: 80,
  },
  {
    id: 'coop-3',
    code: 'CGCP',
    name: 'Cooperativismo e Gestão de Cadeias Produtivas',
    yearStage: '3º Ano',
    workloadHours: 100,
    workloadLessons: 120,
  },
  {
    id: 'log-3',
    code: 'LCPA',
    name: 'Logística e Comercialização de Produtos Agropecuários',
    yearStage: '3º Ano',
    workloadHours: 100,
    workloadLessons: 120,
  },
  {
    id: 'emp-3',
    code: 'EIT',
    name: 'Empreendedorismo e Inovação Tecnológica',
    yearStage: '3º Ano',
    workloadHours: 67,
    workloadLessons: 80,
  },
];

export const SECITECI_COMPONENTS_SUBSEQUENTE: CurricularComponent[] = [
  { id: 'sub-1', code: '001', name: 'Fundamentos para a Vida Social e Profissional', yearStage: 'Subsequente', workloadHours: 40, workloadLessons: 48 },
  { id: 'sub-2', code: '002', name: 'Informática Aplicada ao Trabalho', yearStage: 'Subsequente', workloadHours: 40, workloadLessons: 48 },
  { id: 'sub-3', code: '003', name: 'Português Instrumental', yearStage: 'Subsequente', workloadHours: 40, workloadLessons: 48 },
  { id: 'sub-4', code: '004', name: 'Fundamentos de Gestão', yearStage: 'Subsequente', workloadHours: 80, workloadLessons: 96 },
  { id: 'sub-5', code: '005', name: 'Fundamentos de Finanças', yearStage: 'Subsequente', workloadHours: 60, workloadLessons: 72 },
  { id: 'sub-6', code: '006', name: 'Matemática Financeira', yearStage: 'Subsequente', workloadHours: 80, workloadLessons: 96 },
  { id: 'sub-7', code: '007', name: 'Agronegócio, Meio Ambiente e Desenvolvimento Sustentável', yearStage: 'Subsequente', workloadHours: 60, workloadLessons: 72 },
  { id: 'sub-8', code: '008', name: 'Projeto Integrador I', yearStage: 'Subsequente', workloadHours: 60, workloadLessons: 72 },
];

export const getComponentsForStage = (
  stage: '1º Ano' | '2º Ano' | '3º Ano' | 'Subsequente'
): CurricularComponent[] => {
  switch (stage) {
    case '1º Ano':
      return SECITECI_COMPONENTS_1_ANO;
    case '2º Ano':
      return SECITECI_COMPONENTS_2_ANO;
    case '3º Ano':
      return SECITECI_COMPONENTS_3_ANO;
    case 'Subsequente':
      return SECITECI_COMPONENTS_SUBSEQUENTE;
    default:
      return SECITECI_COMPONENTS_1_ANO;
  }
};

export const INITIAL_CLASSES: ClassRoom[] = [
  {
    id: 'class-1a-agro',
    name: '1º Ano A - Agronegócio (SECI/TI - MAT - AGRO)',
    course: 'Técnico em Agronegócio (Concomitante Intercomplementar)',
    stageYear: '1º Ano',
    institution: 'SECITECI/MT - ETEC Sorriso',
    academicYear: '2026',
    bimester: '2º Bimestre',
    components: SECITECI_COMPONENTS_1_ANO,
  },
  {
    id: 'class-2a-agro',
    name: '2º Ano A - Agronegócio (Supervisor de Exploração)',
    course: 'Técnico em Agronegócio (Concomitante Intercomplementar)',
    stageYear: '2º Ano',
    institution: 'SECITECI/MT - ETEC Sorriso',
    academicYear: '2026',
    bimester: '2º Bimestre',
    components: SECITECI_COMPONENTS_2_ANO,
  },
  {
    id: 'class-3a-agro',
    name: '3º Ano A - Agronegócio (Assistente de Vendas)',
    course: 'Técnico em Agronegócio (Concomitante Intercomplementar)',
    stageYear: '3º Ano',
    institution: 'SECITECI/MT - ETEC Sorriso',
    academicYear: '2026',
    bimester: '2º Bimestre',
    components: SECITECI_COMPONENTS_3_ANO,
  },
  {
    id: 'class-sub-agro',
    name: 'Turma Subsequente / Noturno - Agronegócio',
    course: 'Técnico em Agronegócio (Subsequente)',
    stageYear: 'Subsequente',
    institution: 'SECITECI/MT - ETEC Sorriso',
    academicYear: '2026',
    bimester: '1º Semestre',
    components: SECITECI_COMPONENTS_SUBSEQUENTE,
  },
];

// Official 37 students extracted from TURMA: 1º ANO A - SECI/TI - MAT - AGRO
export const OFFICIAL_1A_STUDENTS: Student[] = [
  { id: 'std-1', rollNumber: 1, studentCode: '2500993', name: 'ADILA KETLYN MACEDO DIAS', classId: 'class-1a-agro', acp1: 8.5, acp2: 8.8, aa: 1.0, attendancePercentage: 98, notes: 'Aluna exemplar com destaque em Cálculos e Soluções Técnicas.' },
  { id: 'std-2', rollNumber: 2, studentCode: '2501076', name: 'ANDRELLY PEREIRA DE ARAUJO', classId: 'class-1a-agro', acp1: 7.2, acp2: 7.5, aa: 0.9, attendancePercentage: 92 },
  { id: 'std-3', rollNumber: 3, studentCode: '2481148', name: 'ANGELICA GOMES MENDE', classId: 'class-1a-agro', acp1: 8.0, acp2: 8.2, aa: 1.0, attendancePercentage: 95 },
  { id: 'std-4', rollNumber: 4, studentCode: '2432671', name: 'ANTONIO ANGELO DA SILVA SANTOS', classId: 'class-1a-agro', acp1: 6.5, acp2: 7.0, aa: 0.8, attendancePercentage: 88 },
  { id: 'std-5', rollNumber: 5, studentCode: '2502488', name: 'BRUNO ARAUJO LIMA', classId: 'class-1a-agro', acp1: 5.8, acp2: 6.2, aa: 0.8, attendancePercentage: 85 },
  { id: 'std-6', rollNumber: 6, studentCode: '2501011', name: 'CARLOS HENRIQUE MENDONÇA CAMARA', classId: 'class-1a-agro', acp1: 8.8, acp2: 9.0, aa: 1.0, attendancePercentage: 96 },
  { id: 'std-7', rollNumber: 7, studentCode: '2501035', name: 'EDUARDA DOS SANTOS SOUSA', classId: 'class-1a-agro', acp1: 7.8, acp2: 8.0, aa: 0.9, attendancePercentage: 94 },
  { id: 'std-8', rollNumber: 9, studentCode: '2500849', name: 'ERIK TRINDADE SOARES', classId: 'class-1a-agro', acp1: 6.0, acp2: 6.5, aa: 0.7, attendancePercentage: 82 },
  { id: 'std-9', rollNumber: 10, studentCode: '2433238', name: 'EVELYN VITORIA SOUZA SILVA', classId: 'class-1a-agro', acp1: 7.5, acp2: 7.8, aa: 0.9, attendancePercentage: 91 },
  { id: 'std-10', rollNumber: 11, studentCode: '2502153', name: 'EVERTON RUAN SANTOS LOPES (SAÍDA 11:20)', classId: 'class-1a-agro', acp1: 6.8, acp2: 7.0, aa: 0.8, attendancePercentage: 86 },
  { id: 'std-11', rollNumber: 12, studentCode: '2575780', name: 'GUSTAVO ARAUJO SILVA', classId: 'class-1a-agro', acp1: 7.0, acp2: 7.2, aa: 0.9, attendancePercentage: 90 },
  { id: 'std-12', rollNumber: 13, studentCode: '2501125', name: 'IANY DOS SANTOS PEREIRA (SAÍDA 11:30)', classId: 'class-1a-agro', acp1: 7.4, acp2: 7.6, aa: 0.9, attendancePercentage: 89 },
  { id: 'std-13', rollNumber: 14, studentCode: '2500852', name: 'ISAAC MATIAS RIBEIRO', classId: 'class-1a-agro', acp1: 8.2, acp2: 8.5, aa: 1.0, attendancePercentage: 95 },
  { id: 'std-14', rollNumber: 15, studentCode: '2500959', name: 'JUAN PABLO BARBOSA DE SOUZA', classId: 'class-1a-agro', acp1: 6.2, acp2: 6.5, aa: 0.8, attendancePercentage: 84 },
  { id: 'std-15', rollNumber: 16, studentCode: '2381690', name: 'JULIA BELTRAME ALMEIDA', classId: 'class-1a-agro', acp1: 9.0, acp2: 8.9, aa: 1.0, attendancePercentage: 99 },
  { id: 'std-16', rollNumber: 17, studentCode: '2470791', name: 'KAUA BATEZINI OLIVEIRA', classId: 'class-1a-agro', acp1: 7.6, acp2: 8.0, aa: 0.9, attendancePercentage: 93 },
  { id: 'std-17', rollNumber: 18, studentCode: '2434105', name: 'KEVIN RICCIELLE DE OLIVEIRA', classId: 'class-1a-agro', acp1: 5.4, acp2: 5.8, aa: 0.7, attendancePercentage: 79, notes: 'Necessita reforço no cálculo de conversão de medidas agrárias.' },
  { id: 'std-18', rollNumber: 19, studentCode: '2466763', name: 'LAURA CRISTTINY GONÇALVES FROIS', classId: 'class-1a-agro', acp1: 8.7, acp2: 8.8, aa: 1.0, attendancePercentage: 97 },
  { id: 'std-19', rollNumber: 20, studentCode: '2434301', name: 'LUANA HELENA ANJOS DE JESUS', classId: 'class-1a-agro', acp1: 7.9, acp2: 8.1, aa: 0.9, attendancePercentage: 94 },
  { id: 'std-20', rollNumber: 21, studentCode: '2501074', name: 'MAICON OLIVEIRA RAMOS', classId: 'class-1a-agro', acp1: 6.6, acp2: 7.0, aa: 0.8, attendancePercentage: 87 },
  { id: 'std-21', rollNumber: 22, studentCode: '2501729', name: 'MARCELA SOARES CORREA', classId: 'class-1a-agro', acp1: 8.4, acp2: 8.6, aa: 1.0, attendancePercentage: 96 },
  { id: 'std-22', rollNumber: 23, studentCode: '2501183', name: 'MAYANE DA CONCEIÇÃO PEREIRA', classId: 'class-1a-agro', acp1: 7.5, acp2: 7.8, aa: 0.9, attendancePercentage: 92 },
  { id: 'std-23', rollNumber: 24, studentCode: '2500997', name: 'MAYRA CAMILLA COSTA SILVA', classId: 'class-1a-agro', acp1: 8.1, acp2: 8.4, aa: 1.0, attendancePercentage: 95 },
  { id: 'std-24', rollNumber: 25, studentCode: '2501184', name: 'MICAELLY VITORIA SILVA DOS SANTOS', classId: 'class-1a-agro', acp1: 7.8, acp2: 8.0, aa: 0.9, attendancePercentage: 93 },
  { id: 'std-25', rollNumber: 26, studentCode: '2432289', name: 'NARA NAUANNY DO NASCIMENTO SILVA', classId: 'class-1a-agro', acp1: 8.3, acp2: 8.5, aa: 1.0, attendancePercentage: 96 },
  { id: 'std-26', rollNumber: 27, studentCode: '2500823', name: 'PAULO CESAR DE ALMEIDA FILHO', classId: 'class-1a-agro', acp1: 7.1, acp2: 7.4, aa: 0.8, attendancePercentage: 89 },
  { id: 'std-27', rollNumber: 28, studentCode: '2501093', name: 'PAULO HEMANUEL SOARES OLIVEIRA', classId: 'class-1a-agro', acp1: 6.9, acp2: 7.2, aa: 0.9, attendancePercentage: 88 },
  { id: 'std-28', rollNumber: 29, studentCode: '2500824', name: 'PAULO HENRIQUE SANTOS ALVES', classId: 'class-1a-agro', acp1: 7.7, acp2: 8.0, aa: 0.9, attendancePercentage: 94 },
  { id: 'std-29', rollNumber: 30, studentCode: '2500885', name: 'RAFAELLY GIEHL BARBOSA', classId: 'class-1a-agro', acp1: 8.6, acp2: 8.9, aa: 1.0, attendancePercentage: 97 },
  { id: 'std-30', rollNumber: 31, studentCode: '2256926', name: 'RAYAN DE OLIVEIRA SILVA', classId: 'class-1a-agro', acp1: 6.3, acp2: 6.8, aa: 0.8, attendancePercentage: 85 },
  { id: 'std-31', rollNumber: 32, studentCode: '2501164', name: 'REBECA SERRANI ALVES MORAES', classId: 'class-1a-agro', acp1: 8.9, acp2: 9.0, aa: 1.0, attendancePercentage: 98 },
  { id: 'std-32', rollNumber: 33, studentCode: '2433227', name: 'RYAN DA SILVA ARAUJO DE MORAIS', classId: 'class-1a-agro', acp1: 5.6, acp2: 6.0, aa: 0.8, attendancePercentage: 81 },
  { id: 'std-33', rollNumber: 34, studentCode: '2501812', name: 'WANDERSON DA SILVA BEZERRA', classId: 'class-1a-agro', acp1: 7.3, acp2: 7.6, aa: 0.9, attendancePercentage: 90 },
  { id: 'std-34', rollNumber: 35, studentCode: '2501201', name: 'YASMIN CARDOSO DA CONCEIÇÃO', classId: 'class-1a-agro', acp1: 8.2, acp2: 8.5, aa: 1.0, attendancePercentage: 95 },
  { id: 'std-35', rollNumber: 36, studentCode: '2186383', name: 'YASMIN KETLLYN QUEIROZ ALVES DOS ANJOS', classId: 'class-1a-agro', acp1: 8.7, acp2: 8.8, aa: 1.0, attendancePercentage: 96 },
  { id: 'std-36', rollNumber: 37, studentCode: '2501088', name: 'YURI AMORIN DOS ANJOS', classId: 'class-1a-agro', acp1: 6.4, acp2: 6.7, aa: 0.8, attendancePercentage: 84 },
];

// Helper to populate initial grades for multiple disciplines
export const buildInitialStudentGrades = (std: {
  acp1: number;
  acp2: number;
  aa: number;
  attendancePercentage: number;
}): Record<string, ComponentGrade> => {
  return {
    'cst-1': {
      acp1: std.acp1,
      acp2: std.acp2,
      aa: std.aa,
      attendancePercentage: std.attendancePercentage,
    },
    'cpt-1': {
      acp1: Math.min(9.0, Number((std.acp1 * 0.95 + 0.4).toFixed(1))),
      acp2: Math.min(9.0, Number((std.acp2 * 0.96 + 0.3).toFixed(1))),
      aa: std.aa,
      attendancePercentage: Math.min(100, std.attendancePercentage + 1),
    },
    'tdt-1': {
      acp1: Math.min(9.0, Number((std.acp1 * 1.02 - 0.1).toFixed(1))),
      acp2: Math.min(9.0, Number((std.acp2 * 1.01).toFixed(1))),
      aa: std.aa,
      attendancePercentage: std.attendancePercentage,
    },
    'fg-1': {
      acp1: Math.min(9.0, Number((std.acp1 * 0.92 + 0.6).toFixed(1))),
      acp2: Math.min(9.0, Number((std.acp2 * 0.94 + 0.5).toFixed(1))),
      aa: std.aa,
      attendancePercentage: std.attendancePercentage,
    },
    'ff-1': {
      acp1: Math.min(9.0, Number((std.acp1 * 0.88 + 0.7).toFixed(1))),
      acp2: Math.min(9.0, Number((std.acp2 * 0.9 + 0.6).toFixed(1))),
      aa: std.aa,
      attendancePercentage: std.attendancePercentage,
    },
    'amds-1': {
      acp1: Math.min(9.0, Number((std.acp1 * 1.01 + 0.2).toFixed(1))),
      acp2: Math.min(9.0, Number((std.acp2 * 1.03).toFixed(1))),
      aa: std.aa,
      attendancePercentage: Math.min(100, std.attendancePercentage + 2),
    },
    'fpp-1': {
      acp1: Math.min(9.0, Number((std.acp1 * 0.97 + 0.3).toFixed(1))),
      acp2: Math.min(9.0, Number((std.acp2 * 0.95 + 0.4).toFixed(1))),
      aa: std.aa,
      attendancePercentage: std.attendancePercentage,
    },
  };
};

export const INITIAL_STUDENTS: Student[] = [
  ...OFFICIAL_1A_STUDENTS.map((s) => ({
    ...s,
    gradesByComponent: buildInitialStudentGrades(s),
  })),
  // Sample students for 2º Year
  {
    id: 'std-2a-1',
    rollNumber: 1,
    studentCode: '2401120',
    name: 'ALAN CARDOSO NOGUEIRA',
    classId: 'class-2a-agro',
    acp1: 7.8,
    acp2: 8.0,
    aa: 0.9,
    attendancePercentage: 94,
    gradesByComponent: {
      'ec-2': { acp1: 7.8, acp2: 8.0, aa: 0.9, attendancePercentage: 94 },
      'pva-2': { acp1: 8.2, acp2: 8.4, aa: 1.0, attendancePercentage: 96 },
    },
  },
  {
    id: 'std-2a-2',
    rollNumber: 2,
    studentCode: '2401121',
    name: 'BEATRIZ SILVEIRA MENDES',
    classId: 'class-2a-agro',
    acp1: 8.5,
    acp2: 8.9,
    aa: 1.0,
    attendancePercentage: 98,
    gradesByComponent: {
      'ec-2': { acp1: 8.5, acp2: 8.9, aa: 1.0, attendancePercentage: 98 },
      'pva-2': { acp1: 8.9, acp2: 9.0, aa: 1.0, attendancePercentage: 99 },
    },
  },
  {
    id: 'std-2a-3',
    rollNumber: 3,
    studentCode: '2401122',
    name: 'CAIO EDUARDO PAIVA',
    classId: 'class-2a-agro',
    acp1: 5.5,
    acp2: 6.0,
    aa: 0.7,
    attendancePercentage: 80,
    gradesByComponent: {
      'ec-2': { acp1: 5.5, acp2: 6.0, aa: 0.7, attendancePercentage: 80 },
      'pva-2': { acp1: 6.2, acp2: 6.5, aa: 0.8, attendancePercentage: 83 },
    },
  },

  // Sample students for 3º Year
  {
    id: 'std-3a-1',
    rollNumber: 1,
    studentCode: '2301010',
    name: 'DIEGO SOUZA PINTO',
    classId: 'class-3a-agro',
    acp1: 8.8,
    acp2: 9.0,
    aa: 1.0,
    attendancePercentage: 96,
  },
  {
    id: 'std-3a-2',
    rollNumber: 2,
    studentCode: '2301011',
    name: 'ELISA MARTINS COSTA',
    classId: 'class-3a-agro',
    acp1: 9.0,
    acp2: 8.9,
    aa: 1.0,
    attendancePercentage: 99,
  },
];

export const INITIAL_TASKS: HomeworkTask[] = [
  // Cálculos e Soluções Técnicas I (cst-1)
  {
    id: 'task-1',
    classId: 'class-1a-agro',
    componentId: 'cst-1',
    title: 'Lista 1: Conversão de Medidas Agrárias (Hectares e Alqueires)',
    date: '10/02/2026',
    weight: 1,
    category: 'ACP2',
  },
  {
    id: 'task-2',
    classId: 'class-1a-agro',
    componentId: 'cst-1',
    title: 'Lista 2: Porcentagem e Proporções em Croquis Agrícolas',
    date: '25/02/2026',
    weight: 1,
    category: 'ACP2',
  },
  {
    id: 'task-3',
    classId: 'class-1a-agro',
    componentId: 'cst-1',
    title: 'Relatório Técnico: Medição de Área e Escala em Campo',
    date: '15/03/2026',
    weight: 2,
    category: 'ACP2',
  },
  {
    id: 'task-4',
    classId: 'class-1a-agro',
    componentId: 'cst-1',
    title: 'Participação, Pontualidade e Postura Profissional (AA)',
    date: '30/03/2026',
    weight: 1,
    category: 'AA',
  },

  // Comunicação Profissional e Técnica I (cpt-1)
  {
    id: 'task-cpt-1',
    classId: 'class-1a-agro',
    componentId: 'cpt-1',
    title: 'Redação Técnica: Laudo de Inspeção e Vistoria Agrícola',
    date: '12/02/2026',
    weight: 1,
    category: 'ACP2',
  },
  {
    id: 'task-cpt-2',
    classId: 'class-1a-agro',
    componentId: 'cpt-1',
    title: 'Glossário Terminológico de Recursos Naturais e Agronegócio',
    date: '28/02/2026',
    weight: 1,
    category: 'ACP2',
  },
  {
    id: 'task-cpt-3',
    classId: 'class-1a-agro',
    componentId: 'cpt-1',
    title: 'Apresentação Oral: Oratória e Defesa de Relatório de Campo',
    date: '20/03/2026',
    weight: 2,
    category: 'ACP2',
  },

  // Tecnologias Digitais para o Trabalho I (tdt-1)
  {
    id: 'task-tdt-1',
    classId: 'class-1a-agro',
    componentId: 'tdt-1',
    title: 'Planilha Eletrônica: Custos de Produção e Insumos Agrícolas',
    date: '18/02/2026',
    weight: 1,
    category: 'ACP2',
  },
  {
    id: 'task-tdt-2',
    classId: 'class-1a-agro',
    componentId: 'tdt-1',
    title: 'Apresentação Digital: Ferramentas de Rastreabilidade e GPS',
    date: '10/03/2026',
    weight: 1,
    category: 'ACP2',
  },

  // Fundamentos de Gestão (fg-1)
  {
    id: 'task-fg-1',
    classId: 'class-1a-agro',
    componentId: 'fg-1',
    title: 'Estudo de Caso: Implantação do Programa 5S em Barracão Rural',
    date: '22/02/2026',
    weight: 1,
    category: 'ACP2',
  },
  {
    id: 'task-fg-2',
    classId: 'class-1a-agro',
    componentId: 'fg-1',
    title: 'Mapeamento de Processos: Da Semeadura ao Escoamento da Safra',
    date: '16/03/2026',
    weight: 2,
    category: 'ACP2',
  },
];

export const INITIAL_VISTOS: VistoRecord[] = [
  // Vistos for Adila Ketlyn (CST-1)
  { studentId: 'std-1', taskId: 'task-1', status: 'complete' },
  { studentId: 'std-1', taskId: 'task-2', status: 'complete' },
  { studentId: 'std-1', taskId: 'task-3', status: 'complete' },
  { studentId: 'std-1', taskId: 'task-4', status: 'complete' },

  // Andrelly (CST-1)
  { studentId: 'std-2', taskId: 'task-1', status: 'complete' },
  { studentId: 'std-2', taskId: 'task-2', status: 'complete' },
  { studentId: 'std-2', taskId: 'task-3', status: 'half' },
  { studentId: 'std-2', taskId: 'task-4', status: 'complete' },

  // Angelica (CST-1)
  { studentId: 'std-3', taskId: 'task-1', status: 'complete' },
  { studentId: 'std-3', taskId: 'task-2', status: 'complete' },
  { studentId: 'std-3', taskId: 'task-3', status: 'complete' },
  { studentId: 'std-3', taskId: 'task-4', status: 'complete' },

  // Vistos for CPT-1 (Comunicação Técnica)
  { studentId: 'std-1', taskId: 'task-cpt-1', status: 'complete' },
  { studentId: 'std-1', taskId: 'task-cpt-2', status: 'complete' },
  { studentId: 'std-1', taskId: 'task-cpt-3', status: 'complete' },
  { studentId: 'std-2', taskId: 'task-cpt-1', status: 'complete' },
  { studentId: 'std-2', taskId: 'task-cpt-2', status: 'half' },
  { studentId: 'std-2', taskId: 'task-cpt-3', status: 'complete' },
  { studentId: 'std-3', taskId: 'task-cpt-1', status: 'complete' },
  { studentId: 'std-3', taskId: 'task-cpt-2', status: 'complete' },
  { studentId: 'std-3', taskId: 'task-cpt-3', status: 'complete' },
  { studentId: 'std-4', taskId: 'task-cpt-1', status: 'half' },
  { studentId: 'std-4', taskId: 'task-cpt-2', status: 'complete' },
  { studentId: 'std-5', taskId: 'task-cpt-1', status: 'half' },
  { studentId: 'std-5', taskId: 'task-cpt-2', status: 'half' },

  // Vistos for TDT-1 (Tecnologias Digitais)
  { studentId: 'std-1', taskId: 'task-tdt-1', status: 'complete' },
  { studentId: 'std-1', taskId: 'task-tdt-2', status: 'complete' },
  { studentId: 'std-2', taskId: 'task-tdt-1', status: 'complete' },
  { studentId: 'std-2', taskId: 'task-tdt-2', status: 'complete' },
  { studentId: 'std-3', taskId: 'task-tdt-1', status: 'complete' },
  { studentId: 'std-3', taskId: 'task-tdt-2', status: 'complete' },
  { studentId: 'std-6', taskId: 'task-tdt-1', status: 'complete' },
  { studentId: 'std-6', taskId: 'task-tdt-2', status: 'complete' },

  // Vistos for FG-1 (Fundamentos de Gestão)
  { studentId: 'std-1', taskId: 'task-fg-1', status: 'complete' },
  { studentId: 'std-1', taskId: 'task-fg-2', status: 'complete' },
  { studentId: 'std-2', taskId: 'task-fg-1', status: 'complete' },
  { studentId: 'std-2', taskId: 'task-fg-2', status: 'half' },
  { studentId: 'std-3', taskId: 'task-fg-1', status: 'complete' },
  { studentId: 'std-3', taskId: 'task-fg-2', status: 'complete' },
];

export const SECITECI_OFFICIAL_GRADING_CONFIG: GradingConfig = {
  calculationFormula: 'SECITECI_OFFICIAL',
  passingGrade: 6.0,
  minimumAttendance: 75.0,
  maxACP1: 9.0,
  maxACP2: 9.0,
  maxAA: 1.0,
};

export const INITIAL_GRADING_CONFIG: GradingConfig = SECITECI_OFFICIAL_GRADING_CONFIG;

export const DEFAULT_10Q_KEY: OfficialKeyItem[] = [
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
];
