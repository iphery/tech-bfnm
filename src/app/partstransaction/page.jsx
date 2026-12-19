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
import StockInModal from "@/components/StockInModal";
import OrderDetailModal from "@/components/OrderDetailModal";
import ServiceFormModal from "@/components/ServiceFormModal";
import ServiceDetailModal from "@/components/ServiceDetailModal";
import { PageCardLimited } from "@/components/card";
import { CardSkeleton, TableSkeleton } from "@/components/loader";
import { formatDate } from "@/utils/dateformat";

// Icons
import {
  HiArrowLeft,
  HiOutlineSearch,
  HiOutlineArrowRight,
} from "react-icons/hi";
import {
  HiOutlineArrowDownTray,
  HiOutlineArrowUpTray,
  HiOutlineWrenchScrewdriver,
} from "react-icons/hi2";
import { BsBoxSeam } from "react-icons/bs";

const TABS = [
  { key: "transaction", label: "Mutasi Stok", shortLabel: "Mutasi" },
  { key: "order", label: "Order (DPM)", shortLabel: "Order" },
  { key: "service", label: "Service Luar (DPS)", shortLabel: "Service" },
];

const TAB_CONFIG = {
  transaction: {
    endpoint: "/api/gettransaction",
    searchPlaceholder: "Cari transaksi, part, tiket...",
    itemLabel: "transaksi",
    emptyText: "Tidak ada riwayat mutasi stok.",
    colSpan: 8,
  },
  order: {
    endpoint: "/api/getorder",
    searchPlaceholder: "Cari ID order, DPM, pemohon...",
    itemLabel: "order",
    emptyText: "Tidak ada data order pengadaan.",
    colSpan: 6,
  },
  service: {
    endpoint: "/api/getservice",
    searchPlaceholder: "Cari ID order, pemohon...",
    itemLabel: "order service",
    emptyText: "Tidak ada data order service.",
    colSpan: 4,
  },
};

