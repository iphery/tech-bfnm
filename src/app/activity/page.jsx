"use client";

import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { useMediaQuery } from "react-responsive";
import DefaultLayout from "@/components/Layouts/DefaultLayout";
import UserAuth from "@/components/auth";
import { FormInput } from "@/components/FormInput";
import Pagination from "@/components/Pagination";
import OptionDropdown from "@/components/OptionDropdown";
import { PageCardLimited } from "@/components/card";
import { CardSkeleton, TableSkeleton } from "@/components/loader";
import { NotifyError } from "@/utils/notify";
import { formatDateLocal } from "@/utils/dateformat";
import { RepairStatus } from "@/utils/repairstatus";

// Icons
import {
  HiArrowLeft,
  HiOutlineCalendar,
  HiOutlineMagnifyingGlass as HiOutlineSearch,
  HiOutlineArrowPath,
  HiOutlineClock,
  HiOutlineMapPin,
  HiOutlineArrowRight,
} from "react-icons/hi2";
import { FaWrench, FaCalendarCheck } from "react-icons/fa";
import { BsBoxSeam } from "react-icons/bs";

export default function MaintenanceActivityPage() {
  const router = useRouter();
  const isSmallScreen = useMediaQuery({ query: "(max-width: 640px)" });
  const [isClient, setIsClient] = useState(false);

  // Tab State: 'CM' (Perbaikan) | 'PM' (Maintenance)
  const [activeTab, setActiveTab] = useState("CM");
  const [loading, setLoading] = useState(true);
  const [activityData, setActivityData] = useState([]);
  const [counts, setCounts] = useState({ cm: 0, pm: 0, total: 0 });

  // Filter Search & Pagination
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(15);

  // Fetch Ongoing Activities
  const fetchActivities = async () => {
    setLoading(true);
    try {
      const res = await axios.get("/api/maintenanceactivity?type=ALL");
      if (res.data?.success) {
        setActivityData(res.data.data || []);
        if (res.data.counts) {
          setCounts(res.data.counts);
        }
      } else {
        NotifyError(res.data?.error || "Gagal memuat aktivitas maintenance");
      }
    } catch (err) {
      console.error("fetchActivities error:", err);
      NotifyError("Gagal memuat data aktivitas");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActivities();
    setIsClient(true);
  }, []);

  // Filter based on active tab ('CM' or 'PM') and search query
  const filteredItems = useMemo(() => {
    const tabFiltered = activityData.filter(
      (item) => item.Maintenance_Type === activeTab
    );

    if (!searchQuery.trim()) return tabFiltered;
    const q = searchQuery.toLowerCase().trim();

    return tabFiltered.filter((item) => {
      const title =
        item.Type === "K"
          ? `${item.Manufacture || ""} ${item.Model || ""} ${item.No || ""}`
          : `${item.Description || ""} ${item.Manufacture || ""} ${item.Model || ""}`;

      return (
        String(item.ID_Request || "").toLowerCase().includes(q) ||
        String(item.ID_Asset || "").toLowerCase().includes(q) ||
        String(title || "").toLowerCase().includes(q) ||
        String(item.Problem || "").toLowerCase().includes(q) ||
        String(item.Requestor || "").toLowerCase().includes(q) ||
        String(item.tech_name || "").toLowerCase().includes(q) ||
        String(item.Location || "").toLowerCase().includes(q)
      );
    });
  }, [activityData, activeTab, searchQuery]);

  // Pagination calculation
  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredItems.slice(start, start + itemsPerPage);
  }, [filteredItems, currentPage, itemsPerPage]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setCurrentPage(1);
    setSearchQuery("");
  };

  const optionItems = [
    {
      label: "Refresh Data",
      icon: (
        <HiOutlineArrowPath
          className={`text-primary ${loading ? "animate-spin" : ""}`}
        />
      ),
      onClick: fetchActivities,
    },
    {
      label: "Jadwal Maintenance",
      icon: <HiOutlineCalendar className="text-body dark:text-bodydark" />,
      onClick: () => router.push("/schedule"),
    },
  ];

  const getItemTitle = (item) => {
    const mfg = item.Manufacture || "";
    const model = item.Model || "";
    const no = item.No || "";
    return item.Type === "K"
      ? `${mfg} ${model} ${no ? `- ${no}` : ""}`.trim()
      : `${item.Description || ""} ${mfg} ${model}`.trim();
  };

  if (!isClient) return null;

  return (
    <UserAuth>
      <div className="min-h-screen bg-whiten text-body dark:bg-boxdark-2 dark:text-bodydark">
        {isSmallScreen ? (
          /* ================= MOBILE VIEW ================= */
          <div className="flex flex-col min-h-screen pb-20">
            {/* Top Bar */}
            <div className="sticky top-0 z-40 border-b border-stroke/60 bg-white/80 px-4 py-3 backdrop-blur-md dark:border-strokedark/60 dark:bg-boxdark/80 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => router.back()}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-black hover:bg-gray-200 dark:bg-meta-4 dark:text-white"
                  >
                    <HiArrowLeft className="text-lg" />
                  </button>
                  <div className="min-w-0">
                    <h1 className="text-base font-bold text-black dark:text-white leading-none truncate">
                      Aktivitas Maintenance
                    </h1>
                    <span className="text-[11px] text-body dark:text-bodydark">
                      {counts.total || 0} tiket aktif
                    </span>
                  </div>
                </div>

                <OptionDropdown label="Option" items={optionItems} />
              </div>

              {/* Mobile Tabs */}
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-boxdark-2">
                <button
                  type="button"
                  onClick={() => handleTabChange("CM")}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-all ${
                    activeTab === "CM"
                      ? "bg-white text-primary shadow-sm dark:bg-boxdark dark:text-white"
                      : "text-body hover:text-black dark:text-bodydark dark:hover:text-white"
                  }`}
                >
                  <span>Perbaikan (CM)</span>
                  <span className="rounded-full bg-primary/10 px-1.5 py-0.2 font-mono text-[10px] font-bold text-primary">
                    {counts.cm}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleTabChange("PM")}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-all ${
                    activeTab === "PM"
                      ? "bg-white text-primary shadow-sm dark:bg-boxdark dark:text-white"
                      : "text-body hover:text-black dark:text-bodydark dark:hover:text-white"
                  }`}
                >
                  <span>Maintenance (PM)</span>
                  <span className="rounded-full bg-primary/10 px-1.5 py-0.2 font-mono text-[10px] font-bold text-primary">
                    {counts.pm}
                  </span>
                </button>
              </div>

              {/* Search Bar */}
              <FormInput
                value={searchQuery}
                type="text"
                onChange={(val) => {
                  setSearchQuery(val);
                  setCurrentPage(1);
                }}
                placeholder={`Cari tiket, aset, teknisi ${activeTab === "CM" ? "perbaikan" : "maintenance"}...`}
                icon={<HiOutlineSearch />}
              />
            </div>

            {/* Mobile Card List */}
            <div className="p-4 space-y-2.5">
              {loading ? (
                <CardSkeleton count={5} />
              ) : filteredItems.length === 0 ? (
                <div className="rounded-2xl border border-stroke bg-white p-8 text-center text-xs text-body dark:border-strokedark dark:bg-boxdark dark:text-bodydark">
                  <BsBoxSeam className="mx-auto mb-2 text-3xl opacity-20" />
                  {searchQuery
                    ? "Tidak ada aktivitas yang sesuai dengan kriteria pencarian."
                    : `Saat ini tidak ada pengerjaan ${activeTab === "CM" ? "perbaikan" : "maintenance rutin"} yang aktif.`}
                </div>
              ) : (
                filteredItems.map((item, idx) => {
                  const title = getItemTitle(item);
                  const statusObj = RepairStatus(String(item.Step)) || {
                    status: "Dalam Proses",
                    color: "bg-warning",
                  };

                  return (
                    <div
                      key={item.ID_Request || idx}
                      onClick={() => router.push(`/asset/${item.ID_Asset}`)}
                      className="group cursor-pointer rounded-2xl border border-stroke bg-white p-3.5 shadow-sm transition-all hover:border-primary hover:shadow active:scale-[0.99] dark:border-strokedark dark:bg-boxdark dark:hover:border-primary space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-primary">
                              #{item.ID_Request}
                            </span>
                            <span className="font-mono text-[10px] text-body dark:text-bodydark">
                              {item.ID_Asset}
                            </span>
                          </div>
                          <h3 className="text-xs font-bold text-black dark:text-white truncate mt-0.5">
                            {title || item.ID_Asset}
                          </h3>
                        </div>

                        <span
                          className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-bold text-white ${statusObj.color}`}
                        >
                          {statusObj.status}
                        </span>
                      </div>

                      <p className="text-[11px] text-body dark:text-bodydark line-clamp-2">
                        {item.Problem || "-"}
                      </p>

                      <div className="flex items-center justify-between border-t border-stroke/60 pt-2 text-[11px] text-body dark:border-strokedark/60 dark:text-bodydark">
                        <span className="truncate">
                          Teknisi:{" "}
                          <strong className="text-primary">
                            {item.tech_name && item.tech_name !== "-"
                              ? item.tech_name
                              : "Belum ditentukan"}
                          </strong>
                        </span>
                        <span className="shrink-0 flex items-center gap-1">
                          {formatDateLocal(item.Time_Request)}
                          <HiOutlineArrowRight className="text-xs group-hover:translate-x-1 transition-transform" />
                        </span>
                      </div>
                    </div>
                  );
                })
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
                    Aktivitas Maintenance &amp; Perbaikan
                  </h1>
                  <p className="text-xs text-body dark:text-bodydark">
                    Daftar tiket pengerjaan yang sedang berjalan (aktif) di lapangan secara real-time
                  </p>
                </div>
              </div>

              {/* Table Card */}
              <PageCardLimited>
                <div className="space-y-4">
                  {/* Tabs + Search + Option */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stroke pb-4 dark:border-strokedark">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-boxdark-2">
                        <button
                          type="button"
                          onClick={() => handleTabChange("CM")}
                          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                            activeTab === "CM"
                              ? "bg-white text-primary shadow-sm dark:bg-boxdark dark:text-white"
                              : "text-body hover:text-black dark:text-bodydark dark:hover:text-white"
                          }`}
                        >
                          <FaWrench className="text-xs" />
                          <span>Perbaikan (CM)</span>
                          <span
                            className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] font-bold ${
                              activeTab === "CM"
                                ? "bg-primary/10 text-primary"
                                : "bg-slate-200 text-slate-600 dark:bg-boxdark dark:text-bodydark"
                            }`}
                          >
                            {counts.cm}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleTabChange("PM")}
                          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                            activeTab === "PM"
                              ? "bg-white text-primary shadow-sm dark:bg-boxdark dark:text-white"
                              : "text-body hover:text-black dark:text-bodydark dark:hover:text-white"
                          }`}
                        >
                          <FaCalendarCheck className="text-xs" />
                          <span>Maintenance (PM)</span>
                          <span
                            className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] font-bold ${
                              activeTab === "PM"
                                ? "bg-primary/10 text-primary"
                                : "bg-slate-200 text-slate-600 dark:bg-boxdark dark:text-bodydark"
                            }`}
                          >
                            {counts.pm}
                          </span>
                        </button>
                      </div>

                      <div className="w-full sm:w-72">
                        <FormInput
                          value={searchQuery}
                          type="text"
                          onChange={(val) => {
                            setSearchQuery(val);
                            setCurrentPage(1);
                          }}
                          placeholder={`Cari tiket, aset, teknisi ${activeTab === "CM" ? "perbaikan" : "maintenance"}...`}
                          icon={<HiOutlineSearch />}
                        />
                      </div>
                    </div>

                    <OptionDropdown label="Option" items={optionItems} />
                  </div>

                  {/* Table */}
                  <div className="overflow-x-clip">
                    <table className="w-full table-auto text-left text-xs">
                      <thead className="sticky top-[70px] z-20 bg-slate-100 shadow-xs dark:bg-boxdark-2">
                        <tr className="border-b border-stroke text-body dark:border-strokedark dark:text-bodydark">
                          <th className="bg-slate-100 py-3 px-4 text-center font-semibold dark:bg-boxdark-2">
                            #
                          </th>
                          <th className="bg-slate-100 py-3 px-4 font-semibold dark:bg-boxdark-2">
                            No Tiket &amp; Tanggal
                          </th>
                          <th className="bg-slate-100 py-3 px-4 font-semibold dark:bg-boxdark-2">
                            Aset Mesin / Kendaraan
                          </th>
                          <th className="bg-slate-100 py-3 px-4 font-semibold dark:bg-boxdark-2">
                            Keluhan / Rencana Pekerjaan
                          </th>
                          <th className="bg-slate-100 py-3 px-4 font-semibold dark:bg-boxdark-2">
                            Requestor &amp; Teknisi
                          </th>
                          <th className="bg-slate-100 py-3 px-4 text-center font-semibold dark:bg-boxdark-2">
                            Status Pengerjaan
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stroke dark:divide-strokedark">
                        {loading ? (
                          <tr>
                            <td colSpan={6} className="p-0">
                              <TableSkeleton rows={8} cols={6} />
                            </td>
                          </tr>
                        ) : paginatedItems.length === 0 ? (
                          <tr>
                            <td
                              colSpan={6}
                              className="py-12 text-center text-body dark:text-bodydark"
                            >
                              {searchQuery
                                ? "Tidak ada aktivitas yang sesuai dengan kriteria pencarian."
                                : `Saat ini tidak ada pengerjaan ${activeTab === "CM" ? "perbaikan" : "maintenance rutin"} yang sedang aktif/berjalan.`}
                            </td>
                          </tr>
                        ) : (
                          paginatedItems.map((item, idx) => {
                            const rowIndex = (currentPage - 1) * itemsPerPage + idx + 1;
                            const title = getItemTitle(item);
                            const statusObj = RepairStatus(String(item.Step)) || {
                              status: "Dalam Proses",
                              color: "bg-warning",
                            };

                            return (
                              <tr
                                key={item.ID_Request || idx}
                                onClick={() => router.push(`/asset/${item.ID_Asset}`)}
                                className="cursor-pointer hover:bg-gray-50 dark:hover:bg-meta-4/10 transition-colors"
                              >
                                <td className="py-3 px-4 text-center font-bold text-body dark:text-bodydark">
                                  {rowIndex}
                                </td>

                                <td className="py-3 px-4">
                                  <div className="font-mono font-bold text-primary">
                                    #{item.ID_Request}
                                  </div>
                                  <div className="mt-0.5 inline-flex items-center gap-1 font-mono text-[11px] text-body dark:text-bodydark">
                                    <HiOutlineClock className="text-xs" />
                                    <span>{formatDateLocal(item.Time_Request)}</span>
                                  </div>
                                </td>

                                <td className="py-3 px-4">
                                  <div className="font-semibold text-black dark:text-white">
                                    {title || item.ID_Asset}
                                  </div>
                                  <div className="mt-0.5 flex items-center gap-2">
                                    <span className="font-mono text-[11px] font-bold text-body dark:text-bodydark">
                                      {item.ID_Asset}
                                    </span>
                                    {item.Location && (
                                      <span className="inline-flex items-center gap-0.5 rounded bg-slate-100 px-1.5 py-0.2 text-[10px] text-body dark:bg-boxdark-2 dark:text-bodydark">
                                        <HiOutlineMapPin className="text-[10px]" />
                                        <span>{item.Location}</span>
                                      </span>
                                    )}
                                  </div>
                                </td>

                                <td className="py-3 px-4">
                                  <div className="max-w-xs truncate font-medium text-black dark:text-white">
                                    {item.Problem || "-"}
                                  </div>
                                </td>

                                <td className="py-3 px-4">
                                  <div className="text-black dark:text-white">
                                    <span className="text-[10px] text-body dark:text-bodydark block">
                                      Pelapor:
                                    </span>
                                    <strong>{item.Requestor || "-"}</strong>
                                  </div>
                                  <div className="mt-1">
                                    <span className="text-[10px] text-body dark:text-bodydark block">
                                      Teknisi:
                                    </span>
                                    <span className="font-medium text-primary">
                                      {item.tech_name && item.tech_name !== "-"
                                        ? item.tech_name
                                        : "Belum ditentukan"}
                                    </span>
                                  </div>
                                </td>

                                <td className="py-3 px-4 text-center">
                                  <span
                                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold text-white shadow-2xs ${statusObj.color}`}
                                  >
                                    <span>{statusObj.status}</span>
                                  </span>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination Controls */}
                  <Pagination
                    currentPage={currentPage}
                    totalItems={filteredItems.length}
                    itemsPerPage={itemsPerPage}
                    onPageChange={setCurrentPage}
                    onItemsPerPageChange={(size) => {
                      setItemsPerPage(size);
                      setCurrentPage(1);
                    }}
                    pageSizeOptions={[10, 15, 25, 50]}
                    itemLabel="aktivitas"
                  />
                </div>
              </PageCardLimited>
            </div>
          </DefaultLayout>
        )}
      </div>
    </UserAuth>
  );
}
