import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-sidebar flex items-center justify-center">
      <div className="text-center">
        <div className="text-7xl font-bold text-sidebar-foreground/10 mb-4">404</div>
        <h1 className="text-xl font-bold text-white mb-2">Page not found</h1>
        <p className="text-sidebar-foreground/50 text-sm mb-6">The page you're looking for doesn't exist.</p>
        <Link href="/">
          <Button variant="outline" data-testid="button-home">Go home</Button>
        </Link>
      </div>
    </div>
  );
}
