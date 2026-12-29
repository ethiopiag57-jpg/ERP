/**
 * HRPayroll — Ethiopian Payroll Management
 * - Live calculator with 2025 tax brackets + attendance integration
 * - Payroll runs (create → process → approve → paid)
 * - Attendance preview per employee before processing
 * - Payroll Configuration (working days, deduction mode, overtime rates)
 */
import { useState, useEffect, useCallback } from 'react';
import { useHR } from '../../context/HRContext';
import * as api from '../../api';
import type {
  ApiPayrollRun, ApiPayslip, ApiAllowanceType,
  ApiPayrollConfig, ApiAttendanceSummaryForPayroll,
  ApiPayrollFinalizeSummary,
} from '../../api';
import {
  FaCalculator, FaPlus, FaCheck, FaTimes, FaSpinner,
  FaTrash, FaPrint, FaFileAlt, FaChevronDown, FaChevronUp,
  FaEdit, FaSave, FaUserClock, FaCog, FaInfoCircle,
  FaExclamationTriangle, FaDownload, FaLock, FaUniversity, FaFileExcel,
  FaBolt, FaChartBar, FaSyncAlt,
} from 'react-icons/fa';

// ── Ethiopian Tax Brackets 2025/2026 ─────────────────────────────────────────
const TAX_BRACKETS = [
  { min: 0,     max: 2000,  rate: 0.00, deductible: 0    },
  { min: 2001,  max: 4000,  rate: 0.15, deductible: 300  },
  { min: 4001,  max: 7000,  rate: 0.20, deductible: 500  },
  { min: 7001,  max: 10000, rate: 0.25, deductible: 850  },
  { min: 10001, max: 14000, rate: 0.30, deductible: 1350 },
  { min: 14001, max: Infinity, rate: 0.35, deductible: 2050 },
];

// ── Client-side calculator ────────────────────────────────────────────────────
function calcTax(taxableIncome: number): number {
  for (const b of TAX_BRACKETS) {
    if (taxableIncome <= b.max) {
      return Math.max(0, taxableIncome * b.rate - b.deductible);
    }
  }
  return 0;
}
function calcPayroll(input: {
  basic: number; housing: number; transport: number; meals: number;
  other: number; overtime: number; otherDeductions: number; isExpat: boolean;
  pensionEmpRate?: number;   // decimal e.g. 0.07
  pensionEmprRate?: number;  // decimal e.g. 0.11
}) {
  const empRate  = input.pensionEmpRate  ?? 0.07;
  const emprRate = input.pensionEmprRate ?? 0.11;
  const gross       = input.basic + input.housing + input.transport + input.meals + input.other + input.overtime;
  const pension     = input.isExpat ? 0 : Math.round(Math.min(input.basic, 9500) * empRate  * 100) / 100;
  const pensionEmpr = input.isExpat ? 0 : Math.round(Math.min(input.basic, 9500) * emprRate * 100) / 100;
  const taxable     = Math.max(0, gross - pension);
  const tax         = Math.round(calcTax(taxable) * 100) / 100;
  const net         = Math.round((gross - pension - tax - input.otherDeductions) * 100) / 100;
  return { gross, pension, pensionEmpr, taxable, tax, net };
}

// ── Helper formatters ─────────────────────────────────────────────────────────
const fmt = (n: number | string) => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtETB = (n: number | string) => `ETB ${fmt(n)}`;
const inp = 'w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-accent bg-white';

