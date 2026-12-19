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
import { PageCardLimited } from "@/components/card";
import { CardSkeleton, TableSkeleton } from "@/components/loader";
import { formatDate } from "@/utils/dateformat";

// Icons
import {
  HiArrowLeft,
  HiOutlineSearch,
  HiOutlinePlus,
  HiOutlineDocumentText,
  HiOutlineArrowRight,
} from "react-icons/hi";
import { BsCartPlus, BsBoxSeam } from "react-icons/bs";
import { HiOutlineArrowDownTray } from "react-icons/hi2";

export default function PartOrder() {
  const router = useRouter();
  const isSmallScreen = useMediaQuery({ query: "(max-width: 640px)" });

  const [orderData, setOrderData] = useState([]);
  const [loader, setLoader] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [isClient, setIsClient] = useState(false);
  const [modalStockIn, setModalStockIn] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  // Server Pagination
  const [pageSize, setPageSize] = useState(15);
  const [mobilePage, setMobilePage] = useState(1);
  const [desktopPage, setDesktopPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [hasMoreMobile, setHasMoreMobile] = useState(false);
  const observerTarget = useRef(null);
  const searchTimeoutRef = useRef(null);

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
      const response = await axios.post("/api/getorder", {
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

  if (!isClient) return null;

  return (
    <UserAuth>
      <div className="min-h-screen bg-whiten text-body dark:bg-boxdark-2 dark:text-bodydark">
        {isSmallScreen ? (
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
                      Order Pengadaan (DPM)
                    </h1>
                    <span className="text-[11px] text-body dark:text-bodydark">
                      {totalCount} order tercatat
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setModalStockIn(true)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-sm transition-all hover:bg-opacity-90"
                  title="Buat Order Baru"
                >
                  <BsCartPlus className="text-lg" />
                </button>
              </div>

              {/* Search Bar */}
              <FormInput
                value={keyword}
                type="text"
                onChange={handleSearchChange}
                onKeyDown={handleSearchKeyDown}
                onClear={handleClearSearch}
                placeholder="Cari ID register, DPM, pemohon..."
                icon={<HiOutlineSearch />}
              />
            </div>

            {/* List of Orders */}
            <div className="space-y-2.5 p-4">
              {loader && orderData.length === 0 ? (
                <CardSkeleton count={5} />
              ) : orderData.length === 0 ? (
                <div className="rounded-2xl border border-stroke bg-white p-8 text-center text-xs text-body dark:border-strokedark dark:bg-boxdark dark:text-bodydark">
                  <BsBoxSeam className="mx-auto mb-2 text-3xl opacity-20" />
                  Tidak ada data order pengadaan.
                </div>
              ) : (
                <>
                  {orderData.map((item, index) => {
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
                  })}

                  {/* Infinite scroll observer target */}
                  <div
                    ref={observerTarget}
                    className="py-2 text-center text-xs text-body dark:text-bodydark"
                  >
                    {loadingMore && (
                      <div className="flex items-center justify-center gap-2">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
                        <span>Memuat 15 order berikutnya...</span>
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
                    Daftar Permohonan Material
                  </h1>
                  <p className="text-xs text-body dark:text-bodydark">
                    Status pengadaan suku cadang dan penerimaan barang masuk ke
                    gudang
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
                        placeholder="Cari ID order, DPM, pemohon..."
                        icon={<HiOutlineSearch />}
                      />
                    </div>

                    <OptionDropdown
                      label="Option"
                      items={[
                        {
                          label: "Stock In",
                          icon: (
                            <HiOutlineArrowDownTray className="text-success" />
                          ),
                          onClick: () => setModalStockIn(true),
                        },
                      ]}
                    />
                  </div>

                  <div className="overflow-x-clip">
                    <table className="w-full table-auto text-left text-xs">
                      <thead className="shadow-xs sticky top-[70px] z-20 bg-slate-100 dark:bg-boxdark-2">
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
                          {/* <th className="bg-slate-100 px-4 py-3 text-center font-semibold dark:bg-boxdark-2">
                            Aksi
                          </th> */}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stroke dark:divide-strokedark">
                        {loader && orderData.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="p-0">
                              <TableSkeleton rows={8} cols={7} />
                            </td>
                          </tr>
                        ) : orderData.length === 0 ? (
                          <tr>
                            <td
                              colSpan={7}
                              className="py-8 text-center text-body dark:text-bodydark"
                            >
                              Tidak ada data order pengadaan.
                            </td>
                          </tr>
                        ) : (
                          orderData.map((item, index) => {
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
                                {/* <td className="px-4 py-3 text-center">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedOrderId(item.id_register);
                                    }}
                                    className="rounded-lg border border-stroke px-2.5 py-1 text-[11px] font-semibold text-primary transition-colors hover:bg-primary hover:text-white dark:border-strokedark"
                                  >
                                    Rincian
                                  </button>
                                </td> */}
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
                      fetch_data(newPage, keyword, false, pageSize)
                    }
                    onItemsPerPageChange={(newSize) => {
                      setPageSize(newSize);
                      fetch_data(1, keyword, false, newSize);
                    }}
                    pageSizeOptions={[10, 15, 25, 50]}
                    itemLabel="order"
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
          onSuccess={() => fetch_data(desktopPage, keyword, false, pageSize)}
        />

        {/* Modal Rincian & Penerimaan Order */}
        <OrderDetailModal
          isOpen={Boolean(selectedOrderId)}
          idRegister={selectedOrderId}
          onClose={() => setSelectedOrderId(null)}
          onSuccess={() => fetch_data(desktopPage, keyword, false, pageSize)}
        />
      </div>
    </UserAuth>
  );
}
