"use client";
import { useEffect } from "react";
import Setting from "@/app/account/_components/NaturalVoiceSetting";
import * as nv from "@/features/chat/speech/naturalVoice";
import * as sp from "@/features/chat/speech/speak";
export default function P() {
  useEffect(() => {
    Object.assign(window, { nv, sp });
  }, []);
  return <Setting />;
}
