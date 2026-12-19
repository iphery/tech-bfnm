"use client";
import React, { useEffect, useState, useRef, useCallback } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { useMediaQuery } from "react-responsive";
import DefaultLayout from "@/components/Layouts/DefaultLayout";
import UserAuth from "@/components/auth";
import { FormInput } from "@/components/FormInput";
import Pagination from "@/components/Pagination";
import OptionDropdown from "@/components/OptionDropdown";
import CustomModal from "@/components/CustomModal";
import SubmitButton from "@/components/SubmitButton";
import { PageCardLimited } from "@/components/card";
import { CardSkeleton, TableSkeleton } from "@/components/loader";
import { formatDateTime, shortDate, getLocalTimestamp } from "@/utils/dateformat";
import { NotifySuccess, NotifyError } from "@/utils/notify";

// Icons
import {
  HiArrowLeft,
  HiOutlineMagnifyingGlass as HiOutlineSearch,
  HiOutlinePlus,
  HiOutlineClipboardDocumentCheck,
  HiOutlineCalendar,
  HiOutlineArrowRight,
  HiOutlineTrash,
} from "react-icons/hi2";
import { BsBoxSeam } from "react-icons/bs";

export default function StockOpnamePage() {
  const router = useRouter();
  const isSmallScreen = useMediaQuery({ query: "(max-width: 640px)" });

  const [orderData, setOrderData] = useState([]);
  const [loader, setLoader] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [modalNew, setModalNew] = useState(false);
  const [isClient, setIsClient] = useState(false);

  // Server Pagination
  const [pageSize, setPageSize] = useState(15);
  const [mobilePage, setMobilePage] = useState(1);
  const [desktopPage, setDesktopPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [hasMoreMobile, setHasMoreMobile] = useState(false);
  const observerTarget = useRef(null);
  const searchTimeoutRef = useRef(null);

  const getFirstDate = () => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1)
      .toISOString()
      .substring(0, 10);
  };

  const [startDate, setStartDate] = useState(getFirstDate());
  const [endDate, setEndDate] = useState(
    new Date().toISOString().substring(0, 10),
  );
  const [branch, setBranch] = useState("");
  const [ongenerate, setOngenerate] = useState(false);

  // Delete State
  const [deleteId, setDeleteId] = useState(null);
  const [modalDelete, setModalDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      const res = await axios.post("/api/deleteopname", {
        id_report: deleteId,
      });
      if (res.status === 200) {
        NotifySuccess("Laporan Stock Opname berhasil dihapus");
        setModalDelete(false);
        setDeleteId(null);
        fetch_data(desktopPage, keyword, false);
      }
    } catch (e) {
      const errMsg =
        e.response?.data?.error || "Gagal menghapus laporan opname";
      NotifyError(errMsg);
    } finally {
      setDeleting(false);
    }
  };

  // Server-Side Fetch
  const fetch_data = async (
    targetPage = 1,
    searchKeyword = keyword,
    isAppend = false,
    targetPerPage = pageSize,
  ) => {
    if (isAppend) {
      setLoadingMore(true);
    } else {
      setLoader(true);
    }

    try {
      const response = await axios.post("/api/stockopname", {
        page: targetPage,
        per_page: targetPerPage,
        search: searchKeyword,
        paginate: true,
      });

      if (response.status === 200) {
        const array = response.data.response || [];
        const pagination = response.data.pagination || {};

        if (isAppend) {
          setOrderData((prev) => [...prev, ...array]);
        } else {
          setOrderData(array);
        }

        setMobilePage(targetPage);
        setDesktopPage(targetPage);
        setTotalPages(pagination.total_pages || 1);
        setTotalCount(pagination.total || 0);
        setHasMoreMobile(Boolean(pagination.has_more));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoader(false);
      setLoadingMore(false);
    }
  };

  const create_new = async () => {
    setOngenerate(true);
    try {
      const user = localStorage.getItem("info");
      const parseUser = user ? JSON.parse(user) : [{}];

      const res = await axios.post("/api/generateopname", {
        start: startDate,
        end: endDate,
        branch: branch === "ALL" ? "" : branch,
        uid: parseUser[0]?.Uid || "",
        clientTime: getLocalTimestamp(),
      });

      if (res.status === 200) {
        setModalNew(false);
        NotifySuccess(
          res.data.response || "Laporan Stock Opname berhasil digenerate",
        );
        fetch_data(1, keyword, false);
      }
    } catch (e) {
      const errMsg =
        e.response?.data?.error || "Gagal men-generate laporan opname";
      NotifyError(errMsg);
    } finally {
      setOngenerate(false);
    }
  };

  useEffect(() => {
    if (startDate > endDate) {
      setEndDate(startDate);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    fetch_data(1, "", false);
    setIsClient(true);
  }, []);

  const handleSearchChange = (val) => {
    setKeyword(val);
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      fetch_data(1, keyword, false);
    }
  };

  const handleClearSearch = () => {
    setKeyword("");
    fetch_data(1, "", false);
  };

  // Mobile Infinite Scroll (batches of 15)
  const handleObserver = useCallback(
    (entries) => {
      const [target] = entries;
      if (target.isIntersecting && hasMoreMobile && !loader && !loadingMore) {
        fetch_data(mobilePage + 1, keyword, true);
      }
    },
    [hasMoreMobile, loader, loadingMore, mobilePage, keyword],
  );

  useEffect(() => {
    const element = observerTarget.current;
    if (!element) return;
    const observer = new IntersectionObserver(handleObserver, {
      threshold: 0.1,
    });
    observer.observe(element);
    return () => observer.unobserve(element);
  }, [handleObserver]);

  return (
    <UserAuth>
      <div className="min-h-screen bg-whiten text-body dark:bg-boxdark-2 dark:text-bodydark">
        {isClient && isSmallScreen ? (
          /* ================= MOBILE VIEW ================= */
          <div className="flex min-h-screen flex-col pb-20">
            {/* Top Bar */}
            <div className="sticky top-0 z-40 border-b border-stroke/60 bg-white/80 px-4 py-3 backdrop-blur-md dark:border-strokedark/60 dark:bg-boxdark/80">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => router.push("/parts")}
                    className="bg-gray-100 hover:bg-gray-200 flex h-9 w-9 items-center justify-center rounded-xl text-black dark:bg-meta-4 dark:text-white"
                  >
                    <HiArrowLeft className="text-lg" />
                  </button>
                  <div>
                    <h1 className="text-base font-bold leading-none text-black dark:text-white">
                      Stock Opname
                    </h1>
                    <span className="text-[11px] text-body dark:text-bodydark">
                      {totalCount} audit tercatat
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setModalNew(true)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-sm transition-all hover:bg-opacity-90"
                  title="Generate Opname Baru"
                >
                  <HiOutlinePlus className="text-lg" />
                </button>
              </div>

              {/* Search Bar */}
              <FormInput
                value={keyword}
                type="text"
                onChange={handleSearchChange}
                onKeyDown={handleSearchKeyDown}
                onClear={handleClearSearch}
                placeholder="Cari ID laporan, pembuat..."
                icon={<HiOutlineSearch />}
              />
            </div>

            {/* List of Opname Reports */}
            <div className="space-y-2.5 p-4">
              {loader && orderData.length === 0 ? (
                <CardSkeleton count={5} />
              ) : orderData.length === 0 ? (
                <div className="rounded-2xl border border-stroke bg-white p-8 text-center text-xs text-body dark:border-strokedark dark:bg-boxdark dark:text-bodydark">
                  <BsBoxSeam className="mx-auto mb-2 text-3xl opacity-20" />
                  Tidak ada laporan stock opname.
                </div>
              ) : (
                <>
                  {orderData.map((item, index) => (
                    <div
                      key={index}
                      onClick={() => router.push(`/opname/${item.id_report}`)}
                      className="group cursor-pointer rounded-2xl border border-stroke bg-white p-3.5 shadow-sm transition-all hover:border-primary hover:shadow active:scale-[0.99] dark:border-strokedark dark:bg-boxdark dark:hover:border-primary"
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-black dark:text-white">
                          {item.id_report}
                        </span>
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary dark:bg-primary/20">
                          Audit Selesai
                        </span>
                      </div>

                      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-black dark:text-white">
                        <HiOutlineCalendar className="text-primary" />
                        <span>
                          Periode: {shortDate(item.start_date)} s/d{" "}
                          {shortDate(item.end_date)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between border-t border-stroke/60 pt-2 text-[11px] text-body dark:border-strokedark/60 dark:text-bodydark">
                        <span>Dibuat: {item.Name || "-"}</span>
                        <span>{formatDateTime(item.created_at)}</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            title="Hapus Laporan"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteId(item.id_report);
                              setModalDelete(true);
                            }}
                            className="rounded-lg p-1 text-danger transition-colors hover:bg-danger/10"
                          >
                            <HiOutlineTrash className="text-sm" />
                          </button>
                          <HiOutlineArrowRight className="text-xs transition-transform group-hover:translate-x-1" />
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Infinite scroll observer target */}
                  <div
                    ref={observerTarget}
                    className="py-2 text-center text-xs text-body dark:text-bodydark"
                  >
                    {loadingMore && (
                      <div className="flex items-center justify-center gap-2">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
                        <span>Memuat 15 laporan berikutnya...</span>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          /* ================= DESKTOP VIEW ================= */
          <DefaultLayout>
            <div className="mx-auto max-w-7xl space-y-6">
              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-xl font-bold text-black dark:text-white">
                    Stock Opname Bengkel
                  </h1>
                  <p className="text-xs text-body dark:text-bodydark">
                    Audit fisik berkala dan rekonsiliasi saldo aktual spare part
                  </p>
                </div>
              </div>

              {/* Table Card */}
              <PageCardLimited>
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stroke pb-4 dark:border-strokedark">
                    <div className="w-full sm:w-80">
                      <FormInput
                        value={keyword}
                        type="text"
                        onChange={handleSearchChange}
                        onKeyDown={handleSearchKeyDown}
                        onClear={handleClearSearch}
                        placeholder="Cari ID laporan, pembuat..."
                        icon={<HiOutlineSearch />}
                      />
                    </div>

                    <OptionDropdown
                      label="Option"
                      items={[
                        {
                          label: "Generate Opname Baru",
                          icon: (
                            <HiOutlineClipboardDocumentCheck className="text-primary" />
                          ),
                          onClick: () => setModalNew(true),
                        },
                      ]}
                    />
                  </div>

                  <div className="overflow-x-clip">
                    <table className="w-full table-auto text-left text-xs">
                      <thead className="shadow-xs sticky top-[70px] z-20 bg-slate-100 dark:bg-boxdark-2">
                        <tr className="border-b border-stroke text-body dark:border-strokedark dark:text-bodydark">
                          <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                            ID Laporan
                          </th>
                          <th className="bg-slate-100 px-4 py-3 text-center font-semibold dark:bg-boxdark-2">
                            Branch
                          </th>
                          <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                            Periode Audit
                          </th>
                          <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                            Dibuat Oleh
                          </th>
                          <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                            Waktu Pembuatan
                          </th>
                          <th className="bg-slate-100 px-4 py-3 text-center font-semibold dark:bg-boxdark-2">
                            Aksi
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stroke dark:divide-strokedark">
                        {loader && orderData.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="p-0">
                              <TableSkeleton rows={8} cols={6} />
                            </td>
                          </tr>
                        ) : orderData.length === 0 ? (
                          <tr>
                            <td
                              colSpan={6}
                              className="py-8 text-center text-body dark:text-bodydark"
                            >
                              Tidak ada laporan stock opname.
                            </td>
                          </tr>
                        ) : (
                          orderData.map((item, index) => (
                            <tr
                              key={index}
                              onClick={() =>
                                router.push(`/opname/${item.id_report}`)
                              }
                              className="hover:bg-gray-50 cursor-pointer transition-colors dark:hover:bg-meta-4/10"
                            >
                              <td className="font-mono px-4 py-3 font-bold text-black dark:text-white">
                                {item.id_report}
                              </td>
                              <td className="px-4 py-3 text-center">
                                <span
                                  className={`inline-block rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                                    item.branch === "TBN"
                                      ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300"
                                      : item.branch === "ALL"
                                        ? "bg-primary/15 text-primary"
                                        : "bg-slate-100 text-slate-700 dark:bg-meta-4 dark:text-white"
                                  }`}
                                >
                                  {item.branch === "ALL" ? "SEMUA" : item.branch || "DPS"}
                                </span>
                              </td>
                              <td className="px-4 py-3 font-medium text-black dark:text-white">
                                {shortDate(item.start_date)} s/d{" "}
                                {shortDate(item.end_date)}
                              </td>
                              <td className="px-4 py-3 text-black dark:text-white">
                                {item.Name || "-"}
                              </td>
                              <td className="whitespace-nowrap px-4 py-3 text-body dark:text-bodydark">
                                {formatDateTime(item.created_at)}
                              </td>
                              <td className="px-4 py-3 text-center">
                                <div className="flex items-center justify-center gap-1.5">
                                  {/* <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      router.push(`/opname/${item.id_report}`);
                                    }}
                                    className="rounded-lg border border-stroke px-2.5 py-1 text-[11px] font-semibold text-primary hover:bg-primary hover:text-white dark:border-strokedark transition-colors"
                                  >
                                    Buka Audit
                                  </button> */}
                                  <button
                                    type="button"
                                    title="Hapus Laporan Opname"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setDeleteId(item.id_report);
                                      setModalDelete(true);
                                    }}
                                    className="rounded-lg border border-stroke p-1.5 text-danger transition-colors hover:bg-danger hover:text-white dark:border-strokedark"
                                  >
                                    <HiOutlineTrash className="text-sm" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Desktop Server-Side Pagination Controls */}
                  <Pagination
                    currentPage={desktopPage}
                    totalItems={totalCount}
                    itemsPerPage={pageSize}
                    onPageChange={(newPage) =>
                      fetch_data(newPage, keyword, false, pageSize)
                    }
                    onItemsPerPageChange={(newSize) => {
                      setPageSize(newSize);
                      fetch_data(1, keyword, false, newSize);
                    }}
                    pageSizeOptions={[10, 15, 25, 50]}
                    itemLabel="laporan"
                  />
                </div>
              </PageCardLimited>
            </div>
          </DefaultLayout>
        )}

        {/* Modal Generate Opname Baru */}
        <CustomModal
          isOpen={modalNew}
          onClose={() => setModalNew(false)}
          closeDisabled={ongenerate}
          icon={<HiOutlineClipboardDocumentCheck />}
          title="Generate Laporan Stock Opname"
          subtitle="Hitung otomatis saldo awal, mutasi masuk/keluar, dan saldo akhir"
          maxWidth="max-w-lg"
          footer={
            <SubmitButton
              label="Generate Laporan"
              loadingLabel="Generating..."
              loading={ongenerate}
              disabled={!startDate || !endDate || !branch}
              onClick={create_new}
            />
          }
        >
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-black dark:text-white">
                Branch <span className="text-danger">*</span>
              </label>
              <select
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full rounded-lg border border-stroke bg-white px-3 py-2 text-xs text-black outline-none transition focus:border-primary dark:border-strokedark dark:bg-boxdark dark:text-white"
              >
                <option value="">-- Pilih Branch --</option>
                <option value="DPS">DPS</option>
                <option value="TBN">TBN</option>
                <option value="ALL">Semua Branch</option>
              </select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormInput
                label="Tanggal Mulai"
                required
                type="date"
                value={startDate}
                onChange={(val) => setStartDate(val)}
              />

              <FormInput
                label="Tanggal Akhir"
                required
                type="date"
                value={endDate}
                onChange={(val) => setEndDate(val)}
              />
            </div>
          </div>
        </CustomModal>

        {/* Modal Konfirmasi Hapus */}
        <CustomModal
          isOpen={modalDelete}
          onClose={() => setModalDelete(false)}
          closeDisabled={deleting}
          icon={<HiOutlineTrash className="text-danger" />}
          title="Konfirmasi Hapus Laporan"
          subtitle="Tindakan ini tidak dapat dibatalkan"
          maxWidth="max-w-md"
          footer={
            <SubmitButton
              label="Hapus Laporan"
              loadingLabel="Menghapus..."
              variant="danger"
              loading={deleting}
              onClick={handleDelete}
            />
          }
        >
          <p className="text-xs text-body dark:text-bodydark">
            Apakah Anda yakin ingin menghapus laporan stock opname{" "}
            <span className="font-mono font-bold text-black dark:text-white">
              {deleteId}
            </span>
            ?
          </p>
        </CustomModal>
      </div>
    </UserAuth>
  );
}
