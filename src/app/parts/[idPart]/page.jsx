"use client";
import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { useMediaQuery } from "react-responsive";
import UserAuth from "@/components/auth";
import DefaultLayout from "@/components/Layouts/DefaultLayout";
import { PageCardLimited } from "@/components/card";
import { FormInput, SearchDropdownInput } from "@/components/FormInput";
import OptionDropdown from "@/components/OptionDropdown";
import CustomModal from "@/components/CustomModal";
import SubmitButton from "@/components/SubmitButton";
import { DetailSkeleton } from "@/components/loader";
import { formatDateLocal, getLocalTimestamp } from "@/utils/dateformat";
import { NotifyError, NotifySuccess } from "@/utils/notify";
import Lightbox from "yet-another-react-lightbox";
import "yet-another-react-lightbox/styles.css";
import Webcam from "react-webcam";
import { IMAGE_SPARE_PART } from "@/utils/constant";

// Icons
import {
  HiArrowLeft,
  HiOutlineTrash,
  HiOutlineCalendar,
  HiOutlineCube,
  HiOutlineLocationMarker,
  HiOutlineTag,
} from "react-icons/hi";
import {
  HiOutlineArrowDownTray,
  HiOutlineArrowUpTray,
  HiOutlineChartBar,
  HiOutlineBuildingOffice2,
  HiOutlineArrowTrendingUp,
  HiOutlineExclamationTriangle,
  HiOutlineCheckCircle,
  HiOutlineWrenchScrewdriver,
  HiOutlinePencilSquare,
  HiOutlinePhoto,
  HiOutlineXMark,
  HiOutlineCamera,
  HiOutlineArrowPath,
  HiOutlineArrowsRightLeft,
} from "react-icons/hi2";
import { BsBoxSeam, BsShieldCheck, BsExclamationCircle } from "react-icons/bs";

// Helper to resolve image URL
function getPartImageUrl(img) {
  if (!img) return null;
  if (
    img.startsWith("http://") ||
    img.startsWith("https://") ||
    img.startsWith("data:")
  ) {
    return img;
  }
  if (img.startsWith("/images/parts/")) {
    return img;
  }
  const cleanName = img.replace(/^\/+/, "");
  return `${IMAGE_SPARE_PART}/${cleanName}`;
}

