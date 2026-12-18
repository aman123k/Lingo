import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Mic } from "lucide-react";

/** "Practise now" card that opens the everyday chat with the tutor. */
const HomeHero = () => {
  return (
    <Link
      href="/learning-modes/chat"
      className="group block text-decoration-none rounded-3xl overflow-hidden bg-brand relative isolate"
    >
      <Image
        src="/Images/chat.webp"
        alt=""
        fill
        sizes="(max-width: 950px) 100vw, 900px"
        className="object-cover object-[70%_30%] -z-10 opacity-40 sm:opacity-60 group-hover:scale-105 transition-transform duration-700"
        priority
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand via-brand/90 to-brand/30" />

      <div className="p-5 sm:p-8 lg:p-10 flex flex-col gap-4 max-w-lg">
        <span className="inline-flex items-center gap-1.5 w-fit px-2.5 py-1 rounded-full bg-white/15 text-white text-[11px] font-bold uppercase tracking-wider">
          <Mic size={12} aria-hidden /> Daily practice
        </span>
        <div className="flex flex-col gap-1.5">
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white leading-tight tracking-tight">
            Talk with Jennifer
          </h2>
          <p className="text-sm sm:text-base text-indigo-100 leading-relaxed">
            A relaxed conversation with your AI tutor. Speak or type, and get gentle corrections as
            you go.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 w-fit h-11 px-5 rounded-2xl bg-white text-brand text-sm font-bold shadow-lg shadow-black/10 group-hover:gap-3 transition-all">
          Start practising <ArrowRight size={16} aria-hidden />
        </span>
      </div>
    </Link>
  );
};

export default HomeHero;
