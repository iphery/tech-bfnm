"use client";
import React, { useEffect, useState, useRef, useCallback } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { useMediaQuery } from "react-responsive";
import DefaultLayout from "@/components/Layouts/DefaultLayout";
import UserAuth from "@/components/auth";
import { CommonInput } from "@/components/input";
import { FormInput } from "@/components/FormInput";
import { CommonButtonFull } from "@/components/button";
import { PageCardLimited } from "@/components/card";
import { PageLoader, CardSkeleton, TableSkeleton } from "@/components/loader";
import Pagination from "@/components/Pagination";
import OptionDropdown from "@/components/OptionDropdown";
import StockInModal from "@/components/StockInModal";
import StockOutModal from "@/components/StockOutModal";
import PartsSimulationModal from "@/components/PartsSimulationModal";
import { CustomModal } from "@/components/modal";
import { NotifySuccess, NotifyError } from "@/utils/notify";
import { useProvider } from "@/app/appcontext";

// Icons
import {
  HiOutlineSearch,
  HiOutlinePlus,
  HiOutlineCube,
  HiOutlineLocationMarker,
  HiOutlineTag,
  HiOutlineArrowRight,
  HiArrowLeft,
  HiOutlineX,
} from "react-icons/hi";
import {
  HiOutlineWrenchScrewdriver,
  HiOutlineArrowDownTray,
  HiOutlineArrowUpTray,
  HiOutlineDocumentText,
  HiOutlineChartBar,
  HiOutlinePlusCircle,
  HiOutlineCalculator,
} from "react-icons/hi2";
import { BsCartPlus, BsBoxSeam } from "react-icons/bs";
import { MdAddToPhotos } from "react-icons/md";

