import { useState } from "react";
import { Link } from "wouter";
import { useSearch } from "wouter/use-browser-location";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authPageLink, returnPathFromSearch } from "@/lib/safeRedirect";
import { api } from "@/lib/api";
import { localizedApiError } from "@/lib/localizedApiError";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function ForgotPassword() {
  const nextPath = returnPathFromSearch(useSearch());
  const { t, i18n } = useTranslation();
  const tr = (key: string, fallback: string) =>
    t(key, { defaultValue: fallback });
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const authHeadingClass = "auth-title text-white";
  const authSubtitleClass = "text-sm font-light leading-relaxed text-white/75";

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError("");
    setStatus("");
    setLoading(true);
    try {
      await api.post("/auth/forgot-password", {
        email,
        next: nextPath.split(/[?#]/, 1)[0],
        language: i18n.resolvedLanguage?.split("-")[0] || "en",
      });
      setStatus(
        tr(
          "auth.forgot.request_sent",
          "If this address matches an account, a reset email may follow. Try again later if it does not arrive."
        )
      );
      setEmail("");
    } catch (err: any) {
      setError(
        localizedApiError(
          err,
          t,
          tr("auth.forgot.request_error", "Unable to submit request.")
        )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <section className="min-h-[72vh] bg-slate-950 px-6 pt-20 pb-10 md:pt-24 md:pb-12 flex items-center justify-center">
        <div className="content-panel auth-panel w-full max-w-md mx-auto  p-8 text-white md:p-10">
          <div className="space-y-2 text-center">
            <h1 className={authHeadingClass}>
              {tr("auth.forgot.title", "Reset Password")}
            </h1>
            <p className={authSubtitleClass}>
              {tr(
                "auth.forgot.subtitle",
                "Enter your account email and we will send reset instructions."
              )}
            </p>
          </div>

          <form className="mt-8 space-y-6" onSubmit={onSubmit}>
            <div className="space-y-2">
              <Label
                htmlFor="ForgotPasswordPage-email"
                className="text-[10px] uppercase tracking-widest font-black text-white/70"
              >
                {tr("auth.email", "Email")}
              </Label>
              <Input
                id="ForgotPasswordPage-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                className="h-12 rounded-xl border-white/20 bg-white/[0.05] text-white"
              />
            </div>

            {status ? (
              <p role="status" className="text-green-400 text-sm">
                {status}
              </p>
            ) : null}
            {error ? (
              <p role="alert" className="text-red-400 text-sm">
                {error}
              </p>
            ) : null}

            <Button
              type="submit"
              disabled={loading}
              className="h-12 w-full rounded-full bg-zim-gold text-[11px] font-black uppercase tracking-widest text-zim-black hover:bg-white"
            >
              {loading
                ? tr("auth.forgot.submitting", "Submitting...")
                : tr("auth.forgot.send_reset_link", "Send Reset Link")}
            </Button>
          </form>

          <div className="mt-6 border-t border-white/10 pt-4 text-center text-sm text-white/75">
            <Link
              href={authPageLink("/login", nextPath)}
              className="inline-flex items-center text-xs uppercase tracking-widest font-bold text-white/70 hover:text-zim-gold"
            >
              <ArrowLeft className="h-3.5 w-3.5 mr-2" />
              {tr("auth.forgot.back_to_login", "Back to Login")}
            </Link>
          </div>
        </div>
      </section>
    </Layout>
  );
}
