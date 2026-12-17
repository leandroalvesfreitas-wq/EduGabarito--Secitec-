import React, { useState, useEffect } from 'react';
import { Pencil, X, Save, GraduationCap, RefreshCw } from 'lucide-react';
import { ClassRoom } from '../types';
import { getComponentsForStage } from '../data/mockData';

interface EditClassModalProps {
  classRoom: ClassRoom | null;
  onClose: () => void;
  onSaveClass: (updatedClass: ClassRoom) => void;
}

const STAGE_OPTIONS: Array<ClassRoom['stageYear']> = [
  '1º Ano',
  '2º Ano',
  '3º Ano',
  'Subsequente',
];

const BIMESTER_OPTIONS = [
  '1º Bimestre',
  '2º Bimestre',
  '3º Bimestre',
  '4º Bimestre',
];

export const EditClassModal: React.FC<EditClassModalProps> = ({
  classRoom,
  onClose,
  onSaveClass,
}) => {
  const [name, setName] = useState('');
  const [course, setCourse] = useState('');
  const [stageYear, setStageYear] = useState<ClassRoom['stageYear']>('1º Ano');
  const [institution, setInstitution] = useState('');
  const [academicYear, setAcademicYear] = useState('2026');
  const [bimester, setBimester] = useState('1º Bimestre');
  const [resetComponentsOnStageChange, setResetComponentsOnStageChange] = useState(false);

  useEffect(() => {
    if (classRoom) {
      setName(classRoom.name);
      setCourse(classRoom.course);
      setStageYear(classRoom.stageYear);
      setInstitution(classRoom.institution);
      setAcademicYear(classRoom.academicYear || '2026');
      setBimester(classRoom.bimester || '1º Bimestre');
      setResetComponentsOnStageChange(false);
    }
  }, [classRoom]);

  if (!classRoom) return null;

  const stageChanged = stageYear !== classRoom.stageYear;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;

    const updatedComponents =
      stageChanged && resetComponentsOnStageChange
        ? getComponentsForStage(stageYear)
        : classRoom.components.map((comp) => ({
            ...comp,
            yearStage: stageYear,
          }));

    const updatedClass: ClassRoom = {
      ...classRoom,
      name: trimmedName,
      course: course.trim() || classRoom.course,
      stageYear,
      institution: institution.trim() || classRoom.institution,
      academicYear: academicYear.trim() || '2026',
      bimester,
      components: updatedComponents,
    };

    onSaveClass(updatedClass);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Pencil className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Editar Turma
              </h3>
              <p className="text-[11px] text-slate-500">
                Atualize os dados cadastrais de <strong>{classRoom.name}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Nome da Turma:
            </label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: 1º Ano A - Agronegócio (Matutino)"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-semibold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Curso:
            </label>
            <input
              type="text"
              required
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              placeholder="Ex: Técnico em Agronegócio (Concomitante Intercomplementar)"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Instituição / Unidade Escolar:
            </label>
            <div className="relative">
              <GraduationCap className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                required
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="Ex: SECITECI/MT - ETEC Sorriso"
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Série / Etapa:
              </label>
              <select
                value={stageYear}
                onChange={(e) => setStageYear(e.target.value as ClassRoom['stageYear'])}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-bold bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
              >
                {STAGE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Bimestre Atual:
              </label>
              <select
                value={bimester}
                onChange={(e) => setBimester(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-bold bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
              >
                {BIMESTER_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Ano Letivo:
              </label>
              <input
                type="text"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                placeholder="2026"
                maxLength={10}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono font-bold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {stageChanged && (
            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 cursor-pointer">
              <input
                type="checkbox"
                checked={resetComponentsOnStageChange}
                onChange={(e) => setResetComponentsOnStageChange(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-amber-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
              <span className="leading-relaxed">
                <span className="font-bold flex items-center gap-1">
                  <RefreshCw className="w-3.5 h-3.5 text-amber-700" />
                  Carregar matriz curricular padrão do {stageYear}
                </span>
                <span className="text-[11px] text-amber-800 block mt-0.5">
                  Deixe desmarcado para manter as disciplinas atuais ({classRoom.components.length}) sem alterações.
                </span>
              </span>
            </label>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 font-bold hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-xs cursor-pointer flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" />
              Salvar Alterações
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
