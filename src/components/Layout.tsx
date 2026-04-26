import { NavLink, Outlet } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  MapPin,
  Receipt,
  BarChart3,
  Plug,
} from "lucide-react";
import { cn } from "@/lib/utils";

const nav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/inventory", label: "Inventory", icon: Package },
  { to: "/locations", label: "Locations", icon: MapPin },
  { to: "/sales", label: "Sales", icon: Receipt },
  { to: "/reports", label: "Reports", icon: BarChart3 },
  { to: "/integrations", label: "Integrations / API", icon: Plug },
];

export default function Layout() {
  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white md:block">
        <div className="flex h-16 items-center gap-3 border-b border-slate-200 px-5">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-brand-600 font-bold text-white">
            C
          </div>
          <div>
            <div className="text-sm font-semibold leading-tight">
              Cellgenics
            </div>
            <div className="text-xs text-slate-500">Inventory & Sales</div>
          </div>
        </div>
        <nav className="flex flex-col gap-1 p-3">
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition",
                  isActive
                    ? "bg-brand-50 text-brand-700"
                    : "text-slate-700 hover:bg-slate-100"
                )
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="flex-1">
        <header className="flex h-16 items-center border-b border-slate-200 bg-white px-6 md:hidden">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 font-bold text-white">
            C
          </div>
          <div className="ml-3 text-sm font-semibold">Cellgenics</div>
        </header>
        <div className="mx-auto max-w-7xl p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
