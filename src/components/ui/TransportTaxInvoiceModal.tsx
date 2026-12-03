/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Shipment, LogisticsCompany, TransporterPartner } from '../../types';
import { X, Printer, Download, CheckCircle2 } from 'lucide-react';

interface TransportTaxInvoiceModalProps {
  transporter: TransporterPartner;
  company: LogisticsCompany;
  shipments: Shipment[];
  onClose: () => void;
}

// Helper to convert integer to Indian English words
function numberToIndianWords(num: number): string {
  if (num === 0) return 'Zero';
  const ones = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ];
  const tens = [
    '',
    '',
    'Twenty',
    'Thirty',
    'Forty',
    'Fifty',
    'Sixty',
    'Seventy',
    'Eighty',
    'Ninety',
  ];

  const twoDigits = (n: number): string => {
    if (n < 20) return ones[n];
    return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + ones[n % 10] : '');
  };

  const threeDigits = (n: number): string => {
    if (n < 100) return twoDigits(n);
    return (
      ones[Math.floor(n / 100)] +
      ' Hundred' +
      (n % 100 !== 0 ? ' ' + twoDigits(n % 100) : '')
    );
  };

  let n = Math.floor(Math.abs(num));
  const parts: string[] = [];

  if (n >= 10000000) {
    parts.push(threeDigits(Math.floor(n / 10000000)) + ' Crore');
    n %= 10000000;
  }
  if (n >= 100000) {
    parts.push(twoDigits(Math.floor(n / 100000)) + ' Lakh');
    n %= 100000;
  }
  if (n >= 1000) {
    parts.push(twoDigits(Math.floor(n / 1000)) + ' Thousand');
    n %= 1000;
  }
  if (n > 0) {
    parts.push(threeDigits(n));
  }

  return parts.join(' ').trim();
}

function formatAmountToWords(amount: number): string {
  const whole = Math.floor(amount);
  const paise = Math.round((amount - whole) * 100);
  const wholeWords = numberToIndianWords(whole);
  if (paise > 0) {
    return `INR ${wholeWords} and ${numberToIndianWords(paise)} paise Only`;
  }
  return `INR ${wholeWords} Only`;
}

