import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { useStore } from "@/app/store/store";
import useAuthentication from "@/app/hooks/useAuth";
import Input from "@/app/UIKIT/Input";
import { User } from "@/app/interface/interface";
import PasswordInput from "@/app/UIKIT/PasswordInput";
import { surveyData } from "@/app/(auth)/survey/data/surveyData";
import SelectField from "@/app/UIKIT/SelectField";
import usePostAPIRequest from "@/app/hooks/usePostAPIRequest";
import { GET_USER_INFORMATION } from "@/app/queryKeys/allQueryKeys";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { ERROR_MESSAGES } from "@/app/constants/messages";
import { isStrongPassword } from "@/app/utils/validation";

function ProfileSidebar() {
  // Access utility sidebar state and setter from the global store.
  const { accountSidebar, setAccountSidebar, setUser } = useStore();
  // Access user data from authentication hook.
  const { userData } = useAuthentication();
  const [userProfile, setUserProfile] = useState<User>(() => userData as User);
  const [updatePass, setUpdatePass] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [addSupport, setAddSupport] = useState({
    subTitle: "",
    subDescription: "",
  });

  const queryClient = useQueryClient();

  // Hook for making POST API requests with loading states and error handling
  const { mutateAsync: mutatePost } = usePostAPIRequest();

  useEffect(() => {
    if (userData) setUserProfile(userData);
  }, [userData]);

  const isProfile = accountSidebar?.title === "Profile";
  const isSettings = accountSidebar?.title === "Settings";
  const isSupport = accountSidebar?.title === "Support";

  const hasChanges = useMemo(() => {
    if (!userProfile || !userData) return false;

    if (isProfile) {
      return (
        userProfile.name !== userData.name || Boolean(updatePass)
      );
    }

    if (isSettings) {
      return (
        userProfile.translationLanguage !== userData.translationLanguage ||
        userProfile.languageLevel !== userData.languageLevel ||
        userProfile.learningStyle !== userData.learningStyle
      );
    }
    if (isSupport) {
      return addSupport.subDescription && addSupport.subTitle;
    }

    return false;
  }, [
    userProfile,
    userData,
    updatePass,
    isProfile,
    isSettings,
    isSupport,
    addSupport.subDescription,
    addSupport.subTitle,
  ]);

  if (!accountSidebar?.isOpen || !userProfile) return null;

  const handleProfileAndSupport = async () => {
    if (!hasChanges) return;

    if (isSupport) {
      const path = "/api/addSupport";
      await mutatePost({ path, data: addSupport });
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
        className="max-[950px]:absolute max-[950px]:h-full max-[950px]:bg-ink max-[950px]:left-0 max-[950px]:top-0 
    max-[950px]:opacity-55 max-[950px]:w-full"
        onClick={() => setAccountSidebar({ isOpen: false })}
      ></div>
      {/* Sidebar container with conditional styling for responsiveness. */}
      <div
        className={`max-[950px]:z-50 max-[950px]:absolute max-[950px]:bottom-0 max-[950px]:left-0 bg-white
          max-[950px]:w-full  max-[950px]:bg-line max-[950px]:rounded-t-2xl `}
      >
        <div
          className=" max-[950px]:rounded-2xl max-[950px]:mx-[20px] flex flex-col gap-4
        max-[950px]:px-6 max-[950px]:pb-6 max-[950px]:my-[34px] bg-white"
        >
          {/* Header section of the sidebar, displaying title and a close button. */}
          <header
            className="py-6 w-full border-b border-gray-200 font-nunito-sans  font-semibold text-xl flex items-center gap-2.5
           justify-between"
          >
            <h1>{accountSidebar?.title}</h1>

            <X
              className=" cursor-pointer text-2xl max-[950px]:hidden"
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
                <span className="text-xs text-muted">Your email can&apos;t be changed. Contact support if you need help.</span>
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
                  You sign in with {userData?.loginWith === "GITHUB" ? "GitHub" : "Google"}, so there&apos;s no password to change here.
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
              {/* Language Level */}
              <SelectField
                label="Change your target language level"
                value={userProfile.languageLevel}
                options={surveyData[0]?.options}
                onChange={(languageLevel) =>
                  setUserProfile((p) => ({ ...p!, languageLevel }))
                }
              />
              {/* Learning Style */}
              <SelectField
                label="Change your target learning style"
                value={userProfile.learningStyle}
                options={surveyData[3]?.options}
                onChange={(learningStyle) =>
                  setUserProfile((p) => ({ ...p!, learningStyle }))
                }
              />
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
                onChange={(e) =>
                  setAddSupport((pre) => ({ ...pre, subTitle: e.target.value }))
                }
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
            } py-4 text-base font-medium rounded-2xl mt-5
             min-[950px]:w-[90%]  min-[950px]:left-[50%]  min-[950px]:translate-x-[-50%]  min-[950px]:absolute  min-[950px]:bottom-4`}
          >
            Save
          </button>
        </div>
      </div>
    </>
  );
}

export default ProfileSidebar;