// Visual Trend Chart, Projections & Decision Component
function AnalyticsDashboard({
  analytics,
  unit = "pcs",
  isMobile = false,
  availableStock = 0,
  isImport = false,
}) {
  if (!analytics) return null;

  const maxVal = Math.max(
    ...(analytics.monthly_trend?.map((m) => m.consumed) || [0]),
    1,
  );

  const statusConfig = {
    AMAN: {
      bg: "bg-success/10 text-success border-success/30",
      pill: "bg-success text-white",
      label: "Stok Aman",
      desc: "Stok mencukupi untuk kebutuhan 1 bulan ke depan.",
    },
    DEFISIT: {
      bg: "bg-warning/10 text-warning border-warning/30",
      pill: "bg-warning text-white",
      label: "Perlu Restock",
      desc: `Disarankan restock +${analytics.suggested_reorder} ${unit} agar aman.`,
    },
    KRITIS: {
      bg: "bg-danger/10 text-danger border-danger/30",
      pill: "bg-danger text-white",
      label: "Kritis / Kurang",
      desc: `Stok kritis! Segera order minimal +${analytics.suggested_reorder} ${unit}.`,
    },
  };

  const currentStatus = statusConfig[analytics.status] || statusConfig.AMAN;

  // Import Lead Time Projections (3 & 6 Months)
  const amcVal = Number(analytics.amc || 0);
  const need3Months =
    analytics.import_projection?.need_3_months ?? Math.ceil(amcVal * 3);
  const need6Months =
    analytics.import_projection?.need_6_months ?? Math.ceil(amcVal * 6);
  const reorder3Months =
    analytics.import_projection?.suggested_reorder_3_months ??
    Math.max(0, need3Months - availableStock);
  const reorder6Months =
    analytics.import_projection?.suggested_reorder_6_months ??
    Math.max(0, need6Months - availableStock);

  return (
    <div className="space-y-4">
      {/* KPI Metric Cards */}
      <div
        className={`grid ${isMobile ? "grid-cols-2" : "grid-cols-2 lg:grid-cols-4"} gap-3`}
      >
        {/* Metric 1: Pemakaian Bulan Ini */}
        <div className="rounded-2xl border border-stroke bg-white p-3.5 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <div className="mb-2 flex items-center justify-between text-body dark:text-bodydark">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Bulan Ini
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <HiOutlineArrowTrendingUp className="text-sm" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-extrabold text-black dark:text-white">
              {analytics.current_month_usage}
            </span>
            <span className="text-xs font-semibold text-body dark:text-bodydark">
              {unit}
            </span>
          </div>
          <span className="mt-1 block text-[10px] text-body dark:text-bodydark">
            Pemakaian bulan berjalan
          </span>
        </div>

        {/* Metric 2: Rata-rata Pemakaian (AMC) */}
        <div className="rounded-2xl border border-stroke bg-white p-3.5 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <div className="mb-2 flex items-center justify-between text-body dark:text-bodydark">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Rata-rata (AMC)
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-meta-5/10 text-meta-5">
              <HiOutlineChartBar className="text-sm" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-extrabold text-black dark:text-white">
              {analytics.amc}
            </span>
            <span className="text-xs font-semibold text-body dark:text-bodydark">
              {unit}/bln
            </span>
          </div>
          <span className="mt-1 block text-[10px] text-body dark:text-bodydark">
            Rata-rata 6 bulan terakhir
          </span>
        </div>

        {/* Metric 3: Estimasi Kebutuhan Sebulan */}
        <div className="rounded-2xl border border-stroke bg-white p-3.5 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <div className="mb-2 flex items-center justify-between text-body dark:text-bodydark">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Kebutuhan / Bln
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-meta-3/10 text-meta-3">
              <BsBoxSeam className="text-sm" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-extrabold text-black dark:text-white">
              {analytics.recommended_monthly_need}
            </span>
            <span className="text-xs font-semibold text-body dark:text-bodydark">
              {unit}
            </span>
          </div>
          <span className="mt-1 block text-[10px] text-body dark:text-bodydark">
            Estimasi buffer operasional
          </span>
        </div>

        {/* Metric 4: Rekomendasi Restock */}
        <div
          className={`rounded-2xl border p-3.5 shadow-sm ${currentStatus.bg}`}
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              Keputusan Stok
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${currentStatus.pill}`}
            >
              {currentStatus.label}
            </span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-extrabold text-black dark:text-white">
              {analytics.suggested_reorder > 0
                ? `+${analytics.suggested_reorder}`
                : "Cukup"}
            </span>
            {analytics.suggested_reorder > 0 && (
              <span className="text-xs font-semibold">{unit}</span>
            )}
          </div>
          <span className="mt-1 line-clamp-1 block text-[10px] opacity-90">
            {currentStatus.desc}
          </span>
        </div>
      </div>

      {/* Import Lead Time Projections (3 & 6 Months) */}
      {(isImport ||
        analytics.is_import ||
        analytics.import_projection?.is_import) && (
        <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50/70 via-white to-blue-50/70 p-4 shadow-sm dark:border-indigo-900/60 dark:bg-meta-4/20">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 pb-2.5 dark:border-indigo-900/40">
            <div className="flex items-center gap-2">
              <span className="text-xl">🚢</span>
              <div>
                <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-950 dark:text-indigo-200">
                  Proyeksi Kebutuhan Barang Import (Lead Time 3 & 6 Bulan)
                </h4>
                <p className="text-[11px] text-body dark:text-bodydark">
                  Barang import memerlukan pemesanan buffer lebih panjang dari
                  rata-rata bulanan (AMC: {analytics.amc} {unit}/bulan)
                </p>
              </div>
            </div>
            <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
              Barang Import
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            {/* 3 Bulan Projection */}
            <div className="shadow-xs rounded-xl border border-indigo-100 bg-white/90 p-3 dark:border-indigo-950 dark:bg-boxdark">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-bold text-indigo-900 dark:text-indigo-300">
                  Kebutuhan 3 Bulan (Kuartal)
                </span>
                <span className="font-mono rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-600 dark:bg-meta-4 dark:text-indigo-400">
                  3 x AMC
                </span>
              </div>
              <div className="flex items-baseline justify-between py-1">
                <span className="text-body dark:text-bodydark">
                  Total Kebutuhan:
                </span>
                <span className="font-mono font-bold text-black dark:text-white">
                  ~{need3Months} {unit}
                </span>
              </div>
              <div className="flex items-baseline justify-between border-t border-stroke/60 pt-1.5 dark:border-strokedark/60">
                <span className="text-body dark:text-bodydark">
                  Saran Order Restock:
                </span>
                <span
                  className={`font-mono font-extrabold ${
                    reorder3Months > 0
                      ? "text-indigo-600 dark:text-indigo-400"
                      : "text-success"
                  }`}
                >
                  {reorder3Months > 0
                    ? `+${reorder3Months} ${unit}`
                    : "Stok Cukup"}
                </span>
              </div>
            </div>

            {/* 6 Bulan Projection */}
            <div className="shadow-xs rounded-xl border border-indigo-100 bg-white/90 p-3 dark:border-indigo-950 dark:bg-boxdark">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-bold text-indigo-900 dark:text-indigo-300">
                  Kebutuhan 6 Bulan (Semester)
                </span>
                <span className="font-mono rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-600 dark:bg-meta-4 dark:text-indigo-400">
                  6 x AMC
                </span>
              </div>
              <div className="flex items-baseline justify-between py-1">
                <span className="text-body dark:text-bodydark">
                  Total Kebutuhan:
                </span>
                <span className="font-mono font-bold text-black dark:text-white">
                  ~{need6Months} {unit}
                </span>
              </div>
              <div className="flex items-baseline justify-between border-t border-stroke/60 pt-1.5 dark:border-strokedark/60">
                <span className="text-body dark:text-bodydark">
                  Saran Order Restock:
                </span>
                <span
                  className={`font-mono font-extrabold ${
                    reorder6Months > 0
                      ? "text-indigo-600 dark:text-indigo-400"
                      : "text-success"
                  }`}
                >
                  {reorder6Months > 0
                    ? `+${reorder6Months} ${unit}`
                    : "Stok Cukup"}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Visual Chart: 6-Month Trend & Machine List (Combined or Grid) */}
      <div
        className={`grid ${isMobile ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-12"} gap-4`}
      >
        {/* Trend Bar Chart */}
        <div
          className={`rounded-2xl border border-stroke bg-white p-4 shadow-sm dark:border-strokedark dark:bg-boxdark ${isMobile ? "" : "lg:col-span-7"}`}
        >
          <div className="mb-4 flex items-center justify-between border-b border-stroke/60 pb-2.5 dark:border-strokedark/60">
            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                <HiOutlineChartBar className="text-base text-primary" />
                Tren Pemakaian 6 Bulan Terakhir
              </h3>
              <p className="text-[11px] text-body dark:text-bodydark">
                Frekuensi dan kuantitas barang keluar setiap bulan
              </p>
            </div>
            <span className="bg-gray-100 rounded px-2 py-0.5 text-[10px] font-bold text-body dark:bg-meta-4 dark:text-bodydark">
              Max: {maxVal} {unit}
            </span>
          </div>

          {/* Bar Chart Container */}
          <div className="flex h-44 items-end justify-between gap-2 px-1 pb-2 pt-6">
            {analytics.monthly_trend?.map((item, idx) => {
              const heightPct = Math.max(
                Math.round((item.consumed / maxVal) * 100),
                item.consumed > 0 ? 8 : 3,
              );
              const isLatest = idx === analytics.monthly_trend.length - 1;

              return (
                <div
                  key={idx}
                  className="group flex h-full flex-1 flex-col items-center justify-end"
                >
                  {/* Tooltip / Value on Top */}
                  <div className="mb-1.5 flex flex-col items-center transition-all group-hover:scale-110">
                    <span
                      className={`text-[11px] font-extrabold ${item.consumed > 0 ? "text-black dark:text-white" : "text-gray-400 dark:text-gray-600"}`}
                    >
                      {item.consumed}
                    </span>
                  </div>

                  {/* The Bar */}
                  <div className="bg-gray-100 flex h-28 w-full max-w-[36px] items-end overflow-hidden rounded-t-lg p-0.5 dark:bg-meta-4/40">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full rounded-t-md transition-all duration-500 ${
                        isLatest
                          ? "bg-gradient-to-t from-primary to-primary/80 shadow-md shadow-primary/30"
                          : item.consumed > 0
                            ? "bg-gradient-to-t from-primary/70 to-primary/50 group-hover:from-primary group-hover:to-primary/80"
                            : "bg-gray-200 dark:bg-meta-4/60"
                      }`}
                    />
                  </div>

                  {/* Label Month & Tx Count */}
                  <div className="mt-2 w-full text-center">
                    <span
                      className={`block truncate text-[10px] font-bold ${isLatest ? "text-primary" : "text-black dark:text-white"}`}
                    >
                      {item.month_label}
                    </span>
                    <span className="block truncate text-[9px] text-body dark:text-bodydark">
                      {item.tx_count > 0 ? `${item.tx_count}x ganti` : "-"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Machine Distribution List */}
        <div
          className={`rounded-2xl border border-stroke bg-white p-4 shadow-sm dark:border-strokedark dark:bg-boxdark ${isMobile ? "" : "lg:col-span-5"}`}
        >
          <div className="mb-3 flex items-center justify-between border-b border-stroke/60 pb-2.5 dark:border-strokedark/60">
            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                <HiOutlineWrenchScrewdriver className="text-base text-meta-5" />
                Dipakai di Mesin Mana Saja?
              </h3>
              <p className="text-[11px] text-body dark:text-bodydark">
                Distribusi pemakaian suku cadang pada unit mesin
              </p>
            </div>
            <span className="rounded-full bg-meta-5/10 px-2 py-0.5 text-[10px] font-bold text-meta-5">
              {analytics.machines_used?.length || 0} Mesin
            </span>
          </div>

          <div className="max-h-[190px] space-y-2 overflow-y-auto pr-1">
            {!analytics.machines_used ||
            analytics.machines_used.length === 0 ? (
              <div className="py-8 text-center text-xs text-body dark:text-bodydark">
                Belum ada riwayat penggantian part pada mesin.
              </div>
            ) : (
              analytics.machines_used.map((mach, i) => (
                <div
                  key={i}
                  className="bg-gray-50 flex items-center justify-between rounded-xl border border-stroke/40 p-2.5 text-xs dark:border-strokedark/40 dark:bg-meta-4/20"
                >
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[11px] font-bold text-primary">
                        {mach.id_asset}
                      </span>
                      {mach.asset_model && (
                        <span className="truncate text-[10px] text-body dark:text-bodydark">
                          • {mach.asset_model}
                        </span>
                      )}
                    </div>
                    <span className="block truncate text-[11px] font-semibold text-black dark:text-white">
                      {mach.asset_name || "Pemakaian Umum / Tiket"}
                    </span>
                    {mach.last_used_date && (
                      <span className="block text-[10px] text-body dark:text-bodydark">
                        Terakhir: {formatDateLocal(mach.last_used_date)}
                      </span>
                    )}
                  </div>

                  <div className="shrink-0 text-right">
                    <span className="font-mono block font-bold text-black dark:text-white">
                      {mach.total_qty} {unit}
                    </span>
                    <span className="block text-[10px] font-semibold text-meta-3">
                      {mach.times_used}x ganti
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DetailPart({ params }) {
  const router = useRouter();
  const isSmallScreen = useMediaQuery({ query: "(max-width: 640px)" });

  const [loader, setLoader] = useState(true);
  const [isClient, setIsClient] = useState(false);
  const [detailData, setDetailData] = useState({});
  const [analytics, setAnalytics] = useState(null);
  const [stockData, setStockData] = useState([]);

  // Edit Modal State
  const [editModal, setEditModal] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editDesc, setEditDesc] = useState("");
  const [editVendorCode, setEditVendorCode] = useState("");
  const [editUnit, setEditUnit] = useState("pcs");
  const [editLocation, setEditLocation] = useState("");
  const [editBranch, setEditBranch] = useState("DPS");
  const [editRemark, setEditRemark] = useState("");
  const [editStatus, setEditStatus] = useState("Aktif");
  const [editIsImport, setEditIsImport] = useState(0);
  const [editImage, setEditImage] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [openLightbox, setOpenLightbox] = useState(false);
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const webcamRef = useRef(null);

  // Camera Support & Controls
  const [hasCamera, setHasCamera] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraFacing, setCameraFacing] = useState("environment"); // "environment" (rear) or "user" (front)
  const [cameraLoading, setCameraLoading] = useState(false);

  const formatLocalDate = (date) => {
    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  };

  const getStartDate = () => {
    const d = new Date();
    d.setMonth(d.getMonth() - 2);
    return formatLocalDate(d);
  };

  const [startDate, setStartDate] = useState(getStartDate());
  const [endDate, setEndDate] = useState(formatLocalDate(new Date()));

  const [deleteOnload, setDeleteOnload] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  // Migrasi Modal State
  const [migrateModal, setMigrateModal] = useState(false);
  const [migratePartsList, setMigratePartsList] = useState([]);
  const [migrateKeyword, setMigrateKeyword] = useState("");
  const [migrateTarget, setMigrateTarget] = useState(null);
  const [migrateQty, setMigrateQty] = useState("");
  const [migrateDate, setMigrateDate] = useState(formatLocalDate(new Date()));
  const [migrateNote, setMigrateNote] = useState("");
  const [migrating, setMigrating] = useState(false);
  const migrateLockRef = useRef(false);

  const filteredMigrateParts = migratePartsList.filter((p) => {
    const q = migrateKeyword.trim().toLowerCase();
    if (!q) return true;
    return (
      String(p.description || "")
        .toLowerCase()
        .includes(q) ||
      String(p.vendor_code || "")
        .toLowerCase()
        .includes(q) ||
      String(p.branch || "DPS")
        .toLowerCase()
        .includes(q) ||
      String(p.location || "")
        .toLowerCase()
        .includes(q)
    );
  });

  const fetch_data = async () => {
    try {
      const response = await axios.post("/api/getpartdetail", {
        idPart: params.idPart,
      });
      if (response.status === 200 && response.data?.response?.length > 0) {
        setDetailData(response.data.response[0]);
        setAnalytics(response.data.analytics || null);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoader(false);
    }
  };

  const fetch_stock_data = async () => {
    try {
      const response = await axios.post("/api/getstockcard", {
        idPart: params.idPart,
        startDate: startDate,
        endDate: endDate,
      });

      if (response.status === 200) {
        const array = response.data["response"] || [];
        setStockData([...array].reverse());
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (startDate > endDate) {
      setEndDate(startDate);
    }
  }, [startDate, endDate]);

  // Detect camera hardware support
  useEffect(() => {
    if (typeof navigator !== "undefined" && navigator.mediaDevices) {
      if (navigator.mediaDevices.enumerateDevices) {
        navigator.mediaDevices
          .enumerateDevices()
          .then((devices) => {
            const hasVid = devices.some((d) => d.kind === "videoinput");
            setHasCamera(hasVid);
          })
          .catch(() => {
            setHasCamera(true);
          });
      } else if (navigator.mediaDevices.getUserMedia) {
        setHasCamera(true);
      }
    } else {
      setHasCamera(false);
    }
  }, []);

  const openEditModal = () => {
    setIsCameraActive(false);
    setEditDesc(detailData.description || "");
    setEditVendorCode(detailData.vendor_code || "");
    setEditUnit(detailData.unit || "pcs");
    setEditLocation(detailData.location || "");
    setEditBranch(detailData.branch || "DPS");
    setEditRemark(detailData.remark || "");
    setEditStatus(detailData.status || "Aktif");
    setEditIsImport(Number(detailData.is_import || 0));
    setEditImage(detailData.image || "");
    setImagePreview(getPartImageUrl(detailData.image) || "");
    setEditModal(true);
  };

  const handleCapturePhoto = () => {
    if (webcamRef.current) {
      const screenshot = webcamRef.current.getScreenshot();
      if (screenshot) {
        setEditImage(screenshot);
        setImagePreview(screenshot);
        setIsCameraActive(false);
        NotifySuccess("Foto berhasil diambil dari kamera");
      } else {
        NotifyError("Gagal mengambil gambar dari kamera. Coba lagi.");
      }
    }
  };

  const toggleCameraFacing = () => {
    setCameraFacing((prev) =>
      prev === "environment" ? "user" : "environment",
    );
  };

  const handleImageFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        NotifyError("Ukuran gambar maksimal 5MB");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditImage(reader.result);
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveEdit = async () => {
    if (!editDesc.trim()) {
      NotifyError("Deskripsi suku cadang wajib diisi");
      return;
    }

    setSavingEdit(true);
    try {
      const res = await axios.post("/api/updatepart", {
        idPart: params.idPart,
        description: editDesc,
        vendor_code: editVendorCode,
        unit: editUnit,
        location: editLocation,
        branch: editBranch,
        remark: editRemark,
        status: editStatus,
        is_import: editIsImport,
        image: editImage,
      });

      if (res.status === 200) {
        NotifySuccess("Suku cadang berhasil diperbarui");
        setEditModal(false);
        fetch_data();
      }
    } catch (e) {
      NotifyError("Gagal memperbarui suku cadang");
      console.error(e);
    } finally {
      setSavingEdit(false);
    }
  };

  const delete_part = async () => {
    setDeleteOnload(true);
    try {
      const response = await axios.post("/api/deletepart", {
        idPart: params.idPart,
      });

      if (response.status === 200) {
        const error = response.data["error"];
        const message = response.data["message"];
        if (error === 0) {
          NotifySuccess(message);
          router.push("/parts");
        } else {
          NotifyError(message);
        }
      }
    } catch (e) {
      NotifyError("Gagal menghapus suku cadang");
    } finally {
      setDeleteOnload(false);
      setDeleteConfirm(false);
    }
  };

  useEffect(() => {
    fetch_data();
    setIsClient(true);
  }, [params.idPart]);

  useEffect(() => {
    if (params.idPart && startDate && endDate) {
      fetch_stock_data();
    }
  }, [params.idPart, startDate, endDate]);

  const availableStock = Number(detailData["available"] || 0);
  const isImport = Number(detailData["is_import"] || 0) === 1;
  const partImageUrl = getPartImageUrl(detailData["image"]);

  const openMigrateModal = async () => {
    setMigrateKeyword("");
    setMigrateTarget(null);
    setMigrateQty(availableStock > 0 ? String(availableStock) : "");
    setMigrateNote("");
    setMigrateModal(true);

    try {
      const res = await axios.post("/api/stocklist", { paginate: false });
      const list = (res.data?.response || []).filter(
        (p) => p.id_part !== params.idPart,
      );
      setMigratePartsList(list);
    } catch (e) {
      console.error("Failed to fetch parts for migration:", e);
    }
  };

  const handleMigrateStock = async () => {
    if (migrateLockRef.current || migrating) return;
    if (!migrateTarget) {
      NotifyError("Pilih part tujuan migrasi terlebih dahulu");
      return;
    }
    const qtyNum = Number(migrateQty);
    if (!qtyNum || qtyNum <= 0) {
      NotifyError("Masukkan jumlah stok yang valid");
      return;
    }
    if (qtyNum > availableStock) {
      NotifyError(`Jumlah melebihi stok tersedia (${availableStock})`);
      return;
    }

    migrateLockRef.current = true;
    setMigrating(true);
    try {
      const user = localStorage.getItem("info");
      const parseUser = user ? JSON.parse(user) : [{}];
      const res = await axios.post("/api/migratepart", {
        sourceIdPart: params.idPart,
        targetIdPart: migrateTarget.id_part,
        quantity: qtyNum,
        note: migrateNote,
        uid: parseUser[0]?.Uid || "",
        clientTime: getLocalTimestamp(),
      });
      if (res.status === 200) {
        NotifySuccess(res.data?.response || "Migrasi stok berhasil");
        setMigrateModal(false);
        fetch_data();
        fetch_stock_data();
      }
    } catch (err) {
      NotifyError(err.response?.data?.error || "Gagal melakukan migrasi stok");
    } finally {
      migrateLockRef.current = false;
      setMigrating(false);
    }
  };

  const optionItems = [
    {
      label: "Edit Suku Cadang",
      icon: <HiOutlinePencilSquare className="text-primary" />,
      onClick: openEditModal,
    },
    {
      label: "Migrasi",
      icon: <HiOutlineArrowsRightLeft className="text-primary" />,
      onClick: openMigrateModal,
    },
    {
      label: "Hapus Suku Cadang",
      icon: <HiOutlineTrash className="text-danger" />,
      onClick: () => setDeleteConfirm(true),
    },
  ];

  return (
    <UserAuth>
      <div className="min-h-screen bg-whiten text-body dark:bg-boxdark-2 dark:text-bodydark">
        {isClient && isSmallScreen ? (
          /* ================= MOBILE VIEW ================= */
          <div className="flex min-h-screen flex-col pb-20">
            {/* Top Bar */}
            <div className="sticky top-0 z-40 flex items-center justify-between border-b border-stroke/60 bg-white/80 px-4 py-3 backdrop-blur-md dark:border-strokedark/60 dark:bg-boxdark/80">
              <button
                type="button"
                onClick={() => router.back()}
                className="bg-gray-100 hover:bg-gray-200 flex h-9 w-9 items-center justify-center rounded-xl text-black transition-colors dark:bg-meta-4 dark:text-white"
              >
                <HiArrowLeft className="text-lg" />
              </button>
              <div className="flex max-w-[180px] flex-col items-center">
                <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                  Detail Suku Cadang
                </span>
                <span className="truncate text-xs font-bold text-black dark:text-white">
                  {detailData["description"] || "Part"}
                </span>
              </div>
              <OptionDropdown label="Option" items={optionItems} />
            </div>

            {loader ? (
              <DetailSkeleton />
            ) : (
              <div className="space-y-4 p-4">
                {/* Part Overview Card */}
                <div className="overflow-hidden rounded-2xl border border-stroke bg-white shadow-sm dark:border-strokedark dark:bg-boxdark">
                  {/* Photo Banner if available */}
                  {partImageUrl ? (
                    <div
                      onClick={() => setOpenLightbox(true)}
                      className="bg-gray-100 group relative h-48 w-full cursor-pointer overflow-hidden dark:bg-meta-4"
                    >
                      <img
                        src={partImageUrl}
                        alt={detailData["description"]}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                      <span className="absolute bottom-2.5 right-2.5 rounded-lg bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                        Klik untuk perbesar
                      </span>
                    </div>
                  ) : (
                    <div
                      onClick={openEditModal}
                      className="bg-gray-50 hover:bg-gray-100 flex h-28 w-full cursor-pointer items-center justify-center border-b border-stroke/60 text-body transition-colors dark:border-strokedark/60 dark:bg-meta-4/10 dark:text-bodydark"
                    >
                      <div className="flex items-center gap-1.5 text-xs">
                        <HiOutlinePhoto className="text-base" />
                        <span>+ Tambah Foto Suku Cadang</span>
                      </div>
                    </div>
                  )}

                  <div className="p-4">
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="mb-1 flex flex-wrap items-center gap-1.5">
                          {/* Import Badge */}
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                              isImport
                                ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300"
                                : "bg-gray-100 text-body dark:bg-meta-4/60 dark:text-bodydark"
                            }`}
                          >
                            {isImport ? "🚢 Barang Import" : "🏢 Barang Lokal"}
                          </span>

                          {/* Status Badge */}
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                              detailData["status"] === "Discontinue"
                                ? "bg-danger/15 text-danger"
                                : "bg-success/15 text-success"
                            }`}
                          >
                            {detailData["status"] || "Aktif"}
                          </span>
                        </div>

                        <h2 className="text-base font-bold leading-tight text-black dark:text-white">
                          {detailData["description"]}
                        </h2>
                        {detailData["vendor_code"] && (
                          <span className="font-mono text-xs text-body dark:text-bodydark">
                            Part No: {detailData["vendor_code"]}
                          </span>
                        )}
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${
                          availableStock > 0
                            ? "bg-success/15 text-success"
                            : "bg-danger/15 text-danger"
                        }`}
                      >
                        {availableStock} {detailData["unit"] || "pcs"}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 border-t border-stroke/60 pt-3 text-xs dark:border-strokedark/60">
                      <div className="bg-gray-50 rounded-xl p-2.5 dark:bg-meta-4/20">
                        <span className="block text-[10px] text-body dark:text-bodydark">
                          Lokasi Rak
                        </span>
                        <span className="block truncate font-semibold text-black dark:text-white">
                          {detailData["location"] || "-"}
                        </span>
                      </div>
                      <div className="bg-gray-50 rounded-xl p-2.5 dark:bg-meta-4/20">
                        <span className="block text-[10px] text-body dark:text-bodydark">
                          Satuan Ukur
                        </span>
                        <span className="font-semibold text-black dark:text-white">
                          {detailData["unit"] || "pcs"}
                        </span>
                      </div>
                    </div>

                    {detailData["remark"] && (
                      <div className="bg-gray-50 mt-2 rounded-xl p-2.5 text-xs italic text-body dark:bg-meta-4/20 dark:text-bodydark">
                        Catatan: {detailData["remark"]}
                      </div>
                    )}

                    {/* Action buttons: Edit & Delete */}
                    <div className="mt-3 flex items-center justify-between border-t border-stroke/60 pt-3 dark:border-strokedark/60">
                      <button
                        type="button"
                        onClick={openEditModal}
                        className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                      >
                        <HiOutlinePencilSquare className="text-base" />
                        <span>Edit Suku Cadang</span>
                      </button>

                      {deleteConfirm ? (
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-body dark:text-bodydark">
                            Hapus?
                          </span>
                          <button
                            type="button"
                            disabled={deleteOnload}
                            onClick={delete_part}
                            className="rounded-lg bg-danger px-2.5 py-1 font-bold text-white shadow hover:bg-opacity-90"
                          >
                            {deleteOnload ? "..." : "Ya, Hapus"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirm(false)}
                            className="bg-gray-100 rounded-lg px-2.5 py-1 font-medium text-black dark:bg-meta-4 dark:text-white"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDeleteConfirm(true)}
                          className="flex items-center gap-1 text-xs text-danger hover:underline"
                        >
                          <HiOutlineTrash className="text-sm" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Monthly Analytics, Chart & Machine Usage */}
                {analytics && (
                  <AnalyticsDashboard
                    analytics={analytics}
                    unit={detailData["unit"] || "pcs"}
                    isMobile={true}
                    availableStock={availableStock}
                    isImport={isImport}
                  />
                )}

                {/* Date Filter */}
                <div className="rounded-2xl border border-stroke bg-white p-3 shadow-sm dark:border-strokedark dark:bg-boxdark">
                  <span className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-body dark:text-bodydark">
                    Periode Kartu Stok
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <FormInput
                      type="date"
                      value={startDate}
                      onChange={(val) => setStartDate(val)}
                    />
                    <FormInput
                      type="date"
                      value={endDate}
                      onChange={(val) => setEndDate(val)}
                    />
                  </div>
                </div>

                {/* Stock Movement Feed */}
                <div className="space-y-2">
                  <span className="block px-1 text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                    Mutasi & Riwayat Kartu Stok
                  </span>
                  {stockData.length === 0 ? (
                    <div className="rounded-2xl border border-stroke bg-white p-8 text-center text-xs text-body dark:border-strokedark dark:bg-boxdark dark:text-bodydark">
                      Tidak ada catatan pergerakan stok pada periode ini.
                    </div>
                  ) : (
                    stockData.map((item, idx) => {
                      const isBefore = idx === stockData.length - 1;
                      const qtyIn = Number(item.in || 0);
                      const qtyOut = Number(item.out || 0);

                      return (
                        <div
                          key={idx}
                          className={`rounded-2xl border p-3 shadow-sm ${
                            isBefore
                              ? "border-primary/30 bg-primary/5 dark:bg-primary/10"
                              : "border-stroke bg-white dark:border-strokedark dark:bg-boxdark"
                          }`}
                        >
                          <div className="mb-1 flex items-center justify-between text-xs">
                            <span className="font-semibold text-black dark:text-white">
                              {isBefore
                                ? "Saldo Awal Periode"
                                : formatDateLocal(item.date)}
                            </span>
                            <span className="font-mono font-bold text-primary">
                              Saldo: {item.balance}
                            </span>
                          </div>

                          {!isBefore && (
                            <div className="flex items-center justify-between border-t border-stroke/50 pt-2 text-xs dark:border-strokedark/50">
                              <div className="flex items-center gap-2">
                                {qtyIn > 0 && (
                                  <span className="inline-flex items-center gap-1 font-semibold text-success">
                                    <HiOutlineArrowDownTray /> +{qtyIn} Masuk
                                  </span>
                                )}
                                {qtyOut > 0 && (
                                  <span className="inline-flex items-center gap-1 font-semibold text-warning">
                                    <HiOutlineArrowUpTray /> -{qtyOut} Keluar
                                  </span>
                                )}
                              </div>
                              <div className="text-right text-[11px] text-body dark:text-bodydark">
                                <span>
                                  {item.subject ||
                                    item.asset ||
                                    item.request ||
                                    "-"}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* ================= DESKTOP VIEW ================= */
          <DefaultLayout>
            {loader ? (
              <DetailSkeleton />
            ) : (
              <div className="mx-auto max-w-7xl space-y-6">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h1 className="text-xl font-bold text-black dark:text-white">
                      Detail Part
                    </h1>
                    <p className="text-xs text-body dark:text-bodydark">
                      Part No:{" "}
                      <span className="font-mono font-semibold">
                        {detailData["vendor_code"] || "-"}
                      </span>{" "}
                      &bull; Stok Saat Ini:{" "}
                      <strong
                        className={
                          availableStock > 0 ? "text-success" : "text-danger"
                        }
                      >
                        {availableStock} {detailData["unit"] || "pcs"}
                      </strong>{" "}
                      &bull; {isImport ? "Barang Import" : "Barang Lokal"}{" "}
                      &bull; Branch:{" "}
                      <span className="font-mono font-semibold text-black dark:text-white">
                        {detailData["branch"] || "DPS"}
                      </span>{" "}
                      &bull; {detailData["status"] || "Aktif"}
                    </p>
                  </div>
                </div>

                {/* Part Spec Card */}
                <PageCardLimited>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-stroke pb-3 dark:border-strokedark">
                      <h2 className="text-base font-bold text-black dark:text-white">
                        Spesifikasi & Informasi Suku Cadang
                      </h2>
                      <OptionDropdown label="Option" items={optionItems} />
                    </div>

                    <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-4">
                      {/* Photo Thumbnail / Box */}
                      <div className="md:col-span-1">
                        {partImageUrl ? (
                          <div
                            onClick={() => setOpenLightbox(true)}
                            className="bg-gray-50 group relative h-40 w-full cursor-pointer overflow-hidden rounded-xl border border-stroke dark:border-strokedark dark:bg-meta-4/20"
                          >
                            <img
                              src={partImageUrl}
                              alt={detailData["description"]}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                            <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                              <span className="rounded-lg bg-white/90 px-2 py-1 text-xs font-semibold text-black shadow">
                                Lihat Foto
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div
                            onClick={openEditModal}
                            className="flex h-40 w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-stroke p-4 text-center text-body transition-all hover:border-primary hover:text-primary dark:border-strokedark dark:text-bodydark"
                          >
                            <HiOutlinePhoto className="mb-1 text-3xl opacity-40" />
                            <span className="text-xs font-semibold">
                              + Upload Foto
                            </span>
                            <span className="text-[10px] opacity-70">
                              Klik untuk menambahkan
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Spec Grid */}
                      <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3 md:col-span-3">
                        <div className="bg-gray-50 rounded-xl p-3 dark:bg-meta-4/20">
                          <span className="block text-[10px] text-body dark:text-bodydark">
                            Deskripsi
                          </span>
                          <span className="block truncate font-semibold text-black dark:text-white">
                            {detailData["description"]}
                          </span>
                        </div>

                        <div className="bg-gray-50 rounded-xl p-3 dark:bg-meta-4/20">
                          <span className="block text-[10px] text-body dark:text-bodydark">
                            Part Number / Vendor
                          </span>
                          <span className="font-mono font-bold text-black dark:text-white">
                            {detailData["vendor_code"] || "-"}
                          </span>
                        </div>

                        <div className="bg-gray-50 rounded-xl p-3 dark:bg-meta-4/20">
                          <span className="block text-[10px] text-body dark:text-bodydark">
                            Lokasi Gudang / Rak
                          </span>
                          <span className="font-semibold text-black dark:text-white">
                            {detailData["location"] || "-"}
                          </span>
                        </div>

                        <div className="bg-gray-50 rounded-xl p-3 dark:bg-meta-4/20">
                          <span className="block text-[10px] text-body dark:text-bodydark">
                            Satuan Ukur
                          </span>
                          <span className="font-semibold text-black dark:text-white">
                            {detailData["unit"] || "pcs"}
                          </span>
                        </div>

                        <div className="bg-gray-50 rounded-xl p-3 dark:bg-meta-4/20">
                          <span className="block text-[10px] text-body dark:text-bodydark">
                            Kategori Pengadaan
                          </span>
                          <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                            {isImport
                              ? "Barang Import (Luar Negeri)"
                              : "Barang Lokal"}
                          </span>
                        </div>

                        <div className="bg-gray-50 rounded-xl p-3 dark:bg-meta-4/20">
                          <span className="block text-[10px] text-body dark:text-bodydark">
                            Branch
                          </span>
                          <span className="font-mono font-semibold text-black dark:text-white">
                            {detailData["branch"] || "DPS"}
                          </span>
                        </div>

                        <div className="bg-gray-50 rounded-xl p-3 dark:bg-meta-4/20">
                          <span className="block text-[10px] text-body dark:text-bodydark">
                            Status Ketersediaan
                          </span>
                          <span
                            className={`font-semibold ${
                              detailData["status"] === "Discontinue"
                                ? "text-danger"
                                : "text-success"
                            }`}
                          >
                            {detailData["status"] || "Aktif"}
                          </span>
                        </div>

                        {detailData["remark"] && (
                          <div className="bg-gray-50 col-span-2 rounded-xl p-3 text-xs text-body dark:bg-meta-4/20 dark:text-bodydark sm:col-span-3">
                            <span className="font-semibold text-black dark:text-white">
                              Catatan:{" "}
                            </span>
                            {detailData["remark"]}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </PageCardLimited>

                {/* Monthly Analytics, Chart & Machine Usage */}
                {analytics && (
                  <AnalyticsDashboard
                    analytics={analytics}
                    unit={detailData["unit"] || "pcs"}
                    isMobile={false}
                    availableStock={availableStock}
                    isImport={isImport}
                  />
                )}

                {/* Stock Card (Kartu Stok) Table Card */}
                <PageCardLimited>
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stroke pb-4 dark:border-strokedark">
                      <div>
                        <h3 className="text-base font-bold text-black dark:text-white">
                          Kartu Stok Barang
                        </h3>
                        <p className="text-xs text-body dark:text-bodydark">
                          Catatan kronologis penerimaan, pengeluaran, dan sisa
                          saldo barang
                        </p>
                      </div>

                      {/* Date Pickers */}
                      <div className="flex items-center gap-2">
                        <div className="w-36">
                          <FormInput
                            type="date"
                            value={startDate}
                            onChange={(val) => setStartDate(val)}
                          />
                        </div>
                        <span className="text-xs text-body dark:text-bodydark">
                          s/d
                        </span>
                        <div className="w-36">
                          <FormInput
                            type="date"
                            value={endDate}
                            onChange={(val) => setEndDate(val)}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Table */}
                    <div className="overflow-x-clip">
                      <table className="w-full table-auto text-left text-xs">
                        <thead className="shadow-xs sticky top-[70px] z-20 bg-slate-100 dark:bg-boxdark-2">
                          <tr className="border-b border-stroke text-body dark:border-strokedark dark:text-bodydark">
                            <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                              Tanggal
                            </th>
                            <th className="bg-slate-100 px-4 py-3 text-center font-semibold text-success dark:bg-boxdark-2">
                              Masuk (+)
                            </th>
                            <th className="bg-slate-100 px-4 py-3 text-center font-semibold text-warning dark:bg-boxdark-2">
                              Keluar (-)
                            </th>
                            <th className="bg-slate-100 px-4 py-3 text-center font-semibold text-primary dark:bg-boxdark-2">
                              Saldo Akhir
                            </th>
                            <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                              Keterangan / Tujuan
                            </th>
                            <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                              Aset Terkait
                            </th>
                            <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                              No. Request
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stroke dark:divide-strokedark">
                          {stockData.length === 0 ? (
                            <tr>
                              <td
                                colSpan={7}
                                className="py-8 text-center text-body dark:text-bodydark"
                              >
                                Tidak ada riwayat pergerakan stok pada periode
                                terpilih.
                              </td>
                            </tr>
                          ) : (
                            stockData.map((item, index) => {
                              const isBefore = index === stockData.length - 1;
                              const qtyIn = Number(item["in"] || 0);
                              const qtyOut = Number(item["out"] || 0);

                              return (
                                <tr
                                  key={index}
                                  className={`transition-colors ${
                                    isBefore
                                      ? "bg-primary/5 font-bold dark:bg-primary/10"
                                      : "hover:bg-gray-50 dark:hover:bg-meta-4/10"
                                  }`}
                                >
                                  <td className="whitespace-nowrap px-4 py-3 text-black dark:text-white">
                                    {isBefore
                                      ? "Saldo Awal Periode"
                                      : formatDateLocal(item["date"])}
                                  </td>
                                  <td className="px-4 py-3 text-center font-bold text-success">
                                    {isBefore
                                      ? ""
                                      : qtyIn > 0
                                        ? `+${qtyIn}`
                                        : "-"}
                                  </td>
                                  <td className="px-4 py-3 text-center font-bold text-warning">
                                    {isBefore
                                      ? ""
                                      : qtyOut > 0
                                        ? `-${qtyOut}`
                                        : "-"}
                                  </td>
                                  <td className="font-mono px-4 py-3 text-center font-bold text-primary">
                                    {item["balance"]}
                                  </td>
                                  <td className="px-4 py-3 text-body dark:text-bodydark">
                                    {item["subject"] || "-"}
                                  </td>
                                  <td className="font-mono px-4 py-3 text-body dark:text-bodydark">
                                    {item["asset"] || "-"}
                                  </td>
                                  <td className="font-mono px-4 py-3 text-body dark:text-bodydark">
                                    {item["request"] || "-"}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </PageCardLimited>
              </div>
            )}
          </DefaultLayout>
        )}

        {/* Modal Edit Suku Cadang */}
        <CustomModal
          isOpen={editModal}
          onClose={() => {
            setIsCameraActive(false);
            setEditModal(false);
          }}
          icon={<HiOutlinePencilSquare className="text-xl text-primary" />}
          title="Edit Data Suku Cadang"
          subtitle="Perbarui rincian spesifikasi, foto, kategori pengadaan, dan status part"
          maxWidth="max-w-2xl"
          footer={
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={savingEdit}
                onClick={handleSaveEdit}
                className="rounded-xl bg-primary px-5 py-2 text-xs font-bold text-white shadow-md transition-all hover:bg-opacity-90 active:scale-[0.99] disabled:opacity-50"
              >
                {savingEdit ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          }
        >
          <div className="space-y-4">
            {/* Hidden File Inputs: Gallery & Native Mobile Camera */}
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              className="hidden"
              onChange={handleImageFileChange}
            />
            <input
              type="file"
              ref={cameraInputRef}
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handleImageFileChange}
            />
            {/* Image Upload / Camera / Preview Area */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-bold text-black dark:text-white">
                  Foto Suku Cadang
                </label>
                {hasCamera && !isCameraActive && (
                  <span className="flex items-center gap-1 text-[10px] font-medium text-success">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success" />
                    Kamera Tersedia
                  </span>
                )}
              </div>

              {/* 1. JIKA KAMERA SEDANG AKTIF: TAMPILKAN LIVE WEBCAM VIEWFINDER */}
              {isCameraActive ? (
                <div className="relative overflow-hidden rounded-2xl border-2 border-primary/60 bg-black shadow-lg">
                  <Webcam
                    audio={false}
                    ref={webcamRef}
                    screenshotFormat="image/jpeg"
                    screenshotQuality={0.88}
                    videoConstraints={{
                      facingMode: cameraFacing,
                      width: { ideal: 1280 },
                      height: { ideal: 720 },
                    }}
                    onUserMedia={() => setCameraLoading(false)}
                    onUserMediaError={(err) => {
                      console.error("Camera access error:", err);
                      NotifyError(
                        "Izin kamera ditolak. Membuka kamera sistem perangkat...",
                      );
                      setIsCameraActive(false);
                      cameraInputRef.current?.click();
                    }}
                    className="h-64 w-full object-cover sm:h-72"
                  />

                  {/* Framing Guide Overlay */}
                  <div className="pointer-events-none absolute inset-4 flex items-center justify-center rounded-xl border border-dashed border-white/30">
                    <span className="rounded-full bg-black/50 px-3 py-1 text-[10px] font-medium text-white/80 backdrop-blur-sm sm:text-xs">
                      Arahkan kamera ke suku cadang
                    </span>
                  </div>

                  {/* Camera Control Bar */}
                  <div className="absolute inset-x-3 bottom-3 flex items-center justify-between rounded-xl bg-black/70 p-2 text-white backdrop-blur-md">
                    <button
                      type="button"
                      onClick={toggleCameraFacing}
                      title="Putar Kamera"
                      className="flex items-center gap-1.5 rounded-lg bg-white/20 px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-white/30"
                    >
                      <HiOutlineArrowPath className="text-base" />
                      <span className="hidden sm:inline">Putar</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCapturePhoto}
                      className="flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-xs font-bold text-white shadow-lg transition-transform hover:bg-opacity-90 active:scale-95"
                    >
                      <HiOutlineCamera className="text-base" />
                      <span>Ambil Foto</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsCameraActive(false)}
                      className="rounded-lg bg-white/20 px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-white/30"
                    >
                      Tutup
                    </button>
                  </div>
                </div>
              ) : imagePreview ? (
                /* 2. JIKA SUDAH ADA PREVIEW GAMBAR */
                <div className="space-y-2">
                  <div className="bg-gray-50 group relative h-44 w-full overflow-hidden rounded-2xl border border-stroke dark:border-strokedark dark:bg-meta-4/20">
                    <img
                      src={imagePreview}
                      alt="Preview Part"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/50 p-3 opacity-0 transition-opacity group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => {
                          if (hasCamera) {
                            setCameraLoading(true);
                            setIsCameraActive(true);
                          } else {
                            cameraInputRef.current?.click();
                          }
                        }}
                        className="flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-white shadow-md transition-all hover:bg-opacity-90"
                      >
                        <HiOutlineCamera className="text-base" />
                        <span>Foto Ulang</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="hover:bg-gray-100 flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold text-black shadow-md transition-all"
                      >
                        <HiOutlinePhoto className="text-base" />
                        <span>Pilih File</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditImage("");
                          setImagePreview("");
                        }}
                        className="flex items-center gap-1.5 rounded-xl bg-danger px-3 py-2 text-xs font-bold text-white shadow-md transition-all hover:bg-opacity-90"
                      >
                        <HiOutlineTrash className="text-base" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>

                  {/* Tombol Aksi Mobile (Selalu terlihat di smartphone tanpa perlu hover) */}
                  <div className="flex items-center justify-between gap-2 sm:hidden">
                    <button
                      type="button"
                      onClick={() => {
                        if (hasCamera) {
                          setCameraLoading(true);
                          setIsCameraActive(true);
                        } else {
                          cameraInputRef.current?.click();
                        }
                      }}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 px-2 py-2 text-xs font-bold text-primary"
                    >
                      <HiOutlineCamera className="text-sm" />
                      <span>Foto Ulang</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-stroke px-2 py-2 text-xs font-semibold text-body dark:border-strokedark dark:text-bodydark"
                    >
                      <HiOutlinePhoto className="text-sm" />
                      <span>Pilih File</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditImage("");
                        setImagePreview("");
                      }}
                      className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-xs font-bold text-danger"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ) : (
                /* 3. JIKA BELUM ADA GAMBAR: OPSI KAMERA & FILE */
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* Opsi Kamera */}
                  <button
                    type="button"
                    onClick={() => {
                      if (hasCamera) {
                        setCameraLoading(true);
                        setIsCameraActive(true);
                      } else {
                        cameraInputRef.current?.click();
                      }
                    }}
                    className="group flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary/40 bg-primary/5 p-4 text-center text-primary transition-all hover:border-primary hover:bg-primary/10"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-white shadow-md transition-transform group-hover:scale-110">
                      <HiOutlineCamera className="text-xl" />
                    </div>
                    <div>
                      <span className="block text-xs font-bold text-black dark:text-white">
                        Ambil dari Kamera
                      </span>
                      <span className="mt-0.5 block text-[10px] text-body dark:text-bodydark">
                        {hasCamera
                          ? "Buka kamera & jepret foto langsung"
                          : "Buka kamera perangkat"}
                      </span>
                    </div>
                  </button>

                  {/* Opsi File / Galeri */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="bg-gray-50 group flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-stroke p-4 text-center text-body transition-all hover:border-primary hover:text-primary dark:border-strokedark dark:bg-meta-4/10 dark:text-bodydark"
                  >
                    <div className="bg-gray-200 flex h-11 w-11 items-center justify-center rounded-full text-black shadow-sm transition-transform group-hover:scale-110 dark:bg-meta-4 dark:text-white">
                      <HiOutlinePhoto className="text-xl" />
                    </div>
                    <div>
                      <span className="block text-xs font-bold text-black dark:text-white">
                        Pilih dari Galeri / File
                      </span>
                      <span className="mt-0.5 block text-[10px] text-body dark:text-bodydark">
                        JPG, PNG, atau WebP (Maks 5MB)
                      </span>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* Kategori Pengadaan: Import vs Lokal */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-black dark:text-white">
                Kategori Pengadaan Suku Cadang
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setEditIsImport(0)}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                    editIsImport === 0
                      ? "shadow-xs border-primary bg-primary/10 font-bold text-primary"
                      : "hover:bg-gray-50 border-stroke text-body dark:border-strokedark dark:text-bodydark"
                  }`}
                >
                  <span>🏢 Barang Lokal</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditIsImport(1)}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                    editIsImport === 1
                      ? "shadow-xs border-indigo-600 bg-indigo-50 font-bold text-indigo-700 dark:border-indigo-500 dark:bg-indigo-900/30 dark:text-indigo-300"
                      : "hover:bg-gray-50 border-stroke text-body dark:border-strokedark dark:text-bodydark"
                  }`}
                >
                  <span>🚢 Barang Import</span>
                </button>
              </div>
              {editIsImport === 1 && (
                <p className="mt-1.5 text-[10px] text-indigo-600 dark:text-indigo-400">
                  *Barang import otomatis mengaktifkan kalkulasi proyeksi lead
                  time 3 bulan & 6 bulan di halaman detail.
                </p>
              )}
            </div>

            {/* Status Suku Cadang: Aktif vs Discontinue */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-black dark:text-white">
                Status Ketersediaan
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setEditStatus("Aktif")}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                    editStatus === "Aktif"
                      ? "border-success bg-success/10 font-bold text-success"
                      : "hover:bg-gray-50 border-stroke text-body dark:border-strokedark dark:text-bodydark"
                  }`}
                >
                  <span>Aktif</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditStatus("Discontinue")}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                    editStatus === "Discontinue"
                      ? "border-danger bg-danger/10 font-bold text-danger"
                      : "hover:bg-gray-50 border-stroke text-body dark:border-strokedark dark:text-bodydark"
                  }`}
                >
                  <span>Discontinue</span>
                </button>
              </div>
            </div>

            {/* Deskripsi Part */}
            <FormInput
              label="Deskripsi Suku Cadang"
              required
              type="text"
              placeholder="Nama atau deskripsi part..."
              value={editDesc}
              onChange={(val) => setEditDesc(val)}
            />

            {/* Vendor Code & Unit */}
            <div className="grid grid-cols-2 gap-3">
              <FormInput
                label="Part Number / Vendor"
                type="text"
                placeholder="Kode part/vendor..."
                value={editVendorCode}
                onChange={(val) => setEditVendorCode(val)}
              />

              <FormInput
                label="Satuan Ukur"
                type="text"
                placeholder="pcs, set, meter, dll..."
                value={editUnit}
                onChange={(val) => setEditUnit(val)}
              />
            </div>

            {/* Location & Branch */}
            <div className="grid grid-cols-2 gap-3">
              <FormInput
                label="Lokasi Rak / Gudang"
                type="text"
                placeholder="Contoh: Rak A-02..."
                value={editLocation}
                onChange={(val) => setEditLocation(val)}
              />

              <div>
                <label className="mb-1.5 block text-xs font-bold text-black dark:text-white">
                  Branch
                </label>
                <select
                  value={editBranch}
                  onChange={(e) => setEditBranch(e.target.value)}
                  className="w-full rounded-lg border border-stroke bg-white px-3 py-2 text-xs text-black outline-none transition focus:border-primary dark:border-strokedark dark:bg-boxdark dark:text-white"
                >
                  <option value="DPS">DPS</option>
                  <option value="TBN">TBN</option>
                </select>
              </div>
            </div>

            {/* Remark */}
            <FormInput
              label="Catatan Tambahan (Remark)"
              type="textarea"
              rows={2}
              placeholder="Catatan tambahan spesifikasi atau vendor..."
              value={editRemark}
              onChange={(val) => setEditRemark(val)}
            />
          </div>
        </CustomModal>

        {/* Modal Migrasi Stok */}
        <CustomModal
          isOpen={migrateModal}
          onClose={() => setMigrateModal(false)}
          closeDisabled={migrating}
          icon={<HiOutlineArrowsRightLeft className="text-xl text-primary" />}
          title="Migrasi Stok ke Part Lain"
          subtitle="Pindahkan stok tersedia dari part ini ke part tujuan"
          maxWidth="max-w-lg"
          footer={
            <div className="flex items-center justify-end gap-2">
              <SubmitButton
                label="Pindahkan Stok"
                loadingLabel="Memproses..."
                loading={migrating}
                disabled={
                  availableStock <= 0 ||
                  !migrateTarget ||
                  !migrateQty ||
                  Number(migrateQty) <= 0 ||
                  Number(migrateQty) > availableStock
                }
                onClick={handleMigrateStock}
              />
            </div>
          }
        >
          <div className="space-y-4">
            {/* Part Asal Info */}
            <div className="rounded-xl border border-stroke bg-slate-50 p-3 text-xs dark:border-strokedark dark:bg-boxdark-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="block text-[10px] text-body dark:text-bodydark">
                    Part Asal ({detailData["branch"] || "DPS"})
                  </span>
                  <span className="block truncate font-bold text-black dark:text-white">
                    {detailData["description"]}
                  </span>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 font-bold ${
                    availableStock > 0
                      ? "bg-success/15 text-success"
                      : "bg-danger/15 text-danger"
                  }`}
                >
                  Stok: {availableStock} {detailData["unit"] || "pcs"}
                </span>
              </div>
            </div>

            {/* Pilih Part Tujuan */}
            <div>
              <SearchDropdownInput
                label="Part Tujuan"
                required
                value={migrateKeyword}
                onChange={(val) => {
                  setMigrateKeyword(val);
                  setMigrateTarget(null);
                }}
                items={filteredMigrateParts.slice(0, 30)}
                emptyText="Part tujuan tidak ditemukan"
                placeholder="Cari nama part, kode, atau branch (misal: TBN)..."
                onSelect={(item) => {
                  setMigrateTarget(item);
                  setMigrateKeyword(
                    `[${item.branch || "DPS"}] ${item.description}`,
                  );
                }}
                renderItem={(item) => (
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="py-0.2 font-mono rounded bg-slate-100 px-1.5 text-[10px] font-bold text-black dark:bg-meta-4 dark:text-white">
                          {item.branch || "DPS"}
                        </span>
                        <span className="truncate font-semibold text-black dark:text-white">
                          {item.description}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] text-body dark:text-bodydark">
                        {item.vendor_code || "-"} &bull; {item.location || "-"}
                      </span>
                    </div>
                    <span className="font-mono shrink-0 text-[11px] font-bold text-primary">
                      {item.available_quantity} {item.unit || "pcs"}
                    </span>
                  </div>
                )}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <FormInput
                  label="Jumlah Migrasi"
                  required
                  type="number"
                  min={1}
                  max={availableStock}
                  placeholder="0"
                  value={migrateQty}
                  onChange={(val) => setMigrateQty(val)}
                  error={Number(migrateQty) > availableStock}
                  errorMessage={`Melebihi stok tersedia (${availableStock})`}
                  labelAction={
                    availableStock > 0 ? (
                      <button
                        type="button"
                        onClick={() => setMigrateQty(String(availableStock))}
                        className="text-[11px] font-semibold text-primary hover:underline"
                      >
                        Semua ({availableStock})
                      </button>
                    ) : null
                  }
                />
              </div>

              <FormInput
                label="Tanggal Migrasi"
                required
                type="date"
                value={migrateDate}
                onChange={(val) => setMigrateDate(val)}
              />
            </div>

            <FormInput
              label="Catatan (Opsional)"
              type="text"
              placeholder="Contoh: Pindah stok ke cabang TBN..."
              value={migrateNote}
              onChange={(val) => setMigrateNote(val)}
            />
          </div>
        </CustomModal>

        {/* Modal Konfirmasi Hapus Suku Cadang */}
        <CustomModal
          isOpen={deleteConfirm}
          onClose={() => setDeleteConfirm(false)}
          icon={<HiOutlineTrash className="text-xl text-danger" />}
          title="Hapus Suku Cadang"
          subtitle="Tindakan ini akan menghapus data suku cadang dari daftar aktif"
          maxWidth="max-w-md"
          footer={
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteConfirm(false)}
                className="hover:bg-gray-100 rounded-xl border border-stroke px-4 py-2 text-xs font-medium text-black transition-colors dark:border-strokedark dark:text-white dark:hover:bg-meta-4/40"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleteOnload}
                onClick={delete_part}
                className="rounded-xl bg-danger px-4 py-2 text-xs font-bold text-white shadow transition-all hover:bg-opacity-90 disabled:opacity-50"
              >
                {deleteOnload ? "Menghapus..." : "Ya, Hapus Part"}
              </button>
            </div>
          }
        >
          <p className="text-xs leading-relaxed text-body dark:text-bodydark">
            Apakah Anda yakin ingin menghapus suku cadang{" "}
            <strong className="text-black dark:text-white">
              {detailData["description"] || params.idPart}
            </strong>
            ?
          </p>
        </CustomModal>

        {/* Lightbox for full size photo preview */}
        {partImageUrl && (
          <Lightbox
            open={openLightbox}
            close={() => setOpenLightbox(false)}
            slides={[{ src: partImageUrl }]}
          />
        )}
      </div>
    </UserAuth>
  );
}
