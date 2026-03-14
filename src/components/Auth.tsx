import { signInWithGoogle } from "../lib/firebase";
import { LogIn } from "lucide-react";

export function Auth() {
  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (error) {
      console.error("Failed to sign in", error);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50">
      <div className="w-full max-w-md space-y-8 rounded-2xl bg-white p-10 shadow-xl">
        <div className="text-center">
          <h2 className="mt-6 text-3xl font-extrabold text-zinc-900">
            Анализатор AJTBD
          </h2>
          <p className="mt-2 text-sm text-zinc-600">
            Войдите, чтобы строить графы Actionable Jobs To Be Done.
          </p>
        </div>
        <button
          onClick={handleSignIn}
          className="group relative flex w-full justify-center rounded-xl border border-transparent bg-indigo-600 px-4 py-3 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          <span className="absolute inset-y-0 left-0 flex items-center pl-3">
            <LogIn className="h-5 w-5 text-indigo-500 group-hover:text-indigo-400" aria-hidden="true" />
          </span>
          Войти через Google
        </button>
      </div>
    </div>
  );
}
