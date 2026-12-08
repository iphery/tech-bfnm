"use client";

import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import CustomModal from "@/components/CustomModal";
import { FormInput, FormCurrencyInput, FormSelect } from "@/components/FormInput";
import SubmitButton from "@/components/SubmitButton";
import { formatDate, getLocalTimestamp } from "@/utils/dateformat";
import { NotifyError, NotifySuccess } from "@/utils/notify";
import {
  HiOutlineTrash,
  HiOutlineDocumentText,
  HiOutlineSave,
} from "react-icons/hi";
import { HiOutlinePencilSquare, HiOutlineDocumentDuplicate } from "react-icons/hi2";

export default function OrderDetailModal({
  isOpen,
  idRegister,
  onClose,
  onSuccess,
}) {
  const [dataOrder, setDataOrder] = useState({});
  const [dataOrderDetail, setDataOrderDetail] = useState([]);
  const [loader, setLoader] = useState(false);
  const [onSubmit, setOnSubmit] = useState(false);
  const submitLockRef = useRef(false);
  const [loaderDelete, setLoaderDelete] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [isEditingDetails, setIsEditingDetails] = useState(false);
  const [savingDetails, setSavingDetails] = useState(false);
  const [formError, setFormError] = useState("");

  const groupBudget = [
    { value: "ME01", label: "ME01 - Pelumasan" },
    { value: "ME02", label: "ME02 - Servis Kendaraan" },
    { value: "ME03", label: "ME03 - Servis Mesin Produksi" },
    { value: "ME04", label: "ME04 - Spare Part Kendaraan" },
    { value: "ME05", label: "ME05 - Spare Part Mesin Produksi" },
  ];

  const [listData, setListData] = useState([]);
  const [amountError, setAmountError] = useState([]);
  const [budgetError, setBudgetError] = useState([]);
  const [sellerError, setSellerError] = useState([]);
  const [dateReceive, setDateReceive] = useState(
    new Date().toISOString().substring(0, 10)
  );
  const [dateReceiveError, setDateReceiveError] = useState(false);

  const fetch_data = async () => {
    if (!idRegister) return;
    setLoader(true);
    try {
      const response = await axios.post("/api/getorderdetail", {
        idRegister: idRegister,
      });

      if (response.status === 200) {
        const order = response.data?.order?.[0] || {};
        const detail = response.data?.detail || [];
        setDataOrder(order);
        setDataOrderDetail(detail);

        const list = [];
        const aErr = [];
        const bErr = [];
        const sErr = [];

        detail.forEach((item) => {
          list.push({
            id: item.ids,
            amount: item.amount || "",
            budget: item.budget_pos || "",
            seller: item.seller || "",
            stock: item.stock,
          });
          aErr.push(false);
          bErr.push(false);
          sErr.push(false);
        });

        setListData(list);
        setAmountError(aErr);
        setBudgetError(bErr);
        setSellerError(sErr);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoader(false);
    }
  };

  useEffect(() => {
    if (isOpen && idRegister) {
      setIsEditingDetails(false);
      setDeleteConfirm(false);
      fetch_data();
    }
  }, [isOpen, idRegister]);

  const receive_parts = async () => {
    if (submitLockRef.current || onSubmit) return;
    submitLockRef.current = true;
    setOnSubmit(true);
    let hasErr = false;

    if (!dateReceive) {
      setDateReceiveError(true);
      hasErr = true;
    } else {
      setDateReceiveError(false);
    }

    const nextAmountErr = [...amountError];
    const nextBudgetErr = [...budgetError];
    const nextSellerErr = [...sellerError];

    listData.forEach((item, idx) => {
      const amt = Number(item.amount || 0);
      if (amt <= 0) {
        nextAmountErr[idx] = true;
        hasErr = true;
      } else {
        nextAmountErr[idx] = false;
      }

      if (!item.budget) {
        nextBudgetErr[idx] = true;
        hasErr = true;
      } else {
        nextBudgetErr[idx] = false;
      }

      if (!item.seller?.trim()) {
        nextSellerErr[idx] = true;
        hasErr = true;
      } else {
        nextSellerErr[idx] = false;
      }
    });

    setAmountError(nextAmountErr);
    setBudgetError(nextBudgetErr);
    setSellerError(nextSellerErr);

    if (hasErr) {
      const msg =
        "Harap lengkapi harga, pos anggaran, dan supplier untuk semua item";
      setFormError(msg);
      NotifyError(msg);
      submitLockRef.current = false;
      setOnSubmit(false);
      return;
    }

    setFormError("");
    try {
      const user = localStorage.getItem("info");
      const parseUser = user ? JSON.parse(user) : [{}];

      const res = await axios.post("/api/getorderreceived", {
        idRegister: idRegister,
        date: dateReceive,
        list: listData,
        uid: parseUser[0]?.Uid || "",
        clientTime: getLocalTimestamp(),
      });

      if (res.status === 200) {
        NotifySuccess(
          res.data.response || "Penerimaan barang berhasil disimpan"
        );
        fetch_data();
        onSuccess?.();
      }
    } catch (e) {
      setFormError("Gagal menyimpan penerimaan barang");
      NotifyError("Gagal menyimpan penerimaan barang");
    } finally {
      submitLockRef.current = false;
      setOnSubmit(false);
    }
  };

  const delete_order = async () => {
    setLoaderDelete(true);
    try {
      const res = await axios.post("/api/deleteorder", {
        idOrder: idRegister,
      });

      if (res.status === 200) {
        NotifySuccess(res.data.response || "Order berhasil dihapus");
        onClose?.();
        onSuccess?.();
      }
    } catch (e) {
      NotifyError("Gagal menghapus order");
    } finally {
      setLoaderDelete(false);
      setDeleteConfirm(false);
    }
  };

  const save_order_details = async () => {
    if (savingDetails) return;
    setSavingDetails(true);
    try {
      const res = await axios.post("/api/updateorderdetail", {
        idRegister: idRegister,
        list: listData,
      });

      if (res.status === 200) {
        NotifySuccess("Harga dan supplier berhasil diperbarui");
        setIsEditingDetails(false);
        fetch_data();
        onSuccess?.();
      }
    } catch (e) {
      console.error(e);
      NotifyError("Gagal memperbarui rincian harga & supplier");
    } finally {
      setSavingDetails(false);
    }
  };

  const isClosed = dataOrder.status === 1 || dataOrder.status_def === "CLOSE";

  const footerContent = !loader && (
    <>
      {!isClosed && (
        <SubmitButton
          label="Konfirmasi Penerimaan Barang"
          loadingLabel="Menyimpan..."
          loading={onSubmit}
          onClick={receive_parts}
        />
      )}
      {isClosed && isEditingDetails && (
        <div className="flex items-center gap-2">
          <SubmitButton
            label="Batal Edit"
            variant="secondary"
            disabled={savingDetails}
            onClick={() => {
              setIsEditingDetails(false);
              fetch_data();
            }}
          />
          <SubmitButton
            label="Simpan Perubahan"
            loadingLabel="Menyimpan..."
            icon={<HiOutlineSave />}
            loading={savingDetails}
            onClick={save_order_details}
          />
        </div>
      )}
    </>
  );

  return (
    <CustomModal
      isOpen={isOpen}
      onClose={onClose}
      closeDisabled={onSubmit || savingDetails || loaderDelete}
      icon={<HiOutlineDocumentText />}
      title={`Rincian Order #${idRegister || ""}`}
      subtitle={
        dataOrder.dpm
          ? `DPM: ${dataOrder.dpm}`
          : "Verifikasi kedatangan suku cadang dan pemutakhiran stok gudang"
      }
      maxWidth="max-w-3xl"
      footer={!loader && (!isClosed || isEditingDetails) ? footerContent : null}
    >
      {loader ? (
        <div className="space-y-4 py-4 animate-pulse">
          <div className="h-24 rounded-2xl bg-slate-100 dark:bg-meta-4/30" />
          <div className="h-40 rounded-2xl bg-slate-100 dark:bg-meta-4/30" />
        </div>
      ) : (
        <div className="space-y-4">
          {formError && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-xs font-semibold text-danger">
              <span>{formError}</span>
              <button
                type="button"
                onClick={() => setFormError("")}
                className="shrink-0 text-danger/80 hover:text-danger"
              >
                ✕
              </button>
            </div>
          )}

          {/* Status & Delete Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stroke bg-slate-50/70 p-3.5 dark:border-strokedark dark:bg-meta-4/20">
            <div className="flex items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  isClosed
                    ? "bg-success/15 text-success"
                    : "bg-warning/15 text-warning"
                }`}
              >
                {isClosed ? "Diterima / Closed" : "Menunggu Penerimaan / Open"}
              </span>
              <span className="text-xs font-semibold text-black dark:text-white">
                DPM: {dataOrder.dpm || "-"}
              </span>
            </div>

            {!isClosed &&
              (deleteConfirm ? (
                <div className="flex items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    disabled={loaderDelete}
                    onClick={delete_order}
                    className="font-bold text-danger hover:underline"
                  >
                    {loaderDelete ? "..." : "Ya, Hapus"}
                  </button>
                  <span className="text-stroke dark:text-strokedark">|</span>
                  <button
                    type="button"
                    onClick={() => setDeleteConfirm(false)}
                    className="text-body hover:underline dark:text-bodydark"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setDeleteConfirm(true)}
                  className="flex items-center gap-1 text-xs font-medium text-danger hover:underline"
                >
                  <HiOutlineTrash className="text-sm" />
                  <span>Hapus Order</span>
                </button>
              ))}
          </div>

          {/* Info Grid */}
          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <div className="rounded-xl border border-stroke p-2.5 dark:border-strokedark">
              <span className="block text-[10px] text-body dark:text-bodydark">
                Tanggal Pengajuan
              </span>
              <span className="font-semibold text-black dark:text-white">
                {formatDate(dataOrder.date)}
              </span>
            </div>

            <div className="rounded-xl border border-stroke p-2.5 dark:border-strokedark">
              <span className="block text-[10px] text-body dark:text-bodydark">
                Pemohon (Issued)
              </span>
              <span className="font-semibold text-black dark:text-white">
                {dataOrder.Name || "-"}
              </span>
            </div>

            <div className="rounded-xl border border-stroke p-2.5 dark:border-strokedark">
              <span className="block text-[10px] text-body dark:text-bodydark">
                Tanggal Diterima
              </span>
              <span className="font-semibold text-black dark:text-white">
                {dataOrder.receive_date ? formatDate(dataOrder.receive_date) : "-"}
              </span>
            </div>

            <div className="rounded-xl border border-stroke p-2.5 dark:border-strokedark">
              <span className="block text-[10px] text-body dark:text-bodydark">
                Penerima Gudang
              </span>
              <span className="font-semibold text-black dark:text-white">
                {dataOrder.receiver_name || dataOrder.receiver || "-"}
              </span>
            </div>
          </div>

          {/* Receive Date (when Open) */}
          {!isClosed && (
            <div className="max-w-xs">
              <FormInput
                label="Tanggal Penerimaan Fisik Barang"
                required
                type="date"
                value={dateReceive}
                error={dateReceiveError}
                errorMessage="Tanggal wajib diisi"
                onChange={(val) => {
                  setDateReceive(val);
                  setDateReceiveError(false);
                }}
              />
            </div>
          )}

          {/* Items List */}
          <div className="space-y-3 rounded-2xl border border-stroke p-4 dark:border-strokedark">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stroke pb-3 dark:border-strokedark">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                  Rincian Barang ({dataOrderDetail.length} item)
                </h3>
                <span className="text-[11px] text-body dark:text-bodydark">
                  Total Biaya:{" "}
                  <strong className="font-mono font-bold text-primary">
                    Rp{" "}
                    {listData
                      .reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0)
                      .toLocaleString("id-ID")}
                  </strong>
                </span>
              </div>

              {isClosed && !isEditingDetails && (
                <button
                  type="button"
                  onClick={() => setIsEditingDetails(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition-all hover:bg-primary/20"
                >
                  <HiOutlinePencilSquare className="text-sm" />
                  <span>Edit Harga & Supplier</span>
                </button>
              )}
            </div>

            <div className="space-y-3">
              {dataOrderDetail.map((item, index) => {
                const currentItem = listData[index] || {};
                const isEditingItem = !isClosed || isEditingDetails;

                return (
                  <div
                    key={index}
                    className="space-y-2.5 rounded-xl border border-stroke bg-slate-50/50 p-3 text-xs dark:border-strokedark dark:bg-meta-4/10"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="block text-sm font-semibold text-black dark:text-white">
                          {item.description}
                        </span>
                        <span className="font-mono text-[11px] text-body dark:text-bodydark">
                          {item.stock}{" "}
                          {item.id_service ? `• Tiket #${item.id_service}` : ""}
                        </span>
                        {item.note && (
                          <span className="block text-[11px] italic text-body dark:text-bodydark">
                            Catatan: {item.note}
                          </span>
                        )}
                      </div>
                      <span className="shrink-0 rounded-lg bg-primary/10 px-2.5 py-1 font-mono font-bold text-primary">
                        {item.quantity} {item.unit}
                      </span>
                    </div>

                    {isEditingItem ? (
                      <div className="grid grid-cols-1 gap-2 border-t border-stroke/60 pt-2.5 dark:border-strokedark/60 sm:grid-cols-3">
                        <FormCurrencyInput
                          label="Harga Total"
                          required
                          placeholder="0"
                          value={currentItem.amount}
                          error={amountError[index]}
                          errorMessage="Wajib"
                          onChange={(val) => {
                            const updated = [...listData];
                            updated[index] = {
                              ...updated[index],
                              amount: val,
                            };
                            setListData(updated);
                          }}
                        />

                        <FormSelect
                          label="Pos Anggaran"
                          required
                          labelAction={
                            listData.length > 1 && currentItem.budget ? (
                              <button
                                type="button"
                                onClick={() => {
                                  const val = currentItem.budget;
                                  setListData((prev) =>
                                    prev.map((row) => ({ ...row, budget: val }))
                                  );
                                  NotifySuccess("Pos anggaran diterapkan ke semua item");
                                }}
                                title="Terapkan Pos Anggaran ini ke semua item"
                                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-primary transition hover:bg-primary/10"
                              >
                                <HiOutlineDocumentDuplicate className="text-xs" />
                                <span>Semua</span>
                              </button>
                            ) : null
                          }
                          value={currentItem.budget || ""}
                          placeholder="Pilih Pos..."
                          error={budgetError[index]}
                          errorMessage="Wajib"
                          options={groupBudget}
                          onChange={(val) => {
                            const updated = [...listData];
                            updated[index] = {
                              ...updated[index],
                              budget: val,
                            };
                            setListData(updated);
                          }}
                        />

                        <FormInput
                          label="Supplier / Penjual"
                          required
                          labelAction={
                            listData.length > 1 && currentItem.seller?.trim() ? (
                              <button
                                type="button"
                                onClick={() => {
                                  const val = currentItem.seller;
                                  setListData((prev) =>
                                    prev.map((row) => ({ ...row, seller: val }))
                                  );
                                  NotifySuccess("Supplier diterapkan ke semua item");
                                }}
                                title="Terapkan Supplier ini ke semua item"
                                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-primary transition hover:bg-primary/10"
                              >
                                <HiOutlineDocumentDuplicate className="text-xs" />
                                <span>Semua</span>
                              </button>
                            ) : null
                          }
                          placeholder="Nama Toko / Vendor..."
                          value={currentItem.seller || ""}
                          error={sellerError[index]}
                          errorMessage="Wajib"
                          onChange={(val) => {
                            const updated = [...listData];
                            updated[index] = {
                              ...updated[index],
                              seller: val,
                            };
                            setListData(updated);
                          }}
                        />
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-2 border-t border-stroke/60 pt-2 text-[11px] text-body dark:border-strokedark/60 dark:text-bodydark sm:grid-cols-3">
                        <div>
                          <span className="block text-[10px] opacity-75">
                            Harga Total
                          </span>
                          <span className="font-mono font-semibold text-black dark:text-white">
                            Rp {Number(item.amount || 0).toLocaleString("id-ID")}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] opacity-75">
                            Pos Anggaran
                          </span>
                          <span className="font-semibold text-black dark:text-white">
                            {groupBudget.find(
                              (b) => b.value === item.budget_pos
                            )?.label ||
                              item.budget_pos ||
                              "-"}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] opacity-75">
                            Supplier
                          </span>
                          <span className="font-semibold text-black dark:text-white">
                            {item.seller || "-"}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </CustomModal>
  );
}
