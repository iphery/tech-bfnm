"use client";

import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import CustomModal from "@/components/CustomModal";
import {
  FormInput,
  FormSelect,
  SearchDropdownInput,
} from "@/components/FormInput";
import SubmitButton from "@/components/SubmitButton";
import { NotifyError, NotifySuccess } from "@/utils/notify";
import { getLocalTimestamp } from "@/utils/dateformat";
import { HiOutlineSearch, HiOutlineTrash } from "react-icons/hi";
import { HiOutlineArrowDownTray } from "react-icons/hi2";
import { IoWarningSharp } from "react-icons/io5";

export default function StockInModal({ isOpen, onClose, onSuccess, initialItems = [] }) {
  const [detailData, setDetailData] = useState([]);
  const [pendingService, setPendingService] = useState([]);
  const [loadingData, setLoadingData] = useState(false);

  // General Order Fields
  const [inputDate, setInputDate] = useState(
    new Date().toISOString().substring(0, 10),
  );
  const [inputDateError, setInputDateError] = useState(false);
  const [inputDPM, setInputDPM] = useState("");
  const [inputDPMError, setInputDPMError] = useState(false);

  // Tab: Stock vs Non-Stock
  const [activeTab, setActiveTab] = useState("stock");

  // Stock item inputs
  const [keyword, setKeyword] = useState("");
  const [filteredList, setFilteredList] = useState([]);
  const [searchNotFound, setSearchNotFound] = useState(false);
  const [tempItem, setTempItem] = useState("");
  const [tempIdPart, setTempIdPart] = useState("");
  const [tempQuantity, setTempQuantity] = useState("");
  const [tempUnit, setTempUnit] = useState("");

  // Non-stock inputs
  const [nonStockDescription, setNonStockDescription] = useState("");
  const [nonStockDescriptionError, setNonStockDescriptionError] =
    useState(false);
  const [nonStockQuantity, setNonStockQuantity] = useState("");
  const [nonStockQuantityError, setNonStockQuantityError] = useState(false);
  const [nonStockUnit, setNonStockUnit] = useState("pcs");
  const [nonStockUnitError, setNonStockUnitError] = useState(false);
  const [nonStockIdService, setNonStockIdService] = useState("");
  const [inputNote, setInputNote] = useState("");

  const [listOrder, setListOrder] = useState([]);
  const [loadingSubmit, setLoadingSubmit] = useState(false);
  const submitLockRef = useRef(false);
  const [emptyListAlert, setEmptyListAlert] = useState(false);

  const focusKeyword = useRef(null);
  const focusTempQuantity = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    if (Array.isArray(initialItems) && initialItems.length > 0) {
      setListOrder(initialItems);
      setEmptyListAlert(false);
    }

    const fetchParts = async () => {
      setLoadingData(true);
      try {
        const response = await axios.post("/api/stocklist");
        if (response.status === 200) {
          setDetailData(response.data.response || []);
          setPendingService(response.data.pending || []);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingData(false);
      }
    };

    fetchParts();
  }, [isOpen]);

  useEffect(() => {
    if (!keyword.trim()) {
      setFilteredList([]);
      setSearchNotFound(false);
      return;
    }
    const q = keyword.toLowerCase();
    const filtered = detailData.filter((item) => {
      const desc = (item.description || "").toLowerCase();
      const code = (item.vendor_code || "").toLowerCase();
      const rem = (item.remark || "").toLowerCase();
      return desc.includes(q) || code.includes(q) || rem.includes(q);
    });
    setFilteredList(filtered);
    setSearchNotFound(filtered.length === 0);
  }, [keyword, detailData]);

  const resetForm = () => {
    setInputDate(new Date().toISOString().substring(0, 10));
    setInputDPM("");
    setKeyword("");
    setTempItem("");
    setTempIdPart("");
    setTempQuantity("");
    setTempUnit("");
    setNonStockDescription("");
    setNonStockQuantity("");
    setNonStockUnit("pcs");
    setNonStockIdService("");
    setInputNote("");
    setListOrder([]);
    setInputDateError(false);
    setInputDPMError(false);
    setEmptyListAlert(false);
  };

  const addStockItem = () => {
    if (!tempIdPart) {
      NotifyError("Pilih suku cadang katalog terlebih dahulu");
      return;
    }
    const qty = parseInt(tempQuantity);
    if (isNaN(qty) || qty <= 0) {
      NotifyError("Masukkan jumlah yang valid");
      return;
    }

    const newList = [...listOrder];
    const findIndex = newList.findIndex(
      (v) => v.id_part === tempIdPart && v.stock === "Stock",
    );

    if (findIndex !== -1) {
      newList[findIndex].quantity = parseInt(newList[findIndex].quantity) + qty;
    } else {
      newList.push({
        id_part: tempIdPart,
        description: tempItem,
        quantity: qty,
        unit: tempUnit || "pcs",
        stock: "Stock",
        id_service: "",
        note: "",
      });
      setEmptyListAlert(false);
    }

    setListOrder(newList);
    setTempItem("");
    setTempIdPart("");
    setTempQuantity("");
    setTempUnit("");
    setKeyword("");
    if (focusKeyword.current) focusKeyword.current.focus();
  };

  const addNonStockItem = () => {
    let hasErr = false;
    if (!nonStockDescription.trim()) {
      setNonStockDescriptionError(true);
      hasErr = true;
    }
    const qty = parseInt(nonStockQuantity);
    if (isNaN(qty) || qty <= 0) {
      setNonStockQuantityError(true);
      hasErr = true;
    }
    if (!nonStockUnit.trim()) {
      setNonStockUnitError(true);
      hasErr = true;
    }
    if (hasErr) {
      submitLockRef.current = false;
      return;
    }

    setListOrder((prev) => [
      ...prev,
      {
        id_part: "",
        description: nonStockDescription,
        quantity: qty,
        unit: nonStockUnit,
        stock: "Non Stock",
        id_service: nonStockIdService,
        note: inputNote,
      },
    ]);

    setEmptyListAlert(false);
    setNonStockDescription("");
    setNonStockQuantity("");
    setNonStockUnit("pcs");
    setNonStockIdService("");
    setInputNote("");
    NotifySuccess("Item Non-Stock ditambahkan ke daftar");
  };

  const removeOrderItem = (index) => {
    setListOrder((prev) => prev.filter((_, idx) => idx !== index));
  };

  const isFormIncomplete =
    !inputDate || !inputDPM.trim() || listOrder.length === 0;

  const save_item = async () => {
    if (submitLockRef.current || loadingSubmit || isFormIncomplete) return;
    submitLockRef.current = true;

    let hasErr = false;
    if (!inputDate) {
      setInputDateError(true);
      hasErr = true;
    }
    if (!inputDPM.trim()) {
      setInputDPMError(true);
      hasErr = true;
    }
    if (listOrder.length === 0) {
      setEmptyListAlert(true);
      hasErr = true;
    }
    if (hasErr) {
      submitLockRef.current = false;
      return;
    }

    setLoadingSubmit(true);
    try {
      const user = localStorage.getItem("info");
      const parseUser = user ? JSON.parse(user) : [{}];

      const res = await axios.post("/api/transorder", {
        date: inputDate,
        dpm: inputDPM,
        order: listOrder,
        uid: parseUser[0]?.Uid || "",
        clientTime: getLocalTimestamp(),
      });

      if (res.status === 200) {
        NotifySuccess(
          res.data.response || "Order pengadaan suku cadang berhasil disimpan",
        );
        resetForm();
        onClose?.();
        onSuccess?.();
      }
    } catch (e) {
      NotifyError("Gagal menyimpan order pengadaan");
    } finally {
      submitLockRef.current = false;
      setLoadingSubmit(false);
    }
  };

  return (
    <CustomModal
      isOpen={isOpen}
      onClose={onClose}
      closeDisabled={loadingSubmit}
      icon={<HiOutlineArrowDownTray />}
      title="Stock In"
      subtitle="Buat pengajuan pengadaan suku cadang stok maupun non-stok"
      maxWidth="max-w-2xl"
      footer={
        <SubmitButton
          label="Submit"
          loadingLabel="Menyimpan..."
          loading={loadingSubmit}
          disabled={isFormIncomplete}
          onClick={save_item}
        />
      }
    >
      <div className="space-y-4">
        {/* Header Fields */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormInput
            label="Tanggal Pengajuan"
            required
            type="date"
            value={inputDate}
            error={inputDateError}
            errorMessage="Tanggal wajib diisi"
            onChange={(val) => {
              setInputDate(val);
              setInputDateError(false);
            }}
          />

          <FormInput
            label="Nomor DPM / Referensi"
            required
            type="text"
            placeholder="Contoh: DPM-2024-001"
            value={inputDPM}
            error={inputDPMError}
            errorMessage="Nomor DPM wajib diisi"
            onChange={(val) => {
              setInputDPM(val);
              setInputDPMError(false);
            }}
          />
        </div>

        {/* Item Selector Tabs */}
        <div className="rounded-2xl border border-stroke p-3.5 dark:border-strokedark">
          <div className="flex gap-2 border-b border-stroke pb-2.5 dark:border-strokedark">
            <button
              type="button"
              onClick={() => setActiveTab("stock")}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all ${
                activeTab === "stock"
                  ? "bg-primary text-white shadow-sm"
                  : "bg-gray-100 hover:bg-gray-200 text-body dark:bg-meta-4 dark:text-bodydark"
              }`}
            >
              Katalog Stock
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("nonstock")}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all ${
                activeTab === "nonstock"
                  ? "bg-primary text-white shadow-sm"
                  : "bg-gray-100 hover:bg-gray-200 text-body dark:bg-meta-4 dark:text-bodydark"
              }`}
            >
              Non-Stock / Khusus
            </button>
          </div>

          {activeTab === "stock" ? (
            <div className="space-y-3 pt-3">
              <SearchDropdownInput
                label={`Cari Part Katalog ${loadingData ? "(memuat...)" : ""}`}
                value={keyword}
                inputRef={focusKeyword}
                onChange={(val) => setKeyword(val)}
                items={filteredList}
                emptyText="Part tidak ditemukan"
                placeholder="Ketik nama part, kode vendor, atau catatan..."
                icon={<HiOutlineSearch />}
                onSelect={(item) => {
                  setTempIdPart(item.id_part);
                  setTempItem(item.description);
                  setTempUnit(item.unit || "pcs");
                  setKeyword("");
                  if (focusTempQuantity.current) {
                    focusTempQuantity.current.focus();
                  }
                }}
                renderItem={(item) => (
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="block font-semibold text-black group-hover:text-primary dark:text-white dark:group-hover:text-primary">
                        {item.description}
                      </span>
                      <span className="font-mono text-[10px] text-body dark:text-bodydark">
                        {item.vendor_code} • Lokasi: {item.location || "-"}
                      </span>
                    </div>
                    <span className="text-[10px] font-medium text-body dark:text-bodydark">
                      Stok: {item.available_quantity || 0} {item.unit}
                    </span>
                  </div>
                )}
              />

              {tempIdPart && (
                <div className="space-y-2 rounded-xl border border-primary/30 bg-primary/5 p-3 dark:bg-primary/10">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-black dark:text-white">
                      {tempItem}
                    </span>
                    <span className="text-[11px] font-semibold text-primary">
                      Satuan: {tempUnit}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-32">
                      <FormInput
                        placeholder="Jumlah..."
                        type="number"
                        value={tempQuantity}
                        inputRef={focusTempQuantity}
                        onChange={(val) => setTempQuantity(val)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") addStockItem();
                        }}
                      />
                    </div>
                    <SubmitButton
                      label="+ Masukkan List"
                      onClick={addStockItem}
                    />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3 pt-3">
              <FormInput
                label="Deskripsi Barang / Jasa"
                required
                placeholder="Contoh: Bearing Custom 6204 khusus..."
                value={nonStockDescription}
                error={nonStockDescriptionError}
                errorMessage="Deskripsi barang wajib diisi"
                onChange={(val) => {
                  setNonStockDescription(val);
                  setNonStockDescriptionError(false);
                }}
              />

              <div className="grid grid-cols-2 gap-3">
                <FormInput
                  label="Jumlah"
                  required
                  placeholder="Jumlah..."
                  type="number"
                  value={nonStockQuantity}
                  error={nonStockQuantityError}
                  errorMessage="Jumlah wajib diisi"
                  onChange={(val) => {
                    setNonStockQuantity(val);
                    setNonStockQuantityError(false);
                  }}
                />

                <FormInput
                  label="Satuan"
                  required
                  placeholder="Pcs, Set, Batang..."
                  value={nonStockUnit}
                  error={nonStockUnitError}
                  errorMessage="Satuan wajib diisi"
                  onChange={(val) => {
                    setNonStockUnit(val);
                    setNonStockUnitError(false);
                  }}
                />
              </div>

              <FormSelect
                label="Kaitkan Tiket Servis (Opsional)"
                value={nonStockIdService}
                onChange={(val) => setNonStockIdService(val)}
                placeholder="-- Tidak dikaitkan --"
                options={[
                  { value: "", label: "-- Tidak dikaitkan --" },
                  ...pendingService.map((s) => ({
                    value: s.ID_Request,
                    label: `${s.ID_Request} - ${s.ID_Asset} (${
                      s.Description || s.Problem || "-"
                    })`,
                  })),
                ]}
              />

              <FormInput
                label="Catatan Pengadaan"
                placeholder="Spesifikasi teknis, merek rekomendasi..."
                value={inputNote}
                onChange={(val) => setInputNote(val)}
              />

              <SubmitButton
                label="+ Tambahkan Item Non-Stock"
                onClick={addNonStockItem}
              />
            </div>
          )}
        </div>

        {/* Order List */}
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-black dark:text-white">
            Daftar Rincian Pengadaan ({listOrder.length} item){" "}
            <span className="text-danger">*</span>
          </h3>

          {emptyListAlert && (
            <div className="flex items-center gap-2 rounded-xl border border-warning/50 bg-warning/10 p-2.5 text-xs text-warning">
              <IoWarningSharp className="shrink-0 text-base" />
              <span>Daftar item pengadaan tidak boleh kosong.</span>
            </div>
          )}

          {listOrder.length === 0 ? (
            <div className="rounded-xl border border-dashed border-stroke p-4 text-center text-xs text-body dark:border-strokedark dark:text-bodydark">
              Belum ada item yang dimasukkan ke dalam daftar pengadaan.
            </div>
          ) : (
            <div className="max-h-40 divide-y divide-stroke overflow-y-auto rounded-xl border border-stroke dark:divide-strokedark dark:border-strokedark">
              {listOrder.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between bg-white p-2.5 text-xs dark:bg-boxdark"
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-black dark:text-white">
                        {item.description}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                          item.stock === "Stock"
                            ? "bg-primary/10 text-primary"
                            : "bg-meta-5/10 text-meta-5"
                        }`}
                      >
                        {item.stock}
                      </span>
                    </div>
                    {item.id_service && (
                      <span className="block text-[10px] text-body dark:text-bodydark">
                        Tiket: #{item.id_service}
                      </span>
                    )}
                    {item.note && (
                      <span className="block text-[10px] italic text-body dark:text-bodydark">
                        Catatan: {item.note}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-bold text-primary">
                      {item.quantity} {item.unit}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeOrderItem(idx)}
                      className="p-1 text-danger transition-opacity hover:opacity-75"
                    >
                      <HiOutlineTrash className="text-base" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </CustomModal>
  );
}