// ── Payslip card component ─────────────────────────────────────────────────────
function PayslipCard({ slip, onEdit }: { slip: ApiPayslip; onEdit?: () => void }) {
  const [open, setOpen] = useState(false);
  const gross = Number(slip.gross_income);
  const net   = Number(slip.net_pay);
  const tax   = Number(slip.income_tax);
  const pen   = Number(slip.pension_employee);

  return (
    <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all">
      {/* Header row */}
      <div className="flex items-center justify-between px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-accent/10 flex items-center justify-center font-bold text-accent text-sm shrink-0">
            {slip.employee_name.charAt(0)}
          </div>
          <div>
            <p className="font-medium text-gray-800 text-sm">{slip.employee_name}</p>
            <p className="text-[10px] text-gray-400 font-tertiary uppercase tracking-[1px]">
              {slip.department} · {slip.employee_id_no}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-primary text-lg text-accent">{fmtETB(net)}</p>
          <p className="text-[10px] text-gray-400 font-tertiary uppercase tracking-[1px]">Net Pay</p>
        </div>
        <div className="flex gap-1 ml-3">
          {onEdit && (
            <button onClick={onEdit} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-accent hover:bg-accent/10 transition-colors">
              <FaEdit className="text-xs" />
            </button>
          )}
          <button onClick={() => setOpen(!open)} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 transition-colors">
            {open ? <FaChevronUp className="text-xs" /> : <FaChevronDown className="text-xs" />}
          </button>
        </div>
      </div>

      {/* Expanded breakdown */}
      {open && (
        <div className="border-t border-gray-100 px-5 py-4 bg-gray-50/50 space-y-4">
          {/* Earnings */}
          <div>
            <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Earnings</p>
            <div className="space-y-1.5 text-sm">
              {[
                ['Basic Salary',        slip.basic_salary],
                ['Housing Allowance',   slip.housing_allowance],
                ['Transport Allowance', slip.transport_allowance],
                ['Meals Allowance',     slip.meals_allowance],
                ['Other Allowances',    slip.other_allowances],
                ['Overtime Pay',        slip.overtime_pay],
              ].filter(([, v]) => Number(v) > 0).map(([label, value]) => (
                <div key={String(label)} className="flex justify-between">
                  <span className="text-gray-500">{label}</span>
                  <span className="font-medium">{fmtETB(value as string)}</span>
                </div>
              ))}
              <div className="flex justify-between border-t border-gray-200 pt-1.5 font-semibold">
                <span>Gross Income</span>
                <span className="text-accent">{fmtETB(gross)}</span>
              </div>
            </div>
          </div>

          {/* Deductions */}
          <div>
            <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Deductions</p>
            <div className="space-y-1.5 text-sm">
              {pen > 0 && (
                <div className="flex justify-between">
                  <span className="text-gray-500">
                    Pension (Employee {gross > 0 ? (pen / Math.min(Number(slip.basic_salary), 9500) * 100).toFixed(0) : 7}%)
                  </span>
                  <span className="text-red-500">− {fmtETB(pen)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-500">Income Tax (PAYE)</span>
                <span className="text-red-500">− {fmtETB(tax)}</span>
              </div>
              {Number(slip.attendance_deduction ?? 0) > 0 && (
                <div className="flex justify-between">
                  <span className="text-red-400 flex items-center gap-1">
                    Attendance Deduction
                    {slip.days_absent > 0 && <span className="text-[9px] bg-red-100 text-red-500 px-1.5 py-0.5 rounded-full">{slip.days_absent}d absent</span>}
                    {slip.days_half > 0 && <span className="text-[9px] bg-yellow-100 text-yellow-600 px-1.5 py-0.5 rounded-full">{slip.days_half}d half</span>}
                    {slip.days_late > 0 && <span className="text-[9px] bg-orange-100 text-orange-500 px-1.5 py-0.5 rounded-full">{slip.days_late}d late</span>}
                  </span>
                  <span className="text-red-400">− {fmtETB(slip.attendance_deduction ?? 0)}</span>
                </div>
              )}
              {Number(slip.other_deductions) > 0 && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Other Deductions (loans/advances)</span>
                  <span className="text-red-500">− {fmtETB(slip.other_deductions)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-gray-200 pt-1.5 font-semibold">
                <span>Net Take-Home</span>
                <span className="text-emerald-600">{fmtETB(net)}</span>
              </div>
            </div>
          </div>

          {/* Employer cost */}
          <div className="bg-blue-50 rounded-xl px-4 py-3 text-sm">
            <div className="flex justify-between">
              <span className="text-blue-600">
                Employer Pension ({Number(slip.pension_employer) > 0 && Number(slip.basic_salary) > 0
                  ? (Number(slip.pension_employer) / Math.min(Number(slip.basic_salary), 9500) * 100).toFixed(0)
                  : 11}%)
              </span>
              <span className="text-blue-600 font-medium">{fmtETB(slip.pension_employer)}</span>
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-blue-600">Total Employer Cost</span>
              <span className="text-blue-700 font-semibold">{fmtETB(gross + Number(slip.pension_employer))}</span>
            </div>
          </div>

          {/* Attendance notes */}
          {slip.notes && (
            <div className="bg-amber-50 border border-amber-100 rounded-xl px-4 py-2 text-xs text-amber-700">
              {slip.notes}
            </div>
          )}

          {/* Print payslip button */}
          <button
            onClick={() => {
              const w = window.open('', '_blank', 'width=800,height=900');
              if (!w) return;
              const emp = slip.employee_name;
              const mo  = slip.run_month ?? '';
              w.document.write(`<!DOCTYPE html><html><head><title>Payslip – ${emp}</title>
              <style>
                body{font-family:Arial,sans-serif;padding:32px;color:#111;max-width:700px;margin:auto}
                .header{text-align:center;border-bottom:2px solid #111;padding-bottom:12px;margin-bottom:20px}
                .title{font-size:22px;font-weight:700}
                .sub{font-size:13px;color:#555;margin-top:4px}
                table{width:100%;border-collapse:collapse;margin-top:16px}
                td,th{padding:8px 12px;border:1px solid #ddd;font-size:13px}
                th{background:#f4f4f4;font-weight:600;text-align:left}
                .total{font-weight:700;background:#f9fafb}
                .net{font-weight:700;font-size:16px;color:#059669;background:#ecfdf5}
                .footer{margin-top:32px;display:flex;justify-content:space-between;font-size:12px;color:#777}
                .sig{border-top:1px solid #999;width:180px;padding-top:6px;text-align:center;font-size:11px}
                @media print{body{padding:16px}}
              </style></head><body>
              <div class="header">
                <div class="title">PAYSLIP</div>
                <div class="sub">${emp} &nbsp;·&nbsp; ${slip.department} &nbsp;·&nbsp; ${slip.employee_id_no}</div>
                <div class="sub">Month: <b>${mo || 'Current Month'}</b></div>
              </div>
              <table>
                <tr><th colspan="2">EARNINGS</th></tr>
                <tr><td>Basic Salary</td><td>ETB ${fmt(slip.basic_salary)}</td></tr>
                ${Number(slip.housing_allowance)>0?`<tr><td>Housing Allowance</td><td>ETB ${fmt(slip.housing_allowance)}</td></tr>`:''}
                ${Number(slip.transport_allowance)>0?`<tr><td>Transport Allowance</td><td>ETB ${fmt(slip.transport_allowance)}</td></tr>`:''}
                ${Number(slip.meals_allowance)>0?`<tr><td>Meals Allowance</td><td>ETB ${fmt(slip.meals_allowance)}</td></tr>`:''}
                ${Number(slip.other_allowances)>0?`<tr><td>Other Allowances</td><td>ETB ${fmt(slip.other_allowances)}</td></tr>`:''}
                ${Number(slip.overtime_pay)>0?`<tr><td>Overtime Pay (${Number(slip.overtime_hours).toFixed(1)}h)</td><td>ETB ${fmt(slip.overtime_pay)}</td></tr>`:''}
                <tr class="total"><td>GROSS INCOME</td><td>ETB ${fmt(slip.gross_income)}</td></tr>
                <tr><th colspan="2">DEDUCTIONS</th></tr>
                ${Number(slip.pension_employee)>0?`<tr><td>Employee Pension (7%)</td><td>- ETB ${fmt(slip.pension_employee)}</td></tr>`:''}
                <tr><td>Income Tax (PAYE)</td><td>- ETB ${fmt(slip.income_tax)}</td></tr>
                ${Number(slip.other_deductions)>0?`<tr><td>Other Deductions (loans/advances)</td><td>- ETB ${fmt(slip.other_deductions)}</td></tr>`:''}
                <tr class="net"><td>NET PAY</td><td>ETB ${fmt(slip.net_pay)}</td></tr>
                <tr><th colspan="2">EMPLOYER COST</th></tr>
                <tr><td>Employer Pension (11%)</td><td>ETB ${fmt(slip.pension_employer)}</td></tr>
                <tr class="total"><td>Total Cost to Employer</td><td>ETB ${fmt(Number(slip.gross_income) + Number(slip.pension_employer))}</td></tr>
              </table>
              ${slip.notes ? `<p style="margin-top:16px;font-size:12px;color:#92400e;background:#fffbeb;padding:10px;border-radius:6px">${slip.notes}</p>` : ''}
              <div class="footer">
                <div class="sig">Employee Signature<br/>${emp}</div>
                <div class="sig">HR Officer Signature<br/>__________________</div>
                <div class="sig">Manager Signature<br/>__________________</div>
              </div>
              <script>window.onload=()=>{window.print();}</script>
              </body></html>`);
              w.document.close();
            }}
            className="w-full flex items-center justify-center gap-2 bg-accent/10 text-accent text-xs font-tertiary uppercase tracking-[2px] py-2 rounded-xl hover:bg-accent/20 transition-colors border border-accent/20">
            <FaPrint className="text-[10px]" /> Print Payslip
          </button>
        </div>
      )}
    </div>
  );
}

// ── Tedros Payroll Table — full ENDO MON spreadsheet view ─────────────────────
// Mirrors: S/No | Name | Basic | Working Days | Monthly Pay | OT1.5 | OT1.75 |
//          OT2 | OT2.5 | Non-Tax Allow | Tax Allow | OT Pay | Taxable Earn |
//          Pension(Emp) | Gross | Income Tax | Pension(Empr) | Other Ded |
//          Total Ded | Net Pay
function TedrosPayrollTable({
  run,
  onUpdateSlip,
}: {
  run: ApiPayrollRun;
  onUpdateSlip: (slipId: number, otherDed: number) => Promise<void>;
}) {
  const [viewMode, setViewMode]   = useState<'table' | 'cards'>('table');
  const [editing,  setEditing]    = useState<Record<number, string>>({});   // slipId → otherDed string
  const [saving,   setSaving]     = useState<number | null>(null);

  const slips = run.payslips ?? [];

  // Totals
  const T = (field: keyof ApiPayslip) =>
    slips.reduce((s, p) => s + Number(p[field] || 0), 0);

  const saveOtherDed = async (slip: ApiPayslip) => {
    const val = parseFloat(editing[slip.id] ?? '') || 0;
    setSaving(slip.id);
    await onUpdateSlip(slip.id, val);
    setEditing(p => { const n = { ...p }; delete n[slip.id]; return n; });
    setSaving(null);
  };

  const printPayroll = () => {
    const w = window.open('', '_blank', 'width=1100,height=900');
    if (!w) return;
    const hotel  = 'Bloom Addis Hotel';
    const month  = run.month;
    const rows   = slips.map((s, i) => {
      const ad   = attDed(s);
      const td   = totalDed(s);
      const ot   = Number(s.overtime_pay);
      const g    = Number(s.gross_income);
      const net  = Number(s.net_pay);
      const pen  = Number(s.pension_employee);
      const tax  = Number(s.income_tax);
      const oDed = Number(s.other_deductions);
      return `
        <tr>
          <td>${i + 1}</td>
          <td><b>${s.employee_name}</b><br/><span>${s.employee_id_no}</span></td>
          <td>${s.department}</td>
          <td class="num">${fmt(s.basic_salary)}</td>
          <td class="num center">${s.working_days}</td>
          <td class="num center ${s.days_present > 0 ? 'green' : ''}">${s.days_present ?? '—'}</td>
          <td class="num center ${(s.days_absent ?? 0) > 0 ? 'red' : ''}">${s.days_absent ?? 0}</td>
          <td class="num">${fmt(g)}</td>
          ${ot > 0 ? `<td class="num blue">${fmt(ot)}</td>` : '<td class="num gray">—</td>'}
          <td class="num">${fmt(Number(s.taxable_income))}</td>
          <td class="num red">${fmt(pen)}</td>
          <td class="num red">${fmt(tax)}</td>
          <td class="num orange">${ad > 0 ? '− ' + fmt(ad) : '—'}</td>
          <td class="num orange">${oDed > 0 ? '− ' + fmt(oDed) : '—'}</td>
          <td class="num red bold">${fmt(td)}</td>
          <td class="num green bold big">${fmt(net)}</td>
        </tr>`;
    }).join('');

    const totals = {
      basic:    slips.reduce((s, p) => s + Number(p.basic_salary), 0),
      gross:    slips.reduce((s, p) => s + Number(p.gross_income), 0),
      ot:       slips.reduce((s, p) => s + Number(p.overtime_pay), 0),
      pen:      slips.reduce((s, p) => s + Number(p.pension_employee), 0),
      tax:      slips.reduce((s, p) => s + Number(p.income_tax), 0),
      attd:     slips.reduce((s, p) => s + attDed(p), 0),
      otherD:   slips.reduce((s, p) => s + Number(p.other_deductions), 0),
      totDed:   slips.reduce((s, p) => s + totalDed(p), 0),
      net:      slips.reduce((s, p) => s + Number(p.net_pay), 0),
      present:  slips.reduce((s, p) => s + (p.days_present ?? 0), 0),
      absent:   slips.reduce((s, p) => s + (p.days_absent  ?? 0), 0),
    };

    w.document.write(`<!DOCTYPE html><html><head><title>Payroll — ${month}</title>
    <style>
      *{box-sizing:border-box;margin:0;padding:0}
      body{font-family:'Arial',sans-serif;font-size:10px;color:#111;padding:16px}
      .header{text-align:center;border-bottom:2px solid #1e293b;padding-bottom:10px;margin-bottom:14px}
      .header h1{font-size:18px;font-weight:800;color:#1e293b}
      .header p{font-size:11px;color:#555;margin-top:3px}
      table{width:100%;border-collapse:collapse;font-size:9px}
      th{background:#1e293b;color:#fff;padding:6px 4px;text-align:left;font-size:8px;text-transform:uppercase;letter-spacing:.5px;white-space:nowrap}
      td{padding:5px 4px;border-bottom:1px solid #e5e7eb;vertical-align:middle}
      td span{font-size:8px;color:#888}
      tr:nth-child(even){background:#f8fafc}
      tr:hover{background:#eff6ff}
      .num{text-align:right;font-variant-numeric:tabular-nums}
      .center{text-align:center}
      .green{color:#059669;font-weight:600}
      .red{color:#dc2626}
      .blue{color:#2563eb}
      .orange{color:#d97706}
      .gray{color:#ccc}
      .bold{font-weight:700}
      .big{font-size:10px}
      tfoot tr{background:#1e293b!important;color:#fff;font-weight:700}
      tfoot td{padding:7px 4px;border:none}
      tfoot .num{color:#fff}
      tfoot .green{color:#34d399}
      tfoot .red{color:#fca5a5}
      .summary{display:flex;gap:12px;flex-wrap:wrap;margin-top:16px;padding-top:12px;border-top:2px solid #1e293b}
      .sbox{flex:1;min-width:120px;background:#f8fafc;border:1px solid #e5e7eb;border-radius:6px;padding:8px 10px;text-align:center}
      .sbox .val{font-size:13px;font-weight:800;color:#1e293b}
      .sbox .lbl{font-size:8px;color:#888;text-transform:uppercase;letter-spacing:.5px;margin-top:2px}
      .sigs{display:flex;justify-content:space-between;margin-top:32px}
      .sig{text-align:center;width:180px}
      .sig .line{border-top:1px solid #999;padding-top:6px;margin-top:30px;font-size:9px;color:#555}
      @media print{body{padding:8px}.no-print{display:none}}
    </style></head><body>
    <div class="header">
      <h1>${hotel}</h1>
      <p>PAYROLL REGISTER — ${month} &nbsp;·&nbsp; ${slips.length} employees &nbsp;·&nbsp; Generated: ${new Date().toLocaleDateString('en-GB')}</p>
      <p style="font-size:9px;color:#888;margin-top:2px">Ethiopian Federal Income Tax Proclamation No. 1395/2025 · POESSA Pension</p>
    </div>

    <table>
      <thead>
        <tr>
          <th>#</th><th>Employee</th><th>Dept</th>
          <th class="num">Basic</th><th class="center">Sched</th>
          <th class="center" style="color:#86efac">Present</th>
          <th class="center" style="color:#fca5a5">Absent</th>
          <th class="num">Gross</th><th class="num" style="color:#93c5fd">OT Pay</th>
          <th class="num">Taxable</th>
          <th class="num" style="color:#fca5a5">Pension</th>
          <th class="num" style="color:#fca5a5">Income Tax</th>
          <th class="num" style="color:#fcd34d">Att.Ded</th>
          <th class="num" style="color:#fcd34d">Other Ded</th>
          <th class="num" style="color:#fca5a5">Total Ded</th>
          <th class="num" style="color:#6ee7b7">Net Pay</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
      <tfoot>
        <tr>
          <td colspan="3" style="color:#94a3b8;font-size:9px">TOTAL · ${slips.length} employees</td>
          <td class="num">${fmt(totals.basic)}</td>
          <td></td>
          <td class="num center green">${totals.present}</td>
          <td class="num center" style="color:#fca5a5">${totals.absent}</td>
          <td class="num">${fmt(totals.gross)}</td>
          <td class="num" style="color:#93c5fd">${totals.ot > 0 ? fmt(totals.ot) : '—'}</td>
          <td></td>
          <td class="num" style="color:#fca5a5">${fmt(totals.pen)}</td>
          <td class="num" style="color:#fca5a5">${fmt(totals.tax)}</td>
          <td class="num" style="color:#fcd34d">${totals.attd > 0 ? fmt(totals.attd) : '—'}</td>
          <td class="num" style="color:#fcd34d">${totals.otherD > 0 ? fmt(totals.otherD) : '—'}</td>
          <td class="num" style="color:#fca5a5">${fmt(totals.totDed)}</td>
          <td class="num green" style="font-size:11px">${fmt(totals.net)}</td>
        </tr>
      </tfoot>
    </table>

    <div class="summary">
      ${[
        ['Total Gross',       fmt(totals.gross),  '#1e293b'],
        ['Total Tax (PAYE)',  fmt(totals.tax),    '#dc2626'],
        ['Att. Deductions',  totals.attd > 0 ? fmt(totals.attd) : '—', '#d97706'],
        ['Emp. Pension',     fmt(totals.pen),    '#f97316'],
      ].map(([l, v, c]) => `<div class="sbox"><div class="val" style="color:${c}">${v}</div><div class="lbl">${l}</div></div>`).join('')}
      <div class="sbox" style="background:#ecfdf5;border-color:#86efac">
        <div class="val" style="color:#059669;font-size:16px">${fmt(totals.net)}</div>
        <div class="lbl">Net Total Payable</div>
      </div>
    </div>

    <div class="sigs">
      <div class="sig"><div class="line">Prepared by (HR Officer)</div></div>
      <div class="sig"><div class="line">Reviewed by (HR Manager)</div></div>
      <div class="sig"><div class="line">Approved by (Finance Manager)</div></div>
      <div class="sig"><div class="line">Authorised by (General Manager)</div></div>
    </div>

    <script>window.onload=()=>{ window.print(); }</script>
    </body></html>`);
    w.document.close();
  };

  const COLS = [
    { key:'#',                   label:'S/No',          w:'w-10'  },
    { key:'name',                label:'Full Name',      w:'w-36'  },
    { key:'basic_salary',        label:'Basic Sal.',     w:'w-28', num:true, color:'text-gray-700' },
    { key:'working_days',        label:'Sched.Days',     w:'w-16', num:true, color:'text-gray-500' },
    { key:'days_present',        label:'Present',        w:'w-16', num:true, color:'text-emerald-600', showZero:true },
    { key:'days_absent',         label:'Absent',         w:'w-16', num:true, color:'text-red-500',     showZero:true },
    { key:'monthly_pay',         label:'Gross Basic',    w:'w-28', num:true, color:'text-gray-700' },
    { key:'ot_hrs',              label:'OT 1.5h',        w:'w-16', num:true, color:'text-blue-400' },
    { key:'ot_175_hrs',          label:'OT 1.75h',       w:'w-16', num:true, color:'text-blue-500' },
    { key:'ot_2_hrs',            label:'OT 2h',          w:'w-16', num:true, color:'text-blue-600' },
    { key:'ot_25_hrs',           label:'OT 2.5h',        w:'w-16', num:true, color:'text-blue-700' },
    { key:'housing_allowance',   label:'Non-Tax Allow',  w:'w-24', num:true, color:'text-purple-600' },
    { key:'transport_allowance', label:'Tax Allow',      w:'w-24', num:true, color:'text-purple-500' },
    { key:'overtime_pay',        label:'OT Pay',         w:'w-24', num:true, color:'text-blue-600' },
    { key:'taxable_income',      label:'Taxable Earn.',  w:'w-28', num:true, color:'text-orange-600' },
    { key:'pension_employee',    label:'Pension Emp',    w:'w-24', num:true, color:'text-red-500' },
    { key:'gross_income',        label:'Gross Sal.',     w:'w-28', num:true, color:'text-gray-800', bold:true },
    { key:'income_tax',          label:'Income Tax',     w:'w-24', num:true, color:'text-red-600' },
    { key:'pension_employer',    label:'Pension Empr',   w:'w-24', num:true, color:'text-blue-600' },
    { key:'att_ded',             label:'Att. Ded.',      w:'w-28', num:true, color:'text-red-400',     showZero:true },
    { key:'other_ded',           label:'Other Ded.',     w:'w-28', num:true, color:'text-orange-500', editable:true },
    { key:'total_ded',           label:'Total Ded.',     w:'w-28', num:true, color:'text-red-700', bold:true },
    { key:'net_pay',             label:'Net Pay',        w:'w-28', num:true, color:'text-emerald-600', bold:true },
  ] as { key:string; label:string; w:string; num?:boolean; color?:string; bold?:boolean; editable?:boolean; showZero?:boolean }[];

  // Gross basic = basic_salary as stored (attendance-adjusted by backend)
  const grossBasic = (slip: ApiPayslip) => Number(slip.basic_salary);

  // Attendance deduction — now its own field on the payslip
  const attDed = (slip: ApiPayslip) => Number(slip.attendance_deduction ?? 0);

  // Total deductions = pension + tax + attendance_deduction + other_deductions
  const totalDed = (slip: ApiPayslip) =>
    Number(slip.pension_employee) +
    Number(slip.income_tax) +
    Number(slip.attendance_deduction ?? 0) +
    Number(slip.other_deductions);

  const getCellValue = (slip: ApiPayslip, key: string): number | string => {
    switch (key) {
      case '#':                return '';
      case 'name':             return slip.employee_name;
      case 'monthly_pay':      return grossBasic(slip);
      case 'days_present':     return slip.days_present ?? 0;
      case 'days_absent':      return slip.days_absent  ?? 0;
      case 'ot_hrs':           return Number(slip.overtime_hours) > 0 ? Number(slip.overtime_hours).toFixed(1) : '—';
      case 'ot_175_hrs':       return '—';
      case 'ot_2_hrs':         return '—';
      case 'ot_25_hrs':        return '—';
      case 'att_ded':          return attDed(slip);
      case 'other_ded':        return Number(slip.other_deductions);
      case 'total_ded':        return totalDed(slip);
      default:                 return Number((slip as unknown as Record<string, string>)[key] ?? 0);
    }
  };

  return (
    <div className="space-y-3">
      {/* Header row */}
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 flex items-center gap-2">
          <FaFileAlt className="text-accent text-xs" />
          {slips.length} employees · {run.month} · ENDO MON Payroll Sheet
        </p>
        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex bg-gray-100 rounded-xl p-0.5">
            <button onClick={() => setViewMode('table')} title="Spreadsheet view"
              className={`px-3 py-1.5 rounded-lg text-[10px] font-tertiary uppercase tracking-[1px] transition-all ${viewMode==='table'?'bg-white shadow text-accent':'text-gray-400 hover:text-gray-600'}`}>
              Table
            </button>
            <button onClick={() => setViewMode('cards')} title="Card view"
              className={`px-3 py-1.5 rounded-lg text-[10px] font-tertiary uppercase tracking-[1px] transition-all ${viewMode==='cards'?'bg-white shadow text-accent':'text-gray-400 hover:text-gray-600'}`}>
              Cards
            </button>
          </div>
          {/* CSV Export — client-side, works on any status */}
          <button onClick={() => {
            const headers = COLS.filter(c => c.key !== '#').map(c => c.label);
            const dataRows = slips.map(slip =>
              COLS.filter(c => c.key !== '#').map(c => {
                if (c.key === 'name') return `${slip.employee_name} (${slip.employee_id_no})`;
                const v = getCellValue(slip, c.key);
                return typeof v === 'number' ? v.toFixed(2) : String(v ?? '');
              })
            );
            const totalRow = COLS.filter(c => c.key !== '#').map(c => {
              if (c.key === 'name')         return `TOTAL (${slips.length} employees)`;
              if (c.key === 'monthly_pay')  return slips.reduce((s, p) => s + grossBasic(p), 0).toFixed(2);
              if (c.key === 'days_present') return slips.reduce((s, p) => s + (p.days_present ?? 0), 0).toString();
              if (c.key === 'days_absent')  return slips.reduce((s, p) => s + (p.days_absent  ?? 0), 0).toString();
              if (c.key === 'att_ded')      return slips.reduce((s, p) => s + attDed(p), 0).toFixed(2);
              if (c.key === 'other_ded')    return T('other_deductions' as keyof ApiPayslip).toFixed(2);
              if (c.key === 'total_ded')    return slips.reduce((s, p) => s + totalDed(p), 0).toFixed(2);
              if (['ot_hrs','ot_175_hrs','ot_2_hrs','ot_25_hrs'].includes(c.key)) return '';
              const t = T(c.key as keyof ApiPayslip);
              return typeof t === 'number' ? t.toFixed(2) : '';
            });
            const csv = [
              [`Bloom Addis Hotel — Payroll Register — ${run.month}`],
              [],
              headers,
              ...dataRows,
              [],
              totalRow,
            ].map(r => r.map(cell => `"${String(cell).replace(/"/g,'""')}"`).join(',')).join('\n');
            const a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob(['\uFEFF'+csv], { type:'text/csv;charset=utf-8' }));
            a.download = `payroll_${run.month}.csv`;
            document.body.appendChild(a); a.click(); document.body.removeChild(a);
          }}
            className="flex items-center gap-1.5 border border-emerald-200 text-emerald-600 font-tertiary uppercase tracking-[1.5px] text-[10px] px-3 py-1.5 rounded-xl hover:border-emerald-400 hover:bg-emerald-50 transition-colors">
            <FaFileExcel className="text-[9px]" /> CSV
          </button>
          <button onClick={printPayroll}
            className="flex items-center gap-1.5 border border-gray-200 text-gray-500 font-tertiary uppercase tracking-[1.5px] text-[10px] px-3 py-1.5 rounded-xl hover:border-accent hover:text-accent transition-colors">
            <FaPrint className="text-[9px]" /> Print
          </button>
        </div>
      </div>

      {/* TABLE VIEW — Tedros spreadsheet */}
      {viewMode === 'table' && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs whitespace-nowrap">
              <thead>
                <tr className="bg-[#1e293b] text-white">
                  {COLS.map((c, i) => (
                    <th key={c.key}
                      className={`px-3 py-3 text-left font-tertiary uppercase tracking-[1px] text-[9px] whitespace-nowrap border-r border-white/10
                        ${i === 0 ? 'sticky left-0 bg-[#1e293b] z-10' : ''}
                        ${c.editable ? 'text-orange-300' : 'text-white/70'}`}>
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {slips.map((slip, idx) => (
                  <tr key={slip.id} className={`border-t border-gray-50 ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'} hover:bg-accent/5 transition-colors`}>
                    {COLS.map((c, ci) => {
                      const isEditable = c.editable && run.status !== 'paid';
                      const isEditing  = isEditable && slip.id in editing;
                      const val        = getCellValue(slip, c.key);
                      const numVal     = typeof val === 'number' ? val : Number(val) || 0;
                      return (
                        <td key={c.key}
                          className={`px-3 py-2.5 border-r border-gray-100
                            ${ci === 0 ? 'sticky left-0 bg-inherit z-10 text-gray-400 font-medium' : ''}
                            ${c.bold ? 'font-semibold' : ''}
                            ${c.color ?? 'text-gray-600'}`}>
                          {ci === 0 ? idx + 1 :
                           c.key === 'name' ? (
                            <div>
                              <p className="font-medium text-gray-800">{slip.employee_name}</p>
                              <p className="text-[9px] text-gray-400">{slip.employee_id_no}</p>
                            </div>
                           ) : isEditable ? (
                            <div className="flex items-center gap-1">
                              {isEditing ? (
                                <>
                                  <input
                                    type="text" inputMode="decimal"
                                    value={editing[slip.id]}
                                    autoFocus
                                    onChange={e => setEditing(p => ({ ...p, [slip.id]: e.target.value.replace(/[^0-9.]/g,'') }))}
                                    onKeyDown={e => { if (e.key==='Enter') saveOtherDed(slip); if (e.key==='Escape') setEditing(p => { const n={...p}; delete n[slip.id]; return n; }); }}
                                    className="w-20 border border-accent rounded px-1.5 py-0.5 text-xs focus:outline-none"
                                  />
                                  {saving === slip.id
                                    ? <FaSpinner className="animate-spin text-accent text-[9px]" />
                                    : <button onClick={() => saveOtherDed(slip)} className="text-emerald-500 hover:text-emerald-600"><FaCheck className="text-[9px]" /></button>
                                  }
                                </>
                              ) : (
                                <button
                                  onClick={() => setEditing(p => ({ ...p, [slip.id]: String(numVal || '') }))}
                                  className="flex items-center gap-1 group hover:text-accent transition-colors min-w-[60px]">
                                  <span>{numVal > 0 ? fmt(numVal) : '—'}</span>
                                  <FaEdit className="text-[8px] text-gray-300 group-hover:text-accent ml-1" />
                                </button>
                              )}
                            </div>
                           ) : typeof val === 'string' && val === '—' ? (
                            <span className="text-gray-200">—</span>
                           ) : c.num && (numVal > 0 || c.showZero) ? fmt(numVal)
                             : c.num ? <span className="text-gray-200">—</span>
                             : val
                          }
                        </td>
                      );
                    })}
                  </tr>
                ))}

                {/* Totals row */}
                <tr className="border-t-2 border-gray-200 bg-[#1e293b] text-white font-semibold">
                  <td className="px-3 py-3 text-white/50 sticky left-0 bg-[#1e293b] z-10 text-[9px] font-tertiary uppercase tracking-[1px]">TOTAL</td>
                  <td className="px-3 py-3 text-white/70 text-xs">{slips.length} employees</td>
                  {COLS.slice(2).map(c => {
                    if (c.key === 'ot_hrs' || c.key === 'ot_175_hrs' || c.key === 'ot_2_hrs' || c.key === 'ot_25_hrs') {
                      return <td key={c.key} className="px-3 py-3 text-white/30">—</td>;
                    }
                    let total = 0;
                    if      (c.key === 'monthly_pay')  total = slips.reduce((s, p) => s + grossBasic(p), 0);
                    else if (c.key === 'days_present')  total = slips.reduce((s, p) => s + (p.days_present ?? 0), 0);
                    else if (c.key === 'days_absent')   total = slips.reduce((s, p) => s + (p.days_absent  ?? 0), 0);
                    else if (c.key === 'att_ded')       total = slips.reduce((s, p) => s + attDed(p), 0);
                    else if (c.key === 'other_ded')     total = T('other_deductions' as keyof ApiPayslip);
                    else if (c.key === 'total_ded')     total = slips.reduce((s, p) => s + totalDed(p), 0);
                    else                                total = T(c.key as keyof ApiPayslip);
                    return (
                      <td key={c.key} className={`px-3 py-3 text-xs ${c.bold ? 'text-white' : 'text-white/70'} ${c.key === 'net_pay' ? 'text-emerald-400 font-bold' : ''}`}>
                        {(total > 0 || c.showZero) ? fmt(total) : '—'}
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>

          {/* Grand totals summary bar */}
          <div className="px-5 py-4 border-t border-gray-100 bg-gray-50/60 grid grid-cols-2 sm:grid-cols-6 gap-4">
            {[
              { label:'Gross Total',      value: T('gross_income'),                                       color:'text-gray-800'   },
              { label:'Total Tax (PAYE)', value: T('income_tax'),                                         color:'text-red-600'    },
              { label:'Att. Deductions',  value: slips.reduce((s,p) => s + Number(p.attendance_deduction ?? 0), 0), color:'text-red-400' },
              { label:'Employee Pension', value: T('pension_employee'),                                   color:'text-orange-500' },
              { label:'Employer Pension', value: T('pension_employer'),                                   color:'text-blue-600'   },
              { label:'NET TOTAL',        value: T('net_pay'),                                            color:'text-emerald-600'},
            ].map(k => (
              <div key={k.label} className="text-center">
                <p className={`font-primary text-base ${k.color}`}>{fmtETB(k.value)}</p>
                <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400 mt-0.5">{k.label}</p>
              </div>
            ))}
          </div>
          <div className="px-5 py-2 border-t border-gray-100 text-[9px] text-gray-400 font-tertiary flex flex-wrap gap-x-4">
            <span>Gross Basic = Basic Salary (attendance deductions already applied by payroll engine)</span>
            <span>OT Pay = Hourly Rate × OT Hours × Rate Multiplier</span>
            <span>Pension cap = ETB 9,500 · Tax = 2025 PAYE brackets</span>
            <span className="ml-auto text-red-400">Att. Ded. = Absent + Half-Day + Late deductions</span>
          </div>
        </div>
      )}

      {/* CARDS VIEW */}
      {viewMode === 'cards' && (
        <div className="space-y-3">
          {slips.map(slip => (
            <PayslipCard key={slip.id} slip={slip} />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Live Calculator Panel ──────────────────────────────────────────────────────
function LiveCalculator({ employees }: { employees: ReturnType<typeof useHR>['employees'] }) {
  const [empId,    setEmpId]    = useState(employees[0]?.id ?? 0);
  const [basic,    setBasic]    = useState('');
  const [house,    setHouse]    = useState('');
  const [trans,    setTrans]    = useState('');
  const [meals,    setMeals]    = useState('');
  const [other,    setOther]    = useState('');
  const [otDed,    setOtDed]    = useState('');
  const [expat,    setExpat]    = useState(false);
  const [ot15,     setOt15]     = useState('');
  const [ot175,    setOt175]    = useState('');
  const [ot2,      setOt2]      = useState('');
  const [ot25,     setOt25]     = useState('');
  const [pensEmp,  _setPensEmp]  = useState(7);
  const [pensEmpr, _setPensEmpr] = useState(11);
  const [stdDays,  setStdDays]  = useState(26);
  const [ot15r,    setOt15r]    = useState(1.5);
  const [ot175r,   setOt175r]   = useState(1.75);
  const [ot2r,     setOt2r]     = useState(2.0);
  const [ot25r,    setOt25r]    = useState(2.5);
  // Live attendance for current month
  const [attLoading, setAttLoading] = useState(false);
  const [attData, setAttData]       = useState<ApiAttendanceSummaryForPayroll | null>(null);
  // Employee allowances
  const [empAllowances, setEmpAllowances] = useState<{ name: string; amount: number; taxable: boolean }[]>([]);

  const currentMonth = new Date().toISOString().slice(0, 7);

  // Load config on mount
  useEffect(() => {
    api.fetchPayrollConfig().then(cfg => {
      setStdDays(cfg.standard_working_days);
      setOt15r(Number(cfg.overtime_rate_standard));
      setOt175r(Number(cfg.overtime_rate_night));
      setOt2r(Number(cfg.overtime_rate_weekend));
      setOt25r(Number(cfg.overtime_rate_holiday));
    }).catch(() => {});
  }, []);

  // Auto-fill from selected employee + load their live attendance
  const fillFromEmployee = (id?: number) => {
    const eid = id ?? empId;
    const emp = employees.find(e => e.id === eid);
    if (!emp) return;
    setBasic(emp.basicSalary > 0 ? String(emp.basicSalary) : '');
    setHouse(emp.allowanceHousing > 0 ? String(emp.allowanceHousing) : '');
    setTrans(emp.allowanceTransport > 0 ? String(emp.allowanceTransport) : '');
    setExpat(emp.incomeTaxExempt ?? false);

    // Load live attendance for this month
    setAttLoading(true);
    api.fetchAttendanceSummaryForPayroll(currentMonth)
      .then(rows => {
        const row = rows.find(r => r.employee_id === eid) ?? null;
        setAttData(row);
        // Auto-set OT hours from attendance
        if (row) {
          setOt15(row.ot_15_hrs > 0   ? String(row.ot_15_hrs)  : '');
          setOt175(row.ot_175_hrs > 0 ? String(row.ot_175_hrs) : '');
          setOt2(row.ot_2_hrs > 0     ? String(row.ot_2_hrs)   : '');
          setOt25(row.ot_25_hrs > 0   ? String(row.ot_25_hrs)  : '');
          // Override working days from actual attendance
          if (row.days_present > 0) setStdDays(row.std_days);
        }
      })
      .catch(() => setAttData(null))
      .finally(() => setAttLoading(false));

    // Load individual employee allowances
    api.fetchEmployeeAllowances(eid)
      .then(als => setEmpAllowances(als.map(a => ({ name: a.allowance_name ?? '', amount: Number(a.amount), taxable: a.is_taxable ?? true }))))
      .catch(() => setEmpAllowances([]));
  };

  // Auto-fill when employee changes
  useEffect(() => {
    if (employees.length > 0 && empId) fillFromEmployee(empId);
  }, [empId]); // eslint-disable-line

  const n = (s: string) => parseFloat(s) || 0;
  const basicNum = n(basic);

  // ── Attendance-based deductions ────────────────────────────────────────────
  // Standard working days (from config or manual) used as divisor for daily rate
  const dailyRate    = stdDays > 0 ? basicNum / stdDays : 0;

  // Absent deduction: full daily rate × absent days
  const absentDed    = attData ? Math.round(dailyRate * attData.days_absent * 100) / 100 : 0;
  // Half-day deduction: half daily rate × half-day count
  const halfDayDed   = attData ? Math.round(dailyRate * 0.5 * attData.days_half * 100) / 100 : 0;
  // Late deduction: per-minute charge × chargeable late minutes
  // Using the same lateDeductionPerMinute (5 ETB/min default) that the attendance page shows
  const LATE_GRACE   = 15;    // mirrors DEFAULT_CONFIG in HRAttendance
  const LATE_RATE    = 5;     // ETB per chargeable minute
  const totalLateMins = attData ? attData.late_minutes : 0;
  const chargeableLate = Math.max(0, totalLateMins - LATE_GRACE);
  const lateDed      = Math.round(chargeableLate * LATE_RATE * 100) / 100;

  // Total attendance deduction
  const attDed       = absentDed + halfDayDed + lateDed;

  // Use actual present days for monthly pay if available, else std days
  const workingDaysActual = attData?.days_present ?? stdDays;
  // Monthly pay = (basic / 30) × present days — base before deductions
  const monthlyPay   = Math.round((basicNum / 30) * workingDaysActual * 100) / 100;
  // Adjusted basic = monthly pay minus absent/half-day/late deductions
  const adjustedBasic = Math.max(0, Math.round((monthlyPay - attDed) * 100) / 100);

  const hourlyRate = stdDays > 0 ? basicNum / stdDays / 8 : 0;
  const otPay = Math.round((
    hourlyRate * n(ot15)  * ot15r  +
    hourlyRate * n(ot175) * ot175r +
    hourlyRate * n(ot2)   * ot2r   +
    hourlyRate * n(ot25)  * ot25r
  ) * 100) / 100;
  const totalOtHrs = n(ot15) + n(ot175) + n(ot2) + n(ot25);

  // Attendance % for colour coding
  const attPct = attData ? attData.attendance_pct : 100;

  // Payroll result uses adjustedBasic (attendance-reduced) when we have real data
  const payrollBasic = attData ? adjustedBasic : monthlyPay;
  const result = calcPayroll({
    basic: payrollBasic,
    housing: n(house), transport: n(trans),
    meals: n(meals), other: n(other), overtime: otPay,
    otherDeductions: n(otDed), isExpat: expat,
    pensionEmpRate: pensEmp / 100, pensionEmprRate: pensEmpr / 100,
  });
  const bracket = TAX_BRACKETS.find(b => result.taxable <= b.max) ?? TAX_BRACKETS[TAX_BRACKETS.length - 1];

  const FI = ({ label, value, setValue }: { label: string; value: string; setValue: (v: string) => void }) => (
    <div>
      <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">{label}</label>
      <input type="text" inputMode="decimal" value={value}
        onFocus={e => e.target.select()}
        onChange={e => setValue(e.target.value.replace(/[^0-9.]/g, ''))}
        onBlur={e => { const v = parseFloat(e.target.value); setValue(isNaN(v) ? '' : String(Math.max(0, v))); }}
        className={inp} placeholder="0" />
    </div>
  );
  const OTI = ({ label, value, setValue, color }: { label: string; value: string; setValue: (v: string) => void; color: string }) => (
    <div>
      <label className={`block text-[9px] font-tertiary uppercase tracking-[1px] mb-1 ${color}`}>{label}</label>
      <input type="text" inputMode="decimal" value={value} placeholder="hrs"
        onFocus={e => e.target.select()}
        onChange={e => setValue(e.target.value.replace(/[^0-9.]/g, ''))}
        className="w-full border border-blue-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-blue-400 bg-blue-50/30" />
    </div>
  );

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      {/* LEFT: Inputs */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
        <div className="flex items-center gap-2">
          <FaCalculator className="text-accent" />
          <h3 className="font-primary text-lg">Payroll Calculator</h3>
          <span className="ml-auto text-[9px] font-tertiary uppercase tracking-[1px] bg-accent/10 text-accent px-2 py-1 rounded-full">ETB · 2025</span>
        </div>

        {/* Employee + fill */}
        <div>
          <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Employee</label>
          <div className="flex gap-2">
            <select value={empId} onChange={e => { setEmpId(Number(e.target.value)); }}
              className={`${inp} flex-1`}>
              {employees.map(e => <option key={e.id} value={e.id}>{e.name} ({e.employeeId})</option>)}
            </select>
            <button onClick={() => fillFromEmployee()} title="Reload attendance and salary"
              className="flex items-center gap-1.5 border border-accent/30 text-accent text-[10px] font-tertiary uppercase tracking-[1px] px-3 py-2 rounded-xl hover:bg-accent/10 transition-colors whitespace-nowrap">
              <FaSyncAlt className={`text-[9px] ${attLoading ? 'animate-spin' : ''}`} /> Sync
            </button>
          </div>
        </div>

        {/* ── Attendance Impact on Pay ─────────────────────────────────── */}
        {attLoading && (
          <div className="flex items-center gap-2 text-xs text-gray-400 bg-gray-50 border border-gray-100 rounded-xl px-4 py-3">
            <FaSpinner className="animate-spin text-accent text-[10px]" />
            Syncing attendance for {currentMonth}…
          </div>
        )}

        {attData && !attLoading && (
          <div className={`rounded-2xl border overflow-hidden ${
            attPct >= 90 ? 'border-emerald-200 bg-emerald-50/60'
            : attPct >= 70 ? 'border-amber-200 bg-amber-50/60'
            : 'border-red-200 bg-red-50/60'
          }`}>
            {/* Header */}
            <div className={`flex items-center justify-between px-4 py-2.5 border-b ${
              attPct >= 90 ? 'bg-emerald-100/60 border-emerald-200'
              : attPct >= 70 ? 'bg-amber-100/60 border-amber-200'
              : 'bg-red-100/60 border-red-200'
            }`}>
              <div className="flex items-center gap-2">
                <FaUserClock className={`text-sm ${attPct >= 90 ? 'text-emerald-600' : attPct >= 70 ? 'text-amber-600' : 'text-red-500'}`} />
                <span className="text-xs font-semibold text-gray-700">
                  Attendance Impact on Pay — {currentMonth}
                </span>
                {attData.days_absent === 0 && attData.days_late === 0 && attData.days_half === 0 ? (
                  <span className="text-[9px] bg-emerald-500 text-white px-2 py-0.5 rounded-full font-tertiary uppercase tracking-wide">
                    Perfect Attendance
                  </span>
                ) : (
                  <span className={`text-[9px] px-2 py-0.5 rounded-full font-tertiary uppercase tracking-wide ${
                    attPct >= 90 ? 'bg-emerald-200 text-emerald-800'
                    : attPct >= 70 ? 'bg-amber-200 text-amber-800'
                    : 'bg-red-200 text-red-800'
                  }`}>
                    {attPct.toFixed(0)}% attendance
                  </span>
                )}
              </div>
              {/* Attendance % ring */}
              <div className="flex items-center gap-1.5">
                <div className="relative w-10 h-10">
                  <svg className="w-10 h-10 -rotate-90" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e5e7eb" strokeWidth="3" />
                    <circle cx="18" cy="18" r="15.9" fill="none"
                      stroke={attPct >= 90 ? '#10b981' : attPct >= 70 ? '#f59e0b' : '#ef4444'}
                      strokeWidth="3"
                      strokeDasharray={`${attPct} ${100 - attPct}`}
                      strokeLinecap="round" />
                  </svg>
                  <span className={`absolute inset-0 flex items-center justify-center text-[9px] font-bold ${
                    attPct >= 90 ? 'text-emerald-700' : attPct >= 70 ? 'text-amber-700' : 'text-red-600'
                  }`}>
                    {attPct.toFixed(0)}%
                  </span>
                </div>
              </div>
            </div>

            <div className="px-4 py-3 space-y-3">
              {/* Attendance days summary */}
              <div className="grid grid-cols-4 gap-2 text-center">
                {[
                  { label: 'Present',  value: attData.days_present, color: 'text-emerald-700', bg: 'bg-emerald-100' },
                  { label: 'Absent',   value: attData.days_absent,  color: 'text-red-600',     bg: 'bg-red-100'    },
                  { label: 'Late',     value: attData.days_late,    color: 'text-orange-600',  bg: 'bg-orange-100' },
                  { label: '½ Day',    value: attData.days_half,    color: 'text-yellow-700',  bg: 'bg-yellow-100' },
                ].map(k => (
                  <div key={k.label} className={`${k.bg} rounded-xl py-2`}>
                    <p className={`font-bold text-base ${k.color}`}>{k.value}</p>
                    <p className="text-[9px] text-gray-500 font-tertiary uppercase tracking-wide">{k.label}</p>
                  </div>
                ))}
              </div>

              {/* Pay calculation waterfall */}
              <div className="bg-white/70 rounded-xl px-3 py-2.5 space-y-1.5 text-xs">
                <p className="text-[9px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Pay Calculation</p>

                {/* Base monthly pay */}
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">
                    Base Pay &nbsp;
                    <span className="text-gray-400 font-tertiary text-[9px]">
                      (ETB {fmt(basicNum)} ÷ 30 × {workingDaysActual} days)
                    </span>
                  </span>
                  <span className="font-semibold text-gray-700">{fmtETB(monthlyPay)}</span>
                </div>

                {/* Absent deduction */}
                {absentDed > 0 && (
                  <div className="flex justify-between items-center">
                    <span className="text-red-500 flex items-center gap-1">
                      <FaExclamationTriangle className="text-[8px]" />
                      Absent ({attData.days_absent}d × ETB {fmt(dailyRate)}/day)
                    </span>
                    <span className="text-red-500 font-semibold">− {fmtETB(absentDed)}</span>
                  </div>
                )}

                {/* Half-day deduction */}
                {halfDayDed > 0 && (
                  <div className="flex justify-between items-center">
                    <span className="text-yellow-600 flex items-center gap-1">
                      <FaExclamationTriangle className="text-[8px]" />
                      Half-Day ({attData.days_half}d × ETB {fmt(dailyRate * 0.5)}/day)
                    </span>
                    <span className="text-yellow-600 font-semibold">− {fmtETB(halfDayDed)}</span>
                  </div>
                )}

                {/* Late deduction */}
                {lateDed > 0 && (
                  <div className="flex justify-between items-center">
                    <span className="text-orange-500 flex items-center gap-1">
                      <FaExclamationTriangle className="text-[8px]" />
                      Late ({chargeableLate}min chargeable × {LATE_RATE} ETB/min)
                    </span>
                    <span className="text-orange-500 font-semibold">− {fmtETB(lateDed)}</span>
                  </div>
                )}

                {/* OT addition */}
                {otPay > 0 && (
                  <div className="flex justify-between items-center">
                    <span className="text-blue-500 flex items-center gap-1">
                      <FaBolt className="text-[8px]" />
                      Overtime Pay ({totalOtHrs.toFixed(1)}h)
                    </span>
                    <span className="text-blue-600 font-semibold">+ {fmtETB(otPay)}</span>
                  </div>
                )}

                {/* Divider + adjusted basic */}
                <div className="border-t border-gray-200 pt-1.5 flex justify-between items-center font-semibold">
                  <span className="text-gray-700">Adjusted Basic</span>
                  <span className={attDed > 0 ? 'text-amber-700' : 'text-emerald-600'}>
                    {fmtETB(payrollBasic)}
                    {attDed > 0 && (
                      <span className="ml-1 text-[9px] font-normal text-red-400">
                        (−{fmtETB(attDed)} deducted)
                      </span>
                    )}
                  </span>
                </div>
              </div>

              {/* No deductions message */}
              {attDed === 0 && attData.days_present > 0 && (
                <div className="flex items-center gap-2 text-[10px] text-emerald-600 bg-emerald-100/60 rounded-xl px-3 py-2">
                  <FaCheck className="text-[9px] shrink-0" />
                  No deductions — full salary applies based on attendance.
                </div>
              )}

              {/* Warning if no attendance data */}
              {attData.days_present === 0 && (
                <div className="flex items-center gap-2 text-[10px] text-amber-700 bg-amber-100/60 rounded-xl px-3 py-2">
                  <FaExclamationTriangle className="text-[9px] shrink-0" />
                  No present days recorded yet for {currentMonth}. Payroll uses standard {stdDays} working days.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Earnings */}
        <div>
          <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-2">Earnings</p>
          <div className="grid grid-cols-2 gap-3">
            <FI label="Basic Salary (ETB) *" value={basic} setValue={setBasic} />
            <FI label="Housing Allowance"    value={house} setValue={setHouse} />
            <FI label="Transport Allowance"  value={trans} setValue={setTrans} />
            <FI label="Meals Allowance"      value={meals} setValue={setMeals} />
            <FI label="Other Allowances"     value={other} setValue={setOther} />
          </div>
          {/* Individual employee benefits from config */}
          {empAllowances.length > 0 && (
            <div className="mt-3 bg-purple-50 border border-purple-100 rounded-xl px-3 py-2.5">
              <p className="text-[9px] font-tertiary uppercase tracking-[1.5px] text-purple-500 mb-2 flex items-center gap-1.5">
                <FaInfoCircle className="text-[8px]" /> Configured Benefits for this Employee
              </p>
              <div className="space-y-1">
                {empAllowances.map((a, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <span className="text-purple-700">{a.name}</span>
                    <span className="flex items-center gap-2">
                      <span className={`text-[8px] font-tertiary px-1.5 py-0.5 rounded-full ${a.taxable ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'}`}>
                        {a.taxable ? 'taxable' : 'non-tax'}
                      </span>
                      <span className="font-semibold text-purple-900">{fmtETB(a.amount)}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* OT hours breakdown */}
        <div>
          <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-blue-500 mb-2 flex items-center gap-1.5">
            <FaBolt className="text-[9px]" /> Overtime Hours (auto-calculated)
          </p>
          <div className="grid grid-cols-2 gap-3">
            <OTI label={`Standard OT (${ot15r}×) — daytime`}        value={ot15}  setValue={setOt15}  color="text-blue-400" />
            <OTI label={`Night OT (${ot175r}×) — night shift`}       value={ot175} setValue={setOt175} color="text-blue-500" />
            <OTI label={`Rest Day OT (${ot2r}×) — Sunday`}           value={ot2}   setValue={setOt2}   color="text-blue-600" />
            <OTI label={`Holiday OT (${ot25r}×) — public holiday`}   value={ot25}  setValue={setOt25}  color="text-blue-700" />
          </div>
          {totalOtHrs > 0 && (
            <div className="mt-2 bg-blue-50 border border-blue-100 rounded-xl px-3 py-2 flex items-center justify-between text-xs">
              <span className="text-blue-600">Hourly rate: <b>ETB {hourlyRate.toFixed(4)}</b></span>
              <span className="text-blue-700 font-semibold"><FaBolt className="inline text-[9px] mr-0.5" />OT Pay: <b>ETB {fmt(otPay)}</b> ({totalOtHrs.toFixed(1)}h)</span>
            </div>
          )}
        </div>

        {/* Deductions */}
        <FI label="Other Deductions (loans / advance / penalty)" value={otDed} setValue={setOtDed} />

        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={expat} onChange={e => setExpat(e.target.checked)} className="rounded" />
          <span className="text-sm text-gray-600">Expatriate (exempt from pension &amp; no tax)</span>
        </label>
      </div>

      {/* RIGHT: Results */}
      <div className="space-y-4">
        {/* Dark summary */}
        <div className="bg-[#1e293b] text-white rounded-2xl p-5">
          <p className="text-[10px] font-tertiary uppercase tracking-[3px] text-accent mb-3">Tax Bracket Applied</p>
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="bg-white/10 rounded-xl p-3 text-center">
              <p className="font-primary text-xl">{(bracket.rate * 100).toFixed(0)}%</p>
              <p className="text-[9px] text-white/50 font-tertiary uppercase tracking-[1px] mt-1">Tax Rate</p>
            </div>
            <div className="bg-white/10 rounded-xl p-3 text-center">
              <p className="font-primary text-xl">{fmtETB(result.taxable)}</p>
              <p className="text-[9px] text-white/50 font-tertiary uppercase tracking-[1px] mt-1">Taxable</p>
            </div>
            <div className="bg-white/10 rounded-xl p-3 text-center">
              <p className="font-primary text-xl text-red-400">{bracket.deductible.toLocaleString()}</p>
              <p className="text-[9px] text-white/50 font-tertiary uppercase tracking-[1px] mt-1">Deductible</p>
            </div>
          </div>

          {/* Attendance impact summary line */}
          {attData && attDed > 0 && (
            <div className="flex items-center justify-between bg-red-900/30 border border-red-500/30 rounded-xl px-3 py-2 mb-3 text-xs">
              <span className="text-red-300 flex items-center gap-1.5">
                <FaExclamationTriangle className="text-[9px]" />
                Attendance deduction ({attPct.toFixed(0)}% present)
              </span>
              <span className="text-red-400 font-semibold">− {fmtETB(attDed)}</span>
            </div>
          )}
          {attData && attDed === 0 && attData.days_present > 0 && (
            <div className="flex items-center justify-between bg-emerald-900/30 border border-emerald-500/30 rounded-xl px-3 py-2 mb-3 text-xs">
              <span className="text-emerald-300 flex items-center gap-1.5">
                <FaCheck className="text-[9px]" />
                Perfect attendance — no deductions
              </span>
              <span className="text-emerald-400 font-semibold">100%</span>
            </div>
          )}

          <div className="space-y-2 text-sm border-t border-white/10 pt-3">
            {[
              ['Adjusted Basic',               payrollBasic,      'text-white'],
              ['+ Allowances',                 result.gross - payrollBasic - otPay, 'text-white/70'],
              ...(otPay > 0 ? [['+ OT Pay', otPay, 'text-blue-400'] as [string, number, string]] : []),
              ['= Gross Income',               result.gross,   'text-white font-semibold'],
              [`− Pension Employee (${pensEmp}%)`, -result.pension, 'text-red-400'],
              ['− Income Tax (PAYE)',           -result.tax,    'text-red-400'],
              ...(n(otDed) > 0 ? [['− Other Deductions', -n(otDed), 'text-orange-400'] as [string, number, string]] : []),
              ['Net Take-Home',                result.net,     'text-emerald-400 font-semibold text-base'],
            ].map(([label, val, cls]) => (
              <div key={String(label)} className="flex justify-between">
                <span className="text-white/60">{label}</span>
                <span className={String(cls)}>{fmtETB(Number(val))}</span>
              </div>
            ))}
          </div>
        </div>

        {/* OT detail */}
        {totalOtHrs > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 space-y-2 text-sm">
            <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-blue-500 mb-1 flex items-center gap-1"><FaBolt className="text-[9px]" /> OT Breakdown</p>
            {[
              { hrs: n(ot15),  rate: ot15r,  label:'Standard' },
              { hrs: n(ot175), rate: ot175r, label:'Night'    },
              { hrs: n(ot2),   rate: ot2r,   label:'Rest Day' },
              { hrs: n(ot25),  rate: ot25r,  label:'Holiday'  },
            ].filter(r => r.hrs > 0).map(r => (
              <div key={r.label} className="flex justify-between text-blue-700">
                <span>{r.label} ({r.rate}× · {r.hrs}h · ETB {hourlyRate.toFixed(2)}/hr)</span>
                <span className="font-semibold">{fmtETB(Math.round(hourlyRate * r.hrs * r.rate * 100) / 100)}</span>
              </div>
            ))}
            <div className="flex justify-between border-t border-blue-200 pt-1.5 font-semibold text-blue-900">
              <span>Total OT Pay</span><span>{fmtETB(otPay)}</span>
            </div>
          </div>
        )}

        {/* Employer cost */}
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5 space-y-2 text-sm">
          <p className="text-[10px] font-tertiary uppercase tracking-[3px] text-blue-500 mb-1">Employer Obligations</p>
          <div className="flex justify-between"><span className="text-blue-600">Gross Salary</span><span className="font-medium text-blue-800">{fmtETB(result.gross)}</span></div>
          <div className="flex justify-between"><span className="text-blue-600">Employer Pension ({pensEmpr}%)</span><span className="font-medium text-blue-800">{fmtETB(result.pensionEmpr)}</span></div>
          <div className="flex justify-between border-t border-blue-200 pt-1.5 font-semibold">
            <span className="text-blue-700">Total Cost to Employer</span>
            <span className="text-blue-900">{fmtETB(result.gross + result.pensionEmpr)}</span>
          </div>
        </div>

        {/* Tax table */}
        <div className="bg-white border border-gray-100 rounded-2xl p-4">
          <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-3">2025/2026 Ethiopian Tax Brackets</p>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-gray-100">
                {['Taxable Income (ETB)','Rate','Deductible'].map(h => (
                  <th key={h} className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400 pb-2 text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TAX_BRACKETS.map((b, i) => {
                const isCurrent = result.taxable > 0 && result.taxable <= b.max &&
                  (i === 0 || result.taxable > TAX_BRACKETS[i-1].max);
                return (
                  <tr key={i} className={`border-b border-gray-50 ${isCurrent ? 'bg-accent/5 font-semibold' : ''}`}>
                    <td className="py-1.5 pr-2 text-gray-600">{b.max === Infinity ? '> 14,000' : `${b.min.toLocaleString()} – ${b.max.toLocaleString()}`}</td>
                    <td className={`py-1.5 pr-2 ${isCurrent ? 'text-accent font-bold' : 'text-gray-500'}`}>{(b.rate * 100).toFixed(0)}%</td>
                    <td className="py-1.5 text-gray-500">{b.deductible.toLocaleString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="text-[9px] text-gray-400 mt-2">Pension base capped at ETB 9,500 per POESSA rules</p>
        </div>
      </div>
    </div>
  );
}

// ── Main HRPayroll component ───────────────────────────────────────────────────
export default function HRPayroll() {
  const { employees } = useHR();
  const [tab, setTab] = useState<'calculator' | 'runs' | 'attendance' | 'allowances' | 'config'>('calculator');

  // Payroll runs
  const [runs,       setRuns]       = useState<ApiPayrollRun[]>([]);
  const [runsLoading,setRunsLoading]= useState(false);
  const [selectedRun,setSelectedRun]= useState<ApiPayrollRun | null>(null);
  const [processing, setProcessing] = useState(false);
  const [newMonth,   setNewMonth]   = useState(new Date().toISOString().slice(0, 7));
  const [creating,   setCreating]   = useState(false);

  // Allowance types
  const [allowanceTypes, setAllowanceTypes] = useState<ApiAllowanceType[]>([]);
  const [newAlType, setNewAlType] = useState({ name: '', type: 'other' as ApiAllowanceType['type'], is_taxable: true, description: '' });
  const [addingAl, setAddingAl] = useState(false);

  // Attendance preview
  const [attMonth,    setAttMonth]    = useState(new Date().toISOString().slice(0, 7));
  const [attSummary,  setAttSummary]  = useState<ApiAttendanceSummaryForPayroll[]>([]);
  const [attLoading,  setAttLoading]  = useState(false);

  // Payroll config
  const [config,      setConfig]      = useState<ApiPayrollConfig | null>(null);
  const [configSaving,setConfigSaving]= useState(false);
  const [configSaved, setConfigSaved] = useState(false);

  // Finalize / Month-end
  const [finalizing,      setFinalizing]      = useState(false);
  const [finalSummary,    setFinalSummary]     = useState<ApiPayrollFinalizeSummary | null>(null);
  const [showFinalModal,  setShowFinalModal]   = useState(false);
  // Process error / info display
  const [processError,    setProcessError]     = useState<string | null>(null);
  const [processInfo,     setProcessInfo]      = useState<string | null>(null);

  const loadRuns = useCallback(() => {
    setRunsLoading(true);
    api.fetchPayrollRuns()
      .then(data => {
        setRuns(data);
        // Always refresh selectedRun to match the current DB id
        if (data.length > 0) {
          const stillSelected = selectedRun
            ? data.find(r => r.month === selectedRun.month) ?? data[0]
            : data[0];
          setSelectedRun(stillSelected);
        }
      })
      .catch(() => {})
      .finally(() => setRunsLoading(false));
  }, [selectedRun]);

  useEffect(() => {
    if (tab === 'runs') loadRuns();  // always refresh on tab open
    if (tab === 'allowances') api.fetchAllowanceTypes().then(setAllowanceTypes).catch(() => {});
    if (tab === 'config' && !config) api.fetchPayrollConfig().then(setConfig).catch(() => {});
    if (tab === 'attendance') {
      setAttLoading(true);
      api.fetchAttendanceSummaryForPayroll(attMonth)
        .then(setAttSummary).catch(() => {}).finally(() => setAttLoading(false));
    }
  }, [tab]); // eslint-disable-line

  const loadRunDetail = async (id: number) => {
    const detail = await api.fetchPayrollRun(id);
    setSelectedRun(detail);
  };

  const createRun = async () => {
    setCreating(true);
    try {
      const run = await api.createPayrollRun({ month: newMonth });
      // get_or_create: 201 = new run, 200 = existing run returned
      setRuns(prev => {
        const exists = prev.find(r => r.month === run.month);
        if (exists) {
          // Update existing entry in list
          return prev.map(r => r.month === run.month ? run : r);
        }
        return [run, ...prev];
      });
      setSelectedRun(run);
    } catch (err: any) {
      const body = err?.body;
      const msg  = typeof body === 'object' && body !== null
        ? (body.month?.[0] ?? body.detail ?? JSON.stringify(body))
        : err?.message ?? 'Unknown error';
      alert(`Could not create payroll run:\n\n${msg}`);
    }
    finally { setCreating(false); }
  };

  const processRun = async () => {
    if (!selectedRun) return;
    setProcessing(true);
    setProcessError(null);
    setProcessInfo(null);

    const month = selectedRun.month;  // month never goes stale

    try {
      // Step 1 — collect attendance overrides for the month
      const overrides: Record<string, unknown> = {};
      try {
        const summary = await api.fetchAttendanceSummaryForPayroll(month);
        const hasAtt  = summary.some(r => r.days_present > 0 || r.days_absent > 0 || r.overtime_hours > 0);
        if (!hasAtt) {
          setProcessInfo(
            `No attendance records for ${month}. ` +
            `Working days will be computed from each employee's shift schedule. ` +
            `Go to HR → Attendance to record attendance first.`
          );
        }
        summary.forEach(row => {
          overrides[String(row.employee_id)] = {
            ot_15_hrs:    row.ot_15_hrs,
            ot_175_hrs:   row.ot_175_hrs,
            ot_2_hrs:     row.ot_2_hrs,
            ot_25_hrs:    row.ot_25_hrs,
            absent_days:  row.days_absent,
            working_days: row.std_days,
          };
        });
      } catch { /* attendance fetch failed — process without overrides */ }

      // Step 2 — process by MONTH (always works, even with stale IDs)
      const processed = await api.processPayrollRunByMonth(month, overrides);

      // Step 3 — update state with fresh data from the response
      setSelectedRun(processed);
      setRuns(prev => {
        const exists = prev.find(r => r.id === processed.id || r.month === processed.month);
        if (exists) return prev.map(r => (r.id === processed.id || r.month === processed.month) ? processed : r);
        return [processed, ...prev];
      });

    } catch (err: unknown) {
      let msg = 'Processing failed.';
      if (err && typeof err === 'object') {
        const e = err as { status?: number; body?: unknown };
        if      (e.status === 401) msg = 'Session expired — please log in again.';
        else if (e.status === 403) msg = 'Permission denied. You need HR Staff or Admin role.';
        else if (e.status === 404) msg = `Payroll run for ${month} not found. Please create a run first then try again.`;
        else if (e.body) {
          const b = e.body;
          if (typeof b === 'string') msg = `Processing failed: ${b}`;
          else if (typeof b === 'object' && b !== null) {
            const detail = (b as Record<string, unknown>).detail;
            msg = detail ? `Processing failed: ${detail}` : `Processing failed (${e.status}): ${JSON.stringify(b)}`;
          } else msg = `Processing failed (HTTP ${e.status})`;
        } else msg = `Processing failed (HTTP ${e.status ?? 'unknown'})`;
      }
      setProcessError(msg);
    } finally {
      setProcessing(false);
    }
  };

  const approveRun = async () => {
    if (!selectedRun) return;
    try {
      const updated = await api.approvePayrollRun(selectedRun.id);
      setSelectedRun(prev => prev ? { ...prev, status: updated.status } : prev);
      setRuns(prev => prev.map(r => r.id === updated.id ? { ...r, status: updated.status } : r));
      setProcessError(null);
    } catch (err: unknown) {
      const e = err as { status?: number; body?: unknown };
      const detail = e?.body && typeof e.body === 'object' ? (e.body as Record<string, unknown>).detail : e?.body;
      setProcessError(`Approve failed (HTTP ${e?.status ?? '?'}): ${detail ?? 'Unknown error'}`);
    }
  };

  const deleteRun = async (id: number) => {
    if (!confirm('Delete this payroll run? This cannot be undone.')) return;
    await api.deletePayrollRun(id);
    setRuns(prev => prev.filter(r => r.id !== id));
    if (selectedRun?.id === id) setSelectedRun(null);
  };

  const finalizeRun = async () => {
    if (!selectedRun) return;
    if (!confirm(`Finalize ${selectedRun.month} payroll? This locks all net pays and marks the run as PAID. This cannot be undone.`)) return;
    setFinalizing(true);
    setProcessError(null);
    try {
      const summary = await api.finalizePayrollRun(selectedRun.id);
      setFinalSummary(summary);
      setShowFinalModal(true);
      setSelectedRun(prev => prev ? { ...prev, status: 'paid' } : prev);
      setRuns(prev => prev.map(r => r.id === selectedRun.id ? { ...r, status: 'paid' } : r));
    } catch (err: unknown) {
      const e = err as { status?: number; body?: unknown };
      const detail = e?.body && typeof e.body === 'object' ? (e.body as Record<string, unknown>).detail : e?.body;
      setProcessError(`Finalize failed (HTTP ${e?.status ?? '?'}): ${detail ?? 'Unknown error'}`);
    } finally { setFinalizing(false); }
  };

  const downloadBankCSV = async (id: number, month: string) => {
    try {
      await api.downloadPayrollBankCSV(id, month);
    } catch (err: unknown) {
      const e = err as { status?: number; body?: unknown };
      if (e?.status === 401) {
        setProcessError('Bank CSV download failed: Not authenticated. Please log in again.');
      } else {
        setProcessError(`Bank CSV download failed (HTTP ${e?.status ?? '?'})`);
      }
    }
  };

  const downloadExcel = async (id: number, month: string) => {
    try {
      await api.downloadPayrollExcel(id, month);
    } catch (err: unknown) {
      const e = err as { status?: number; body?: unknown };
      if (e?.status === 401) {
        setProcessError('Excel download failed: Not authenticated. Please log in again.');
      } else {
        setProcessError(`Excel download failed (HTTP ${e?.status ?? '?'})`);
      }
    }
  };

  const statusBadge = (s: string) => ({
    draft:    'bg-yellow-100 text-yellow-700',
    approved: 'bg-blue-100 text-blue-700',
    paid:     'bg-emerald-100 text-emerald-700',
  }[s] ?? 'bg-gray-100 text-gray-500');

  return (
    <>
    <div className="flex flex-col -m-6 lg:-m-8">
      {/* Header */}
      <div className="shrink-0 px-6 lg:px-8 py-5 bg-white border-b border-gray-100">
        <p className="font-tertiary uppercase tracking-[4px] text-accent text-[10px] mb-0.5">HR Module</p>
        <h1 className="font-primary text-3xl text-gray-900">Payroll &amp; Benefits</h1>
        <p className="text-gray-400 text-sm mt-1">
          Ethiopian payroll — Federal Income Tax Proclamation No. 1395/2025 · POESSA Pension
        </p>
      </div>

      <div className="flex-1 p-5 lg:p-6 bg-gray-50 space-y-5">
        {/* Tabs */}
        <div className="flex gap-1 bg-gray-100 p-1 rounded-2xl w-fit">
          {([
            ['calculator', 'Live Calculator'],
            ['runs',       'Payroll Runs'],
            ['attendance', 'Attendance Preview'],
            ['allowances', 'Allowance Types'],
            ['config',     'Configuration'],
          ] as const).map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)}
              className={`px-5 py-2 rounded-xl font-tertiary uppercase tracking-[2px] text-xs transition-all
                ${tab === id ? 'bg-white shadow text-accent' : 'text-gray-400 hover:text-gray-600'}`}>
              {label}
            </button>
          ))}
        </div>

        {/* ── Calculator Tab ─────────────────────────────────────────────── */}
        {tab === 'calculator' && <LiveCalculator employees={employees} />}

        {/* ── Attendance Preview Tab ─────────────────────────────────────── */}
        {tab === 'attendance' && (
          <div className="space-y-4">
            {/* Header controls */}
            <div className="flex flex-wrap items-center gap-3">
              <input type="month" value={attMonth}
                onChange={e => {
                  setAttMonth(e.target.value);
                  setAttLoading(true);
                  api.fetchAttendanceSummaryForPayroll(e.target.value)
                    .then(setAttSummary).catch(() => {}).finally(() => setAttLoading(false));
                }}
                className="border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-accent bg-white" />
              {attLoading
                ? <FaSpinner className="animate-spin text-accent" />
                : <p className="text-sm text-gray-500">{attSummary.length} employees · OT rates from Config</p>}
              {/* Summary totals */}
              {attSummary.length > 0 && !attLoading && (
                <div className="ml-auto flex gap-4 text-xs">
                  {[
                    { label:'Total OT Pay', value: fmtETB(attSummary.reduce((s,r) => s + r.ot_pay_preview, 0)), color:'text-blue-600' },
                    { label:'Absent Days',  value: attSummary.reduce((s,r) => s + r.days_absent, 0),            color:'text-red-500'  },
                    { label:'Total OT Hrs', value: attSummary.reduce((s,r) => s + r.overtime_hours, 0).toFixed(1) + 'h', color:'text-accent' },
                  ].map(k => (
                    <div key={k.label} className="text-center bg-white rounded-xl border border-gray-100 px-3 py-1.5">
                      <p className={`font-semibold ${k.color}`}>{k.value}</p>
                      <p className="text-[9px] font-tertiary uppercase tracking-[1px] text-gray-400">{k.label}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Main table */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-left border-b border-gray-100">
                      <th className="px-4 py-3 text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 whitespace-nowrap sticky left-0 bg-gray-50">Employee</th>
                      <th className="px-4 py-3 text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 whitespace-nowrap">Dept</th>
                      <th className="px-4 py-3 text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 whitespace-nowrap">Basic</th>
                      <th className="px-4 py-3 text-[10px] font-tertiary uppercase tracking-[2px] text-emerald-500 whitespace-nowrap">Present</th>
                      <th className="px-4 py-3 text-[10px] font-tertiary uppercase tracking-[2px] text-red-400 whitespace-nowrap">Absent</th>
                      <th className="px-4 py-3 text-[10px] font-tertiary uppercase tracking-[2px] text-orange-400 whitespace-nowrap">Late</th>
                      <th className="px-4 py-3 text-[10px] font-tertiary uppercase tracking-[2px] text-yellow-500 whitespace-nowrap">½ Day</th>
                      {/* OT breakdown columns */}
                      <th className="px-3 py-3 text-[10px] font-tertiary uppercase tracking-[1px] text-blue-400 whitespace-nowrap bg-blue-50/40 border-l border-blue-100" title="Standard daytime OT @ 1.5×">OT 1.5×</th>
                      <th className="px-3 py-3 text-[10px] font-tertiary uppercase tracking-[1px] text-blue-500 whitespace-nowrap bg-blue-50/40" title="Night shift OT @ 1.75×">OT 1.75×</th>
                      <th className="px-3 py-3 text-[10px] font-tertiary uppercase tracking-[1px] text-blue-600 whitespace-nowrap bg-blue-50/40" title="Weekly rest day OT @ 2×">OT 2×</th>
                      <th className="px-3 py-3 text-[10px] font-tertiary uppercase tracking-[1px] text-blue-700 whitespace-nowrap bg-blue-50/40 border-r border-blue-100" title="Holiday OT @ 2.5×">OT 2.5×</th>
                      <th className="px-4 py-3 text-[10px] font-tertiary uppercase tracking-[2px] text-accent whitespace-nowrap">OT Pay</th>
                      <th className="px-4 py-3 text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 whitespace-nowrap">Att %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attSummary.length === 0 && !attLoading ? (
                      <tr><td colSpan={14} className="text-center py-12 text-gray-300">No attendance data for {attMonth}</td></tr>
                    ) : attLoading ? (
                      <tr><td colSpan={14} className="text-center py-12 text-gray-300"><FaSpinner className="animate-spin text-accent text-xl mx-auto" /></td></tr>
                    ) : attSummary.map(row => {
                      const pct = row.attendance_pct;
                      const pctColor = pct >= 90 ? 'text-emerald-600' : pct >= 70 ? 'text-orange-500' : 'text-red-500';
                      const totalOtHrs = row.ot_15_hrs + row.ot_175_hrs + row.ot_2_hrs + row.ot_25_hrs;
                      return (
                        <tr key={row.employee_id} className={`border-t border-gray-50 ${row.days_absent > 0 ? 'bg-red-50/30' : 'hover:bg-gray-50/50'}`}>
                          {/* Employee */}
                          <td className="px-4 py-3 font-medium sticky left-0 bg-inherit whitespace-nowrap">
                            <p className="text-sm">{row.employee_name}</p>
                            <p className="text-[10px] text-gray-400">{row.employee_id_no}</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{row.department}</td>
                          <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">{fmtETB(row.basic_salary)}</td>
                          <td className="px-4 py-3 text-emerald-600 font-semibold text-center">{row.days_present}</td>
                          <td className="px-4 py-3 text-center">
                            {row.days_absent > 0
                              ? <span className="flex items-center justify-center gap-1 text-red-500 font-semibold"><FaExclamationTriangle className="text-[9px]" />{row.days_absent}</span>
                              : <span className="text-gray-200">0</span>}
                          </td>
                          <td className="px-4 py-3 text-orange-500 text-center">{row.days_late > 0 ? row.days_late : <span className="text-gray-200">0</span>}</td>
                          <td className="px-4 py-3 text-yellow-600 text-center">{row.days_half > 0 ? row.days_half : <span className="text-gray-200">0</span>}</td>

                          {/* OT breakdown */}
                          <td className="px-3 py-3 bg-blue-50/20 border-l border-blue-100 text-center">
                            {row.ot_15_hrs > 0
                              ? <span className="text-blue-500 font-medium text-xs">{row.ot_15_hrs.toFixed(1)}h</span>
                              : <span className="text-gray-200 text-xs">—</span>}
                          </td>
                          <td className="px-3 py-3 bg-blue-50/20 text-center">
                            {row.ot_175_hrs > 0
                              ? <span className="text-blue-600 font-medium text-xs">{row.ot_175_hrs.toFixed(1)}h</span>
                              : <span className="text-gray-200 text-xs">—</span>}
                          </td>
                          <td className="px-3 py-3 bg-blue-50/20 text-center">
                            {row.ot_2_hrs > 0
                              ? <span className="text-blue-700 font-medium text-xs">{row.ot_2_hrs.toFixed(1)}h</span>
                              : <span className="text-gray-200 text-xs">—</span>}
                          </td>
                          <td className="px-3 py-3 bg-blue-50/20 border-r border-blue-100 text-center">
                            {row.ot_25_hrs > 0
                              ? <span className="text-blue-800 font-semibold text-xs">{row.ot_25_hrs.toFixed(1)}h</span>
                              : <span className="text-gray-200 text-xs">—</span>}
                          </td>

                          {/* OT pay preview */}
                          <td className="px-4 py-3 whitespace-nowrap">
                            {totalOtHrs > 0 ? (
                              <div>
                                <span className="text-accent font-semibold text-xs flex items-center gap-1">
                                  <FaBolt className="text-[9px]" />{fmtETB(row.ot_pay_preview)}
                                </span>
                                <span className="text-[9px] text-gray-400">{totalOtHrs.toFixed(1)}h total</span>
                              </div>
                            ) : <span className="text-gray-200 text-xs">—</span>}
                          </td>

                          {/* Attendance % bar */}
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2 min-w-[80px]">
                              <div className="flex-1 bg-gray-100 rounded-full h-1.5">
                                <div className={`h-1.5 rounded-full transition-all ${pct >= 90 ? 'bg-emerald-500' : pct >= 70 ? 'bg-orange-400' : 'bg-red-500'}`}
                                  style={{ width: `${Math.min(100, pct)}%` }} />
                              </div>
                              <span className={`text-xs font-semibold ${pctColor} whitespace-nowrap`}>{pct.toFixed(0)}%</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="px-5 py-3 border-t border-gray-50 bg-gray-50 flex flex-wrap gap-x-6 gap-y-1 text-[10px] font-tertiary text-gray-400">
                <span>OT rate classification: Morning/Evening = 1.5× · Night shift = 1.75× · Sunday = 2× · Holiday = 2.5× (manual override)</span>
                <span className="ml-auto">Hourly rate = Basic ÷ {attSummary[0]?.std_days ?? 26} days ÷ 8 hrs</span>
              </div>
            </div>
          </div>
        )}

        {/* ── Configuration Tab ──────────────────────────────────────────── */}
        {tab === 'config' && !config && (
          <div className="flex items-center justify-center py-16 text-gray-400 gap-3">
            <FaSpinner className="animate-spin text-accent text-xl" />
            <span className="font-tertiary uppercase tracking-[2px] text-sm">Loading…</span>
          </div>
        )}
        {tab === 'config' && config && (
          <div className="max-w-2xl space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-primary text-xl">Payroll Configuration</h3>
                <p className="text-sm text-gray-400 mt-0.5">Hotel-wide rules for all payroll calculations.</p>
              </div>
              <button onClick={async () => {
                  setConfigSaving(true);
                  try { await api.updatePayrollConfig(config); setConfigSaved(true); setTimeout(() => setConfigSaved(false), 3000); }
                  catch { alert('Save failed.'); }
                  finally { setConfigSaving(false); }
                }}
                disabled={configSaving}
                className={`flex items-center gap-2 font-tertiary uppercase tracking-[2px] text-xs px-5 py-2.5 rounded-xl transition-colors disabled:opacity-50 ${configSaved ? 'bg-emerald-500 text-white' : 'bg-accent text-white hover:bg-accent-hover'}`}>
                {configSaving ? <FaSpinner className="animate-spin text-[10px]" /> : configSaved ? <FaCheck className="text-[10px]" /> : <FaSave className="text-[10px]" />}
                {configSaving ? 'Saving…' : configSaved ? 'Saved!' : 'Save'}
              </button>
            </div>

            {/* Working days */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
              <h4 className="font-primary text-base flex items-center gap-2"><FaUserClock className="text-accent text-sm" /> Working Days & Daily Rate</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Standard Working Days / Month</label>
                  <input type="number" min={20} max={31} value={config.standard_working_days}
                    onChange={e => setConfig(p => p ? { ...p, standard_working_days: Number(e.target.value) } : p)}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent" />
                  <p className="text-[10px] text-gray-400 mt-1">Fallback only — actual days computed from employee shift schedule</p>
                </div>
                <div>
                  <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Daily Rate Based On</label>
                  <select value={config.daily_rate_basis}
                    onChange={e => setConfig(p => p ? { ...p, daily_rate_basis: e.target.value as 'basic' | 'gross' } : p)}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:border-accent">
                    <option value="basic">Basic Salary ÷ Working Days</option>
                    <option value="gross">Gross Salary ÷ Working Days</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Absent deduction */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
              <h4 className="font-primary text-base">Absent Day Deduction Mode</h4>
              <div className="grid grid-cols-3 gap-3">
                {[['full_day','Full Day','1× daily rate deducted'],['half_day','Half Day','0.5× daily rate deducted'],['none','No Deduction','Fixed salary']].map(([val,label,desc]) => (
                  <button key={val} type="button"
                    onClick={() => setConfig(p => p ? { ...p, absent_deduction_mode: val as ApiPayrollConfig['absent_deduction_mode'] } : p)}
                    className={`p-3 rounded-xl border-2 text-left transition-all ${config.absent_deduction_mode === val ? 'border-accent bg-accent/5' : 'border-gray-200 hover:border-accent/30'}`}>
                    <p className={`font-semibold text-sm ${config.absent_deduction_mode === val ? 'text-accent' : 'text-gray-700'}`}>{label}</p>
                    <p className="text-[10px] text-gray-400 mt-0.5">{desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Late deduction */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-primary text-base">Late Arrival Deduction</h4>
                <button type="button"
                  onClick={() => setConfig(p => p ? { ...p, late_deduction_enabled: !p.late_deduction_enabled } : p)}
                  className={`w-12 h-6 rounded-full transition-colors flex items-center px-1 ${config.late_deduction_enabled ? 'bg-accent' : 'bg-gray-300'}`}>
                  <span className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${config.late_deduction_enabled ? 'translate-x-6' : 'translate-x-0'}`} />
                </button>
              </div>
              {config.late_deduction_enabled && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Grace Period (minutes)</label>
                    <input type="number" min={0} max={60} value={config.late_minutes_threshold}
                      onChange={e => setConfig(p => p ? { ...p, late_minutes_threshold: Number(e.target.value) } : p)}
                      className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">Deduction (% of daily rate / occurrence)</label>
                    <input type="number" min={0} max={100} step={0.5} value={config.late_deduction_percent}
                      onChange={e => setConfig(p => p ? { ...p, late_deduction_percent: e.target.value } : p)}
                      className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent" />
                  </div>
                </div>
              )}
            </div>

            {/* Overtime rates */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
              <h4 className="font-primary text-base flex items-center gap-2">
                <FaCog className="text-accent text-sm" /> Overtime Multipliers
                <span className="text-[9px] bg-blue-100 text-blue-600 font-tertiary uppercase tracking-[1px] px-2 py-0.5 rounded-full ml-auto">Labour Proclamation</span>
              </h4>
              <div className="grid grid-cols-2 gap-4">
                {[
                  ['Standard (daytime)',  'overtime_rate_standard',  '1.5×'],
                  ['Night shift',         'overtime_rate_night',     '1.75×'],
                  ['Weekly rest day',     'overtime_rate_weekend',   '2.0×'],
                  ['Public holiday',      'overtime_rate_holiday',   '2.5×'],
                ].map(([label, key, hint]) => (
                  <div key={key}>
                    <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1.5">
                      {label} <span className="text-accent text-[10px]">(default {hint})</span>
                    </label>
                    <input type="number" min={1} max={5} step={0.25}
                      value={config ? (config as unknown as Record<string, number>)[key] : 0}
                      onChange={e => setConfig(p => p ? { ...p, [key]: Number(e.target.value) } : p)}
                      className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-accent" />
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-100 rounded-2xl px-5 py-3 text-xs text-blue-600 flex items-start gap-2">
              <FaInfoCircle className="shrink-0 mt-0.5" />
              Changes apply to future payroll runs. Existing paid payslips are not retroactively modified.
              Last updated: {new Date(config.updated_at).toLocaleString()}
            </div>
          </div>
        )}

        {/* ── Payroll Runs Tab ───────────────────────────────────────────── */}
        {tab === 'runs' && (
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Run list */}
            <div className="lg:col-span-1 space-y-3">
              <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm space-y-3">
                <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">Payroll Run</p>
                <div className="flex gap-2">
                  <input type="month" value={newMonth} onChange={e => setNewMonth(e.target.value)}
                    className={`${inp} flex-1`} />
                  <button onClick={async () => {
                    // If a run already exists for this month, just select it
                    const existing = runs.find(r => r.month === newMonth);
                    if (existing) {
                      await loadRunDetail(existing.id);
                      return;
                    }
                    createRun();
                  }} disabled={creating}
                    className="flex items-center gap-1.5 bg-accent text-white font-tertiary uppercase tracking-[1px] text-xs px-4 py-2 rounded-xl hover:bg-accent-hover transition-colors disabled:opacity-50">
                    {creating ? <FaSpinner className="animate-spin text-[10px]" /> : <FaPlus className="text-[10px]" />}
                    {runs.find(r => r.month === newMonth) ? 'Open' : 'Create'}
                  </button>
                </div>
                {runs.find(r => r.month === newMonth) && (
                  <p className="text-[10px] text-emerald-600 font-tertiary">
                    ✓ Run exists for {newMonth} — click Open to view it
                  </p>
                )}
              </div>

              {runsLoading && (
                <div className="flex items-center justify-center py-10 text-gray-400 gap-2">
                  <FaSpinner className="animate-spin text-accent" />
                  <span className="text-xs font-tertiary uppercase tracking-[2px]">Loading…</span>
                </div>
              )}

              {runs.map(run => (
                <button key={run.id} onClick={() => loadRunDetail(run.id)}
                  className={`w-full text-left bg-white rounded-2xl border-2 p-4 shadow-sm transition-all hover:shadow-md
                    ${selectedRun?.id === run.id ? 'border-accent' : 'border-transparent'}`}>
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-primary text-base">{run.month}</p>
                    <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-1 rounded-full ${statusBadge(run.status)}`}>
                      {run.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400">
                    {(run.employee_count ?? 0) === 0
                      ? <span className="text-amber-500 font-medium">Not processed yet</span>
                      : `${run.employee_count} employees`}
                  </p>
                  {Number(run.total_net) > 0 && (
                    <p className="text-sm text-accent font-semibold mt-1">{fmtETB(run.total_net)} total net</p>
                  )}
                </button>
              ))}

              {!runsLoading && runs.length === 0 && (
                <p className="text-center py-8 text-gray-300 text-sm">No payroll runs yet</p>
              )}
            </div>

            {/* Run detail */}
            <div className="lg:col-span-2 space-y-4">
              {!selectedRun ? (
                <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-sm">
                  <FaFileAlt className="text-4xl text-gray-200 mx-auto mb-3" />
                  <p className="text-gray-400">Select or create a payroll run</p>
                </div>
              ) : (
                <>
                  {/* Run header */}
                  <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="font-primary text-xl">{selectedRun.month} Payroll</h3>
                        <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-1 rounded-full ${statusBadge(selectedRun.status)}`}>
                          {selectedRun.status}
                        </span>
                      </div>
                      <div className="flex gap-2 flex-wrap">
                        {/* Export buttons — available on all statuses once payslips exist */}
                        {(selectedRun.payslips?.length ?? 0) > 0 && (
                          <>
                            <button onClick={() => downloadExcel(selectedRun.id, selectedRun.month)}
                              title="Download comprehensive Excel payroll report with all details"
                              className="flex items-center gap-1.5 bg-emerald-600 text-white font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl hover:bg-emerald-700 transition-colors">
                              <FaFileExcel className="text-[10px]" /> Excel Report
                            </button>
                            <button onClick={() => downloadBankCSV(selectedRun.id, selectedRun.month)}
                              title="Download bank transfer CSV for upload to banking portal"
                              className="flex items-center gap-1.5 bg-blue-600 text-white font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl hover:bg-blue-700 transition-colors">
                              <FaUniversity className="text-[10px]" /> Bank CSV
                            </button>
                          </>
                        )}
                        {selectedRun.status === 'draft' && (
                          <button onClick={processRun} disabled={processing}
                            className="flex items-center gap-1.5 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl hover:bg-accent-hover transition-colors disabled:opacity-50">
                            {processing ? <FaSpinner className="animate-spin" /> : <FaCalculator />}
                            {processing ? 'Processing…' : (selectedRun.payslips?.length ?? 0) > 0 ? 'Re-Process' : 'Process Payroll'}
                          </button>
                        )}
                        {selectedRun.status === 'draft' && (selectedRun.payslips?.length ?? 0) > 0 && (
                          <button onClick={approveRun}
                            className="flex items-center gap-1.5 bg-blue-500 text-white font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl hover:bg-blue-600 transition-colors">
                            <FaCheck /> Approve
                          </button>
                        )}
                        {selectedRun.status === 'approved' && (
                          <button onClick={finalizeRun} disabled={finalizing}
                            title="Endo Mon — lock net pays and mark this run as PAID"
                            className="flex items-center gap-1.5 bg-emerald-500 text-white font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl hover:bg-emerald-600 transition-colors disabled:opacity-50">
                            {finalizing ? <FaSpinner className="animate-spin text-[10px]" /> : <FaLock className="text-[10px]" />}
                            {finalizing ? 'Finalizing…' : 'Finalize (Endo Mon)'}
                          </button>
                        )}
                        {selectedRun.status !== 'paid' && (
                          <button onClick={() => deleteRun(selectedRun.id)}
                            className="w-9 h-9 flex items-center justify-center border border-gray-200 rounded-xl text-gray-400 hover:text-red-500 hover:border-red-200 transition-colors">
                            <FaTrash className="text-xs" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Info banner (non-blocking notice) */}
                    {processInfo && (
                      <div className="mt-3 flex items-start gap-3 bg-blue-50 border border-blue-200 text-blue-700 text-xs px-4 py-3 rounded-xl">
                        <FaInfoCircle className="shrink-0 mt-0.5 text-blue-500" />
                        <div className="flex-1">
                          <p className="font-semibold mb-0.5">Attendance Note</p>
                          <p className="text-blue-600 text-[11px]">{processInfo}</p>
                        </div>
                        <button onClick={() => setProcessInfo(null)} className="shrink-0 text-blue-400 hover:text-blue-600">
                          <FaTimes className="text-xs" />
                        </button>
                      </div>
                    )}

                    {/* Error banner */}
                    {processError && (
                      <div className="mt-3 flex items-start gap-3 bg-red-50 border border-red-200 text-red-700 text-xs px-4 py-3 rounded-xl">
                        <FaExclamationTriangle className="shrink-0 mt-0.5 text-red-500" />
                        <div className="flex-1">
                          <p className="font-semibold mb-0.5">Payroll Processing Error</p>
                          <p className="font-mono text-[11px] break-all">{processError}</p>
                          <p className="mt-1 text-red-500 text-[10px]">
                            Check: 1) Backend server is running · 2) You're logged in as Admin or HR Manager · 3) Employees must exist in the system (HR → Employees)
                          </p>
                        </div>
                        <button onClick={() => setProcessError(null)} className="shrink-0 text-red-400 hover:text-red-600">
                          <FaTimes className="text-xs" />
                        </button>
                      </div>
                    )}

                    {/* Run totals */}
                    {Number(selectedRun.total_gross) > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                        {[
                          ['Gross Total',        selectedRun.total_gross,            'text-gray-800'],
                          ['Total Tax',          selectedRun.total_tax,              'text-red-500'],
                          ['Employee Pension',   selectedRun.total_pension_employee, 'text-orange-500'],
                          ['Employer Pension',   selectedRun.total_pension_employer, 'text-blue-500'],
                          ['Net Total',          selectedRun.total_net,              'text-emerald-600'],
                        ].map(([l, v, c]) => (
                          <div key={String(l)} className="bg-gray-50 rounded-xl p-3 text-center">
                            <p className={`font-primary text-sm ${c}`}>{fmtETB(v as string)}</p>
                            <p className="text-[9px] text-gray-400 font-tertiary uppercase tracking-[1px] mt-0.5">{l}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Payslips — Tedros table view + card view toggle */}
                  {(selectedRun.payslips?.length ?? 0) === 0 ? (
                    <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center shadow-sm">
                      <FaCalculator className="text-3xl text-gray-200 mx-auto mb-2" />
                      <p className="text-gray-400 text-sm">Click <b>Process Payroll</b> to generate payslips</p>
                    </div>
                  ) : (
                    <TedrosPayrollTable
                      run={selectedRun}
                      onUpdateSlip={async (slipId, otherDed) => {
                        try {
                          await api.updatePayslip(slipId, { other_deductions: String(otherDed) });
                          const refreshed = await api.fetchPayrollRun(selectedRun.id);
                          setSelectedRun(refreshed);
                        } catch { alert('Update failed'); }
                      }}
                    />
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* ── Allowance Types Tab ────────────────────────────────────────── */}
        {tab === 'allowances' && (
          <div className="max-w-2xl space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Define allowance categories used across employee payroll.</p>
              <button onClick={() => setAddingAl(!addingAl)}
                className="flex items-center gap-1.5 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl hover:bg-accent-hover transition-colors">
                <FaPlus className="text-[10px]" /> Add Type
              </button>
            </div>

            {addingAl && (
              <div className="bg-accent/5 border border-accent/20 rounded-2xl p-5 space-y-3">
                <p className="font-primary text-base">New Allowance Type</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">Name *</label>
                    <input value={newAlType.name} onChange={e => setNewAlType(p => ({ ...p, name: e.target.value }))} className={inp} />
                  </div>
                  <div>
                    <label className="block text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400 mb-1">Type</label>
                    <select value={newAlType.type} onChange={e => setNewAlType(p => ({ ...p, type: e.target.value as ApiAllowanceType['type'] }))} className={inp}>
                      <option value="housing">Housing</option>
                      <option value="transport">Transport</option>
                      <option value="meals">Meals</option>
                      <option value="phone">Phone</option>
                      <option value="clothing">Clothing</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={newAlType.is_taxable} onChange={e => setNewAlType(p => ({ ...p, is_taxable: e.target.checked }))} className="rounded" />
                  <span className="text-sm text-gray-600">Taxable allowance</span>
                </label>
                <div className="flex gap-3">
                  <button
                    onClick={async () => {
                      if (!newAlType.name) return;
                      const created = await api.createAllowanceType(newAlType);
                      setAllowanceTypes(prev => [...prev, created]);
                      setNewAlType({ name: '', type: 'other', is_taxable: true, description: '' });
                      setAddingAl(false);
                    }}
                    disabled={!newAlType.name}
                    className="flex items-center gap-1.5 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl hover:bg-accent-hover transition-colors disabled:opacity-40">
                    <FaCheck /> Save
                  </button>
                  <button onClick={() => setAddingAl(false)}
                    className="flex items-center gap-1.5 border border-gray-200 text-gray-500 font-tertiary uppercase tracking-[2px] text-xs px-4 py-2.5 rounded-xl hover:border-gray-400 transition-colors">
                    <FaTimes /> Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              {allowanceTypes.length === 0 ? (
                <div className="text-center py-10 text-gray-300">
                  <p>No allowance types defined yet.</p>
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100 text-left">
                      {['Name','Type','Taxable',''].map(h => (
                        <th key={h} className="px-4 py-3 text-[10px] font-tertiary uppercase tracking-[2px] text-gray-400">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {allowanceTypes.map(at => (
                      <tr key={at.id} className="border-t border-gray-50 hover:bg-gray-50/50">
                        <td className="px-4 py-3 font-medium">{at.name}</td>
                        <td className="px-4 py-3 text-gray-500 capitalize">{at.type}</td>
                        <td className="px-4 py-3">
                          <span className={`text-[9px] font-tertiary uppercase tracking-[1px] px-2 py-1 rounded-full ${at.is_taxable ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-700'}`}>
                            {at.is_taxable ? 'Taxable' : 'Non-taxable'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button onClick={async () => { await api.deleteAllowanceType(at.id); setAllowanceTypes(prev => prev.filter(x => x.id !== at.id)); }}
                            className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors">
                            <FaTrash className="text-xs" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </div>
    </div>

    {/* ── ENDO MON FINALIZE MODAL ──────────────────────────────────────── */}
    {showFinalModal && finalSummary && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-emerald-600 to-emerald-500 px-6 py-4 flex items-center justify-between">
            <div>
              <p className="font-tertiary uppercase tracking-[3px] text-emerald-100 text-[10px]">Month-End Closure</p>
              <h2 className="font-primary text-2xl text-white flex items-center gap-2">
                <FaLock className="text-lg" /> Endo Mon Complete
              </h2>
              <p className="text-emerald-100 text-sm mt-0.5">
                {finalSummary.month} · {finalSummary.employee_count} employees · status: <b>PAID</b>
              </p>
            </div>
            <button onClick={() => setShowFinalModal(false)}
              className="w-8 h-8 rounded-full flex items-center justify-center bg-white/20 hover:bg-white/30 text-white transition-colors">
              <FaTimes className="text-sm" />
            </button>
          </div>

          {/* Summary totals strip */}
          <div className="grid grid-cols-5 gap-0 border-b border-gray-100">
            {[
              { label:'Gross Total',   value: fmtETB(finalSummary.total_gross),        color:'text-gray-800'   },
              { label:'Total Tax',     value: fmtETB(finalSummary.total_tax),          color:'text-red-500'    },
              { label:'Emp. Pension',  value: fmtETB(finalSummary.total_pension_emp),  color:'text-orange-500' },
              { label:'Empr. Pension', value: fmtETB(finalSummary.total_pension_er),   color:'text-blue-500'   },
              { label:'NET TOTAL',     value: fmtETB(finalSummary.total_net),          color:'text-emerald-600'},
            ].map((k, i) => (
              <div key={k.label} className={`px-4 py-3 text-center ${i < 4 ? 'border-r border-gray-100' : ''}`}>
                <p className={`font-primary text-base ${k.color}`}>{k.value}</p>
                <p className="text-[9px] font-tertiary uppercase tracking-[1.5px] text-gray-400 mt-0.5">{k.label}</p>
              </div>
            ))}
          </div>

          {/* Employee bank list */}
          <div className="flex-1 overflow-y-auto">
            <div className="px-5 py-3 flex items-center justify-between bg-gray-50/60 border-b border-gray-100">
              <p className="text-[10px] font-tertiary uppercase tracking-[2px] text-gray-500 flex items-center gap-1.5">
                <FaUniversity className="text-accent text-xs" /> Bank Transfer List — {finalSummary.month}
              </p>
              {selectedRun && (
                <button onClick={() => downloadBankCSV(selectedRun.id, selectedRun.month)}
                  className="flex items-center gap-1.5 text-[9px] font-tertiary uppercase tracking-[1px] border border-blue-200 text-blue-600 px-3 py-1.5 rounded-lg hover:bg-blue-50 transition-colors">
                  <FaDownload className="text-[8px]" /> Download CSV
                </button>
              )}
            </div>
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  {['#','Employee','ID','Department','Gross','Net Pay'].map(h => (
                    <th key={h} className="px-4 py-2.5 text-[9px] font-tertiary uppercase tracking-[2px] text-gray-400 text-left border-b border-gray-100">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {finalSummary.payslips.map((p, i) => (
                  <tr key={p.employee_id} className="border-t border-gray-50 hover:bg-gray-50/50">
                    <td className="px-4 py-2.5 text-xs text-gray-400">{i + 1}</td>
                    <td className="px-4 py-2.5 font-medium text-gray-800">{p.name}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-400 font-tertiary">{p.employee_id}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-500">{p.department}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-600">{fmtETB(p.gross)}</td>
                    <td className="px-4 py-2.5 font-semibold text-emerald-600">{fmtETB(p.net_pay)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer actions */}
          <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/60 flex items-center justify-between">
            <p className="text-xs text-gray-400 flex items-center gap-1.5">
              <FaLock className="text-emerald-500 text-[10px]" />
              All net pays locked. Run permanently marked <b>PAID</b>.
            </p>
            <div className="flex gap-2">
              <button onClick={() => { setShowFinalModal(false); setTab('attendance'); }}
                className="flex items-center gap-1.5 border border-gray-200 text-gray-500 font-tertiary uppercase tracking-[1.5px] text-xs px-4 py-2 rounded-xl hover:border-gray-300 transition-colors">
                <FaChartBar className="text-[9px]" /> View Attendance
              </button>
              <button onClick={() => setShowFinalModal(false)}
                className="flex items-center gap-2 bg-accent text-white font-tertiary uppercase tracking-[2px] text-xs px-5 py-2 rounded-xl hover:bg-accent-hover transition-colors">
                <FaCheck /> Done
              </button>
            </div>
          </div>
        </div>
      </div>
    )}
    </>
  );
}
