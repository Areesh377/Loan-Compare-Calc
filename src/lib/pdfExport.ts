import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { LoanConfig, LoanCalculation } from '@/types/loan';
import { AmortizationRow, calculateAmortizationSchedule, calculateEarlyExitAnalysis } from '@/lib/amortization';
import { formatCurrency, formatPercentage } from '@/lib/loanCalculations';

interface ExportData {
  configA: LoanConfig;
  configB: LoanConfig;
  calcA: LoanCalculation;
  calcB: LoanCalculation;
}

export async function exportToPDF(data: ExportData): Promise<void> {
  const { configA, configB, calcA, calcB } = data;
  
  // Create PDF in landscape for comparison page
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });
  
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 15;
  
  // Title
  pdf.setFontSize(20);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Loan Comparison Report', pageWidth / 2, 20, { align: 'center' });
  
  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'normal');
  pdf.text(`Generated: ${new Date().toLocaleString()}`, pageWidth / 2, 28, { align: 'center' });
  
  // Loan Overview Section
  let yPos = 40;
  
  pdf.setFontSize(14);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Loan Overview', margin, yPos);
  yPos += 8;
  
  // Comparison table
  const overviewData = [
    ['Broker / Source', configA.brokerSource, configB.brokerSource],
    ['Lender', configA.lender, configB.lender],
    ['Vehicle Price', formatCurrency(configA.vehiclePrice), formatCurrency(configB.vehiclePrice)],
    ['Base Rate', `${configA.baseRate}% (${configA.isFixedRate ? 'Fixed' : 'Variable'})`, `${configB.baseRate}% (${configB.isFixedRate ? 'Fixed' : 'Variable'})`],
    ['Term', `${configA.termMonths} months`, `${configB.termMonths} months`],
    ['Monthly Payment', formatCurrency(calcA.monthlyPayment), formatCurrency(calcB.monthlyPayment)],
    ['Total Interest', formatCurrency(calcA.totalInterest), formatCurrency(calcB.totalInterest)],
    ['Total Fees', formatCurrency(calcA.capitalizedFees), formatCurrency(calcB.capitalizedFees)],
    ['Total Cost', formatCurrency(calcA.totalCost), formatCurrency(calcB.totalCost)],
    ['Effective APR', formatPercentage(calcA.effectiveAPR), formatPercentage(calcB.effectiveAPR)],
  ];
  
  autoTable(pdf, {
    startY: yPos,
    head: [['Metric', configA.lender, configB.lender]],
    body: overviewData,
    theme: 'striped',
    headStyles: { fillColor: [59, 130, 246], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 247, 250] },
    margin: { left: margin, right: margin },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 60 },
      1: { cellWidth: 80, halign: 'right' },
      2: { cellWidth: 80, halign: 'right' },
    },
  });
  
  yPos = (pdf as any).lastAutoTable.finalY + 15;
  
  // Fee Breakdown Section
  pdf.setFontSize(14);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Fee Breakdown', margin, yPos);
  yPos += 8;
  
  const feeDataA = configA.fees.map(fee => [
    fee.name,
    fee.type,
    fee.isPercentage ? `${fee.amount}%` : formatCurrency(fee.amount),
  ]);
  
  const feeDataB = configB.fees.map(fee => [
    fee.name,
    fee.type,
    fee.isPercentage ? `${fee.amount}%` : formatCurrency(fee.amount),
  ]);
  
  const maxFees = Math.max(feeDataA.length, feeDataB.length);
  const combinedFeeData: string[][] = [];
  
  for (let i = 0; i < maxFees; i++) {
    const rowA = feeDataA[i] || ['', '', ''];
    const rowB = feeDataB[i] || ['', '', ''];
    combinedFeeData.push([...rowA, ...rowB]);
  }
  
  autoTable(pdf, {
    startY: yPos,
    head: [[
      `${configA.lender} Fee`, 'Type', 'Amount',
      `${configB.lender} Fee`, 'Type', 'Amount'
    ]],
    body: combinedFeeData,
    theme: 'striped',
    headStyles: { fillColor: [59, 130, 246], textColor: 255, fontStyle: 'bold', fontSize: 9 },
    alternateRowStyles: { fillColor: [245, 247, 250] },
    margin: { left: margin, right: margin },
    styles: { fontSize: 9 },
  });
  
  yPos = (pdf as any).lastAutoTable.finalY + 15;
  
  // Early Exit Analysis
  const scheduleA = calculateAmortizationSchedule(configA);
  const scheduleB = calculateAmortizationSchedule(configB);
  const earlyExitAnalyses = calculateEarlyExitAnalysis(configA, configB, scheduleA, scheduleB);
  
  if (earlyExitAnalyses.length > 0 && yPos < pageHeight - 60) {
    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Early Exit Analysis', margin, yPos);
    yPos += 8;
    
    const exitData = earlyExitAnalyses.map(analysis => [
      `Month ${analysis.month}`,
      formatCurrency(analysis.loanA.totalCostToExit),
      formatCurrency(analysis.loanB.totalCostToExit),
      formatCurrency(analysis.savings),
      analysis.winner,
    ]);
    
    autoTable(pdf, {
      startY: yPos,
      head: [['Exit Point', `${configA.lender} Cost`, `${configB.lender} Cost`, 'Savings', 'Winner']],
      body: exitData,
      theme: 'striped',
      headStyles: { fillColor: [234, 88, 12], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [255, 247, 237] },
      margin: { left: margin, right: margin },
    });
  }
  
  // Verdict on first page
  yPos = (pdf as any).lastAutoTable.finalY + 15;
  
  const netCostA = calcA.totalInterest + calcA.capitalizedFees;
  const netCostB = calcB.totalInterest + calcB.capitalizedFees;
  const savings = Math.abs(netCostA - netCostB);
  const winner = netCostA < netCostB ? configA.lender : configB.lender;
  
  if (yPos < pageHeight - 30) {
    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'bold');
    pdf.setFillColor(34, 197, 94);
    pdf.roundedRect(margin, yPos, pageWidth - margin * 2, 20, 3, 3, 'F');
    pdf.setTextColor(255);
    pdf.text(`Verdict: ${winner} saves you ${formatCurrency(savings)} over the life of the loan`, pageWidth / 2, yPos + 12, { align: 'center' });
    pdf.setTextColor(0);
  }
  
  // Amortization Schedule Pages (Portrait)
  addAmortizationPage(pdf, configA, scheduleA, 'A');
  addAmortizationPage(pdf, configB, scheduleB, 'B');
  
  // Save
  pdf.save(`loan-comparison-${new Date().toISOString().split('T')[0]}.pdf`);
}

