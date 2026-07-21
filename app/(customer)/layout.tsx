import Link from "next/link";

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link href="/" className="text-lg font-semibold text-teal-800">
            Bungalow Bookings
          </Link>
          <nav className="flex gap-4 text-sm font-medium text-slate-600">
            <Link href="/" className="hover:text-teal-700">
              Bungalows
            </Link>
            <Link href="/calendar" className="hover:text-teal-700">
              Availability
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-400">
        Bungalow Bookings
      </footer>
    </div>
  );
}
