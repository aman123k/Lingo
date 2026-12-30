import { useEffect, useMemo, useState } from "react";
import { Lock, Play, Loader2, X } from "lucide-react";
import { useStore } from "@/store/appStore";
import useAuthentication from "@/hooks/useAuth";
import Input from "@/components/ui/Input";
import { User, VoicePreferences } from "@/types/user";
import PasswordInput from "@/components/ui/PasswordInput";
import { surveyData } from "../../(auth)/survey/_data/survey-data";
import SelectField from "@/components/ui/SelectField";
import usePostAPIRequest from "@/hooks/useApiPost";
import { GET_USER_INFORMATION } from "@/lib/queryKeys";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { ERROR_MESSAGES } from "@/constants/messages";
import { isStrongPassword } from "@/lib/validation";
import { playVoicePreview, stopSpeaking } from "@/features/chat/speech/speak";
import useLockBodyScroll from "@/hooks/useLockBodyScroll";
import NaturalVoiceSetting from "./NaturalVoiceSetting";

type VoiceOption = {
  id: string;
  label: string;
  gender: "female" | "male";
  accent: "US" | "UK";
  description: string;
};

const VOICE_SPEEDS = [0.8, 0.9, 1.0, 1.1, 1.2];

function ProfileSidebar() {
  // Access utility sidebar state and setter from the global store.
  const { accountSidebar, setAccountSidebar, setUser, setSubscriptionModalOpen } = useStore();
  useLockBodyScroll(Boolean(accountSidebar?.isOpen));
  // Access user data from authentication hook.
  const { userData } = useAuthentication();
  const [userProfile, setUserProfile] = useState<User>(() => userData as User);
  const [updatePass, setUpdatePass] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [addSupport, setAddSupport] = useState({
    subTitle: "",
    subDescription: "",
  });
  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [canCustomizeVoice, setCanCustomizeVoice] = useState(false);
  const [voicePrefs, setVoicePrefs] = useState<Required<VoicePreferences>>({
    tutorVoice: "af_heart",
    speed: 1.0,
    characterVoices: true,
  });
  const [savedVoicePrefs, setSavedVoicePrefs] = useState<Required<VoicePreferences>>({
    tutorVoice: "af_heart",
    speed: 1.0,
    characterVoices: true,
  });
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [isSavingVoice, setIsSavingVoice] = useState(false);

  const queryClient = useQueryClient();

  // Hook for making POST API requests with loading states and error handling
  const { mutateAsync: mutatePost } = usePostAPIRequest();

  useEffect(() => {
    if (userData) setUserProfile(userData);
  }, [userData]);

  const isProfile = accountSidebar?.title === "Profile";
  const isSettings = accountSidebar?.title === "Settings";
  const isSupport = accountSidebar?.title === "Support";
  const isVoice = accountSidebar?.title === "Voice";

  useEffect(() => {
    if (!accountSidebar?.isOpen || !isVoice) return;
    let cancelled = false;
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/voices`, {
      credentials: "include",
    })
      .then((r) => r.json())
      .then((json) => {
        if (cancelled || !json?.status) return;
        setVoices(json.voices || []);
        setCanCustomizeVoice(Boolean(json.canCustomize));
        const prefs: Required<VoicePreferences> = {
          tutorVoice: json.preferences?.tutorVoice || "af_heart",
          speed: json.preferences?.speed ?? 1.0,
          characterVoices: json.preferences?.characterVoices !== false,
        };
        setVoicePrefs(prefs);
        setSavedVoicePrefs(prefs);
      })
      .catch(() => {
        // Ignore transient errors
      });
    return () => {
      cancelled = true;
    };
  }, [accountSidebar?.isOpen, isVoice]);

  const hasChanges = useMemo(() => {
    if (!userProfile || !userData) return false;

    if (isProfile) {
      return userProfile.name !== userData.name || Boolean(updatePass);
    }

    if (isSettings) {
      if (userData.isGuest) {
        return userProfile.translationLanguage !== userData.translationLanguage;
      }
      return (
        userProfile.translationLanguage !== userData.translationLanguage ||
        userProfile.languageLevel !== userData.languageLevel ||
        userProfile.learningStyle !== userData.learningStyle
      );
    }
    if (isSupport) {
      return addSupport.subDescription && addSupport.subTitle;
    }
    if (isVoice) {
      return (
        canCustomizeVoice &&
        (voicePrefs.tutorVoice !== savedVoicePrefs.tutorVoice ||
          voicePrefs.speed !== savedVoicePrefs.speed ||
          voicePrefs.characterVoices !== savedVoicePrefs.characterVoices)
      );
    }

    return false;
  }, [
    userProfile,
    userData,
    updatePass,
    isProfile,
    isSettings,
    isSupport,
    isVoice,
    canCustomizeVoice,
    voicePrefs,
    savedVoicePrefs,
    addSupport.subDescription,
    addSupport.subTitle,
  ]);

  if (!accountSidebar?.isOpen || !userProfile) return null;

  const handlePreviewVoice = async (voiceId: string) => {
    setPreviewingId(voiceId);
    try {
      await playVoicePreview(voiceId);
    } catch {
      toast.error("Could not play voice preview");
    } finally {
      setPreviewingId((cur) => (cur === voiceId ? null : cur));
    }
  };

  const handleProfileAndSupport = async () => {
    if (isVoice) {
      if (!canCustomizeVoice) {
        setSubscriptionModalOpen(true);
        return;
      }
      if (!hasChanges || isSavingVoice) return;
      setIsSavingVoice(true);
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/user/voice`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(voicePrefs),
        });
        const json = await res.json();
        if (res.status === 403 && json?.isLimitReached) {
          setSubscriptionModalOpen(true);
          return;
        }
        if (!res.ok || !json?.status) {
          toast.error(json?.message || "Failed to update voice");
          return;
        }
        setSavedVoicePrefs(json.preferences);
        if (userData) {
          setUser({ ...userData, voicePreferences: json.preferences });
        }
        queryClient.invalidateQueries({
          queryKey: GET_USER_INFORMATION("/api/userInformation"),
        });
        stopSpeaking();
        toast.success("Voice updated");
      } catch {
        toast.error("Failed to update voice");
      } finally {
        setIsSavingVoice(false);
      }
      return;
    }

    if (!hasChanges) return;

    if (isSupport) {
      const path = "/api/addSupport";
      await mutatePost({ path, data: addSupport });
    } else if (isSettings && userData?.isGuest) {
      const response = await mutatePost({
        path: "/api/survey",
        data: { translationLanguage: userProfile.translationLanguage },
      });
      if (response?.status) {
        if (userData) {
          setUser({
            ...userData,
            translationLanguage: userProfile.translationLanguage,
          });
        }
        queryClient.invalidateQueries({
          queryKey: GET_USER_INFORMATION("/api/userInformation"),
        });
      }
    } else {
      const path = "/api/updateUserInfo";
      if (isProfile && !userProfile.name?.trim()) {
        toast.error(ERROR_MESSAGES.REQUIRED_NAME);
      } else if (updatePass && !isStrongPassword(updatePass)) {
        toast.error(ERROR_MESSAGES.WEAK_PASSWORD);
      } else if (updatePass && !currentPassword) {
        toast.error("Please enter your current password.");
      } else {
        // Only send the fields this panel edits.
        const data = isProfile
          ? { title: "Profile", name: userProfile.name, updatePass, currentPassword }
          : {
              title: "Settings",
              translationLanguage: userProfile.translationLanguage,
              languageLevel: userProfile.languageLevel,
              learningStyle: userProfile.learningStyle,
            };
        const response = await mutatePost({ path, data });
        if (response?.status) {
          setUpdatePass("");
          setCurrentPassword("");
          if (response.data) setUser(response.data);
          queryClient.invalidateQueries({
            queryKey: GET_USER_INFORMATION("/api/userInformation"),
          });
        }
      }
    }
  };

  return (
    <>
      {/* Overlay to close the sidebar when clicked outside on smaller screens. */}
      <div
        className="hidden max-[950px]:block fixed inset-0 z-40 bg-ink/55"
        aria-hidden
        onClick={() => setAccountSidebar({ isOpen: false })}
      ></div>
      {/* Sidebar container with conditional styling for responsiveness. */}
      <div
        className={`max-[950px]:z-50 max-[950px]:fixed max-[950px]:inset-x-0 max-[950px]:bottom-0 max-[950px]:max-h-[90dvh] max-[950px]:overflow-y-auto max-[950px]:overscroll-contain max-[950px]:pb-[env(safe-area-inset-bottom)] bg-white
          max-[950px]:w-full  max-[950px]:bg-line max-[950px]:rounded-t-2xl min-[950px]:h-full`}
      >
        <div
          className=" max-[950px]:rounded-2xl max-[950px]:mx-[20px] flex flex-col gap-4
        max-[950px]:px-6 max-[950px]:pb-6 max-[950px]:my-[34px] bg-white min-[950px]:h-full min-[950px]:overflow-y-auto no-scrollbar"
        >
          {/* Header section of the sidebar, displaying title and a close button. */}
          <header
            className="py-6 w-full border-b border-gray-200 font-nunito-sans  font-semibold text-xl flex items-center gap-2.5
           justify-between"
          >
            <h1>{accountSidebar?.title}</h1>

            <X
              className=" cursor-pointer text-2xl"
              onClick={() => setAccountSidebar({ isOpen: false })}
            />
          </header>

          {/* Update Profile */}
          {isProfile && (
            <section className=" flex flex-col gap-3.5">
              <Input
                text="Your Name"
                htmlFor="name"
                placeholder="Your Name"
                value={userProfile?.name ?? ""}
                setValue={(value) => {
                  setUserProfile((pre) => ({ ...pre, name: value ?? "" }));
                }}
              />
              <div className="flex flex-col gap-2">
                <span className="text-ink font-nunito-sans text-sm font-medium">Email address</span>
                <p
                  className="border border-line bg-surface-soft rounded-xl px-3.5 py-2.5 text-muted font-nunito-sans text-base"
                  aria-label="Email address (cannot be changed)"
                >
                  {userProfile?.email}
                </p>
                <span className="text-xs text-muted">
                  Your email can&apos;t be changed. Contact support if you need help.
                </span>
              </div>

              {userData?.loginWith === "PASSWORD" ? (
                <>
                  <PasswordInput
                    label="Current Password"
                    value={currentPassword}
                    onChange={setCurrentPassword}
                    placeholder="Current Password"
                  />
                  <PasswordInput
                    label="New Password"
                    value={updatePass}
                    onChange={setUpdatePass}
                    placeholder="New Password"
                  />
                  {updatePass && !isStrongPassword(updatePass) && (
                    <p className="text-sm text-danger -mt-2" role="alert">
                      At least 8 characters, with a number and a special character (!@#$%^&amp;*).
                    </p>
                  )}
                </>
              ) : (
                <p className="text-sm text-muted font-nunito-sans">
                  You sign in with {userData?.loginWith === "GITHUB" ? "GitHub" : "Google"}, so
                  there&apos;s no password to change here.
                </p>
              )}
            </section>
          )}

          {/* Setting update */}
          {isSettings && (
            <section className=" flex flex-col gap-3.5">
              {/* Translation Language */}
              <SelectField
                label="Choose translation language"
                value={userProfile.translationLanguage}
                options={surveyData[5]?.options}
                onChange={(translationLanguage) =>
                  setUserProfile((p) => ({ ...p!, translationLanguage }))
                }
              />
              {!userData?.isGuest && (
                <>
                  {/* Language Level */}
                  <SelectField
                    label="Change your target language level"
                    value={userProfile.languageLevel}
                    options={surveyData[0]?.options}
                    onChange={(languageLevel) => setUserProfile((p) => ({ ...p!, languageLevel }))}
                  />
                  {/* Learning Style */}
                  <SelectField
                    label="Change your target learning style"
                    value={userProfile.learningStyle}
                    options={surveyData[3]?.options}
                    onChange={(learningStyle) => setUserProfile((p) => ({ ...p!, learningStyle }))}
                  />
                </>
              )}
            </section>
          )}

          {/* Voice Preferences */}
          {isVoice && (
            <section className="flex flex-col gap-4 min-[950px]:flex-1 min-[950px]:min-h-0 min-[950px]:overflow-y-auto pr-1">
              <NaturalVoiceSetting />
              {!canCustomizeVoice && (
                <button
                  type="button"
                  onClick={() => setSubscriptionModalOpen(true)}
                  aria-label="Unlock voice customization on Gold and Platinum"
                  className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-surface-soft text-ink text-xs font-semibold outline-none border-0 cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-warning" aria-hidden />
                    Available on Gold and Platinum
                  </span>
                  <span className="text-primary font-bold">Upgrade</span>
                </button>
              )}

              {/* Tutor Voice grouped by accent */}
              {(["US", "UK"] as const).map((accent) => {
                const group = voices.filter((v) => v.accent === accent);
                if (group.length === 0) return null;
                return (
                  <div key={accent} className="flex flex-col gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted">
                      {accent === "US" ? "American English (US)" : "British English (UK)"}
                    </span>
                    <div className="flex flex-col gap-1.5">
                      {group.map((v) => {
                        const selected = voicePrefs.tutorVoice === v.id;
                        return (
                          <div
                            key={v.id}
                            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl transition-colors ${
                              selected ? "bg-primary/10" : "bg-white hover:bg-surface-soft"
                            }`}
                          >
                            <button
                              type="button"
                              aria-label={`Select ${v.label} voice`}
                              aria-pressed={selected}
                              onClick={() => {
                                if (!canCustomizeVoice) {
                                  setSubscriptionModalOpen(true);
                                  return;
                                }
                                setVoicePrefs((p) => ({ ...p, tutorVoice: v.id }));
                              }}
                              className="flex-1 text-left flex items-center gap-2.5 outline-none border-0 bg-transparent cursor-pointer"
                            >
                              {!canCustomizeVoice && (
                                <Lock className="w-3.5 h-3.5 text-muted shrink-0" aria-hidden />
                              )}
                              <div className="flex flex-col">
                                <span
                                  className={`text-sm font-semibold ${selected ? "text-primary" : "text-ink"}`}
                                >
                                  {v.label} · {v.gender === "female" ? "Female" : "Male"}
                                </span>
                                <span className="text-xs text-muted">{v.description}</span>
                              </div>
                            </button>
                            <button
                              type="button"
                              aria-label={`Preview ${v.label} voice`}
                              onClick={() => void handlePreviewVoice(v.id)}
                              className="w-8 h-8 rounded-full bg-white border border-line text-ink flex items-center justify-center outline-none cursor-pointer shrink-0"
                            >
                              {previewingId === v.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden />
                              ) : (
                                <Play className="w-3.5 h-3.5" aria-hidden />
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* Speed selector */}
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium text-ink">Playback speed</span>
                <div className="flex items-center gap-2 flex-wrap">
                  {VOICE_SPEEDS.map((s) => {
                    const active = voicePrefs.speed === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        aria-label={`Playback speed ${s}x`}
                        aria-pressed={active}
                        onClick={() => {
                          if (!canCustomizeVoice) {
                            setSubscriptionModalOpen(true);
                            return;
                          }
                          setVoicePrefs((p) => ({ ...p, speed: s }));
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold outline-none border-0 cursor-pointer flex items-center gap-1 ${
                          active ? "bg-primary text-white" : "bg-surface-soft text-ink"
                        }`}
                      >
                        {!canCustomizeVoice && <Lock className="w-3 h-3" aria-hidden />}
                        {s}x
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Character voices toggle */}
              <button
                type="button"
                role="switch"
                aria-checked={voicePrefs.characterVoices}
                aria-label="Characters use their own voices"
                onClick={() => {
                  if (!canCustomizeVoice) {
                    setSubscriptionModalOpen(true);
                    return;
                  }
                  setVoicePrefs((p) => ({ ...p, characterVoices: !p.characterVoices }));
                }}
                className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl bg-surface-soft text-left outline-none border-0 cursor-pointer"
              >
                <span className="flex items-center gap-2 text-sm font-medium text-ink">
                  {!canCustomizeVoice && <Lock className="w-3.5 h-3.5 text-muted" aria-hidden />}
                  Characters use their own voices
                </span>
                <span
                  className={`w-10 h-6 rounded-full p-1 transition-colors flex items-center ${
                    voicePrefs.characterVoices
                      ? "bg-primary justify-end"
                      : "bg-slate-300 justify-start"
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-white block" />
                </span>
              </button>
            </section>
          )}

          {/* Contact us */}
          {isSupport && (
            <form className=" flex flex-col gap-3.5">
              <input
                className=" outline-none border border-[#E5E7EB] rounded-xl px-3.5 font-nunito-sans text-base
                text-ink py-2.5"
                type="text"
                placeholder="Subject"
                value={addSupport.subTitle}
                onChange={(e) => setAddSupport((pre) => ({ ...pre, subTitle: e.target.value }))}
              />

              <textarea
                className=" outline-none border border-[#E5E7EB] rounded-xl px-3.5 font-nunito-sans text-base
                text-ink py-2.5"
                name=""
                id=""
                rows={3}
                placeholder="Type here..."
                value={addSupport.subDescription}
                onChange={(e) =>
                  setAddSupport((pre) => ({
                    ...pre,
                    subDescription: e.target.value,
                  }))
                }
              ></textarea>
            </form>
          )}
          <button
            onClick={handleProfileAndSupport}
            type="button"
            className={`${
              hasChanges
                ? "cursor-pointer bg-primary-strong text-white"
                : " bg-[#eeeeee] cursor-not-allowed text-[#bbbbbb]"
            } py-4 text-base font-medium rounded-2xl max-[950px]:mt-5 min-[950px]:mt-auto min-[950px]:mb-4 shrink-0`}
          >
            Save
          </button>
        </div>
      </div>
    </>
  );
}

export default ProfileSidebar;
