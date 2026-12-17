import React from 'react';
import {
  GraduationCap,
  Users,
  ScanLine,
  CheckSquare,
  BarChart3,
  Printer,
  Code2,
  Sparkles,
  BookOpen,
  FileSpreadsheet,
  Plus,
  Trash2,
  Pencil,
} from 'lucide-react';
import { ClassRoom } from '../types';

interface NavbarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  classes: ClassRoom[];
  selectedClassId: string;
  setSelectedClassId: (id: string) => void;
  selectedComponentId: string;
  setSelectedComponentId: (id: string) => void;
  onOpenAddComponent?: () => void;
  onOpenRemoveComponent?: (componentId?: string) => void;
  onOpenEditClass?: (cls?: ClassRoom) => void;
  onOpenDeleteClass?: (cls?: ClassRoom) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  setCurrentTab,
  classes,
  selectedClassId,
  setSelectedClassId,
  selectedComponentId,
  setSelectedComponentId,
  onOpenAddComponent,
  onOpenRemoveComponent,
  onOpenEditClass,
  onOpenDeleteClass,
}) => {
  const currentClass = classes.find((c) => c.id === selectedClassId) || classes[0];

  const navItems = [
    {
      id: 'turmas',
      label: '1. Turmas & Alunos',
      icon: Users,
    },
    {
      id: 'omr',
      label: '2. Correção de Provas (IA)',
      icon: ScanLine,
      badge: 'Multimodal',
    },
    {
      id: 'vistos',
      label: '3. Vistos & Notas (ACP / AA)',
      icon: CheckSquare,
    },
    {
      id: 'import',
      label: '4. Importar Planilha de Prova',
      icon: FileSpreadsheet,
      badge: 'Gabarito',
    },
    {
      id: 'boletim',
      label: '5. Boletim SECITECI',
      icon: BarChart3,
      badge: 'Fórmula Oficial',
    },
    {
      id: 'printable',
      label: '6. Baixar Folha Gabarito',
      icon: Printer,
      badge: 'PDF / PNG',
    },
    {
      id: 'streamlit',
      label: 'Código Python (Streamlit)',
      icon: Code2,
      badge: 'SECITECI',
    },
  ];

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      {/* Top Banner / Branding */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between py-3 gap-3 border-b border-slate-100">
          {/* Logo & School Badge */}
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-600 to-indigo-700 flex items-center justify-center text-white shadow-md shadow-emerald-100">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg text-slate-900 tracking-tight">
                  EduGabarito <span className="text-emerald-600">SECITECI</span>
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-300">
                  <Sparkles className="w-3 h-3 text-emerald-600" />
                  ETEC Sorriso • Agronegócio
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">
                Governo do Estado de Mato Grosso • SECITECI/MT • Prof. Leandro Alves Freitas
              </p>
            </div>
          </div>

          {/* Dynamic Selectors for Turma & Disciplina */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Turma Selector */}
            <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-xl border border-slate-200">
              <Users className="w-3.5 h-3.5 text-slate-500" />
              <div className="flex flex-col">
                <span className="text-[9px] font-bold text-slate-400 uppercase">Turma:</span>
                <select
                  value={selectedClassId}
                  onChange={(e) => {
                    const newClassId = e.target.value;
                    setSelectedClassId(newClassId);
                    const newCls = classes.find((c) => c.id === newClassId);
                    if (newCls && newCls.components.length > 0) {
                      setSelectedComponentId(newCls.components[0].id);
                    }
                  }}
                  className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer max-w-[200px] truncate"
                >
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
              </div>
              {(onOpenEditClass || onOpenDeleteClass) && (
                <div className="flex items-center gap-1 pl-1.5 ml-1 border-l border-slate-200">
                  {onOpenEditClass && (
                    <button
                      type="button"
                      onClick={() => onOpenEditClass(currentClass)}
                      title={`Editar dados da turma ${currentClass.name}`}
                      className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {onOpenDeleteClass && (
                    <button
                      type="button"
                      onClick={() => onOpenDeleteClass(currentClass)}
                      disabled={classes.length <= 1}
                      title={
                        classes.length <= 1
                          ? 'É necessário manter ao menos 1 turma cadastrada'
                          : `Excluir turma ${currentClass.name}`
                      }
                      className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 disabled:opacity-40 disabled:cursor-not-allowed text-rose-700 border border-rose-200 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Disciplina Selector */}
            <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-xl border border-slate-200">
              <BookOpen className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
              <div className="flex flex-col">
                <span className="text-[9px] font-bold text-slate-400 uppercase">Componente Curricular:</span>
                <select
                  value={selectedComponentId}
                  onChange={(e) => setSelectedComponentId(e.target.value)}
                  className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer max-w-[200px] sm:max-w-[230px] truncate"
                >
                  {currentClass.components.map((comp) => (
                    <option key={comp.id} value={comp.id}>
                      {comp.name} ({comp.workloadHours}h)
                    </option>
                  ))}
                </select>
              </div>

              {(onOpenAddComponent || onOpenRemoveComponent) && (
                <div className="flex items-center gap-1 pl-1.5 ml-1 border-l border-slate-200">
                  {onOpenAddComponent && (
                    <button
                      type="button"
                      onClick={onOpenAddComponent}
                      title="Adicionar nova disciplina ao Componente Curricular"
                      className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {onOpenRemoveComponent && (
                    <button
                      type="button"
                      onClick={() => onOpenRemoveComponent(selectedComponentId)}
                      disabled={currentClass.components.length <= 1}
                      title={
                        currentClass.components.length <= 1
                          ? 'A turma precisa manter ao menos 1 disciplina'
                          : 'Retirar disciplina do Componente Curricular'
                      }
                      className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 disabled:opacity-40 disabled:cursor-not-allowed text-rose-700 border border-rose-200 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>

            <span className="text-xs font-semibold text-slate-600 px-2 py-1 bg-slate-100 rounded-lg hidden xl:inline">
              {currentClass.bimester} • {currentClass.academicYear}
            </span>
          </div>
        </div>

        {/* Tab Navigation Menu */}
        <div className="flex items-center space-x-1 sm:space-x-2 overflow-x-auto py-2 scrollbar-none">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentTab(item.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-emerald-700 text-white shadow-xs shadow-emerald-200'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                <span>{item.label}</span>
                {item.badge && (
                  <span
                    className={`text-[10px] font-black px-1.5 py-0.2 rounded-md ${
                      isActive
                        ? 'bg-emerald-800 text-white'
                        : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
