"use client";

import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import CustomModal from "@/components/CustomModal";
import { FormInput, SearchDropdownInput } from "@/components/FormInput";
import SubmitButton from "@/components/SubmitButton";
import { NotifyError, NotifySuccess, AlertMessage } from "@/utils/notify";
import { getLocalTimestamp } from "@/utils/dateformat";
import { HiOutlineSearch, HiOutlineTrash } from "react-icons/hi";
import { BsCartPlus } from "react-icons/bs";
import { TbArrowsExchange2 } from "react-icons/tb";
import { IoWarningSharp } from "react-icons/io5";

export default function StockOutModal({
  isOpen,
  onClose,
  onSuccess,
  initialAsset = null,
  initialIdService = "",
}) {
  const [detailData, setDetailData] = useState([]);
  const [listAsset, setListAsset] = useState([]);
  const [loadingData, setLoadingData] = useState(false);

  const [keyword, setKeyword] = useState("");
  const [filteredList, setFilteredList] = useState([]);
  const [keywordAsset, setKeywordAsset] = useState("");
  const [filteredAsset, setFilteredAsset] = useState([]);

  const [tempItem, setTempItem] = useState("");
  const [tempIdPart, setTempIdPart] = useState("");
  const [tempQuantity, setTempQuantity] = useState("");
  const [tempAvailableQuantity, setTempAvailableQuantity] = useState(0);
  const [tempUnit, setTempUnit] = useState("");
  const [tempTypePart, setTempTypePart] = useState("");
  const focusTempQuantity = useRef(null);
  const focusKeyword = useRef(null);

  const [idService, setIdService] = useState("");
  const [dataAsset, setDataAsset] = useState({
    id_asset: "",
    description: "",
    manufacture: "",
    model: "",
    no: "",
    type: "",
    user: "",
  });

  const [categoryTrans, setCategoryTrans] = useState("Umum");
  const [inputReceiver, setInputReceiver] = useState("");
  const [inputReceiverError, setInputReceiverError] = useState(false);
  const [inputDate, setInputDate] = useState(
    new Date().toISOString().substring(0, 10),
  );
  const [inputDateError, setInputDateError] = useState(false);

  const [listOrder, setListOrder] = useState([]);
  const [loadingSubmit, setLoadingSubmit] = useState(false);
  const submitLockRef = useRef(false);
  const [emptyListAlert, setEmptyListAlert] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (initialIdService || initialAsset) {
      setIdService(initialIdService || "");
      if (initialAsset) {
        setDataAsset({
          id_asset: initialAsset.ID_Asset || initialAsset.id_asset || "",
          description: initialAsset.Description || initialAsset.description || "",
          manufacture: initialAsset.Manufacture || initialAsset.manufacture || "",
          model: initialAsset.Model || initialAsset.model || "",
          no: initialAsset.No || initialAsset.no || "",
          type: initialAsset.Type || initialAsset.type || "",
          user: initialAsset.User || initialAsset.user || "",
        });
      }
      setCategoryTrans(initialIdService ? "Service" : "Umum");
      if (!initialIdService && initialAsset) {
        setKeywordAsset(initialAsset.Description || initialAsset.description || "");
      }
    } else {
      setIdService("");
      setCategoryTrans("Umum");
      setDataAsset({
        id_asset: "",
        description: "",
        manufacture: "",
        model: "",
        no: "",
        type: "",
        user: "",
      });
    }

    const fetchParts = async () => {
      setLoadingData(true);
      try {
        const response = await axios.post("/api/stocklist");
        if (response.status === 200) {
          setDetailData(response.data.response || []);
          setListAsset(response.data.asset || []);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingData(false);
      }
    };

    fetchParts();
  }, [isOpen, initialAsset, initialIdService]);

  useEffect(() => {
    if (!keyword.trim()) {
      setFilteredList([]);
      return;
    }
    const q = keyword.toLowerCase();
    const filtered = detailData.filter((item) => {
      const desc = (item.description || "").toLowerCase();
      const code = (item.vendor_code || "").toLowerCase();
      return desc.includes(q) || code.includes(q);
    });
    setFilteredList(filtered);
  }, [keyword, detailData]);

  useEffect(() => {
    if (!keywordAsset.trim()) {
      setFilteredAsset([]);
      return;
    }
    const q = keywordAsset.toLowerCase();
    const filtered = listAsset.filter((item) => {
      const desc = (item.description || "").toLowerCase();
      const man = (item.manufacture || "").toLowerCase();
      const mod = (item.model || "").toLowerCase();
      const id = (item.id_asset || "").toLowerCase();
      return (
        desc.includes(q) || man.includes(q) || mod.includes(q) || id.includes(q)
      );
    });
    setFilteredAsset(filtered);
  }, [keywordAsset, listAsset]);

  const resetForm = () => {
    setInputDate(new Date().toISOString().substring(0, 10));
    setInputReceiver("");
    setKeyword("");
    setKeywordAsset("");
    setTempItem("");
    setTempIdPart("");
    setTempQuantity("");
    setTempUnit("");
    setTempTypePart("");
    setTempAvailableQuantity(0);
    setIdService("");
    setCategoryTrans("Umum");
    setDataAsset({
      id_asset: "",
      description: "",
      manufacture: "",
      model: "",
      no: "",
      type: "",
      user: "",
    });
    setListOrder([]);
    setInputDateError(false);
    setInputReceiverError(false);
    setEmptyListAlert(false);
  };

  const addOrderItem = () => {
    if (!tempIdPart) {
      NotifyError("Pilih suku cadang terlebih dahulu");
      return;
    }
    const qty = parseInt(tempQuantity);
    if (isNaN(qty) || qty <= 0) {
      NotifyError("Masukkan jumlah yang valid");
      return;
    }
    if (qty > tempAvailableQuantity) {
      AlertMessage("Stok tidak mencukupi");
      return;
    }

    const newList = [...listOrder];
    const findIndex = newList.findIndex((v) => v.id_part === tempIdPart);

    if (findIndex !== -1) {
      const newTotal = parseInt(newList[findIndex].quantity) + qty;
      if (newTotal > tempAvailableQuantity) {
        AlertMessage("Total item melebihi stok yang tersedia");
        return;
      }
      newList[findIndex].quantity = newTotal;
    } else {
      newList.push({
        id_part: tempIdPart,
        description: tempItem,
        type: tempTypePart,
        quantity: qty,
        unit: tempUnit,
      });
      setEmptyListAlert(false);
    }

    setListOrder(newList);
    setTempItem("");
    setTempIdPart("");
    setTempQuantity("");
    setTempUnit("");
    setTempTypePart("");
    setTempAvailableQuantity(0);
    setKeyword("");
    if (focusKeyword.current) focusKeyword.current.focus();
  };

  const removeOrderItem = (index) => {
    setListOrder((prev) => prev.filter((_, idx) => idx !== index));
  };

  const isFormIncomplete =
    !inputDate || !inputReceiver.trim() || listOrder.length === 0;

  const save_data = async () => {
    if (submitLockRef.current || loadingSubmit || isFormIncomplete) return;
    submitLockRef.current = true;

    let hasError = false;
    if (!inputDate) {
      setInputDateError(true);
      hasError = true;
    }
    if (!inputReceiver.trim()) {
      setInputReceiverError(true);
      hasError = true;
    }
    if (listOrder.length === 0) {
      setEmptyListAlert(true);
      hasError = true;
    }
    if (hasError) {
      submitLockRef.current = false;
      return;
    }

    setLoadingSubmit(true);
    try {
      const user = localStorage.getItem("info");
      const parseUser = user ? JSON.parse(user) : [{}];

      const res = await axios.post("/api/transout", {
        date: inputDate,
        receiver: inputReceiver,
        serviceId: idService,
        category: categoryTrans,
        assetId: dataAsset.id_asset,
        order: listOrder,
        uid: parseUser[0]?.Uid || "",
        clientTime: getLocalTimestamp(),
      });

      if (res.status === 200) {
        NotifySuccess(
          res.data.response || "Pengeluaran stok berhasil disimpan",
        );
        resetForm();
        onClose?.();
        onSuccess?.();
      }
    } catch (e) {
      const errMsg =
        e?.response?.data?.error ||
        e?.response?.data?.message ||
        e?.message ||
        "Gagal menyimpan pengeluaran stok";
      NotifyError(errMsg);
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
      icon={<BsCartPlus />}
      title="Stock Out"
      subtitle="Catat pengeluaran suku cadang gudang untuk pemakaian umum atau servis"
      maxWidth="max-w-2xl"
      footer={
        <SubmitButton
          label="Simpan"
          loadingLabel="Menyimpan..."
          loading={loadingSubmit}
          disabled={isFormIncomplete}
          onClick={save_data}
        />
      }
    >
      <div className="space-y-4">
        {/* Header Fields */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormInput
            label="Tanggal Transaksi"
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
            label="Nama Penerima"
            required
            type="text"
            placeholder="Nama personil penerima suku cadang..."
            value={inputReceiver}
            error={inputReceiverError}
            errorMessage="Nama penerima wajib diisi"
            onChange={(val) => {
              setInputReceiver(val);
              setInputReceiverError(false);
            }}
          />
        </div>

        {/* Category & Asset Target */}
        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-stroke p-3.5 dark:border-strokedark sm:grid-cols-2">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-black dark:text-white">
                Kategori Pengeluaran
              </label>
              {categoryTrans === "Service" && (
                <button
                  type="button"
                  onClick={() => {
                    setCategoryTrans("Umum");
                    setIdService("");
                    setDataAsset({
                      id_asset: "",
                      description: "",
                      manufacture: "",
                      model: "",
                      no: "",
                      type: "",
                      user: "",
                    });
                  }}
                  className="flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                >
                  <TbArrowsExchange2 />
                  <span>Ubah ke Umum</span>
                </button>
              )}
            </div>
            <div className="bg-gray-50 rounded-xl border border-stroke px-3.5 py-2.5 text-xs font-medium text-black dark:border-strokedark dark:bg-meta-4/20 dark:text-white">
              {categoryTrans === "Service"
                ? `Servis Tiket #${idService}`
                : "Pengeluaran Umum (Aset / Non-Tiket)"}
            </div>
          </div>

          <div>
            {categoryTrans === "Service" ? (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-black dark:text-white">
                  Aset Target
                </label>
                <div className="bg-gray-50 truncate rounded-xl border border-stroke px-3.5 py-2.5 text-xs font-medium text-black dark:border-strokedark dark:bg-meta-4/20 dark:text-white">
                  {dataAsset.id_asset
                    ? `${dataAsset.id_asset} - ${dataAsset.description}${dataAsset.user || dataAsset.User ? ` (${dataAsset.user || dataAsset.User})` : ""}`
                    : "Aset tidak terikat"}
                </div>
              </div>
            ) : (
              <div>
                <SearchDropdownInput
                  label="Aset Target (Opsional)"
                  value={keywordAsset}
                  onChange={(val) => setKeywordAsset(val)}
                  items={filteredAsset}
                  emptyText="Aset tidak ditemukan"
                  placeholder="Cari kode atau nama aset..."
                  icon={<HiOutlineSearch />}
                  onSelect={(item) => {
                    setDataAsset({
                      id_asset: item.id_asset,
                      description: item.description,
                      manufacture: item.manufacture,
                      model: item.model,
                      no: item.no || "",
                      type: item.type || "",
                      user: item.user || item.User || "",
                    });
                    setKeywordAsset("");
                  }}
                  renderItem={(item) => (
                    <div>
                      <span className="font-mono mr-2 font-bold text-primary">
                        {item.id_asset}
                      </span>
                      <span className="font-semibold text-black group-hover:text-primary dark:text-white">
                        {item.description}
                      </span>
                      {(item.manufacture || item.user || item.User) && (
                        <span className="block text-[10px] text-body dark:text-bodydark">
                          {[item.manufacture, (item.user || item.User) ? `Operator: ${item.user || item.User}` : ""].filter(Boolean).join(" • ")}
                        </span>
                      )}
                    </div>
                  )}
                />
                {dataAsset.id_asset && !keywordAsset && (
                  <div className="mt-1 flex items-center justify-between text-[11px] font-semibold text-success">
                    <span className="truncate">
                      Terpilih: {dataAsset.id_asset} - {dataAsset.description}
                      {(dataAsset.user || dataAsset.User) ? ` (${dataAsset.user || dataAsset.User})` : ""}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDataAsset({
                          id_asset: "",
                          description: "",
                          manufacture: "",
                          model: "",
                          no: "",
                          type: "",
                          user: "",
                        })
                      }
                      className="ml-2 shrink-0 text-[10px] text-danger hover:underline"
                    >
                      Hapus
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Part Search & Add */}
        <div className="space-y-3 rounded-2xl border border-stroke p-3.5 dark:border-strokedark">
          <SearchDropdownInput
            label={`Pilih Suku Cadang ${loadingData ? "(memuat...)" : ""}`}
            value={keyword}
            inputRef={focusKeyword}
            onChange={(val) => setKeyword(val)}
            items={filteredList}
            emptyText="Suku cadang tidak ditemukan"
            placeholder="Cari suku cadang di gudang..."
            icon={<HiOutlineSearch />}
            onSelect={(item) => {
              const avail = Number(item.available_quantity || 0);
              setTempIdPart(item.id_part);
              setTempItem(item.description);
              setTempTypePart(item.vendor_code || "");
              setTempUnit(item.unit || "pcs");
              setTempAvailableQuantity(avail);
              setKeyword("");
              if (focusTempQuantity.current) {
                focusTempQuantity.current.focus();
              }
            }}
            renderItem={(item) => {
              const avail = Number(item.available_quantity || 0);
              return (
                <div className="flex items-center justify-between">
                  <div>
                    <span className="block font-semibold text-black group-hover:text-primary dark:text-white dark:group-hover:text-primary">
                      {item.description}
                    </span>
                    <span className="font-mono text-[10px] text-body dark:text-bodydark">
                      {item.vendor_code} • Lokasi: {item.location || "-"}
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      avail > 0
                        ? "bg-success/15 text-success"
                        : "bg-danger/15 text-danger"
                    }`}
                  >
                    Sisa: {avail} {item.unit}
                  </span>
                </div>
              );
            }}
          />

          {tempIdPart && (
            <div className="space-y-2 rounded-xl border border-primary/30 bg-primary/5 p-3 dark:bg-primary/10">
              <div className="flex items-center justify-between text-xs">
                <span className="truncate font-bold text-black dark:text-white">
                  {tempItem} {tempTypePart ? `(${tempTypePart})` : ""}
                </span>
                <span className="shrink-0 text-[11px] font-semibold text-primary">
                  Tersedia: {tempAvailableQuantity} {tempUnit}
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
                      if (e.key === "Enter") addOrderItem();
                    }}
                  />
                </div>
                <SubmitButton label="+ Tambahkan" onClick={addOrderItem} />
              </div>
            </div>
          )}
        </div>

        {/* Selected Items List */}
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-black dark:text-white">
            Daftar Suku Cadang yang Dikeluarkan ({listOrder.length} item){" "}
            <span className="text-danger">*</span>
          </h3>

          {emptyListAlert && (
            <div className="flex items-center gap-2 rounded-xl border border-warning/50 bg-warning/10 p-2.5 text-xs text-warning">
              <IoWarningSharp className="shrink-0 text-base" />
              <span>Daftar pengeluaran suku cadang tidak boleh kosong.</span>
            </div>
          )}

          {listOrder.length === 0 ? (
            <div className="rounded-xl border border-dashed border-stroke p-4 text-center text-xs text-body dark:border-strokedark dark:text-bodydark">
              Belum ada suku cadang yang dimasukkan. Silakan cari part di atas.
            </div>
          ) : (
            <div className="max-h-40 divide-y divide-stroke overflow-y-auto rounded-xl border border-stroke dark:divide-strokedark dark:border-strokedark">
              {listOrder.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between bg-white p-2.5 text-xs dark:bg-boxdark"
                >
                  <div>
                    <span className="block font-semibold text-black dark:text-white">
                      {item.description}
                    </span>
                    {item.type && (
                      <span className="font-mono text-[10px] text-body dark:text-bodydark">
                        {item.type}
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
