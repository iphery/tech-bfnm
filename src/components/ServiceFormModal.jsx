"use client";

import React, { useEffect, useState, useMemo, useRef } from "react";
import axios from "axios";
import CustomModal from "@/components/CustomModal";
import { FormInput, SearchDropdownInput } from "@/components/FormInput";
import SubmitButton from "@/components/SubmitButton";
import { GetUniqueId } from "@/utils/uniqid";
import { getLocalTimestamp } from "@/utils/dateformat";
import { NotifySuccess, NotifyError } from "@/utils/notify";
import {
  HiOutlineWrenchScrewdriver,
  HiOutlineTrash,
  HiOutlinePlus,
} from "react-icons/hi2";
import { HiOutlineSearch } from "react-icons/hi";

export default function ServiceFormModal({
  isOpen,
  editId = null,
  onClose,
  onSuccess,
}) {
  const [serviceDate, setServiceDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [inputData, setInputData] = useState([]);
  const [onloadSubmit, setOnloadSubmit] = useState(false);
  const submitLockRef = useRef(false);
  const [loadingData, setLoadingData] = useState(false);
  const [errors, setErrors] = useState({});

  // Reference lists
  const [pendingRequests, setPendingRequests] = useState([]);
  const [assetsList, setAssetsList] = useState([]);
  const [warehouseParts, setWarehouseParts] = useState([]);

  // Per-item allocation tab & search
  const [allocTabs, setAllocTabs] = useState({});
  const [allocSearches, setAllocSearches] = useState({});

  const createEmptyItem = (initialProps = {}) => ({
    index: initialProps.ids || GetUniqueId(),
    ids: initialProps.ids || null,
    item: initialProps.item || "",
    unit: initialProps.unit || "Pcs",
    quantity: initialProps.quantity ? String(initialProps.quantity) : "1",
    date: initialProps.date || new Date().toISOString().split("T")[0],
    remark: initialProps.remark || "",
    idRequest: initialProps.idRequest || "",
    idAsset: initialProps.idAsset || "",
    assetName: initialProps.assetName || "",
    idPart: initialProps.idPart || "",
    partName: initialProps.partName || "",
    amount: initialProps.amount || 0,
    budget_pos: initialProps.budget_pos || "",
    supplier: initialProps.supplier || "",
  });

  const addItem = () => {
    setInputData((prev) => [...prev, createEmptyItem()]);
  };

  const removeItem = (indexId) => {
    setInputData((prev) => prev.filter((item) => item.index !== indexId));
  };

  const updateItem = (indexId, field, value) => {
    setInputData((prev) =>
      prev.map((item) =>
        item.index === indexId ? { ...item, [field]: value } : item
      )
    );
  };

  const setAllocation = (indexId, type, data = {}) => {
    setInputData((prev) =>
      prev.map((item) => {
        if (item.index !== indexId) return item;
        if (type === "stock") {
          return {
            ...item,
            idPart: data.id_part || "",
            partName: data.description || "",
            idRequest: "",
            idAsset: "",
            assetName: "",
            item: item.item ? item.item : data.description || "",
            unit: item.unit === "Pcs" && data.unit ? data.unit : item.unit,
          };
        }
        if (type === "request") {
          return {
            ...item,
            idRequest: data.ID_Request || "",
            idAsset: "",
            assetName: "",
            idPart: "",
            partName: "",
          };
        }
        if (type === "asset") {
          return {
            ...item,
            idAsset: data.ID_Asset || data.id_asset || "",
            assetName: data.Description || data.description || "",
            idRequest: "",
            idPart: "",
            partName: "",
          };
        }
        return {
          ...item,
          idPart: "",
          partName: "",
          idRequest: "",
          idAsset: "",
          assetName: "",
        };
      })
    );
  };

  useEffect(() => {
    if (!isOpen) return;

    const fetchInitialData = async () => {
      setLoadingData(true);
      setErrors({});
      setAllocSearches({});
      setAllocTabs({});
      try {
        const stockRes = await axios.post("/api/stocklist", {});
        if (stockRes.status === 200) {
          setPendingRequests(stockRes.data?.pending || []);
          const rawAssets = stockRes.data?.asset || [];
          setAssetsList(
            rawAssets.map((a) => ({
              ID_Asset: a.ID_Asset || a.id_asset || "",
              Description: a.Description || a.description || "",
              Location: a.Location || a.location || "",
            }))
          );
          setWarehouseParts(stockRes.data?.response || []);
        }

        if (editId) {
          const detailRes = await axios.post("/api/getservicedetail", {
            idRegister: editId,
          });
          if (detailRes.status === 200) {
            const order = detailRes.data?.order?.[0] || {};
            const details = detailRes.data?.detail || [];

            if (order.date_issued) {
              setServiceDate(order.date_issued.split("T")[0]);
            }

            if (details.length > 0) {
              setInputData(
                details.map((d) =>
                  createEmptyItem({
                    ids: d.ids,
                    item: d.item,
                    unit: d.unit,
                    quantity: d.quantity,
                    date: d.required_date ? d.required_date.split("T")[0] : "",
                    remark: d.remark,
                    idRequest: d.id_request,
                    idAsset: d.id_asset,
                    assetName: d.asset_name,
                    idPart: d.id_part,
                    partName: d.part_name,
                    amount: d.amount,
                    budget_pos: d.budget_pos,
                    supplier: d.supplier,
                  })
                )
              );
            } else {
              setInputData([createEmptyItem()]);
            }
          }
        } else {
          setServiceDate(new Date().toISOString().split("T")[0]);
          setInputData([createEmptyItem()]);
        }
      } catch (err) {
        console.error(err);
        NotifyError("Gagal memuat data pendukung.");
      } finally {
        setLoadingData(false);
      }
    };

    fetchInitialData();
  }, [isOpen, editId]);

  const isFormIncomplete = useMemo(() => {
    if (!serviceDate || inputData.length === 0) return true;
    return inputData.some(
      (item) =>
        !item.item?.trim() ||
        !item.quantity ||
        Number(item.quantity) <= 0 ||
        !item.unit?.trim()
    );
  }, [serviceDate, inputData]);

  const handleSubmit = async () => {
    if (submitLockRef.current || onloadSubmit || isFormIncomplete) return;
    submitLockRef.current = true;

    let hasError = false;
    const newErrors = {};
    if (!serviceDate) {
      newErrors.serviceDate = true;
      hasError = true;
    }
    inputData.forEach((item) => {
      if (!item.item?.trim()) {
        newErrors[`item_${item.index}`] = true;
        hasError = true;
      }
      if (!item.quantity || Number(item.quantity) <= 0) {
        newErrors[`qty_${item.index}`] = true;
        hasError = true;
      }
      if (!item.unit?.trim()) {
        newErrors[`unit_${item.index}`] = true;
        hasError = true;
      }
    });
    setErrors(newErrors);
    if (hasError) {
      NotifyError("Mohon lengkapi seluruh field yang wajib diisi (*).");
      submitLockRef.current = false;
      return;
    }

    setOnloadSubmit(true);
    try {
      let uid = "SYSTEM";
      try {
        const user = localStorage.getItem("info");
        if (user) {
          const parsed = JSON.parse(user);
          uid = parsed[0]?.Uid || "SYSTEM";
        }
      } catch (e) {}

      if (editId) {
        const response = await axios.post("/api/updateservice", {
          idRegister: editId,
          date: serviceDate,
          list: inputData,
        });
        if (response.status === 200) {
          NotifySuccess(response.data?.response || "Form DPS berhasil diperbarui!");
          onClose?.();
          onSuccess?.();
        }
      } else {
        const response = await axios.post("/api/newservice", {
          date: serviceDate,
          list: inputData,
          uid,
          clientTime: getLocalTimestamp(),
        });
        if (response.status === 200) {
          NotifySuccess(
            response.data?.response || "Pengajuan Jasa Luar (DPS) berhasil dibuat!"
          );
          onClose?.();
          onSuccess?.();
        }
      }
    } catch (err) {
      console.error(err);
      NotifyError("Gagal menyimpan form DPS. Silakan coba lagi.");
    } finally {
      submitLockRef.current = false;
      setOnloadSubmit(false);
    }
  };

  return (
    <CustomModal
      isOpen={isOpen}
      onClose={onClose}
      closeDisabled={onloadSubmit}
      icon={<HiOutlineWrenchScrewdriver />}
      title={editId ? `Edit Order Service #${editId}` : "Tambah Order Service (DPS)"}
      subtitle="Pengajuan pekerjaan jasa luar, bubut, rewinding, atau perbaikan eksternal"
      maxWidth="max-w-3xl"
      footer={
        <SubmitButton
          label={editId ? "Simpan Perubahan DPS" : "Simpan Order Service"}
          loadingLabel="Menyimpan..."
          loading={onloadSubmit}
          disabled={isFormIncomplete || loadingData}
          onClick={handleSubmit}
        />
      }
    >
      {loadingData ? (
        <div className="space-y-3 py-4 animate-pulse">
          <div className="h-16 rounded-2xl bg-slate-100 dark:bg-meta-4/30" />
          <div className="h-44 rounded-2xl bg-slate-100 dark:bg-meta-4/30" />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="max-w-xs">
            <FormInput
              label="Tanggal Pengajuan"
              required
              type="date"
              value={serviceDate}
              error={errors.serviceDate}
              errorMessage="Wajib diisi"
              onChange={(val) => {
                setServiceDate(val);
                setErrors((prev) => ({ ...prev, serviceDate: false }));
              }}
            />
          </div>

          <div className="flex items-center justify-between border-t border-stroke pt-3 dark:border-strokedark">
            <h3 className="text-xs font-bold uppercase tracking-wider text-black dark:text-white">
              Rincian Pekerjaan / Jasa ({inputData.length}){" "}
              <span className="text-danger">*</span>
            </h3>
            <button
              type="button"
              onClick={addItem}
              className="inline-flex items-center gap-1 rounded-xl bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition hover:bg-primary/20"
            >
              <HiOutlinePlus className="text-sm" />
              <span>Tambah Item</span>
            </button>
          </div>

          <div className="space-y-3">
            {inputData.map((item, idx) => {
              const tab =
                allocTabs[item.index] ||
                (item.idPart
                  ? "stock"
                  : item.idRequest
                  ? "request"
                  : item.idAsset
                  ? "asset"
                  : "stock");
              const q = (allocSearches[item.index] || "").toLowerCase().trim();

              const searchItems =
                tab === "stock"
                  ? warehouseParts.filter(
                      (p) =>
                        (p.description || "").toLowerCase().includes(q) ||
                        (p.vendor_code || "").toLowerCase().includes(q)
                    )
                  : tab === "request"
                  ? pendingRequests.filter(
                      (r) =>
                        (r.ID_Request || "").toLowerCase().includes(q) ||
                        (r.Description || "").toLowerCase().includes(q) ||
                        (r.ID_Asset || "").toLowerCase().includes(q)
                    )
                  : assetsList.filter(
                      (a) =>
                        (a.ID_Asset || "").toLowerCase().includes(q) ||
                        (a.Description || "").toLowerCase().includes(q)
                    );

              return (
                <div
                  key={item.index}
                  className="space-y-3 rounded-2xl border border-stroke bg-slate-50/50 p-3.5 dark:border-strokedark dark:bg-meta-4/10"
                >
                  <div className="flex items-center justify-between border-b border-stroke/60 pb-2 dark:border-strokedark/60">
                    <span className="rounded-lg bg-slate-200/70 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-meta-4 dark:text-slate-200">
                      Item #{idx + 1}
                    </span>
                    {inputData.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItem(item.index)}
                        className="p-1 text-danger hover:opacity-75"
                        title="Hapus Item"
                      >
                        <HiOutlineTrash className="text-base" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                    <div className="sm:col-span-2">
                      <FormInput
                        label="Deskripsi Pekerjaan / Jasa"
                        required
                        placeholder="Contoh: Rewinding motor, Bubut shaft..."
                        value={item.item}
                        error={errors[`item_${item.index}`]}
                        errorMessage="Wajib diisi"
                        onChange={(val) => {
                          updateItem(item.index, "item", val);
                          setErrors((prev) => ({
                            ...prev,
                            [`item_${item.index}`]: false,
                          }));
                        }}
                      />
                    </div>

                    <FormInput
                      label="Jumlah"
                      required
                      type="number"
                      value={item.quantity}
                      error={errors[`qty_${item.index}`]}
                      errorMessage="Wajib > 0"
                      onChange={(val) => {
                        updateItem(item.index, "quantity", val);
                        setErrors((prev) => ({
                          ...prev,
                          [`qty_${item.index}`]: false,
                        }));
                      }}
                    />

                    <FormInput
                      label="Satuan"
                      required
                      placeholder="Pcs/Lot"
                      value={item.unit}
                      error={errors[`unit_${item.index}`]}
                      errorMessage="Wajib diisi"
                      onChange={(val) => {
                        updateItem(item.index, "unit", val);
                        setErrors((prev) => ({
                          ...prev,
                          [`unit_${item.index}`]: false,
                        }));
                      }}
                    />
                  </div>

                  {/* Alokasi / Target */}
                  <div className="space-y-2 rounded-xl border border-stroke bg-white p-3 dark:border-strokedark dark:bg-boxdark">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-black dark:text-white">
                        Target Alokasi (Opsional)
                      </span>
                      <div className="flex gap-1">
                        {[
                          { id: "stock", label: "Stok Part" },
                          { id: "request", label: "Tiket Kerusakan" },
                          { id: "asset", label: "Aset" },
                        ].map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() =>
                              setAllocTabs((prev) => ({
                                ...prev,
                                [item.index]: t.id,
                              }))
                            }
                            className={`rounded-lg px-2.5 py-1 text-[10px] font-semibold transition ${
                              tab === t.id
                                ? "bg-primary text-white"
                                : "bg-slate-100 text-body hover:bg-slate-200 dark:bg-meta-4 dark:text-bodydark"
                            }`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <SearchDropdownInput
                      value={allocSearches[item.index] || ""}
                      onChange={(val) =>
                        setAllocSearches((prev) => ({
                          ...prev,
                          [item.index]: val,
                        }))
                      }
                      items={searchItems}
                      placeholder={
                        tab === "stock"
                          ? "Cari part gudang..."
                          : tab === "request"
                          ? "Cari ID tiket kerusakan..."
                          : "Cari ID atau nama aset..."
                      }
                      icon={<HiOutlineSearch />}
                      onSelect={(selected) => {
                        setAllocation(item.index, tab, selected);
                        setAllocSearches((prev) => ({
                          ...prev,
                          [item.index]: "",
                        }));
                      }}
                      renderItem={(el) =>
                        tab === "stock" ? (
                          <div>
                            <span className="block font-semibold text-black group-hover:text-primary dark:text-white">
                              {el.description}
                            </span>
                            <span className="font-mono text-[10px] text-body dark:text-bodydark">
                              {el.vendor_code || el.id_part}
                            </span>
                          </div>
                        ) : tab === "request" ? (
                          <div>
                            <span className="font-mono font-bold text-primary mr-2">
                              #{el.ID_Request}
                            </span>
                            <span className="text-black dark:text-white">
                              {el.ID_Asset} - {el.Problem || el.Description || "-"}
                            </span>
                          </div>
                        ) : (
                          <div>
                            <span className="font-mono font-bold text-primary mr-2">
                              {el.ID_Asset}
                            </span>
                            <span className="text-black dark:text-white">
                              {el.Description}
                            </span>
                          </div>
                        )
                      }
                    />

                    {(item.idPart || item.idRequest || item.idAsset) && (
                      <div className="flex items-center justify-between text-[11px] font-semibold text-success">
                        <span className="truncate">
                          Terpilih:{" "}
                          {item.idPart
                            ? `Part: ${item.partName || item.idPart}`
                            : item.idRequest
                            ? `Tiket #${item.idRequest}`
                            : `Aset: ${item.idAsset} (${item.assetName || ""})`}
                        </span>
                        <button
                          type="button"
                          onClick={() => setAllocation(item.index, "clear")}
                          className="ml-2 shrink-0 text-[10px] text-danger hover:underline"
                        >
                          Hapus
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <FormInput
                      label="Target Selesai"
                      type="date"
                      value={item.date}
                      onChange={(val) => updateItem(item.index, "date", val)}
                    />
                    <FormInput
                      label="Catatan / Keterangan"
                      placeholder="Spesifikasi, ukuran, catatan tambahan..."
                      value={item.remark}
                      onChange={(val) => updateItem(item.index, "remark", val)}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </CustomModal>
  );
}
