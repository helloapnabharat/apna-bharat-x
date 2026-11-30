
"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Post = {
  id: string | number;
  name: string;
  username: string;
  content: string;
  avatar: string;
  time: string;
  mediaUrl?: string;
  mediaType?: "image" | "video";
  captionUrl?: string;
};

const navigation = [
  ["🏠", "Home"],
  ["🔍", "Explore"],
  ["🔔", "Notifications"],
  ["✉️", "Messages"],
  ["👥", "Communities"],
  ["🎬", "Videos"],
  ["🔖", "Bookmarks"],
  ["👤", "Profile"],
];

const trends = [
  ["1 · India", "#ApnaBharat"],
  ["2 · Trending", "#DigitalIndia"],
  ["3 · Sports", "#IndianCricket"],
  ["4 · Technology", "#ArtificialIntelligence"],
  ["5 · Education", "#NewIndia"],
];

const suggestions = [
  ["🇮🇳", "Bharat Updates", "@bharatupdates"],
  ["🎓", "Education India", "@educationindia"],
  ["🚀", "Tech Bharat", "@techbharat"],
];

const initialPosts: Post[] = [
  {
    id: 1,
    name: "Apna Bharat",
    username: "@apnabharat",
    content:
      "स्वागत है भारत के अपने सोशल मीडिया प्लेटफॉर्म पर! 🇮🇳\nयहां हर भारतीय की आवाज महत्वपूर्ण है।\nOne Nation. One Platform. Every Voice.",
    avatar: "🇮🇳",
    time: "2h",
  },
  {
    id: 2,
    name: "Education India",
    username: "@educationindia",
    content:
      "भारत के युवाओं के लिए एक संदेश:\nसीखते रहिए, आगे बढ़ते रहिए और अपने सपनों को पूरा कीजिए। 🚀",
    avatar: "🎓",
    time: "4h",
  },
];

