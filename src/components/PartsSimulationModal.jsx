"use client";

import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";
import CustomModal from "@/components/CustomModal";
import { FormInput } from "@/components/FormInput";
import SubmitButton from "@/components/SubmitButton";
import { NotifySuccess, NotifyError } from "@/utils/notify";
import {
  HiOutlineCalculator,
  HiOutlineMagnifyingGlass,
  HiOutlineClipboardDocumentCheck,
  HiOutlineClock,
  HiOutlineCube,
  HiOutlineArrowPath,
  HiOutlineTrash,
  HiOutlinePlus,
  HiOutlinePencilSquare,
  HiOutlineArrowDownTray,
} from "react-icons/hi2";
import { BsBoxSeam, BsCartPlus } from "react-icons/bs";

export default function PartsSimulationModal({
  isOpen,
  onClose,
  onProceedToDPM,
}) {
  const [loading, setLoading] = useState(true);
  const [catalog, setCatalog] = useState([]);
  const [globalLeadTime, setGlobalLeadTime] = useState(14);

  // Simulation Parameters
  const [targetMonths, setTargetMonths] = useState(6);
  const [safetyBufferPct, setSafetyBufferPct] = useState(10);
  const [searchSelected, setSearchSelected] = useState("");
  const [selectedPartIds, setSelectedPartIds] = useState(new Set());
  const [customOverrides, setCustomOverrides] = useState({});

  // View mode inside same modal: 'simulation' | 'picker'
  const [viewMode, setViewMode] = useState("simulation");
  const [pickerSearch, setPickerSearch] = useState("");
  const [pickerFilter, setPickerFilter] = useState("all");
  const [pickerTempSelected, setPickerTempSelected] = useState(new Set());

  const fetchSimulationData = async () => {
    try {
      setLoading(true);
      const res = await axios.get("/api/partssimulation");
      if (res.status === 200 && res.data?.parts) {
        setCatalog(res.data.parts);
        if (res.data.global_avg_lead_time) {
          setGlobalLeadTime(res.data.global_avg_lead_time);
        }
      }
    } catch (err) {
      console.error("fetchSimulationData error:", err);
      NotifyError("Gagal memuat data suku cadang untuk simulasi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && catalog.length === 0) {
      fetchSimulationData();
    }
  }, [isOpen]);

  const enrichedCatalog = useMemo(() => {
    return catalog.map((item) => {
      const partId = String(item.id_part).trim();
      const override = customOverrides[partId] || {};

      const effectiveMonthlyRate =
        override.monthly_rate !== undefined
          ? Math.max(0, Number(override.monthly_rate))
          : Number(item.monthly_rate || 0);

      const effectiveLeadTime =
        override.lead_time_days !== undefined
          ? Math.max(1, Number(override.lead_time_days))
          : Math.max(1, Number(item.lead_time_days || globalLeadTime || 14));

      const periodDemand = Math.round(effectiveMonthlyRate * targetMonths);
      const leadTimeDemand = Math.round(
        (effectiveMonthlyRate / 30) * effectiveLeadTime
      );
      const safetyBuffer = Math.round(
        (periodDemand + leadTimeDemand) * (safetyBufferPct / 100)
      );
      const grossDemand = periodDemand + leadTimeDemand + safetyBuffer;
      const availableStock = Number(item.available_stock || 0);
      const onOrderQty = Number(item.on_order_qty || 0);
      const netOrderQty = Math.max(
        0,
        Math.ceil(grossDemand - availableStock - onOrderQty)
      );
      const unitPrice = Number(item.unit_price || 0);
      const totalEstimatedCost = netOrderQty * unitPrice;

      return {
        ...item,
        effective_monthly_rate: effectiveMonthlyRate,
        effective_lead_time: effectiveLeadTime,
        period_demand: periodDemand,
        lead_time_demand: leadTimeDemand,
        safety_buffer: safetyBuffer,
        gross_demand: grossDemand,
        net_order_qty: netOrderQty,
        total_estimated_cost: totalEstimatedCost,
      };
    });
  }, [catalog, customOverrides, targetMonths, safetyBufferPct, globalLeadTime]);

  const selectedItems = useMemo(() => {
    let list = enrichedCatalog.filter((p) =>
      selectedPartIds.has(String(p.id_part).trim())
    );
    if (searchSelected.trim()) {
      const q = searchSelected.toLowerCase();
      list = list.filter(
        (p) =>
          (p.description || "").toLowerCase().includes(q) ||
          (p.vendor_code || "").toLowerCase().includes(q) ||
          (p.id_part || "").toLowerCase().includes(q)
      );
    }
    return list;
  }, [enrichedCatalog, selectedPartIds, searchSelected]);

  const summary = useMemo(() => {
    const count = selectedItems.length;
    const totalOrderQty = selectedItems.reduce(
      (acc, it) => acc + it.net_order_qty,
      0
    );
    const totalCost = selectedItems.reduce(
      (acc, it) => acc + it.total_estimated_cost,
      0
    );
    const avgLT =
      count > 0
        ? Math.round(
            selectedItems.reduce((acc, it) => acc + it.effective_lead_time, 0) /
              count
          )
        : 0;
    return {
      selected_count: count,
      total_order_qty: totalOrderQty,
      total_cost: totalCost,
      avg_lead_time: avgLT,
    };
  }, [selectedItems]);

  const pickerCatalog = useMemo(() => {
    let list = enrichedCatalog;
    if (pickerFilter === "low_stock") {
      list = list.filter((p) => p.available_stock <= 0 || p.net_order_qty > 0);
    } else if (pickerFilter === "active_usage") {
      list = list.filter((p) => p.effective_monthly_rate > 0);
    }
    if (pickerSearch.trim()) {
      const q = pickerSearch.toLowerCase();
      list = list.filter(
        (p) =>
          (p.description || "").toLowerCase().includes(q) ||
          (p.vendor_code || "").toLowerCase().includes(q) ||
          (p.id_part || "").toLowerCase().includes(q) ||
          (p.location || "").toLowerCase().includes(q)
      );
    }
    return list;
  }, [enrichedCatalog, pickerFilter, pickerSearch]);

  const handleOpenAddModal = () => {
    setPickerTempSelected(new Set(selectedPartIds));
    setPickerSearch("");
    setPickerFilter("all");
    setViewMode("picker");
  };

  const togglePickerItem = (idPart) => {
    setPickerTempSelected((prev) => {
      const next = new Set(prev);
      if (next.has(idPart)) next.delete(idPart);
      else next.add(idPart);
      return next;
    });
  };

  const handleConfirmAddProducts = () => {
    setSelectedPartIds(new Set(pickerTempSelected));
    setViewMode("simulation");
    NotifySuccess(
      `Berhasil memuat ${pickerTempSelected.size} suku cadang ke simulasi.`
    );
  };

  const handleUpdateOverride = (idPart, field, val) => {
    const partId = String(idPart).trim();
    const num = parseFloat(val);
    if (isNaN(num)) return;
    setCustomOverrides((prev) => ({
      ...prev,
      [partId]: { ...(prev[partId] || {}), [field]: num },
    }));
  };

  const handleCopySummary = () => {
    if (selectedItems.length === 0) return;
    let text = `*SIMULASI KEBUTUHAN PENGADAAN SUKU CADANG*\n`;
    text += `Target: ${targetMonths} Bulan | Buffer: ${safetyBufferPct}%\n`;
    text += `Total Produk: ${selectedItems.length} | Total Order: ${summary.total_order_qty} unit\n`;
    text += `Est. Anggaran: Rp ${summary.total_cost.toLocaleString("id-ID")}\n\n`;
    selectedItems.forEach((item, idx) => {
      text += `${idx + 1}. *${item.description}* -> Order: *${item.net_order_qty} ${item.unit}*\n`;
    });
    navigator.clipboard.writeText(text);
    NotifySuccess("Rangkuman kebutuhan disalin ke clipboard!");
  };

  const handleExportCSV = () => {
    if (selectedItems.length === 0) return;

    const headers = [
      "No",
      "ID Part",
      "Kode Vendor",
      "Deskripsi",
      "Lokasi Rak",
      "Satuan",
      "Stok Gudang",
      "Sedang Dipesan (PO)",
      "Pemakaian/Bln",
      "Lead Time (Hari)",
      `Kebutuhan (${targetMonths} Bln)`,
      "Cadangan LT",
      "Buffer (%)",
      "Rekomendasi Order",
      "Harga Satuan",
      "Estimasi Biaya",
    ];

    const escapeCsv = (val) => {
      const s = String(val ?? "").replace(/"/g, '""');
      return `"${s}"`;
    };

    const rows = selectedItems.map((item, idx) => [
      idx + 1,
      item.id_part,
      item.vendor_code || "",
      item.description || "",
      item.location || "",
      item.unit || "pcs",
      item.available_stock,
      item.on_order_qty,
      item.effective_monthly_rate,
      item.effective_lead_time,
      item.period_demand,
      item.lead_time_demand,
      safetyBufferPct,
      item.net_order_qty,
      item.unit_price || 0,
      item.total_estimated_cost || 0,
    ]);

    const csvContent =
      "\uFEFF" +
      [headers.map(escapeCsv).join(","), ...rows.map((r) => r.map(escapeCsv).join(","))].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `simulasi-pengadaan-${targetMonths}bln-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    NotifySuccess("File CSV berhasil diunduh!");
  };

  const handleProceed = () => {
    const itemsToOrder = selectedItems.filter((p) => p.net_order_qty > 0);
    if (itemsToOrder.length === 0) {
      NotifyError("Tidak ada produk dengan rekomendasi order > 0.");
      return;
    }
    const payload = itemsToOrder.map((item) => ({
      id_part: item.id_part,
      description: item.description,
      quantity: item.net_order_qty,
      unit: item.unit || "pcs",
      stock: "Stock",
      id_service: "",
      note: `Simulasi kebutuhan ${targetMonths} bulan (LT: ${item.effective_lead_time} hr)`,
    }));
    onProceedToDPM?.(payload);
  };

  const orderableCount = selectedItems.filter((p) => p.net_order_qty > 0).length;

  return (
    <CustomModal
      isOpen={isOpen}
      onClose={() => {
        setViewMode("simulation");
        onClose?.();
      }}
      icon={viewMode === "picker" ? <HiOutlineCube /> : <HiOutlineCalculator />}
      title={
        viewMode === "picker"
          ? "Pilih Suku Cadang untuk Simulasi"
          : "Simulasi Kebutuhan Pengadaan"
      }
      subtitle={
        viewMode === "picker"
          ? "Centang produk yang ingin dimasukkan ke perhitungan simulasi"
          : "Hitung kuantitas order optimal sesuai konsumsi riil, stok gudang, dan lead time"
      }
      maxWidth="max-w-6xl"
      footer={
        viewMode === "picker" ? (
          <div className="flex items-center justify-end gap-2">
            <SubmitButton
              label="Kembali"
              variant="secondary"
              onClick={() => setViewMode("simulation")}
            />
            <SubmitButton
              label={`Tambahkan (${pickerTempSelected.size} Part)`}
              onClick={handleConfirmAddProducts}
            />
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={fetchSimulationData}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stroke bg-white px-3.5 py-2 text-xs font-semibold text-black transition hover:bg-gray-100 dark:border-strokedark dark:bg-boxdark dark:text-white"
            >
              <HiOutlineArrowPath className={loading ? "animate-spin" : ""} />
              <span>Refresh</span>
            </button>
            {selectedItems.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stroke bg-white px-3.5 py-2 text-xs font-semibold text-black transition hover:bg-gray-100 dark:border-strokedark dark:bg-boxdark dark:text-white"
                >
                  <HiOutlineClipboardDocumentCheck className="text-primary" />
                  <span>Salin Ringkasan</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stroke bg-white px-3.5 py-2 text-xs font-semibold text-black transition hover:bg-gray-100 dark:border-strokedark dark:bg-boxdark dark:text-white"
                >
                  <HiOutlineArrowDownTray className="text-success" />
                  <span>Export CSV</span>
                </button>
              </>
            )}
            <SubmitButton
              label={`Buat Pengadaan (${orderableCount} Part)`}
              icon={<BsCartPlus />}
              disabled={orderableCount === 0}
              onClick={handleProceed}
            />
          </div>
        )
      }
    >
      {viewMode === "picker" ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-[220px] flex-1">
              <FormInput
                value={pickerSearch}
                onChange={setPickerSearch}
                placeholder="Cari nama part, kode vendor, lokasi..."
                icon={<HiOutlineMagnifyingGlass />}
              />
            </div>
            <div className="flex gap-1.5 text-xs">
              {[
                { id: "all", label: `Semua (${catalog.length})` },
                { id: "low_stock", label: "Stok Menipis" },
                { id: "active_usage", label: "Pemakaian Rutin" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setPickerFilter(f.id)}
                  className={`rounded-xl px-3 py-2 font-semibold transition ${
                    pickerFilter === f.id
                      ? "bg-primary text-white"
                      : "bg-slate-100 text-body hover:bg-slate-200 dark:bg-meta-4 dark:text-bodydark"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-[55vh] overflow-y-auto rounded-xl border border-stroke dark:border-strokedark">
            <table className="w-full table-auto text-left text-xs">
              <thead className="sticky top-0 bg-slate-100 dark:bg-boxdark-2">
                <tr className="border-b border-stroke text-body dark:border-strokedark">
                  <th className="w-10 px-3 py-2 text-center">
                    <input
                      type="checkbox"
                      checked={
                        pickerCatalog.length > 0 &&
                        pickerCatalog.every((p) =>
                          pickerTempSelected.has(String(p.id_part).trim())
                        )
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setPickerTempSelected((prev) => {
                            const next = new Set(prev);
                            pickerCatalog.forEach((p) =>
                              next.add(String(p.id_part).trim())
                            );
                            return next;
                          });
                        } else {
                          setPickerTempSelected((prev) => {
                            const next = new Set(prev);
                            pickerCatalog.forEach((p) =>
                              next.delete(String(p.id_part).trim())
                            );
                            return next;
                          });
                        }
                      }}
                      className="h-4 w-4 cursor-pointer rounded border-stroke text-primary"
                    />
                  </th>
                  <th className="px-3 py-2 font-semibold">Suku Cadang & Kode</th>
                  <th className="px-3 py-2 text-center font-semibold">Stok</th>
                  <th className="px-3 py-2 text-center font-semibold">Pakai/Bln</th>
                  <th className="px-3 py-2 text-right font-semibold">Harga</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stroke dark:divide-strokedark">
                {pickerCatalog.map((item) => {
                  const partId = String(item.id_part).trim();
                  const isChecked = pickerTempSelected.has(partId);
                  return (
                    <tr
                      key={item.id_part}
                      onClick={() => togglePickerItem(partId)}
                      className={`cursor-pointer transition-colors ${
                        isChecked
                          ? "bg-primary/5 dark:bg-primary/10"
                          : "hover:bg-slate-50 dark:hover:bg-meta-4/10"
                      }`}
                    >
                      <td
                        className="px-3 py-2 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => togglePickerItem(partId)}
                          className="h-4 w-4 cursor-pointer rounded border-stroke text-primary"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <span className="block font-semibold text-black dark:text-white">
                          {item.description}
                        </span>
                        <span className="font-mono text-[10px] text-body dark:text-bodydark">
                          {item.vendor_code || item.id_part} • Rak: {item.location || "-"}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-center font-mono font-bold">
                        {item.available_stock} {item.unit}
                      </td>
                      <td className="px-3 py-2 text-center font-mono">
                        {item.monthly_rate > 0 ? `${item.monthly_rate}` : "-"}
                      </td>
                      <td className="px-3 py-2 text-right font-mono">
                        {item.unit_price > 0
                          ? `Rp ${item.unit_price.toLocaleString("id-ID")}`
                          : "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : loading ? (
          <div className="space-y-4 py-6 animate-pulse">
            <div className="h-24 rounded-2xl bg-slate-100 dark:bg-meta-4/30" />
            <div className="h-48 rounded-2xl bg-slate-100 dark:bg-meta-4/30" />
          </div>
        ) : (
          <div className="space-y-4">
            {/* Control Bar */}
            <div className="grid grid-cols-1 gap-4 rounded-2xl border border-stroke bg-slate-50/60 p-4 dark:border-strokedark dark:bg-meta-4/10 lg:grid-cols-12">
              <div className="space-y-1.5 lg:col-span-5">
                <label className="block text-xs font-bold text-black dark:text-white">
                  Target Kebutuhan (Bulan)
                </label>
                <div className="flex items-center gap-2">
                  <div className="w-24">
                    <FormInput
                      type="number"
                      value={targetMonths}
                      onChange={(val) =>
                        setTargetMonths(Math.max(1, parseInt(val) || 1))
                      }
                    />
                  </div>
                  <div className="flex gap-1">
                    {[1, 3, 6, 12].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setTargetMonths(m)}
                        className={`rounded-xl px-2.5 py-2 text-xs font-bold transition ${
                          targetMonths === m
                            ? "bg-primary text-white shadow-sm"
                            : "bg-white text-body border border-stroke hover:bg-gray-100 dark:border-strokedark dark:bg-boxdark dark:text-bodydark"
                        }`}
                      >
                        {m} Bln
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 lg:col-span-4">
                <label className="block text-xs font-bold text-black dark:text-white">
                  Safety Buffer
                </label>
                <div className="flex gap-1.5">
                  {[
                    { val: 0, label: "0% Normal" },
                    { val: 10, label: "10% Standar" },
                    { val: 20, label: "20% Aman" },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setSafetyBufferPct(opt.val)}
                      className={`flex-1 rounded-xl px-2 py-2 text-xs font-bold transition ${
                        safetyBufferPct === opt.val
                          ? "bg-meta-3 text-white shadow-sm"
                          : "bg-white text-body border border-stroke hover:bg-gray-100 dark:border-strokedark dark:bg-boxdark dark:text-bodydark"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-end justify-end lg:col-span-3">
                <SubmitButton
                  label="Pilih Produk"
                  icon={<HiOutlinePlus />}
                  onClick={handleOpenAddModal}
                />
              </div>
            </div>

            {/* KPI Summary */}
            {selectedItems.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-stroke p-3 dark:border-strokedark">
                  <span className="block text-[10px] font-semibold uppercase text-body dark:text-bodydark">
                    Produk
                  </span>
                  <span className="font-mono text-lg font-bold text-black dark:text-white">
                    {summary.selected_count} item
                  </span>
                </div>
                <div className="rounded-xl border border-stroke p-3 dark:border-strokedark">
                  <span className="block text-[10px] font-semibold uppercase text-body dark:text-bodydark">
                    Total Order
                  </span>
                  <span className="font-mono text-lg font-bold text-primary">
                    +{summary.total_order_qty.toLocaleString("id-ID")} unit
                  </span>
                </div>
                <div className="rounded-xl border border-stroke p-3 dark:border-strokedark">
                  <span className="block text-[10px] font-semibold uppercase text-body dark:text-bodydark">
                    Est. Anggaran
                  </span>
                  <span className="font-mono text-lg font-bold text-meta-3">
                    Rp {summary.total_cost.toLocaleString("id-ID")}
                  </span>
                </div>
                <div className="rounded-xl border border-stroke p-3 dark:border-strokedark">
                  <span className="block text-[10px] font-semibold uppercase text-body dark:text-bodydark">
                    Rata-rata Lead Time
                  </span>
                  <span className="font-mono text-lg font-bold text-warning">
                    ~{summary.avg_lead_time || globalLeadTime} hari
                  </span>
                </div>
              </div>
            )}

            {/* Table or Empty */}
            {selectedItems.length === 0 ? (
              <div className="space-y-3 rounded-2xl border-2 border-dashed border-stroke p-10 text-center dark:border-strokedark">
                <BsBoxSeam className="mx-auto text-3xl text-primary opacity-60" />
                <p className="text-xs text-body dark:text-bodydark">
                  Belum ada suku cadang dalam simulasi. Klik{" "}
                  <strong>Pilih Produk</strong> untuk mulai menghitung kebutuhan.
                </p>
                <SubmitButton
                  label="Pilih Produk ke Simulasi"
                  icon={<HiOutlinePlus />}
                  onClick={handleOpenAddModal}
                />
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="w-64">
                    <FormInput
                      value={searchSelected}
                      onChange={setSearchSelected}
                      placeholder="Saring suku cadang terpilih..."
                      icon={<HiOutlineMagnifyingGlass />}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    {Object.keys(customOverrides).length > 0 && (
                      <button
                        type="button"
                        onClick={() => setCustomOverrides({})}
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        Reset Manual ({Object.keys(customOverrides).length})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPartIds(new Set());
                        setCustomOverrides({});
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-danger/30 bg-danger/10 px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger/20"
                    >
                      <HiOutlineTrash />
                      <span>Kosongkan</span>
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-stroke dark:border-strokedark">
                  <table className="w-full table-auto text-left text-xs">
                    <thead className="bg-slate-100 dark:bg-boxdark-2">
                      <tr className="border-b border-stroke text-body dark:border-strokedark dark:text-bodydark">
                        <th className="px-3 py-2.5 text-center font-semibold">No</th>
                        <th className="px-3 py-2.5 font-semibold">Suku Cadang</th>
                        <th className="px-3 py-2.5 text-center font-semibold">Stok</th>
                        <th className="px-3 py-2.5 text-center font-semibold">PO</th>
                        <th className="px-3 py-2.5 text-center font-semibold">
                          <span className="inline-flex items-center gap-1">
                            Pakai/Bln <HiOutlinePencilSquare className="text-primary" />
                          </span>
                        </th>
                        <th className="px-3 py-2.5 text-center font-semibold">
                          <span className="inline-flex items-center gap-1">
                            Lead Time <HiOutlineClock className="text-warning" />
                          </span>
                        </th>
                        <th className="bg-primary/10 px-3 py-2.5 text-center font-bold text-primary">
                          Rekomendasi Order
                        </th>
                        <th className="px-3 py-2.5 text-right font-semibold">Est. Biaya</th>
                        <th className="px-3 py-2.5 text-center font-semibold">Hapus</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stroke dark:divide-strokedark">
                      {selectedItems.map((item, idx) => (
                        <tr key={item.id_part} className="hover:bg-slate-50/60 dark:hover:bg-meta-4/10">
                          <td className="px-3 py-2.5 text-center font-mono text-body">
                            {idx + 1}
                          </td>
                          <td className="px-3 py-2.5">
                            <span className="block font-semibold text-black dark:text-white">
                              {item.description}
                            </span>
                            <span className="font-mono text-[10px] text-body dark:text-bodydark">
                              {item.vendor_code || item.id_part} • Rak: {item.location || "-"}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-center font-mono font-bold">
                            {item.available_stock} {item.unit}
                          </td>
                          <td className="px-3 py-2.5 text-center font-mono text-meta-5">
                            {item.on_order_qty > 0 ? `+${item.on_order_qty}` : "-"}
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <input
                              type="number"
                              min="0"
                              step="0.5"
                              value={item.effective_monthly_rate}
                              onChange={(e) =>
                                handleUpdateOverride(
                                  item.id_part,
                                  "monthly_rate",
                                  e.target.value
                                )
                              }
                              className="w-16 rounded-lg border border-stroke bg-white px-1.5 py-1 text-center font-mono text-xs font-bold text-black outline-none focus:border-primary dark:border-strokedark dark:bg-form-input dark:text-white"
                            />
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <input
                              type="number"
                              min="1"
                              max="120"
                              value={item.effective_lead_time}
                              onChange={(e) =>
                                handleUpdateOverride(
                                  item.id_part,
                                  "lead_time_days",
                                  e.target.value
                                )
                              }
                              className="w-14 rounded-lg border border-stroke bg-white px-1.5 py-1 text-center font-mono text-xs font-bold text-black outline-none focus:border-primary dark:border-strokedark dark:bg-form-input dark:text-white"
                            />
                          </td>
                          <td className="bg-primary/5 px-3 py-2.5 text-center dark:bg-primary/10">
                            {item.net_order_qty > 0 ? (
                              <span className="inline-block rounded-lg bg-primary px-2.5 py-1 font-mono text-xs font-bold text-white">
                                +{item.net_order_qty} {item.unit}
                              </span>
                            ) : (
                              <span className="inline-block rounded-lg bg-success/15 px-2 py-0.5 text-[11px] font-bold text-success">
                                Cukup (0)
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono font-bold text-meta-3">
                            Rp {item.total_estimated_cost.toLocaleString("id-ID")}
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedPartIds((prev) => {
                                  const next = new Set(prev);
                                  next.delete(item.id_part);
                                  return next;
                                })
                              }
                              className="p-1 text-danger hover:opacity-75"
                            >
                              <HiOutlineTrash />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </CustomModal>
  );
}
