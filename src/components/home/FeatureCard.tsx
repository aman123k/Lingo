import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Lock } from "lucide-react";
import { imageLoaderFor } from "@/lib/cloudinary";

interface cardProps {
  link: string;
  title: string;
  description: string;
  image: string;
  span1: string;
  span2: string;
  isLocked?: boolean;
  /** Called only when the card is locked, e.g. to open the upgrade pop-up. */
  onLockedClick?: () => void;
}

/** A learning mode: compact row on phones, roomier card on larger screens. */
function FeatureCard({
  link,
  title,
  description,
  image,
  span1,
  span2,
  isLocked = false,
  onLockedClick,
}: cardProps) {
  const handleClick = (e: React.MouseEvent) => {
    if (!isLocked) return;
    e.preventDefault();
    onLockedClick?.();
  };

  return (
    <Link
      href={isLocked ? "#" : link}
      onClick={handleClick}
      aria-label={isLocked ? `${title} (Premium, upgrade to unlock)` : title}
      className="group text-decoration-none bg-white rounded-2xl sm:rounded-3xl border border-line p-3 sm:p-4 flex items-center gap-3 sm:gap-5 hover:border-brand/30 hover:shadow-lg hover:shadow-indigo-900/5 transition-all duration-300 h-full"
    >
      <div className="relative w-[72px] h-[72px] sm:w-28 sm:h-28 rounded-xl sm:rounded-2xl overflow-hidden shrink-0 bg-surface-soft">
        <Image
          src={image}
          loader={imageLoaderFor(image)}
          alt=""
          fill
          sizes="(max-width: 640px) 72px, 112px"
          className="object-cover group-hover:scale-105 transition-transform duration-500"
        />
        {isLocked && (
          <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
            <span className="bg-amber-400 text-black p-1.5 rounded-full">
              <Lock size={14} aria-hidden />
            </span>
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0 flex flex-col gap-1 sm:gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <h3 className="text-[15px] sm:text-lg font-bold text-ink tracking-tight truncate group-hover:text-brand transition-colors">
            {title}
          </h3>
          {isLocked && (
            <span className="shrink-0 text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded-full">
              Premium
            </span>
          )}
        </div>
        <p className="text-[13px] sm:text-sm text-muted leading-snug line-clamp-2">{description}</p>
        <div className="hidden sm:flex gap-1.5">
          {[span1, span2].map((tag) => (
            <span
              key={tag}
              className="text-[11px] font-semibold text-brand bg-indigo-50 px-2 py-0.5 rounded-md"
            >
              {tag.replace(/^#/, "")}
            </span>
          ))}
        </div>
      </div>

      <ChevronRight
        size={18}
        className="shrink-0 text-slate-300 group-hover:text-brand group-hover:translate-x-0.5 transition-all"
        aria-hidden
      />
    </Link>
  );
}

export default FeatureCard;
