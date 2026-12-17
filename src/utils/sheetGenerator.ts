/**
 * Utilities to generate realistic OMR answer sheets for testing and print-ready classroom templates.
 */

export function generateSimulatedAnswerSheet(
  studentName: string = '',
  examTitle: string = 'AVALIAÇÃO BIMESTRAL',
  totalQuestions: number = 10,
  options: string[] = ['A', 'B', 'C', 'D', 'E'],
  markedAnswers: { [q: number]: string } = {},
  schoolName: string = 'SECITECI/MT - ETEC Sorriso',
  className: string = '1º Ano A - Agronegócio',
  teacherName: string = 'Prof. Leandro Alves Freitas'
): string {
  const canvas = document.createElement('canvas');
  // High resolution for clean AI vision detection (e.g. 1200 x 1600 px)
  canvas.width = 1200;
  canvas.height = Math.max(1600, 300 + totalQuestions * 38);
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Background - white paper with subtle warm tone
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Border alignment markers (OMR registration squares in corners)
  ctx.fillStyle = '#111827';
  const markerSize = 36;
  ctx.fillRect(40, 40, markerSize, markerSize);
  ctx.fillRect(canvas.width - 40 - markerSize, 40, markerSize, markerSize);
  ctx.fillRect(40, canvas.height - 40 - markerSize, markerSize, markerSize);
  ctx.fillRect(canvas.width - 40 - markerSize, canvas.height - 40 - markerSize, markerSize, markerSize);

  // Header Box
  ctx.strokeStyle = '#374151';
  ctx.lineWidth = 3;
  ctx.strokeRect(100, 50, canvas.width - 200, 180);

  // School & Exam Title
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 30px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(schoolName.toUpperCase(), canvas.width / 2, 95);

  ctx.font = '600 22px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillStyle = '#4B5563';
  ctx.fillText(`CARTÃO-RESPOSTA OFICIAL • ${examTitle.toUpperCase()}`, canvas.width / 2, 135);

  // Student info line inside header
  ctx.textAlign = 'left';
  ctx.font = 'bold 18px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillStyle = '#1F2937';
  ctx.fillText(`ALUNO(A): ${studentName ? studentName.toUpperCase() : '____________________________________________'}`, 120, 180);
  ctx.fillText('DATA: ____/____/2026', 820, 180);
  ctx.fillText(`TURMA: ${className}`, 820, 210);

  // Instructions Banner
  ctx.fillStyle = '#F3F4F6';
  ctx.fillRect(100, 245, canvas.width - 200, 55);
  ctx.fillStyle = '#1F2937';
  ctx.font = 'bold 16px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    'INSTRUÇÕES: Preencha completamente o círculo da alternativa escolhida com caneta azul ou preta. Não rasure.',
    canvas.width / 2,
    278
  );

  // Draw Grid of Questions
  // Decide columns: if <= 15: 1 column; if <= 30: 2 columns; if > 30: 2 or 3 columns
  const numCols = totalQuestions <= 15 ? 1 : 2;
  const questionsPerCol = Math.ceil(totalQuestions / numCols);
  const startY = 340;
  const rowHeight = 44;

  for (let q = 1; q <= totalQuestions; q++) {
    const colIndex = q <= questionsPerCol ? 0 : 1;
    const rowIndex = q <= questionsPerCol ? q - 1 : q - questionsPerCol - 1;

    const colX = numCols === 1 ? 260 : colIndex === 0 ? 140 : 660;
    const currentY = startY + rowIndex * rowHeight;

    // Row alternating background for readability
    if (rowIndex % 2 === 0) {
      ctx.fillStyle = '#F9FAFB';
      ctx.fillRect(colX - 20, currentY - 26, 460, rowHeight - 6);
    }

    // Question Number Badge
    ctx.fillStyle = '#1F2937';
    ctx.font = 'bold 22px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = 'right';
    const qLabel = q < 10 ? `0${q}` : `${q}`;
    ctx.fillText(`${qLabel}.`, colX + 45, currentY);

    // Draw Options (A, B, C, D, E)
    const bubbleStartX = colX + 80;
    const bubbleSpacing = 68;
    const bubbleRadius = 16;

    const markedLetter = markedAnswers[q];

    options.forEach((opt, optIdx) => {
      const bx = bubbleStartX + optIdx * bubbleSpacing;
      const by = currentY - 7;

      ctx.beginPath();
      ctx.arc(bx, by, bubbleRadius, 0, Math.PI * 2);

      const isMarked = markedLetter === opt;

      if (isMarked) {
        // Realistic ballpoint pen fill with slight texture
        ctx.fillStyle = '#111827';
        ctx.fill();
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 3;
        ctx.stroke();

        // White letter inside filled bubble
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 17px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(opt, bx, by);
      } else {
        // Empty bubble with circle outline
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = '#4B5563';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Letter inside unfilled bubble
        ctx.fillStyle = '#4B5563';
        ctx.font = 'bold 17px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(opt, bx, by);
      }
    });

    // Reset baseline
    ctx.textBaseline = 'alphabetic';
  }

  // Footer barcode-like lines and copyright
  const footerY = canvas.height - 70;
  ctx.fillStyle = '#6B7280';
  ctx.font = '14px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EDUGABARITO OMR ENGINE • RECONHECIMENTO AUTOMÁTICO DE RESPOSTAS POR IA', canvas.width / 2, footerY);

  return canvas.toDataURL('image/jpeg', 0.92);
}
