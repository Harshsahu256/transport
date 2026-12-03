import React, { useState, useEffect } from 'react';
import { Shipment, TransporterPartner, TransportReceipt } from '../../types';
import { X, FileText, Printer, CheckCircle2, Edit3, Eye, Truck } from 'lucide-react';

interface CreateReceiptModalProps {
  shipment: Shipment;
  transporter: TransporterPartner;
  onClose: () => void;
  onSaveReceipt: (shipmentId: string, receipt: TransportReceipt) => void;
}

export const CreateReceiptModal: React.FC<CreateReceiptModalProps> = ({
  shipment,
  transporter,
  onClose,
  onSaveReceipt,
}) => {
  const existing = shipment.receipt;
  const shortLrNo = shipment.lrNumber.split('-').pop() || shipment.lrNumber;
  const todayStr = new Date().toISOString().split('T')[0];

  // Auto-filled fields from Shipment & Transporter (all editable if operator wants to adjust)
  const [lrNumber, setLrNumber] = useState(existing?.lrNumber || shipment.lrNumber);
  const [receiptNumber, setReceiptNumber] = useState(existing?.receiptNumber || shortLrNo);
  const [date, setDate] = useState(existing?.date || shipment.createdAt || todayStr);
  const [transporterName, setTransporterName] = useState(existing?.transporterName || transporter.name);
  const [transporterGstin, setTransporterGstin] = useState(existing?.transporterGstin || transporter.gstin);
  const [transporterAddress, setTransporterAddress] = useState(
    existing?.transporterAddress || transporter.address || '17/2, Ankpat Marg, Ujjain / Indore (M.P.)'
  );
  const [transporterPhone, setTransporterPhone] = useState(
    existing?.transporterPhone ||
      [transporter.phone, transporter.alternatePhone].filter(Boolean).join(', ') ||
      '+91 9826012345'
  );

  const [fromCity, setFromCity] = useState(existing?.fromCity || shipment.origin);
  const [toCity, setToCity] = useState(existing?.toCity || shipment.destination);
  const [truckNumber, setTruckNumber] = useState(existing?.truckNumber || shipment.assignedVehicleReg || 'MP-09-HH-4521');
  const [driverName, setDriverName] = useState(existing?.driverName || shipment.assignedDriverName || 'Assigned Driver');

  const [consignorNameAndAddress, setConsignorNameAndAddress] = useState(
    existing?.consignorNameAndAddress || shipment.consignorName
  );
  const [consignorGstin, setConsignorGstin] = useState(existing?.consignorGstin || shipment.consignorGstin);
  const [consigneeNameAndAddress, setConsigneeNameAndAddress] = useState(
    existing?.consigneeNameAndAddress || shipment.consigneeName
  );
  const [consigneePhone, setConsigneePhone] = useState(existing?.consigneePhone || shipment.consigneePhone);

  // Goods & Weight fields (auto-filled from shipment + operator can customize)
  const [packagesCount, setPackagesCount] = useState<string | number>(
    existing?.packagesCount ?? shipment.packageCount ?? 10
  );
  const [description, setDescription] = useState(
    existing?.description || `${shipment.cargoType}`
  );
  const [actualWeightMt, setActualWeightMt] = useState<string | number>(
    existing?.actualWeightMt ?? shipment.weightMt
  );
  const [chargedWeightMt, setChargedWeightMt] = useState<string | number>(
    existing?.chargedWeightMt ?? shipment.weightMt
  );
  const [rate, setRate] = useState(existing?.rate || 'Fix');
  const [billingType, setBillingType] = useState<'To Be Billed' | 'Paid' | 'To Pay'>(
    existing?.billingType || 'To Be Billed'
  );

  // Operator-entered financial & reference fields
  const [goodsValueRs, setGoodsValueRs] = useState(existing?.goodsValueRs || '');
  const [freightRs, setFreightRs] = useState<number>(existing?.freightRs ?? shipment.freightAmount ?? 0);
  const [hammaliRs, setHammaliRs] = useState<number>(existing?.hammaliRs ?? 0);
  const [surchargeRs, setSurchargeRs] = useState<number>(existing?.surchargeRs ?? 0);
  const [stChargeRs, setStChargeRs] = useState<number>(existing?.stChargeRs ?? 0);
  const [riskChargeRs, setRiskChargeRs] = useState<number>(existing?.riskChargeRs ?? 0);
  const [taxRs, setTaxRs] = useState<number>(existing?.taxRs ?? 0);

  const [doNumber, setDoNumber] = useState(existing?.doNumber || '');
  const [challanNumber, setChallanNumber] = useState(existing?.challanNumber || '');
  const [invoiceNumber, setInvoiceNumber] = useState(existing?.invoiceNumber || '');
  const [stateSalesTaxNo, setStateSalesTaxNo] = useState(existing?.stateSalesTaxNo || shipment.ewayBill || '');
  const [billNumber, setBillNumber] = useState(existing?.billNumber || `BILL-${shortLrNo}`);
  const [billDate, setBillDate] = useState(existing?.billDate || todayStr);
  const [gstPaidBy, setGstPaidBy] = useState<'Consignee' | 'Consignor' | 'Transporter'>(
    existing?.gstPaidBy || 'Consignee'
  );
  const [operatorSignature, setOperatorSignature] = useState(
    existing?.operatorSignature || transporter.contactPerson || transporter.name
  );

  const totalRs =
    Number(freightRs || 0) +
    Number(hammaliRs || 0) +
    Number(surchargeRs || 0) +
    Number(stChargeRs || 0) +
    Number(riskChargeRs || 0) +
    Number(taxRs || 0);

  useEffect(() => {
    setLrNumber(existing?.lrNumber || shipment.lrNumber);
  }, [shipment, existing]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newReceipt: TransportReceipt = {
      receiptNumber: receiptNumber || shortLrNo,
      lrNumber,
      date,
      transporterName,
      transporterGstin,
      transporterAddress,
      transporterPhone,
      fromCity,
      toCity,
      truckNumber,
      driverName,
      consignorNameAndAddress,
      consignorGstin,
      consigneeNameAndAddress,
      consigneePhone,
      packagesCount,
      description,
      actualWeightMt,
      chargedWeightMt,
      rate,
      billingType,
      goodsValueRs,
      freightRs: Number(freightRs || 0),
      hammaliRs: Number(hammaliRs || 0),
      surchargeRs: Number(surchargeRs || 0),
      stChargeRs: Number(stChargeRs || 0),
      riskChargeRs: Number(riskChargeRs || 0),
      taxRs: Number(taxRs || 0),
      totalRs,
      doNumber,
      challanNumber,
      invoiceNumber,
      stateSalesTaxNo,
      billNumber,
      billDate,
      gstPaidBy,
      operatorSignature,
      createdAt: new Date().toLocaleString('en-IN'),
    };
    onSaveReceipt(shipment.id, newReceipt);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-4xl w-full shadow-2xl border border-slate-200 my-auto max-h-[94vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black tracking-tight flex items-center gap-2">
                {existing ? 'Update Transport Receipt (Bilty)' : 'Create Official Transport Receipt (Consignment Note)'}
                <span className="text-[10px] font-bold bg-emerald-500 text-white px-2.5 py-0.5 rounded-full">
                  Auto-Filled from LR
                </span>
              </h3>
              <p className="text-xs text-slate-300">
                Shipment details are pre-filled automatically. Transport Admin can fill or adjust additional charges & references below.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6 text-xs flex-1">
          {/* 1. Transporter Header & LR Details (Auto-filled) */}
          <div className="bg-emerald-50/50 border border-emerald-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black text-emerald-900 uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> 1. Auto-Filled Transporter & Consignment Header
              </span>
              <span className="text-[10px] font-bold text-emerald-700 bg-white px-2.5 py-0.5 rounded-full border border-emerald-200">
                Auto-populated from Shipment & Profile
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Transport Company Name *</label>
                <input
                  type="text"
                  required
                  value={transporterName}
                  onChange={e => setTransporterName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-black text-slate-900"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Transporter GSTIN *</label>
                <input
                  type="text"
                  required
                  value={transporterGstin}
                  onChange={e => setTransporterGstin(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono font-bold text-slate-800"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Mob. Numbers *</label>
                <input
                  type="text"
                  required
                  value={transporterPhone}
                  onChange={e => setTransporterPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono font-semibold text-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Head Office / Branch Address *</label>
                <input
                  type="text"
                  required
                  value={transporterAddress}
                  onChange={e => setTransporterAddress(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-medium text-slate-800"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">L.R. / Receipt No. *</label>
                <input
                  type="text"
                  required
                  value={receiptNumber}
                  onChange={e => setReceiptNumber(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono font-black text-rose-700"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Consignment Date *</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={e => setDate(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-medium text-slate-800"
                />
              </div>
            </div>
          </div>

          {/* 2. Route, Truck & Consignor / Consignee (Auto-filled) */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
            <span className="text-[11px] font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-indigo-600" /> 2. Route, Truck & Party Details (Auto-Filled)
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">From (Origin City) *</label>
                <input
                  type="text"
                  required
                  value={fromCity}
                  onChange={e => setFromCity(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-900"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">To (Destination City) *</label>
                <input
                  type="text"
                  required
                  value={toCity}
                  onChange={e => setToCity(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-900"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Trailor / Truck No. *</label>
                <input
                  type="text"
                  required
                  value={truckNumber}
                  onChange={e => setTruckNumber(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono font-black text-indigo-700"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Consignor's Name & Address *</label>
                <input
                  type="text"
                  required
                  value={consignorNameAndAddress}
                  onChange={e => setConsignorNameAndAddress(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold text-slate-900"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Consignee Bank's / Party Name & Address *</label>
                <input
                  type="text"
                  required
                  value={consigneeNameAndAddress}
                  onChange={e => setConsigneeNameAndAddress(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold text-slate-900"
                />
              </div>
            </div>
          </div>

          {/* 3. Goods Description, Weight & Rate Table */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <span className="text-[11px] font-black text-indigo-900 uppercase tracking-wider block">
              3. Packages, Description (Said to Contain), Weight & Rate
            </span>

            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Packages *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 120 Bags"
                  value={packagesCount}
                  onChange={e => setPackagesCount(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900"
                />
              </div>
              <div className="col-span-2">
                <label className="block font-bold text-slate-700 mb-1">DESCRIPTION (Said to Contain) *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Poha / FMCG Goods / Auto Parts"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Actual Wt (MT)</label>
                <input
                  type="text"
                  value={actualWeightMt}
                  onChange={e => setActualWeightMt(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-900"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Charged Wt</label>
                <input
                  type="text"
                  value={chargedWeightMt}
                  onChange={e => setChargedWeightMt(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-900"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Rate</label>
                <input
                  type="text"
                  placeholder="Fix / Rate"
                  value={rate}
                  onChange={e => setRate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900"
                />
              </div>
            </div>
          </div>

          {/* 4. Transport Operator Inputs: Charges Breakdown & Document References */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Left: Charges Breakdown (Hammali, Sur. Ch., St. Ch., Risk Ch., Tax, Total) */}
            <div className="bg-amber-50/40 border border-amber-200 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-amber-950 uppercase tracking-wider">
                  4A. Freight & Operator Charges Breakdown
                </span>
                <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-md">
                  Operator Editable
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Basic Freight (Rs.) *</label>
                  <input
                    type="number"
                    required
                    value={freightRs}
                    onChange={e => setFreightRs(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Goods Value (Rs.)</label>
                  <input
                    type="text"
                    placeholder="e.g. 2,50,000"
                    value={goodsValueRs}
                    onChange={e => setGoodsValueRs(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Hammali (Rs.)</label>
                  <input
                    type="number"
                    value={hammaliRs}
                    onChange={e => setHammaliRs(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono font-semibold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Sur. Ch. (Surcharge Rs.)</label>
                  <input
                    type="number"
                    value={surchargeRs}
                    onChange={e => setSurchargeRs(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono font-semibold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">St. Ch. (Station Ch. Rs.)</label>
                  <input
                    type="number"
                    value={stChargeRs}
                    onChange={e => setStChargeRs(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono font-semibold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Risk Ch. (Rs.)</label>
                  <input
                    type="number"
                    value={riskChargeRs}
                    onChange={e => setRiskChargeRs(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono font-semibold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tax / GST (Rs.)</label>
                  <input
                    type="number"
                    value={taxRs}
                    onChange={e => setTaxRs(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono font-semibold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-emerald-800 mb-1">TOTAL AMOUNT (Rs.)</label>
                  <div className="w-full px-3 py-2 bg-emerald-100/80 border border-emerald-300 rounded-xl font-mono font-black text-emerald-950 text-sm">
                    ₹{totalRs.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Challan, Invoice, D.O. No., GST Paid By, Bill No. */}
            <div className="bg-indigo-50/40 border border-indigo-200 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-indigo-950 uppercase tracking-wider">
                  4B. Challan, Invoice, GST & Billing Details
                </span>
                <span className="text-[10px] font-bold bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-md">
                  Operator Editable
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">T.B.B. / Payment Mode</label>
                  <select
                    value={billingType}
                    onChange={e => setBillingType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-900"
                  >
                    <option value="To Be Billed">To Be Billed (T.B.B.)</option>
                    <option value="Paid">Paid</option>
                    <option value="To Pay">To Pay</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">GST Paid By *</label>
                  <select
                    value={gstPaidBy}
                    onChange={e => setGstPaidBy(e.target.value as any)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-900"
                  >
                    <option value="Consignee">Consignee</option>
                    <option value="Consignor">Consignor</option>
                    <option value="Transporter">Transporter</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">D.O. No.</label>
                  <input
                    type="text"
                    placeholder="Optional D.O. No."
                    value={doNumber}
                    onChange={e => setDoNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Challan No.</label>
                  <input
                    type="text"
                    placeholder="e.g. CH-2026-104"
                    value={challanNumber}
                    onChange={e => setChallanNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Invoice No.</label>
                  <input
                    type="text"
                    placeholder="e.g. INV-8842"
                    value={invoiceNumber}
                    onChange={e => setInvoiceNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">State Sales Tax / E-Way No.</label>
                  <input
                    type="text"
                    value={stateSalesTaxNo}
                    onChange={e => setStateSalesTaxNo(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono font-bold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Bill No. (To be Billed)</label>
                  <input
                    type="text"
                    value={billNumber}
                    onChange={e => setBillNumber(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono font-bold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Sign. of Transport Operator *</label>
                  <input
                    type="text"
                    required
                    value={operatorSignature}
                    onChange={e => setOperatorSignature(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-900"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
            <p className="text-[11px] text-slate-500">
              Once created, the <strong>Create Receipt</strong> button will automatically change to <strong>👁️ View Receipt</strong>.
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black shadow-md flex items-center gap-2 cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                {existing ? 'Update & View Receipt' : 'Generate & View Receipt'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ViewReceiptModalProps {
  shipment: Shipment;
  onClose: () => void;
  onEditReceipt?: () => void;
}

export const ViewReceiptModal: React.FC<ViewReceiptModalProps> = ({
  shipment,
  onClose,
  onEditReceipt,
}) => {
  const r = shipment.receipt;
  if (!r) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center z-50 p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-4xl w-full shadow-2xl border border-slate-300 my-auto max-h-[95vh] flex flex-col overflow-hidden">
        {/* Top Action Bar */}
        <div className="px-6 py-3.5 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <Eye className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-black tracking-wide uppercase">
              Official Transport Consignment Note / Bilty Receipt — {r.lrNumber}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {onEditReceipt && (
              <button
                type="button"
                onClick={onEditReceipt}
                className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit Receipt
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" /> Print / PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Physical Bilty / Consignment Note Paper Layout (Matching Uploaded Receipt Image) */}
        <div className="p-4 sm:p-6 overflow-y-auto bg-slate-100 flex-1">
          <div className="bg-[#e8f3ea] border-2 border-slate-800 rounded-lg p-4 sm:p-6 text-slate-900 shadow-inner font-sans">
            {/* Top Row: GSTIN | Emblem | Mobile Numbers */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 pb-2">
              <div className="space-y-1">
                <div className="inline-block border border-slate-800 px-2.5 py-0.5 text-[11px] font-bold bg-white/70">
                  GSTIN : <span className="font-mono text-rose-800">{r.transporterGstin}</span>
                </div>
                <div className="text-[10px] font-bold text-indigo-950 border border-indigo-900/60 px-2 py-0.5 inline-block ml-1 bg-white/60">
                  New GST NO.- {r.transporterGstin}
                </div>
              </div>

              <div className="text-center">
                <span className="text-xs font-black text-rose-800 tracking-widest uppercase">
                  || Shri Ganeshay Namah ||
                </span>
              </div>

              <div className="text-right text-xs font-bold text-slate-900">
                <p>Mob. : {r.transporterPhone}</p>
              </div>
            </div>

            {/* Transporter Main Title */}
            <div className="text-center py-2 border-b-2 border-slate-800">
              <h1 className="text-2xl sm:text-3xl font-black tracking-wide text-rose-800 uppercase">
                {r.transporterName}
              </h1>
              <p className="text-xs font-bold text-slate-800 mt-0.5">{r.transporterAddress}</p>
              <p className="text-xs font-black text-slate-900 tracking-wider uppercase mt-0.5">
                COMMISSION AGENT
              </p>
              <span className="inline-block text-[10px] font-black uppercase border-b border-slate-800 px-2">
                AT OWNER'S RISK
              </span>
            </div>

            {/* L.R. No, Consignor, Consignee & Right-Side From/To/Consignment Note Box */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 py-3 border-b-2 border-slate-800 items-center">
              {/* Left 8 Columns: L.R. No, Consignor, Consignee */}
              <div className="md:col-span-8 space-y-2.5 text-xs">
                <div className="flex items-baseline gap-3">
                  <span className="font-black text-slate-900 text-sm">L.R. No.</span>
                  <span className="font-mono text-2xl font-black text-rose-700 tracking-wider">
                    {r.receiptNumber}
                  </span>
                  <span className="text-[11px] font-mono text-slate-600">({r.lrNumber})</span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-baseline gap-2 border-b border-dotted border-slate-700 pb-1">
                  <span className="font-bold text-slate-900 shrink-0">Consignor's Name & Add.</span>
                  <span className="font-serif italic font-bold text-base text-indigo-950">
                    {r.consignorNameAndAddress} {r.consignorGstin ? `(GSTIN: ${r.consignorGstin})` : ''}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-baseline gap-2 border-b border-dotted border-slate-700 pb-1">
                  <span className="font-bold text-slate-900 shrink-0">Consignee Bank's Name & Add.</span>
                  <span className="font-serif italic font-bold text-base text-indigo-950">
                    {r.consigneeNameAndAddress} {r.consigneePhone ? `(${r.consigneePhone})` : ''}
                  </span>
                </div>
              </div>

              {/* Right 4 Columns: From / To & CONSIGNMENT NOTE Date / Truck No */}
              <div className="md:col-span-4 space-y-2 text-xs">
                <div className="flex items-baseline gap-2 border-b border-dotted border-slate-700 pb-1">
                  <span className="font-bold text-slate-900 w-12">From</span>
                  <span className="font-serif italic font-black text-base text-indigo-950">{r.fromCity}</span>
                </div>
                <div className="flex items-baseline gap-2 border-b border-dotted border-slate-700 pb-1">
                  <span className="font-bold text-slate-900 w-12">To</span>
                  <span className="font-serif italic font-black text-base text-indigo-950">{r.toCity}</span>
                </div>

                <div className="border-2 border-slate-800 bg-white/50 p-2 rounded-xs space-y-1.5">
                  <div className="text-center font-black text-[11px] text-rose-800 uppercase border-b border-slate-700 pb-0.5">
                    CONSIGNMENT NOTE
                  </div>
                  <div className="flex items-baseline justify-between border-b border-dotted border-slate-600 pb-0.5">
                    <span className="font-bold text-slate-900">Date</span>
                    <span className="font-mono font-black text-indigo-950 text-xs">{r.date}</span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="font-bold text-slate-900">Trailor/Truck No.</span>
                    <span className="font-mono font-black text-indigo-950 text-xs">{r.truckNumber}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Main Consignment Table (Packages | Description | Weight | Rate | T.B.B. | Reference Box) */}
            <div className="border-2 border-slate-800 border-t-0">
              <div className="grid grid-cols-12 divide-x divide-slate-800 border-b border-slate-800 bg-[#dceadd] text-[11px] font-black text-slate-900 text-center">
                <div className="col-span-1 py-2 px-1 flex items-center justify-center">Packages</div>
                <div className="col-span-4 py-2 px-2 flex items-center justify-center">
                  DESCRIPTION (Said to Contain)
                </div>
                <div className="col-span-2 flex flex-col">
                  <div className="border-b border-slate-800 py-1">Weight</div>
                  <div className="grid grid-cols-2 divide-x divide-slate-800 flex-1">
                    <div className="py-1 text-[10px]">Actual</div>
                    <div className="py-1 text-[10px]">Charged</div>
                  </div>
                </div>
                <div className="col-span-1 py-2 px-1 flex items-center justify-center">Rate</div>
                <div className="col-span-2 py-2 px-1 flex items-center justify-center">T.B.B.</div>
                <div className="col-span-2 py-2 px-1 flex items-center justify-center">References</div>
              </div>

              {/* Table Body Row */}
              <div className="grid grid-cols-12 divide-x divide-slate-800 min-h-40 text-xs">
                {/* Packages */}
                <div className="col-span-1 p-2 text-center font-mono font-black text-sm text-indigo-950 flex items-start justify-center pt-4">
                  {r.packagesCount}
                </div>

                {/* Description */}
                <div className="col-span-4 p-3 font-serif italic font-bold text-lg text-indigo-950 flex flex-col justify-between">
                  <div>{r.description}</div>
                  <div className="text-[11px] font-sans not-italic font-semibold text-slate-600 pt-4 border-t border-dotted border-slate-400">
                    Driver: {r.driverName} • Delivery OTP Verified ✓
                  </div>
                </div>

                {/* Weight: Actual | Charged */}
                <div className="col-span-2 grid grid-cols-2 divide-x divide-slate-800 text-center font-mono font-bold text-sm text-indigo-950">
                  <div className="p-2 pt-4">{r.actualWeightMt} MT</div>
                  <div className="p-2 pt-4">{r.chargedWeightMt} MT</div>
                </div>

                {/* Rate */}
                <div className="col-span-1 p-2 pt-4 text-center font-serif italic font-black text-base text-indigo-950">
                  {r.rate}
                </div>

                {/* T.B.B. */}
                <div className="col-span-2 p-2 pt-4 text-center font-serif italic font-black text-base text-indigo-950">
                  <div>{r.billingType}</div>
                  <div className="text-xs font-mono not-italic text-slate-800 mt-1">
                    ₹{r.freightRs.toLocaleString('en-IN')}
                  </div>
                </div>

                {/* Right Reference Column (D.O. No, Challan No, Invoice No, State Sales Tax) */}
                <div className="col-span-2 p-2 space-y-2 text-[11px] bg-white/30">
                  <div>
                    <span className="font-bold block text-slate-700">D.O. No.</span>
                    <span className="font-mono font-bold text-slate-900">{r.doNumber || '—'}</span>
                  </div>
                  <div>
                    <span className="font-bold block text-slate-700">Challan No.</span>
                    <span className="font-mono font-bold text-slate-900">{r.challanNumber || '—'}</span>
                  </div>
                  <div>
                    <span className="font-bold block text-slate-700">Invoice No.</span>
                    <span className="font-mono font-bold text-slate-900">{r.invoiceNumber || '—'}</span>
                  </div>
                  <div>
                    <span className="font-bold block text-slate-700">State Sales Tax / E-Way</span>
                    <span className="font-mono font-bold text-slate-900">{r.stateSalesTaxNo || '—'}</span>
                  </div>
                  <div>
                    <span className="font-bold block text-slate-700">Date</span>
                    <span className="font-mono font-bold text-slate-900">{r.date}</span>
                  </div>
                </div>
              </div>

              {/* Lower Charges & Value Row (Matching bottom half of the Consignment Note) */}
              <div className="grid grid-cols-12 divide-x divide-slate-800 border-t-2 border-slate-800 text-xs">
                {/* Left 5 cols: VALUE Rs. & GST Notice */}
                <div className="col-span-5 p-3 flex flex-col justify-between">
                  <div className="flex items-baseline gap-2 border-b border-slate-700 pb-2">
                    <span className="font-black text-slate-900">VALUE Rs.</span>
                    <span className="font-mono font-black text-sm text-indigo-950">
                      {r.goodsValueRs ? `₹${r.goodsValueRs}` : 'As per Invoice'}
                    </span>
                  </div>
                  <div className="pt-3 text-[11px] font-bold text-slate-800">
                    GST Paid by Consignor / Consignee:{' '}
                    <span className="underline font-black text-indigo-950">{r.gstPaidBy}</span>
                  </div>
                </div>

                {/* Middle 5 cols: Hammali, Sur. Ch., St. Ch., Risk Ch., Tax, TOTAL */}
                <div className="col-span-5 divide-y divide-slate-800">
                  <div className="grid grid-cols-2 divide-x divide-slate-800 px-2 py-1">
                    <span className="font-bold">Basic Freight</span>
                    <span className="text-right font-mono font-bold">₹{r.freightRs.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="grid grid-cols-2 divide-x divide-slate-800 px-2 py-1">
                    <span className="font-bold">Hammali</span>
                    <span className="text-right font-mono font-bold">
                      {r.hammaliRs ? `₹${r.hammaliRs.toLocaleString('en-IN')}` : '—'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 divide-x divide-slate-800 px-2 py-1">
                    <span className="font-bold">Sur. Ch.</span>
                    <span className="text-right font-mono font-bold">
                      {r.surchargeRs ? `₹${r.surchargeRs.toLocaleString('en-IN')}` : '—'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 divide-x divide-slate-800 px-2 py-1">
                    <span className="font-bold">St. Ch.</span>
                    <span className="text-right font-mono font-bold">
                      {r.stChargeRs ? `₹${r.stChargeRs.toLocaleString('en-IN')}` : '—'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 divide-x divide-slate-800 px-2 py-1">
                    <span className="font-bold">Risk Ch.</span>
                    <span className="text-right font-mono font-bold">
                      {r.riskChargeRs ? `₹${r.riskChargeRs.toLocaleString('en-IN')}` : '—'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 divide-x divide-slate-800 px-2 py-1">
                    <span className="font-bold">Tax</span>
                    <span className="text-right font-mono font-bold">
                      {r.taxRs ? `₹${r.taxRs.toLocaleString('en-IN')}` : '—'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 divide-x divide-slate-800 px-2 py-1.5 bg-[#dceadd] font-black text-slate-950">
                    <span>TOTAL</span>
                    <span className="text-right font-mono text-sm text-emerald-900">
                      ₹{r.totalRs.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                {/* Right 2 cols: To be Billed (Bill No. & Date) */}
                <div className="col-span-2 p-2 flex flex-col justify-between bg-white/40 text-[11px]">
                  <div className="text-center font-black border-b border-slate-800 pb-1 uppercase">
                    To be Billed
                  </div>
                  <div className="space-y-2 my-auto py-2">
                    <div>
                      <span className="font-bold block text-slate-700">Bill No.</span>
                      <span className="font-mono font-black text-slate-900">{r.billNumber || '—'}</span>
                    </div>
                    <div>
                      <span className="font-bold block text-slate-700">Date</span>
                      <span className="font-mono font-bold text-slate-900">{r.billDate || r.date}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer: GST PAID BY Checkboxes & Sign. of Transport Operator */}
            <div className="pt-4 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 text-xs">
              <div className="border border-slate-800 p-2.5 bg-white/60 space-y-1">
                <div className="font-black text-[10px] uppercase border-b border-slate-700 pb-0.5 mb-1">
                  GST PAID BY
                </div>
                <div className="flex items-center gap-4 text-[11px] font-bold">
                  <label className="flex items-center gap-1">
                    <span>Consignee's</span>
                    <span className="w-4 h-4 border border-slate-800 inline-flex items-center justify-center bg-white font-black">
                      {r.gstPaidBy === 'Consignee' ? '✓' : ''}
                    </span>
                  </label>
                  <label className="flex items-center gap-1">
                    <span>Consignor</span>
                    <span className="w-4 h-4 border border-slate-800 inline-flex items-center justify-center bg-white font-black">
                      {r.gstPaidBy === 'Consignor' ? '✓' : ''}
                    </span>
                  </label>
                  <label className="flex items-center gap-1">
                    <span>Transporter</span>
                    <span className="w-4 h-4 border border-slate-800 inline-flex items-center justify-center bg-white font-black">
                      {r.gstPaidBy === 'Transporter' ? '✓' : ''}
                    </span>
                  </label>
                </div>
              </div>

              <div className="text-right">
                <p className="font-serif italic font-bold text-base text-indigo-950 border-b border-dotted border-slate-800 px-4 pb-0.5 inline-block">
                  {r.operatorSignature}
                </p>
                <p className="font-bold text-slate-900 text-xs mt-1">
                  Sign. of Transport Operator
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
