"use client";
import React, { useEffect, useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { useMediaQuery } from "react-responsive";
import UserAuth from "@/components/auth";
import DefaultLayout from "@/components/Layouts/DefaultLayout";
import { PageCardLimited } from "@/components/card";
import { FormInput } from "@/components/FormInput";
import Pagination from "@/components/Pagination";
import OptionDropdown from "@/components/OptionDropdown";
import CustomModal from "@/components/CustomModal";
import SubmitButton from "@/components/SubmitButton";
import { DetailSkeleton } from "@/components/loader";
import { formatDateTime, getDateTime, shortDate } from "@/utils/dateformat";
import { NotifySuccess, NotifyError } from "@/utils/notify";

// Icons
import {
  HiArrowLeft,
  HiOutlineMagnifyingGlass as HiOutlineSearch,
  HiOutlinePrinter,
  HiOutlinePencilSquare,
  HiOutlineCheckCircle,
} from "react-icons/hi2";
import { TiInputChecked } from "react-icons/ti";

export default function DetailOpname({ params }) {
  const router = useRouter();
  const isSmallScreen = useMediaQuery({ query: "(max-width: 640px)" });
  const idRegister = params?.idRegister || "";

  const [loader, setLoader] = useState(true);
  const [isClient, setIsClient] = useState(false);
  const [opnameData, setOpnameData] = useState([]);
  const [filteredList, setFilteredList] = useState([]);
  const [modalActual, setModalActual] = useState(false);
  const [selectedPart, setSelectedPart] = useState("");
  const [inputActual, setInputActual] = useState("");
  const [savingActual, setSavingActual] = useState(false);
  const [onloadChecked, setOnloadChecked] = useState(false);
  const [printingDoc, setPrintingDoc] = useState(""); // "laporan" | "form" | ""

  const [info, setInfo] = useState({
    name: "",
    id_report: "",
    startDate: "",
    endDate: "",
    created: "",
    branch: "DPS",
  });

  const [uid, setUid] = useState("");
  const [userName, setUserName] = useState("");
  const [keyword, setKeyword] = useState("");

  // Pagination states
  const [pageSize, setPageSize] = useState(25);
  const [currentPage, setCurrentPage] = useState(1);

  const printDocument = (type) => {
    if (printingDoc) return;
    setPrintingDoc(type);
    const url =
      type === "laporan"
        ? `/opname/${idRegister}/printout`
        : `/opname/${idRegister}/printform`;

    const handleMessage = (event) => {
      if (event.data && event.data.type === "DOC_READY_TO_PRINT") {
        window.removeEventListener("message", handleMessage);
        const iframe = document.getElementById("directPrintFrame");
        if (iframe && iframe.contentWindow) {
          try {
            iframe.contentWindow.focus();
            iframe.contentWindow.print();
          } catch (err) {
            console.error("Print dialog error:", err);
          } finally {
            setPrintingDoc("");
          }
        }
      }
    };

    window.addEventListener("message", handleMessage);

    let iframe = document.getElementById("directPrintFrame");
    if (!iframe) {
      iframe = document.createElement("iframe");
      iframe.id = "directPrintFrame";
      iframe.style.position = "fixed";
      iframe.style.left = "-9999px";
      iframe.style.top = "0";
      iframe.style.width = "1024px";
      iframe.style.height = "768px";
      iframe.style.border = "0";
      document.body.appendChild(iframe);
    }

    iframe.src = url;

    setTimeout(() => {
      window.removeEventListener("message", handleMessage);
      setPrintingDoc("");
    }, 10000);
  };

  const fetch_data = async () => {
    try {
      const response = await axios.post("/api/opnamedetail", {
        idRegister: idRegister,
      });

      if (response.status === 200 && response.data?.response?.length > 0) {
        const item = response.data.response[0];
        let result = [];
        try {
          result =
            typeof item.result === "string"
              ? JSON.parse(item.result)
              : item.result;
        } catch (e) {
          result = [];
        }

        setInfo({
          name: item.Name || "-",
          id_report: item.id_report,
          startDate: item.start_date,
          endDate: item.end_date,
          created: item.created_at,
          branch: item.branch || "DPS",
        });

        setOpnameData(result);
        setFilteredList(result);

        const user = localStorage.getItem("info");
        if (user) {
          try {
            const parseUser = JSON.parse(user);
            setUid(parseUser[0]?.Uid || "");
            setUserName(parseUser[0]?.Name || "Staff");
          } catch (err) {
            console.error(err);
          }
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoader(false);
    }
  };

  useEffect(() => {
    if (idRegister) {
      fetch_data();
    }
    setIsClient(true);
  }, [idRegister]);

  useEffect(() => {
    setCurrentPage(1);
    if (!keyword.trim()) {
      setFilteredList(opnameData);
      return;
    }
    const q = keyword.toLowerCase();
    const filtered = opnameData.filter((item) => {
      const desc = (item.description || "").toLowerCase();
      const code = (item.vendor_code || "").toLowerCase();
      const loc = (item.location || "").toLowerCase();
      return desc.includes(q) || code.includes(q) || loc.includes(q);
    });
    setFilteredList(filtered);
  }, [opnameData, keyword]);

  const paginatedList = filteredList.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const checkAllItems = async () => {
    if (onloadChecked) return;
    setOnloadChecked(true);
    try {
      const lists = [...opnameData];
      lists.forEach((item) => {
        if (!item.checked_by) {
          item.actual = item.balance;
          item.diff = 0;
          item.checked_at = getDateTime();
          item.checked_by = userName;
          item.checked_id = uid;
        }
      });

      const res = await axios.post("/api/opnamecheckedall", {
        idRegister: idRegister,
        uid: uid,
        data: lists,
      });

      if (res.status === 200) {
        NotifySuccess("Semua item berhasil diverifikasi sesuai saldo sistem");
        setOpnameData(lists);
      }
    } catch (e) {
      NotifyError("Gagal verifikasi semua item");
    } finally {
      setOnloadChecked(false);
    }
  };

  const saveActualQuantity = async () => {
    const act = parseInt(inputActual, 10);
    if (isNaN(act) || act < 0) {
      NotifyError("Masukkan angka stok fisik yang valid");
      return;
    }

    setSavingActual(true);
    try {
      const lists = [...opnameData];
      lists.forEach((item) => {
        if (item.id_part === selectedPart) {
          item.actual = act;
          item.diff = act - Number(item.balance || 0);
          item.checked_at = getDateTime();
          item.checked_by = userName;
          item.checked_id = uid;
        }
      });

      const res = await axios.post("/api/opnameupdateactual", {
        idRegister: idRegister,
        data: lists,
      });

      if (res.status === 200) {
        setOpnameData(lists);
        setModalActual(false);
        setInputActual("");
        NotifySuccess("Stok fisik berhasil diperbarui");
      }
    } catch (e) {
      NotifyError("Gagal memperbarui stok fisik");
    } finally {
      setSavingActual(false);
    }
  };

  const optionItems = [
    {
      label:
        printingDoc === "laporan" ? "Menyiapkan Laporan..." : "Print Laporan",
      icon: <HiOutlinePrinter className="text-primary" />,
      onClick: () => printDocument("laporan"),
    },
    {
      label: printingDoc === "form" ? "Menyiapkan Form..." : "Form Cetak",
      icon: <HiOutlinePrinter className="text-body dark:text-bodydark" />,
      onClick: () => printDocument("form"),
    },
  ];

  const branchLabel =
    info.branch === "ALL" ? "Semua Branch" : info.branch || "DPS";

  const renderInfoCard = () => (
    <PageCardLimited>
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-stroke pb-3 dark:border-strokedark">
          <div>
            <h2 className="text-base font-bold text-black dark:text-white">
              Informasi Laporan Stock Opname
            </h2>
            <p className="text-xs text-body dark:text-bodydark">
              Rincian periode audit, pembuat laporan, dan progres verifikasi
              stok fisik
            </p>
          </div>
          {!isSmallScreen && (
            <OptionDropdown label="Option" items={optionItems} />
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-5">
          <div className="bg-gray-50 rounded-xl p-3 dark:bg-meta-4/20">
            <span className="block text-[10px] text-body dark:text-bodydark">
              Branch
            </span>
            <span className="font-mono font-bold text-black dark:text-white">
              {branchLabel}
            </span>
          </div>

          <div className="bg-gray-50 rounded-xl p-3 dark:bg-meta-4/20">
            <span className="block text-[10px] text-body dark:text-bodydark">
              Periode Audit
            </span>
            <span className="font-semibold text-black dark:text-white">
              {shortDate(info.startDate)} s/d {shortDate(info.endDate)}
            </span>
          </div>

          <div className="bg-gray-50 rounded-xl p-3 dark:bg-meta-4/20">
            <span className="block text-[10px] text-body dark:text-bodydark">
              Auditor / Pembuat
            </span>
            <span className="font-semibold text-black dark:text-white">
              {info.name}
            </span>
          </div>

          <div className="bg-gray-50 rounded-xl p-3 dark:bg-meta-4/20">
            <span className="block text-[10px] text-body dark:text-bodydark">
              Waktu Pembuatan
            </span>
            <span className="font-semibold text-black dark:text-white">
              {formatDateTime(info.created)}
            </span>
          </div>

          <div className="bg-gray-50 col-span-2 rounded-xl p-3 dark:bg-meta-4/20 sm:col-span-1">
            <span className="block text-[10px] text-body dark:text-bodydark">
              Progres Verifikasi
            </span>
            <span className="font-bold text-primary">
              {opnameData.filter((i) => i.checked_by).length} /{" "}
              {opnameData.length} item
            </span>
          </div>
        </div>
      </div>
    </PageCardLimited>
  );

  const renderTableCard = () => (
    <PageCardLimited>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stroke pb-4 dark:border-strokedark">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-full sm:w-80">
              <FormInput
                value={keyword}
                type="text"
                onChange={(val) => setKeyword(val)}
                placeholder="Cari part, vendor code, lokasi..."
                icon={<HiOutlineSearch />}
              />
            </div>

            <button
              type="button"
              disabled={onloadChecked}
              onClick={checkAllItems}
              className="inline-flex items-center gap-1.5 rounded-lg bg-success px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-opacity-90 disabled:opacity-50"
            >
              <TiInputChecked className="text-base" />
              <span>{onloadChecked ? "Menyimpan..." : "Checked All"}</span>
            </button>
          </div>

          <span className="text-xs text-body dark:text-bodydark">
            Menampilkan{" "}
            {filteredList.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}-
            {Math.min(currentPage * pageSize, filteredList.length)} dari{" "}
            {filteredList.length} item
          </span>
        </div>

        {isClient && isSmallScreen ? (
          /* Mobile Card Feed */
          <div className="space-y-2.5">
            {paginatedList.map((item, index) => {
              const diff = Number(item.diff || 0);
              const isChecked = Boolean(item.checked_by);

              return (
                <div
                  key={index}
                  className="space-y-2 rounded-xl border border-stroke bg-white p-3 text-xs dark:border-strokedark dark:bg-boxdark"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold text-black dark:text-white">
                        {item.description}
                      </span>
                      <span className="font-mono text-[10px] text-body dark:text-bodydark">
                        {item.vendor_code || "-"} &bull; Lokasi:{" "}
                        {item.location || "-"}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPart(item.id_part);
                        setInputActual(
                          item.actual !== undefined ? String(item.actual) : "",
                        );
                        setModalActual(true);
                      }}
                      className="flex shrink-0 items-center gap-1 rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
                    >
                      <HiOutlinePencilSquare />
                      <span>Fisik: {item.actual}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-1 border-t border-stroke/60 pt-2 text-center text-[10px] text-body dark:border-strokedark/60 dark:text-bodydark">
                    <div>
                      <span className="block opacity-75">Saldo</span>
                      <span className="font-bold text-black dark:text-white">
                        {item.balance}
                      </span>
                    </div>
                    <div>
                      <span className="block opacity-75">Fisik</span>
                      <span className="font-bold text-black dark:text-white">
                        {item.actual}
                      </span>
                    </div>
                    <div>
                      <span className="block opacity-75">Selisih</span>
                      <span
                        className={`font-bold ${
                          diff === 0
                            ? "text-success"
                            : diff > 0
                              ? "text-primary"
                              : "text-danger"
                        }`}
                      >
                        {diff > 0 ? `+${diff}` : diff}
                      </span>
                    </div>
                    <div>
                      <span className="block opacity-75">Status</span>
                      <span
                        className={`font-semibold ${isChecked ? "text-success" : "text-warning"}`}
                      >
                        {isChecked ? "Checked" : "Pending"}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Desktop Table View */
          <div className="overflow-x-clip">
            <table className="w-full table-auto text-left text-xs">
              <thead className="shadow-xs sticky top-[70px] z-20 bg-slate-100 dark:bg-boxdark-2">
                <tr className="border-b border-stroke text-body dark:border-strokedark dark:text-bodydark">
                  <th className="bg-slate-100 px-3 py-3 font-semibold dark:bg-boxdark-2">
                    Deskripsi Suku Cadang
                  </th>
                  <th className="bg-slate-100 px-3 py-3 font-semibold dark:bg-boxdark-2">
                    Part No
                  </th>
                  <th className="bg-slate-100 px-3 py-3 text-center font-semibold dark:bg-boxdark-2">
                    Saldo Awal
                  </th>
                  <th className="bg-slate-100 px-3 py-3 text-center font-semibold text-success dark:bg-boxdark-2">
                    Masuk (+)
                  </th>
                  <th className="bg-slate-100 px-3 py-3 text-center font-semibold text-warning dark:bg-boxdark-2">
                    Keluar (-)
                  </th>
                  <th className="bg-slate-100 px-3 py-3 text-center font-semibold text-primary dark:bg-boxdark-2">
                    Saldo Sistem
                  </th>
                  <th className="bg-slate-100 px-3 py-3 text-center font-semibold dark:bg-boxdark-2">
                    Fisik Aktual
                  </th>
                  <th className="bg-slate-100 px-3 py-3 text-center font-semibold dark:bg-boxdark-2">
                    Selisih
                  </th>
                  <th className="bg-slate-100 px-3 py-3 text-center font-semibold dark:bg-boxdark-2">
                    Auditor
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stroke dark:divide-strokedark">
                {paginatedList.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="py-8 text-center text-body dark:text-bodydark"
                    >
                      Tidak ada item stock opname yang sesuai pencarian.
                    </td>
                  </tr>
                ) : (
                  paginatedList.map((item, index) => {
                    const diff = Number(item.diff || 0);

                    return (
                      <tr
                        key={index}
                        className="hover:bg-gray-50 transition-colors dark:hover:bg-meta-4/10"
                      >
                        <td className="px-3 py-2.5 font-semibold text-black dark:text-white">
                          {item.description}
                        </td>
                        <td className="font-mono px-3 py-2.5 text-body dark:text-bodydark">
                          {item.vendor_code || "-"}
                        </td>
                        <td className="px-3 py-2.5 text-center text-body dark:text-bodydark">
                          {item.initial}
                        </td>
                        <td className="px-3 py-2.5 text-center font-semibold text-success">
                          {item.in > 0 ? `+${item.in}` : "-"}
                        </td>
                        <td className="px-3 py-2.5 text-center font-semibold text-warning">
                          {item.out > 0 ? `-${item.out}` : "-"}
                        </td>
                        <td className="font-mono px-3 py-2.5 text-center font-bold text-primary">
                          {item.balance}
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPart(item.id_part);
                              setInputActual(
                                item.actual !== undefined
                                  ? String(item.actual)
                                  : "",
                              );
                              setModalActual(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-stroke px-2 py-0.5 font-bold transition-colors hover:border-primary hover:text-primary dark:border-strokedark"
                          >
                            <span>{item.actual}</span>
                            <HiOutlinePencilSquare className="text-xs text-primary" />
                          </button>
                        </td>
                        <td className="px-3 py-2.5 text-center font-bold">
                          <span
                            className={`${
                              diff === 0
                                ? "text-success"
                                : diff > 0
                                  ? "text-primary"
                                  : "text-danger"
                            }`}
                          >
                            {diff > 0 ? `+${diff}` : diff}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-center text-[11px] text-body dark:text-bodydark">
                          {item.checked_by ? (
                            <span className="inline-flex items-center gap-1 text-success">
                              <HiOutlineCheckCircle />
                              <span>{item.checked_by}</span>
                            </span>
                          ) : (
                            <span className="text-body opacity-50">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls */}
        <Pagination
          currentPage={currentPage}
          totalItems={filteredList.length}
          itemsPerPage={pageSize}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
          pageSizeOptions={[10, 15, 25, 50]}
          itemLabel="item"
        />
      </div>
    </PageCardLimited>
  );

  return (
    <UserAuth>
      <div className="min-h-screen bg-whiten text-body dark:bg-boxdark-2 dark:text-bodydark">
        {isClient && isSmallScreen ? (
          /* Mobile View */
          <div className="flex min-h-screen flex-col pb-16">
            <div className="sticky top-0 z-40 flex items-center justify-between border-b border-stroke/60 bg-white/80 px-4 py-3 backdrop-blur-md dark:border-strokedark/60 dark:bg-boxdark/80">
              <div className="flex min-w-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => router.back()}
                  className="bg-gray-100 hover:bg-gray-200 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-black dark:bg-meta-4 dark:text-white"
                >
                  <HiArrowLeft className="text-lg" />
                </button>
                <div className="min-w-0">
                  <h1 className="truncate text-sm font-bold text-black dark:text-white">
                    Detail Opname
                  </h1>
                  <span className="font-mono block truncate text-[11px] text-primary">
                    #{idRegister}
                  </span>
                </div>
              </div>
              <OptionDropdown label="Option" items={optionItems} />
            </div>

            {loader ? (
              <div className="p-4">
                <DetailSkeleton />
              </div>
            ) : (
              <div className="space-y-4 p-4">
                {renderInfoCard()}
                {renderTableCard()}
              </div>
            )}
          </div>
        ) : (
          /* Desktop View */
          <DefaultLayout>
            {loader ? (
              <DetailSkeleton />
            ) : (
              <div className="mx-auto max-w-7xl space-y-6">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h1 className="text-xl font-bold text-black dark:text-white">
                      Detail Stock Opname
                    </h1>
                    <p className="text-xs text-body dark:text-bodydark">
                      ID Laporan:{" "}
                      <span className="font-mono font-semibold text-primary">
                        {info.id_report || idRegister}
                      </span>{" "}
                      &bull; Branch:{" "}
                      <span className="font-mono font-semibold text-black dark:text-white">
                        {branchLabel}
                      </span>{" "}
                      &bull; Periode: {shortDate(info.startDate)} s/d{" "}
                      {shortDate(info.endDate)}
                    </p>
                  </div>
                </div>

                {renderInfoCard()}
                {renderTableCard()}
              </div>
            )}
          </DefaultLayout>
        )}

        {/* Modal Input Actual Stock */}
        <CustomModal
          isOpen={modalActual}
          onClose={() => setModalActual(false)}
          closeDisabled={savingActual}
          icon={<HiOutlinePencilSquare className="text-xl text-primary" />}
          title="Hitungan Fisik Aktual Gudang"
          subtitle="Masukkan jumlah fisik hasil penghitungan di rak/lokasi penyimpanan"
          maxWidth="max-w-sm"
          footer={
            <SubmitButton
              label="Simpan Hasil Cek Fisik"
              loadingLabel="Menyimpan..."
              loading={savingActual}
              onClick={saveActualQuantity}
            />
          }
        >
          <FormInput
            label="Jumlah Fisik (Actual Qty)"
            required
            type="number"
            placeholder="0"
            value={inputActual}
            onChange={(val) => setInputActual(val)}
            onKeyDown={(e) => {
              if (e.key === "Enter") saveActualQuantity();
            }}
          />
        </CustomModal>
      </div>
    </UserAuth>
  );
}
