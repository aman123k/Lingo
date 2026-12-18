import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

/** Featured mode at the top of Explore. */
const ExploreHero = () => {
  return (
    <section className="px-4 sm:px-6 lg:px-8">
      <Link
        href="/learning-modes/roleplays"
        className="group block text-decoration-none relative isolate overflow-hidden rounded-3xl bg-slate-900"
      >
        <Image
          src="/Images/roleplay.webp"
          alt=""
          fill
          sizes="(max-width: 950px) 100vw, 1000px"
          className="object-cover object-[75%_center] -z-10 group-hover:scale-105 transition-transform duration-700"
        />
        {/* Dark gradient keeps the text readable on any part of the photo. */}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t sm:bg-gradient-to-r from-slate-950/90 via-slate-950/60 to-slate-950/10" />

        <div className="min-h-[260px] sm:min-h-[340px] p-5 sm:p-10 flex flex-col justify-end sm:justify-center gap-4 max-w-xl">
          <span className="inline-flex items-center gap-1.5 w-fit px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-sm text-white text-[11px] font-bold uppercase tracking-wider">
            <Sparkles size={12} className="text-amber-300" aria-hidden /> Featured
          </span>
          <div className="flex flex-col gap-1.5">
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white leading-tight tracking-tight">
              Immersive <span className="text-indigo-300">Roleplay</span>
            </h2>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
              Step into real-world scenarios and practise conversational English naturally.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 w-fit h-11 px-5 rounded-2xl bg-white text-ink text-sm font-bold group-hover:gap-3 transition-all">
            Start a scenario <ArrowRight size={16} aria-hidden />
          </span>
        </div>
      </Link>
    </section>
  );
};

export default ExploreHero;
