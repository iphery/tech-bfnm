"use client";
import React, { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import Webcam from "react-webcam";
import QRCode from "qrcode";
import UserAuth from "./auth";
import DefaultLayout from "./Layouts/DefaultLayout";
import { PageCardLimited } from "@/components/card";
import { FormInput } from "@/components/FormInput";
import Pagination from "@/components/Pagination";
import OptionDropdown from "@/components/OptionDropdown";
import { DetailSkeleton } from "./loader";
import CustomModal from "@/components/CustomModal";
import StockOutModal from "@/components/StockOutModal";
import { IMAGE_ASSET, IMAGE_USER, IMAGE_GALLERY } from "@/utils/constant";
import paginateData from "@/utils/pagination";
import {
  formatDate,
  formatDateLocal,
  formatDateTime1,
  getLocalTimestamp,
} from "@/utils/dateformat";
import Lightbox from "yet-another-react-lightbox";
import "yet-another-react-lightbox/styles.css";
import { Tooltip as ReactTooltip } from "react-tooltip";

// Icons
import {
  HiOutlineSearch,
  HiOutlineUser,
  HiOutlineClock,
  HiPlus,
  HiMinus,
  HiArrowRight,
  HiArrowLeft,
  HiSparkles,
} from "react-icons/hi";
import {
  HiOutlineWrenchScrewdriver,
  HiOutlineCube,
  HiOutlineCalendar,
  HiOutlineArrowTrendingUp,
  HiOutlineCheckCircle,
  HiOutlineChartBar,
  HiOutlinePencilSquare,
  HiOutlineCamera,
  HiOutlinePhoto,
  HiOutlineArrowPath,
  HiOutlineXMark,
  HiOutlineTrash,
  HiOutlineQrCode,
  HiOutlinePrinter,
} from "react-icons/hi2";
import { FaPlus, FaCheckSquare } from "react-icons/fa";
import { MdCheckBox, MdCheckBoxOutlineBlank } from "react-icons/md";
import { BsBoxSeam, BsGearWideConnected, BsFire } from "react-icons/bs";
import { RiCalendarScheduleFill } from "react-icons/ri";
import { RepairStatus } from "@/utils/repairstatus";
import Pemanasan from "@/components/pemanasan";
import { NotifySuccess, NotifyError } from "@/utils/notify";
import AssetMaintenanceCostChart from "@/components/Charts/AssetMaintenanceCostChart";

export default function DetailAssetWeb({ idAsset }) {
  const router = useRouter();

  const [dataAsset, setDataAsset] = useState({});
  const [activeCM, setActiveCM] = useState(null);
  const [activePM, setActivePM] = useState(null);
  const [dataService, setDataService] = useState([]);
  const [mttr, setMttr] = useState(0);
  const [totalRepairHours, setTotalRepairHours] = useState(0);
  const [completedRepairsCount, setCompletedRepairsCount] = useState(0);
  const [loader, setLoader] = useState(true);

  const [keyword, setKeyword] = useState("");
  const [selectedCase, setSelectedCase] = useState(null);

  const [itemPerPage, setItemPerPage] = useState(10);
  const [filteredDataService, setFilteredDataService] = useState([]);
  const [totalServiceCount, setTotalServiceCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(0);

  const [modalStocks, setModalStocks] = useState(false);
  const [listStock, setListStock] = useState([]);
  const [filteredStock, setFilteredStock] = useState([]);
  const [keywordStock, setKeywordStock] = useState("");
  const [enabledAddButton, setEnabledAddButton] = useState([]);

  const [selectedChecklist, setSelectedChecklist] = useState([]);
  const [openImage, setOpenImage] = useState(false);
  const [openImageUser, setOpenImageUser] = useState(false);
  const [partList, setPartList] = useState([]);
  const [servisList, setServisList] = useState([]);
  const [galleryList, setGalleryList] = useState([]);
  const [selectedPreviewImage, setSelectedPreviewImage] = useState(null);
  const [transactionStock, setTransactionStock] = useState([]);
  const [userLevel, setUserLevel] = useState("");
  const [modalStockOut, setModalStockOut] = useState(false);
  const [stockOutServiceId, setStockOutServiceId] = useState("");
  const [onloadRequestPerawatan, setOnloadRequestPerawatan] = useState(false);
  const [modalPerawatan, setModalPerawatan] = useState(false);
  const [inputKM, setInputKM] = useState("");
  const [inputKMError, setInputKMError] = useState(false);

  const [partsUsage, setPartsUsage] = useState({
    monthly_breakdown: [],
    routine_needs: [],
    summary: {},
  });
  const [loadingPartsUsage, setLoadingPartsUsage] = useState(true);
  const [selectedUsageMonth, setSelectedUsageMonth] = useState("ALL");
  const [routinePage, setRoutinePage] = useState(1);
  const [routinePageSize, setRoutinePageSize] = useState(10);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyPageSize, setHistoryPageSize] = useState(10);

  // Edit Asset States
  const [openEditAssetModalState, setOpenEditAssetModalState] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [savingAsset, setSavingAsset] = useState(false);
  const [editDesc, setEditDesc] = useState("");
  const [editManufacture, setEditManufacture] = useState("");
  const [editModel, setEditModel] = useState("");
  const [editNo, setEditNo] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editUser, setEditUser] = useState("");
  const [editPMCategory, setEditPMCategory] = useState("");
  const [editYear, setEditYear] = useState("");

  // Foto Aset
  const [editImage, setEditImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  // Foto User / Pemegang
  const [editUserImage, setEditUserImage] = useState(null);
  const [userImagePreview, setUserImagePreview] = useState(null);

  // Camera States
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraTarget, setCameraTarget] = useState("asset"); // "asset" | "user"
  const [cameraFacing, setCameraFacing] = useState("environment");
  const webcamRef = useRef(null);

  const openEditAssetModal = () => {
    setEditDesc(dataAsset.Description || "");
    setEditManufacture(dataAsset.Manufacture || "");
    setEditModel(dataAsset.Model || "");
    setEditNo(dataAsset.No || "");
    setEditLocation(dataAsset.Location || "");
    setEditUser(dataAsset.User || "");
    setEditPMCategory(dataAsset.PM_Category || "");
    setEditYear(dataAsset.Year || dataAsset.Year_Manufacture || "");

    setEditImage(null);
    setImagePreview(
      dataAsset.Image ? `${IMAGE_ASSET}/${dataAsset.Image}` : null,
    );

    setEditUserImage(null);
    setUserImagePreview(
      dataAsset.Profile_Image
        ? `${IMAGE_USER}/${dataAsset.Profile_Image}`
        : null,
    );

    setIsCameraActive(false);
    setOpenEditAssetModalState(true);
  };

  const handleStartCamera = (target) => {
    setCameraTarget(target);
    setCameraFacing(target === "user" ? "user" : "environment");
    setIsCameraActive(true);
  };

  const handleCapturePhoto = () => {
    if (webcamRef.current) {
      const screenshot = webcamRef.current.getScreenshot();
      if (screenshot) {
        if (cameraTarget === "asset") {
          setEditImage(screenshot);
          setImagePreview(screenshot);
          NotifySuccess("Foto aset berhasil diambil dari kamera");
        } else {
          setEditUserImage(screenshot);
          setUserImagePreview(screenshot);
          NotifySuccess("Foto user berhasil diambil dari kamera");
        }
        setIsCameraActive(false);
      } else {
        NotifyError("Gagal mengambil foto. Pastikan kamera diizinkan.");
      }
    }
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

  const handleUserImageFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        NotifyError("Ukuran gambar maksimal 5MB");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditUserImage(reader.result);
        setUserImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveAsset = async () => {
    if (!editDesc.trim()) {
      NotifyError("Deskripsi aset wajib diisi");
      return;
    }

    setSavingAsset(true);
    try {
      const res = await axios.post("/api/updateasset", {
        idAsset: dataAsset.ID_Asset,
        Description: editDesc,
        Manufacture: editManufacture,
        Model: editModel,
        No: editNo,
        Location: editLocation,
        User: editUser,
        PM_Category: editPMCategory,
        Year_Manufacture: editYear,
        image: editImage,
        user_image: editUserImage,
      });

      if (res.status === 200) {
        NotifySuccess("Data aset & foto berhasil diperbarui");
        setOpenEditAssetModalState(false);
        fetch_data();
      }
    } catch (err) {
      console.error(err);
      NotifyError("Gagal memperbarui data aset");
    } finally {
      setSavingAsset(false);
    }
  };

  const fetch_parts_usage = async () => {
    try {
      setLoadingPartsUsage(true);
      const response = await axios.post("/api/assetpartsusage", {
        idAsset: idAsset,
      });
      if (response.status === 200) {
        setPartsUsage(response.data);
      }
    } catch (e) {
      console.error("fetch_parts_usage error:", e);
    } finally {
      setLoadingPartsUsage(false);
    }
  };

  const fetch_data = async () => {
    try {
      const response = await axios.post("/api/fetchassetdetail", {
        idAsset: idAsset,
      });
      if (response.status === 200 && response.data?.detail?.length > 0) {
        setDataAsset(response.data.detail[0]);
        setActiveCM(response.data.active_cm || null);
        setActivePM(response.data.active_pm || null);
      }
    } catch (e) {
      console.error("fetch_data error:", e);
    } finally {
      setLoader(false);
    }
  };

  const fetch_data_service = async () => {
    try {
      const response = await axios.post("/api/fetchassetservice", {
        idAsset: idAsset,
        keyword: keyword,
      });
      if (response.status === 200) {
        const services = response.data.service || [];
        setDataService(services);
        setMttr(response.data.mttr ?? 0);
        setTotalRepairHours(response.data.total_repair_hours ?? 0);
        setCompletedRepairsCount(response.data.completed_repairs_count ?? 0);
        if (services.length > 0 && !selectedCase) {
          const first = services[0];
          setSelectedCase(first);
          if (first.Maintenance_Type === "PM" && first.new_checklist) {
            try {
              const parsed =
                typeof first.new_checklist === "string"
                  ? JSON.parse(first.new_checklist)
                  : first.new_checklist;
              setSelectedChecklist(parsed);
            } catch {
              setSelectedChecklist([]);
            }
          }
          fetch_detail_service(first.ID_Request);
        }
      }
    } catch (e) {
      console.error("fetch_data_service error:", e);
    }
  };

  const fetch_detail_service = async (id) => {
    try {
      const response = await axios.post("/api/fetchdetailservice", {
        idRequest: id,
      });
      if (response.status === 200) {
        setPartList(response.data.parts || []);
        setServisList(response.data.servis || []);
        setGalleryList(response.data.galleries || []);
      }
    } catch (e) {
      console.error("fetch_detail_service error:", e);
    }
  };

  const handleDeleteCaseImage = async (imageName) => {
    if (parseInt(userLevel) > 3) {
      NotifyError("Hanya untuk role 3 ke bawah");
      return;
    }
    if (!confirm("Hapus foto dokumentasi ini?")) return;

    try {
      const res = await axios.post("/api/deletecaseimage", {
        imageName,
        idRequest: selectedCase?.ID_Request,
      });
      if (res.status === 200 && res.data.success) {
        NotifySuccess("Foto berhasil dihapus");
        if (selectedCase?.ID_Request) {
          fetch_detail_service(selectedCase.ID_Request);
        }
      } else {
        NotifyError(res.data.message || "Gagal menghapus foto");
      }
    } catch (err) {
      console.error("delete image error:", err);
      NotifyError("Gagal menghapus foto");
    }
  };

  const fetch_stock = async () => {
    try {
      const response = await axios.post("/api/stocklist");
      const data = response.data.response || [];
      setListStock(data);
      setFilteredStock(data);
      setEnabledAddButton(data.map((item) => item.id_part));
    } catch (e) {
      console.error("fetch_stock error:", e);
    }
  };

  useEffect(() => {
    fetch_data();
  }, [idAsset]);

  useEffect(() => {
    if (dataAsset?.ID_Asset) {
      fetch_data_service();
      fetch_parts_usage();
    }
  }, [dataAsset]);

  useEffect(() => {
    if (modalStocks) {
      fetch_stock();
    }
  }, [modalStocks]);

  useEffect(() => {
    const filterService = dataService.filter(
      (item) =>
        (item.Problem || "").toLowerCase().includes(keyword.toLowerCase()) ||
        (item.ID_Request || "").toLowerCase().includes(keyword.toLowerCase()) ||
        (item.Requestor || "").toLowerCase().includes(keyword.toLowerCase()),
    );

    const { data, pageCurrent, pageLast } = paginateData(
      filterService,
      currentPage,
      itemPerPage,
    );
    setTotalServiceCount(filterService.length);
    setFilteredDataService(data);
    setLastPage(pageLast);
  }, [keyword, dataService, currentPage, itemPerPage]);

  useEffect(() => {
    if (keywordStock.trim() === "") {
      setFilteredStock(listStock);
    } else {
      setFilteredStock(
        listStock.filter(
          (item) =>
            (item.description || "")
              .toLowerCase()
              .includes(keywordStock.toLowerCase()) ||
            (item.id_part || "")
              .toLowerCase()
              .includes(keywordStock.toLowerCase()),
        ),
      );
    }
  }, [keywordStock, listStock]);

  useEffect(() => {
    const user = localStorage.getItem("info");
    if (user) {
      try {
        const parseUser = JSON.parse(user);
        setUserLevel(parseUser[0]?.Level || "");
      } catch (err) {
        console.error(err);
      }
    }
  }, []);

  // Pagination & Filter calculations for Parts Usage
  const routineItems = partsUsage.routine_needs || [];
  const displayedRoutineItems = routineItems.slice(
    (routinePage - 1) * routinePageSize,
    routinePage * routinePageSize,
  );

  const allHistoryItems = (partsUsage.monthly_breakdown || []).flatMap((m) =>
    (m.parts || []).map((p) => ({ ...p, month_label: m.month_label })),
  );

  const currentFilteredHistory =
    selectedUsageMonth === "ALL"
      ? allHistoryItems
      : (
          partsUsage.monthly_breakdown?.find(
            (m) => m.month_key === selectedUsageMonth,
          )?.parts || []
        ).map((p) => ({
          ...p,
          month_label: partsUsage.monthly_breakdown?.find(
            (m) => m.month_key === selectedUsageMonth,
          )?.month_label,
        }));

  const currentMonthData = partsUsage.monthly_breakdown?.find(
    (m) => m.month_key === selectedUsageMonth,
  );
  const currentMonthServices =
    selectedUsageMonth === "ALL"
      ? (partsUsage.monthly_breakdown || []).flatMap((m) =>
          (m.services || []).map((s) => ({ ...s, month_label: m.month_label })),
        )
      : (currentMonthData?.services || []).map((s) => ({
          ...s,
          month_label: currentMonthData?.month_label,
        }));

  const displayedHistoryItems = currentFilteredHistory.slice(
    (historyPage - 1) * historyPageSize,
    historyPage * historyPageSize,
  );

  const openQrModal = async () => {
    const code = dataAsset.ID_Asset || idAsset;
    if (!code) return;
    try {
      const url = await QRCode.toDataURL(String(code), {
        width: 260,
        margin: 2,
      });
      setQrDataUrl(url);
      setQrModalOpen(true);
    } catch (err) {
      console.error("QR generate error:", err);
      NotifyError("Gagal membuat QRCode");
    }
  };

  const handlePrintQr = () => {
    if (!qrDataUrl) return;
    const code = dataAsset.ID_Asset || idAsset;
    const desc = dataAsset.Description || "";
    const printWin = window.open("", "_blank", "width=420,height=520");
    if (!printWin) return;
    printWin.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>QRCode ${code}</title>
          <style>
            body { font-family: sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; }
            .card { text-align: center; border: 1px solid #cbd5e1; border-radius: 12px; padding: 20px; }
            img { width: 220px; height: 220px; display: block; margin: 0 auto 10px; }
            .code { font-family: monospace; font-size: 18px; font-weight: 700; margin-bottom: 4px; }
            .desc { font-size: 12px; color: #475569; max-width: 240px; margin: 0 auto; }
          </style>
        </head>
        <body>
          <div class="card">
            <img src="${qrDataUrl}" alt="QR ${code}" />
            <div class="code">${code}</div>
            <div class="desc">${desc}</div>
          </div>
          <script>window.onload = function() { window.print(); window.close(); };</script>
        </body>
      </html>
    `);
    printWin.document.close();
  };

  const create_maintenance = async (targetIdAsset) => {
    if (onloadRequestPerawatan) return;
    try {
      const user = localStorage.getItem("info");
      const parseUser = user ? JSON.parse(user) : [{}];
      const userUid = parseUser[0]?.["Uid"];

      setOnloadRequestPerawatan(true);
      const response = await axios.post("/api/createmaintenance", {
        idAsset: targetIdAsset,
        uid: userUid,
        clientTime: getLocalTimestamp(),
      });

      if (response.status === 200) {
        NotifySuccess(
          response.data["message"] || "Permintaan perawatan dibuat",
        );
        fetch_data();
        fetch_data_service();
      }
    } catch (e) {
      NotifyError("Gagal membuat perawatan");
    } finally {
      setOnloadRequestPerawatan(false);
    }
  };

  const optionItems = [
    {
      label: "Edit Data Aset",
      icon: <HiOutlinePencilSquare className="text-primary" />,
      onClick: openEditAssetModal,
    },
    {
      label: "Cetak QRCode",
      icon: <HiOutlineQrCode className="text-body dark:text-bodydark" />,
      onClick: openQrModal,
    },
  ];

  return (
    <UserAuth>
      <DefaultLayout>
        {loader ? (
          <DetailSkeleton />
        ) : (
          <div className="mx-auto max-w-7xl space-y-6">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-xl font-bold text-black dark:text-white">
                  Detail Aset
                </h1>
                <p className="text-xs text-body dark:text-bodydark">
                  Kode:{" "}
                  <span className="font-mono font-semibold text-primary">
                    {dataAsset.ID_Asset}
                  </span>{" "}
                  &bull; Tipe: {dataAsset.Type || "-"} &bull;{" "}
                  {dataAsset.Description || "-"}
                </p>
              </div>
            </div>

            {/* Asset Identity Card */}
            <PageCardLimited>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Information Specs */}
                <div className="space-y-4 lg:col-span-2">
                  <div className="flex items-center justify-between border-b border-stroke pb-3 dark:border-strokedark">
                    <div>
                      <h2 className="text-base font-bold text-black dark:text-white">
                        Informasi Spesifikasi Aset
                      </h2>
                      <p className="text-xs text-body dark:text-bodydark">
                        Data identitas dan riwayat pendaftaran unit dalam sistem
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {!activePM &&
                        (parseInt(userLevel) <= 3 ||
                          (dataAsset.Type === "K" &&
                            dataAsset.Based === "KM" &&
                            parseInt(userLevel) === 4)) && (
                          <button
                            type="button"
                            disabled={onloadRequestPerawatan}
                            onClick={() => {
                              if (dataAsset.Type === "K") {
                                setModalPerawatan(true);
                              } else {
                                create_maintenance(dataAsset.ID_Asset);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-meta-3 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-opacity-90 disabled:opacity-60"
                          >
                            <RiCalendarScheduleFill className="text-sm" />
                            <span>
                              {onloadRequestPerawatan
                                ? "Mengirim..."
                                : "Jadwalkan Perawatan"}
                            </span>
                          </button>
                        )}
                      <OptionDropdown label="Option" items={optionItems} />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div className="bg-gray-50 rounded-xl p-3 dark:bg-meta-4/20">
                      <span className="block text-[10px] text-body dark:text-bodydark">
                        Kode Aset
                      </span>
                      <span className="font-mono font-bold text-black dark:text-white">
                        {dataAsset.ID_Asset}
                      </span>
                    </div>

                    <div className="bg-gray-50 rounded-xl p-3 dark:bg-meta-4/20">
                      <span className="block text-[10px] text-body dark:text-bodydark">
                        Deskripsi
                      </span>
                      <span className="block truncate font-semibold text-black dark:text-white">
                        {dataAsset.Description}
                      </span>
                    </div>

                    <div className="bg-gray-50 rounded-xl p-3 dark:bg-meta-4/20">
                      <span className="block text-[10px] text-body dark:text-bodydark">
                        Manufaktur / Brand
                      </span>
                      <span className="font-semibold text-black dark:text-white">
                        {dataAsset.Manufacture || "-"}
                      </span>
                    </div>

                    <div className="bg-gray-50 rounded-xl p-3 dark:bg-meta-4/20">
                      <span className="block text-[10px] text-body dark:text-bodydark">
                        Model / Seri
                      </span>
                      <span className="font-semibold text-black dark:text-white">
                        {dataAsset.Model || "-"}
                      </span>
                    </div>

                    <div className="bg-gray-50 rounded-xl p-3 dark:bg-meta-4/20">
                      <span className="block text-[10px] text-body dark:text-bodydark">
                        Penanggung Jawab
                      </span>
                      <span className="font-semibold text-black dark:text-white">
                        {dataAsset.User || "-"}
                      </span>
                    </div>

                    <div className="bg-gray-50 rounded-xl p-3 dark:bg-meta-4/20">
                      <span className="block text-[10px] text-body dark:text-bodydark">
                        Kategori PM
                      </span>
                      <span className="font-semibold text-black dark:text-white">
                        {dataAsset.PM_Category || "-"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Photos Box */}
                <div className="bg-gray-50/50 flex flex-col items-center justify-center gap-4 rounded-xl border border-stroke/60 p-4 dark:border-strokedark/60 dark:bg-meta-4/10">
                  <div className="flex items-center gap-6">
                    {/* Asset Image */}
                    <div className="flex flex-col items-center gap-1.5">
                      <div
                        onClick={() => {
                          if (dataAsset.Image) setOpenImage(true);
                        }}
                        className={`group relative h-24 w-24 overflow-hidden rounded-2xl border-2 border-white shadow-md dark:border-strokedark ${
                          dataAsset.Image ? "cursor-pointer" : ""
                        }`}
                      >
                        {dataAsset.Image ? (
                          <img
                            alt="Asset"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                            src={`${IMAGE_ASSET}/${dataAsset.Image}`}
                          />
                        ) : (
                          <div className="bg-gray-200 flex h-full w-full items-center justify-center text-body dark:bg-meta-4 dark:text-bodydark">
                            <HiSparkles className="text-xl opacity-40" />
                          </div>
                        )}
                      </div>
                      <span className="text-[11px] font-medium text-body dark:text-bodydark">
                        Foto Aset
                      </span>
                    </div>

                    {/* User Profile Image */}
                    <div className="flex flex-col items-center gap-1.5">
                      <div
                        onClick={() => {
                          if (dataAsset.Profile_Image) setOpenImageUser(true);
                        }}
                        className={`group relative h-24 w-24 overflow-hidden rounded-full border-2 border-white shadow-md dark:border-strokedark ${
                          dataAsset.Profile_Image ? "cursor-pointer" : ""
                        }`}
                      >
                        {dataAsset.Profile_Image ? (
                          <img
                            alt="User"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                            src={`${IMAGE_USER}/${dataAsset.Profile_Image}`}
                          />
                        ) : (
                          <div className="bg-gray-200 flex h-full w-full items-center justify-center text-body dark:bg-meta-4 dark:text-bodydark">
                            <HiOutlineUser className="text-2xl opacity-40" />
                          </div>
                        )}
                      </div>
                      <span className="text-[11px] font-medium text-body dark:text-bodydark">
                        Foto User
                      </span>
                    </div>
                  </div>
                  <span className="text-center text-[10px] text-body dark:text-bodydark">
                    Klik gambar untuk memperbesar pratinjau foto resolusi penuh.
                  </span>
                </div>
              </div>
            </PageCardLimited>

            {/* Lightbox Modals */}
            {dataAsset.Image && (
              <Lightbox
                open={openImage}
                close={() => setOpenImage(false)}
                slides={[{ src: `${IMAGE_ASSET}/${dataAsset.Image}` }]}
              />
            )}
            {dataAsset.Profile_Image && (
              <Lightbox
                open={openImageUser}
                close={() => setOpenImageUser(false)}
                slides={[{ src: `${IMAGE_USER}/${dataAsset.Profile_Image}` }]}
              />
            )}

            {/* Modal Edit Data Aset */}
            <CustomModal
              isOpen={openEditAssetModalState}
              onClose={() => setOpenEditAssetModalState(false)}
              icon={<HiOutlinePencilSquare className="text-xl text-primary" />}
              title={`Edit Data #${dataAsset.ID_Asset || ""}`}
              subtitle="Perbarui informasi spesifikasi atau foto unit mesin/kendaraan"
              maxWidth="max-w-3xl"
              footer={
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setOpenEditAssetModalState(false)}
                    className="hover:bg-gray-100 rounded-xl border border-stroke px-4 py-2 text-xs font-medium text-black transition-colors dark:border-strokedark dark:text-white dark:hover:bg-meta-4/40"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={savingAsset}
                    onClick={handleSaveAsset}
                    className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-primary/90 disabled:opacity-50"
                  >
                    {savingAsset ? "Menyimpan..." : "Simpan Perubahan Aset"}
                  </button>
                </div>
              }
            >
              <div className="space-y-4 text-xs">
                {/* 1. JIKA KAMERA SEDANG AKTIF: TAMPILKAN LIVE WEBCAM VIEWFINDER */}
                {isCameraActive ? (
                  <div className="relative space-y-2 overflow-hidden rounded-2xl border-2 border-primary/60 bg-black p-2 shadow-lg">
                    <div className="flex items-center justify-between px-2 py-1 text-xs text-white">
                      <span className="flex items-center gap-1.5 font-bold">
                        <HiOutlineCamera className="text-base text-primary" />
                        Kamera Aktif:{" "}
                        {cameraTarget === "asset" ? "Foto Aset" : "Foto User"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsCameraActive(false)}
                        className="rounded-lg bg-white/20 px-2 py-1 text-[11px] transition-colors hover:bg-white/30"
                      >
                        Tutup Kamera
                      </button>
                    </div>

                    <div className="relative flex items-center justify-center overflow-hidden rounded-xl bg-black">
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
                        onUserMediaError={(err) => {
                          console.error("Camera access error:", err);
                          NotifyError(
                            "Izin kamera ditolak. Silakan upload via berkas.",
                          );
                          setIsCameraActive(false);
                        }}
                        className="h-60 w-full object-cover sm:h-72"
                      />

                      {/* Framing Guide */}
                      <div className="pointer-events-none absolute inset-4 flex items-center justify-center rounded-xl border border-dashed border-white/30">
                        <span className="rounded-full bg-black/50 px-3 py-1 text-[10px] font-medium text-white/80 backdrop-blur-sm">
                          {cameraTarget === "asset"
                            ? "Arahkan ke mesin / aset"
                            : "Arahkan ke wajah pengguna"}
                        </span>
                      </div>
                    </div>

                    {/* Camera Action Buttons */}
                    <div className="flex items-center justify-between px-1 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setCameraFacing((prev) =>
                            prev === "environment" ? "user" : "environment",
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white/20 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/30"
                      >
                        <HiOutlineArrowPath className="text-sm" />
                        <span>Putar Kamera</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleCapturePhoto}
                        className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2 text-xs font-bold text-white shadow-md transition-all hover:bg-primary/90 active:scale-95"
                      >
                        <div className="h-3.5 w-3.5 rounded-full border-2 border-white bg-white/30" />
                        <span>Jepret Foto</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  /* 2. DUA KARTU FOTO: FOTO ASET DAN USER */
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    {/* Foto Aset */}
                    <div className="bg-gray-50/50 rounded-xl border border-stroke p-3.5 dark:border-strokedark dark:bg-meta-4/10">
                      <span className="mb-2 block text-[11px] font-bold text-black dark:text-white">
                        Foto Unit Aset
                      </span>
                      <div className="flex items-center gap-3">
                        <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-stroke bg-white shadow-sm dark:border-strokedark dark:bg-boxdark">
                          {imagePreview ? (
                            <img
                              src={imagePreview}
                              alt="Foto Aset"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <HiOutlinePhoto className="text-2xl text-body opacity-40 dark:text-bodydark" />
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <button
                            type="button"
                            onClick={() => handleStartCamera("asset")}
                            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-primary/90"
                          >
                            <HiOutlineCamera className="text-sm" />
                            <span>Buka Kamera</span>
                          </button>

                          <label className="hover:bg-gray-100 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-stroke bg-white px-2.5 py-1.5 text-xs font-semibold text-body transition-colors dark:border-strokedark dark:bg-boxdark dark:text-bodydark dark:hover:bg-meta-4">
                            <HiOutlinePhoto className="text-sm" />
                            <span>Pilih Berkas</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={handleImageFileChange}
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    {/* Foto User Profile */}
                    <div className="bg-gray-50/50 rounded-xl border border-stroke p-3.5 dark:border-strokedark dark:bg-meta-4/10">
                      <span className="mb-2 block text-[11px] font-bold text-black dark:text-white">
                        Foto User
                      </span>
                      <div className="flex items-center gap-3">
                        <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-stroke bg-white shadow-sm dark:border-strokedark dark:bg-boxdark">
                          {userImagePreview ? (
                            <img
                              src={userImagePreview}
                              alt="Foto User"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <HiOutlineUser className="text-2xl text-body opacity-40 dark:text-bodydark" />
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <button
                            type="button"
                            onClick={() => handleStartCamera("user")}
                            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-meta-5 px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-meta-5/90"
                          >
                            <HiOutlineCamera className="text-sm" />
                            <span>Buka Kamera</span>
                          </button>

                          <label className="hover:bg-gray-100 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-stroke bg-white px-2.5 py-1.5 text-xs font-semibold text-body transition-colors dark:border-strokedark dark:bg-boxdark dark:text-bodydark dark:hover:bg-meta-4">
                            <HiOutlinePhoto className="text-sm" />
                            <span>Pilih Berkas</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={handleUserImageFileChange}
                            />
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Grid Input Form Fields */}
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <FormInput
                      label="Deskripsi / Nama Aset"
                      required
                      value={editDesc}
                      type="text"
                      placeholder="Nama / Deskripsi unit..."
                      onChange={(val) => setEditDesc(val)}
                    />
                  </div>

                  <FormInput
                    label="Manufaktur / Brand"
                    value={editManufacture}
                    type="text"
                    placeholder="Contoh: Mitsubishi, Daikin, dll..."
                    onChange={(val) => setEditManufacture(val)}
                  />

                  <FormInput
                    label="Model / Seri"
                    value={editModel}
                    type="text"
                    placeholder="Nomor model / tipe..."
                    onChange={(val) => setEditModel(val)}
                  />

                  <FormInput
                    label="No. Polisi / No. Unit"
                    value={editNo}
                    type="text"
                    placeholder="Nomor plat atau kode fisik unit..."
                    onChange={(val) => setEditNo(val)}
                  />

                  <FormInput
                    label="Lokasi / Penempatan"
                    value={editLocation}
                    type="text"
                    placeholder="Gedung, lantai, area..."
                    onChange={(val) => setEditLocation(val)}
                  />

                  <FormInput
                    label="Penanggung Jawab / User"
                    value={editUser}
                    type="text"
                    placeholder="Nama pemegang unit..."
                    onChange={(val) => setEditUser(val)}
                  />

                  <FormInput
                    label="Kategori PM"
                    value={editPMCategory}
                    type="text"
                    placeholder="Kategori preventive maintenance..."
                    onChange={(val) => setEditPMCategory(val)}
                  />

                  <FormInput
                    label="Tahun Pembuatan"
                    value={editYear}
                    type="text"
                    placeholder="Contoh: 2021..."
                    onChange={(val) => setEditYear(val)}
                  />
                </div>
              </div>
            </CustomModal>

            {/* Modal Cetak QRCode Aset */}
            <CustomModal
              isOpen={qrModalOpen}
              onClose={() => setQrModalOpen(false)}
              icon={<HiOutlineQrCode className="text-xl text-primary" />}
              title="Cetak QRCode Aset"
              subtitle={dataAsset.Description || dataAsset.ID_Asset}
              maxWidth="max-w-sm"
              footer={
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={handlePrintQr}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-primary/90"
                  >
                    <HiOutlinePrinter className="text-sm" />
                    <span>Cetak QRCode</span>
                  </button>
                </div>
              }
            >
              <div className="flex flex-col items-center justify-center space-y-3 py-2 text-center">
                {qrDataUrl && (
                  <div className="shadow-xs rounded-2xl border border-stroke bg-white p-3 dark:border-strokedark">
                    <img
                      src={qrDataUrl}
                      alt={`QRCode ${dataAsset.ID_Asset || idAsset}`}
                      className="h-52 w-52 object-contain"
                    />
                  </div>
                )}
                <div>
                  <div className="font-mono text-base font-bold text-black dark:text-white">
                    {dataAsset.ID_Asset || idAsset}
                  </div>
                  <div className="text-xs text-body dark:text-bodydark">
                    {dataAsset.Description || "-"}
                  </div>
                </div>
              </div>
            </CustomModal>

            {/* KHUSUS ASSET GENSET BFNMF0402: MENU & RIWAYAT PEMANASAN */}
            {dataAsset.ID_Asset === "BFNMF0402" && (
              <PageCardLimited>
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-stroke pb-3 dark:border-strokedark">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-danger text-white shadow-md">
                        <BsFire className="text-lg" />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-black dark:text-white">
                          Pemanasan Rutin Genset
                        </h2>
                        <p className="text-xs text-body dark:text-bodydark">
                          Jadwal verifikasi scan dan catatan riwayat operasi
                          pemanasan genset
                        </p>
                      </div>
                    </div>
                  </div>
                  <Pemanasan />
                </div>
              </PageCardLimited>
            )}

            {/* 1. DATA PERBAIKAN: Kartu Riwayat Perawatan & Perbaikan (F.BFNM.026/0) */}
            <PageCardLimited>
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stroke pb-4 dark:border-strokedark">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-black dark:text-white">
                        Kartu Riwayat Perawatan & Perbaikan
                      </h3>
                      <span className="font-mono rounded bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                        F.BFNM.026/0
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md border border-warning/20 bg-warning/10 px-2.5 py-0.5 text-[11px] font-bold text-warning">
                        <HiOutlineClock className="text-xs" />
                        MTTR: {mttr} Jam
                      </span>
                    </div>
                    <p className="text-xs text-body dark:text-bodydark">
                      Daftar seluruh tiket permintaan perbaikan (CM) dan
                      perawatan rutin (PM) • MTTR dihitung dari rata-rata waktu
                      pengerjaan kerusakan ({completedRepairsCount} perbaikan
                      selesai)
                    </p>
                  </div>

                  {/* Search Bar */}
                  <div className="w-full sm:w-72">
                    <FormInput
                      value={keyword}
                      type="text"
                      onChange={(val) => setKeyword(val)}
                      placeholder="Cari tiket, kendala, atau pemohon..."
                      icon={<HiOutlineSearch />}
                    />
                  </div>
                </div>

                {/* Table */}
                <div className="overflow-x-clip">
                  <table className="w-full table-auto text-left text-xs">
                    <thead className="shadow-xs sticky top-[70px] z-20 bg-slate-100 dark:bg-boxdark-2">
                      <tr className="border-b border-stroke text-body dark:border-strokedark dark:text-bodydark">
                        <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                          ID Request
                        </th>
                        <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                          Tanggal
                        </th>
                        <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                          Pemohon
                        </th>
                        <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                          Kendala / Uraian
                        </th>
                        <th className="bg-slate-100 px-4 py-3 font-semibold dark:bg-boxdark-2">
                          Tipe
                        </th>
                        <th className="bg-slate-100 px-4 py-3 text-center font-semibold dark:bg-boxdark-2">
                          Waktu Servis
                        </th>
                        <th className="bg-slate-100 px-4 py-3 text-center font-semibold dark:bg-boxdark-2">
                          Status
                        </th>
                        <th className="bg-slate-100 px-4 py-3 text-center font-semibold dark:bg-boxdark-2">
                          Aksi
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stroke dark:divide-strokedark">
                      {filteredDataService.length === 0 ? (
                        <tr>
                          <td
                            colSpan={8}
                            className="py-8 text-center text-body dark:text-bodydark"
                          >
                            Tidak ada riwayat perbaikan yang sesuai kriteria.
                          </td>
                        </tr>
                      ) : (
                        filteredDataService.map((item, index) => {
                          const cardStatus = RepairStatus(item.Step);
                          const isSelected =
                            selectedCase?.ID_Request === item.ID_Request;
                          return (
                            <tr
                              key={index}
                              onClick={() => {
                                setSelectedCase(item);
                                if (
                                  item.Maintenance_Type === "PM" &&
                                  item.new_checklist
                                ) {
                                  try {
                                    const parsed =
                                      typeof item.new_checklist === "string"
                                        ? JSON.parse(item.new_checklist)
                                        : item.new_checklist;
                                    setSelectedChecklist(parsed);
                                  } catch (err) {
                                    setSelectedChecklist([]);
                                  }
                                } else {
                                  setSelectedChecklist([]);
                                }
                                fetch_detail_service(item.ID_Request);
                              }}
                              className={`cursor-pointer transition-colors ${
                                isSelected
                                  ? "bg-primary/5 dark:bg-primary/10"
                                  : "hover:bg-gray-50 dark:hover:bg-meta-4/10"
                              }`}
                            >
                              <td className="font-mono px-4 py-3 font-bold text-black dark:text-white">
                                {item.ID_Request}
                              </td>
                              <td className="whitespace-nowrap px-4 py-3 text-body dark:text-bodydark">
                                {formatDate(item.Time_Request)}
                              </td>
                              <td className="px-4 py-3 font-medium text-black dark:text-white">
                                {item.Requestor}
                              </td>
                              <td className="max-w-xs truncate px-4 py-3 text-body dark:text-bodydark">
                                {item.Problem}
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                    item.Maintenance_Type === "PM"
                                      ? "bg-meta-3/15 text-meta-3"
                                      : "bg-danger/15 text-danger"
                                  }`}
                                >
                                  {item.Maintenance_Type === "PM"
                                    ? "PM Rutin"
                                    : "Perbaikan"}
                                </span>
                              </td>
                              <td className="whitespace-nowrap px-4 py-3 text-center">
                                {item.repair_hours !== null &&
                                item.repair_hours !== undefined ? (
                                  <span className="font-mono text-xs font-bold text-black dark:text-white">
                                    {item.repair_hours} Jam
                                  </span>
                                ) : (
                                  <span className="text-[11px] text-body dark:text-bodydark">
                                    -
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-center">
                                <span
                                  className="shadow-xs inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white"
                                  style={{
                                    backgroundColor:
                                      cardStatus.hexColor || "#3C50E0",
                                  }}
                                >
                                  {cardStatus.status}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-center">
                                {parseInt(userLevel) <= 3 &&
                                  parseInt(item.Step) >= 3 &&
                                  parseInt(item.Step) <= 5 && (
                                    <button
                                      type="button"
                                      title="Tambah Suku Cadang (Part Out)"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setStockOutServiceId(
                                          item.ID_Request || "",
                                        );
                                        setModalStockOut(true);
                                      }}
                                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors hover:bg-primary hover:text-white"
                                    >
                                      <FaPlus className="text-xs" />
                                    </button>
                                  )}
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
                  totalItems={totalServiceCount}
                  itemsPerPage={itemPerPage}
                  onPageChange={setCurrentPage}
                  onItemsPerPageChange={(size) => {
                    setItemPerPage(size);
                    setCurrentPage(1);
                  }}
                  pageSizeOptions={[10, 15, 25, 50]}
                  itemLabel="riwayat"
                />
              </div>
            </PageCardLimited>

            {/* Selected Case Document Preview (F.BFNM.025/0) */}
            {selectedCase && (
              <PageCardLimited>
                <div className="space-y-6">
                  {/* Document Header */}
                  <div className="flex items-start justify-between border-b border-stroke pb-4 dark:border-strokedark">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-primary">
                        PT Balifoam Nusamegah
                      </span>
                      <h3 className="text-lg font-bold text-black dark:text-white">
                        Surat Permohonan Perbaikan / Perawatan
                      </h3>
                      <span className="text-xs text-body dark:text-bodydark">
                        Formulir Registrasi: #{selectedCase.ID_Request}
                      </span>
                    </div>
                    <span className="font-mono rounded-lg border border-stroke px-2.5 py-1 text-xs font-semibold text-black dark:border-strokedark dark:text-white">
                      F.BFNM.025/0
                    </span>
                  </div>

                  {/* Metadata Grid */}
                  <div className="grid grid-cols-1 gap-6 text-xs md:grid-cols-2">
                    <div className="bg-gray-50 space-y-2 rounded-xl p-4 dark:bg-meta-4/20">
                      <div className="flex justify-between">
                        <span className="text-body dark:text-bodydark">
                          ID Asset:
                        </span>
                        <span className="font-mono font-bold text-black dark:text-white">
                          {dataAsset.ID_Asset}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-body dark:text-bodydark">
                          Deskripsi:
                        </span>
                        <span className="font-semibold text-black dark:text-white">
                          {dataAsset.Description}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-body dark:text-bodydark">
                          Model / Seri:
                        </span>
                        <span className="font-semibold text-black dark:text-white">
                          {dataAsset.Manufacture}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-body dark:text-bodydark">
                          Pemegang Unit:
                        </span>
                        <span className="font-semibold text-black dark:text-white">
                          {dataAsset.User}
                        </span>
                      </div>
                    </div>

                    <div className="bg-gray-50 space-y-2 rounded-xl p-4 dark:bg-meta-4/20">
                      <div className="flex justify-between">
                        <span className="text-body dark:text-bodydark">
                          No. Registrasi:
                        </span>
                        <span className="font-mono font-bold text-black dark:text-white">
                          {selectedCase.ID_Request}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-body dark:text-bodydark">
                          Tanggal Pengajuan:
                        </span>
                        <span className="font-semibold text-black dark:text-white">
                          {formatDateLocal(selectedCase.Time_Request)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-body dark:text-bodydark">
                          Pemohon (Requestor):
                        </span>
                        <span className="font-semibold text-black dark:text-white">
                          {selectedCase.Requestor}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-body dark:text-bodydark">
                          Status Pengerjaan:
                        </span>
                        <span className="font-bold text-primary">
                          {RepairStatus(selectedCase.Step)?.status}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Problem & Solution Blocks */}
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-xl border border-stroke bg-white p-4 dark:border-strokedark dark:bg-boxdark">
                      <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                        Keluhan / Gejala Kerusakan
                      </span>
                      <p className="whitespace-pre-wrap text-xs leading-relaxed text-body dark:text-bodydark">
                        {selectedCase.Problem || "-"}
                      </p>
                    </div>

                    <div className="rounded-xl border border-stroke bg-white p-4 dark:border-strokedark dark:bg-boxdark">
                      <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                        Tindakan Perbaikan / Solusi
                      </span>
                      <p className="whitespace-pre-wrap text-xs leading-relaxed text-body dark:text-bodydark">
                        {selectedCase.Solution || "Belum ada catatan solusi."}
                      </p>
                    </div>
                  </div>

                  {/* Signatures Row */}
                  <div className="grid grid-cols-1 gap-4 border-t border-stroke pt-4 text-center text-xs dark:border-strokedark sm:grid-cols-3">
                    <div className="bg-gray-50 rounded-xl p-4 dark:bg-meta-4/20">
                      <span className="mb-8 block text-[11px] text-body dark:text-bodydark">
                        Teknisi Pelaksana
                      </span>
                      <span className="block font-bold text-black dark:text-white">
                        {selectedCase.Technician || "-"}
                      </span>
                      <span className="text-[10px] text-body dark:text-bodydark">
                        {selectedCase.Time_Response
                          ? formatDateTime1(selectedCase.Time_Response)
                          : ""}
                      </span>
                    </div>

                    <div className="bg-gray-50 rounded-xl p-4 dark:bg-meta-4/20">
                      <span className="mb-8 block text-[11px] text-body dark:text-bodydark">
                        SPV Teknisi (Pemeriksa)
                      </span>
                      <span className="block font-bold text-black dark:text-white">
                        {selectedCase.Tech_SPV_Name || "-"}
                      </span>
                      <span className="text-[10px] text-body dark:text-bodydark">
                        {selectedCase.Tech_SPV
                          ? formatDateTime1(selectedCase.Tech_SPV)
                          : ""}
                      </span>
                    </div>

                    <div className="bg-gray-50 rounded-xl p-4 dark:bg-meta-4/20">
                      <span className="mb-8 block text-[11px] text-body dark:text-bodydark">
                        Mengetahui (Penerima)
                      </span>
                      <span className="block font-bold text-black dark:text-white">
                        {selectedCase.Prod_SPV_Name ||
                          (String(selectedCase.Step) === "7"
                            ? selectedCase.Requestor
                            : "-")}
                      </span>
                      <span className="text-[10px] text-body dark:text-bodydark">
                        {selectedCase.Prod_SPV
                          ? formatDateTime1(selectedCase.Prod_SPV)
                          : ""}
                      </span>
                    </div>
                  </div>

                  {/* Spare Parts List */}
                  {partList.length > 0 && (
                    <div className="rounded-xl border border-stroke p-4 dark:border-strokedark">
                      <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                        Suku Cadang & Jasa Terpakai
                      </h4>
                      <div className="divide-y divide-stroke dark:divide-strokedark">
                        {partList.map((item, index) => (
                          <div
                            key={index}
                            onClick={() => {
                              if (item.dpm?.includes("SO")) {
                                router.push(`/parts/${item.id_part}`);
                              } else if (item.id_register) {
                                router.push(`/partsorder/${item.id_register}`);
                              }
                            }}
                            className="hover:bg-gray-50 flex cursor-pointer items-center justify-between rounded-lg px-2 py-2 text-xs transition-colors dark:hover:bg-meta-4/20"
                          >
                            <div>
                              <span className="block font-semibold text-black dark:text-white">
                                {item.description}
                              </span>
                              <span className="text-[10px] text-body dark:text-bodydark">
                                Ref: {item.dpm}{" "}
                                {item.source ? `• ${item.source}` : ""}
                              </span>
                            </div>
                            <div className="text-right">
                              {parseInt(userLevel) <= 2 &&
                                Number(item.amount || item.total_cost || 0) >
                                  0 && (
                                  <span className="font-mono block text-xs font-bold text-success">
                                    Rp{" "}
                                    {Number(
                                      item.amount || item.total_cost || 0,
                                    ).toLocaleString("id-ID")}
                                  </span>
                                )}
                              <span className="font-mono rounded-md bg-primary/10 px-2.5 py-0.5 text-[11px] font-bold text-primary">
                                {item.quantity} {item.unit || "pcs"}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* External Service List for Selected Ticket */}
                  {servisList.length > 0 && (
                    <div className="rounded-xl border border-stroke p-4 dark:border-strokedark">
                      <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                        Servis / Bengkel Luar Terkait Tiket Ini
                      </h4>
                      <div className="divide-y divide-stroke dark:divide-strokedark">
                        {servisList.map((item, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between rounded-lg px-2 py-2 text-xs"
                          >
                            <div>
                              <span className="block font-semibold text-black dark:text-white">
                                {item.item || item.description || "Jasa Servis"}
                              </span>
                              <span className="text-[10px] text-body dark:text-bodydark">
                                Vendor: {item.supplier || "-"} • Ref: #
                                {item.id_register}
                              </span>
                            </div>
                            {parseInt(userLevel) <= 2 && (
                              <span className="font-mono rounded-md bg-warning/10 px-2.5 py-1 font-bold text-warning">
                                Rp{" "}
                                {Number(item.amount || 0).toLocaleString(
                                  "id-ID",
                                )}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Checklist if PM */}
                  {selectedChecklist.length > 0 && (
                    <div className="rounded-xl border border-stroke p-4 dark:border-strokedark">
                      <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                        Daftar Checklist Pemeliharaan
                      </h4>
                      <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                        {selectedChecklist.map((item, index) => (
                          <div
                            key={index}
                            className="bg-gray-50 flex items-center justify-between rounded-lg p-2 dark:bg-meta-4/20"
                          >
                            <span className="pr-2 text-black dark:text-white">
                              {item.description}
                            </span>
                            <div className="shrink-0">
                              {item.widget === "C" ? (
                                item.checked ? (
                                  <FaCheckSquare className="text-base text-success" />
                                ) : (
                                  <MdCheckBoxOutlineBlank className="text-base text-body opacity-40 dark:text-bodydark" />
                                )
                              ) : (
                                <span className="font-mono font-bold text-primary">
                                  {item.value || "-"}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Foto Dokumentasi Perbaikan / Perawatan */}
                  {galleryList.length > 0 && (
                    <div className="rounded-xl border border-stroke p-4 dark:border-strokedark">
                      <h4 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                        <HiOutlinePhoto className="text-base text-primary" />
                        <span>Foto Dokumentasi ({galleryList.length})</span>
                      </h4>
                      <div className="flex flex-wrap gap-3">
                        {galleryList.map((item, index) => (
                          <div
                            key={index}
                            onClick={() =>
                              setSelectedPreviewImage(
                                `${IMAGE_GALLERY}/${item.Image_Name}`,
                              )
                            }
                            className="bg-gray-100 shadow-xs group relative flex h-28 w-36 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-stroke transition-transform hover:scale-105 dark:border-strokedark dark:bg-meta-4/40"
                          >
                            <img
                              src={`${IMAGE_GALLERY}/${item.Image_Name}`}
                              alt={`Dokumentasi ${index + 1}`}
                              className="h-full w-full object-cover"
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.style.display = "none";
                                if (e.currentTarget.nextElementSibling) {
                                  e.currentTarget.nextElementSibling.style.display =
                                    "flex";
                                }
                              }}
                            />
                            <div
                              style={{ display: "none" }}
                              className="flex h-full w-full flex-col items-center justify-center p-2 text-center text-body dark:text-bodydark"
                            >
                              <HiOutlinePhoto className="mb-1 text-2xl opacity-40" />
                              <span className="text-[10px] opacity-60">
                                Tidak ditemukan
                              </span>
                            </div>
                            <div className="pointer-events-none absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/20" />

                            {/* Tombol Hapus Khusus Role <= 3 */}
                            {parseInt(userLevel) <= 3 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteCaseImage(item.Image_Name);
                                }}
                                className="absolute right-1.5 top-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-danger text-white shadow-md hover:bg-danger/80 active:scale-95"
                                title="Hapus foto ini"
                              >
                                <HiOutlineTrash className="text-xs" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </PageCardLimited>
            )}

            {/* 2. PEMAKAIAN SUKU CADANG & PERKIRAAN KEBUTUHAN MESIN */}
            <PageCardLimited>
              <div className="space-y-6">
                {/* Section Header */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stroke pb-4 dark:border-strokedark">
                  <div>
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-meta-5/10 text-meta-5">
                        <HiOutlineWrenchScrewdriver className="text-lg" />
                      </div>
                      <h3 className="text-base font-bold text-black dark:text-white">
                        Pemakaian Suku Cadang & Perkiraan Kebutuhan Mesin
                      </h3>
                    </div>
                    <p className="mt-1 text-xs text-body dark:text-bodydark">
                      Analisis konsumsi suku cadang per bulan dan estimasi
                      kebutuhan komponen rutin untuk mesin ini
                    </p>
                  </div>

                  {/* Quick Summary Badges */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {parseInt(userLevel) <= 2 && (
                      <div className="bg-gray-50 rounded-xl border border-stroke/50 px-3 py-1.5 dark:border-strokedark/50 dark:bg-meta-4/20">
                        <span className="block text-[10px] text-body dark:text-bodydark">
                          Total Biaya Maintenance
                        </span>
                        <span className="font-mono font-bold text-primary">
                          Rp{" "}
                          {Number(
                            partsUsage.summary?.grand_total_cost || 0,
                          ).toLocaleString("id-ID")}
                        </span>
                      </div>
                    )}
                    <div className="bg-gray-50 rounded-xl border border-stroke/50 px-3 py-1.5 dark:border-strokedark/50 dark:bg-meta-4/20">
                      <span className="block text-[10px] text-body dark:text-bodydark">
                        MTTR (Mean Time to Repair)
                      </span>
                      <span className="flex items-center gap-1 font-bold text-black dark:text-white">
                        <span className="font-mono text-warning">{mttr}</span>{" "}
                        Jam
                        <span className="text-[10px] font-normal text-body dark:text-bodydark">
                          ({completedRepairsCount} perbaikan)
                        </span>
                      </span>
                    </div>
                    <div className="bg-gray-50 rounded-xl border border-stroke/50 px-3 py-1.5 dark:border-strokedark/50 dark:bg-meta-4/20">
                      <span className="block text-[10px] text-body dark:text-bodydark">
                        Total Terpasang
                      </span>
                      <span className="font-bold text-black dark:text-white">
                        {partsUsage.summary?.total_parts_replaced || 0} unit
                        part
                      </span>
                    </div>
                    <div className="bg-gray-50 rounded-xl border border-stroke/50 px-3 py-1.5 dark:border-strokedark/50 dark:bg-meta-4/20">
                      <span className="block text-[10px] text-body dark:text-bodydark">
                        Variasi Part
                      </span>
                      <span className="font-bold text-black dark:text-white">
                        {partsUsage.summary?.distinct_parts_count || 0} jenis
                        suku cadang
                      </span>
                    </div>
                  </div>
                </div>

                {/* Sub-section 0: Grafik & Analisis Biaya Pemeliharaan Mesin (Hanya Level <= 2) */}
                {parseInt(userLevel) <= 2 && (
                  <div className="rounded-2xl border border-stroke bg-white p-4 dark:border-strokedark dark:bg-boxdark/60">
                    <div className="mb-3 flex items-center justify-between border-b border-stroke pb-3 dark:border-strokedark">
                      <div>
                        <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                          <HiOutlineArrowTrendingUp className="text-sm text-primary" />
                          Tren Biaya Pemeliharaan Mesin per Bulan
                        </h4>
                        <span className="text-[11px] text-body dark:text-bodydark">
                          Statistik pengeluaran biaya suku cadang dan jasa
                          perbaikan mesin ini dari bulan ke bulan
                        </span>
                      </div>
                    </div>

                    <AssetMaintenanceCostChart
                      costTrend={partsUsage.cost_trend || []}
                      summary={partsUsage.summary || {}}
                    />
                  </div>
                )}

                {/* Sub-section 1: Perkiraan Kebutuhan Rutin Mesin Ini (Tabel & Paginasi 10/hal) */}
                <div>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                        <BsBoxSeam className="text-sm text-primary" />
                        Perkiraan Kebutuhan Suku Cadang Rutin Mesin Ini
                      </h4>
                      <span className="text-[11px] text-body dark:text-bodydark">
                        Dihitung otomatis dari siklus & frekuensi penggantian
                        suku cadang pada unit mesin ini
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-body dark:text-bodydark">
                      Total:{" "}
                      <span className="font-bold text-black dark:text-white">
                        {routineItems.length}
                      </span>{" "}
                      part
                    </span>
                  </div>

                  {routineItems.length === 0 ? (
                    <div className="bg-gray-50 rounded-xl border border-stroke p-6 text-center text-xs text-body dark:border-strokedark dark:bg-meta-4/10 dark:text-bodydark">
                      Belum ada riwayat penggantian suku cadang pada unit mesin
                      ini.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full table-auto text-left text-xs">
                        <thead>
                          <tr className="bg-gray-50 border-b border-stroke text-body dark:border-strokedark dark:bg-meta-4/20 dark:text-bodydark">
                            <th className="w-12 px-3 py-2.5 text-center font-semibold">
                              No
                            </th>
                            <th className="px-3 py-2.5 font-semibold">
                              Kode / Vendor
                            </th>
                            <th className="px-3 py-2.5 font-semibold">
                              Nama Suku Cadang
                            </th>
                            <th className="px-3 py-2.5 text-center font-semibold">
                              Frekuensi
                            </th>
                            <th className="px-3 py-2.5 text-center font-semibold">
                              Total Terpakai
                            </th>
                            <th className="px-3 py-2.5 text-center font-semibold">
                              Laju Konsumsi
                            </th>
                            <th className="px-3 py-2.5 text-center font-semibold">
                              Estimasi Kebutuhan / Bln
                            </th>
                            {parseInt(userLevel) <= 2 && (
                              <>
                                <th className="px-3 py-2.5 text-right font-semibold">
                                  Harga Satuan
                                </th>
                                <th className="px-3 py-2.5 text-right font-semibold">
                                  Est. Biaya / Bln
                                </th>
                              </>
                            )}
                            <th className="px-3 py-2.5 font-semibold">
                              Supplier Terakhir
                            </th>
                            <th className="px-3 py-2.5 text-center font-semibold">
                              Stok Gudang
                            </th>
                            <th className="px-3 py-2.5 font-semibold">
                              Lokasi Rak
                            </th>
                            <th className="px-3 py-2.5 text-center font-semibold">
                              Aksi
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stroke dark:divide-strokedark">
                          {displayedRoutineItems.map((part, pIdx) => {
                            const isWarehouseReady =
                              Number(part.available || 0) >=
                              Number(part.recommended_monthly_stock || 1);
                            const rowNumber =
                              (routinePage - 1) * routinePageSize + pIdx + 1;
                            return (
                              <tr
                                key={part.id_part || pIdx}
                                className="hover:bg-gray-50 transition-colors dark:hover:bg-meta-4/10"
                              >
                                <td className="font-mono px-3 py-2.5 text-center text-body dark:text-bodydark">
                                  {rowNumber}
                                </td>
                                <td className="font-mono whitespace-nowrap px-3 py-2.5 font-bold text-primary">
                                  <span
                                    onClick={() =>
                                      router.push(`/parts/${part.id_part}`)
                                    }
                                    className="cursor-pointer hover:underline"
                                  >
                                    {part.vendor_code || "-"}
                                  </span>
                                </td>
                                <td className="min-w-[180px] px-3 py-2.5 font-semibold text-black dark:text-white">
                                  {part.description}
                                </td>
                                <td className="whitespace-nowrap px-3 py-2.5 text-center">
                                  <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                                    {part.frequency_label}
                                  </span>
                                </td>
                                <td className="whitespace-nowrap px-3 py-2.5 text-center">
                                  <span className="font-mono font-bold text-black dark:text-white">
                                    {part.total_qty} {part.unit}
                                  </span>
                                  <span className="block text-[10px] text-body dark:text-bodydark">
                                    ({part.times_used}x ganti)
                                  </span>
                                </td>
                                <td className="font-mono whitespace-nowrap px-3 py-2.5 text-center font-bold text-meta-5">
                                  ~{part.monthly_rate}{" "}
                                  <span className="text-[10px] font-normal text-body dark:text-bodydark">
                                    {part.unit}/bln
                                  </span>
                                </td>
                                <td className="whitespace-nowrap px-3 py-2.5 text-center">
                                  <span className="font-mono rounded-lg bg-primary/10 px-2.5 py-1 font-bold text-primary">
                                    {part.recommended_monthly_stock} {part.unit}
                                  </span>
                                </td>
                                {parseInt(userLevel) <= 2 && (
                                  <>
                                    <td className="font-mono whitespace-nowrap px-3 py-2.5 text-right text-xs font-semibold text-black dark:text-white">
                                      {Number(part.unit_price || 0) > 0 ? (
                                        <span>
                                          Rp{" "}
                                          {Number(
                                            part.unit_price,
                                          ).toLocaleString("id-ID")}
                                        </span>
                                      ) : (
                                        <span className="text-[10px] text-body dark:text-bodydark">
                                          Rp 0
                                        </span>
                                      )}
                                    </td>
                                    <td className="font-mono whitespace-nowrap px-3 py-2.5 text-right text-xs font-bold text-primary">
                                      {Number(part.est_monthly_cost || 0) >
                                      0 ? (
                                        <span>
                                          Rp{" "}
                                          {Number(
                                            part.est_monthly_cost,
                                          ).toLocaleString("id-ID")}
                                        </span>
                                      ) : (
                                        <span className="text-[10px] text-body dark:text-bodydark">
                                          Rp 0
                                        </span>
                                      )}
                                    </td>
                                  </>
                                )}
                                <td
                                  className="max-w-[130px] truncate whitespace-nowrap px-3 py-2.5 text-xs text-body dark:text-bodydark"
                                  title={part.supplier || "-"}
                                >
                                  {part.supplier || "-"}
                                </td>
                                <td className="whitespace-nowrap px-3 py-2.5 text-center">
                                  <span
                                    className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                      isWarehouseReady
                                        ? "bg-success/15 text-success"
                                        : "bg-danger/15 text-danger"
                                    }`}
                                  >
                                    {part.available} {part.unit}
                                  </span>
                                </td>
                                <td className="whitespace-nowrap px-3 py-2.5 text-body dark:text-bodydark">
                                  {part.location || "-"}
                                </td>
                                <td className="whitespace-nowrap px-3 py-2.5 text-center">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      router.push(`/parts/${part.id_part}`)
                                    }
                                    className="rounded-lg border border-stroke px-2.5 py-1 text-[11px] font-semibold text-primary transition-colors hover:bg-primary hover:text-white dark:border-strokedark"
                                  >
                                    Detail Part
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Pagination Kontrol Part Rutin */}
                  <Pagination
                    currentPage={routinePage}
                    totalItems={routineItems.length}
                    itemsPerPage={routinePageSize}
                    onPageChange={setRoutinePage}
                    onItemsPerPageChange={(size) => {
                      setRoutinePageSize(size);
                      setRoutinePage(1);
                    }}
                    pageSizeOptions={[10, 15, 25, 50]}
                    itemLabel="suku cadang"
                  />
                </div>

                {/* Sub-section 2: Riwayat Pemakaian Part per Bulan (Dropdown Bulan & Paginasi 10/hal) */}
                <div className="border-t border-stroke pt-4 dark:border-strokedark">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                        <HiOutlineCalendar className="text-sm text-meta-5" />
                        Riwayat Pemakaian Part per Bulan
                      </h4>
                      <span className="text-[11px] text-body dark:text-bodydark">
                        Rincian log penggantian komponen suku cadang pada unit
                        mesin ini
                      </span>
                    </div>

                    {/* Month Filter Dropdown */}
                    <div className="flex items-center gap-2">
                      <label className="whitespace-nowrap text-xs font-bold text-body dark:text-bodydark">
                        Pilih Bulan:
                      </label>
                      <select
                        value={selectedUsageMonth}
                        onChange={(e) => {
                          setSelectedUsageMonth(e.target.value);
                          setHistoryPage(1);
                        }}
                        className="shadow-xs cursor-pointer rounded-xl border border-stroke bg-white px-3 py-1.5 text-xs font-semibold text-black outline-none transition-colors focus:border-primary dark:border-strokedark dark:bg-boxdark dark:text-white"
                      >
                        <option value="ALL">
                          Semua Bulan ({allHistoryItems.length} transaksi
                          {parseInt(userLevel) <= 2
                            ? ` • Rp ${Number(partsUsage.summary?.grand_total_cost || 0).toLocaleString("id-ID")}`
                            : ""}
                          )
                        </option>
                        {partsUsage.monthly_breakdown?.map((m) => (
                          <option key={m.month_key} value={m.month_key}>
                            {m.month_label} (
                            {parseInt(userLevel) <= 2
                              ? `Rp ${Number(m.total_cost || 0).toLocaleString("id-ID")} • `
                              : ""}
                            {m.total_qty} part)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Table of Monthly Parts Consumed */}
                  <div className="overflow-x-auto">
                    <table className="w-full table-auto text-left text-xs">
                      <thead>
                        <tr className="bg-gray-50 border-b border-stroke text-body dark:border-strokedark dark:bg-meta-4/20 dark:text-bodydark">
                          <th className="w-12 px-3 py-2.5 text-center font-semibold">
                            No
                          </th>
                          <th className="px-3 py-2.5 font-semibold">Tanggal</th>
                          <th className="px-3 py-2.5 font-semibold">Bulan</th>
                          <th className="px-3 py-2.5 font-semibold">
                            Part Number
                          </th>
                          <th className="px-3 py-2.5 font-semibold">
                            Nama Suku Cadang
                          </th>
                          <th className="px-3 py-2.5 text-center font-semibold">
                            Jumlah (Qty)
                          </th>
                          {parseInt(userLevel) <= 2 && (
                            <>
                              <th className="px-3 py-2.5 text-right font-semibold">
                                Harga Satuan
                              </th>
                              <th className="px-3 py-2.5 text-right font-semibold">
                                Total Biaya
                              </th>
                            </>
                          )}
                          <th className="px-3 py-2.5 font-semibold">
                            Supplier / Sumber
                          </th>
                          <th className="px-3 py-2.5 font-semibold">
                            Lokasi Rak
                          </th>
                          <th className="px-3 py-2.5 font-semibold">
                            No. Tiket
                          </th>
                          <th className="px-3 py-2.5 font-semibold">
                            Keterangan Perbaikan
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stroke dark:divide-strokedark">
                        {displayedHistoryItems.length === 0 ? (
                          <tr>
                            <td
                              colSpan={12}
                              className="py-6 text-center text-body dark:text-bodydark"
                            >
                              Tidak ada data pemakaian part untuk periode ini.
                            </td>
                          </tr>
                        ) : (
                          <>
                            {displayedHistoryItems.map((item, idx) => {
                              const rowNumber =
                                (historyPage - 1) * historyPageSize + idx + 1;
                              return (
                                <tr
                                  key={idx}
                                  className="hover:bg-gray-50 transition-colors dark:hover:bg-meta-4/10"
                                >
                                  <td className="font-mono px-3 py-2.5 text-center text-body dark:text-bodydark">
                                    {rowNumber}
                                  </td>
                                  <td className="whitespace-nowrap px-3 py-2.5 font-medium text-black dark:text-white">
                                    {formatDateLocal(item.date)}
                                  </td>
                                  <td className="whitespace-nowrap px-3 py-2.5 font-semibold text-body dark:text-bodydark">
                                    {item.month_label}
                                  </td>
                                  <td className="font-mono px-3 py-2.5 font-bold text-primary">
                                    <span
                                      onClick={() =>
                                        router.push(`/parts/${item.id_part}`)
                                      }
                                      className="cursor-pointer hover:underline"
                                    >
                                      {item.vendor_code || "-"}
                                    </span>
                                  </td>
                                  <td className="px-3 py-2.5 font-semibold text-black dark:text-white">
                                    {item.description}
                                  </td>
                                  <td className="font-mono whitespace-nowrap px-3 py-2.5 text-center font-bold text-warning">
                                    -{item.qty} {item.unit || "pcs"}
                                  </td>
                                  {parseInt(userLevel) <= 2 && (
                                    <>
                                      <td className="font-mono whitespace-nowrap px-3 py-2.5 text-right text-xs font-semibold text-body dark:text-bodydark">
                                        {Number(item.unit_price || 0) > 0 ? (
                                          `Rp ${Number(item.unit_price).toLocaleString("id-ID")}`
                                        ) : (
                                          <span className="text-[10px] text-body dark:text-bodydark">
                                            Rp 0
                                          </span>
                                        )}
                                      </td>
                                      <td className="font-mono whitespace-nowrap px-3 py-2.5 text-right text-xs font-bold text-black dark:text-white">
                                        {Number(item.total_cost || 0) > 0 ? (
                                          <span className="font-bold text-primary">
                                            Rp{" "}
                                            {Number(
                                              item.total_cost,
                                            ).toLocaleString("id-ID")}
                                          </span>
                                        ) : (
                                          <span className="text-[10px] text-body dark:text-bodydark">
                                            Rp 0
                                          </span>
                                        )}
                                      </td>
                                    </>
                                  )}
                                  <td className="whitespace-nowrap px-3 py-2.5 text-xs text-body dark:text-bodydark">
                                    <span className="block font-medium text-black dark:text-white">
                                      {item.supplier || "-"}
                                    </span>
                                    <div className="mt-0.5 flex items-center gap-1.5">
                                      {item.dpm && item.dpm !== "-" && (
                                        <span className="font-mono rounded-md bg-primary/10 px-1.5 py-0.5 text-[9px] font-bold text-primary">
                                          DPM #{item.dpm}
                                        </span>
                                      )}
                                      {item.source && (
                                        <span
                                          className={`rounded-md px-1.5 py-0.5 text-[9px] font-medium ${
                                            item.source.includes("DPM") ||
                                            item.source.includes("Order")
                                              ? "bg-meta-3/15 text-meta-3"
                                              : "bg-gray-100 text-body dark:bg-meta-4/30 dark:text-bodydark"
                                          }`}
                                        >
                                          {item.source}
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="whitespace-nowrap px-3 py-2.5 text-body dark:text-bodydark">
                                    {item.location || "-"}
                                  </td>
                                  <td className="font-mono px-3 py-2.5 font-bold text-body dark:text-bodydark">
                                    #{item.id_for}
                                  </td>
                                  <td className="max-w-xs truncate px-3 py-2.5 text-body dark:text-bodydark">
                                    {item.subject || "-"}
                                  </td>
                                </tr>
                              );
                            })}

                            {selectedUsageMonth !== "ALL" &&
                              parseInt(userLevel) <= 2 && (
                                <tr className="border-t-2 border-primary/20 bg-primary/5 font-bold dark:bg-primary/10">
                                  <td
                                    colSpan={5}
                                    className="px-3 py-2.5 text-right font-bold text-black dark:text-white"
                                  >
                                    Total Biaya Part Bulan Ini (
                                    {selectedUsageMonth}):
                                  </td>
                                  <td className="font-mono px-3 py-2.5 text-center font-bold text-warning">
                                    -
                                    {currentFilteredHistory.reduce(
                                      (acc, it) => acc + (Number(it.qty) || 0),
                                      0,
                                    )}{" "}
                                    unit
                                  </td>
                                  <td></td>
                                  <td className="font-mono whitespace-nowrap px-3 py-2.5 text-right font-bold text-primary">
                                    Rp{" "}
                                    {currentFilteredHistory
                                      .reduce(
                                        (acc, it) =>
                                          acc + (Number(it.total_cost) || 0),
                                        0,
                                      )
                                      .toLocaleString("id-ID")}
                                  </td>
                                  <td colSpan={4}></td>
                                </tr>
                              )}
                          </>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination Kontrol Riwayat Pemakaian */}
                  <Pagination
                    currentPage={historyPage}
                    totalItems={currentFilteredHistory.length}
                    itemsPerPage={historyPageSize}
                    onPageChange={setHistoryPage}
                    onItemsPerPageChange={(size) => {
                      setHistoryPageSize(size);
                      setHistoryPage(1);
                    }}
                    pageSizeOptions={[10, 15, 25, 50]}
                    itemLabel="transaksi"
                  />
                </div>
              </div>
            </PageCardLimited>
          </div>
        )}
      </DefaultLayout>

      {/* Modal Perawatan KM Kendaraan */}
      <CustomModal
        isOpen={modalPerawatan}
        onClose={() => setModalPerawatan(false)}
        title="Jadwalkan Perawatan Kendaraan"
        subtitle="Masukkan angka odometer (KM) kendaraan saat ini."
        maxWidth="max-w-md"
        footer={
          <button
            type="button"
            disabled={onloadRequestPerawatan}
            onClick={async () => {
              if (!String(inputKM).trim()) {
                setInputKMError(true);
                return;
              }
              setInputKMError(false);
              setOnloadRequestPerawatan(true);
              try {
                const user = localStorage.getItem("info");
                const parseUser = user ? JSON.parse(user) : [{}];
                const userUid = parseUser[0]?.["Uid"] || "";

                const res = await axios.post("/api/createvehiclemaintenance", {
                  idAsset: idAsset,
                  km: inputKM,
                  uid: userUid,
                });
                if (res.data?.error === 1) {
                  NotifyError(res.data.message);
                } else {
                  NotifySuccess(res.data.message || "Perawatan dijadwalkan");
                  setModalPerawatan(false);
                  setInputKM("");
                  fetch_data();
                  fetch_data_service();
                }
              } catch (e) {
                NotifyError("Gagal mengirim pengajuan perawatan");
              } finally {
                setOnloadRequestPerawatan(false);
              }
            }}
            className="inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-opacity-90 disabled:opacity-60"
          >
            {onloadRequestPerawatan
              ? "Mengirim..."
              : "Kirim Pengajuan Perawatan"}
          </button>
        }
      >
        <FormInput
          label="Odometer (KM)"
          required
          type="number"
          placeholder="Contoh: 45000"
          value={inputKM}
          error={inputKMError}
          errorMessage="KM saat ini wajib diisi"
          onChange={(val) => {
            setInputKM(val);
            setInputKMError(false);
          }}
        />
      </CustomModal>

      {/* Modal Stock Out */}
      <StockOutModal
        isOpen={modalStockOut}
        onClose={() => setModalStockOut(false)}
        initialAsset={dataAsset}
        initialIdService={stockOutServiceId}
        onSuccess={() => {
          fetch_data_service();
          fetch_parts_usage();
          if (selectedCase?.ID_Request) {
            fetch_detail_service(selectedCase.ID_Request);
          }
        }}
      />

      {/* Modal Zoom Preview Foto Dokumentasi */}
      {selectedPreviewImage && (
        <div
          className="fixed inset-0 z-99999 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setSelectedPreviewImage(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-2xl overflow-hidden rounded-2xl bg-black p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedPreviewImage(null)}
              className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition-transform hover:scale-110 active:scale-95"
            >
              <HiOutlineXMark className="text-xl" />
            </button>
            <img
              src={selectedPreviewImage}
              alt="Preview Dokumentasi"
              className="max-h-[85vh] w-auto rounded-xl object-contain"
              onError={(e) => {
                e.currentTarget.onerror = null;
                const parts = selectedPreviewImage.split("/");
                const filename = parts[parts.length - 1];
                e.currentTarget.src = `/images/cases/${filename}`;
              }}
            />
          </div>
        </div>
      )}
    </UserAuth>
  );
}
