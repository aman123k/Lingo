"use client";
import React from "react";
import Image from "next/image";
import SwiperSlider from "./component/SwiperSlide";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import useAuthentication from "../../hooks/useAuth";
import { useGuestLogin } from "../../hooks/useGuestLogin";

function GetStarted() {
  useAuthentication();
  const { continueAsGuest, isLoading: isGuestLoading } = useGuestLogin();
  return (
    <section className=" bg-blue-900 h-[100dvh]  flex-col flex justify-center items-center py-10 max-[650px]:py-0">
      <Image
        src="/Images/logo-white.svg"
        alt="Logo"
        width={40}
        height={40}
        className=" absolute left-6 top-6"
      />
      <section
        className=" w-[700px] max-[650px]:w-[90%] max-[640px]:max-h-[80vh] max-[650px]:rounded-2xl
       bg-[#fff] overflow-hidden max-[650px]:mt-5 relative rounded-4xl  z-20 "
      >
        <div className="px-8 overflow-scroll w-full h-full max-[650px]:px-4">
          <div className=" w-full  h-[300px] absolute top-0 left-0 -z-10">
            <Image
              src="/Images/getStarted.webp"
              alt="getStarted"
              width={800}
              height={200}
            />
          </div>

          <SwiperSlider />

          <div className="flex  flex-col gap-3.5 mt-8">
            <Link href={"/survey"}>
              <button
                type="button"
                className="font-nunito-sans bg-blue-800 py-4 text-sm tracking-wide font-medium cursor-pointer
           rounded-2xl text-white w-full capitalize"
              >
                Get Started
              </button>
            </Link>
            <Link href="/login">
              <button
                type="button"
                className="
              bg-[#eaebf9] text-blue-800 py-4 font-nunito-sans 
          rounded-2xl font-medium text-sm cursor-pointer hover:bg-[#dbddfa] duration-150 w-full capitalize"
              >
                Log in
              </button>
            </Link>
            <button
              type="button"
              onClick={() => void continueAsGuest()}
              disabled={isGuestLoading}
              aria-label="Continue as guest"
              className="bg-surface-soft text-ink py-3.5 font-nunito-sans rounded-2xl font-medium text-sm cursor-pointer w-full outline-none border-0 flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {isGuestLoading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
              Continue as guest
            </button>
          </div>
          <div className=" border-t border-gray-200 mt-4 text-center py-4 text-gray-500 tracking-wide">
            @Lingo
          </div>
        </div>
      </section>
    </section>
  );
}

export default GetStarted;
