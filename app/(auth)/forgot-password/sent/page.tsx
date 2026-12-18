"use client";
import React, { useState, Suspense } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { setClientCookie } from "@/app/utils/cookie";
import { ArrowLeft } from "lucide-react";
import Input from "@/app/UIKIT/Input";
import Link from "next/link";
import usePostAPIRequest from "@/app/hooks/usePostAPIRequest";
import PasswordInput from "@/app/UIKIT/PasswordInput";
import { isStrongPassword } from "@/app/utils/validation";

function ConfirmPasswordContent() {
  const router = useRouter();
  const email = useSearchParams().get("email") || "";
  const [changePass, setChangePass] = useState({ otp: "", newPassword: "" });
  const otpValid = /^\d{6}$/.test(changePass.otp.trim());
  const passwordValid = isStrongPassword(changePass.newPassword);
  const changePassCondition = otpValid && passwordValid;

  const { mutateAsync } = usePostAPIRequest();

  const handleOTPVerification = async () => {
    const path = "/api/verify-otp";
    const response = await mutateAsync({
      path,
      data: { email, otp: changePass.otp.trim(), newPassword: changePass.newPassword },
    });
    if (response?.status) {
      // The server signs the user in after a successful reset.
      setClientCookie("lingo_logged_in", "true", 30);
      router.push("/");
    }
  };
  const handleSentOTP = async () => {
    const path = "/api/forgot-password";
    await mutateAsync({ path, data: { email } });
  };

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
        className=" w-[700px] max-[650px]:w-[90%] max-[650px]:rounded-2xl max-[650px]:h-auto
             bg-[#fff] overflow-hidden px-10 py-9 max-[650px]:px-6 relative rounded-2xl  z-20 flex flex-col gap-5"
      >
        <section className=" flex flex-col gap-3.5 h-full overflow-auto no-scrollbar max-[650px]:gap-4">
          <header className=" flex gap-5 max-[650px]:gap-3.5 sticky top-0 bg-white ">
            <ArrowLeft
              onClick={() => router.push("/login")}
              className=" mt-[15px] cursor-pointer text-lg font-normal flex-shrink-0"
            />

            <div className=" flex flex-col max-[650px]:gap-1.5 gap-2.5 ">
              <h1 className=" max-[650px]:text-xl text-ink font-medium text-2xl nunito-sans">
                Check your email
              </h1>

              <p className=" text-base leading-[24px] max-[650px]:text-sm text-subtle nunito-sans tracking-[0.2px]">
                We just sent you a password reset code to your email address. If
                you did not receive it, please check your spam folder or click
                below.
              </p>
            </div>
          </header>
          <div className=" flex flex-col mt-5 gap-5">
            <Input
              text="Enter OTP here*"
              htmlFor="otp"
              placeholder="Enter OTP here"
              value={changePass.otp}
              setValue={(value) => {
                setChangePass((pre) => ({ ...pre, otp: value }));
              }}
            />
            <PasswordInput
              value={changePass.newPassword}
              onChange={(value) => {
                setChangePass((pre) => ({ ...pre, newPassword: value }));
              }}
              placeholder="New Password"
            />
            {changePass.newPassword && !passwordValid && (
              <p className="text-sm text-danger -mt-3 font-nunito-sans" role="alert">
                At least 8 characters, with a number and a special character (!@#$%^&amp;*).
              </p>
            )}

            <button
              type="button"
              onClick={handleOTPVerification}
              disabled={!changePassCondition}
              className={`${
                changePassCondition
                  ? "cursor-pointer bg-primary-strong text-white"
                  : " bg-[#eeeeee] cursor-not-allowed text-[#bbbbbb]"
              } py-4 text-base font-medium rounded-2xl`}
            >
              Reset Password
            </button>
          </div>

          <div
            className={` text-center mt-5 flex justify-between text-[#c3c3c3] text-base font-medium font-nunito-sans`}
          >
            <button
              type="button"
              onClick={handleSentOTP}
              className="text-link underline cursor-pointer"
            >
              Resend OTP
            </button>

            <div>
              Not a member yet?{" "}
              <Link href="/survey">
                <span className="text-link underline">Sign up</span>
              </Link>
            </div>
          </div>
        </section>
      </section>
    </section>
  );
}

export default function ConfirmPassword() {
  return (
    <Suspense
      fallback={
        <div className="bg-blue-900 h-[100dvh] flex justify-center items-center">
          <p>Loading...</p>
        </div>
      }
    >
      <ConfirmPasswordContent />
    </Suspense>
  );
}
