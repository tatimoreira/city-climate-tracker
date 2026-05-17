import { signIn } from "@/auth";
import { redirect } from "next/navigation";
import { auth } from "@/auth";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; callbackUrl?: string }>;
}) {
  const session = await auth();
  if (session) redirect("/admin");

  const { error, callbackUrl } = await searchParams;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white border border-gray-200 rounded-lg p-8 w-full max-w-sm shadow-sm">
        <div className="mb-6">
          <h1 className="text-xl font-bold text-gray-900">Admin Sign In</h1>
          <p className="text-sm text-gray-500 mt-1">City Climate Action Tracker</p>
        </div>

        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 rounded p-3 text-sm text-red-700">
            Invalid username or password.
          </div>
        )}

        <form
          action={async (formData) => {
            "use server";
            await signIn("credentials", {
              username: formData.get("username"),
              password: formData.get("password"),
              redirectTo: callbackUrl ?? "/admin",
            });
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
            <input
              name="username"
              required
              autoComplete="username"
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>
          <button
            type="submit"
            className="w-full bg-green-600 text-white py-2 rounded text-sm font-medium hover:bg-green-700"
          >
            Sign In
          </button>
        </form>

        <p className="mt-4 text-center">
          <a href="/" className="text-sm text-gray-400 hover:text-gray-600">← Public dashboard</a>
        </p>
      </div>
    </div>
  );
}