export default function Home() {
  const supabase = useMemo(() => createClient(), []);

  const [postText, setPostText] = useState("");
  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [message, setMessage] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [selectedCaption, setSelectedCaption] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const captionInputRef = useRef<HTMLInputElement>(null);

  // Load posts from Supabase
  useEffect(() => {
    let active = true;

    async function loadPosts() {
      const { data, error } = await supabase
        .from("posts")
        .select(
          "id, user_id, content, media_url, caption_url, created_at"
        )
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Posts loading error:", error.message);
        return;
      }

      const loadedPosts: Post[] = await Promise.all(
        (data ?? []).map(async (item) => {
          let signedMediaUrl: string | undefined;
          let signedCaptionUrl: string | undefined;
          let mediaType: "image" | "video" | undefined;

          if (item.media_url) {
            const { data: mediaData } = await supabase.storage
              .from("post-media")
              .createSignedUrl(item.media_url, 3600);

            signedMediaUrl = mediaData?.signedUrl;

            mediaType = /\.(mp4|webm)$/i.test(item.media_url)
              ? "video"
              : "image";
          }

          if (item.caption_url) {
            const { data: captionData } = await supabase.storage
              .from("post-captions")
              .createSignedUrl(item.caption_url, 3600);

            signedCaptionUrl = captionData?.signedUrl;
          }

          return {
            id: item.id,
            name: "Apna Bharat User",
            username: "@member",
            content: item.content || "",
            avatar: "👤",
            time: new Date(item.created_at).toLocaleString("en-IN"),
            mediaUrl: signedMediaUrl,
            mediaType,
            captionUrl: signedCaptionUrl,
          };
        })
      );

      if (active) {
        setPosts([...loadedPosts, ...initialPosts]);
      }
    }

    void loadPosts();

    return () => {
      active = false;
    };
  }, [supabase]);

  function focusComposer() {
    textareaRef.current?.focus();
  }

  // Select photo or video
  function handleMediaChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "video/mp4",
      "video/webm",
    ];

    if (!allowedTypes.includes(file.type)) {
      setMessage("केवल JPG, PNG, WEBP, MP4 और WEBM फाइल चुनें।");
      event.target.value = "";
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setMessage("फाइल का आकार 50 MB से कम होना चाहिए।");
      event.target.value = "";
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setSelectedCaption(null);
    setMessage("");
  }

  // Select video captions
  function handleCaptionChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".vtt")) {
      setMessage("केवल .vtt captions file चुनें।");
      event.target.value = "";
      return;
    }

    if (file.size > 1024 * 1024) {
      setMessage("Captions file 1 MB से छोटी होनी चाहिए।");
      event.target.value = "";
      return;
    }

    setSelectedCaption(file);
    setMessage("Captions file चुन ली गई है।");
  }

  // Remove selected media
  function removeSelectedMedia() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setPreviewUrl("");
    setSelectedFile(null);
    setSelectedCaption(null);

    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }

    if (videoInputRef.current) {
      videoInputRef.current.value = "";
    }

    if (captionInputRef.current) {
      captionInputRef.current.value = "";
    }
  }

  // Upload photo or video
  async function uploadPostMedia(userId: string): Promise<string | null> {
    if (!selectedFile) return null;

    const safeFileName = selectedFile.name.replace(
      /[^a-zA-Z0-9._-]/g,
      "_"
    );

    const uploadedPath = `${userId}/${Date.now()}-${safeFileName}`;

    const { error } = await supabase.storage
      .from("post-media")
      .upload(uploadedPath, selectedFile, {
        cacheControl: "3600",
        upsert: false,
        contentType: selectedFile.type,
      });

    if (error) {
      throw new Error(`Media upload failed: ${error.message}`);
    }

    return uploadedPath;
  }

  // Upload video captions
  async function uploadPostCaption(userId: string): Promise<string | null> {
    if (!selectedCaption) return null;

    const safeFileName = selectedCaption.name.replace(
      /[^a-zA-Z0-9._-]/g,
      "_"
    );

    const uploadedPath = `${userId}/${Date.now()}-${safeFileName}`;

    const { error } = await supabase.storage
      .from("post-captions")
      .upload(uploadedPath, selectedCaption, {
        cacheControl: "3600",
        upsert: false,
        contentType: "text/vtt",
      });

    if (error) {
      throw new Error(`Caption upload failed: ${error.message}`);
    }

    return uploadedPath;
  }

  // Save post in database
  async function savePost(
    userId: string,
    content: string,
    mediaPath: string | null,
    captionPath: string | null
  ) {
    const { data, error } = await supabase
      .from("posts")
      .insert({
        user_id: userId,
        content,
        media_url: mediaPath,
        caption_url: captionPath,
      })
      .select(
        "id, user_id, content, media_url, caption_url, created_at"
      )
      .single();

    if (error) {
      throw new Error(`Post save failed: ${error.message}`);
    }

    return data;
  }

  // Create signed URLs
  async function getPostMediaUrl(
    mediaPath: string | null,
    captionPath: string | null
  ) {
    let signedUrl: string | undefined;
    let captionUrl: string | undefined;
    let mediaType: "image" | "video" | undefined;

    if (mediaPath) {
      const { data, error } = await supabase.storage
        .from("post-media")
        .createSignedUrl(mediaPath, 3600);

      if (error) {
        console.error("Media URL error:", error.message);
      }

      signedUrl = data?.signedUrl;

      mediaType = selectedFile?.type.startsWith("video/")
        ? "video"
        : "image";
    }

    if (captionPath) {
      const { data, error } = await supabase.storage
        .from("post-captions")
        .createSignedUrl(captionPath, 3600);

      if (error) {
        console.error("Caption URL error:", error.message);
      }

      captionUrl = data?.signedUrl;
    }

    return { signedUrl, captionUrl, mediaType };
  }

  // Publish post
  async function handlePost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const content = postText.trim();

    if (!content && !selectedFile) {
      setMessage("पहले पोस्ट लिखें या फोटो/वीडियो चुनें।");
      return;
    }

    if (
      selectedCaption &&
      (!selectedFile || !selectedFile.type.startsWith("video/"))
    ) {
      setMessage("Captions केवल वीडियो के साथ जोड़े जा सकते हैं।");
      return;
    }

    setLoading(true);
    setMessage("");

    let mediaPath: string | null = null;
    let captionPath: string | null = null;

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setMessage("पोस्ट करने के लिए पहले Login करें।");
        return;
      }

      mediaPath = await uploadPostMedia(user.id);
      captionPath = await uploadPostCaption(user.id);

      const savedPost = await savePost(
        user.id,
        content,
        mediaPath,
        captionPath
      );

      const media = await getPostMediaUrl(mediaPath, captionPath);

      const newPost: Post = {
        id: savedPost.id,
        name: "Apna Bharat User",
        username: "@you",
        content: savedPost.content || "",
        avatar: "👤",
        time: "Just now",
        mediaUrl: media.signedUrl,
        mediaType: media.mediaType,
        captionUrl: media.captionUrl,
      };

      setPosts((currentPosts) => [newPost, ...currentPosts]);
      setPostText("");
      removeSelectedMedia();
      setMessage("आपकी पोस्ट सफलतापूर्वक प्रकाशित हो गई! 🇮🇳");
    } catch (error) {
      console.error("Post error:", error);

      // Clean up uploaded files if publishing fails
      if (mediaPath) {
        await supabase.storage.from("post-media").remove([mediaPath]);
      }

      if (captionPath) {
        await supabase.storage.from("post-captions").remove([captionPath]);
      }

      setMessage(
        error instanceof Error
          ? error.message
          : "पोस्ट करने में समस्या आई। दोबारा कोशिश करें।"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#080d18] text-white">
      <div className="mx-auto grid min-h-screen max-w-350 grid-cols-1 lg:grid-cols-[245px_minmax(400px,650px)_300px]">

        {/* LEFT SIDEBAR */}
        <aside className="block border-b border-white/10 px-4 py-4 lg:border-b-0 lg:border-r lg:px-5 lg:py-7">
          <h1 className="text-2xl font-black tracking-tight">
            APNA <span className="text-orange-400">BHARAT</span>
            <span className="text-blue-400"> X</span>
          </h1>

          <p className="mt-2 text-xs text-gray-500">
            India&apos;s Own Social Network
          </p>

        <nav className="mt-5 grid grid-cols-2 gap-2 lg:mt-10 lg:block lg:space-y-3">
            {navigation.map(([icon, name]) =>
              name === "Profile" ? (
                <Link
                  key={name}
                  href="/profile"
                  className="flex items-center gap-4 rounded-xl px-4 py-3 text-gray-300 transition hover:bg-white/10 hover:text-white"
                >
                  <span className="text-xl">{icon}</span>
                  <span className="font-medium">{name}</span>
                </Link>
              ) : (
                <button
                  key={name}
                  type="button"
                  onClick={name === "Home" ? focusComposer : undefined}
                  className="flex w-full items-center gap-4 rounded-xl px-4 py-3 text-left text-gray-300 transition hover:bg-white/10 hover:text-white"
                >
                  <span className="text-xl">{icon}</span>
                  <span className="font-medium">{name}</span>
                </button>
              )
            )}
          </nav>

          <button
            type="button"
            onClick={focusComposer}
            className="mt-8 w-full rounded-full bg-orange-500 py-3 font-bold text-white hover:bg-orange-600"
          >
            + Create Post
          </button>

          <div className="mt-16 rounded-2xl border border-white/10 bg-white/5 p-4">
            <p className="font-bold">APNA BHARAT X</p>
            <p className="mt-2 text-xs text-gray-400">
              One Nation. One Platform. Every Voice.
            </p>
          </div>
        </aside>

        {/* MAIN FEED */}
        <section className="min-h-screen border-r border-white/10">
          <header className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-[#080d18]/95 p-5 backdrop-blur">
            <div>
              <h2 className="text-xl font-bold">Home</h2>
              <p className="text-xs text-gray-500">
                Your world, your voice.
              </p>
            </div>
            <span className="text-2xl">🇮🇳</span>
          </header>

          <div className="grid grid-cols-2 border-b border-white/10 text-center">
            <button
              type="button"
              className="border-b-2 border-orange-500 p-4 font-bold"
            >
              For You
            </button>
            <button
              type="button"
              className="p-4 text-gray-500 hover:text-white"
            >
              Following
            </button>
          </div>

          {/* POST COMPOSER */}
          <form
            onSubmit={handlePost}
            className="border-b border-white/10 p-5"
          >
            <div className="flex gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-orange-500 to-blue-500 text-xl">
                👤
              </div>

              <div className="min-w-0 flex-1">
                <textarea
                  ref={textareaRef}
                  value={postText}
                  onChange={(event) => {
                    setPostText(event.target.value);
                    setMessage("");
                  }}
                  maxLength={1000}
                  placeholder="What's happening in Bharat?"
                  className="min-h-24 w-full resize-none bg-transparent p-2 text-lg outline-none placeholder:text-gray-500"
                />

                {/* Hidden photo input */}
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleMediaChange}
                />

                {/* Hidden video input */}
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/mp4,video/webm"
                  className="hidden"
                  onChange={handleMediaChange}
                />

                {/* Hidden captions input */}
                <input
                  ref={captionInputRef}
                  type="file"
                  accept=".vtt,text/vtt"
                  className="hidden"
                  onChange={handleCaptionChange}
                />

                {/* Media preview */}
                {selectedFile && previewUrl && (
                  <div className="relative mt-3 overflow-hidden rounded-xl border border-white/10">
                    {selectedFile.type.startsWith("video/") ? (
                      <video
                        src={previewUrl}
                        controls
                        playsInline
                        className="max-h-80 w-full bg-black object-contain"
                      />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={previewUrl}
                        alt="Selected post media preview"
                        className="max-h-80 w-full object-contain"
                      />
                    )}

                    <button
                      type="button"
                      onClick={removeSelectedMedia}
                      className="absolute right-2 top-2 rounded-full bg-black/80 px-3 py-1 text-sm text-white"
                    >
                      ✕ Remove
                    </button>
                  </div>
                )}

                {selectedCaption && (
                  <p className="mt-2 text-xs text-green-400">
                    CC selected: {selectedCaption.name}
                  </p>
                )}

                <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-4">
                  <div className="flex gap-4 text-lg text-blue-400">
                    <button
                      type="button"
                      title="Upload photo"
                      onClick={() => imageInputRef.current?.click()}
                    >
                      📷
                    </button>

                    <button
                      type="button"
                      title="Upload video"
                      onClick={() => videoInputRef.current?.click()}
                    >
                      🎬
                    </button>

                    <button
                      type="button"
                      title="Upload video captions"
                      onClick={() => captionInputRef.current?.click()}
                      disabled={
                        !selectedFile ||
                        !selectedFile.type.startsWith("video/")
                      }
                      className="text-xl disabled:opacity-40"
                    >
                      CC
                    </button>

                    <span title="Poll">📊</span>
                    <span title="Emoji">😊</span>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || (!postText.trim() && !selectedFile)}
                    className="rounded-full bg-orange-500 px-6 py-2 font-bold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loading ? "Uploading..." : "Post"}
                  </button>
                </div>

                {message && (
                  <p className="mt-3 text-sm text-blue-300">{message}</p>
                )}

                <p className="mt-2 text-right text-xs text-gray-500">
                  {postText.length}/1000
                  {selectedFile ? ` · ${selectedFile.name}` : ""}
                </p>
              </div>
            </div>
          </form>

          {/* POSTS FEED */}
          {posts.map((post) => (
            <article
              key={post.id}
              className="border-b border-white/10 p-5 transition hover:bg-white/2"
            >
              <div className="flex gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-blue-900 to-blue-500 text-xl">
                  {post.avatar}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold">{post.name}</span>

                    {post.id === 1 && (
                      <span className="text-blue-400">✓</span>
                    )}

                    <span className="text-sm text-gray-500">
                      {post.username} · {post.time}
                    </span>
                  </div>

                  {post.content && (
                    <p className="mt-3 whitespace-pre-wrap leading-7 text-gray-200">
                      {post.content}
                    </p>
                  )}

                  {post.mediaUrl && post.mediaType === "image" && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={post.mediaUrl}
                      alt="Post media"
                      className="mt-3 max-h-125 w-full rounded-xl border border-white/10 object-contain"
                    />
                  )}

                  {post.mediaUrl && post.mediaType === "video" && (
                    <video
                      src={post.mediaUrl}
                      controls
                      playsInline
                      className="mt-3 max-h-125 w-full rounded-xl border border-white/10 bg-black"
                    >
                      {post.captionUrl && (
                        <track
                          kind="captions"
                          src={post.captionUrl}
                          srcLang="hi"
                          label="Captions"
                          default
                        />
                      )}
                    </video>
                  )}

                  <div className="mt-5 flex justify-between text-sm text-gray-500">
                    <button type="button">💬</button>
                    <button type="button">🔁</button>
                    <button type="button">❤️</button>
                    <button type="button">📊</button>
                    <button type="button">🔖</button>
                  </div>
                </div>
              </div>
            </article>
          ))}

          <footer className="p-6 text-center text-xs text-gray-600">
            © 2026 APNA BHARAT X. Made for India 🇮🇳
          </footer>
        </section>

        {/* RIGHT SIDEBAR */}
        <aside className="hidden space-y-6 p-5 lg:block">
          <div className="rounded-full border border-white/10 bg-white/5 px-5 py-3 text-sm text-gray-500">
            🔍 Search APNA BHARAT X
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/3 p-5">
            <h3 className="text-lg font-bold">What&apos;s Happening?</h3>

            {trends.map(([number, tag]) => (
              <div key={tag} className="mt-5">
                <p className="text-xs text-gray-500">{number}</p>
                <p className="mt-1 font-bold text-blue-400">{tag}</p>
              </div>
            ))}

            <button
              type="button"
              className="mt-5 text-sm text-orange-400"
            >
              Show more
            </button>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/3 p-5">
            <h3 className="text-lg font-bold">Who to Follow</h3>

            {suggestions.map(([icon, name, username]) => (
              <div key={username} className="mt-5 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10">
                  {icon}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{name}</p>
                  <p className="text-xs text-gray-500">{username}</p>
                </div>

                <button
                  type="button"
                  className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-black"
                >
                  Follow
                </button>
              </div>
            ))}
          </div>

          <p className="text-xs leading-6 text-gray-600">
            About · Privacy · Terms · Help · © 2026 APNA BHARAT X
          </p>
        </aside>
      </div>
    </main>
  );
}
