import Link from "next/link";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 p-6">
      <div className="bg-white shadow-xl rounded-2xl p-10 max-w-md w-full text-center space-y-6">
        <h1 className="text-3xl font-bold text-gray-800">
          YouTube Companion Dashboard
        </h1>

        <p className="text-gray-600">
          Sign in with your Google account to continue.
        </p>

        <Link
          href="/api/oauth/login"
          className="inline-block px-6 py-3 rounded-xl shadow bg-red-600 text-white hover:bg-red-700 transition-all duration-200 text-lg font-medium"
        >
          Sign in with Google
        </Link>
      </div>
    </div>
  );
}
