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
import ServiceFormModal from "@/components/ServiceFormModal";
import ServiceDetailModal from "@/components/ServiceDetailModal";
import { PageCardLimited } from "@/components/card";
import { CardSkeleton, TableSkeleton } from "@/components/loader";
import { formatDate } from "@/utils/dateformat";

// Icons
import {
  HiArrowLeft,
  HiOutlineMagnifyingGlass as HiOutlineSearch,
  HiOutlinePlus,
  HiOutlineWrenchScrewdriver,
  HiOutlineArrowRight,
} from "react-icons/hi2";
import { BsBoxSeam } from "react-icons/bs";

export default function PartService() {
  const router = useRouter();
  const isSmallScreen = useMediaQuery({ query: "(max-width: 640px)" });

  const [orderData, setOrderData] = useState([]);
  const [loader, setLoader] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [isClient, setIsClient] = useState(false);
  const [modalServiceForm, setModalServiceForm] = useState(false);
  const [editServiceId, setEditServiceId] = useState(null);
  const [selectedServiceId, setSelectedServiceId] = useState(null);

  // Server Pagination
  const [pageSize, setPageSize] = useState(15);
  const [mobilePage, setMobilePage] = useState(1);
  const [desktopPage, setDesktopPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [hasMoreMobile, setHasMoreMobile] = useState(false);
  const observerTarget = useRef(null);
  const searchTimeoutRef = useRef(null);

  const fetch_data = async (targetPage = 1, searchKeyword = keyword, isAppend = false, targetPerPage = pageSize) => {
    if (isAppend) {
      setLoadingMore(true);
    } else {
      setLoader(true);
    }

    try {
      const response = await axios.post("/api/getservice", {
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
    [hasMoreMobile, loader, loadingMore, mobilePage, keyword]
  );

  useEffect(() => {
    const element = observerTarget.current;
    if (!element) return;
    const observer = new IntersectionObserver(handleObserver, { threshold: 0.1 });
    observer.observe(element);
    return () => observer.unobserve(element);
  }, [handleObserver]);

  if (!isClient) return null;

  return (
    <UserAuth>
      <div className="min-h-screen bg-whiten text-body dark:bg-boxdark-2 dark:text-bodydark">
        {isSmallScreen ? (
          /* ================= MOBILE VIEW ================= */
          <div className="flex flex-col min-h-screen pb-20">
            {/* Top Bar */}
            <div className="sticky top-0 z-40 border-b border-stroke/60 bg-white/80 px-4 py-3 backdrop-blur-md dark:border-strokedark/60 dark:bg-boxdark/80">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => router.push("/parts")}
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-100 text-black hover:bg-gray-200 dark:bg-meta-4 dark:text-white"
                  >
                    <HiArrowLeft className="text-lg" />
                  </button>
                  <div>
                    <h1 className="text-base font-bold text-black dark:text-white leading-none">
                      Order Service Luar
                    </h1>
                    <span className="text-[11px] text-body dark:text-bodydark">
                      {totalCount} order tercatat
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditServiceId(null);
                    setModalServiceForm(true);
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-sm hover:bg-opacity-90 transition-all"
                  title="Buat Order Service Baru"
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
                placeholder="Cari ID order, pemohon..."
                icon={<HiOutlineSearch />}
              />
            </div>

            {/* List of Services */}
            <div className="p-4 space-y-2.5">
              {loader && orderData.length === 0 ? (
                <CardSkeleton count={5} />
              ) : orderData.length === 0 ? (
                <div className="rounded-2xl border border-stroke bg-white p-8 text-center text-xs text-body dark:border-strokedark dark:bg-boxdark dark:text-bodydark">
                  <BsBoxSeam className="mx-auto text-3xl opacity-20 mb-2" />
                  Tidak ada data order service.
                </div>
              ) : (
                <>
                  {orderData.map((item, index) => {
                    const isOpen = item.status === 0;
                    return (
                      <div
                        key={index}
                        onClick={() => setSelectedServiceId(item.id_register)}
                        className="group cursor-pointer rounded-2xl border border-stroke bg-white p-3.5 shadow-sm hover:border-primary hover:shadow dark:border-strokedark dark:bg-boxdark dark:hover:border-primary transition-all active:scale-[0.99]"
                      >
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <div className="min-w-0 flex-1">
                            <span className="font-mono text-xs font-bold text-black dark:text-white block truncate">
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
                          <span>Dibuat: {item.requestor || item.Name || "-"}</span>
                          <span>{formatDate(item.date_issued || item.date)}</span>
                          <HiOutlineArrowRight className="text-xs group-hover:translate-x-1 transition-transform" />
                        </div>
                      </div>
                    );
                  })}

                  {/* Infinite scroll observer target */}
                  <div ref={observerTarget} className="py-2 text-center text-xs text-body dark:text-bodydark">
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
                    Order Service Luar (DPS)
                  </h1>
                  <p className="text-xs text-body dark:text-bodydark">
                    Status pengiriman pekerjaan bubut, rewinding, perbaikan eksternal, dan invoice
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
                        placeholder="Cari ID order, pemohon..."
                        icon={<HiOutlineSearch />}
                      />
                    </div>

                    <OptionDropdown
                      label="Option"
                      items={[
                        {
                          label: "Tambah Order Service",
                          icon: <HiOutlineWrenchScrewdriver className="text-primary" />,
                          onClick: () => {
                            setEditServiceId(null);
                            setModalServiceForm(true);
                          },
                        },
                      ]}
                    />
                  </div>

                  <div className="overflow-x-clip">
                    <table className="w-full table-auto text-left text-xs">
                      <thead className="sticky top-[70px] z-20 bg-slate-100 shadow-xs dark:bg-boxdark-2">
                        <tr className="border-b border-stroke text-body dark:border-strokedark dark:text-bodydark">
                          <th className="bg-slate-100 py-3 px-4 font-semibold dark:bg-boxdark-2">ID Register</th>
                          <th className="bg-slate-100 py-3 px-4 font-semibold dark:bg-boxdark-2">Tanggal Order</th>
                          <th className="bg-slate-100 py-3 px-4 font-semibold dark:bg-boxdark-2">Pemohon</th>
                          <th className="bg-slate-100 py-3 px-4 font-semibold text-center dark:bg-boxdark-2">Status Pengerjaan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stroke dark:divide-strokedark">
                        {loader && orderData.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="p-0">
                              <TableSkeleton rows={8} cols={4} />
                            </td>
                          </tr>
                        ) : orderData.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="py-8 text-center text-body dark:text-bodydark">
                              Tidak ada data order service.
                            </td>
                          </tr>
                        ) : (
                          orderData.map((item, index) => {
                            const isOpen = item.status === 0;
                            return (
                              <tr
                                key={index}
                                onClick={() => setSelectedServiceId(item.id_register)}
                                className="cursor-pointer hover:bg-gray-50 dark:hover:bg-meta-4/10 transition-colors"
                              >
                                <td className="py-3 px-4 font-mono font-bold text-black dark:text-white">
                                  {item.id_register}
                                </td>
                                <td className="py-3 px-4 text-body dark:text-bodydark whitespace-nowrap">
                                  {formatDate(item.date_issued || item.date)}
                                </td>
                                <td className="py-3 px-4 text-black dark:text-white">
                                  {item.requestor || item.Name || "-"}
                                </td>
                                <td className="py-3 px-4 text-center">
                                  <span
                                    className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                      isOpen
                                        ? "bg-warning/15 text-warning"
                                        : "bg-success/15 text-success"
                                    }`}
                                  >
                                    {isOpen ? "PROSES PENGERJAAN" : "SELESAI / RETURN"}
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
                    onPageChange={(newPage) => fetch_data(newPage, keyword, false, pageSize)}
                    onItemsPerPageChange={(newSize) => {
                      setPageSize(newSize);
                      fetch_data(1, keyword, false, newSize);
                    }}
                    pageSizeOptions={[10, 15, 25, 50]}
                    itemLabel="order service"
                  />
                </div>
              </PageCardLimited>
            </div>
          </DefaultLayout>
        )}

        {/* Modal Tambah / Edit Service (DPS) */}
        <ServiceFormModal
          isOpen={modalServiceForm}
          editId={editServiceId}
          onClose={() => {
            setModalServiceForm(false);
            setEditServiceId(null);
          }}
          onSuccess={() => fetch_data(desktopPage, keyword, false, pageSize)}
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
          onSuccess={() => fetch_data(desktopPage, keyword, false, pageSize)}
        />
      </div>
    </UserAuth>
  );
}
