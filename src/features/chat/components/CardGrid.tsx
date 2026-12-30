// Generic grid of clickable cards used for learning mode entry points (e.g. characters).
// Each card links to a dynamic route using the provided base path and card id.
import { useState } from "react";
import { cardGridInterface } from "@/types/card";
import Image from "next/image";
import Link from "next/link";
import useAuthentication from "@/hooks/useAuth";
import { useStore } from "@/store/appStore";
import { Lock } from "lucide-react";
import { isKnownFreeUser } from "@/lib/plan";
import { imageLoaderFor } from "@/lib/cloudinary";

function CardGrid({ CardGridArray, path }: { path: string; CardGridArray: cardGridInterface[] }) {
  const { userData } = useAuthentication();
  const setSubscriptionModalOpen = useStore((state) => state.setSubscriptionModalOpen);
  const isFree = isKnownFreeUser(userData);
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});

  // Own scroll area on desktop; on phones it flows with the page, which pads for the tab bar.
  return (
    <section className="h-[calc(100dvh-75px)] overflow-y-auto no-scrollbar py-6 max-[950px]:h-auto max-[950px]:overflow-visible max-[950px]:pt-4 max-[950px]:pb-0">
      <div className="grid grid-cols-2 gap-5 max-[650px]:gap-3">
        {CardGridArray.map((item: cardGridInterface) => {
          return (
            <Link
              href={isFree ? "#" : (item.href ?? `/${path}/${item._id}`)}
              onClick={(e) => {
                if (isFree) {
                  e.preventDefault();
                  setSubscriptionModalOpen(true);
                }
              }}
              key={item._id}
              className="w-full relative isolate flex-shrink-0 rounded-3xl overflow-hidden cursor-pointer"
            >
              <div className=" absolute bg-black w-full h-full left-0 top-0 opacity-50 z-10"></div>
              {isFree && (
                <div className="absolute inset-0 bg-black/30 z-20 flex items-center justify-center backdrop-blur-[1px]">
                  <div className="bg-amber-500 text-black p-2.5 rounded-full shadow-lg">
                    <Lock size={20} />
                  </div>
                </div>
              )}
              <div>
                {item.imageUrl && !failedIds[item._id] ? (
                  <Image
                    src={item.imageUrl}
                    loader={imageLoaderFor(item.imageUrl)}
                    alt=""
                    height={200}
                    width={200}
                    sizes="(max-width: 950px) 50vw, 300px"
                    onError={() => setFailedIds((prev) => ({ ...prev, [item._id]: true }))}
                    className="w-full max-[650px]:min-h-[130px] bg-slate-200"
                  />
                ) : (
                  <div className="w-full h-[180px] max-[650px]:h-[130px] bg-gradient-to-br from-primary to-[#2d50c7] flex items-center justify-center">
                    <span className="text-5xl font-extrabold text-white/90">
                      {item.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}
              </div>
              <h2
                className=" absolute z-10 top-0 left-0 text-white px-6 
               max-[650px]:text-base py-4 text-xl font-semibold font-nunito-sans"
              >
                {item.name}
              </h2>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export default CardGrid;