export default function PageTransaction() {
  const router = useRouter();
  const [isClient, setIsClient] = useState(false);
  const isSmallScreen = useMediaQuery({ query: "(max-width: 640px)" });

  const [activeTab, setActiveTab] = useState("transaction");
  const [detailData, setDetailData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [keyword, setKeyword] = useState("");

  // Modals
  const [modalStockIn, setModalStockIn] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [modalServiceForm, setModalServiceForm] = useState(false);
  const [editServiceId, setEditServiceId] = useState(null);
  const [selectedServiceId, setSelectedServiceId] = useState(null);

  // Server pagination
  const [pageSize, setPageSize] = useState(15);
  const [page, setPage] = useState(1);
  const [desktopPage, setDesktopPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const observerTarget = useRef(null);
  const searchTimeoutRef = useRef(null);

  const syncUrlParams = (tabVal, qVal, pageVal) => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    params.set("tab", tabVal || "transaction");
    if (qVal) params.set("q", qVal);
    params.set("page", String(pageVal || 1));
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}?${params.toString()}`,
    );
  };

  const fetch_data = async (
    targetPage = 1,
    searchKeyword = keyword,
    isAppend = false,
    targetPerPage = pageSize,
    tab = activeTab,
  ) => {
    if (!isAppend) {
      syncUrlParams(tab, searchKeyword, targetPage);
    }
    if (isAppend) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }

    try {
      const endpoint = TAB_CONFIG[tab]?.endpoint || "/api/gettransaction";
      const response = await axios.post(endpoint, {
        page: targetPage,
        per_page: targetPerPage,
        search: searchKeyword,
        paginate: true,
      });

      if (response.status === 200) {
        const array = response.data.response || [];
        const pagination = response.data.pagination || {};

        if (isAppend) {
          setDetailData((prev) => [...prev, ...array]);
        } else {
          setDetailData(array);
        }

        setPage(targetPage);
        setDesktopPage(targetPage);
        setTotalPages(pagination.total_pages || 1);
        setTotalCount(pagination.total || 0);
        setHasMore(Boolean(pagination.has_more));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    let initialTab = "transaction";
    let initialQ = "";
    let initialPage = 1;
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      if (tabParam && TAB_CONFIG[tabParam]) {
        initialTab = tabParam;
        setActiveTab(tabParam);
      }
      const qParam = params.get("q");
      if (qParam) {
        initialQ = qParam;
        setKeyword(qParam);
      }
      const pageParam = parseInt(params.get("page"), 10);
      if (!isNaN(pageParam) && pageParam > 0) {
        initialPage = pageParam;
      }
    }
    fetch_data(initialPage, initialQ, false, pageSize, initialTab);
    setIsClient(true);
  }, []);

  const handleTabChange = (nextTab) => {
    if (nextTab === activeTab) return;
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    setActiveTab(nextTab);
    setKeyword("");
    setDetailData([]);
    setPage(1);
    setDesktopPage(1);
    setTotalCount(0);
    setHasMore(false);
    fetch_data(1, "", false, pageSize, nextTab);
  };

  const handleSearchChange = (val) => {
    setKeyword(val);
    syncUrlParams(activeTab, val, 1);
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      fetch_data(1, keyword, false, pageSize, activeTab);
    }
  };

  const handleClearSearch = () => {
    setKeyword("");
    fetch_data(1, "", false, pageSize, activeTab);
  };

  const handleObserver = useCallback(
    (entries) => {
      const [target] = entries;
      if (target.isIntersecting && hasMore && !loading && !loadingMore) {
        fetch_data(page + 1, keyword, true, pageSize, activeTab);
      }
    },
    [hasMore, loading, loadingMore, page, keyword, pageSize, activeTab],
  );

  useEffect(() => {
    const element = observerTarget.current;
    if (!element) return;
    const observer = new IntersectionObserver(handleObserver, {
      threshold: 0.2,
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [handleObserver, isSmallScreen]);

  const optionItems = [
    {
      label: "Tambah Order",
      icon: <HiOutlineArrowDownTray className="text-success" />,
      onClick: () => setModalStockIn(true),
    },
    {
      label: "Tambah Service",
      icon: <HiOutlineWrenchScrewdriver className="text-primary" />,
      onClick: () => {
        setEditServiceId(null);
        setModalServiceForm(true);
      },
    },
  ];

  const currentTabConfig = TAB_CONFIG[activeTab] || TAB_CONFIG.transaction;

  return (
    <UserAuth>
      <div className="min-h-screen bg-whiten text-body dark:bg-boxdark-2 dark:text-bodydark">
        {isClient && isSmallScreen ? (
          /* ================= MOBILE VIEW ================= */
          <div className="flex min-h-screen flex-col pb-20">
            {/* Top Bar */}
            <div className="sticky top-0 z-40 space-y-2.5 border-b border-stroke/60 bg-white/80 px-4 py-3 backdrop-blur-md dark:border-strokedark/60 dark:bg-boxdark/80">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => router.push("/parts")}
                    className="bg-gray-100 hover:bg-gray-200 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-black dark:bg-meta-4 dark:text-white"
                  >
                    <HiArrowLeft className="text-lg" />
                  </button>
                  <div className="min-w-0">
                    <h1 className="truncate text-base font-bold leading-none text-black dark:text-white">
                      Transaksi & Pengadaan
                    </h1>
                    <span className="text-[11px] text-body dark:text-bodydark">
                      {totalCount} {currentTabConfig.itemLabel} tercatat
                    </span>
                  </div>
                </div>

                <OptionDropdown label="Option" items={optionItems} />
              </div>

              {/* Mobile Tabs */}
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-boxdark-2">
                {TABS.map((tab) => {
                  const isActive = activeTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => handleTabChange(tab.key)}
                      className={`rounded-lg py-1.5 text-xs font-semibold transition-all ${
                        isActive
                          ? "bg-white text-primary shadow-sm dark:bg-boxdark dark:text-white"
                          : "text-body hover:text-black dark:text-bodydark dark:hover:text-white"
                      }`}
                    >
                      {tab.shortLabel}
                    </button>
                  );
                })}
              </div>

              {/* Search Bar */}
              <FormInput
                value={keyword}
                type="text"
                onChange={handleSearchChange}
                onKeyDown={handleSearchKeyDown}
                onClear={handleClearSearch}
                placeholder={currentTabConfig.searchPlaceholder}
                icon={<HiOutlineSearch />}
              />
            </div>

            {/* Mobile List */}
            <div className="space-y-2.5 p-4">
              {loading && detailData.length === 0 ? (
                <CardSkeleton count={5} />
              ) : detailData.length === 0 ? (
                <div className="rounded-2xl border border-stroke bg-white p-8 text-center text-xs text-body dark:border-strokedark dark:bg-boxdark dark:text-bodydark">
                  <BsBoxSeam className="mx-auto mb-2 text-3xl opacity-20" />
                  {currentTabConfig.emptyText}
                </div>
              ) : activeTab === "transaction" ? (
                detailData.map((item, index) => {
                  const isIncoming = Number(item.qty || 0) > 0;
                  return (
                    <div
                      key={index}
                      onClick={() => {
                        if (item.id_part) router.push(`/parts/${item.id_part}`);
                      }}
                      className="group cursor-pointer rounded-2xl border border-stroke bg-white p-3.5 shadow-sm transition-all hover:border-primary hover:shadow active:scale-[0.99] dark:border-strokedark dark:bg-boxdark dark:hover:border-primary"
                    >
                      <div className="mb-1.5 flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-xs font-bold text-black dark:text-white">
                            {item.description || "Tanpa Nama"}
                          </h3>
                          {item.vendor_code && (
                            <span className="font-mono text-[10px] text-body dark:text-bodydark">
                              {item.vendor_code}
                            </span>
                          )}
                        </div>

                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            isIncoming
                              ? "bg-success/15 text-success"
                              : "bg-warning/15 text-warning"
                          }`}
                        >
                          {isIncoming ? (
                            <HiOutlineArrowDownTray />
                          ) : (
                            <HiOutlineArrowUpTray />
                          )}
                          {isIncoming
                            ? `+${item.quantity}`
                            : `-${item.quantity}`}{" "}
                          {item.unit || "pcs"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between border-t border-stroke/60 pt-2 text-[11px] text-body dark:border-strokedark/60 dark:text-bodydark">
                        <span>{item.subject || item.id_asset || "-"}</span>
                        <span>{formatDate(item.date)}</span>
                      </div>
                    </div>
                  );
                })
              ) : activeTab === "order" ? (
                detailData.map((item, index) => {
                  const isOpen = Number(item.status || 0) === 0;
                  return (
                    <div
                      key={index}
                      onClick={() => setSelectedOrderId(item.id_register)}
                      className="group cursor-pointer rounded-2xl border border-stroke bg-white p-3.5 shadow-sm transition-all hover:border-primary hover:shadow active:scale-[0.99] dark:border-strokedark dark:bg-boxdark dark:hover:border-primary"
                    >
                      <div className="mb-1.5 flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <span className="font-mono block truncate text-xs font-bold text-black dark:text-white">
                            {item.id_register}
                          </span>
                          <span className="text-[11px] font-semibold text-primary">
                            DPM: {item.dpm}
                          </span>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            isOpen
                              ? "bg-warning/15 text-warning"
                              : "bg-success/15 text-success"
                          }`}
                        >
                          {isOpen ? "OPEN" : "CLOSED"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between border-t border-stroke/60 pt-2 text-[11px] text-body dark:border-strokedark/60 dark:text-bodydark">
                        <span>Pemohon: {item.requestor || "-"}</span>
                        <span>{formatDate(item.date)}</span>
                        <HiOutlineArrowRight className="text-xs transition-transform group-hover:translate-x-1" />
                      </div>
                    </div>
                  );
                })
              ) : (
                detailData.map((item, index) => {
                  const isOpen = item.status === 0;
                  return (
                    <div
                      key={index}
                      onClick={() => setSelectedServiceId(item.id_register)}
                      className="group cursor-pointer rounded-2xl border border-stroke bg-white p-3.5 shadow-sm transition-all hover:border-primary hover:shadow active:scale-[0.99] dark:border-strokedark dark:bg-boxdark dark:hover:border-primary"
                    >
                      <div className="mb-1.5 flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <span className="font-mono block truncate text-xs font-bold text-black dark:text-white">
                            {item.id_register}
                          </span>
                          <span className="text-[11px] text-body dark:text-bodydark">
                            Pemohon: {item.requestor || item.Name || "-"}
                          </span>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            isOpen
                              ? "bg-warning/15 text-warning"
                              : "bg-success/15 text-success"
                          }`}
                        >
                          {isOpen ? "PROSES" : "SELESAI"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between border-t border-stroke/60 pt-2 text-[11px] text-body dark:border-strokedark/60 dark:text-bodydark">
                        <span>
                          Dibuat: {item.requestor || item.Name || "-"}
                        </span>
                        <span>{formatDate(item.date_issued || item.date)}</span>
                        <HiOutlineArrowRight className="text-xs transition-transform group-hover:translate-x-1" />
                      </div>
                    </div>
                  );
                })
              )}

              <div ref={observerTarget} className="py-2 text-center">
                {loadingMore && (
                  <div className="mx-auto h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                )}
              </div>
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
                    Transaksi
                  </h1>
                  <p className="text-xs text-body dark:text-bodydark">
                    Rekapitulasi mutasi stok, permohonan material (DPM), dan
                    order service luar (DPS)
                  </p>
                </div>
              </div>

              {/* Table Card (15 items per page) */}
              <PageCardLimited>
                <div className="space-y-4">
                  {/* Tabs + Search + Option */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stroke pb-4 dark:border-strokedark">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-boxdark-2">
                        {TABS.map((tab) => {
                          const isActive = activeTab === tab.key;
                          return (
                            <button
                              key={tab.key}
                              type="button"
                              onClick={() => handleTabChange(tab.key)}
                              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                                isActive
                                  ? "bg-white text-primary shadow-sm dark:bg-boxdark dark:text-white"
                                  : "text-body hover:text-black dark:text-bodydark dark:hover:text-white"
                              }`}
                            >
                              {tab.label}
                            </button>
                          );
                        })}
                      </div>

                      <div className="w-full sm:w-72">
                        <FormInput
                          value={keyword}
                          type="text"
                          onChange={handleSearchChange}
                          onKeyDown={handleSearchKeyDown}
                          onClear={handleClearSearch}
                          placeholder={currentTabConfig.searchPlaceholder}
                          icon={<HiOutlineSearch />}
                        />
                      </div>
                    </div>

                    <OptionDropdown label="Option" items={optionItems} />
                  </div>

                  {/* Table */}
                  <div className="overflow-x-clip">
                    <table className="w-full table-auto text-left text-xs">
                      <thead className="shadow-xs sticky top-[70px] z-20 bg-slate-100 dark:bg-boxdark-2">
                        {activeTab === "transaction" ? (
                          <tr className="border-b border-stroke text-body dark:border-strokedark dark:text-bodydark">
                            <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                              Tanggal
                            </th>
                            <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                              Deskripsi Barang
                            </th>
                            <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                              Part No / Detail
                            </th>
                            <th className="bg-slate-100 px-4 py-3 text-center font-semibold dark:bg-boxdark-2">
                              Mutasi
                            </th>
                            <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                              Satuan
                            </th>
                            <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                              Keterangan / Tujuan
                            </th>
                            <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                              Aset
                            </th>
                            <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                              No. Tiket
                            </th>
                          </tr>
                        ) : activeTab === "order" ? (
                          <tr className="border-b border-stroke text-body dark:border-strokedark dark:text-bodydark">
                            <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                              ID Register
                            </th>
                            <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                              No. DPM
                            </th>
                            <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                              Tanggal Order
                            </th>
                            <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                              Pemohon
                            </th>
                            <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                              Penerima
                            </th>
                            <th className="bg-slate-100 px-4 py-3 text-center font-semibold dark:bg-boxdark-2">
                              Status
                            </th>
                          </tr>
                        ) : (
                          <tr className="border-b border-stroke text-body dark:border-strokedark dark:text-bodydark">
                            <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                              ID Register
                            </th>
                            <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                              Tanggal Order
                            </th>
                            <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                              Pemohon
                            </th>
                            <th className="bg-slate-100 px-4 py-3 text-center font-semibold dark:bg-boxdark-2">
                              Status Pengerjaan
                            </th>
                          </tr>
                        )}
                      </thead>
                      <tbody className="divide-y divide-stroke dark:divide-strokedark">
                        {loading && detailData.length === 0 ? (
                          <tr>
                            <td
                              colSpan={currentTabConfig.colSpan}
                              className="p-0"
                            >
                              <TableSkeleton
                                rows={8}
                                cols={currentTabConfig.colSpan}
                              />
                            </td>
                          </tr>
                        ) : detailData.length === 0 ? (
                          <tr>
                            <td
                              colSpan={currentTabConfig.colSpan}
                              className="py-8 text-center text-body dark:text-bodydark"
                            >
                              {currentTabConfig.emptyText}
                            </td>
                          </tr>
                        ) : activeTab === "transaction" ? (
                          detailData.map((item, index) => {
                            const isIncoming = Number(item.qty || 0) > 0;
                            return (
                              <tr
                                key={index}
                                onClick={() => {
                                  if (item.id_part)
                                    router.push(`/parts/${item.id_part}`);
                                }}
                                className="hover:bg-gray-50 cursor-pointer transition-colors dark:hover:bg-meta-4/10"
                              >
                                <td className="whitespace-nowrap px-4 py-3 text-black dark:text-white">
                                  {formatDate(item.date)}
                                </td>
                                <td className="px-4 py-3 font-semibold text-black dark:text-white">
                                  {item.description}
                                </td>
                                <td className="font-mono px-4 py-3 text-body dark:text-bodydark">
                                  {item.vendor_code || "-"}
                                </td>
                                <td className="px-4 py-3 text-center">
                                  <span
                                    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                      isIncoming
                                        ? "bg-success/15 text-success"
                                        : "bg-warning/15 text-warning"
                                    }`}
                                  >
                                    {isIncoming
                                      ? `+${item.quantity}`
                                      : `-${item.quantity}`}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-body dark:text-bodydark">
                                  {item.unit || "pcs"}
                                </td>
                                <td className="px-4 py-3 text-body dark:text-bodydark">
                                  {item.subject || "-"}
                                </td>
                                <td className="font-mono px-4 py-3 text-body dark:text-bodydark">
                                  {item.id_asset || "-"}
                                </td>
                                <td className="font-mono px-4 py-3 text-body dark:text-bodydark">
                                  {item.id_for || "-"}
                                </td>
                              </tr>
                            );
                          })
                        ) : activeTab === "order" ? (
                          detailData.map((item, index) => {
                            const isOpen = Number(item.status || 0) === 0;
                            return (
                              <tr
                                key={index}
                                onClick={() =>
                                  setSelectedOrderId(item.id_register)
                                }
                                className="hover:bg-gray-50 cursor-pointer transition-colors dark:hover:bg-meta-4/10"
                              >
                                <td className="font-mono px-4 py-3 font-bold text-black dark:text-white">
                                  {item.id_register}
                                </td>
                                <td className="px-4 py-3 font-semibold text-primary">
                                  {item.dpm}
                                </td>
                                <td className="whitespace-nowrap px-4 py-3 text-body dark:text-bodydark">
                                  {formatDate(item.date)}
                                </td>
                                <td className="px-4 py-3 text-black dark:text-white">
                                  {item.requestor || "-"}
                                </td>
                                <td className="px-4 py-3 text-body dark:text-bodydark">
                                  {item.receiver || "-"}
                                </td>
                                <td className="px-4 py-3 text-center">
                                  <span
                                    className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                      isOpen
                                        ? "bg-warning/15 text-warning"
                                        : "bg-success/15 text-success"
                                    }`}
                                  >
                                    {isOpen ? "OPEN" : "CLOSED"}
                                  </span>
                                </td>
                              </tr>
                            );
                          })
                        ) : (
                          detailData.map((item, index) => {
                            const isOpen = item.status === 0;
                            return (
                              <tr
                                key={index}
                                onClick={() =>
                                  setSelectedServiceId(item.id_register)
                                }
                                className="hover:bg-gray-50 cursor-pointer transition-colors dark:hover:bg-meta-4/10"
                              >
                                <td className="font-mono px-4 py-3 font-bold text-black dark:text-white">
                                  {item.id_register}
                                </td>
                                <td className="whitespace-nowrap px-4 py-3 text-body dark:text-bodydark">
                                  {formatDate(item.date_issued || item.date)}
                                </td>
                                <td className="px-4 py-3 text-black dark:text-white">
                                  {item.requestor || item.Name || "-"}
                                </td>
                                <td className="px-4 py-3 text-center">
                                  <span
                                    className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                      isOpen
                                        ? "bg-warning/15 text-warning"
                                        : "bg-success/15 text-success"
                                    }`}
                                  >
                                    {isOpen
                                      ? "PROSES PENGERJAAN"
                                      : "SELESAI / RETURN"}
                                  </span>
                                </td>
                              </tr>
                            );
                          })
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
                      fetch_data(newPage, keyword, false, pageSize, activeTab)
                    }
                    onItemsPerPageChange={(newSize) => {
                      setPageSize(newSize);
                      fetch_data(1, keyword, false, newSize, activeTab);
                    }}
                    pageSizeOptions={[10, 15, 25, 50]}
                    itemLabel={currentTabConfig.itemLabel}
                  />
                </div>
              </PageCardLimited>
            </div>
          </DefaultLayout>
        )}

        {/* Modal Stock In (Buat Order DPM Baru) */}
        <StockInModal
          isOpen={modalStockIn}
          onClose={() => setModalStockIn(false)}
          onSuccess={() =>
            fetch_data(desktopPage, keyword, false, pageSize, activeTab)
          }
        />

        {/* Modal Rincian & Penerimaan Order */}
        <OrderDetailModal
          isOpen={Boolean(selectedOrderId)}
          idRegister={selectedOrderId}
          onClose={() => setSelectedOrderId(null)}
          onSuccess={() =>
            fetch_data(desktopPage, keyword, false, pageSize, activeTab)
          }
        />

        {/* Modal Tambah / Edit Service (DPS) */}
        <ServiceFormModal
          isOpen={modalServiceForm}
          editId={editServiceId}
          onClose={() => {
            setModalServiceForm(false);
            setEditServiceId(null);
          }}
          onSuccess={() =>
            fetch_data(desktopPage, keyword, false, pageSize, activeTab)
          }
        />

        {/* Modal Rincian & Penyelesaian Service */}
        <ServiceDetailModal
          isOpen={Boolean(selectedServiceId)}
          idRegister={selectedServiceId}
          onClose={() => setSelectedServiceId(null)}
          onEdit={(id) => {
            setSelectedServiceId(null);
            setEditServiceId(id);
            setModalServiceForm(true);
          }}
          onSuccess={() =>
            fetch_data(desktopPage, keyword, false, pageSize, activeTab)
          }
        />
      </div>
    </UserAuth>
  );
}
