import React from 'react';
import { Trash2, AlertTriangle, X, Users, BookOpen } from 'lucide-react';
import { ClassRoom } from '../types';

interface DeleteClassModalProps {
  classRoom: ClassRoom | null;
  studentCount: number;
  totalClasses: number;
  onClose: () => void;
  onConfirmDelete: (classId: string) => void;
}

export const DeleteClassModal: React.FC<DeleteClassModalProps> = ({
  classRoom,
  studentCount,
  totalClasses,
  onClose,
  onConfirmDelete,
}) => {
  if (!classRoom) return null;

  const isLastClass = totalClasses <= 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Excluir Turma
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {isLastClass
                  ? 'Não é possível excluir a única turma cadastrada no sistema.'
                  : 'Tem certeza que deseja excluir esta turma? Todos os alunos, tarefas, vistos e notas vinculados a ela serão removidos.'}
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

        <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200 text-xs space-y-1.5">
          <div className="font-extrabold text-slate-900 text-sm">{classRoom.name}</div>
          <div className="text-slate-600">
            {classRoom.course} • {classRoom.stageYear} • {classRoom.bimester} ({classRoom.academicYear})
          </div>
          <div className="flex items-center gap-3 pt-1 text-[11px] font-bold text-rose-800">
            <span className="inline-flex items-center gap-1">
              <Users className="w-3.5 h-3.5" />
              {studentCount} {studentCount === 1 ? 'aluno' : 'alunos'}
            </span>
            <span className="inline-flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5" />
              {classRoom.components.length}{' '}
              {classRoom.components.length === 1 ? 'disciplina' : 'disciplinas'}
            </span>
          </div>
        </div>

        {isLastClass && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
            Cadastre ou importe uma nova turma antes de excluir a turma atual.
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 text-xs">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-slate-600 font-bold hover:bg-slate-100 rounded-lg cursor-pointer"
          >
            Cancelar
          </button>
          {!isLastClass && (
            <button
              type="button"
              onClick={() => {
                onConfirmDelete(classRoom.id);
                onClose();
              }}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg shadow-xs cursor-pointer flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" />
              Confirmar Exclusão
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
