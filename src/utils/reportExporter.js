import { formatCurrency, formatShortDate } from './formatters';

function escapeCsvCell(value) {
  if (value === null || value === undefined) return '""';
  const str = String(value).replace(/"/g, '""');
  return `"${str}"`;
}

function buildCsvRow(cells) {
  return cells.map(escapeCsvCell).join(',');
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
  const {
    period,
    income,
    payments,
    purchases,
    netMonthBalance,
    snapshot,
    monthMovements,
  } = reportData;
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
    lines.push(
      buildCsvRow(['Sin movimientos registrados en este mes', '', '', '', 0, '$0'])
    );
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
    buildCsvRow([
      'Fecha',
      'Categoría',
      'Concepto',
      'Encargado',
      'Monto',
      'Formateado',
    ])
  );
  if (payments.rows.length === 0) {
    lines.push(
      buildCsvRow(['Sin pagos registrados en este mes', '', '', '', 0, '$0'])
    );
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
    buildCsvRow([
      'Fecha',
      'Concepto',
      'Encargado',
      'Registrado por',
      'Monto',
      'Formateado',
    ])
  );
  if (purchases.rows.length === 0) {
    lines.push(
      buildCsvRow(['Sin compras registradas en este mes', '', '', '', 0, '$0'])
    );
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
