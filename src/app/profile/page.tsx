
"use client";

import { useEffect, useMemo, useState, type ChangeEvent, type SyntheticEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type ImageType = "avatar" | "cover";

export default function ProfilePage() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<ImageType | null>(null);
  const [editing, setEditing] = useState(false);

  const [userId, setUserId] = useState("");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [avatar, setAvatar] = useState("");
  const [cover, setCover] = useState("");
  const [location, setLocation] = useState("");
  const [website, setWebsite] = useState("");
  const [email, setEmail] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // LOAD PROFILE
  useEffect(() => {
    async function loadProfile() {
      try {
        const {
          data: authData,
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !authData.user) {
          router.replace("/login");
          return;
        }

        const user = authData.user;

        setUserId(user.id);
        setEmail(user.email || "");

        const {
          data: profile,
          error: profileError,
        } = await supabase
          .from("profiles")
          .select(
            "display_name, username, bio, avatar_url, cover_url, location, website"
          )
          .eq("id", user.id)
          .maybeSingle();

        if (profileError) {
          throw profileError;
        }

        setName(
          profile?.display_name ||
            user.user_metadata?.display_name ||
            ""
        );

        setUsername(profile?.username || "");
        setBio(profile?.bio || "Welcome to APNA BHARAT X!");
        setAvatar(profile?.avatar_url || "");
        setCover(profile?.cover_url || "");
        setLocation(profile?.location || "");
        setWebsite(profile?.website || "");
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your profile."
        );
      } finally {
        setLoading(false);
      }
    }

    void loadProfile().catch((err: unknown) => {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your profile."
      );
      setLoading(false);
    });
  }, [supabase, router]);

  // PROFILE PHOTO AND COVER PHOTO UPLOAD
  async function handleImageUpload(
    e: ChangeEvent<HTMLInputElement>,
    type: ImageType
  ) {
    const file = e.target.files?.[0];

    if (!file) return;

    setError("");
    setMessage("");

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Only JPG, PNG and WebP images are allowed.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be smaller than 5 MB.");
      e.target.value = "";
      return;
    }

    if (!userId) {
      setError("Please login again.");
      e.target.value = "";
      return;
    }

    setUploading(type);

    try {
      let extension = "webp";

      if (file.type === "image/jpeg") {
        extension = "jpg";
      } else if (file.type === "image/png") {
        extension = "png";
      }

      const filePath = `${userId}/${type}-${crypto.randomUUID()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("profile-media")
        .upload(filePath, file, {
          cacheControl: "3600",
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        throw uploadError;
      }

      const { data: publicData } = supabase.storage
        .from("profile-media")
        .getPublicUrl(filePath);

      const imageUrl = publicData.publicUrl;

      if (type === "avatar") {
        setAvatar(imageUrl);
      } else {
        setCover(imageUrl);
      }

      setMessage(
        `${type === "avatar" ? "Profile photo" : "Cover photo"} uploaded! Now click Save Profile.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Image upload failed."
      );
    } finally {
      setUploading(null);
      e.target.value = "";
    }
  }

  // SAVE PROFILE
  async function handleSave(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();

    setSaving(true);
    setError("");
    setMessage("");

    if (!name.trim()) {
      setError("Please enter your full name.");
      setSaving(false);
      return;
    }

    const cleanWebsite = website.trim();

    if (
      cleanWebsite &&
      !/^https?:\/\/.+/i.test(cleanWebsite)
    ) {
      setError("Website must start with https:// or http://");
      setSaving(false);
      return;
    }

    try {
      const { error: saveError } = await supabase
        .from("profiles")
        .upsert(
          {
            id: userId,
            display_name: name.trim(),
            username: username.trim().toLowerCase() || null,
            bio: bio.trim(),
            avatar_url: avatar || null,
            cover_url: cover || null,
            location: location.trim() || null,
            website: cleanWebsite || null,
          },
          { onConflict: "id" }
        );

      if (saveError) {
        throw saveError;
      }

      setMessage("Profile updated successfully!");
      setEditing(false);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save your profile."
      );
    } finally {
      setSaving(false);
    }
  }

  // LOGOUT
  async function handleLogout() {
    setError("");

    const { error: logoutError } = await supabase.auth.signOut();

    if (logoutError) {
      setError(logoutError.message);
      return;
    }

    router.replace("/login");
    router.refresh();
  }
  let saveButtonText = "Save Profile";

  if (uploading !== null) {
    saveButtonText = "Uploading Photo...";
  }

  if (saving) {
    saveButtonText = "Saving Profile...";
  }
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080d19] text-white">
        Loading Profile...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#080d19] p-5 text-white">
      <div className="mx-auto max-w-2xl">
        {/* HEADER */}
        <header className="flex items-center justify-between border-b border-gray-800 pb-5">
          <Link href="/" className="text-2xl font-extrabold">
            APNA <span className="text-orange-500">BHARAT</span> X
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="rounded-full bg-red-600 px-5 py-2 font-bold hover:bg-red-700"
          >
            Logout
          </button>
        </header>

        {/* MESSAGES */}
        {message && (
          <p className="mt-5 rounded-xl border border-green-700 bg-green-900/30 p-3 text-green-400">
            {message}
          </p>
        )}

        {error && (
          <p className="mt-5 wrap-break-word rounded-xl border border-red-700 bg-red-900/30 p-3 text-red-400">
            {error}
          </p>
        )}

        {/* PROFILE CARD */}
        <section className="mt-8 overflow-hidden rounded-2xl border border-gray-800 bg-[#111827]">
          {/* COVER PHOTO */}
          <div
            className="h-44 bg-linear-to-r from-orange-600 to-orange-400 bg-cover bg-center"
            style={
              cover
                ? { backgroundImage: `url("${cover}")` }
                : undefined
            }
          />

          <div className="p-6">
            {/* AVATAR */}
            <div className="-mt-16 mb-5 flex items-end">
              <div className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-[#111827] bg-gray-700 text-3xl font-bold">
                {avatar ? (
                  <Image
                    src={avatar}
                    alt="Profile photo"
                    width={96}
                    height={96}
                    unoptimized
                    className="h-full w-full object-cover"
                  />
                ) : (
                  name.charAt(0).toUpperCase() || "A"
                )}
              </div>
            </div>

            <h1 className="text-3xl font-extrabold">
              {name || "APNA BHARAT User"}
            </h1>

            <p className="mt-1 text-gray-400">
              {username ? `@${username}` : email}
            </p>

            <p className="mt-5 whitespace-pre-wrap text-gray-300">
              {bio}
            </p>

            {location && (
              <p className="mt-3 text-sm text-gray-400">
                📍 {location}
              </p>
            )}

            {website && (
              <a
                href={website}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-block break-all text-sm text-orange-400 hover:underline"
              >
                🌐 {website}
              </a>
            )}

            <p className="mt-5 text-sm text-gray-500">
              🇮🇳 Proud Member of APNA BHARAT X
            </p>

            {/* PROFILE STATS */}
            <div className="mt-7 grid grid-cols-3 gap-3 border-t border-gray-800 pt-6 text-center">
              <div>
                <p className="text-xl font-bold">0</p>
                <p className="text-sm text-gray-400">Posts</p>
              </div>

              <div>
                <p className="text-xl font-bold">0</p>
                <p className="text-sm text-gray-400">Followers</p>
              </div>

              <div>
                <p className="text-xl font-bold">0</p>
                <p className="text-sm text-gray-400">Following</p>
              </div>
            </div>

            {/* EDIT BUTTON */}
            <button
              type="button"
              onClick={() => {
                setEditing(!editing);
                setError("");
                setMessage("");
              }}
              className="mt-7 w-full rounded-xl bg-orange-500 px-5 py-3 font-bold hover:bg-orange-600"
            >
              {editing ? "Close Editor" : "✏️ Edit Profile"}
            </button>
          </div>
        </section>

        {/* EDIT PROFILE SECTION */}
        {editing && (
          <section className="mt-6 rounded-2xl border border-gray-800 bg-[#111827] p-6">
            <h2 className="mb-6 text-2xl font-bold">
              Edit Your Profile
            </h2>

            <form onSubmit={handleSave} className="space-y-5">
              {/* PROFILE PHOTO UPLOAD */}
              <div>
                <label
                  htmlFor="avatar-upload"
                  className="mb-3 block text-sm font-bold text-gray-300"
                >
                  📷 Profile Photo
                </label>

                {avatar && (
                  <Image
                    src={avatar}
                    alt="Profile photo preview"
                    width={96}
                    height={96}
                    unoptimized
                    className="mb-3 h-24 w-24 rounded-full border-2 border-orange-500 object-cover"
                  />
                )}

                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handleImageUpload(e, "avatar")}
                  disabled={uploading !== null}
                  className="block w-full text-sm text-gray-300 file:mr-4 file:rounded-lg file:border-0 file:bg-orange-500 file:px-4 file:py-2 file:font-bold file:text-white hover:file:bg-orange-600"
                />

                {uploading === "avatar" && (
                  <p className="mt-2 text-sm text-orange-400">
                    Uploading profile photo...
                  </p>
                )}
              </div>

              {/* COVER PHOTO UPLOAD */}
              <div>
                <label
                  htmlFor="cover-upload"
                  className="mb-3 block text-sm font-bold text-gray-300"
                >
                  🖼️ Cover Photo
                </label>

                {cover && (
                  <Image
                    src={cover}
                    alt="Cover photo preview"
                    width={640}
                    height={128}
                    unoptimized
                    className="mb-3 h-32 w-full rounded-xl object-cover"
                  />
                )}

                <input
                  id="cover-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handleImageUpload(e, "cover")}
                  disabled={uploading !== null}
                  className="block w-full text-sm text-gray-300 file:mr-4 file:rounded-lg file:border-0 file:bg-orange-500 file:px-4 file:py-2 file:font-bold file:text-white hover:file:bg-orange-600"
                />

                {uploading === "cover" && (
                  <p className="mt-2 text-sm text-orange-400">
                    Uploading cover photo...
                  </p>
                )}
              </div>

              <p className="text-xs text-gray-500">
                JPG, PNG or WebP. Maximum file size: 5 MB.
              </p>

              {/* FULL NAME */}
              <div>
                <label
                  htmlFor="profile-name"
                  className="mb-2 block text-sm text-gray-300"
                >
                  Full Name
                </label>

                <input
                  id="profile-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={60}
                  required
                  className="w-full rounded-xl border border-gray-700 bg-[#080d19] p-3 text-white outline-none focus:border-orange-500"
                  placeholder="Enter your full name"
                />
              </div>

              {/* USERNAME */}
              <div>
                <label
                  htmlFor="profile-username"
                  className="mb-2 block text-sm text-gray-300"
                >
                  Username
                </label>

                <input
                  id="profile-username"
                  value={username}
                  onChange={(e) =>
                    setUsername(e.target.value.replace(/\W/g, ""))
                  }
                  maxLength={30}
                  className="w-full rounded-xl border border-gray-700 bg-[#080d19] p-3 text-white outline-none focus:border-orange-500"
                  placeholder="Enter username"
                />

                <p className="mt-1 text-xs text-gray-500">
                  Only letters, numbers and underscore.
                </p>
              </div>

              {/* BIO */}
              <div>
                <label
                  htmlFor="profile-bio"
                  className="mb-2 block text-sm text-gray-300"
                >
                  Bio
                </label>

                <textarea
                  id="profile-bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={250}
                  rows={4}
                  className="w-full rounded-xl border border-gray-700 bg-[#080d19] p-3 text-white outline-none focus:border-orange-500"
                  placeholder="Write something about yourself"
                />
              </div>

              {/* LOCATION */}
              <div>
                <label
                  htmlFor="profile-location"
                  className="mb-2 block text-sm text-gray-300"
                >
                  Location
                </label>

                <input
                  id="profile-location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  maxLength={100}
                  className="w-full rounded-xl border border-gray-700 bg-[#080d19] p-3 text-white outline-none focus:border-orange-500"
                  placeholder="Your city or location"
                />
              </div>

              {/* WEBSITE */}
              <div>
                <label
                  htmlFor="profile-website"
                  className="mb-2 block text-sm text-gray-300"
                >
                  Website
                </label>

                <input
                  id="profile-website"
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  className="w-full rounded-xl border border-gray-700 bg-[#080d19] p-3 text-white outline-none focus:border-orange-500"
                  placeholder="https://yourwebsite.com"
                />
              </div>

              {/* SAVE BUTTON */}
              <button
                type="submit"
                disabled={saving || uploading !== null}
                className="w-full rounded-xl bg-orange-500 p-3 font-bold hover:bg-orange-600 disabled:opacity-50"
              >
 {saveButtonText}
              </button>

              {/* CANCEL */}
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setError("");
                  setMessage("");
                }}
                className="w-full rounded-xl border border-gray-700 p-3 font-semibold hover:bg-gray-800"
              >
                Cancel
              </button>
            </form>
          </section>
        )}

        <Link
          href="/"
          className="mt-6 inline-block rounded-xl bg-orange-500 px-6 py-3 font-bold hover:bg-orange-600"
        >
          ← Back to Home
        </Link>
      </div>
    </main>
  );
}
