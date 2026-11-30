
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export const instant = false;
export default async function AdminPage() {
  // Render this page at request time

  const supabase = await createClient();

  // 1. Verify logged-in user
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  // 2. Verify admin role
  const { data: roleData, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleError || roleData?.role !== "admin") {
    redirect("/");
  }

  // 3. Fetch registered users
  const {
    data: profiles,
    error: profilesError,
  } = await supabase
    .from("profiles")
    .select(
      "id, display_name, username, account_status, suspended_at, suspension_reason, created_at"
    )
    .order("created_at", { ascending: false });

  const users = profiles || [];

  const totalUsers = users.length;

  const activeUsers = users.filter((item) => {
    const status =
      item.account_status ||
      (item.suspended_at ? "suspended" : "active");

    return status === "active";
  }).length;

  const suspendedUsers = users.filter((item) => {
    const status =
      item.account_status ||
      (item.suspended_at ? "suspended" : "active");

    return status === "suspended";
  }).length;

  const sections = [
    {
      icon: "📝",
      title: "Posts Management",
      description: "Review and manage platform posts.",
      href: "#posts",
    },
    {
      icon: "🚩",
      title: "Reports Management",
      description: "Review user reports.",
      href: "#reports",
    },
    {
      icon: "🛡️",
      title: "Security Center",
      description: "Admin security controls.",
      href: "#security",
    },
  ];

  return (
    <main className="min-h-screen bg-[#080d19] p-5 text-white">
      <div className="mx-auto max-w-7xl">

        {/* HEADER */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-800 pb-6">
          <div>
            <h1 className="text-3xl font-extrabold">
              APNA <span className="text-orange-500">BHARAT</span> X
            </h1>

            <p className="mt-2 text-gray-400">
              Official Administration Panel
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded-full bg-green-900 px-4 py-2 text-sm font-bold text-green-300">
              ✓ ADMIN VERIFIED
            </span>

            <Link
              href="/"
              className="rounded-full bg-orange-500 px-5 py-2 font-bold hover:bg-orange-600"
            >
              Home
            </Link>
          </div>
        </header>

        {/* WELCOME */}
        <section className="mt-8">
          <h2 className="text-2xl font-bold">
            Welcome, Administrator 🇮🇳
          </h2>

          <p className="mt-2 text-gray-400">
            Manage your APNA BHARAT X platform from one place.
          </p>

          <p className="mt-3 text-sm text-gray-500">
            Logged in as: {user.email || "Admin"}
          </p>
        </section>

        {/* STATISTICS */}
        <section className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

          <div className="rounded-2xl border border-gray-800 bg-[#111827] p-6">
            <p className="text-3xl">👥</p>
            <p className="mt-3 text-3xl font-extrabold">
              {totalUsers}
            </p>
            <p className="mt-1 text-gray-400">
              Total Registered Users
            </p>
          </div>

          <div className="rounded-2xl border border-gray-800 bg-[#111827] p-6">
            <p className="text-3xl">✅</p>
            <p className="mt-3 text-3xl font-extrabold text-green-400">
              {activeUsers}
            </p>
            <p className="mt-1 text-gray-400">
              Active Users
            </p>
          </div>

          <div className="rounded-2xl border border-gray-800 bg-[#111827] p-6">
            <p className="text-3xl">🚫</p>
            <p className="mt-3 text-3xl font-extrabold text-red-400">
              {suspendedUsers}
            </p>
            <p className="mt-1 text-gray-400">
              Suspended Users
            </p>
          </div>

        </section>

        {/* USER MANAGEMENT */}
        <section className="mt-10" id="users">

          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-extrabold">
                👥 User Management
              </h2>

              <p className="mt-2 text-sm text-gray-400">
                Registered members of APNA BHARAT X
              </p>
            </div>

            <span className="rounded-full bg-blue-950 px-4 py-2 text-sm text-blue-300">
              {totalUsers} Users
            </span>
          </div>
{profilesError && (
            <div className="rounded-xl border border-red-700 bg-red-950 p-5 text-red-300">
              Unable to load users: {profilesError.message}
            </div>
          )} 
{!profilesError && users.length === 0 && (
            <div className="rounded-xl border border-gray-800 bg-[#111827] p-8 text-center">
              <p className="text-xl">No users found</p>

              <p className="mt-2 text-sm text-gray-400">
                Registered profiles will appear here.
              </p>
            </div>
         )}
{!profilesError && users.length > 0 && (
            <div className="overflow-x-auto rounded-2xl border border-gray-800 bg-[#111827]">
              <table className="w-full min-w-187.5 text-left">

                <thead className="border-b border-gray-800 bg-[#192234]">
                  <tr>
                    <th className="p-4">Member</th>
                    <th className="p-4">Username</th>
                    <th className="p-4">User ID</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Joined</th>
                  </tr>
                </thead>

                <tbody>
                  {users.map((profile) => {
                    const status =
                      profile.account_status ||
                      (profile.suspended_at ? "suspended" : "active");

                    let statusClass = "bg-gray-700 text-gray-300";

                    if (status === "active") {
                      statusClass = "bg-green-950 text-green-400";
                    } else if (status === "suspended") {
                      statusClass = "bg-red-950 text-red-400";
                    }

                   const joinedDate = profile.created_at
  ? profile.created_at.slice(0, 10)
  : "N/A";
                    return (
                      <tr
                        key={profile.id}
                        className="border-b border-gray-800 hover:bg-gray-800/40"
                      >
                        <td className="p-4 font-semibold">
                          {profile.display_name || "Unnamed User"}
                        </td>

                        <td className="p-4 text-gray-400">
                          @{profile.username || "no-username"}
                        </td>

                        <td className="p-4 text-xs text-gray-500">
                          {profile.id.slice(0, 8)}...
                        </td>

                        <td className="p-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-bold ${statusClass}`}
                          >
                            {status.toUpperCase()}
                          </span>
                        </td>

                        <td className="p-4 text-sm text-gray-400">
                          {joinedDate}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>

              </table>
            </div>
          )}
        </section>

        {/* OTHER ADMIN DEPARTMENTS */}
        <section className="mt-10">
          <h2 className="mb-5 text-2xl font-extrabold">
            Platform Departments
          </h2>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {sections.map((item) => (
              <a
                key={item.title}
                href={item.href}
                className="rounded-2xl border border-gray-800 bg-[#111827] p-6 transition hover:border-orange-500"
              >
                <p className="text-4xl">{item.icon}</p>

                <h3 className="mt-4 text-lg font-bold">
                  {item.title}
                </h3>

                <p className="mt-2 text-sm text-gray-400">
                  {item.description}
                </p>
              </a>
            ))}
          </div>
        </section>

        {/* SECURITY */}
        <section
          id="security"
          className="mt-10 rounded-2xl border border-gray-800 bg-[#111827] p-6"
        >
          <h2 className="text-xl font-bold">
            🛡️ Platform Security Center
          </h2>

          <p className="mt-3 text-gray-400">
            Administrator authentication is active.
          </p>

          <p className="mt-3 text-sm text-green-400">
            ✓ Admin role verified through Supabase.
          </p>

          <p className="mt-2 text-sm text-gray-500">
            Secure user access controls will be added in the next phase.
          </p>
        </section>

        {/* FOOTER */}
        <footer className="mt-10 border-t border-gray-800 py-6 text-center text-sm text-gray-500">
          © 2026 APNA BHARAT X. Made for India 🇮🇳
        </footer>

      </div>
    </main>
  );
}
