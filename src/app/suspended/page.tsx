import { AlertTriangle } from "lucide-react";
import { siteStatus } from "@/config/siteStatus";

export default function SuspendedPage() {
  return (
    <main className="min-h-screen bg-brand-cream-50 flex items-center justify-center p-4">
      <div className="max-w-lg w-full text-center space-y-6 bg-white p-8 sm:p-10 rounded-3xl shadow-xl border border-brand-maroon-200">
        <div className="w-20 h-20 mx-auto rounded-full bg-brand-maroon-100 text-brand-maroon-700 flex items-center justify-center">
          <AlertTriangle className="w-10 h-10" aria-hidden="true" />
        </div>

        <div className="space-y-3">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold tracking-wider uppercase bg-brand-maroon-50 text-brand-maroon-700 border border-brand-maroon-200">
            Service Unavailable (503)
          </span>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-brand-maroon-950">
            {siteStatus.heading}
          </h1>
          <p className="text-sm sm:text-base text-brand-charcoal-700 leading-relaxed">
            {siteStatus.message}
          </p>
          <p className="text-xs sm:text-sm text-brand-charcoal-500 leading-relaxed">
            {siteStatus.subMessage}
          </p>
        </div>
      </div>
    </main>
  );
}
