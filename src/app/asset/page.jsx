"use client";

import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import { useMediaQuery } from "react-responsive";
import { useRouter } from "next/navigation";
import {
  MdArrowBack,
  MdOutlineSearch,
  MdOutlineLightMode,
  MdOutlineDarkMode,
  MdOutlinePrecisionManufacturing,
  MdOutlineWarningAmber,
  MdOutlineDirectionsCar,
  MdOutlineAcUnit,
  MdOutlineComputer,
  MdOutlineLocalFireDepartment,
  MdOutlineElectricBolt,
  MdOutlineApps,
} from "react-icons/md";
import { HiOutlinePlus, HiOutlineFunnel, HiOutlineCheck } from "react-icons/hi2";
import { LiaUser } from "react-icons/lia";
import { AiTwotonePicture } from "react-icons/ai";
import DefaultLayout from "@/components/Layouts/DefaultLayout";
import UserAuth from "@/components/auth";
import { FormInput } from "@/components/FormInput";
import Pagination from "@/components/Pagination";
import OptionDropdown from "@/components/OptionDropdown";
import { PageCardLimited } from "@/components/card";
import { CardSkeleton, TableSkeleton } from "@/components/loader";
import useColorMode from "@/hooks/useColorMode";
import { IMAGE_ASSET } from "@/utils/constant";
import ModalNewAsset from "@/components/modalNewAsset";

const CATEGORIES = [
  { label: "Kendaraan", types: ["K"], icon: <MdOutlineDirectionsCar /> },
  { label: "Mesin", types: ["MP"], icon: <MdOutlinePrecisionManufacturing /> },
  { label: "AC", types: ["AC"], icon: <MdOutlineAcUnit /> },
  { label: "Komputer", types: ["PC"], icon: <MdOutlineComputer /> },
  { label: "Fire Safety", types: ["AP", "HY"], icon: <MdOutlineLocalFireDepartment /> },
  { label: "Power", types: ["PN", "FK", "ME", "GS", "KL"], icon: <MdOutlineElectricBolt /> },
  { label: "Semua", types: null, icon: <MdOutlineApps /> },
];

function resolveCategoryFromStorage() {
  if (typeof window === "undefined") return "Semua";
  try {
    const raw = localStorage.getItem("menu");
    if (!raw) return "Semua";
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr) || arr.length === 0) return "Semua";

    for (const cat of CATEGORIES) {
      if (cat.types && cat.types.some((t) => arr.includes(t))) {
        return cat.label;
      }
    }
  } catch (e) {
    console.error("Error reading stored menu:", e);
  }
  return "Semua";
}