function addAmortizationPage(
  pdf: jsPDF,
  config: LoanConfig,
  schedule: AmortizationRow[],
  label: string
): void {
  // Add new page in portrait
  pdf.addPage('a4', 'portrait');
  
  const pageWidth = pdf.internal.pageSize.getWidth();
  const margin = 15;
  
  // Title
  pdf.setFontSize(16);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(0);
  pdf.text(`Amortization Schedule - ${config.lender}`, pageWidth / 2, 20, { align: 'center' });
  
  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'normal');
  pdf.text(`${config.brokerSource} | ${config.baseRate}% ${config.isFixedRate ? 'Fixed' : 'Variable'} | ${config.termMonths} months`, pageWidth / 2, 28, { align: 'center' });
  
  // Summary
  const lastRow = schedule[schedule.length - 1];
  pdf.setFontSize(9);
  pdf.text([
    `Principal: ${formatCurrency(config.vehiclePrice)}`,
    `Total Interest: ${formatCurrency(lastRow?.cumulativeInterest || 0)}`,
    `Total Fees: ${formatCurrency(lastRow?.cumulativeFees || 0)}`,
  ], margin, 40);
  
  // Schedule table
  const tableData = schedule.map(row => [
    row.month.toString(),
    formatCurrency(row.totalPayment),
    formatCurrency(row.principal),
    formatCurrency(row.interest),
    formatCurrency(row.monthlyFees),
    formatCurrency(row.balance),
  ]);
  
  autoTable(pdf, {
    startY: 55,
    head: [['Month', 'Payment', 'Principal', 'Interest', 'Fees', 'Balance']],
    body: tableData,
    theme: 'striped',
    headStyles: { 
      fillColor: label === 'A' ? [59, 130, 246] : [34, 197, 94], 
      textColor: 255, 
      fontStyle: 'bold',
      fontSize: 8,
    },
    alternateRowStyles: { fillColor: [250, 250, 250] },
    margin: { left: margin, right: margin },
    styles: { fontSize: 7, cellPadding: 2 },
    columnStyles: {
      0: { cellWidth: 15, halign: 'center' },
      1: { cellWidth: 28, halign: 'right' },
      2: { cellWidth: 28, halign: 'right' },
      3: { cellWidth: 28, halign: 'right' },
      4: { cellWidth: 20, halign: 'right' },
      5: { cellWidth: 30, halign: 'right' },
    },
  });
}
