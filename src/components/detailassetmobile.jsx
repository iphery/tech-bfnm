"use client";
import React, { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import axios from "axios";
import Webcam from "react-webcam";
import UserAuth from "@/components/auth";
import { CommonInput, CommonTextArea } from "@/components/input";
import { CommonButtonFull } from "./button";
import { PageLoader } from "./loader";
import { CustomModal } from "./modal";
import StandardModal from "@/components/CustomModal";
import SubmitButton from "@/components/SubmitButton";
import { ProgressCard, ProgressSummary } from "@/components/card";
import { useProvider } from "@/app/appcontext";
import {
  formatDateTime,
  formatDateLocal,
  getCurrentDate,
  getCurrentTime,
  getLocalTimestamp,
} from "@/utils/dateformat";
import paginateData from "@/utils/pagination";
import { NotifyError, NotifySuccess } from "@/utils/notify";
import { RepairStatus } from "@/utils/repairstatus";
import { IMAGE_ASSET, IMAGE_USER, IMAGE_GALLERY } from "@/utils/constant";
import Pemanasan from "@/components/pemanasan";
import AssetMaintenanceCostChart from "@/components/Charts/AssetMaintenanceCostChart";

// Icons
import {
  HiArrowLeft,
  HiOutlineUser,
  HiUser,
  HiLocationMarker,
  HiSearch,
} from "react-icons/hi";
import {
  HiCalendar,
  HiOutlineClock,
  HiOutlineWrenchScrewdriver,
  HiSparkles,
  HiOutlineChartBar,
  HiOutlineCalendar,
  HiOutlinePencilSquare,
  HiOutlineCamera,
  HiOutlinePhoto,
  HiOutlineArrowPath,
} from "react-icons/hi2";
import {
  MdOutlineClose,
  MdOutlineMiscellaneousServices,
  MdOutlinePhotoCamera,
  MdOutlinePhotoCameraFront,
  MdMedicalServices,
  MdAdd,
} from "react-icons/md";
import { FaCalendarAlt, FaCheckSquare } from "react-icons/fa";
import { BsFillFuelPumpFill, BsFire, BsBoxSeam } from "react-icons/bs";
import { RiCalendarScheduleFill, RiDeleteBin2Line } from "react-icons/ri";
import { LuRefreshCw } from "react-icons/lu";
import { CiEdit } from "react-icons/ci";
import { TfiSave } from "react-icons/tfi";

export default function DetailAssetMobile({ idAsset }) {
  const router = useRouter();
  const [isClient, setIsClient] = useState(false);

  const [dataAsset, setDataAsset] = useState({});
  const [activeCM, setActiveCM] = useState(null);
  const [activePM, setActivePM] = useState(null);
  const [dataService, setDataService] = useState([]);
  const [mttr, setMttr] = useState(0);
  const [totalRepairHours, setTotalRepairHours] = useState(0);
  const [completedRepairsCount, setCompletedRepairsCount] = useState(0);
  const [firstLoading, setFirstLoading] = useState(true);
  const [secondLoading, setSecondLoading] = useState(false);

  const [keyword, setKeyword] = useState("");
  const [keywordError, setKeywordError] = useState(false);
  const [switchPage, setSwitchPage] = useState(false);
  const [selectedCase, setSelectedCase] = useState({});

  const [itemPerPage, setItemPerPage] = useState(5);
  const [filteredDataService, setFilteredDataService] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(0);
  const [showLoadMore, setShowLoadMore] = useState(false);
  const [partList, setPartList] = useState([]);
  const [galleryList, setGalleryList] = useState([]);
  const [caseLoaderReceived, setCaseLoaderReceived] = useState(false);
  const [servisList, setServisList] = useState([]);
  const [caseLoaderOrder, setCaseLoaderOrder] = useState(false);
  const [caseLoaderCompleted, setCaseLoaderCompleted] = useState(false);
  const [pmList, setpmList] = useState([]);
  const [pmTempList, setpmTempList] = useState([]);
  const [pmEditMode, setpmEditMode] = useState(false);
  const [solutionEditMode, setSolutionEditMode] = useState(false);
  const [onloadSolution, setOnloadSolution] = useState(false);
  const [uid, setUid] = useState("");
  const [userLevel, setUserLevel] = useState("");

  const [caseSolution, setCaseSolution] = useState("");
  const [caseSolutionError, setCaseSolutionError] = useState(false);

  const [updatedStep, setUpdatedStep] = useState("");
  const [onloadPM, setOnloadPM] = useState(false);

  const [responseTime, setResponseTime] = useState("");
  const [repairTime, setRepairTime] = useState("");

  const [loadDetailService, setLoadDetailService] = useState(false);
  const [modalPerbaikan, setModalPerbaikan] = useState(false);
  const [modalPerawatan, setModalPerawatan] = useState(false);

  const [inputRequestPerbaikan, setInputRequestPerbaikan] = useState("");
  const [inputRequestPerbaikanError, setInputRequestPerbaikanError] =
    useState(false);
  const [onloadRequestPerbaikan, setOnloadRequestPerbaikan] = useState(false);

  const [inputKM, setInputKM] = useState("");
  const [inputKMError, setInputKMError] = useState(false);
  const [onloadRequestPerawatan, setOnloadRequestPerawatan] = useState(false);

  const [onloadAddChecklist, setOnloadAddChecklist] = useState(false);
  const [openService, setOpenService] = useState(0);
  const [openMaintenance, setOpenMaintenance] = useState(0);
  const [switchDelete, setSwitchDelete] = useState(false);
  const [onloadDelete, setOnloadDelete] = useState(false);
  const [resetAsset, setResetAsset] = useState(false);
  const { setCameraResult, setGlobalIdAsset } = useProvider();

  const [lastSeen, setLastSeen] = useState("");
  const [ratio, setRatio] = useState("");
  const [nextService, setNextService] = useState("");

  const [currentDate, setCurrentDate] = useState("");
  const [currentTime, setCurrentTime] = useState("");
  const [receiveDateTime, setReceiveDateTime] = useState("");
  const [currentDateError, setCurrentDateError] = useState(false);
  const [currentTimeError, setCurrentTimeError] = useState(false);
  const [modalReceivePart, setModalReceivePart] = useState(false);

  const [partsUsage, setPartsUsage] = useState({
    monthly_breakdown: [],
    routine_needs: [],
    summary: {},
  });
  const [loadingPartsUsage, setLoadingPartsUsage] = useState(true);
  const [selectedUsageMonth, setSelectedUsageMonth] = useState("ALL");
  const [routinePage, setRoutinePage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);

  // Edit Asset States Mobile
  const [openEditAssetModalState, setOpenEditAssetModalState] = useState(false);
  const [savingAsset, setSavingAsset] = useState(false);
  const [editDesc, setEditDesc] = useState("");
  const [editManufacture, setEditManufacture] = useState("");
  const [editModel, setEditModel] = useState("");
  const [editNo, setEditNo] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editUser, setEditUser] = useState("");
  const [editPMCategory, setEditPMCategory] = useState("");
  const [editYear, setEditYear] = useState("");

  const [editImage, setEditImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [editUserImage, setEditUserImage] = useState(null);
  const [userImagePreview, setUserImagePreview] = useState(null);

  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraTarget, setCameraTarget] = useState("asset"); // "asset" | "user"
  const [cameraFacing, setCameraFacing] = useState("environment");
  const webcamRef = useRef(null);

  // Multi-photo Camera States for Case (Role <= 3)
  const [modalCaseCamera, setModalCaseCamera] = useState(false);
  const [isCaseCameraFullscreen, setIsCaseCameraFullscreen] = useState(false);
  const [caseCapturedPhotos, setCaseCapturedPhotos] = useState([]);
  const [isSavingCasePhotos, setIsSavingCasePhotos] = useState(false);
  const [caseCameraFacing, setCaseCameraFacing] = useState("environment");
  const caseWebcamRef = useRef(null);
  const [previewImageModal, setPreviewImageModal] = useState(null);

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
          NotifySuccess("Foto aset berhasil diambil");
        } else {
          setEditUserImage(screenshot);
          setUserImagePreview(screenshot);
          NotifySuccess("Foto user berhasil diambil");
        }
        setIsCameraActive(false);
      } else {
        NotifyError("Gagal mengambil foto. Pastikan kamera diizinkan.");
      }
    }
  };

  // Handlers for Case Multi-photo Camera (Role <= 3)
  const handleCaptureCasePhoto = () => {
    if (caseWebcamRef.current) {
      const screenshot = caseWebcamRef.current.getScreenshot();
      if (screenshot) {
        setCaseCapturedPhotos((prev) => [...prev, screenshot]);
        NotifySuccess("Foto berhasil diambil");
        // Kembalikan ke tampilan modal setelah ambil foto
        setIsCaseCameraFullscreen(false);
        setModalCaseCamera(true);
      } else {
        NotifyError("Gagal mengambil foto");
      }
    }
  };

  const handleRemoveCapturedPhoto = (index) => {
    setCaseCapturedPhotos((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleFileInputCasePhotos = (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newPhotos = [];
    let count = 0;
    const fileArr = Array.from(files);
    for (const file of fileArr) {
      if (file.size > 10 * 1024 * 1024) {
        NotifyError(`File ${file.name} melebihi 10MB`);
        continue;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        if (reader.result) {
          newPhotos.push(reader.result);
        }
        count++;
        if (count === fileArr.length) {
          if (newPhotos.length > 0) {
            setCaseCapturedPhotos((prev) => [...prev, ...newPhotos]);
            NotifySuccess(`${newPhotos.length} foto ditambahkan`);
          }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUploadCasePhotos = async () => {
    if (caseCapturedPhotos.length === 0) {
      NotifyError("Belum ada foto yang diambil");
      return;
    }
    if (!selectedCase?.ID_Request) {
      NotifyError("ID Tiket tidak valid");
      return;
    }

    setIsSavingCasePhotos(true);
    try {
      const res = await axios.post("/api/uploadcaseimage", {
        idRequest: selectedCase.ID_Request,
        images: caseCapturedPhotos,
        uid: uid || "system",
      });

      if (res.status === 200 && res.data.success) {
        NotifySuccess(res.data.message || "Foto berhasil disimpan");
        setCaseCapturedPhotos([]);
        setModalCaseCamera(false);
        fetch_detail_service(selectedCase.ID_Request);
      } else {
        NotifyError(res.data.message || "Gagal menyimpan foto");
      }
    } catch (err) {
      console.error("handleUploadCasePhotos error:", err);
      NotifyError("Terjadi kesalahan saat mengunggah foto");
    } finally {
      setIsSavingCasePhotos(false);
    }
  };

  const handleDeleteCaseImage = async (imageName) => {
    if (parseInt(userLevel) > 3) {
      NotifyError("Hanya untuk level 3 ke bawah");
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
        const detail = response.data["detail"][0];
        setDataAsset(detail);
        setActiveCM(response.data["active_cm"] || null);
        setActivePM(response.data["active_pm"] || null);
        setOpenService(response.data["open_service"]);
        setOpenMaintenance(response.data["open_maintenance"]);
        setLastSeen(response.data["last_seen"]);
        setRatio(response.data["ratio"]);
        setNextService(response.data["next_service"]);

        const user = localStorage.getItem("info");
        if (user) {
          const parseUser = JSON.parse(user);
          setUid(parseUser[0]?.["Uid"] || "");
          setUserLevel(parseUser[0]?.["Level"] || "");
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setFirstLoading(false);
      setSecondLoading(true);
    }
  };

  const fetch_data_service = async () => {
    try {
      const response = await axios.post("/api/fetchassetservice", {
        idAsset: idAsset,
      });

      if (response.status === 200) {
        setDataService(response.data["service"] || []);
        setMttr(response.data["mttr"] ?? 0);
        setTotalRepairHours(response.data["total_repair_hours"] ?? 0);
        setCompletedRepairsCount(response.data["completed_repairs_count"] ?? 0);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSecondLoading(false);
    }
  };

  const fetch_detail_service = async (id) => {
    setLoadDetailService(true);
    try {
      const response = await axios.post("/api/fetchdetailservice", {
        idRequest: id,
      });

      if (response.status === 200) {
        const detail = response.data["response"]?.[0] || {};
        setSelectedCase(detail);
        setPartList(response.data["parts"] || []);
        setGalleryList(response.data["galleries"] || []);
        setServisList(response.data["servis"] || []);
        setResponseTime(response.data["response_time"] || "-");
        setRepairTime(response.data["repair_time"] || "-");

        const checkList = detail["new_checklist"];
        setpmList([]);
        setpmTempList([]);
        if (checkList && checkList !== "") {
          try {
            const pmparsed =
              typeof checkList === "string" ? JSON.parse(checkList) : checkList;
            setpmList(pmparsed);
            setpmTempList(pmparsed);
          } catch (err) {
            console.error("Checklist parse error:", err);
          }
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadDetailService(false);
    }
  };

  useEffect(() => {
    fetch_data();
  }, [idAsset, keyword]);

  useEffect(() => {
    if (dataAsset?.ID_Asset) {
      fetch_data_service();
      fetch_parts_usage();
    }
  }, [dataAsset]);

  useEffect(() => {
    const filterService = dataService.filter((item) =>
      (item["Problem"] || "").toLowerCase().includes(keyword.toLowerCase()),
    );
    const { data, pageCurrent, pageLast } = paginateData(
      filterService,
      currentPage,
      itemPerPage,
    );
    setFilteredDataService(data);
    setLastPage(pageLast);
    setShowLoadMore(pageCurrent < pageLast);
  }, [keyword, dataService, itemPerPage, currentPage]);

  const do_action = async (step, id_request) => {
    try {
      const user = localStorage.getItem("info");
      const parseUser = user ? JSON.parse(user) : [{}];
      const response = await axios.post("/api/updatecase", {
        idRequest: id_request,
        status: step,
        solution: caseSolution,
        uid: parseUser[0]?.["Uid"],
        receivePart: receiveDateTime,
        clientTime: getLocalTimestamp(),
      });

      if (response.status === 200) {
        const detail = response.data["response"];
        const error = response.data["error"];
        if (error === 1) {
          NotifyError(detail);
        } else {
          NotifySuccess(detail);
        }
      }
      fetch_detail_service(id_request);
    } catch (e) {
      NotifyError("Gagal memperbarui status");
    } finally {
      setCaseLoaderOrder(false);
      setCaseLoaderCompleted(false);
    }
  };

  useEffect(() => {
    const idRequest = localStorage.getItem("selected_idRequest");
    if (updatedStep !== "") {
      do_action(updatedStep, idRequest);
      setUpdatedStep("");
    }
  }, [updatedStep]);

  const create_maintenance = async (idasset) => {
    try {
      const user = localStorage.getItem("info");
      const parseUser = user ? JSON.parse(user) : [{}];
      const userUid = parseUser[0]?.["Uid"];

      setOnloadRequestPerawatan(true);
      const response = await axios.post("/api/createmaintenance", {
        idAsset: idasset,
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

  useEffect(() => {
    const qr = localStorage.getItem("qrcode_case");
    if (qr && qr !== "") {
      localStorage.setItem("qrcode_case", "");
      if (qr !== idAsset) {
        NotifyError("Invalid QRCode");
      } else {
        setUpdatedStep("received");
      }
    }
  }, [router, idAsset]);

  useEffect(() => {
    setCurrentDate(getCurrentDate());
    setCurrentTime(getCurrentTime());
    setIsClient(true);
  }, []);

  // Pagination & Filter calculations for Parts Usage (Mobile)
  const routineItems = partsUsage.routine_needs || [];
  const routineTotalPages = Math.max(1, Math.ceil(routineItems.length / 10));
  const displayedRoutineItems = routineItems.slice(
    (routinePage - 1) * 10,
    routinePage * 10,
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

  const historyTotalPages = Math.max(
    1,
    Math.ceil(currentFilteredHistory.length / 10),
  );
  const displayedHistoryItems = currentFilteredHistory.slice(
    (historyPage - 1) * 10,
    historyPage * 10,
  );

  if (!isClient) return null;

  return (
    <UserAuth>
      <div className="min-h-screen bg-whiten pb-16 text-body dark:bg-boxdark-2 dark:text-bodydark">
        {firstLoading ? (
          <PageLoader />
        ) : (
          <div className="mx-auto max-w-lg">
            {/* Top Navigation Bar */}
            <div className="sticky top-0 z-40 flex items-center justify-between border-b border-stroke/60 bg-white/80 px-4 py-3 backdrop-blur-md dark:border-strokedark/60 dark:bg-boxdark/80">
              <button
                type="button"
                onClick={() => {
                  if (switchPage) {
                    setSwitchPage(false);
                  } else {
                    router.back();
                  }
                }}
                className="bg-gray-100 hover:bg-gray-200 flex h-9 w-9 items-center justify-center rounded-xl text-black transition-colors dark:bg-meta-4 dark:text-white"
              >
                <HiArrowLeft className="text-lg" />
              </button>
              <div className="flex flex-col items-center">
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                  {switchPage ? "Detail Servis" : "Detail Aset"}
                </span>
                <span className="text-sm font-bold text-black dark:text-white">
                  {switchPage ? selectedCase?.ID_Request : dataAsset.ID_Asset}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {/* Edit Asset Button */}
                {!switchPage && (
                  <button
                    type="button"
                    title="Edit Data & Foto Aset"
                    onClick={openEditAssetModal}
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors hover:bg-primary/20 dark:bg-primary/20"
                  >
                    <HiOutlinePencilSquare className="text-base" />
                  </button>
                )}
                {/* Reset Asset Button for Admin */}
                {parseInt(userLevel) === 0 && !switchPage && (
                  <button
                    type="button"
                    title="Reset Status Aset"
                    onClick={async () => {
                      setResetAsset(true);
                      try {
                        const response = await axios.post("/api/resetasset", {
                          idAsset: dataAsset.ID_Asset,
                        });
                        if (response.status === 200) {
                          NotifySuccess(
                            response.data["message"] || "Status di-reset",
                          );
                          fetch_data();
                        }
                      } catch (e) {
                        NotifyError("Gagal reset status aset");
                      } finally {
                        setResetAsset(false);
                      }
                    }}
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors hover:bg-primary/20 dark:bg-primary/20"
                  >
                    <LuRefreshCw
                      className={`text-base ${resetAsset ? "animate-spin" : ""}`}
                    />
                  </button>
                )}
              </div>
            </div>

            {/* MAIN CONTENT: Either Detail Case Screen or Asset Overview */}
            {switchPage ? (
              /* ================= DETAIL SERVIS CASE VIEW ================= */
              <div className="space-y-4 p-4">
                {loadDetailService ? (
                  <div className="flex flex-col items-center justify-center gap-3 py-16">
                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                    <span className="text-sm text-body dark:text-bodydark">
                      Memuat detail pengerjaan...
                    </span>
                  </div>
                ) : (
                  <>
                    {/* Header Case Status Banner */}
                    <div className="rounded-2xl border border-stroke bg-white p-4 shadow-sm dark:border-strokedark dark:bg-boxdark">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="mb-1 flex items-center gap-2">
                            <span className="text-xs font-bold text-black dark:text-white">
                              {selectedCase.ID_Request}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                selectedCase.Maintenance_Type === "PM"
                                  ? "bg-meta-3/15 text-meta-3"
                                  : "bg-danger/15 text-danger"
                              }`}
                            >
                              {selectedCase.Maintenance_Type === "PM"
                                ? "PM Rutin"
                                : "Perbaikan"}
                            </span>
                          </div>
                          <h3 className="text-base font-bold leading-tight text-black dark:text-white">
                            {selectedCase.Problem}
                          </h3>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span
                            className="rounded-full px-2.5 py-1 text-xs font-semibold text-white shadow-xs"
                            style={{
                              backgroundColor:
                                RepairStatus(selectedCase.Step)?.hexColor ||
                                "#3C50E0",
                            }}
                          >
                            {RepairStatus(selectedCase.Step)?.status}
                          </span>
                          {/* Delete Request if Step 1 */}
                          {String(selectedCase.Step) === "1" && (
                            <div className="mt-1">
                              {switchDelete ? (
                                <div className="flex items-center gap-1.5 text-xs">
                                  <button
                                    type="button"
                                    disabled={onloadDelete}
                                    onClick={async () => {
                                      setOnloadDelete(true);
                                      try {
                                        const res = await axios.post(
                                          "/api/deleterequest",
                                          {
                                            idRequest: selectedCase.ID_Request,
                                            idAsset: selectedCase.ID_Asset,
                                          },
                                        );
                                        if (res.status === 200) {
                                          NotifySuccess(
                                            res.data.message || "Tiket dihapus",
                                          );
                                          fetch_data();
                                          fetch_data_service();
                                          setSwitchPage(false);
                                        }
                                      } catch (e) {
                                        NotifyError("Gagal menghapus tiket");
                                      } finally {
                                        setOnloadDelete(false);
                                        setSwitchDelete(false);
                                      }
                                    }}
                                    className="font-bold text-danger hover:underline"
                                  >
                                    {onloadDelete ? "..." : "Hapus"}
                                  </button>
                                  <span className="text-stroke dark:text-strokedark">
                                    |
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setSwitchDelete(false)}
                                    className="font-medium text-body hover:underline dark:text-bodydark"
                                  >
                                    Batal
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setSwitchDelete(true)}
                                  className="flex items-center gap-1 text-[11px] text-danger hover:underline"
                                >
                                  <RiDeleteBin2Line className="text-xs" />
                                  <span>Hapus Tiket</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Requestor Info */}
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-stroke/60 pt-3 text-xs text-body dark:border-strokedark/60 dark:text-bodydark">
                        <div className="flex items-center gap-1.5">
                          <HiOutlineUser className="text-sm" />
                          <span>{selectedCase.Requestor || "-"}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <HiOutlineClock className="text-sm" />
                          <span>
                            {formatDateTime(selectedCase.Time_Request)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Step Action Buttons */}
                    <div className="rounded-2xl border border-stroke bg-white p-3 shadow-sm dark:border-strokedark dark:bg-boxdark">
                      {(() => {
                        switch (String(selectedCase.Step)) {
                          case "1":
                            return (
                              <button
                                type="button"
                                onClick={() => {
                                  localStorage.setItem("scanner_mode", 1);
                                  router.push("/scanner");
                                }}
                                disabled={caseLoaderReceived}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 font-semibold text-white shadow-md transition-all hover:bg-opacity-90 active:scale-[0.99]"
                              >
                                <HiOutlineWrenchScrewdriver className="text-lg" />
                                <span>Terima & Mulai Pengerjaan</span>
                              </button>
                            );
                          case "2":
                            const hasSolution2 = Boolean(
                              (selectedCase?.Solution &&
                                selectedCase.Solution.trim() !== "") ||
                                (caseSolution && caseSolution.trim() !== ""),
                            );
                            const hasPhoto2 = galleryList.length > 0;
                            const isPMCase2 =
                              selectedCase?.Maintenance_Type === "PM";
                            const isChecklistComplete2 =
                              !isPMCase2 ||
                              (pmList.length > 0 &&
                                pmList.some((item) =>
                                  item.widget === "C"
                                    ? Boolean(item.checked)
                                    : Boolean(item.value && String(item.value).trim() !== "")
                                ));
                            const isCompleteBlocked2 =
                              caseLoaderCompleted ||
                              !hasPhoto2 ||
                              !hasSolution2 ||
                              !isChecklistComplete2;

                            return uid === selectedCase.ID_Tech ? (
                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCaseLoaderOrder(true);
                                    setUpdatedStep("order_part");
                                  }}
                                  disabled={caseLoaderOrder}
                                  className="rounded-xl border border-warning bg-warning/10 px-3 py-2.5 text-xs font-semibold text-warning transition-all hover:bg-warning/20"
                                >
                                  {caseLoaderOrder
                                    ? "Menyimpan..."
                                    : "Order Spare Part"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!hasPhoto2) {
                                      NotifyError(
                                        "Wajib upload/ambil foto dokumentasi sebelum menyelesaikan perbaikan/perawatan.",
                                      );
                                      return;
                                    }
                                    if (!hasSolution2) {
                                      NotifyError(
                                        "Wajib mengisi Solusi / Tindakan sebelum menyelesaikan perbaikan/perawatan.",
                                      );
                                      return;
                                    }
                                    if (!isChecklistComplete2) {
                                      NotifyError(
                                        "Wajib mengisi dan melengkapi Checklist Perawatan Rutin.",
                                      );
                                      return;
                                    }
                                    setCaseLoaderCompleted(true);
                                    setUpdatedStep("completed");
                                  }}
                                  disabled={isCompleteBlocked2}
                                  title={
                                    !hasPhoto2
                                      ? "Wajib upload/ambil foto dokumentasi terlebih dahulu"
                                      : !hasSolution2
                                        ? "Wajib mengisi solusi terlebih dahulu"
                                        : !isChecklistComplete2
                                          ? "Wajib melengkapi checklist perawatan terlebih dahulu"
                                          : ""
                                  }
                                  className={`rounded-xl px-3 py-2.5 text-xs font-semibold text-white shadow transition-all ${
                                    isCompleteBlocked2
                                      ? "cursor-not-allowed bg-gray-400 opacity-60"
                                      : "bg-success hover:bg-opacity-90"
                                  }`}
                                >
                                  {caseLoaderCompleted
                                    ? "Menyimpan..."
                                    : "Selesai Pengerjaan"}
                                </button>
                              </div>
                            ) : null;
                          case "3":
                            return parseInt(userLevel) <= 3 ? (
                              <button
                                type="button"
                                onClick={() => setModalReceivePart(true)}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-meta-5 px-4 py-3 font-semibold text-white shadow transition-all hover:bg-opacity-90"
                              >
                                <span>Konfirmasi Spare Part Tiba</span>
                              </button>
                            ) : null;
                          case "4":
                            const hasSolution4 = Boolean(
                              (selectedCase?.Solution &&
                                selectedCase.Solution.trim() !== "") ||
                                (caseSolution && caseSolution.trim() !== ""),
                            );
                            const hasPhoto4 = galleryList.length > 0;
                            const isPMCase4 =
                              selectedCase?.Maintenance_Type === "PM";
                            const isChecklistComplete4 =
                              !isPMCase4 ||
                              (pmList.length > 0 &&
                                pmList.some((item) =>
                                  item.widget === "C"
                                    ? Boolean(item.checked)
                                    : Boolean(item.value && String(item.value).trim() !== "")
                                ));
                            const isCompleteBlocked4 =
                              caseLoaderCompleted ||
                              !hasPhoto4 ||
                              !hasSolution4 ||
                              !isChecklistComplete4;

                            return uid === selectedCase.ID_Tech ? (
                              <button
                                type="button"
                                onClick={() => {
                                  if (!hasPhoto4) {
                                    NotifyError(
                                      "Wajib upload/ambil foto dokumentasi sebelum menyelesaikan perbaikan/perawatan.",
                                    );
                                    return;
                                  }
                                  if (!hasSolution4) {
                                    NotifyError(
                                      "Wajib mengisi Solusi / Tindakan sebelum menyelesaikan perbaikan/perawatan.",
                                    );
                                    return;
                                  }
                                  if (!isChecklistComplete4) {
                                    NotifyError(
                                      "Wajib mengisi dan melengkapi Checklist Perawatan Rutin.",
                                    );
                                    return;
                                  }
                                  setCaseLoaderCompleted(true);
                                  setUpdatedStep("completed");
                                }}
                                disabled={isCompleteBlocked4}
                                title={
                                  !hasPhoto4
                                    ? "Wajib upload/ambil foto dokumentasi terlebih dahulu"
                                    : !hasSolution4
                                      ? "Wajib mengisi solusi terlebih dahulu"
                                      : !isChecklistComplete4
                                        ? "Wajib melengkapi checklist perawatan terlebih dahulu"
                                        : ""
                                }
                                className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 font-semibold text-white shadow transition-all ${
                                  isCompleteBlocked4
                                    ? "cursor-not-allowed bg-gray-400 opacity-60"
                                    : "bg-success hover:bg-opacity-90"
                                }`}
                              >
                                <span>
                                  {caseLoaderCompleted
                                    ? "Menyimpan..."
                                    : "Selesaikan Pengerjaan"}
                                </span>
                              </button>
                            ) : null;
                          case "5":
                            return parseInt(userLevel) <= 1 ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setCaseLoaderCompleted(true);
                                  setUpdatedStep("checked");
                                }}
                                disabled={caseLoaderCompleted}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 font-semibold text-white shadow transition-all hover:bg-opacity-90"
                              >
                                <span>
                                  {caseLoaderCompleted
                                    ? "Menyimpan..."
                                    : "Verifikasi / Checked"}
                                </span>
                              </button>
                            ) : null;
                          case "6":
                            return uid === selectedCase.ID_Requestor ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setCaseLoaderCompleted(true);
                                  setUpdatedStep("accepted");
                                }}
                                disabled={caseLoaderCompleted}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-success px-4 py-3 font-semibold text-white shadow transition-all hover:bg-opacity-90"
                              >
                                <span>
                                  {caseLoaderCompleted
                                    ? "Menyimpan..."
                                    : "Terima Unit / Accepted"}
                                </span>
                              </button>
                            ) : null;
                          default:
                            return (
                              <div className="py-1 text-center text-xs text-body dark:text-bodydark">
                                Status pengerjaan:{" "}
                                {RepairStatus(selectedCase.Step)?.status ||
                                  "Selesai"}
                              </div>
                            );
                        }
                      })()}
                    </div>

                    {/* Tindakan / Solusi Card */}
                    <div className="rounded-2xl border border-stroke bg-white p-4 shadow-sm dark:border-strokedark dark:bg-boxdark">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                          Tindakan & Solusi
                        </span>
                        {parseInt(selectedCase.Step) >= 2 &&
                          parseInt(selectedCase.Step) <= 6 &&
                          (solutionEditMode ? (
                            <button
                              type="button"
                              onClick={async () => {
                                setOnloadSolution(true);
                                if (!caseSolution.trim()) {
                                  setCaseSolutionError(true);
                                  setOnloadSolution(false);
                                  return;
                                }
                                try {
                                  await axios.post("/api/updatesolution", {
                                    idRequest: selectedCase.ID_Request,
                                    solution: caseSolution,
                                  });
                                  fetch_detail_service(selectedCase.ID_Request);
                                  setSolutionEditMode(false);
                                  NotifySuccess("Solusi berhasil disimpan");
                                } catch (e) {
                                  NotifyError("Gagal menyimpan solusi");
                                } finally {
                                  setOnloadSolution(false);
                                }
                              }}
                              className="flex items-center gap-1 rounded-lg bg-success px-2.5 py-1 text-xs font-semibold text-white shadow transition-all hover:bg-opacity-90"
                            >
                              <TfiSave className="text-xs" />
                              <span>Simpan</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setCaseSolution(selectedCase.Solution || "");
                                setSolutionEditMode(true);
                              }}
                              className="bg-gray-100 hover:bg-gray-200 flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-black transition-colors dark:bg-meta-4 dark:text-white"
                            >
                              <CiEdit className="text-sm" />
                              <span>Edit</span>
                            </button>
                          ))}
                      </div>

                      {solutionEditMode ? (
                        <div className="mt-2">
                          <CommonTextArea
                            input={caseSolution}
                            placeholder="Tuliskan tindakan dan solusi permasalahan..."
                            error={caseSolutionError}
                            isDisabled={onloadSolution}
                            onInputChange={(val) => setCaseSolution(val)}
                            onChg={() => setCaseSolutionError(false)}
                          />
                        </div>
                      ) : (
                        <div className="bg-gray-50 min-h-[48px] rounded-xl p-3 text-xs leading-relaxed text-black dark:bg-meta-4/20 dark:text-white">
                          {selectedCase.Solution || (
                            <span className="italic text-body opacity-60 dark:text-bodydark">
                              Belum ada catatan solusi atau tindakan...
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Progress Workflow Timeline */}
                    <div className="rounded-2xl border border-stroke bg-white p-4 shadow-sm dark:border-strokedark dark:bg-boxdark">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                          Timeline Pengerjaan
                        </span>
                        {parseInt(userLevel) <= 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              router.push(
                                `/asset/${idAsset}/${selectedCase.ID_Request}`,
                              )
                            }
                            className="text-xs font-medium text-primary hover:underline"
                          >
                            Ubah Waktu
                          </button>
                        )}
                      </div>
                      <div className="space-y-1">
                        <ProgressCard
                          title="Issued"
                          name={selectedCase.Requestor}
                          dateString={formatDateTime(selectedCase.Time_Request)}
                          isActive={true}
                        />
                        <ProgressCard
                          title="Response"
                          name={selectedCase.Technician}
                          dateString={formatDateTime(
                            selectedCase.Time_Response,
                          )}
                          isActive={parseInt(selectedCase.Step) >= 2}
                        />
                        <ProgressCard
                          title="Completed"
                          name={selectedCase.Technician}
                          dateString={formatDateTime(
                            selectedCase.Time_Repair_Complete,
                          )}
                          isActive={parseInt(selectedCase.Step) >= 5}
                        />
                        <ProgressCard
                          title="Checked"
                          name={selectedCase.Tech_SPV_Name}
                          dateString={formatDateTime(selectedCase.Tech_SPV)}
                          isActive={parseInt(selectedCase.Step) >= 6}
                        />
                        <ProgressCard
                          title="Accepted"
                          name={selectedCase.Approver_Name}
                          dateString={formatDateTime(selectedCase.Prod_SPV)}
                          isActive={parseInt(selectedCase.Step) >= 7}
                        />
                      </div>
                    </div>

                    {/* Summary Durations */}
                    <div className="rounded-2xl border border-stroke bg-white p-4 shadow-sm dark:border-strokedark dark:bg-boxdark">
                      <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                        Durasi Penanganan
                      </span>
                      <div className="space-y-1">
                        <ProgressSummary
                          title="Response Time"
                          hour={responseTime}
                          isActive={parseInt(selectedCase.Step) >= 2}
                        />
                        <ProgressSummary
                          title="Repair Time"
                          hour={repairTime}
                          isActive={parseInt(selectedCase.Step) >= 5}
                        />
                      </div>
                    </div>

                    {/* Checklist if PM */}
                    {selectedCase.Maintenance_Type === "PM" && (
                      <div className="rounded-2xl border border-stroke bg-white p-4 shadow-sm dark:border-strokedark dark:bg-boxdark">
                        <div className="mb-3 flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                            Checklist Perawatan Rutin
                          </span>
                          {parseInt(selectedCase.Step) >= 2 &&
                            parseInt(selectedCase.Step) <= 6 &&
                            (pmList.length === 0 ? (
                              <button
                                type="button"
                                disabled={onloadAddChecklist}
                                onClick={async () => {
                                  setOnloadAddChecklist(true);
                                  try {
                                    const res = await axios.post(
                                      "/api/addchecklist",
                                      {
                                        idRequest: selectedCase.ID_Request,
                                        idAsset: selectedCase.ID_Asset,
                                      },
                                    );
                                    if (res.status === 200) {
                                      NotifySuccess(
                                        res.data.response ||
                                          "Checklist ditambahkan",
                                      );
                                      fetch_detail_service(
                                        selectedCase.ID_Request,
                                      );
                                    }
                                  } catch (e) {
                                    NotifyError("Gagal menambahkan checklist");
                                  } finally {
                                    setOnloadAddChecklist(false);
                                  }
                                }}
                                className="flex items-center gap-1 rounded-lg bg-meta-3 px-2.5 py-1 text-xs font-semibold text-white shadow hover:bg-opacity-90"
                              >
                                <MdAdd className="text-sm" />
                                <span>
                                  {onloadAddChecklist
                                    ? "..."
                                    : "Tambah Checklist"}
                                </span>
                              </button>
                            ) : pmEditMode ? (
                              <button
                                type="button"
                                disabled={onloadPM}
                                onClick={async () => {
                                  setOnloadPM(true);
                                  try {
                                    await axios.post("/api/updatepmlist", {
                                      idRequest: selectedCase.ID_Request,
                                      pmList: JSON.stringify(pmTempList),
                                    });
                                    fetch_detail_service(
                                      selectedCase.ID_Request,
                                    );
                                    setpmEditMode(false);
                                    NotifySuccess("Checklist disimpan");
                                  } catch (e) {
                                    NotifyError("Gagal menyimpan checklist");
                                  } finally {
                                    setOnloadPM(false);
                                  }
                                }}
                                className="flex items-center gap-1 rounded-lg bg-success px-2.5 py-1 text-xs font-semibold text-white shadow hover:bg-opacity-90"
                              >
                                <TfiSave className="text-xs" />
                                <span>Simpan</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setpmEditMode(true)}
                                className="bg-gray-100 hover:bg-gray-200 flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-black dark:bg-meta-4 dark:text-white"
                              >
                                <CiEdit className="text-sm" />
                                <span>Edit Checklist</span>
                              </button>
                            ))}
                        </div>

                        {pmList.length > 0 ? (
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead>
                                <tr className="border-b border-stroke/60 text-body dark:border-strokedark/60 dark:text-bodydark">
                                  <th className="px-1 py-2 font-semibold">
                                    Kode
                                  </th>
                                  <th className="px-2 py-2 font-semibold">
                                    Uraian
                                  </th>
                                  <th className="px-1 py-2 text-center font-semibold">
                                    Status
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-stroke/40 dark:divide-strokedark/40">
                                {pmEditMode
                                  ? pmTempList.map((item, idx) => (
                                      <tr
                                        key={idx}
                                        className="hover:bg-gray-50 dark:hover:bg-meta-4/20"
                                      >
                                        <td className="font-mono px-1 py-2 align-top text-black dark:text-white">
                                          {item["code"]}
                                        </td>
                                        <td className="px-2 py-2 text-black dark:text-white">
                                          <div>{item["description"]}</div>
                                          {item["widget"] === "T" && (
                                            <input
                                              type="text"
                                              value={item["value"] || ""}
                                              onChange={(e) => {
                                                const val = e.target.value;
                                                setpmTempList((prev) =>
                                                  prev.map((el) =>
                                                    el.code === item["code"]
                                                      ? { ...el, value: val }
                                                      : el,
                                                  ),
                                                );
                                              }}
                                              className="mt-1.5 w-full rounded-lg border border-stroke px-2 py-1 text-xs text-black dark:border-strokedark dark:bg-boxdark-2 dark:text-white"
                                            />
                                          )}
                                        </td>
                                        <td className="px-1 py-2 text-center align-top">
                                          {item["widget"] === "C" && (
                                            <input
                                              type="checkbox"
                                              checked={!!item["checked"]}
                                              onChange={() => {
                                                setpmTempList((prev) =>
                                                  prev.map((el) =>
                                                    el.code === item["code"]
                                                      ? {
                                                          ...el,
                                                          checked: !el.checked,
                                                        }
                                                      : el,
                                                  ),
                                                );
                                              }}
                                              className="border-gray-300 h-4 w-4 rounded text-primary focus:ring-primary"
                                            />
                                          )}
                                        </td>
                                      </tr>
                                    ))
                                  : pmList.map((item, idx) => (
                                      <tr
                                        key={idx}
                                        className="hover:bg-gray-50 dark:hover:bg-meta-4/20"
                                      >
                                        <td className="font-mono px-1 py-2 align-top text-black dark:text-white">
                                          {item["code"]}
                                        </td>
                                        <td className="px-2 py-2 text-black dark:text-white">
                                          {item["description"]}
                                        </td>
                                        <td className="px-1 py-2 text-center align-top">
                                          {item["checked"] ? (
                                            <FaCheckSquare className="inline text-sm text-success" />
                                          ) : (
                                            <span className="font-mono text-black dark:text-white">
                                              {item["value"] || "-"}
                                            </span>
                                          )}
                                        </td>
                                      </tr>
                                    ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <div className="py-4 text-center text-xs italic text-body dark:text-bodydark">
                            Belum ada checklist perawatan untuk tiket ini.
                          </div>
                        )}
                      </div>
                    )}

                    {/* Spare Parts List */}
                    {partList.length > 0 && (
                      <div className="rounded-2xl border border-stroke bg-white p-4 shadow-sm dark:border-strokedark dark:bg-boxdark">
                        <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                          Spare Part Digunakan
                        </span>
                        <div className="divide-y divide-stroke/40 dark:divide-strokedark/40">
                          {partList.map((item, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between py-2 text-xs"
                            >
                              <div>
                                <span className="block font-medium text-black dark:text-white">
                                  {item["description"]}
                                </span>
                                <span className="text-[10px] text-body dark:text-bodydark">
                                  {item["dpm"] || "Internal"}{" "}
                                  {item["source"] ? `• ${item["source"]}` : ""}
                                </span>
                              </div>
                              <div className="text-right">
                                {parseInt(userLevel) <= 2 &&
                                  Number(
                                    item["amount"] || item["total_cost"] || 0,
                                  ) > 0 && (
                                    <span className="font-mono block text-[11px] font-bold text-success">
                                      Rp{" "}
                                      {Number(
                                        item["amount"] ||
                                          item["total_cost"] ||
                                          0,
                                      ).toLocaleString("id-ID")}
                                    </span>
                                  )}
                                <span className="bg-gray-100 rounded-md px-2 py-0.5 text-[10px] font-bold text-black dark:bg-meta-4 dark:text-white">
                                  {item["quantity"]} {item["unit"] || "pcs"}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* External Service List */}
                    {servisList.length > 0 && (
                      <div className="rounded-2xl border border-stroke bg-white p-4 shadow-sm dark:border-strokedark dark:bg-boxdark">
                        <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                          Servis Pihak Luar
                        </span>
                        <div className="divide-y divide-stroke/40 dark:divide-strokedark/40">
                          {servisList.map((item, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between py-2 text-xs"
                            >
                              <div>
                                <span className="block font-medium text-black dark:text-white">
                                  {item["item"]}
                                </span>
                                <span className="text-[10px] text-body dark:text-bodydark">
                                  {item["id_register"]}
                                </span>
                              </div>
                              <span className="bg-gray-100 rounded-md px-2 py-0.5 font-bold text-black dark:bg-meta-4 dark:text-white">
                                {item["quantity"]}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Gallery Images & Camera Upload (Role <= 3) */}
                    <div className="rounded-2xl border border-stroke bg-white p-4 shadow-sm dark:border-strokedark dark:bg-boxdark">
                      <div className="mb-3 flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <HiOutlinePhoto className="text-base text-primary" />
                          <span className="text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                            Foto Dokumentasi
                          </span>
                          {galleryList.length > 0 && (
                            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                              {galleryList.length}
                            </span>
                          )}
                        </div>

                        {parseInt(userLevel) <= 3 && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsCaseCameraFullscreen(true);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-primary/90 active:scale-95"
                          >
                            <HiOutlineCamera className="text-sm" />
                            <span>Ambil Foto</span>
                          </button>
                        )}
                      </div>

                      {galleryList.length > 0 ? (
                        <div className="scrollbar-thin flex gap-2.5 overflow-x-auto pb-2">
                          {galleryList.map((item, idx) => (
                            <div
                              key={idx}
                              onClick={() =>
                                setPreviewImageModal(
                                  `${IMAGE_GALLERY}/${item["Image_Name"]}`
                                )
                              }
                              className="group relative flex h-28 w-36 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-stroke bg-gray-100 shadow-xs transition-all hover:scale-[1.02] dark:border-strokedark dark:bg-meta-4/40"
                            >
                              <img
                                alt={`Dokumentasi ${idx + 1}`}
                                className="h-full w-full object-cover transition-transform group-hover:scale-105"
                                src={`${IMAGE_GALLERY}/${item["Image_Name"]}`}
                                onError={(e) => {
                                  e.currentTarget.onerror = null;
                                  e.currentTarget.style.display = "none";
                                  if (e.currentTarget.nextElementSibling) {
                                    e.currentTarget.nextElementSibling.style.display = "flex";
                                  }
                                }}
                              />
                              <div
                                style={{ display: "none" }}
                                className="flex h-full w-full flex-col items-center justify-center p-2 text-center text-body dark:text-bodydark"
                              >
                                <HiOutlinePhoto className="text-xl opacity-40 mb-1" />
                                <span className="text-[10px] line-clamp-1 opacity-60">Tidak ditemukan</span>
                              </div>
                              <div className="pointer-events-none absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/20" />

                              {/* Tombol Hapus Khusus Role <= 3 */}
                              {parseInt(userLevel) <= 3 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteCaseImage(item["Image_Name"]);
                                  }}
                                  className="absolute top-1.5 right-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-danger text-white shadow-md hover:bg-danger/80 active:scale-95"
                                  title="Hapus foto ini"
                                >
                                  <RiDeleteBin2Line className="text-xs" />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-xl border border-dashed border-stroke py-6 text-center dark:border-strokedark">
                          <HiOutlineCamera className="mx-auto mb-1.5 text-2xl text-body dark:text-bodydark opacity-50" />
                          <p className="text-xs text-body dark:text-bodydark">
                            Belum ada foto dokumentasi untuk kasus ini.
                          </p>
                          {parseInt(userLevel) <= 3 && (
                            <button
                              type="button"
                              onClick={() => {
                                setIsCaseCameraFullscreen(true);
                              }}
                              className="mt-2.5 inline-flex items-center gap-1 rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 dark:bg-meta-4 dark:text-white"
                            >
                              <HiOutlineCamera className="text-sm" />
                              <span>Ambil Foto</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            ) : (
              /* ================= ASSET OVERVIEW & HISTORY VIEW ================= */
              <div className="space-y-4 p-4">
                {/* Hero Asset Card */}
                <div className="overflow-hidden rounded-2xl border border-stroke bg-white shadow-sm dark:border-strokedark dark:bg-boxdark">
                  {/* Asset Photo Banner */}
                  <div className="bg-gray-100 relative h-52 w-full dark:bg-meta-4">
                    {dataAsset.Image ? (
                      <img
                        alt="Asset"
                        className="h-full w-full object-cover"
                        src={`${IMAGE_ASSET}/${dataAsset.Image}`}
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-body dark:text-bodydark">
                        <HiSparkles className="text-3xl opacity-30" />
                        <span className="ml-2 text-sm opacity-50">
                          Belum ada foto aset
                        </span>
                      </div>
                    )}

                    {/* Gradient Overlay for Readable Text */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                    {/* Asset Title Bottom Overlay */}
                    <div className="absolute bottom-3 left-3 right-20 text-white">
                      <div className="flex items-center gap-2">
                        <span className="font-mono rounded-md bg-primary px-2 py-0.5 text-xs font-bold">
                          {dataAsset.ID_Asset}
                        </span>
                        <span className="rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-semibold backdrop-blur-sm">
                          {dataAsset.Type}
                        </span>
                      </div>
                      <h2 className="mt-1 text-base font-bold leading-tight drop-shadow">
                        {dataAsset.Description || "Tanpa Deskripsi"}
                      </h2>
                      <p className="text-xs text-white/80">
                        {dataAsset.Manufacture}{" "}
                        {dataAsset.Model ? `• ${dataAsset.Model}` : ""}
                      </p>
                    </div>

                    {/* User Avatar Badge (Bottom Right) */}
                    <div className="absolute bottom-3 right-3">
                      <div className="flex h-13 w-13 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-white shadow-lg dark:bg-boxdark">
                        {dataAsset.Profile_Image ? (
                          <img
                            alt="User"
                            className="h-full w-full object-cover"
                            src={`${IMAGE_USER}/${dataAsset.Profile_Image}`}
                          />
                        ) : (
                          <HiOutlineUser className="text-2xl text-body dark:text-bodydark" />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Asset Key Attributes & Status */}
                  <div className="space-y-3 p-4">
                    {/* Status Pill */}
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-body dark:text-bodydark">
                        Status Kesiapan
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          dataAsset.Available === 1 && dataAsset.Reserve === 1
                            ? "bg-warning/15 text-warning"
                            : dataAsset.Available === 0 &&
                                dataAsset.Reserve === 1
                              ? "bg-danger/15 text-danger"
                              : "bg-success/15 text-success"
                        }`}
                      >
                        {dataAsset.Available === 1 && dataAsset.Reserve === 1
                          ? "Reserved for service"
                          : dataAsset.Available === 0 && dataAsset.Reserve === 1
                            ? "Dalam Pengerjaan"
                            : "Siap Digunakan (Ready)"}
                      </span>
                    </div>

                    {/* Status Perbaikan & Perawatan Berdasarkan Step */}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {/* Perbaikan (CM) */}
                      <div className="rounded-xl border border-stroke/80 bg-gray-50/70 p-2.5 dark:border-strokedark/80 dark:bg-meta-4/20 space-y-1">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-body dark:text-bodydark">
                          <HiOutlineWrenchScrewdriver className="text-sm text-danger" />
                          <span>Perbaikan (CM)</span>
                        </div>
                        {activeCM ? (
                          <div className="flex flex-col gap-0.5">
                            <span
                              className="inline-block w-fit rounded-full px-2 py-0.5 text-[10px] font-bold text-white shadow-xs"
                              style={{
                                backgroundColor:
                                  RepairStatus(String(activeCM.Step))?.hexColor ||
                                  "#D34053",
                              }}
                            >
                              {RepairStatus(String(activeCM.Step))?.status}
                            </span>
                            <span className="text-[10px] text-body dark:text-bodydark truncate" title={activeCM.Problem}>
                              {activeCM.Problem || "Sedang ditangani"}
                            </span>
                          </div>
                        ) : (
                          <span className="inline-block rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-semibold text-success">
                            Normal (Tidak Ada CM)
                          </span>
                        )}
                      </div>

                      {/* Perawatan (PM) */}
                      <div className="rounded-xl border border-stroke/80 bg-gray-50/70 p-2.5 dark:border-strokedark/80 dark:bg-meta-4/20 space-y-1">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-body dark:text-bodydark">
                          <HiOutlineCalendar className="text-sm text-meta-5" />
                          <span>Perawatan (PM)</span>
                        </div>
                        {activePM ? (
                          <div className="flex flex-col gap-0.5">
                            <span
                              className="inline-block w-fit rounded-full px-2 py-0.5 text-[10px] font-bold text-white shadow-xs"
                              style={{
                                backgroundColor:
                                  RepairStatus(String(activePM.Step))?.hexColor ||
                                  "#259AE6",
                              }}
                            >
                              {RepairStatus(String(activePM.Step))?.status}
                            </span>
                            <span className="text-[10px] text-body dark:text-bodydark truncate">
                              {activePM.Technician ? `Teknisi: ${activePM.Technician}` : "Menunggu teknisi"}
                            </span>
                          </div>
                        ) : (
                          <span className="inline-block rounded-full bg-slate-100 dark:bg-meta-4/40 px-2 py-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                            Sesuai Jadwal
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-gray-50 flex items-center gap-2 rounded-xl p-2.5 dark:bg-meta-4/20">
                        <HiUser className="shrink-0 text-base text-primary" />
                        <div className="min-w-0">
                          <span className="block text-[10px] text-body dark:text-bodydark">
                            Penanggung Jawab
                          </span>
                          <span className="block truncate font-semibold text-black dark:text-white">
                            {dataAsset.User || "-"}
                          </span>
                        </div>
                      </div>

                      <div className="bg-gray-50 flex items-center gap-2 rounded-xl p-2.5 dark:bg-meta-4/20">
                        <HiLocationMarker className="shrink-0 text-base text-meta-5" />
                        <div className="min-w-0">
                          <span className="block text-[10px] text-body dark:text-bodydark">
                            Lokasi Unit
                          </span>
                          <span className="block truncate font-semibold text-black dark:text-white">
                            {dataAsset.Location || "-"}
                          </span>
                        </div>
                      </div>

                      {dataAsset.Type === "K" && dataAsset.Based === "KM" && (
                        <div className="bg-gray-50 flex items-center gap-2 rounded-xl p-2.5 dark:bg-meta-4/20">
                          <BsFillFuelPumpFill className="shrink-0 text-base text-warning" />
                          <div className="min-w-0">
                            <span className="block text-[10px] text-body dark:text-bodydark">
                              Bahan Bakar
                            </span>
                            <span className="block truncate font-semibold text-black dark:text-white">
                              {lastSeen || "-"} ({ratio || "-"})
                            </span>
                          </div>
                        </div>
                      )}

                      <div className="bg-gray-50 flex items-center gap-2 rounded-xl p-2.5 dark:bg-meta-4/20">
                        <FaCalendarAlt className="shrink-0 text-base text-meta-3" />
                        <div className="min-w-0">
                          <span className="block text-[10px] text-body dark:text-bodydark">
                            Jadwal Servis Berikut
                          </span>
                          <span className="block truncate font-semibold text-black dark:text-white">
                            {nextService || "-"}
                          </span>
                        </div>
                      </div>

                      <div className="bg-gray-50 flex items-center gap-2 rounded-xl p-2.5 dark:bg-meta-4/20">
                        <HiOutlineClock className="shrink-0 text-base text-warning" />
                        <div className="min-w-0">
                          <span className="block text-[10px] text-body dark:text-bodydark">
                            MTTR (Rata-rata Servis)
                          </span>
                          <span className="font-mono block truncate font-semibold text-black dark:text-white">
                            {mttr} Jam{" "}
                            <span className="text-[10px] font-normal text-body dark:text-bodydark">
                              ({completedRepairsCount}x)
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Action Triggers: Request Perbaikan & Request Perawatan */}
                    <div className="flex items-center gap-2 border-t border-stroke/60 pt-2 dark:border-strokedark/60">
                      {/* Request Perbaikan (Corrective) */}
                      {openService !== 1 && parseInt(userLevel) === 4 && (
                        <button
                          type="button"
                          onClick={() => setModalPerbaikan(true)}
                          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-danger px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-opacity-90 active:scale-[0.99]"
                        >
                          <MdMedicalServices className="text-base" />
                          <span>Lapor Kerusakan</span>
                        </button>
                      )}

                      {/* Request Perawatan (Preventive) */}
                      {openMaintenance !== 1 &&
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
                            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-meta-3 px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-opacity-90 active:scale-[0.99]"
                          >
                            <RiCalendarScheduleFill className="text-base" />
                            <span>
                              {onloadRequestPerawatan
                                ? "Mengirim..."
                                : "Jadwalkan Perawatan"}
                            </span>
                          </button>
                        )}
                    </div>
                  </div>
                </div>

                {/* KHUSUS ASSET GENSET BFNMF0402: MENU & RIWAYAT PEMANASAN */}
                {dataAsset.ID_Asset === "BFNMF0402" && (
                  <div className="rounded-2xl border border-warning/30 bg-warning/5 p-4 shadow-sm dark:border-warning/20 dark:bg-warning/10">
                    <div className="mb-3 flex items-center justify-between border-b border-warning/20 pb-2">
                      <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-danger text-white shadow-sm">
                          <BsFire className="text-sm" />
                        </div>
                        <div>
                          <h3 className="text-xs font-bold text-black dark:text-white">
                            Pemanasan Rutin Genset
                          </h3>
                          <span className="text-[10px] text-body dark:text-bodydark">
                            Jadwal & verifikasi scan pemanasan genset
                          </span>
                        </div>
                      </div>
                    </div>
                    <Pemanasan />
                  </div>
                )}

                {/* 1. DATA PERBAIKAN: Riwayat Pengerjaan & Perbaikan (F.BFNM.026/0) */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-black dark:text-white">
                        Riwayat Perbaikan & Servis
                      </h3>
                      <span className="text-[11px] text-body dark:text-bodydark">
                        Total {dataService.length} catatan pengerjaan
                        (F.BFNM.026/0)
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-md border border-warning/20 bg-warning/10 px-2 py-0.5 text-[10px] font-bold text-warning">
                      <HiOutlineClock className="text-xs" />
                      MTTR: {mttr} Jam
                    </span>
                  </div>

                  {/* Search Bar */}
                  <div className="relative">
                    <CommonInput
                      placeholder="Cari keluhan atau nomor tiket..."
                      input={keyword}
                      onInputChange={(val) => setKeyword(val)}
                      onKeyChange={() => setKeywordError(false)}
                      error={keywordError}
                      type="text"
                    >
                      <HiSearch className="text-body dark:text-bodydark" />
                    </CommonInput>
                  </div>

                  {/* List of Tickets */}
                  <div className="space-y-2.5">
                    {secondLoading ? (
                      <div className="flex justify-center py-10">
                        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                      </div>
                    ) : filteredDataService.length === 0 ? (
                      <div className="rounded-2xl border border-stroke bg-white p-8 text-center dark:border-strokedark dark:bg-boxdark">
                        <span className="text-xs text-body dark:text-bodydark">
                          Tidak ada riwayat perbaikan yang ditemukan.
                        </span>
                      </div>
                    ) : (
                      filteredDataService.map((item, index) => {
                        const cardStatus = RepairStatus(item["Step"]);
                        return (
                          <div
                            key={index}
                            onClick={() => {
                              setSwitchPage(true);
                              fetch_detail_service(item["ID_Request"]);
                              localStorage.setItem(
                                "selected_idRequest",
                                item["ID_Request"],
                              );
                            }}
                            className="group cursor-pointer rounded-2xl border border-stroke bg-white p-3.5 shadow-sm transition-all hover:border-primary hover:shadow active:scale-[0.99] dark:border-strokedark dark:bg-boxdark dark:hover:border-primary"
                          >
                            <div className="mb-1.5 flex items-center justify-between">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-xs font-bold text-black dark:text-white">
                                  {item["ID_Request"]}
                                </span>
                                {item["Maintenance_Type"] === "PM" && (
                                  <span className="rounded-md bg-meta-3/15 px-1.5 py-0.5 text-[10px] font-semibold text-meta-3">
                                    PM Rutin
                                  </span>
                                )}
                              </div>
                              <span
                                className="rounded-full px-2 py-0.5 text-[10px] font-semibold text-white shadow-xs"
                                style={{
                                  backgroundColor:
                                    cardStatus.hexColor || "#3C50E0",
                                }}
                              >
                                {cardStatus.status}
                              </span>
                            </div>

                            <p className="mb-2 line-clamp-2 text-xs font-medium text-black dark:text-white">
                              {item["Problem"]}
                            </p>

                            <div className="flex items-center justify-between border-t border-stroke/50 pt-2 text-[11px] text-body dark:border-strokedark/50 dark:text-bodydark">
                              <div className="flex items-center gap-1">
                                <HiOutlineUser className="text-xs" />
                                <span>{item["Requestor"]}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                {item["repair_hours"] !== null &&
                                  item["repair_hours"] !== undefined && (
                                    <span className="font-mono text-[10px] font-bold text-warning">
                                      {item["repair_hours"]} Jam
                                    </span>
                                  )}
                                <div className="flex items-center gap-1">
                                  <HiOutlineClock className="text-xs" />
                                  <span>
                                    {formatDateTime(item["Time_Request"])}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}

                    {showLoadMore && (
                      <button
                        type="button"
                        onClick={() => setItemPerPage((prev) => prev + 5)}
                        className="hover:bg-gray-50 w-full rounded-xl border border-stroke bg-white py-2.5 text-center text-xs font-semibold text-primary shadow-sm transition-colors dark:border-strokedark dark:bg-boxdark dark:hover:bg-meta-4/30"
                      >
                        Muat Lebih Banyak...
                      </button>
                    )}
                  </div>
                </div>

                {/* 2. PEMAKAIAN SUKU CADANG & PERKIRAAN KEBUTUHAN MESIN (Mobile) */}
                <div className="space-y-3">
                  {/* Card 0: Tren Biaya Maintenance & Analisis Cost (Hanya Level <= 2) */}
                  {parseInt(userLevel) <= 2 && (
                    <div className="rounded-2xl border border-stroke bg-white p-4 shadow-sm dark:border-strokedark dark:bg-boxdark">
                      <div className="mb-3 flex items-center justify-between border-b border-stroke/60 pb-2.5 dark:border-strokedark/60">
                        <div>
                          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                            <HiOutlineChartBar className="text-base text-primary" />
                            Tren Biaya Pemeliharaan (Cost)
                          </h3>
                          <p className="text-[10px] text-body dark:text-bodydark">
                            Biaya suku cadang & servis mesin ini per bulan
                          </p>
                        </div>
                        <span className="font-mono text-xs font-bold text-primary">
                          Rp{" "}
                          {Number(
                            partsUsage.summary?.grand_total_cost || 0,
                          ).toLocaleString("id-ID")}
                        </span>
                      </div>

                      <AssetMaintenanceCostChart
                        costTrend={partsUsage.cost_trend || []}
                        summary={partsUsage.summary || {}}
                      />
                    </div>
                  )}

                  {/* Card 1: Perkiraan Kebutuhan Suku Cadang Rutin Mesin (Tabel & Paginasi 10/hal) */}
                  <div className="rounded-2xl border border-stroke bg-white p-4 shadow-sm dark:border-strokedark dark:bg-boxdark">
                    <div className="mb-3 flex items-center justify-between border-b border-stroke/60 pb-2.5 dark:border-strokedark/60">
                      <div>
                        <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                          <HiOutlineWrenchScrewdriver className="text-base text-primary" />
                          Kebutuhan Part Rutin Mesin
                        </h3>
                        <p className="text-[10px] text-body dark:text-bodydark">
                          Estimasi kebutuhan part rutin mesin ini
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                          {routineItems.length} part
                        </span>
                      </div>
                    </div>

                    {routineItems.length === 0 ? (
                      <div className="py-4 text-center text-xs text-body dark:text-bodydark">
                        Belum ada riwayat pemakaian suku cadang pada unit ini.
                      </div>
                    ) : (
                      <>
                        <div className="overflow-x-auto">
                          <table className="w-full table-auto text-left text-xs">
                            <thead>
                              <tr className="bg-gray-50 border-b border-stroke text-body dark:border-strokedark dark:bg-meta-4/20 dark:text-bodydark">
                                <th className="w-8 px-2.5 py-2 text-center font-semibold">
                                  No
                                </th>
                                <th className="px-2.5 py-2 font-semibold">
                                  Part / Kode
                                </th>
                                <th className="px-2.5 py-2 text-center font-semibold">
                                  Total
                                </th>
                                <th className="px-2.5 py-2 text-center font-semibold">
                                  Laju/Bln
                                </th>
                                <th className="px-2.5 py-2 text-center font-semibold">
                                  Est/Bln
                                </th>
                                {parseInt(userLevel) <= 2 && (
                                  <th className="px-2.5 py-2 text-right font-semibold">
                                    Est. Biaya/Bln
                                  </th>
                                )}
                                <th className="px-2.5 py-2 text-center font-semibold">
                                  Stok
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-stroke dark:divide-strokedark">
                              {displayedRoutineItems.map((part, pIdx) => {
                                const isWarehouseReady =
                                  Number(part.available || 0) >=
                                  Number(part.recommended_monthly_stock || 1);
                                const rowNumber =
                                  (routinePage - 1) * 10 + pIdx + 1;
                                return (
                                  <tr
                                    key={part.id_part || pIdx}
                                    onClick={() =>
                                      router.push(`/parts/${part.id_part}`)
                                    }
                                    className="hover:bg-gray-50 cursor-pointer transition-colors dark:hover:bg-meta-4/10"
                                  >
                                    <td className="font-mono px-2.5 py-2 text-center text-[11px] text-body dark:text-bodydark">
                                      {rowNumber}
                                    </td>
                                    <td className="px-2.5 py-2">
                                      <span className="font-mono block max-w-[120px] truncate text-[10px] font-bold text-primary">
                                        {part.vendor_code || part.id_part}
                                      </span>
                                      <span className="block max-w-[120px] truncate text-[11px] font-semibold text-black dark:text-white">
                                        {part.description}
                                      </span>
                                      {parseInt(userLevel) <= 2 &&
                                        Number(part.unit_price || 0) > 0 && (
                                          <span className="font-mono block text-[9px] font-semibold text-meta-3">
                                            @Rp{" "}
                                            {Number(
                                              part.unit_price,
                                            ).toLocaleString("id-ID")}
                                          </span>
                                        )}
                                    </td>
                                    <td className="font-mono whitespace-nowrap px-2.5 py-2 text-center text-[11px] font-bold text-black dark:text-white">
                                      {part.total_qty} {part.unit}
                                    </td>
                                    <td className="font-mono whitespace-nowrap px-2.5 py-2 text-center text-[11px] font-bold text-meta-5">
                                      ~{part.monthly_rate}
                                    </td>
                                    <td className="font-mono whitespace-nowrap px-2.5 py-2 text-center text-[11px] font-bold text-primary">
                                      {part.recommended_monthly_stock}{" "}
                                      {part.unit}
                                    </td>
                                    {parseInt(userLevel) <= 2 && (
                                      <td className="font-mono whitespace-nowrap px-2.5 py-2 text-right text-[11px] font-bold text-primary">
                                        {Number(part.est_monthly_cost || 0) >
                                        0 ? (
                                          `Rp ${Number(part.est_monthly_cost).toLocaleString("id-ID")}`
                                        ) : (
                                          <span className="font-normal text-body dark:text-bodydark">
                                            Rp 0
                                          </span>
                                        )}
                                      </td>
                                    )}
                                    <td className="whitespace-nowrap px-2.5 py-2 text-center">
                                      <span
                                        className={`inline-block rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                                          isWarehouseReady
                                            ? "bg-success/15 text-success"
                                            : "bg-danger/15 text-danger"
                                        }`}
                                      >
                                        {part.available}
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        {/* Pagination Part Rutin Mobile */}
                        {routineTotalPages > 1 && (
                          <div className="mt-2 flex items-center justify-between border-t border-stroke/60 pt-2.5 text-[11px] dark:border-strokedark/60">
                            <span className="text-body dark:text-bodydark">
                              Hal {routinePage} / {routineTotalPages}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={routinePage === 1}
                                onClick={() =>
                                  setRoutinePage((prev) =>
                                    Math.max(1, prev - 1),
                                  )
                                }
                                className="rounded-lg border border-stroke px-2 py-1 text-[11px] font-semibold disabled:opacity-40 dark:border-strokedark"
                              >
                                Prev
                              </button>
                              <button
                                type="button"
                                disabled={routinePage === routineTotalPages}
                                onClick={() =>
                                  setRoutinePage((prev) =>
                                    Math.min(routineTotalPages, prev + 1),
                                  )
                                }
                                className="rounded-lg border border-stroke px-2 py-1 text-[11px] font-semibold disabled:opacity-40 dark:border-strokedark"
                              >
                                Next
                              </button>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {/* Card 2: Riwayat Pemakaian Part per Bulan (Dropdown Bulan & Paginasi 10/hal) */}
                  <div className="rounded-2xl border border-stroke bg-white p-4 shadow-sm dark:border-strokedark dark:bg-boxdark">
                    <div className="mb-3 flex flex-col gap-2 border-b border-stroke/60 pb-2.5 dark:border-strokedark/60">
                      <div className="flex items-center justify-between">
                        <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-black dark:text-white">
                          <HiOutlineCalendar className="text-base text-meta-5" />
                          Riwayat Pemakaian Part
                        </h3>
                        <span className="text-[10px] text-body dark:text-bodydark">
                          {currentFilteredHistory.length} transaksi
                        </span>
                      </div>

                      {/* Dropdown Bulan */}
                      <select
                        value={selectedUsageMonth}
                        onChange={(e) => {
                          setSelectedUsageMonth(e.target.value);
                          setHistoryPage(1);
                        }}
                        className="bg-gray-50 w-full cursor-pointer rounded-xl border border-stroke px-3 py-1.5 text-xs font-semibold text-black outline-none transition-colors focus:border-primary dark:border-strokedark dark:bg-meta-4/20 dark:text-white"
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

                    {/* Table of Monthly Parts Consumed Mobile */}
                    {displayedHistoryItems.length === 0 ? (
                      <div className="py-4 text-center text-xs text-body dark:text-bodydark">
                        Tidak ada riwayat pemakaian pada bulan ini.
                      </div>
                    ) : (
                      <>
                        <div className="overflow-x-auto">
                          <table className="w-full table-auto text-left text-xs">
                            <thead>
                              <tr className="bg-gray-50 border-b border-stroke text-body dark:border-strokedark dark:bg-meta-4/20 dark:text-bodydark">
                                <th className="w-8 px-2.5 py-2 text-center font-semibold">
                                  No
                                </th>
                                <th className="px-2.5 py-2 font-semibold">
                                  Tanggal / Part
                                </th>
                                <th className="px-2.5 py-2 text-center font-semibold">
                                  Jumlah
                                </th>
                                {parseInt(userLevel) <= 2 && (
                                  <th className="px-2.5 py-2 text-right font-semibold">
                                    Biaya
                                  </th>
                                )}
                                <th className="px-2.5 py-2 font-semibold">
                                  Tiket
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-stroke dark:divide-strokedark">
                              {displayedHistoryItems.map((item, idx) => {
                                const rowNumber =
                                  (historyPage - 1) * 10 + idx + 1;
                                return (
                                  <tr
                                    key={idx}
                                    onClick={() =>
                                      router.push(`/parts/${item.id_part}`)
                                    }
                                    className="hover:bg-gray-50 cursor-pointer transition-colors dark:hover:bg-meta-4/10"
                                  >
                                    <td className="font-mono px-2.5 py-2 text-center text-[11px] text-body dark:text-bodydark">
                                      {rowNumber}
                                    </td>
                                    <td className="px-2.5 py-2">
                                      <span className="block text-[10px] text-body dark:text-bodydark">
                                        {formatDateLocal(item.date)}
                                      </span>
                                      <span className="block max-w-[140px] truncate text-xs font-semibold text-black dark:text-white">
                                        {item.description}
                                      </span>
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="font-mono block max-w-[110px] truncate text-[10px] text-primary">
                                          {item.vendor_code || item.id_part}
                                        </span>
                                        {item.supplier &&
                                          item.supplier !== "-" && (
                                            <span className="block max-w-[100px] truncate text-[9px] text-body dark:text-bodydark">
                                              • {item.supplier}
                                            </span>
                                          )}
                                      </div>
                                    </td>
                                    <td className="font-mono whitespace-nowrap px-2.5 py-2 text-center text-xs font-bold text-warning">
                                      -{item.qty} {item.unit || "pcs"}
                                    </td>
                                    {parseInt(userLevel) <= 2 && (
                                      <td className="font-mono whitespace-nowrap px-2.5 py-2 text-right text-xs font-bold text-black dark:text-white">
                                        {Number(item.total_cost || 0) > 0 ? (
                                          <span className="font-bold text-primary">
                                            Rp{" "}
                                            {Number(
                                              item.total_cost,
                                            ).toLocaleString("id-ID")}
                                          </span>
                                        ) : (
                                          <span className="text-[10px] font-normal text-body dark:text-bodydark">
                                            Rp 0
                                          </span>
                                        )}
                                        {Number(item.unit_price || 0) > 0 && (
                                          <span className="block text-[9px] font-normal text-body dark:text-bodydark">
                                            @Rp{" "}
                                            {Number(
                                              item.unit_price,
                                            ).toLocaleString("id-ID")}
                                          </span>
                                        )}
                                      </td>
                                    )}
                                    <td className="font-mono whitespace-nowrap px-2.5 py-2 text-[10px] text-body dark:text-bodydark">
                                      <span className="block font-bold">
                                        #{item.id_for}
                                      </span>
                                      {item.dpm && item.dpm !== "-" && (
                                        <span className="block text-[9px] text-primary">
                                          DPM #{item.dpm}
                                        </span>
                                      )}
                                      {item.source && (
                                        <span className="block text-[8px] text-body opacity-75 dark:text-bodydark">
                                          {item.source.includes("DPM")
                                            ? "DPM"
                                            : "Gudang"}
                                        </span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}

                              {selectedUsageMonth !== "ALL" &&
                                parseInt(userLevel) <= 2 && (
                                  <tr className="border-t-2 border-primary/20 bg-primary/5 font-bold dark:bg-primary/10">
                                    <td
                                      colSpan={2}
                                      className="px-2.5 py-2 text-right text-[11px] font-bold text-black dark:text-white"
                                    >
                                      Total Bulan Ini:
                                    </td>
                                    <td className="font-mono px-2.5 py-2 text-center text-xs font-bold text-warning">
                                      -
                                      {currentFilteredHistory.reduce(
                                        (acc, it) =>
                                          acc + (Number(it.qty) || 0),
                                        0,
                                      )}
                                    </td>
                                    <td className="font-mono whitespace-nowrap px-2.5 py-2 text-right text-xs font-bold text-primary">
                                      Rp{" "}
                                      {currentFilteredHistory
                                        .reduce(
                                          (acc, it) =>
                                            acc + (Number(it.total_cost) || 0),
                                          0,
                                        )
                                        .toLocaleString("id-ID")}
                                    </td>
                                    <td></td>
                                  </tr>
                                )}
                            </tbody>
                          </table>
                        </div>

                        {/* Pagination Riwayat Pemakaian Mobile */}
                        {historyTotalPages > 1 && (
                          <div className="mt-2 flex items-center justify-between border-t border-stroke/60 pt-2.5 text-[11px] dark:border-strokedark/60">
                            <span className="text-body dark:text-bodydark">
                              Hal {historyPage} / {historyTotalPages}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={historyPage === 1}
                                onClick={() =>
                                  setHistoryPage((prev) =>
                                    Math.max(1, prev - 1),
                                  )
                                }
                                className="rounded-lg border border-stroke px-2 py-1 text-[11px] font-semibold disabled:opacity-40 dark:border-strokedark"
                              >
                                Prev
                              </button>
                              <button
                                type="button"
                                disabled={historyPage === historyTotalPages}
                                onClick={() =>
                                  setHistoryPage((prev) =>
                                    Math.min(historyTotalPages, prev + 1),
                                  )
                                }
                                className="rounded-lg border border-stroke px-2 py-1 text-[11px] font-semibold disabled:opacity-40 dark:border-strokedark"
                              >
                                Next
                              </button>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Modal Perbaikan (Corrective Request) */}
        <StandardModal
          isOpen={modalPerbaikan}
          onClose={() => {
            if (!onloadRequestPerbaikan) setModalPerbaikan(false);
          }}
          closeDisabled={onloadRequestPerbaikan}
          icon={<MdMedicalServices />}
          title="Permohonan Perbaikan"
          subtitle="Uraikan masalah atau gejala kerusakan yang terjadi pada aset"
          maxWidth="max-w-md"
          footer={
            <SubmitButton
              label="Kirim Laporan Kerusakan"
              loadingLabel="Mengirim..."
              loading={onloadRequestPerbaikan}
              disabled={onloadRequestPerbaikan || !inputRequestPerbaikan.trim()}
              onClick={async () => {
                if (onloadRequestPerbaikan) return;
                if (!inputRequestPerbaikan.trim()) {
                  setInputRequestPerbaikanError(true);
                  return;
                }
                setInputRequestPerbaikanError(false);
                setOnloadRequestPerbaikan(true);
                try {
                  const res = await axios.post("/api/createservice", {
                    idAsset: idAsset,
                    problem: inputRequestPerbaikan.trim(),
                    uid: uid,
                    clientTime: getLocalTimestamp(),
                  });
                  if (res.data?.error === 1) {
                    NotifyError(res.data.message);
                  } else {
                    NotifySuccess(res.data.message || "Laporan terkirim");
                    setModalPerbaikan(false);
                    setInputRequestPerbaikan("");
                    fetch_data();
                    fetch_data_service();
                  }
                } catch (e) {
                  NotifyError(
                    e?.response?.data?.message ||
                      e?.response?.data?.error ||
                      "Gagal mengirim laporan kerusakan",
                  );
                } finally {
                  setOnloadRequestPerbaikan(false);
                }
              }}
            />
          }
        >
          <div className="space-y-4">
            {/* Info Aset Target */}
            <div className="rounded-xl border border-stroke/70 bg-gray-50/80 p-3 dark:border-strokedark dark:bg-meta-4/20">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-body dark:text-bodydark">
                Aset Target
              </span>
              <div className="mt-0.5 text-xs font-bold text-black dark:text-white">
                <span className="font-mono text-primary">
                  {dataAsset.ID_Asset || idAsset}
                </span>{" "}
                &mdash; {dataAsset.Description || "-"}
              </div>
              {(dataAsset.User || dataAsset.Location) && (
                <div className="mt-1 text-[11px] text-body dark:text-bodydark">
                  {[dataAsset.Location, dataAsset.User]
                    .filter(Boolean)
                    .join(" • ")}
                </div>
              )}
            </div>

            {/* Input Deskripsi Kerusakan */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-black dark:text-white">
                Deskripsi Kerusakan / Gejala
                <span className="ml-0.5 text-danger">*</span>
              </label>
              <textarea
                rows={4}
                placeholder="Contoh: Mesin tiba-tiba mati saat beroperasi, keluar suara berisik pada bagian motor..."
                value={inputRequestPerbaikan}
                onChange={(e) => {
                  setInputRequestPerbaikan(e.target.value);
                  if (inputRequestPerbaikanError) {
                    setInputRequestPerbaikanError(false);
                  }
                }}
                className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-xs text-black outline-none transition placeholder:text-body/60 focus:border-primary dark:bg-boxdark dark:text-white dark:placeholder:text-bodydark/50 ${
                  inputRequestPerbaikanError
                    ? "border-danger focus:border-danger"
                    : "border-stroke dark:border-strokedark"
                }`}
              />
              {inputRequestPerbaikanError && (
                <p className="mt-1 text-[11px] font-medium text-danger">
                  Deskripsi kerusakan wajib diisi
                </p>
              )}
            </div>
          </div>
        </StandardModal>

        {/* Modal Perawatan KM Kendaraan */}
        <CustomModal
          isVisible={modalPerawatan}
          isSmallWidth="sm"
          onClose={() => setModalPerawatan(false)}
        >
          <div className="space-y-4">
            <div>
              <h4 className="text-base font-bold text-black dark:text-white">
                Jadwalkan Perawatan Kendaraan
              </h4>
              <p className="text-xs text-body dark:text-bodydark">
                Masukkan angka odometer (KM) kendaraan saat ini.
              </p>
            </div>
            <CommonInput
              placeholder="Contoh: 45000"
              input={inputKM}
              type="number"
              error={inputKMError}
              errorMessage="KM saat ini wajib diisi"
              onInputChange={(val) => setInputKM(val)}
              onChg={() => setInputKMError(false)}
            />
            <CommonButtonFull
              label="Kirim Pengajuan Perawatan"
              disabled={onloadRequestPerawatan}
              onload={onloadRequestPerawatan}
              onClick={async () => {
                if (!inputKM.trim()) {
                  setInputKMError(true);
                  return;
                }
                setInputKMError(false);
                setOnloadRequestPerawatan(true);
                try {
                  const res = await axios.post(
                    "/api/createvehiclemaintenance",
                    {
                      idAsset: idAsset,
                      km: inputKM,
                      uid: uid,
                    },
                  );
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
            />
          </div>
        </CustomModal>

        {/* Modal Terima Spare Part */}
        <CustomModal
          isVisible={modalReceivePart}
          isSmallWidth="sm"
          onClose={() => setModalReceivePart(false)}
        >
          <div className="space-y-4">
            <div>
              <h4 className="text-base font-bold text-black dark:text-white">
                Konfirmasi Kedatangan Spare Part
              </h4>
              <p className="text-xs text-body dark:text-bodydark">
                Tentukan tanggal dan jam penerimaan suku cadang.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <CommonInput
                type="date"
                input={currentDate}
                onInputChange={(val) => setCurrentDate(val)}
                error={currentDateError}
                errorMessage="Wajib"
                onChg={() => setCurrentDateError(false)}
              />
              <CommonInput
                type="time"
                input={currentTime}
                onInputChange={(val) => setCurrentTime(val)}
                error={currentTimeError}
                errorMessage="Wajib"
                onChg={() => setCurrentTimeError(false)}
              />
            </div>
            <CommonButtonFull
              label="Simpan Konfirmasi"
              onClick={() => {
                let hasErr = false;
                if (!currentDate) {
                  setCurrentDateError(true);
                  hasErr = true;
                }
                if (!currentTime) {
                  setCurrentTimeError(true);
                  hasErr = true;
                }
                if (!hasErr) {
                  setReceiveDateTime(`${currentDate} ${currentTime}`);
                  setModalReceivePart(false);
                  setCaseLoaderCompleted(true);
                  setUpdatedStep("receive_part");
                }
              }}
            />
          </div>
        </CustomModal>

        {/* Edit Asset Modal Mobile */}
        <CustomModal
          isVisible={openEditAssetModalState}
          isSmallWidth="lg"
          onClose={() => setOpenEditAssetModalState(false)}
        >
          <div className="flex items-center justify-between border-b border-stroke px-4 py-3 dark:border-strokedark">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wider text-black dark:text-white">
                <HiOutlinePencilSquare className="text-base text-primary" />
                Edit Data #{dataAsset.ID_Asset}
              </h3>
              <span className="text-[11px] text-body dark:text-bodydark">
                Perbarui data unit atau ambil foto aset & foto user
              </span>
            </div>
          </div>

          <div className="max-h-[75vh] space-y-4 overflow-y-auto p-4 text-xs">
            {/* 1. JIKA KAMERA SEDANG AKTIF: TAMPILKAN LIVE WEBCAM VIEWFINDER */}
            {isCameraActive ? (
              <div className="relative space-y-2 overflow-hidden rounded-2xl border-2 border-primary/60 bg-black p-2 shadow-lg">
                <div className="flex items-center justify-between px-2 py-1 text-xs text-white">
                  <span className="flex items-center gap-1.5 font-bold">
                    <HiOutlineCamera className="text-base text-primary" />
                    Kamera:{" "}
                    {cameraTarget === "asset" ? "Foto Aset" : "Foto User"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsCameraActive(false)}
                    className="rounded-lg bg-white/20 px-2 py-1 text-[11px] transition-colors hover:bg-white/30"
                  >
                    Tutup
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
                      NotifyError("Izin kamera ditolak. Silakan pilih berkas.");
                      setIsCameraActive(false);
                    }}
                    className="h-56 w-full object-cover sm:h-64"
                  />

                  {/* Framing Guide */}
                  <div className="pointer-events-none absolute inset-3 flex items-center justify-center rounded-xl border border-dashed border-white/30">
                    <span className="rounded-full bg-black/50 px-2.5 py-1 text-[10px] font-medium text-white/80 backdrop-blur-sm">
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
                    <span>Putar</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCapturePhoto}
                    className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white shadow-md transition-all hover:bg-primary/90 active:scale-95"
                  >
                    <div className="h-3 w-3 rounded-full border-2 border-white bg-white/30" />
                    <span>Jepret Foto</span>
                  </button>
                </div>
              </div>
            ) : (
              /* 2. DUA KARTU FOTO: FOTO ASET DAN FOTO USER */
              <div className="grid grid-cols-1 gap-3">
                {/* Foto Aset */}
                <div className="bg-gray-50/50 rounded-xl border border-stroke p-3 dark:border-strokedark dark:bg-meta-4/10">
                  <span className="mb-2 block text-[11px] font-bold text-black dark:text-white">
                    Foto Unit Aset
                  </span>
                  <div className="flex items-center gap-3">
                    <div className="relative flex h-18 w-18 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-stroke bg-white shadow-sm dark:border-strokedark dark:bg-boxdark">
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

                    <div className="flex-1 space-y-1.5">
                      <button
                        type="button"
                        onClick={() => handleStartCamera("asset")}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-primary/90"
                      >
                        <HiOutlineCamera className="text-sm" />
                        <span>Ambil dari Kamera</span>
                      </button>

                      <label className="hover:bg-gray-100 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-stroke bg-white px-2.5 py-1.5 text-xs font-semibold text-body transition-colors dark:border-strokedark dark:bg-boxdark dark:text-bodydark dark:hover:bg-meta-4">
                        <HiOutlinePhoto className="text-sm" />
                        <span>Pilih Berkas Galeri</span>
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
                <div className="bg-gray-50/50 rounded-xl border border-stroke p-3 dark:border-strokedark dark:bg-meta-4/10">
                  <span className="mb-2 block text-[11px] font-bold text-black dark:text-white">
                    Foto User
                  </span>
                  <div className="flex items-center gap-3">
                    <div className="relative flex h-18 w-18 shrink-0 items-center justify-center overflow-hidden rounded-full border border-stroke bg-white shadow-sm dark:border-strokedark dark:bg-boxdark">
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

                    <div className="flex-1 space-y-1.5">
                      <button
                        type="button"
                        onClick={() => handleStartCamera("user")}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-meta-5 px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-meta-5/90"
                      >
                        <HiOutlineCamera className="text-sm" />
                        <span>Ambil dari Kamera</span>
                      </button>

                      <label className="hover:bg-gray-100 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-stroke bg-white px-2.5 py-1.5 text-xs font-semibold text-body transition-colors dark:border-strokedark dark:bg-boxdark dark:text-bodydark dark:hover:bg-meta-4">
                        <HiOutlinePhoto className="text-sm" />
                        <span>Pilih Berkas Galeri</span>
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
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-[10px] font-semibold text-body dark:text-bodydark">
                  Deskripsi / Nama Aset <span className="text-danger">*</span>
                </label>
                <CommonInput
                  input={editDesc}
                  type="text"
                  placeholder="Nama / Deskripsi unit..."
                  onInputChange={(val) => setEditDesc(val)}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-body dark:text-bodydark">
                    Manufaktur / Brand
                  </label>
                  <CommonInput
                    input={editManufacture}
                    type="text"
                    placeholder="Brand..."
                    onInputChange={(val) => setEditManufacture(val)}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-body dark:text-bodydark">
                    Model / Seri
                  </label>
                  <CommonInput
                    input={editModel}
                    type="text"
                    placeholder="Model..."
                    onInputChange={(val) => setEditModel(val)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-body dark:text-bodydark">
                    No. Polisi / No. Unit
                  </label>
                  <CommonInput
                    input={editNo}
                    type="text"
                    placeholder="No. Polisi..."
                    onInputChange={(val) => setEditNo(val)}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-body dark:text-bodydark">
                    Lokasi / Area
                  </label>
                  <CommonInput
                    input={editLocation}
                    type="text"
                    placeholder="Lokasi..."
                    onInputChange={(val) => setEditLocation(val)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-body dark:text-bodydark">
                    Penanggung Jawab / User
                  </label>
                  <CommonInput
                    input={editUser}
                    type="text"
                    placeholder="User..."
                    onInputChange={(val) => setEditUser(val)}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-body dark:text-bodydark">
                    Kategori PM
                  </label>
                  <CommonInput
                    input={editPMCategory}
                    type="text"
                    placeholder="Kategori..."
                    onInputChange={(val) => setEditPMCategory(val)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-body dark:text-bodydark">
                    Tahun Pembuatan
                  </label>
                  <CommonInput
                    input={editYear}
                    type="text"
                    placeholder="Tahun..."
                    onInputChange={(val) => setEditYear(val)}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="bg-gray-50/50 flex items-center justify-end gap-2 border-t border-stroke px-4 py-3 dark:border-strokedark dark:bg-meta-4/20">
            <button
              type="button"
              disabled={savingAsset}
              onClick={handleSaveAsset}
              className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-primary/90 disabled:opacity-50"
            >
              {savingAsset ? "Menyimpan..." : "Simpan Perubahan Aset"}
            </button>
          </div>
        </CustomModal>

        {/* ================= KAMERA FULL SCREEN OVERLAY ================= */}
        {isCaseCameraFullscreen && (
          <div className="fixed inset-0 z-99999 flex flex-col bg-black">
            {/* Top Bar */}
            <div className="flex items-center justify-between p-4 bg-black/60 text-white backdrop-blur-xs">
              <span className="font-semibold text-sm">
                #{selectedCase?.ID_Request || ""}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setCaseCameraFacing((prev) =>
                      prev === "environment" ? "user" : "environment"
                    )
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm active:scale-95 transition-all"
                  aria-label="Switch Camera"
                >
                  <HiOutlineArrowPath className="text-lg" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsCaseCameraFullscreen(false);
                    if (caseCapturedPhotos.length > 0) {
                      setModalCaseCamera(true);
                    }
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30"
                  aria-label="Close Camera"
                >
                  <MdOutlineClose className="text-xl" />
                </button>
              </div>
            </div>

            {/* Viewfinder Full Screen */}
            <div className="relative flex-1 flex items-center justify-center overflow-hidden bg-black">
              <Webcam
                audio={false}
                ref={caseWebcamRef}
                screenshotFormat="image/jpeg"
                screenshotQuality={0.88}
                videoConstraints={{
                  facingMode: caseCameraFacing,
                  width: { ideal: 1920 },
                  height: { ideal: 1080 },
                }}
                onUserMediaError={(err) => {
                  console.error("Camera access error:", err);
                  NotifyError("Izin kamera ditolak.");
                  setIsCaseCameraFullscreen(false);
                  setModalCaseCamera(true);
                }}
                className="h-full w-full object-cover"
              />
            </div>

            {/* Bottom Shutter Controls */}
            <div className="flex items-center justify-around p-6 bg-black/80 pb-10">
              {/* Thumbnail existing photos if any */}
              <div className="w-16">
                {caseCapturedPhotos.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsCaseCameraFullscreen(false);
                      setModalCaseCamera(true);
                    }}
                    className="relative h-12 w-12 overflow-hidden rounded-xl border-2 border-white shadow"
                  >
                    <img
                      src={caseCapturedPhotos[caseCapturedPhotos.length - 1]}
                      alt="Last shot"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute bottom-0 right-0 rounded-tl bg-primary px-1 text-[9px] font-bold text-white">
                      {caseCapturedPhotos.length}
                    </span>
                  </button>
                )}
              </div>

              {/* Shutter Button */}
              <button
                type="button"
                onClick={handleCaptureCasePhoto}
                className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-primary p-1 shadow-2xl transition-transform active:scale-90"
                aria-label="Ambil Foto"
              >
                <div className="h-16 w-16 rounded-full border-2 border-white bg-white/30 flex items-center justify-center">
                  <HiOutlineCamera className="text-2xl text-white" />
                </div>
              </button>

              {/* File Picker shortcut */}
              <div className="w-16 flex justify-end">
                <label className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-xl bg-white/20 text-white hover:bg-white/30">
                  <HiOutlinePhoto className="text-xl" />
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(e) => {
                      handleFileInputCasePhotos(e);
                      setIsCaseCameraFullscreen(false);
                      setModalCaseCamera(true);
                    }}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {/* ================= MODAL MULTI-PHOTO PREVIEW & SAVE ================= */}
        <CustomModal
          isOpen={modalCaseCamera}
          onClose={() => {
            if (!isSavingCasePhotos) {
              setModalCaseCamera(false);
            }
          }}
          title={`Dokumentasi Kasus #${selectedCase?.ID_Request || ""}`}
          maxWidth="max-w-md"
        >
          <div className="flex flex-col max-h-[85vh]">
            <div className="space-y-3 overflow-y-auto p-4 text-xs">
              {/* Button Re-open Full Screen Camera & File Picker */}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setModalCaseCamera(false);
                    setIsCaseCameraFullscreen(true);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-primary/90 active:scale-95 transition-all"
                >
                  <HiOutlineCamera className="text-sm" />
                  <span>Ambil Foto Tambahan</span>
                </button>

                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gray-100 px-3 py-2 text-xs font-semibold text-primary shadow-xs border border-stroke hover:bg-gray-200 dark:border-strokedark dark:bg-meta-4 dark:text-white">
                  <HiOutlinePhoto className="text-sm" />
                  <span>Pilih Berkas</span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleFileInputCasePhotos}
                    className="hidden"
                  />
                </label>
              </div>

              {/* List of Captured Photos (Multi-photo preview) */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-black dark:text-white">
                    Foto Siap Disimpan ({caseCapturedPhotos.length})
                  </span>
                  {caseCapturedPhotos.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCaseCapturedPhotos([])}
                      className="text-[11px] text-danger hover:underline"
                    >
                      Hapus Semua
                    </button>
                  )}
                </div>

                {caseCapturedPhotos.length > 0 ? (
                  <div className="scrollbar-thin flex gap-2 overflow-x-auto pb-1.5">
                    {caseCapturedPhotos.map((photo, index) => (
                      <div
                        key={index}
                        className="relative h-24 w-28 shrink-0 overflow-hidden rounded-xl border border-stroke shadow-xs dark:border-strokedark"
                      >
                        <img
                          src={photo}
                          alt={`Preview ${index + 1}`}
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveCapturedPhoto(index)}
                          className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-danger text-white shadow hover:bg-danger/80"
                        >
                          <MdOutlineClose className="text-xs" />
                        </button>
                        <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1 text-[9px] font-bold text-white">
                          #{index + 1}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-stroke p-4 text-center text-body dark:border-strokedark dark:text-bodydark">
                    <span className="text-[11px]">
                      Belum ada foto yang diambil.
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="bg-gray-50/50 flex items-center justify-end gap-2 border-t border-stroke px-4 py-3 dark:border-strokedark dark:bg-meta-4/20">
              <button
                type="button"
                disabled={isSavingCasePhotos}
                onClick={() => setModalCaseCamera(false)}
                className="rounded-xl border border-stroke bg-white px-3.5 py-2 text-xs font-semibold text-body hover:bg-gray-100 dark:border-strokedark dark:bg-boxdark dark:text-bodydark"
              >
                Tutup
              </button>

              <button
                type="button"
                disabled={isSavingCasePhotos || caseCapturedPhotos.length === 0}
                onClick={handleUploadCasePhotos}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-primary/90 disabled:opacity-50"
              >
                {isSavingCasePhotos ? (
                  <>
                    <div className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <TfiSave className="text-sm" />
                    <span>Simpan ({caseCapturedPhotos.length}) Foto</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </CustomModal>

        {/* ================= MODAL FULL PREVIEW IMAGE ================= */}
        {previewImageModal && (
          <div
            className="fixed inset-0 z-9999 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={() => setPreviewImageModal(null)}
          >
            <div
              className="relative max-h-[90vh] max-w-lg overflow-hidden rounded-2xl bg-black shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setPreviewImageModal(null)}
                className="absolute top-3 right-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition-transform hover:scale-110 active:scale-95"
              >
                <MdOutlineClose className="text-lg" />
              </button>
              <img
                src={previewImageModal}
                alt="Preview Dokumentasi"
                className="max-h-[85vh] w-auto object-contain"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  const parts = previewImageModal.split("/");
                  const filename = parts[parts.length - 1];
                  e.currentTarget.src = `/images/cases/${filename}`;
                }}
              />
            </div>
          </div>
        )}
      </div>
    </UserAuth>
  );
}
