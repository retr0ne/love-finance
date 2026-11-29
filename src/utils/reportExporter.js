import { formatCurrency, formatShortDate } from './formatters';

function escapeCsvCell(value) {
  if (value === null || value === undefined) return '""';
  const str = String(value).replace(/"/g, '""');
  return `"${str}"`;
}

function buildCsvRow(cells) {
  return cells.map(escapeCsvCell).join(',');
}

/**
 * Limpia caracteres fuera de Latin-1 (emojis, flechas especiales) para que la fuente
 * estándar Helvetica de jsPDF renderice todos los textos con nitidez perfecta.
 */
function sanitizePdfText(text) {
  if (text === null || text === undefined) return '';
  return String(text)
    .replace(/→/g, '->')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatSettlementStatus(settlement) {
  if (!settlement || !settlement.netBalance || !settlement.debtor) {
    return 'Están a mano ($0)';
  }
  return `${settlement.debtor} le debe ${formatCurrency(
    settlement.netBalance
  )} a ${settlement.creditor}`;
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Genera y descarga el reporte mensual en formato CSV UTF-8 con BOM para Excel.
 */
export function exportMonthlyCSV(reportData, monthLabel) {
  const { period, income, payments, purchases, netMonthBalance, snapshot, monthMovements } =
    reportData;
  const label = monthLabel || reportData.monthLabel || period;
  const lines = [];

  // Encabezado y Resumen del Mes
  lines.push(buildCsvRow([`REPORTE MENSUAL DEL HOGAR - ${label.toUpperCase()}`]));
  lines.push(
    buildCsvRow([
      'Fecha de generación',
      new Date().toLocaleDateString('es-CO'),
    ])
  );
  lines.push(
    buildCsvRow([
      'Acuerdo de reparto conjunto',
      `Dylan ${snapshot.dylanAgreedPct}% / Anny ${snapshot.annyAgreedPct}%`,
    ])
  );
  lines.push('');

  lines.push(buildCsvRow(['RESUMEN DEL MES', 'MONTO', 'FORMATEADO']));
  lines.push(
    buildCsvRow([
      'Ingresos del mes',
      income.total,
      formatCurrency(income.total),
    ])
  );
  lines.push(
    buildCsvRow([
      'Aportado por Dylan',
      income.dylan,
      `${formatCurrency(income.dylan)} (${income.dylanPercent}%)`,
    ])
  );
  lines.push(
    buildCsvRow([
      'Aportado por Anny',
      income.anny,
      `${formatCurrency(income.anny)} (${income.annyPercent}%)`,
    ])
  );
  lines.push(
    buildCsvRow([
      'Pagos fijos y mercado del mes',
      payments.total,
      formatCurrency(payments.total),
    ])
  );
  lines.push(
    buildCsvRow([
      'Compras del hogar del mes',
      purchases.total,
      formatCurrency(purchases.total),
    ])
  );
  lines.push(
    buildCsvRow([
      'Balance neto del mes',
      netMonthBalance,
      formatCurrency(netMonthBalance),
    ])
  );
  lines.push(
    buildCsvRow([
      'Saldo actual en caja',
      snapshot.availableBalance,
      formatCurrency(snapshot.availableBalance),
    ])
  );
  lines.push(
    buildCsvRow([
      'Ahorro protegido en bolsillos',
      snapshot.totalInPockets,
      formatCurrency(snapshot.totalInPockets),
    ])
  );
  lines.push(
    buildCsvRow([
      'Saldo libre real actual',
      snapshot.freeBalance,
      formatCurrency(snapshot.freeBalance),
    ])
  );
  lines.push(
    buildCsvRow([
      'Cuadre de cuentas actual',
      snapshot.settlement?.netBalance || 0,
      formatSettlementStatus(snapshot.settlement),
    ])
  );
  lines.push('');

  // Sección: Movimientos de Presupuesto
  lines.push(buildCsvRow(['MOVIMIENTOS DE PRESUPUESTO DEL MES']));
  lines.push(
    buildCsvRow(['Fecha', 'Tipo', 'Usuario', 'Concepto', 'Monto', 'Formateado'])
  );
  if ((monthMovements || []).length === 0) {
    lines.push(buildCsvRow(['Sin movimientos registrados en este mes', '', '', '', 0, '$0']));
  } else {
    for (const mv of monthMovements) {
      const amt = Number(mv.amount) || 0;
      const isIncome = mv.type === 'ingreso';
      lines.push(
        buildCsvRow([
          formatShortDate(mv.created_at),
          isIncome ? 'Ingreso' : 'Gasto / Compra',
          mv.profiles?.name || 'Hogar',
          mv.note || (isIncome ? 'Aporte de fondos' : 'Compra registrada'),
          isIncome ? amt : -amt,
          `${isIncome ? '+' : '-'}${formatCurrency(amt)}`,
        ])
      );
    }
  }
  lines.push('');

  // Sección: Pagos Realizados
  lines.push(buildCsvRow(['PAGOS REALIZADOS EN EL MES']));
  lines.push(
    buildCsvRow(['Fecha', 'Categoría', 'Concepto', 'Encargado', 'Monto', 'Formateado'])
  );
  if (payments.rows.length === 0) {
    lines.push(buildCsvRow(['Sin pagos registrados en este mes', '', '', '', 0, '$0']));
  } else {
    for (const pay of payments.rows) {
      lines.push(
        buildCsvRow([
          formatShortDate(pay.date),
          pay.category,
          pay.title,
          pay.payer,
          pay.amount,
          formatCurrency(pay.amount),
        ])
      );
    }
  }
  lines.push('');

  // Sección: Compras del Hogar
  lines.push(buildCsvRow(['COMPRAS DEL HOGAR EN EL MES']));
  lines.push(
    buildCsvRow(['Fecha', 'Concepto', 'Encargado', 'Registrado por', 'Monto', 'Formateado'])
  );
  if (purchases.rows.length === 0) {
    lines.push(buildCsvRow(['Sin compras registradas en este mes', '', '', '', 0, '$0']));
  } else {
    for (const pur of purchases.rows) {
      lines.push(
        buildCsvRow([
          formatShortDate(pur.date),
          pur.concept,
          pur.payer,
          pur.registeredBy,
          pur.amount,
          formatCurrency(pur.amount),
        ])
      );
    }
  }

  const csvString = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  triggerBlobDownload(blob, `Cierre_Hogar_${period}.csv`);
}

/**
 * Genera y descarga un reporte PDF limpio y minimalista usando jsPDF y jspdf-autotable.
 */
export async function exportMonthlyPDF(reportData, monthLabel) {
  const [{ jsPDF }, autoTableModule] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  const autoTable = autoTableModule.default || autoTableModule;

  const { period, income, payments, purchases, netMonthBalance, snapshot } =
    reportData;
  const label = sanitizePdfText(monthLabel || reportData.monthLabel || period);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  // Encabezado editorial minimalista
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(17, 24, 39);
  doc.text(`Reporte Mensual del Hogar - ${label}`, marginX, 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  const generatedOn = new Date().toLocaleDateString('es-CO', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  doc.text(
    sanitizePdfText(
      `Generado el ${generatedOn}  |  Acuerdo de reparto conjunto: Dylan ${snapshot.dylanAgreedPct}% / Anny ${snapshot.annyAgreedPct}%`
    ),
    marginX,
    24
  );

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(marginX, 28, pageWidth - marginX, 28);

  // Cuadro resumen con 4 KPIs principales
  const kpis = [
    {
      title: 'Total Ingresado',
      value: formatCurrency(income.total),
      sub: `${income.rows.length} aporte(s) en el mes`,
    },
    {
      title: 'Pagos Fijos / Mercado',
      value: formatCurrency(payments.total),
      sub: `${payments.rows.length} pago(s) cubierto(s)`,
    },
    {
      title: 'Objetos Comprados',
      value: formatCurrency(purchases.total),
      sub: `${purchases.rows.length} registro(s)`,
    },
    {
      title: 'Saldo Caja / Libre',
      value: formatCurrency(snapshot.freeBalance),
      sub: `En caja: ${formatCurrency(snapshot.availableBalance)}`,
    },
  ];

  const cardGap = 3;
  const cardWidth = (contentWidth - cardGap * 3) / 4;
  const cardTop = 33;
  const cardHeight = 22;

  kpis.forEach((kpi, idx) => {
    const x = marginX + idx * (cardWidth + cardGap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, cardTop, cardWidth, cardHeight, 2.5, 2.5, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(sanitizePdfText(kpi.title), x + 3, cardTop + 6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(17, 24, 39);
    doc.text(sanitizePdfText(kpi.value), x + 3, cardTop + 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(115, 125, 140);
    doc.text(sanitizePdfText(kpi.sub), x + 3, cardTop + 18.5);
  });

  // Banda secundaria con balance del mes, bolsillos y cuadre de cuentas
  const stripY = cardTop + cardHeight + 4;
  doc.setFillColor(244, 245, 247);
  doc.roundedRect(marginX, stripY, contentWidth, 9, 2, 2, 'F');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(55, 65, 81);
  doc.text(
    sanitizePdfText(
      `Balance del mes: ${formatCurrency(netMonthBalance)}   |   En bolsillos: ${formatCurrency(
        snapshot.totalInPockets
      )}   |   Cuadre: ${formatSettlementStatus(snapshot.settlement)}`
    ),
    marginX + 3.5,
    stripY + 5.8
  );

  let cursorY = stripY + 15;

  const commonHeadStyles = {
    fillColor: [29, 29, 31],
    textColor: [255, 255, 255],
    fontStyle: 'bold',
    fontSize: 8.5,
  };

  const commonBodyStyles = {
    fontSize: 8.2,
    textColor: [31, 41, 55],
    cellPadding: 2.6,
  };

  // Tabla 1: Aportes por usuario
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(17, 24, 39);
  doc.text('1. Aportes por usuario (Dylan vs Anny)', marginX, cursorY);

  autoTable(doc, {
    startY: cursorY + 2.5,
    margin: { left: marginX, right: marginX },
    head: [['Integrante', 'Acuerdo Vigente', 'Aportado en el Mes', '% del Mes']],
    body: [
      [
        'Dylan',
        `${snapshot.dylanAgreedPct}%`,
        formatCurrency(income.dylan),
        `${income.dylanPercent}%`,
      ],
      [
        'Anny',
        `${snapshot.annyAgreedPct}%`,
        formatCurrency(income.anny),
        `${income.annyPercent}%`,
      ],
      [
        'Total Ingresado',
        '100%',
        formatCurrency(income.total),
        income.total > 0 ? '100%' : '0%',
      ],
    ],
    theme: 'grid',
    headStyles: commonHeadStyles,
    bodyStyles: commonBodyStyles,
    columnStyles: {
      2: { halign: 'right', fontStyle: 'bold' },
      3: { halign: 'right' },
    },
  });

  cursorY = (doc.lastAutoTable?.finalY || cursorY + 28) + 8;

  // Tabla 2: Pagos del mes
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(17, 24, 39);
  doc.text('2. Pagos del mes', marginX, cursorY);

  const paymentsTableBody =
    payments.rows.length > 0
      ? payments.rows.map((row) => [
          sanitizePdfText(formatShortDate(row.date)),
          sanitizePdfText(row.category),
          sanitizePdfText(row.title),
          sanitizePdfText(row.payer),
          sanitizePdfText(formatCurrency(row.amount)),
        ])
      : [['-', '-', 'Sin pagos registrados en este periodo', '-', '$0']];

  autoTable(doc, {
    startY: cursorY + 2.5,
    margin: { left: marginX, right: marginX },
    head: [['Fecha', 'Categoria', 'Concepto', 'Encargado', 'Monto']],
    body: paymentsTableBody,
    theme: 'striped',
    headStyles: commonHeadStyles,
    bodyStyles: commonBodyStyles,
    columnStyles: {
      4: { halign: 'right', fontStyle: 'bold' },
    },
  });

  cursorY = (doc.lastAutoTable?.finalY || cursorY + 28) + 8;

  if (cursorY > 250) {
    doc.addPage();
    cursorY = 18;
  }

  // Tabla 3: Compras y movimientos
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(17, 24, 39);
  doc.text('3. Compras del hogar y cuotas', marginX, cursorY);

  const purchasesTableBody =
    purchases.rows.length > 0
      ? purchases.rows.map((row) => [
          sanitizePdfText(formatShortDate(row.date)),
          sanitizePdfText(row.concept),
          sanitizePdfText(row.payer),
          sanitizePdfText(formatCurrency(row.amount)),
        ])
      : [['-', 'Sin compras ni cuotas registradas en este periodo', '-', '$0']];

  autoTable(doc, {
    startY: cursorY + 2.5,
    margin: { left: marginX, right: marginX },
    head: [['Fecha', 'Concepto', 'Encargado', 'Monto']],
    body: purchasesTableBody,
    theme: 'striped',
    headStyles: commonHeadStyles,
    bodyStyles: commonBodyStyles,
    columnStyles: {
      3: { halign: 'right', fontStyle: 'bold' },
    },
  });

  // Numeración discreta en el pie de página
  const totalPages = doc.internal.getNumberOfPages();
  const pageHeight = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Hogar & Finanzas (Dylan & Anny)  |  Pagina ${i} de ${totalPages}`,
      marginX,
      pageHeight - 8
    );
  }

  doc.save(`Cierre_Hogar_${period}.pdf`);
}
