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
      {/* Subtle Soft Fireworks Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        {[
          { left: "12%", top: "44%", delay: "0s", dur: "4.2s", color: "text-sky-400/70 dark:text-sky-300/50" },
          { left: "28%", top: "36%", delay: "1.5s", dur: "4.8s", color: "text-violet-400/70 dark:text-violet-300/50" },
          { left: "46%", top: "52%", delay: "0.7s", dur: "4.5s", color: "text-emerald-400/65 dark:text-emerald-300/50" },
          { left: "64%", top: "34%", delay: "2.4s", dur: "5.0s", color: "text-amber-400/65 dark:text-amber-300/50" },
          { left: "80%", top: "50%", delay: "1.1s", dur: "4.4s", color: "text-rose-400/65 dark:text-rose-300/50" },
          { left: "92%", top: "40%", delay: "3.0s", dur: "4.6s", color: "text-indigo-400/65 dark:text-indigo-300/50" },
        ].map((fw, idx) => (
          <div
            key={idx}
            style={{ left: fw.left, top: fw.top }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 ${fw.color}`}
          >
            {/* Launch Rocket Trail from Bottom */}
            <span
              style={{
                animationDelay: fw.delay,
                animationDuration: fw.dur,
                background: "linear-gradient(to bottom, currentColor, transparent)",
              }}
              className="header-fw-rocket absolute left-0 top-0 h-5 w-[1.5px] -translate-x-1/2 rounded-full"
            />

            {/* Soft Center Flash */}
            <span
              style={{ animationDelay: fw.delay, animationDuration: fw.dur }}
              className="header-fw-flash absolute left-0 top-0 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-current blur-[1px]"
            />

            {/* Radial Firework Streaks */}
            {Array.from({ length: 14 }).map((_, sIdx) => (
              <span
                key={sIdx}
                style={{ transform: `rotate(${(360 / 14) * sIdx}deg)` }}
                className="absolute left-0 top-0 h-0 w-0"
              >
                <span
                  style={{
                    animationDelay: fw.delay,
                    animationDuration: fw.dur,
                    background: "linear-gradient(to top, transparent, currentColor)",
                  }}
                  className="header-fw-streak block h-3 w-[1.5px] -translate-x-1/2 rounded-full"
                />
              </span>
            ))}
          </div>
        ))}
      </div>

      <style jsx>{`
        @keyframes fireworkRocket {
          0% {
            transform: translate(-50%, 38px) scaleY(1);
            opacity: 0;
          }
          5% {
            opacity: 0.75;
          }
          20% {
            transform: translate(-50%, 0) scaleY(0.6);
            opacity: 0.8;
          }
          24%, 100% {
            transform: translate(-50%, 0) scaleY(0.2);
            opacity: 0;
          }
        }
        @keyframes fireworkFlash {
          0%, 19% {
            transform: translate(-50%, -50%) scale(0.2);
            opacity: 0;
          }
          24% {
            transform: translate(-50%, -50%) scale(1.2);
            opacity: 0.75;
          }
          36%, 100% {
            transform: translate(-50%, -50%) scale(0.2);
            opacity: 0;
          }
        }
        @keyframes fireworkStreak {
          0%, 21% {
            transform: translate(-50%, 0) scaleY(0.2);
            opacity: 0;
          }
          28% {
            opacity: 0.75;
          }
          70% {
            transform: translate(-50%, -22px) scaleY(1);
            opacity: 0.55;
          }
          100% {
            transform: translate(-50%, -28px) scaleY(0.3);
            opacity: 0;
          }
        }
        .header-fw-rocket {
          opacity: 0;
          animation-name: fireworkRocket;
          animation-iteration-count: infinite;
          animation-timing-function: ease-out;
        }
        .header-fw-flash {
          opacity: 0;
          animation-name: fireworkFlash;
          animation-iteration-count: infinite;
          animation-timing-function: ease-out;
        }
        .header-fw-streak {
          opacity: 0;
          animation-name: fireworkStreak;
          animation-iteration-count: infinite;
          animation-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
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
