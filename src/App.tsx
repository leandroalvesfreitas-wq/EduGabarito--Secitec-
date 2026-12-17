import React, { useState } from 'react';
import { Navbar } from './components/Navbar';
import { TurmasAlunosTab } from './components/TurmasAlunosTab';
import { OmrCorrectionTab } from './components/OmrCorrectionTab';
import { VistosTab } from './components/VistosTab';
import { ImportTab } from './components/ImportTab';
import { BoletimTab } from './components/BoletimTab';
import { PrintableSheetTab } from './components/PrintableSheetTab';
import { StreamlitCodeTab } from './components/StreamlitCodeTab';
import { AddComponentModal, RemoveComponentModal } from './components/ComponentModals';
import { EditClassModal } from './components/EditClassModal';
import { DeleteClassModal } from './components/DeleteClassModal';
import {
  INITIAL_CLASSES,
  INITIAL_STUDENTS,
  INITIAL_TASKS,
  INITIAL_VISTOS,
  INITIAL_GRADING_CONFIG,
} from './data/mockData';
import {
  ClassRoom,
  CurricularComponent,
  Student,
  HomeworkTask,
  VistoRecord,
  VistoStatus,
  GradingConfig,
  CorrectionReport,
  ComponentGrade,
  getStudentComponentGrade,
} from './types';