export default function ListAsset() {
  const router = useRouter();
  const [isClient, setIsClient] = useState(false);
  const isSmallScreen = useMediaQuery({ query: "(max-width: 640px)" });
  const [colorMode, setColorMode] = useColorMode();

  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("Semua");
  const [ready, setReady] = useState(false);
  const [showModalNewAsset, setShowModalNewAsset] = useState(false);
  const [showFilterMenu, setShowFilterMenu] = useState(false);

  const observerTarget = useRef(null);
  const filterMenuRef = useRef(null);
  const activeCategoryRef = useRef(activeCategory);
  activeCategoryRef.current = activeCategory;

  const getTypesForCategory = (catLabel) => {
    const cat = CATEGORIES.find((c) => c.label === catLabel);
    return cat ? cat.types : null;
  };

  const fetchAssets = async (
    targetPage,
    catLabel,
    searchKeyword,
    isAppend = false,
    targetPerPage = pageSize
  ) => {
    if (isAppend) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }

    try {
      const types = getTypesForCategory(catLabel);
      const isAll = !types || types.length === 0;

      const res = await axios.post("/api/getallasset", {
        page: targetPage,
        per_page: targetPerPage,
        isAll: isAll ? 1 : 0,
        type: types,
        search: searchKeyword,
      });

      if (res.status === 200 && res.data.success) {
        const newItems = res.data.items || [];
        setHasMore(res.data.pagination.has_more);
        setTotal(res.data.pagination.total);

        if (isAppend) {
          setItems((prev) => [...prev, ...newItems]);
        } else {
          setItems(newItems);
        }
      }
    } catch (err) {
      console.error("Fetch assets error:", err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  // 1. Initial Load
  useEffect(() => {
    setIsClient(true);
    const isMobile = typeof window !== "undefined" && window.innerWidth <= 640;
    const initialCat = isMobile ? resolveCategoryFromStorage() : "Semua";
    setActiveCategory(initialCat);
    setReady(true);
    fetchAssets(1, initialCat, "", false, pageSize);
  }, []);

  const handleSearchKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      setPage(1);
      fetchAssets(1, activeCategory, search, false, pageSize);
    }
  };

  const handleClearSearch = () => {
    setSearch("");
    setPage(1);
    fetchAssets(1, activeCategory, "", false, pageSize);
  };

  // Close filter dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (filterMenuRef.current && !filterMenuRef.current.contains(e.target)) {
        setShowFilterMenu(false);
      }
    };
    if (showFilterMenu) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showFilterMenu]);

  const handleSelectCategory = (catLabel) => {
    setShowFilterMenu(false);
    if (activeCategory === catLabel) return;
    setActiveCategory(catLabel);
    setPage(1);
    fetchAssets(1, catLabel, search, false, pageSize);
  };

  // 3. Infinite Scroll Observer for Mobile
  useEffect(() => {
    if (!isSmallScreen || !ready) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading && !loadingMore) {
          setPage((prev) => {
            const next = prev + 1;
            fetchAssets(next, activeCategoryRef.current, search, true, pageSize);
            return next;
          });
        }
      },
      { threshold: 0.2 }
    );

    const currentTarget = observerTarget.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) observer.unobserve(currentTarget);
    };
  }, [hasMore, loading, loadingMore, search, isSmallScreen, ready, pageSize]);

  return (
    <UserAuth>
      <div className="min-h-screen bg-whiten text-body dark:bg-boxdark-2 dark:text-bodydark">
        {isClient && isSmallScreen ? (
          <div className="pb-16">
            {/* Mobile Header */}
            <header className="sticky top-0 z-40 flex items-center justify-between border-b border-stroke/60 bg-white/80 px-4 py-3 backdrop-blur-md dark:border-strokedark/60 dark:bg-boxdark/80">
              <div className="flex items-center space-x-3">
                <button
                  type="button"
                  onClick={() => router.push("/")}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-black hover:bg-gray-200 dark:bg-meta-4 dark:text-white"
                >
                  <MdArrowBack className="h-5 w-5" />
                </button>
                <div>
                  <h1 className="text-sm font-bold text-black dark:text-white">
                    Aset: {activeCategory}
                  </h1>
                  <p className="text-[11px] text-body dark:text-bodydark">
                    {total} Unit {activeCategory !== "Semua" ? activeCategory : ""} Terdaftar
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setShowModalNewAsset(true)}
                  className="flex h-9 items-center space-x-1 rounded-xl bg-primary px-2.5 text-xs font-bold text-white shadow-sm transition active:scale-95"
                  title="Tambah Aset"
                >
                  <span className="text-base leading-none">+</span>
                  <span>Aset</span>
                </button>

                <button
                  type="button"
                  onClick={() => setColorMode(colorMode === "light" ? "dark" : "light")}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-warning hover:bg-gray-200 dark:bg-meta-4"
                >
                  {colorMode === "dark" ? (
                    <MdOutlineLightMode className="h-4 w-4" />
                  ) : (
                    <MdOutlineDarkMode className="h-4 w-4" />
                  )}
                </button>
              </div>
            </header>

            {/* Search Input Bar */}
            <div className="sticky top-[57px] z-30 border-b border-stroke/60 bg-white/80 p-3 backdrop-blur-md dark:border-strokedark/60 dark:bg-boxdark/80">
              <FormInput
                value={search}
                type="text"
                onChange={setSearch}
                onKeyDown={handleSearchKeyDown}
                onClear={handleClearSearch}
                placeholder={`Cari dalam kategori ${activeCategory}...`}
                icon={<MdOutlineSearch />}
              />
            </div>

            {/* Asset Cards List */}
            <main className="p-4 space-y-2.5">
              {loading ? (
                <CardSkeleton count={5} />
              ) : items.length === 0 ? (
                <div className="rounded-2xl border border-stroke bg-white p-8 text-center text-xs text-body dark:border-strokedark dark:bg-boxdark dark:text-bodydark">
                  Tidak ada aset {activeCategory !== "Semua" ? `kategori ${activeCategory}` : ""} ditemukan.
                </div>
              ) : (
                items.map((item, index) => {
                  const mfg = item["Manufacture"] ? ` ${item["Manufacture"]}` : "";
                  const mdl = item["Model"] ? ` ${item["Model"]}` : "";
                  const isKendaraan = item["Type"] === "K";
                  const platNo = item["No"] ? String(item["No"]).trim() : "";
                  const title = isKendaraan
                    ? `${item["Manufacture"] || ""} ${item["Model"] || item["Description"] || "Kendaraan"}`.trim()
                    : `${item["Description"] || ""}${mfg}${mdl}`.trim();
                  const image = item["Image"] ? `${IMAGE_ASSET}/${item["Image"]}` : null;
                  const isBreakdown = item["Reserve"] === 1;

                  return (
                    <div
                      key={index}
                      onClick={() => router.push(`/asset/${item["ID_Asset"]}`)}
                      className="flex cursor-pointer items-center space-x-3 rounded-2xl border border-stroke bg-white p-3 shadow-sm transition hover:border-primary active:scale-[0.99] dark:border-strokedark dark:bg-boxdark"
                    >
                      {/* Image Thumbnail */}
                      <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-boxdark-2">
                        {image ? (
                          <img
                            src={image}
                            alt={title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-slate-400">
                            <AiTwotonePicture className="h-6 w-6 opacity-40" />
                          </div>
                        )}
                        {isBreakdown && (
                          <span
                            className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-white shadow"
                            title="Sedang Dalam Perbaikan"
                          >
                            <MdOutlineWarningAmber className="h-3 w-3" />
                          </span>
                        )}
                      </div>

                      {/* Content */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-black tracking-tight text-primary">
                            {item["ID_Asset"]}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {isKendaraan && platNo && (
                              <span className="rounded bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-600 dark:bg-amber-400/10 dark:text-amber-400 border border-amber-500/20">
                                {platNo}
                              </span>
                            )}
                            <span className="rounded bg-slate-100 px-1.5 py-0.2 text-[10px] font-semibold text-slate-600 dark:bg-boxdark-2 dark:text-slate-300">
                              {item["Class"] || item["Type"] || "-"}
                            </span>
                          </div>
                        </div>

                        <h3 className="mt-0.5 truncate text-xs font-bold text-black dark:text-white" title={title}>
                          {title || "Aset Tanpa Nama"}
                        </h3>

                        <div className="mt-1 flex items-center justify-between text-[11px] text-body dark:text-bodydark">
                          <span className="flex items-center truncate">
                            <LiaUser className="mr-1 h-3.5 w-3.5 flex-shrink-0" />
                            <span className="truncate">{item["User"] || "-"}</span>
                          </span>

                          <span
                            className={`rounded-full px-2 py-0.2 text-[9px] font-bold ${
                              isBreakdown
                                ? "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400"
                                : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                            }`}
                          >
                            {isBreakdown ? "Perbaikan" : "Ready"}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}

              {/* Infinite Scroll Sentinel */}
              <div ref={observerTarget} className="py-4 text-center">
                {loadingMore && (
                  <div className="inline-flex items-center space-x-2 text-xs font-medium text-body dark:text-bodydark">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-r-transparent"></div>
                    <span>Memuat aset lainnya...</span>
                  </div>
                )}
                {!hasMore && items.length > 0 && (
                  <p className="text-[11px] text-body dark:text-bodydark">Seluruh aset telah ditampilkan</p>
                )}
              </div>
            </main>
          </div>
        ) : (
          /* ================= DESKTOP VIEW ================= */
          <DefaultLayout>
            <div className="mx-auto max-w-7xl space-y-6">
              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-xl font-bold text-black dark:text-white">
                    Master Data Aset &amp; Inventaris Mesin
                  </h1>
                  <p className="text-xs text-body dark:text-bodydark">
                    Total {total} aset tercatat dalam sistem pemeliharaan
                  </p>
                </div>
              </div>

              {/* Table Card */}
              <PageCardLimited>
                <div className="space-y-4">
                  {/* Search + Filter + Option */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stroke pb-4 dark:border-strokedark">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="w-full sm:w-80">
                        <FormInput
                          value={search}
                          type="text"
                          onChange={setSearch}
                          onKeyDown={handleSearchKeyDown}
                          onClear={handleClearSearch}
                          placeholder="Cari ID, nama aset, manufaktur, model..."
                          icon={<MdOutlineSearch />}
                        />
                      </div>

                      {/* Filter Category Dropdown */}
                      <div className="relative" ref={filterMenuRef}>
                        <button
                          type="button"
                          onClick={() => setShowFilterMenu((prev) => !prev)}
                          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                            activeCategory !== "Semua"
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-stroke bg-white text-black hover:bg-gray-50 dark:border-strokedark dark:bg-boxdark dark:text-white dark:hover:bg-meta-4/20"
                          }`}
                        >
                          <HiOutlineFunnel className="text-sm" />
                          <span>
                            {activeCategory === "Semua"
                              ? "Filter"
                              : `Filter: ${activeCategory}`}
                          </span>
                        </button>

                        {showFilterMenu && (
                          <div className="absolute left-0 top-full z-30 mt-1.5 w-48 overflow-hidden rounded-xl border border-stroke bg-white py-1 shadow-lg dark:border-strokedark dark:bg-boxdark">
                            {CATEGORIES.map((cat) => {
                              const isSelected = activeCategory === cat.label;
                              return (
                                <button
                                  key={cat.label}
                                  type="button"
                                  onClick={() => handleSelectCategory(cat.label)}
                                  className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-xs transition ${
                                    isSelected
                                      ? "bg-primary/10 font-bold text-primary"
                                      : "font-medium text-black hover:bg-gray-50 dark:text-white dark:hover:bg-meta-4/20"
                                  }`}
                                >
                                  <span className="flex items-center gap-2">
                                    <span className="text-sm">{cat.icon}</span>
                                    <span>{cat.label}</span>
                                  </span>
                                  {isSelected && <HiOutlineCheck className="text-sm" />}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    <OptionDropdown
                      label="Option"
                      items={[
                        {
                          label: "Tambah Aset",
                          icon: <HiOutlinePlus className="text-primary" />,
                          onClick: () => setShowModalNewAsset(true),
                        },
                      ]}
                    />
                  </div>

                  {/* Table */}
                  <div className="overflow-x-clip">
                    <table className="w-full table-auto text-left text-xs">
                      <thead className="sticky top-[70px] z-20 bg-slate-100 shadow-xs dark:bg-boxdark-2">
                        <tr className="border-b border-stroke text-body dark:border-strokedark dark:text-bodydark">
                          <th className="bg-slate-100 py-3 px-4 font-semibold dark:bg-boxdark-2">ID Aset</th>
                          <th className="bg-slate-100 py-3 px-4 font-semibold dark:bg-boxdark-2">Deskripsi / Nama</th>
                          <th className="bg-slate-100 py-3 px-4 font-semibold dark:bg-boxdark-2">Manufaktur</th>
                          <th className="bg-slate-100 py-3 px-4 font-semibold dark:bg-boxdark-2">Model / Seri</th>
                          <th className="bg-slate-100 py-3 px-4 font-semibold dark:bg-boxdark-2">Penanggung Jawab</th>
                          <th className="bg-slate-100 py-3 px-4 font-semibold text-center dark:bg-boxdark-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stroke dark:divide-strokedark">
                        {loading ? (
                          <tr>
                            <td colSpan={6} className="p-0">
                              <TableSkeleton rows={8} cols={6} />
                            </td>
                          </tr>
                        ) : items.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-12 text-center text-body dark:text-bodydark">
                              Tidak ada aset ditemukan.
                            </td>
                          </tr>
                        ) : (
                          items.map((item, idx) => {
                            const isBreakdown = item["Reserve"] === 1;
                            const isKendaraan = item["Type"] === "K";
                            const platNo = item["No"] ? String(item["No"]).trim() : "";

                            return (
                              <tr
                                key={idx}
                                onClick={() => router.push(`/asset/${item["ID_Asset"]}`)}
                                className="cursor-pointer hover:bg-gray-50 dark:hover:bg-meta-4/10 transition-colors"
                              >
                                <td className="py-3 px-4 font-mono font-bold text-primary">
                                  {item["ID_Asset"]}
                                </td>
                                <td className="py-3 px-4 font-semibold text-black dark:text-white">
                                  <div>{item["Description"] || (isKendaraan ? "Kendaraan" : "-")}</div>
                                  {isKendaraan && platNo && (
                                    <div className="mt-0.5">
                                      <span className="inline-block rounded bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-600 dark:bg-amber-400/10 dark:text-amber-400 border border-amber-500/20">
                                        {platNo}
                                      </span>
                                    </div>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-body dark:text-bodydark">
                                  {item["Manufacture"] || "-"}
                                </td>
                                <td className="py-3 px-4 text-body dark:text-bodydark">
                                  {item["Model"] || "-"}
                                </td>
                                <td className="py-3 px-4 text-body dark:text-bodydark">
                                  {item["User"] || "-"}
                                </td>
                                <td className="py-3 px-4 text-center">
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                      isBreakdown
                                        ? "bg-warning/15 text-warning"
                                        : "bg-success/15 text-success"
                                    }`}
                                  >
                                    {isBreakdown ? "Perbaikan" : "Siap Pakai"}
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
                    currentPage={page}
                    totalItems={total}
                    itemsPerPage={pageSize}
                    onPageChange={(newPage) => {
                      setPage(newPage);
                      fetchAssets(newPage, activeCategory, search, false, pageSize);
                    }}
                    onItemsPerPageChange={(newSize) => {
                      setPageSize(newSize);
                      setPage(1);
                      fetchAssets(1, activeCategory, search, false, newSize);
                    }}
                    pageSizeOptions={[10, 15, 25, 50]}
                    itemLabel="aset"
                  />
                </div>
              </PageCardLimited>
            </div>
          </DefaultLayout>
        )}

        {/* Modal Tambah Aset Baru */}
        <ModalNewAsset
          isVisible={showModalNewAsset}
          onClose={() => setShowModalNewAsset(false)}
          onSuccess={() => {
            setPage(1);
            fetchAssets(1, isSmallScreen ? activeCategory : "Semua", search, false, pageSize);
          }}
        />
      </div>
    </UserAuth>
  );
}
