import { useState } from "react";
import { Link, useLocation, Outlet, Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import {
  LayoutDashboard, Upload, ShoppingCart, FileBarChart,
  Package, ScrollText, LogOut, Menu, ChevronRight, Shield
} from "lucide-react";
import { Button } from "@/components/ui/button";

const allNavItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["admin", "marketing"] },
  { to: "/importar", label: "Importar Datos", icon: Upload, roles: ["admin"] },
  { to: "/ventas", label: "Ventas", icon: ShoppingCart, roles: ["admin", "marketing"] },
  { to: "/reportes", label: "Reportes", icon: FileBarChart, roles: ["admin"] },
  { to: "/productos", label: "Productos", icon: Package, roles: ["admin", "marketing"] },
  { to: "/logs", label: "Logs", icon: ScrollText, roles: ["admin"] },
];

export default function AppLayout() {
  const { user, role, signOut } = useAuth();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = allNavItems.filter(item => role && item.roles.includes(role));

  // Protect admin-only routes
  const currentNav = allNavItems.find(n => n.to === location.pathname);
  if (currentNav && role && !currentNav.roles.includes(role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-foreground/20 backdrop-blur-sm md:hidden" onClick={() => setMobileOpen(false)} />
      )}

      <aside className={`
        fixed md:relative z-50 h-full bg-sidebar flex flex-col transition-all duration-300 ease-in-out
        ${collapsed ? "w-[72px]" : "w-64"}
        ${mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
      `}>
        <div className="flex items-center gap-3 px-5 py-5 border-b border-sidebar-border">
          <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center shrink-0">
            <FileBarChart className="w-4 h-4 text-primary-foreground" />
          </div>
          {!collapsed && <span className="text-sidebar-accent-foreground font-semibold text-lg tracking-tight">MarketData</span>}
        </div>

        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200
                  ${active
                    ? "bg-sidebar-accent text-sidebar-primary"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  }`}
              >
                <item.icon className="w-5 h-5 shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-sidebar-border">
          {!collapsed && (
            <div className="px-3 py-2 mb-2">
              <p className="text-xs text-sidebar-foreground truncate">{user?.email}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Shield className="w-3 h-3 text-sidebar-primary" />
                <p className="text-xs text-sidebar-primary capitalize font-medium">{role}</p>
              </div>
            </div>
          )}
          <button
            onClick={signOut}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-destructive transition-colors"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            {!collapsed && <span>Cerrar sesión</span>}
          </button>
        </div>

        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden md:flex absolute -right-3 top-20 w-6 h-6 rounded-full bg-card border border-border items-center justify-center shadow-card hover:shadow-elevated transition-shadow"
        >
          <ChevronRight className={`w-3 h-3 text-muted-foreground transition-transform ${collapsed ? "" : "rotate-180"}`} />
        </button>
      </aside>

      <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
        <header className="h-14 border-b border-border bg-card flex items-center px-4 md:px-6 gap-4 shrink-0">
          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setMobileOpen(true)}>
            <Menu className="w-5 h-5" />
          </Button>
          <h2 className="text-sm font-semibold text-foreground">
            {allNavItems.find(n => n.to === location.pathname)?.label || "MarketData"}
          </h2>
          <div className="ml-auto flex items-center gap-2">
            <span className={`text-xs px-2 py-1 rounded-full font-medium ${role === "admin" ? "bg-primary/10 text-primary" : "bg-secondary text-secondary-foreground"}`}>
              {role === "admin" ? "Admin" : "Marketing"}
            </span>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
