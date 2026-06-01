import { type ReactNode, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { useAuth } from "@/context/auth";
import { Video, LayoutDashboard, Users, LogOut } from "lucide-react";

const navItems = [
  { href: "/recruiter", label: "Dashboard", icon: LayoutDashboard },
  { href: "/recruiter/candidates", label: "Candidates", icon: Users },
];

export default function RecruiterLayout({ children }: { children: ReactNode }) {
  const [location, setLocation] = useLocation();
  const { recruiterLoggedIn, setRecruiterLoggedIn } = useAuth();

  useEffect(() => {
    if (!recruiterLoggedIn) setLocation("/recruiter/login");
  }, [recruiterLoggedIn]);

  if (!recruiterLoggedIn) return null;

  return (
    <div className="min-h-screen flex bg-sidebar text-sidebar-foreground">
      {/* Sidebar */}
      <aside className="w-56 border-r border-sidebar-border flex flex-col shrink-0">
        <div className="px-5 py-4 border-b border-sidebar-border flex items-center gap-2">
          <div className="w-7 h-7 bg-primary rounded-md flex items-center justify-center">
            <Video className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-white tracking-tight text-sm">InterviewAI</span>
        </div>
        <nav className="flex-1 px-3 py-3 space-y-0.5">
          {navItems.map((item) => {
            const active = location === item.href || (item.href !== "/recruiter" && location.startsWith(item.href));
            return (
              <Link key={item.href} href={item.href}>
                <div
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm cursor-pointer transition-colors ${
                    active
                      ? "bg-sidebar-accent text-white font-medium"
                      : "text-sidebar-foreground/60 hover:text-white hover:bg-sidebar-accent/50"
                  }`}
                  data-testid={`nav-${item.label.toLowerCase()}`}
                >
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </div>
              </Link>
            );
          })}
        </nav>
        <div className="px-3 py-3 border-t border-sidebar-border">
          <button
            onClick={() => { setRecruiterLoggedIn(false); setLocation("/recruiter/login"); }}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-sidebar-foreground/50 hover:text-white hover:bg-sidebar-accent/50 w-full transition-colors"
            data-testid="button-logout"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Content */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}
