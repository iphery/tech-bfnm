"use client";
import Link from "next/link";
import DropdownMessage from "./DropdownMessage";
import DropdownNotification from "./DropdownNotification";
import DropdownUser from "./DropdownUser";
import Image from "next/image";

const Header = (props: {
  sidebarOpen: string | boolean | undefined;
  setSidebarOpen: (arg0: boolean) => void;
}) => {
  return (
    <header className="sticky top-0 z-999 flex h-[70px] w-full border-b border-slate-200/80 bg-gradient-to-r from-sky-50/90 via-indigo-50/45 to-white/95 backdrop-blur-md dark:border-slate-800 dark:from-slate-900/95 dark:via-boxdark/95 dark:to-boxdark/90 transition-colors duration-200">
      {/* Subtle Expanding Water Ripples Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        {[
          { left: "7%", top: "30%", size: 32, delay: "0s", dur: "4.0s", ring: "border-sky-500/60 dark:border-sky-400/45" },
          { left: "16%", top: "70%", size: 28, delay: "1.3s", dur: "4.4s", ring: "border-violet-500/55 dark:border-violet-400/45" },
          { left: "26%", top: "42%", size: 42, delay: "0.6s", dur: "4.8s", ring: "border-emerald-500/55 dark:border-emerald-400/45" },
          { left: "37%", top: "65%", size: 34, delay: "2.1s", dur: "4.2s", ring: "border-amber-500/55 dark:border-amber-400/45" },
          { left: "49%", top: "28%", size: 38, delay: "0.9s", dur: "4.6s", ring: "border-indigo-500/55 dark:border-indigo-400/45" },
          { left: "58%", top: "68%", size: 30, delay: "2.8s", dur: "4.1s", ring: "border-rose-500/55 dark:border-rose-400/45" },
          { left: "69%", top: "36%", size: 44, delay: "1.7s", dur: "5.0s", ring: "border-cyan-500/55 dark:border-cyan-400/45" },
          { left: "79%", top: "64%", size: 32, delay: "0.3s", dur: "4.3s", ring: "border-teal-500/55 dark:border-teal-400/45" },
          { left: "88%", top: "34%", size: 36, delay: "2.4s", dur: "4.5s", ring: "border-primary/60 dark:border-primary/50" },
          { left: "94%", top: "72%", size: 28, delay: "1.1s", dur: "3.9s", ring: "border-pink-500/55 dark:border-pink-400/45" },
        ].map((r, idx) => (
          <span
            key={idx}
            style={{
              left: r.left,
              top: r.top,
              width: `${r.size}px`,
              height: `${r.size}px`,
              animationDelay: r.delay,
              animationDuration: r.dur,
            }}
            className={`header-ripple absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${r.ring}`}
          />
        ))}
      </div>

      <style jsx>{`
        @keyframes headerRippleExpand {
          0% {
            transform: translate(-50%, -50%) scale(0.1);
            opacity: 0;
          }
          15% {
            opacity: 0.9;
          }
          100% {
            transform: translate(-50%, -50%) scale(1.15);
            opacity: 0;
          }
        }
        .header-ripple {
          animation-name: headerRippleExpand;
          animation-iteration-count: infinite;
          animation-timing-function: ease-out;
        }
      `}</style>

      <div className="relative z-10 flex flex-grow items-center justify-between px-4 py-4 shadow-sm md:px-6 2xl:px-11">
        <div className="flex items-center gap-2 sm:gap-4 lg:hidden">
          {/* <!-- Hamburger Toggle BTN --> */}
          <button
            aria-controls="sidebar"
            onClick={(e) => {
              e.stopPropagation();
              props.setSidebarOpen(!props.sidebarOpen);
            }}
            className="z-99999 block rounded-lg border border-slate-200 bg-slate-100 p-1.5 shadow-sm dark:border-slate-700 dark:bg-boxdark lg:hidden"
          >
            <span className="relative block h-5.5 w-5.5 cursor-pointer">
              <span className="du-block absolute right-0 h-full w-full">
                <span
                  className={`relative left-0 top-0 my-1 block h-0.5 w-0 rounded-sm bg-slate-700 delay-[0] duration-200 ease-in-out dark:bg-white ${
                    !props.sidebarOpen && "!w-full delay-300"
                  }`}
                ></span>
                <span
                  className={`relative left-0 top-0 my-1 block h-0.5 w-0 rounded-sm bg-slate-700 delay-150 duration-200 ease-in-out dark:bg-white ${
                    !props.sidebarOpen && "delay-400 !w-full"
                  }`}
                ></span>
                <span
                  className={`relative left-0 top-0 my-1 block h-0.5 w-0 rounded-sm bg-slate-700 delay-200 duration-200 ease-in-out dark:bg-white ${
                    !props.sidebarOpen && "!w-full delay-500"
                  }`}
                ></span>
              </span>
              <span className="absolute right-0 h-full w-full rotate-45">
                <span
                  className={`absolute left-2.5 top-0 block h-full w-0.5 rounded-sm bg-slate-700 delay-300 duration-200 ease-in-out dark:bg-white ${
                    !props.sidebarOpen && "!h-0 !delay-[0]"
                  }`}
                ></span>
                <span
                  className={`delay-400 absolute left-0 top-2.5 block h-0.5 w-full rounded-sm bg-slate-700 duration-200 ease-in-out dark:bg-white ${
                    !props.sidebarOpen && "!h-0 !delay-200"
                  }`}
                ></span>
              </span>
            </span>
          </button>
          {/* <!-- Hamburger Toggle BTN --> */}

          <Link className="block flex-shrink-0 lg:hidden" href="/">
            <Image width={32} height={32} src={"/logo/logo.png"} alt="Logo" />
          </Link>
        </div>

        {/* Dashboard Title & Live Badge */}
        <div className="hidden lg:flex items-center space-x-3">
          <h1 className="text-base font-bold text-slate-800 dark:text-white">
            MITA Maintenance & Operations
          </h1>
          <span className="flex items-center space-x-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Live System</span>
          </span>
        </div>

        <div className="flex items-center gap-3 2xsm:gap-5">
          {/* <!-- User Area --> */}
          <DropdownUser />
          {/* <!-- User Area --> */}
        </div>
      </div>
    </header>
  );
};

export default Header;
