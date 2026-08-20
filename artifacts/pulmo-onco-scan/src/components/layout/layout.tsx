import { ReactNode } from "react";
import { Navbar } from "./navbar";
import { Activity } from "lucide-react";

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground selection:bg-primary/30">
      <Navbar />
      <main className="flex-1 flex flex-col pt-16">
        {children}
      </main>
      <footer className="bg-secondary/50 border-t border-border py-8 mt-auto">
        <div className="container mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Activity className="w-4 h-4" />
            <span className="font-heading font-medium text-sm">PulmoOncoSight</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Built by Final Year Project Team in collaboration with DUHS.
          </p>
          <div className="text-xs font-medium text-destructive/80 bg-destructive/10 px-3 py-1 rounded-full border border-destructive/20">
            For research use only. Not for clinical diagnosis.
          </div>
        </div>
      </footer>
    </div>
  );
}