export default function ListPart() {
  const router = useRouter();
  const [isClient, setIsClient] = useState(false);
  const isSmallScreen = useMediaQuery({ query: "(max-width: 640px)" });

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [modalNewPart, setModalNewPart] = useState(false);
  const [modalStockIn, setModalStockIn] = useState(false);
  const [modalStockOut, setModalStockOut] = useState(false);
  const [modalSimulation, setModalSimulation] = useState(false);
  const [simulationItems, setSimulationItems] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [branchFilter, setBranchFilter] = useState("ALL");

  // Server-side pagination
  const [page, setPage] = useState(1);
  const [desktopPage, setDesktopPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [displayedParts, setDisplayedParts] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const observerTarget = useRef(null);
  const searchTimeoutRef = useRef(null);

  const [inputNewData, setInputNewData] = useState({
    description: "",
    vendor_code: "",
    unit: "",
    location: "",
    remark: "",
    branch: "",
  });

  const [inputNewDataError, setInputNewDataError] = useState({
    descriptionError: false,
    codeError: false,
    unitError: false,
    locationError: false,
    remarkError: false,
    branchError: false,
  });

  const [onloadNew, setOnloadNew] = useState(false);
  const [userLevel, setUserLevel] = useState("");

  const syncUrlParams = (qVal, pageVal, branchVal) => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    if (qVal) params.set("q", qVal);
    if (qVal || (branchVal && branchVal !== "ALL") || pageVal > 1) {
      params.set("page", String(pageVal || 1));
    }
    if (branchVal && branchVal !== "ALL") params.set("branch", branchVal);
    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, "", nextUrl);
  };

  // True Server-Side Fetch
  const fetch_data = async (
    targetPage = 1,
    searchKeyword = keyword,
    isAppend = false,
    targetPerPage = pageSize,
    targetBranch = branchFilter,
  ) => {
    if (!isAppend) {
      syncUrlParams(searchKeyword, targetPage, targetBranch);
    }
    if (isAppend) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }

    try {
      const response = await axios.post("/api/stocklist", {
        page: targetPage,
        per_page: targetPerPage,
        search: searchKeyword,
        paginate: true,
        branch: targetBranch === "ALL" ? "" : targetBranch,
      });

      if (response.status === 200) {
        const array = response.data["response"] || [];
        const pagination = response.data["pagination"] || {};

        if (isAppend) {
          setDisplayedParts((prev) => [...prev, ...array]);
        } else {
          setDisplayedParts(array);
        }

        setPage(targetPage);
        setDesktopPage(targetPage);
        setTotalPages(pagination.total_pages || 1);
        setTotalCount(pagination.total || 0);
        setHasMore(Boolean(pagination.has_more));
      }
    } catch (e) {
      console.error("fetch_data stocklist error:", e);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    const user = localStorage.getItem("info");
    if (user) {
      try {
        const parseUser = JSON.parse(user);
        setUserLevel(parseUser[0]?.Level ?? "");
      } catch (err) {
        console.error(err);
      }
    }

    let initQ = "";
    let initPage = 1;
    let initBranch = "ALL";
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      initQ = params.get("q") || "";
      initPage = Math.max(1, parseInt(params.get("page"), 10) || 1);
      const b = (params.get("branch") || "").toUpperCase();
      if (b === "DPS" || b === "TBN") initBranch = b;
    }

    setKeyword(initQ);
    setBranchFilter(initBranch);
    setDesktopPage(initPage);
    setPage(initPage);
    fetch_data(initPage, initQ, false, pageSize, initBranch);
    setIsClient(true);
  }, []);

  // Handle Search (submit on Enter)
  const handleSearchChange = (val) => {
    setKeyword(val);
    syncUrlParams(val, 1, branchFilter);
  };

  const handleClearSearch = () => {
    setKeyword("");
    fetch_data(1, "", false, pageSize, branchFilter);
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      fetch_data(1, keyword, false, pageSize, branchFilter);
    }
  };

  const handleBranchChange = (nextBranch) => {
    setBranchFilter(nextBranch);
    fetch_data(1, keyword, false, pageSize, nextBranch);
  };

  // Infinite Scroll Observer for Mobile
  const handleObserver = useCallback(
    (entries) => {
      const [target] = entries;
      if (target.isIntersecting && hasMore && !loading && !loadingMore) {
        fetch_data(page + 1, keyword, true, pageSize, branchFilter);
      }
    },
    [hasMore, loading, loadingMore, page, keyword, pageSize, branchFilter],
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

  if (userLevel !== "" && parseInt(userLevel) > 3) {
    return (
      <UserAuth>
        <div className="flex min-h-screen flex-col items-center justify-center bg-whiten p-6 text-center text-black dark:bg-boxdark-2 dark:text-white">
          <div className="max-w-md rounded-2xl border border-stroke bg-white p-8 shadow-sm dark:border-strokedark dark:bg-boxdark">
            <BsBoxSeam className="mx-auto mb-3 text-4xl text-warning" />
            <h2 className="mb-1 text-lg font-bold">
              Akses Khusus Tim Pemeliharaan
            </h2>
            <p className="mb-5 text-xs leading-relaxed text-body dark:text-bodydark">
              Menu inventaris dan suku cadang hanya dapat diakses oleh teknisi
              dan tim pemeliharaan.
            </p>
            <button
              type="button"
              onClick={() => router.push("/")}
              className="rounded-xl bg-primary px-5 py-2.5 text-xs font-semibold text-white shadow hover:bg-opacity-90"
            >
              Kembali ke Beranda
            </button>
          </div>
        </div>
      </UserAuth>
    );
  }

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
                    onClick={() => router.push("/")}
                    className="bg-gray-100 hover:bg-gray-200 flex h-9 w-9 items-center justify-center rounded-xl text-black dark:bg-meta-4 dark:text-white"
                  >
                    <HiArrowLeft className="text-lg" />
                  </button>
                  <div>
                    <h1 className="text-base font-bold leading-none text-black dark:text-white">
                      Suku Cadang & Stok
                    </h1>
                    <span className="text-[11px] text-body dark:text-bodydark">
                      {totalCount} item terdaftar
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setModalNewPart(true)}
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-sm transition-all hover:bg-opacity-90"
                    title="Tambah Part Baru"
                  >
                    <HiOutlinePlus className="text-lg" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalStockOut(true)}
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-warning/15 text-warning transition-all hover:bg-warning/25"
                    title="Stock Out"
                  >
                    <BsCartPlus className="text-lg" />
                  </button>
                </div>
              </div>

              {/* Search Bar */}
              <FormInput
                value={keyword}
                type="text"
                onChange={handleSearchChange}
                onKeyDown={handleSearchKeyDown}
                placeholder="Cari suku cadang, lalu tekan Enter..."
                icon={<HiOutlineSearch />}
                rightAction={
                  keyword.length > 1 ? (
                    <button
                      type="button"
                      onClick={handleClearSearch}
                      title="Hapus pencarian"
                      className="flex h-5 w-5 items-center justify-center rounded-full text-body transition hover:bg-gray-200 hover:text-black dark:text-bodydark dark:hover:bg-meta-4 dark:hover:text-white"
                    >
                      <HiOutlineX className="h-3.5 w-3.5" />
                    </button>
                  ) : null
                }
              />
            </div>

            {/* Quick Filter & Shortcuts (Hanya untuk Level <= 2) */}
            {parseInt(userLevel) <= 2 && (
              <div className="scrollbar-none flex items-center gap-2 overflow-x-auto px-4 py-2 text-xs">
                <button
                  type="button"
                  onClick={() => router.push("/partsusage")}
                  className="flex shrink-0 items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 font-semibold text-primary shadow-sm dark:bg-primary/20 dark:text-primary"
                >
                  <HiOutlineChartBar className="text-sm text-primary" />
                  <span>Summary Penggunaan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setModalStockIn(true)}
                  className="flex shrink-0 items-center gap-1.5 rounded-full border border-stroke bg-white px-3 py-1.5 font-medium text-black shadow-sm dark:border-strokedark dark:bg-boxdark dark:text-white"
                >
                  <HiOutlineArrowDownTray className="text-success" />
                  <span>Stock In</span>
                </button>
                <button
                  type="button"
                  onClick={() => setModalStockOut(true)}
                  className="flex shrink-0 items-center gap-1.5 rounded-full border border-stroke bg-white px-3 py-1.5 font-medium text-black shadow-sm dark:border-strokedark dark:bg-boxdark dark:text-white"
                >
                  <HiOutlineArrowUpTray className="text-warning" />
                  <span>Stock Out</span>
                </button>
                <button
                  type="button"
                  onClick={() => router.push("/partsorder")}
                  className="flex shrink-0 items-center gap-1.5 rounded-full border border-stroke bg-white px-3 py-1.5 font-medium text-black shadow-sm dark:border-strokedark dark:bg-boxdark dark:text-white"
                >
                  <HiOutlineDocumentText className="text-primary" />
                  <span>PO Order</span>
                </button>
                <button
                  type="button"
                  onClick={() => router.push("/partstransaction")}
                  className="flex shrink-0 items-center gap-1.5 rounded-full border border-stroke bg-white px-3 py-1.5 font-medium text-black shadow-sm dark:border-strokedark dark:bg-boxdark dark:text-white"
                >
                  <BsBoxSeam className="text-meta-5" />
                  <span>Mutasi Stok</span>
                </button>
              </div>
            )}

            {/* List of Spare Part Cards */}
            <div className="space-y-2.5 p-4">
              {loading && displayedParts.length === 0 ? (
                <CardSkeleton count={5} />
              ) : displayedParts.length === 0 ? (
                <div className="rounded-2xl border border-stroke bg-white p-8 text-center dark:border-strokedark dark:bg-boxdark">
                  <BsBoxSeam className="mx-auto mb-2 text-3xl opacity-20" />
                  <span className="text-xs text-body dark:text-bodydark">
                    Tidak ada suku cadang yang cocok dengan pencarian.
                  </span>
                </div>
              ) : (
                displayedParts.map((item, index) => {
                  const available = Number(item["available_quantity"] || 0);
                  return (
                    <div
                      key={index}
                      onClick={() => router.push(`/parts/${item["id_part"]}`)}
                      className="group cursor-pointer rounded-2xl border border-stroke bg-white p-3.5 shadow-sm transition-all hover:border-primary hover:shadow active:scale-[0.99] dark:border-strokedark dark:bg-boxdark dark:hover:border-primary"
                    >
                      <div className="mb-1.5 flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-sm font-bold leading-tight text-black dark:text-white">
                            {item["description"]}
                          </h3>
                          {item["vendor_code"] && (
                            <span className="font-mono text-[11px] text-body dark:text-bodydark">
                              Part No: {item["vendor_code"]}
                            </span>
                          )}
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            available > 0
                              ? "bg-success/15 text-success"
                              : "bg-danger/15 text-danger"
                          }`}
                        >
                          {available} {item["unit"] || "pcs"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between border-t border-stroke/60 pt-2 text-[11px] text-body dark:border-strokedark/60 dark:text-bodydark">
                        <div className="flex items-center gap-1.5">
                          <HiOutlineLocationMarker className="text-xs text-primary" />
                          <span>{item["location"] || "Lokasi -"}</span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.2 font-mono text-[10px] font-bold text-black dark:bg-meta-4 dark:text-white">
                            {item["branch"] || "DPS"}
                          </span>
                        </div>
                        {item["remark"] && (
                          <span className="max-w-[150px] truncate italic opacity-80">
                            {item["remark"]}
                          </span>
                        )}
                        <HiOutlineArrowRight className="text-xs transition-transform group-hover:translate-x-1" />
                      </div>
                    </div>
                  );
                })
              )}

              {/* Infinite Scroll Trigger */}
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
                    Manajemen Stok & Suku Cadang
                  </h1>
                  <p className="text-xs text-body dark:text-bodydark">
                    Katalog inventory suku cadang dan pemantauan pergerakan stok
                    barang
                  </p>
                </div>
              </div>

              {/* Data Table Card */}
              <PageCardLimited>
                <div className="space-y-4">
                  {/* Search Bar, Branch Filter & Option Menu */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stroke pb-4 dark:border-strokedark">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="w-full sm:w-80">
                        <FormInput
                          value={keyword}
                          type="text"
                          onChange={handleSearchChange}
                          onKeyDown={handleSearchKeyDown}
                          placeholder="Cari deskripsi, kode part, lalu tekan Enter..."
                          icon={<HiOutlineSearch />}
                          rightAction={
                            keyword.length > 1 ? (
                              <button
                                type="button"
                                onClick={handleClearSearch}
                                title="Hapus pencarian"
                                className="flex h-5 w-5 items-center justify-center rounded-full text-body transition hover:bg-gray-200 hover:text-black dark:text-bodydark dark:hover:bg-meta-4 dark:hover:text-white"
                              >
                                <HiOutlineX className="h-3.5 w-3.5" />
                              </button>
                            ) : null
                          }
                        />
                      </div>

                      <OptionDropdown
                        label={
                          branchFilter === "ALL"
                            ? "Semua Branch"
                            : `Branch: ${branchFilter}`
                        }
                        icon={null}
                        align="left"
                        widthClass="w-44"
                        items={[
                          {
                            label: "Semua Branch",
                            onClick: () => handleBranchChange("ALL"),
                          },
                          {
                            label: "DPS",
                            onClick: () => handleBranchChange("DPS"),
                          },
                          {
                            label: "TBN",
                            onClick: () => handleBranchChange("TBN"),
                          },
                        ]}
                      />
                    </div>

                    {parseInt(userLevel) <= 2 && (
                      <OptionDropdown
                        label="Option"
                        items={[
                          {
                            label: "Tambah Part Baru",
                            icon: <HiOutlinePlusCircle className="text-primary" />,
                            onClick: () => setModalNewPart(true),
                          },
                          {
                            label: "Stock In",
                            icon: (
                              <HiOutlineArrowDownTray className="text-success" />
                            ),
                            onClick: () => setModalStockIn(true),
                          },
                          {
                            label: "Stock Out",
                            icon: <BsCartPlus className="text-warning" />,
                            onClick: () => setModalStockOut(true),
                          },
                          {
                            label: "Simulasi Kebutuhan",
                            icon: <HiOutlineCalculator className="text-meta-5" />,
                            onClick: () => setModalSimulation(true),
                          },
                        ]}
                      />
                    )}
                  </div>

                  {/* Table */}
                  <div className="overflow-x-clip">
                    <table className="w-full table-auto text-left text-xs">
                      <thead className="sticky top-[70px] z-20 bg-slate-100 shadow-xs dark:bg-boxdark-2">
                        <tr className="border-b border-stroke text-body dark:border-strokedark dark:text-bodydark">
                          <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                            Deskripsi Suku Cadang
                          </th>
                          <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                            Part No / Detail
                          </th>
                          <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">Remark</th>
                          <th className="bg-slate-100 px-4 py-3 text-center font-semibold dark:bg-boxdark-2">
                            Stok Tersedia
                          </th>
                          <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">Satuan</th>
                          <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                            Lokasi Simpan
                          </th>
                          <th className="bg-slate-100 px-4 py-3 text-center font-semibold dark:bg-boxdark-2">
                            Branch
                          </th>
                          <th className="bg-slate-100 px-4 py-3 text-center font-semibold dark:bg-boxdark-2">
                            Aksi
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stroke dark:divide-strokedark">
                        {loading && displayedParts.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="p-0">
                              <TableSkeleton rows={8} cols={8} />
                            </td>
                          </tr>
                        ) : displayedParts.length === 0 ? (
                          <tr>
                            <td
                              colSpan={8}
                              className="py-8 text-center text-body dark:text-bodydark"
                            >
                              Tidak ada suku cadang yang sesuai kriteria
                              pencarian.
                            </td>
                          </tr>
                        ) : (
                          displayedParts.map((item, index) => {
                            const available = Number(
                              item["available_quantity"] || 0,
                            );
                            return (
                              <tr
                                key={index}
                                onClick={() =>
                                  router.push(`/parts/${item["id_part"]}`)
                                }
                                className="hover:bg-gray-50 cursor-pointer transition-colors dark:hover:bg-meta-4/10"
                              >
                                <td className="px-4 py-3 font-semibold text-black dark:text-white">
                                  {item["description"]}
                                </td>
                                <td className="font-mono px-4 py-3 text-body dark:text-bodydark">
                                  {item["vendor_code"] || "-"}
                                </td>
                                <td className="px-4 py-3 text-body dark:text-bodydark">
                                  {item["remark"] || "-"}
                                </td>
                                <td className="px-4 py-3 text-center">
                                  <span
                                    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                      available > 0
                                        ? "bg-success/15 text-success"
                                        : "bg-danger/15 text-danger"
                                    }`}
                                  >
                                    {available}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-body dark:text-bodydark">
                                  {item["unit"] || "pcs"}
                                </td>
                                <td className="px-4 py-3 text-body dark:text-bodydark">
                                  {item["location"] || "-"}
                                </td>
                                <td className="px-4 py-3 text-center">
                                  <span
                                    className={`inline-block rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                                      (item["branch"] || "DPS") === "TBN"
                                        ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300"
                                        : "bg-slate-100 text-slate-700 dark:bg-meta-4 dark:text-white"
                                    }`}
                                  >
                                    {item["branch"] || "DPS"}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-center">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      router.push(`/parts/${item["id_part"]}`);
                                    }}
                                    className="rounded-lg border border-stroke px-2.5 py-1 text-[11px] font-semibold text-primary transition-colors hover:bg-primary hover:text-white dark:border-strokedark"
                                  >
                                    Detail Stok
                                  </button>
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
                      fetch_data(newPage, keyword, false, pageSize, branchFilter)
                    }
                    onItemsPerPageChange={(newSize) => {
                      setPageSize(newSize);
                      fetch_data(1, keyword, false, newSize, branchFilter);
                    }}
                    pageSizeOptions={[10, 15, 25, 50]}
                    itemLabel="item"
                  />
                </div>
              </PageCardLimited>
            </div>
          </DefaultLayout>
        )}

        {/* Modal Stock In */}
        <StockInModal
          isOpen={modalStockIn}
          initialItems={simulationItems}
          onClose={() => {
            setModalStockIn(false);
            setSimulationItems([]);
          }}
          onSuccess={() => fetch_data(desktopPage, keyword, false, pageSize)}
        />

        {/* Modal Stock Out */}
        <StockOutModal
          isOpen={modalStockOut}
          onClose={() => setModalStockOut(false)}
          onSuccess={() => fetch_data(desktopPage, keyword, false, pageSize)}
        />

        {/* Modal Simulasi Kebutuhan */}
        <PartsSimulationModal
          isOpen={modalSimulation}
          onClose={() => setModalSimulation(false)}
          onProceedToDPM={(items) => {
            setSimulationItems(items);
            setModalSimulation(false);
            setModalStockIn(true);
          }}
        />

        {/* Modal New Part */}
        <CustomModal
          isVisible={modalNewPart}
          isSmallWidth="md"
          title="Registrasi Part Baru"
          onClose={() => setModalNewPart(false)}
        >
          <div className="space-y-4">
            <p className="border-b border-stroke/60 pb-2 text-xs text-body dark:border-strokedark/60 dark:text-bodydark">
              Lengkapi rincian suku cadang untuk dimasukkan ke dalam katalog
              master sistem inventaris.
            </p>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (onloadNew) return;
                const errState = {
                  descriptionError: !inputNewData.description.trim(),
                  codeError: !inputNewData.vendor_code.trim(),
                  unitError: !inputNewData.unit.trim(),
                  locationError: !inputNewData.location.trim(),
                  remarkError: !inputNewData.remark.trim(),
                  branchError: !inputNewData.branch,
                };
                if (Object.values(errState).some(Boolean)) {
                  setInputNewDataError(errState);
                  return;
                }

                setOnloadNew(true);
                try {
                  const res = await axios.post("/api/newpart", {
                    data: inputNewData,
                  });
                  if (res.status === 200) {
                    NotifySuccess(
                      res.data.response || "Part berhasil ditambahkan",
                    );
                    setModalNewPart(false);
                    setInputNewData({
                      description: "",
                      vendor_code: "",
                      unit: "",
                      location: "",
                      remark: "",
                      branch: "",
                    });
                    fetch_data();
                  }
                } catch (err) {
                  NotifyError("Gagal menyimpan part baru");
                } finally {
                  setOnloadNew(false);
                }
              }}
              className="space-y-3.5"
            >
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-black dark:text-white">
                  Branch <span className="text-danger">*</span>
                </label>
                <select
                  value={inputNewData.branch}
                  onChange={(e) => {
                    setInputNewData((prev) => ({
                      ...prev,
                      branch: e.target.value,
                    }));
                    if (inputNewDataError.branchError) {
                      setInputNewDataError((prev) => ({
                        ...prev,
                        branchError: false,
                      }));
                    }
                  }}
                  className={`w-full rounded-lg border bg-white px-3 py-2 text-xs text-black outline-none transition dark:bg-boxdark dark:text-white ${
                    inputNewDataError.branchError
                      ? "border-danger"
                      : "border-stroke dark:border-strokedark"
                  } focus:border-primary`}
                >
                  <option value="">-- Pilih Branch --</option>
                  <option value="DPS">DPS</option>
                  <option value="TBN">TBN</option>
                </select>
                {inputNewDataError.branchError && (
                  <span className="mt-1 block text-[10px] text-danger">
                    Branch wajib dipilih
                  </span>
                )}
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-black dark:text-white">
                  Deskripsi / Nama Part <span className="text-danger">*</span>
                </label>
                <CommonInput
                  placeholder="Contoh: Bearing 6205, Filter Oli, dsb..."
                  input={inputNewData.description}
                  onInputChange={(val) =>
                    setInputNewData((prev) => ({ ...prev, description: val }))
                  }
                  error={inputNewDataError.descriptionError}
                  errorMessage="Deskripsi wajib diisi"
                  onChg={() =>
                    setInputNewDataError((prev) => ({
                      ...prev,
                      descriptionError: false,
                    }))
                  }
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-black dark:text-white">
                  Part Number / Detail Vendor{" "}
                  <span className="text-danger">*</span>
                </label>
                <CommonInput
                  placeholder="Nomor part vendor / kode pabrikan..."
                  input={inputNewData.vendor_code}
                  onInputChange={(val) =>
                    setInputNewData((prev) => ({ ...prev, vendor_code: val }))
                  }
                  error={inputNewDataError.codeError}
                  errorMessage="Part Number wajib diisi"
                  onChg={() =>
                    setInputNewDataError((prev) => ({
                      ...prev,
                      codeError: false,
                    }))
                  }
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-black dark:text-white">
                    Satuan Unit <span className="text-danger">*</span>
                  </label>
                  <CommonInput
                    placeholder="Contoh: Pcs, Box, Ltr, Roll"
                    input={inputNewData.unit}
                    onInputChange={(val) =>
                      setInputNewData((prev) => ({ ...prev, unit: val }))
                    }
                    error={inputNewDataError.unitError}
                    errorMessage="Satuan wajib diisi"
                    onChg={() =>
                      setInputNewDataError((prev) => ({
                        ...prev,
                        unitError: false,
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-black dark:text-white">
                    Lokasi Rak / Gudang <span className="text-danger">*</span>
                  </label>
                  <CommonInput
                    placeholder="Contoh: Rak A-02, Gudang 1"
                    input={inputNewData.location}
                    onInputChange={(val) =>
                      setInputNewData((prev) => ({ ...prev, location: val }))
                    }
                    error={inputNewDataError.locationError}
                    errorMessage="Lokasi wajib diisi"
                    onChg={() =>
                      setInputNewDataError((prev) => ({
                        ...prev,
                        locationError: false,
                      }))
                    }
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-black dark:text-white">
                  Catatan / Remark <span className="text-danger">*</span>
                </label>
                <CommonInput
                  placeholder="Catatan spesifikasi / peruntukan part..."
                  input={inputNewData.remark}
                  onInputChange={(val) =>
                    setInputNewData((prev) => ({ ...prev, remark: val }))
                  }
                  error={inputNewDataError.remarkError}
                  errorMessage="Catatan wajib diisi"
                  onChg={() =>
                    setInputNewDataError((prev) => ({
                      ...prev,
                      remarkError: false,
                    }))
                  }
                />
              </div>

              <div className="flex items-center justify-end space-x-2 border-t border-stroke/60 pt-4 dark:border-strokedark/60">
                <button
                  type="button"
                  disabled={onloadNew}
                  onClick={() => setModalNewPart(false)}
                  className="rounded-lg border border-stroke px-4 py-2 text-xs font-semibold text-black hover:bg-slate-100 disabled:opacity-50 dark:border-strokedark dark:text-white dark:hover:bg-boxdark-2"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={onloadNew}
                  className="inline-flex items-center justify-center rounded-lg bg-primary px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-primary/90 disabled:opacity-50"
                >
                  {onloadNew ? (
                    <span className="inline-flex items-center space-x-1.5">
                      <span className="h-3 w-3 animate-spin rounded-full border-2 border-white border-r-transparent"></span>
                      <span>Menyimpan...</span>
                    </span>
                  ) : (
                    "Simpan Part Baru"
                  )}
                </button>
              </div>
            </form>
          </div>
        </CustomModal>
      </div>
    </UserAuth>
  );
}