export default function App() {
  const [currentTab, setCurrentTab] = useState<string>('turmas');
  const [classes, setClasses] = useState<ClassRoom[]>(() => {
    try {
      const saved = localStorage.getItem('edugabarito_classes');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Erro ao carregar turmas salvas:', e);
    }
    return INITIAL_CLASSES;
  });

  const [selectedClassId, setSelectedClassId] = useState<string>(() => {
    return classes[0]?.id || INITIAL_CLASSES[0].id;
  });
  const [selectedComponentId, setSelectedComponentId] = useState<string>(() => {
    return classes[0]?.components[0]?.id || INITIAL_CLASSES[0].components[0].id;
  });

  const [students, setStudents] = useState<Student[]>(() => {
    try {
      const saved = localStorage.getItem('edugabarito_students');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Erro ao carregar estudantes salvos:', e);
    }
    return INITIAL_STUDENTS;
  });

  const [tasks, setTasks] = useState<HomeworkTask[]>(() => {
    try {
      const saved = localStorage.getItem('edugabarito_tasks');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return INITIAL_TASKS;
  });

  const [vistos, setVistos] = useState<VistoRecord[]>(() => {
    try {
      const saved = localStorage.getItem('edugabarito_vistos');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return INITIAL_VISTOS;
  });

  const [gradingConfig, setGradingConfig] = useState<GradingConfig>(INITIAL_GRADING_CONFIG);
  const [showAddComponentModal, setShowAddComponentModal] = useState(false);
  const [removeComponentModalState, setRemoveComponentModalState] = useState<{
    open: boolean;
    initialComponentId?: string | null;
  }>({ open: false, initialComponentId: null });
  const [editingClass, setEditingClass] = useState<ClassRoom | null>(null);
  const [classToDelete, setClassToDelete] = useState<ClassRoom | null>(null);

  // Persist classes, students, tasks, and vistos in localStorage
  React.useEffect(() => {
    try {
      localStorage.setItem('edugabarito_classes', JSON.stringify(classes));
    } catch (e) {}
  }, [classes]);

  React.useEffect(() => {
    try {
      localStorage.setItem('edugabarito_students', JSON.stringify(students));
    } catch (e) {}
  }, [students]);

  React.useEffect(() => {
    try {
      localStorage.setItem('edugabarito_tasks', JSON.stringify(tasks));
    } catch (e) {}
  }, [tasks]);

  React.useEffect(() => {
    try {
      localStorage.setItem('edugabarito_vistos', JSON.stringify(vistos));
    } catch (e) {}
  }, [vistos]);

  const currentClass = classes.find((c) => c.id === selectedClassId) || classes[0];
  const currentComponent =
    currentClass.components.find((c) => c.id === selectedComponentId) ||
    currentClass.components[0];

  // Callback to add a new class (from spreadsheet import or modal)
  const handleAddClass = (newClass: ClassRoom, newStudents: Student[] = []) => {
    setClasses((prev) => {
      const exists = prev.some((c) => c.id === newClass.id);
      if (exists) {
        return prev.map((c) => (c.id === newClass.id ? newClass : c));
      }
      return [...prev, newClass];
    });

    if (newStudents.length > 0) {
      setStudents((prev) => {
        const newIds = new Set(newStudents.map((s) => s.id));
        return [...prev.filter((s) => !newIds.has(s.id)), ...newStudents];
      });
    }

    setSelectedClassId(newClass.id);
    if (newClass.components && newClass.components.length > 0) {
      setSelectedComponentId(newClass.components[0].id);
    }
  };

  // Callback to update an existing class's details
  const handleUpdateClass = (updatedClass: ClassRoom) => {
    setClasses((prev) =>
      prev.map((cls) => (cls.id === updatedClass.id ? updatedClass : cls))
    );
    if (updatedClass.id === selectedClassId && updatedClass.components.length > 0) {
      const stillExists = updatedClass.components.some((c) => c.id === selectedComponentId);
      if (!stillExists) {
        setSelectedComponentId(updatedClass.components[0].id);
      }
    }
  };

  // Callback to delete a class (always keeping at least 1 class in the system)
  const handleDeleteClass = (classId: string) => {
    if (classes.length <= 1) return;
    const removedStudentIds = new Set(
      students.filter((s) => s.classId === classId).map((s) => s.id)
    );
    const removedTaskIds = new Set(
      tasks.filter((t) => t.classId === classId).map((t) => t.id)
    );
    const remaining = classes.filter((c) => c.id !== classId);

    setClasses(remaining);
    setStudents((prev) => prev.filter((s) => s.classId !== classId));
    setTasks((prev) => prev.filter((t) => t.classId !== classId));
    setVistos((prev) =>
      prev.filter((v) => !removedStudentIds.has(v.studentId) && !removedTaskIds.has(v.taskId))
    );

    if (selectedClassId === classId && remaining.length > 0) {
      setSelectedClassId(remaining[0].id);
      if (remaining[0].components.length > 0) {
        setSelectedComponentId(remaining[0].components[0].id);
      }
    }
  };

  // Add a new curricular component (disciplina) to a class
  const handleAddComponent = (classId: string, newComponent: CurricularComponent) => {
    setClasses((prev) =>
      prev.map((cls) =>
        cls.id === classId
          ? { ...cls, components: [...cls.components, newComponent] }
          : cls
      )
    );
    if (classId === selectedClassId) {
      setSelectedComponentId(newComponent.id);
    }
  };

  // Remove one or more curricular components (disciplinas) from a class (always keeping at least 1)
  const handleDeleteComponents = (classId: string, componentIds: string[]) => {
    if (componentIds.length === 0) return;
    const idSet = new Set(componentIds);

    const targetClass = classes.find((c) => c.id === classId);
    if (!targetClass) return;
    const remainingComponents = targetClass.components.filter((comp) => !idSet.has(comp.id));
    if (remainingComponents.length === 0) return;

    setClasses((prev) =>
      prev.map((cls) =>
        cls.id === classId ? { ...cls, components: remainingComponents } : cls
      )
    );

    // Clean up tasks & vistos belonging to removed disciplines
    const removedTaskIds = new Set(
      tasks
        .filter((t) => t.classId === classId && t.componentId && idSet.has(t.componentId))
        .map((t) => t.id)
    );
    if (removedTaskIds.size > 0) {
      setTasks((prev) => prev.filter((t) => !removedTaskIds.has(t.id)));
      setVistos((prev) => prev.filter((v) => !removedTaskIds.has(v.taskId)));
    }

    // Clean up per-component student grades for removed disciplines
    setStudents((prev) =>
      prev.map((std) => {
        if (std.classId !== classId || !std.gradesByComponent) return std;
        const nextGrades = { ...std.gradesByComponent };
        let changed = false;
        componentIds.forEach((cid) => {
          if (cid in nextGrades) {
            delete nextGrades[cid];
            changed = true;
          }
        });
        return changed ? { ...std, gradesByComponent: nextGrades } : std;
      })
    );

    if (classId === selectedClassId && idSet.has(selectedComponentId)) {
      setSelectedComponentId(remainingComponents[0].id);
    }
  };

  // Callback to update student's exam score from OMR correction
  const handleSaveReportToStudent = (
    studentId: string,
    report: CorrectionReport,
    componentId: string = selectedComponentId
  ) => {
    // Converte a nota de 0 a 10 para o teto de 9,0 pontos da ACP I da SECITECI
    const acp1Nota = Number(((report.proportionalGrade / 10.0) * 9.0).toFixed(1));

    setStudents((prev) =>
      prev.map((student) => {
        if (student.id === studentId) {
          const currentGrades = getStudentComponentGrade(student, componentId);
          const updatedComponentGrade: ComponentGrade = {
            ...currentGrades,
            acp1: acp1Nota,
            reports: [report, ...(currentGrades.reports || [])],
          };

          const newGradesByComponent = {
            ...(student.gradesByComponent || {}),
            [componentId]: updatedComponentGrade,
          };

          return {
            ...student,
            ...(componentId === selectedComponentId
              ? { acp1: acp1Nota, reports: [report, ...(student.reports || [])] }
              : {}),
            gradesByComponent: newGradesByComponent,
          };
        }
        return student;
      })
    );
  };

  // Callback to update a single visto status
  const handleUpdateVisto = (studentId: string, taskId: string, nextStatus: VistoStatus) => {
    setVistos((prev) => {
      const existingIdx = prev.findIndex(
        (v) => v.studentId === studentId && v.taskId === taskId
      );
      if (existingIdx >= 0) {
        const copy = [...prev];
        copy[existingIdx] = { ...copy[existingIdx], status: nextStatus };
        return copy;
      }
      return [...prev, { studentId, taskId, status: nextStatus }];
    });

    // Also recalculate student's ACP II (max 9.0 points) for that specific component
    setTimeout(() => {
      const targetTask = tasks.find((t) => t.id === taskId);
      const compId = targetTask?.componentId || selectedComponentId;

      setStudents((currentStudents) => {
        return currentStudents.map((std) => {
          if (std.id !== studentId) return std;
          const compTasks = tasks.filter(
            (t) => t.classId === std.classId && (!t.componentId || t.componentId === compId)
          );
          if (compTasks.length === 0) return std;

          let earned = 0;
          let possible = 0;
          compTasks.forEach((t) => {
            const w = t.weight || 1;
            possible += w;
            const rec = vistos.find((v) => v.studentId === std.id && v.taskId === t.id);
            const st = (t.id === taskId ? nextStatus : rec?.status) || 'none';
            if (st === 'complete') earned += w;
            else if (st === 'half') earned += w * 0.5;
          });

          const newAcp2 = possible > 0 ? Number(((earned / possible) * 9.0).toFixed(1)) : 9.0;
          const currentGrades = getStudentComponentGrade(std, compId);
          const updatedComponentGrade: ComponentGrade = {
            ...currentGrades,
            acp2: newAcp2,
          };

          return {
            ...std,
            ...(compId === selectedComponentId ? { acp2: newAcp2 } : {}),
            gradesByComponent: {
              ...(std.gradesByComponent || {}),
              [compId]: updatedComponentGrade,
            },
          };
        });
      });
    }, 50);
  };

  // Add new homework task
  const handleAddTask = (newTask: HomeworkTask) => {
    const taskWithComp: HomeworkTask = {
      ...newTask,
      componentId: newTask.componentId || selectedComponentId,
    };
    setTasks((prev) => [taskWithComp, ...prev]);
  };

  // Update existing homework task (title, date, weight, category)
  const handleUpdateTask = (updatedTask: HomeworkTask) => {
    const taskWithComp: HomeworkTask = {
      ...updatedTask,
      componentId: updatedTask.componentId || selectedComponentId,
    };
    setTasks((prev) => prev.map((t) => (t.id === taskWithComp.id ? taskWithComp : t)));

    setTimeout(() => {
      const compId = taskWithComp.componentId || selectedComponentId;
      setStudents((currentStudents) => {
        return currentStudents.map((std) => {
          if (std.classId !== taskWithComp.classId) return std;
          const compTasks = tasks
            .map((t) => (t.id === taskWithComp.id ? taskWithComp : t))
            .filter(
              (t) => t.classId === std.classId && (!t.componentId || t.componentId === compId)
            );
          if (compTasks.length === 0) return std;

          let earned = 0;
          let possible = 0;
          compTasks.forEach((t) => {
            const w = t.weight || 1;
            possible += w;
            const rec = vistos.find((v) => v.studentId === std.id && v.taskId === t.id);
            const st = rec?.status || 'none';
            if (st === 'complete') earned += w;
            else if (st === 'half') earned += w * 0.5;
          });

          const newAcp2 = possible > 0 ? Number(((earned / possible) * 9.0).toFixed(1)) : 9.0;
          const currentGrades = getStudentComponentGrade(std, compId);
          const updatedComponentGrade: ComponentGrade = {
            ...currentGrades,
            acp2: newAcp2,
          };

          return {
            ...std,
            ...(compId === selectedComponentId ? { acp2: newAcp2 } : {}),
            gradesByComponent: {
              ...(std.gradesByComponent || {}),
              [compId]: updatedComponentGrade,
            },
          };
        });
      });
    }, 50);
  };

  // Delete a homework task
  const handleDeleteTask = (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    setVistos((prev) => prev.filter((v) => v.taskId !== taskId));
  };

  // Batch import vistos records and optionally new tasks from spreadsheet
  const handleBatchImportVistos = (
    newVistos: VistoRecord[],
    newTasks: HomeworkTask[] = [],
    componentId: string = selectedComponentId
  ) => {
    const formattedTasks = newTasks.map((t) => ({
      ...t,
      componentId: t.componentId || componentId,
    }));

    if (formattedTasks.length > 0) {
      setTasks((prev) => {
        const existingIds = new Set(prev.map((t) => t.id));
        const filteredNew = formattedTasks.filter((t) => !existingIds.has(t.id));
        return [...prev, ...filteredNew];
      });
    }

    setVistos((prev) => {
      const keys = new Set(newVistos.map((v) => `${v.studentId}_${v.taskId}`));
      const kept = prev.filter((v) => !keys.has(`${v.studentId}_${v.taskId}`));
      return [...kept, ...newVistos];
    });

    // Recalculate ACP2 for affected students for this specific component
    setTimeout(() => {
      setStudents((currentStudents) => {
        const affectedStudentIds = new Set(newVistos.map((v) => v.studentId));
        return currentStudents.map((std) => {
          if (!affectedStudentIds.has(std.id)) return std;
          const compTasks = [...tasks, ...formattedTasks].filter(
            (t) => t.classId === std.classId && (!t.componentId || t.componentId === componentId)
          );
          if (compTasks.length === 0) return std;

          let earned = 0;
          let possible = 0;
          compTasks.forEach((t) => {
            const w = t.weight || 1;
            possible += w;
            const rec = [...newVistos, ...vistos].find(
              (v) => v.studentId === std.id && v.taskId === t.id
            );
            const st = rec?.status || 'none';
            if (st === 'complete') earned += w;
            else if (st === 'half') earned += w * 0.5;
          });

          const newAcp2 = possible > 0 ? Number(((earned / possible) * 9.0).toFixed(1)) : 9.0;
          const currentGrades = getStudentComponentGrade(std, componentId);
          const updatedComponentGrade: ComponentGrade = {
            ...currentGrades,
            acp2: newAcp2,
          };

          return {
            ...std,
            ...(componentId === selectedComponentId ? { acp2: newAcp2 } : {}),
            gradesByComponent: {
              ...(std.gradesByComponent || {}),
              [componentId]: updatedComponentGrade,
            },
          };
        });
      });
    }, 50);
  };

  // Batch mark all students for a task
  const handleBatchSetVistos = (taskId: string, status: VistoStatus) => {
    setVistos((prev) => {
      const filtered = prev.filter((v) => v.taskId !== taskId);
      const newEntries: VistoRecord[] = students
        .filter((s) => s.classId === selectedClassId)
        .map((s) => ({
          studentId: s.id,
          taskId: taskId,
          status: status,
        }));
      return [...filtered, ...newEntries];
    });

    setTimeout(() => {
      const targetTask = tasks.find((t) => t.id === taskId);
      const compId = targetTask?.componentId || selectedComponentId;

      setStudents((currentStudents) => {
        return currentStudents.map((std) => {
          if (std.classId !== selectedClassId) return std;
          const compTasks = tasks.filter(
            (t) => t.classId === std.classId && (!t.componentId || t.componentId === compId)
          );
          if (compTasks.length === 0) return std;

          let earned = 0;
          let possible = 0;
          compTasks.forEach((t) => {
            const w = t.weight || 1;
            possible += w;
            const st =
              t.id === taskId
                ? status
                : vistos.find((v) => v.studentId === std.id && v.taskId === t.id)?.status ||
                  'none';
            if (st === 'complete') earned += w;
            else if (st === 'half') earned += w * 0.5;
          });

          const newAcp2 = possible > 0 ? Number(((earned / possible) * 9.0).toFixed(1)) : 9.0;
          const currentGrades = getStudentComponentGrade(std, compId);
          const updatedComponentGrade: ComponentGrade = {
            ...currentGrades,
            acp2: newAcp2,
          };

          return {
            ...std,
            ...(compId === selectedComponentId ? { acp2: newAcp2 } : {}),
            gradesByComponent: {
              ...(std.gradesByComponent || {}),
              [compId]: updatedComponentGrade,
            },
          };
        });
      });
    }, 50);
  };

  // Update specific grade field for a specific component
  const handleUpdateStudentGradeField = (
    studentId: string,
    field: 'acp1' | 'acp2' | 'aa' | 'attendancePercentage' | 'recuperacao',
    value: number,
    componentId: string = selectedComponentId
  ) => {
    setStudents((prev) =>
      prev.map((s) => {
        if (s.id !== studentId) return s;
        const currentGrades = getStudentComponentGrade(s, componentId);
        const updatedComponentGrade: ComponentGrade = {
          ...currentGrades,
          [field]: value,
        };

        const newGradesByComponent = {
          ...(s.gradesByComponent || {}),
          [componentId]: updatedComponentGrade,
        };

        return {
          ...s,
          ...(componentId === selectedComponentId ? { [field]: value } : {}),
          gradesByComponent: newGradesByComponent,
        };
      })
    );
  };

  // Add new student to roster
  const handleAddStudent = (newStudent: Student) => {
    setStudents((prev) => [...prev, newStudent]);
  };

  // Remove one or multiple students from roster and clean up their vistos
  const handleDeleteStudents = (studentIds: string[]) => {
    if (studentIds.length === 0) return;
    const idSet = new Set(studentIds);
    setStudents((prev) => prev.filter((s) => !idSet.has(s.id)));
    setVistos((prev) => prev.filter((v) => !idSet.has(v.studentId)));
  };

  const handleDeleteStudent = (studentId: string) => {
    handleDeleteStudents([studentId]);
  };

  // Batch update students (e.g. from spreadsheet import)
  const handleBatchUpdateStudents = (updatedStudents: Student[]) => {
    setStudents(updatedStudents);
  };

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-900 flex flex-col font-sans">
      {/* Top Navigation */}
      <Navbar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        classes={classes}
        selectedClassId={selectedClassId}
        setSelectedClassId={(classId) => {
          setSelectedClassId(classId);
          const targetClass = classes.find((c) => c.id === classId);
          if (targetClass && targetClass.components.length > 0) {
            const exists = targetClass.components.some((cp) => cp.id === selectedComponentId);
            if (!exists) {
              setSelectedComponentId(targetClass.components[0].id);
            }
          }
        }}
        selectedComponentId={selectedComponentId}
        setSelectedComponentId={setSelectedComponentId}
        onOpenAddComponent={() => setShowAddComponentModal(true)}
        onOpenRemoveComponent={(compId) =>
          setRemoveComponentModalState({ open: true, initialComponentId: compId || null })
        }
        onOpenEditClass={(cls) => setEditingClass(cls || currentClass)}
        onOpenDeleteClass={(cls) => setClassToDelete(cls || currentClass)}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {currentTab === 'turmas' && (
          <TurmasAlunosTab
            currentClass={currentClass}
            students={students}
            selectedComponentId={selectedComponentId}
            setSelectedComponentId={setSelectedComponentId}
            onAddStudent={handleAddStudent}
            onDeleteStudent={handleDeleteStudent}
            onDeleteStudents={handleDeleteStudents}
            classes={classes}
            onAddClass={handleAddClass}
            onDeleteClass={handleDeleteClass}
            onSelectClass={(classId) => {
              setSelectedClassId(classId);
              const targetClass = classes.find((c) => c.id === classId);
              if (targetClass && targetClass.components.length > 0) {
                const exists = targetClass.components.some((cp) => cp.id === selectedComponentId);
                if (!exists) {
                  setSelectedComponentId(targetClass.components[0].id);
                }
              }
            }}
            onSwitchTab={setCurrentTab}
            onOpenAddComponent={() => setShowAddComponentModal(true)}
            onOpenRemoveComponent={(compId) =>
              setRemoveComponentModalState({ open: true, initialComponentId: compId || null })
            }
            onOpenEditClass={(cls) => setEditingClass(cls || currentClass)}
            onOpenDeleteClass={(cls) => setClassToDelete(cls || currentClass)}
          />
        )}

        {currentTab === 'omr' && (
          <OmrCorrectionTab
            students={students.filter((s) => s.classId === selectedClassId)}
            currentClassId={selectedClassId}
            selectedComponent={currentComponent}
            selectedComponentId={selectedComponentId}
            onSaveReportToStudent={(studentId, report) =>
              handleSaveReportToStudent(studentId, report, selectedComponentId)
            }
          />
        )}

        {currentTab === 'vistos' && (
          <VistosTab
            students={students}
            tasks={tasks}
            vistos={vistos}
            currentClassId={selectedClassId}
            selectedComponentId={selectedComponentId}
            currentClass={currentClass}
            onSelectComponent={setSelectedComponentId}
            onUpdateVisto={handleUpdateVisto}
            onAddTask={handleAddTask}
            onUpdateTask={handleUpdateTask}
            onDeleteTask={handleDeleteTask}
            onBatchImportVistos={handleBatchImportVistos}
            onUpdateStudentGradeField={handleUpdateStudentGradeField}
            onBatchSetVistos={handleBatchSetVistos}
            onAddStudent={handleAddStudent}
            onDeleteStudent={handleDeleteStudent}
          />
        )}

        {currentTab === 'import' && (
          <ImportTab
            currentClass={currentClass}
            selectedComponent={currentComponent}
            students={students}
            onBatchUpdateStudents={handleBatchUpdateStudents}
            classes={classes}
            onAddClass={handleAddClass}
            onSelectClass={(classId) => {
              setSelectedClassId(classId);
              const targetClass = classes.find((c) => c.id === classId);
              if (targetClass && targetClass.components.length > 0) {
                const exists = targetClass.components.some((cp) => cp.id === selectedComponentId);
                if (!exists) {
                  setSelectedComponentId(targetClass.components[0].id);
                }
              }
            }}
            onSwitchTab={setCurrentTab}
          />
        )}

        {currentTab === 'boletim' && (
          <BoletimTab
            students={students}
            currentClass={currentClass}
            selectedComponent={currentComponent}
            selectedComponentId={selectedComponentId}
            onSelectComponent={setSelectedComponentId}
            gradingConfig={gradingConfig}
            onUpdateGradingConfig={setGradingConfig}
            onUpdateStudentGradeField={handleUpdateStudentGradeField}
          />
        )}

        {currentTab === 'printable' && (
          <PrintableSheetTab
            currentClass={currentClass}
            students={students}
            selectedComponent={currentComponent}
          />
        )}

        {currentTab === 'streamlit' && <StreamlitCodeTab />}
      </main>

      {/* Global Modals: Add / Remove Curricular Components */}
      <AddComponentModal
        isOpen={showAddComponentModal}
        currentClass={currentClass}
        onClose={() => setShowAddComponentModal(false)}
        onAddComponent={handleAddComponent}
      />
      <RemoveComponentModal
        isOpen={removeComponentModalState.open}
        currentClass={currentClass}
        initialComponentId={removeComponentModalState.initialComponentId}
        onClose={() => setRemoveComponentModalState({ open: false, initialComponentId: null })}
        onDeleteComponents={handleDeleteComponents}
      />
      <EditClassModal
        classRoom={editingClass}
        onClose={() => setEditingClass(null)}
        onSaveClass={handleUpdateClass}
      />
      <DeleteClassModal
        classRoom={classToDelete}
        studentCount={
          classToDelete ? students.filter((s) => s.classId === classToDelete.id).length : 0
        }
        totalClasses={classes.length}
        onClose={() => setClassToDelete(null)}
        onConfirmDelete={handleDeleteClass}
      />

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500 print:hidden mt-auto">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>
            <strong>EduGabarito AI • SECITECI/MT</strong> • Escola Técnica Estadual de Sorriso (PPC Agronegócio).
          </p>
          <p className="text-slate-400">
            Regra Oficial: Média = [ (ACP I + ACP II) ÷ 2 ] + AA • Média mínima: 6,0 • Freq: 75%
          </p>
        </div>
      </footer>
    </div>
  );
}
