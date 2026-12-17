import React, { useState, useEffect } from 'react';
import { BookOpen, Plus, Trash2, X, AlertTriangle, Check } from 'lucide-react';
import { ClassRoom, CurricularComponent } from '../types';

interface AddComponentModalProps {
  isOpen: boolean;
  currentClass: ClassRoom;
  onClose: () => void;
  onAddComponent: (classId: string, newComponent: CurricularComponent) => void;
}

export const AddComponentModal: React.FC<AddComponentModalProps> = ({
  isOpen,
  currentClass,
  onClose,
  onAddComponent,
}) => {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [workloadHours, setWorkloadHours] = useState<number>(80);
  const [workloadLessons, setWorkloadLessons] = useState<number>(100);
  const [ementaSummary, setEmentaSummary] = useState('');

  useEffect(() => {
    if (isOpen) {
      setName('');
      setCode('');
      setWorkloadHours(80);
      setWorkloadLessons(100);
      setEmentaSummary('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const generateCodeFromName = (rawName: string) => {
    const words = rawName
      .trim()
      .toUpperCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .split(/\s+/)
      .filter((w) => w.length > 2 && !['DE', 'DA', 'DO', 'DAS', 'DOS', 'PARA', 'COM', 'NO', 'NA'].includes(w));
    const prefix =
      words.length >= 2
        ? words
            .slice(0, 3)
            .map((w) => w[0])
            .join('')
        : (words[0] || rawName.trim().toUpperCase()).slice(0, 3);
    const yearNum = currentClass.stageYear.match(/\d/)?.[0] || '1';
    return `${prefix || 'DIS'}-${yearNum}`;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;

    const finalCode = code.trim().toUpperCase() || generateCodeFromName(trimmedName);
    const newComp: CurricularComponent = {
      id: `comp-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      code: finalCode,
      name: trimmedName,
      yearStage: currentClass.stageYear,
      workloadHours: Math.max(10, Number(workloadHours) || 80),
      workloadLessons: Math.max(10, Number(workloadLessons) || 100),
      ementaSummary: ementaSummary.trim() || undefined,
    };

    onAddComponent(currentClass.id, newComp);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Adicionar Disciplina
              </h3>
              <p className="text-[11px] text-slate-500">
                Componente curricular para <strong>{currentClass.name}</strong>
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
              Nome da Disciplina:
            </label>
            <input
              type="text"
              required
              autoFocus
              placeholder="Ex: Manejo Integrado de Pragas e Doenças"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Sigla / Código:
              </label>
              <input
                type="text"
                placeholder="Ex: MIP-1"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-xs uppercase focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Carga (Horas):
              </label>
              <input
                type="number"
                min={10}
                max={500}
                value={workloadHours}
                onChange={(e) => {
                  const h = Number(e.target.value) || 0;
                  setWorkloadHours(h);
                  setWorkloadLessons(Math.round(h * 1.25));
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-bold text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Nº de Aulas:
              </label>
              <input
                type="number"
                min={10}
                max={600}
                value={workloadLessons}
                onChange={(e) => setWorkloadLessons(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-bold text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Ementa / Observação (opcional):
            </label>
            <input
              type="text"
              placeholder="Ex: Fundamentos práticos de campo e avaliação bimestral"
              value={ementaSummary}
              onChange={(e) => setEmentaSummary(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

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
              <Plus className="w-4 h-4" />
              Adicionar Disciplina
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface RemoveComponentModalProps {
  isOpen: boolean;
  currentClass: ClassRoom;
  initialComponentId?: string | null;
  onClose: () => void;
  onDeleteComponents: (classId: string, componentIds: string[]) => void;
}

export const RemoveComponentModal: React.FC<RemoveComponentModalProps> = ({
  isOpen,
  currentClass,
  initialComponentId,
  onClose,
  onDeleteComponents,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    if (isOpen) {
      if (
        initialComponentId &&
        currentClass.components.length > 1 &&
        currentClass.components.some((c) => c.id === initialComponentId)
      ) {
        setSelectedIds([initialComponentId]);
      } else {
        setSelectedIds([]);
      }
    }
  }, [isOpen, initialComponentId, currentClass.id]);

  if (!isOpen) return null;

  const totalCount = currentClass.components.length;
  const maxRemovable = Math.max(0, totalCount - 1);
  const wouldLeaveEmpty = selectedIds.length >= totalCount;

  const toggleId = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= maxRemovable) {
        return prev;
      }
      return [...prev, id];
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Retirar Disciplinas do Componente Curricular
              </h3>
              <p className="text-[11px] text-slate-500">
                Turma: <strong>{currentClass.name}</strong> ({totalCount}{' '}
                {totalCount === 1 ? 'disciplina' : 'disciplinas'})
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

        {totalCount <= 1 ? (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              Cada turma precisa manter pelo menos <strong>1 disciplina</strong> no componente curricular. Adicione uma nova disciplina antes de retirar a atual.
            </div>
          </div>
        ) : (
          <>
            <p className="text-xs text-slate-600">
              Selecione a(s) disciplina(s) que deseja remover desta turma. As tarefas e notas vinculadas a elas também serão removidas (mínimo de 1 disciplina mantida).
            </p>

            <div className="max-h-72 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
              {currentClass.components.map((comp) => {
                const isChecked = selectedIds.includes(comp.id);
                const isDisabled = !isChecked && selectedIds.length >= maxRemovable;
                return (
                  <label
                    key={comp.id}
                    className={`flex items-center gap-3 px-3.5 py-2.5 text-xs transition-colors ${
                      isDisabled
                        ? 'opacity-50 cursor-not-allowed bg-slate-50'
                        : isChecked
                        ? 'bg-rose-50/70 cursor-pointer'
                        : 'hover:bg-slate-50 cursor-pointer'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      disabled={isDisabled}
                      onChange={() => toggleId(comp.id)}
                      className="w-4 h-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500 cursor-pointer disabled:cursor-not-allowed"
                    />
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600 shrink-0">
                      {comp.code}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-slate-900 truncate">{comp.name}</div>
                      <div className="text-[10px] text-slate-500">
                        {comp.workloadHours}h • {comp.workloadLessons} aulas
                      </div>
                    </div>
                    {isChecked && <Check className="w-4 h-4 text-rose-600 shrink-0" />}
                  </label>
                );
              })}
            </div>
          </>
        )}

        <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
          <span className="text-slate-500 font-semibold">
            {totalCount > 1 ? `${selectedIds.length} selecionada(s)` : 'Ação bloqueada (última disciplina)'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 font-bold hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              Cancelar
            </button>
            {totalCount > 1 && (
              <button
                type="button"
                disabled={selectedIds.length === 0 || wouldLeaveEmpty}
                onClick={() => {
                  onDeleteComponents(currentClass.id, selectedIds);
                  onClose();
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold rounded-lg shadow-xs cursor-pointer disabled:cursor-not-allowed flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                Retirar ({selectedIds.length})
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