export const TransportTaxInvoiceModal: React.FC<TransportTaxInvoiceModalProps> = ({
  transporter,
  company,
  shipments,
  onClose,
}) => {
  // Automatically filter all Delivered shipments between this transporter and company
  const deliveredShipments = shipments.filter((s) => s.status === 'Delivered');

  // Compute each shipment's real freight amount
  const getShipmentAmount = (s: Shipment): number => {
    if (s.freightAmount && s.freightAmount > 0) return s.freightAmount;
    if (s.receipt?.totalRs && s.receipt.totalRs > 0) return s.receipt.totalRs;
    return 0;
  };

  const rows = deliveredShipments.map((s, idx) => {
    const amount = getShipmentAmount(s);
    const lrDisplay = s.lrSerialNo || s.lrNumber || '';
    const truck = (s.assignedVehicleReg || s.truckNo || '').trim();
    const dt = (s.lrDate || s.createdAt || '').trim();
    const invNo =
      s.invoiceNumber && s.invoiceNumber.trim() && s.invoiceNumber.trim() !== '—'
        ? s.invoiceNumber.trim()
        : '';
    const origin = (s.origin || '').trim();
    const destination = (s.destination || '').trim();
    const route =
      origin && destination
        ? `${origin.toUpperCase()} TO ${destination.toUpperCase()}`
        : origin || destination;

    return {
      slNo: idx + 1,
      id: s.id,
      truckNo: truck,
      lrNo: lrDisplay,
      fullLrNumber: s.lrNumber,
      date: dt,
      route,
      consigneeName: (s.consigneeName || '').trim(),
      packagesText: (s.packagesText || '').trim(),
      descriptionSaidToContain: (s.descriptionSaidToContain || '').trim(),
      tbbText: s.tbbText || 'To Be Billed',
      invNo,
      amount,
    };
  });

  const totalAmount = Number(rows.reduce((sum, r) => sum + r.amount, 0).toFixed(2));

  // Dynamic Invoice No & Date from live data
  const dynamicInvoiceNo = transporter.code
    ? `INV/${transporter.code}/${String(deliveredShipments.length || 1).padStart(2, '0')}`
    : `INV/${String(deliveredShipments.length || 1).padStart(3, '0')}`;

  const latestShipmentDate =
    rows.length > 0 && rows[rows.length - 1].date
      ? rows[rows.length - 1].date
      : new Date().toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        });

  const transporterAddressLine = [transporter.address, transporter.pincode]
    .filter((v) => v && v.trim())
    .join(' - ');

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center z-50 p-2 sm:p-5 overflow-y-auto"
    >
      <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-300 my-auto max-h-[95vh] flex flex-col overflow-hidden">
        {/* Top Action Bar */}
        <div className="px-5 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2 shrink-0 print:hidden">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-xs font-bold">
              Transport Invoice ({transporter.name}) — {deliveredShipments.length}{' '}
              {deliveredShipments.length === 1 ? 'Delivered Shipment' : 'Delivered Shipments'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Download className="w-3.5 h-3.5" /> Download / Print ({deliveredShipments.length})
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Tax Invoice Paper (Clean Styling with 100% Dynamic Fields & No QR Code) */}
        <div className="p-4 sm:p-8 overflow-y-auto bg-slate-100 flex-1">
          <div className="bg-white border border-slate-400 p-5 sm:p-8 text-black shadow-md max-w-3xl mx-auto font-sans text-xs leading-snug">
            {/* Top Row: Invoice No (Left) & Dated (Right) */}
            <div className="flex items-center justify-between border-b border-slate-300 pb-2 mb-3 text-xs">
              <div>
                <span>Invoice No. : </span>
                <strong className="font-bold font-mono">{dynamicInvoiceNo}</strong>
              </div>
              <div>
                <span>Dated : </span>
                <strong className="font-bold font-mono">{latestShipmentDate}</strong>
              </div>
            </div>

            {/* Center: Dynamic Transporter Heading (Only shows fields that exist) */}
            <div className="text-center space-y-0.5 mb-4">
              {transporter.name && (
                <h1 className="text-base sm:text-lg font-extrabold text-black">
                  {transporter.name}
                </h1>
              )}
              {transporterAddressLine && (
                <p className="text-xs text-black">{transporterAddressLine}</p>
              )}
              {(transporter.contactPerson || transporter.phone) && (
                <p className="text-xs text-black">
                  {transporter.contactPerson ? `Owner: ${transporter.contactPerson}` : ''}
                  {transporter.contactPerson && transporter.phone ? ' • ' : ''}
                  {transporter.phone ? `Mob: ${transporter.phone}` : ''}
                </p>
              )}
              {transporter.gstin && transporter.gstin.trim() && (
                <p className="text-xs text-black">
                  GSTIN/UIN: <span className="font-semibold font-mono">{transporter.gstin}</span>
                </p>
              )}

              <div className="pt-3">
                <h2 className="text-sm sm:text-base font-extrabold text-black underline underline-offset-4">
                  Tax Invoice (Service Being Transport Charges)
                </h2>
              </div>
            </div>

            {/* Party (Connected Company) Details - Automatically pulled from Company data */}
            {company && company.name && (
              <div className="mb-3 p-3 border border-black bg-slate-50/40 space-y-1 text-xs">
                <div className="flex items-start gap-2">
                  <span className="w-24 font-semibold shrink-0">Party :</span>
                  <div>
                    <p className="font-extrabold text-black text-xs sm:text-sm">{company.name}</p>
                    {company.address && company.address.trim() && (
                      <p className="text-xs text-black">{company.address}</p>
                    )}
                  </div>
                </div>
                {company.gstin && company.gstin.trim() && (
                  <div className="flex items-center gap-2">
                    <span className="w-24 font-semibold shrink-0">GSTIN/UIN :</span>
                    <span className="font-mono font-semibold">{company.gstin}</span>
                  </div>
                )}
                {company.phone && company.phone.trim() && (
                  <div className="flex items-center gap-2">
                    <span className="w-24 font-semibold shrink-0">Contact :</span>
                    <span className="font-mono">{company.phone}</span>
                  </div>
                )}
              </div>
            )}

            {/* Main Delivered Shipments Table */}
            <div className="border border-black">
              {/* Table Header */}
              <div className="grid grid-cols-12 border-b border-black text-center font-bold text-xs bg-slate-50/80">
                <div className="col-span-1 border-r border-black py-2 px-1">
                  Sl
                  <br />
                  No.
                </div>
                <div className="col-span-8 border-r border-black py-2 px-3 text-left">
                  Description of Services (Delivered Shipments)
                </div>
                <div className="col-span-3 py-2 px-3 text-right">Amount (₹)</div>
              </div>

              {/* Table Body: Automatically populated from Delivered Shipments */}
              {rows.length > 0 ? (
                <div className="divide-y divide-slate-300">
                  {rows.map((row) => (
                    <div key={row.id} className="grid grid-cols-12 text-xs">
                      <div className="col-span-1 border-r border-black py-2.5 px-1 text-center font-semibold">
                        {row.slNo}
                      </div>
                      <div className="col-span-8 border-r border-black py-2.5 px-3 space-y-0.5">
                        {row.truckNo && (
                          <p className="font-extrabold text-black font-mono">{row.truckNo}</p>
                        )}
                        <p className="italic text-black pl-2">
                          LR No. <span className="font-semibold not-italic">{row.lrNo}</span>
                          {row.date ? ` Dt. ${row.date}` : ''}
                        </p>
                        {row.route && (
                          <p className="italic text-black pl-2 uppercase font-semibold">
                            {row.route}
                          </p>
                        )}
                        {(row.consigneeName || row.packagesText || row.descriptionSaidToContain) && (
                          <p className="italic text-slate-800 pl-2">
                            {row.consigneeName ? `Consignee: ${row.consigneeName}` : ''}
                            {row.packagesText ? ` • ${row.packagesText}` : ''}
                            {row.descriptionSaidToContain
                              ? ` (${row.descriptionSaidToContain})`
                              : ''}
                          </p>
                        )}
                        {row.invNo && <p className="italic text-black pl-2">Inv. No. {row.invNo}</p>}
                      </div>
                      <div className="col-span-3 py-2.5 px-3 text-right font-extrabold font-mono">
                        {row.tbbText === 'Paid' ? (
                          <div>
                            <span className="block text-black">
                              ₹{' '}
                              {row.amount.toLocaleString('en-IN', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </span>
                            <span className="text-[10px] font-sans font-bold text-emerald-700">
                              (Paid)
                            </span>
                          </div>
                        ) : row.tbbText === 'To Pay' ? (
                          <div>
                            <span className="block text-black">
                              ₹{' '}
                              {row.amount.toLocaleString('en-IN', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </span>
                            <span className="text-[10px] font-sans font-bold text-amber-700">
                              (To Pay)
                            </span>
                          </div>
                        ) : (
                          <div>
                            <span className="text-xs font-sans font-bold text-indigo-700">
                              To Be Billed
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-10 text-center text-slate-500">
                  No delivered shipments yet for {company.name}. Once a shipment is marked{' '}
                  <strong>Delivered</strong>, it will automatically appear here with its details and
                  amount.
                </div>
              )}

              {/* Grand Total Bar */}
              <div className="grid grid-cols-12 border-t border-black bg-slate-50/80 text-xs font-bold">
                <div className="col-span-1 border-r border-black py-2.5" />
                <div className="col-span-8 border-r border-black py-2.5 px-3 text-right font-extrabold">
                  Total
                </div>
                <div className="col-span-3 py-2.5 px-3 text-right font-extrabold font-mono text-sm">
                  ₹{' '}
                  {totalAmount.toLocaleString('en-IN', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
              </div>
            </div>

            {/* Amount Chargeable (in words) */}
            <div className="mt-2.5 mb-3">
              <div className="flex items-center justify-between text-[11px]">
                <span>Amount Chargeable (in words)</span>
                <span className="italic">E. & O.E</span>
              </div>
              <p className="font-extrabold text-black text-xs mt-0.5">
                {formatAmountToWords(totalAmount)}
              </p>
            </div>

            {/* Declaration & Authorised Signatory */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 pt-4 border-t border-slate-300 items-end text-xs">
              <div className="sm:col-span-7 text-[11px]">
                <p className="underline font-semibold">Declaration</p>
                <p>
                  We declare that this invoice shows the actual transport charges for the delivered
                  shipments described and that all particulars are true and correct.
                </p>
              </div>

              <div className="sm:col-span-5 text-right space-y-6">
                {transporter.name && (
                  <p className="font-extrabold text-black">for {transporter.name}</p>
                )}
                <p className="text-[11px]">Authorised Signatory</p>
              </div>
            </div>

            <div className="text-center pt-4">
              <span className="text-[11px] underline">This is a Computer Generated Invoice</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
