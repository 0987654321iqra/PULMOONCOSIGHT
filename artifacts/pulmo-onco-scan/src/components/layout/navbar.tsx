import { useTheme } from "next-themes";
import { Sun, Moon } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { Activity, Menu, X, LogOut, User } from "lucide-react";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

export function Navbar() {
  const [location] = useLocation();
  const { isAuthenticated, user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const isHome = location === "/";

  const scrollToSection = (id: string) => {
    if (!isHome) return;
    const element = document.getElementById(id);
    if (element) {
      const offset = 80;
      const bodyRect = document.body.getBoundingClientRect().top;
      const elementRect = element.getBoundingClientRect().top;
      const elementPosition = elementRect - bodyRect;
      const offsetPosition = elementPosition - offset;

      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth"
      });
    }
    setMobileMenuOpen(false);
  };

  return (
    <nav className={cn(
      "fixed top-0 left-0 right-0 z-50 transition-all duration-300 border-b border-transparent",
      isScrolled ? "bg-background/80 backdrop-blur-md border-border shadow-sm" : "bg-transparent",
      !isHome && "bg-background border-border"
    )}>
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="bg-primary/10 p-2 rounded-lg group-hover:bg-primary/20 transition-colors">
            <Activity className="w-5 h-5 text-primary" />
          </div>
          <span className="font-heading font-bold text-xl tracking-tight">PulmoOnco<span className="text-primary">Sight</span></span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-6">
          {isHome && (
            <div className="flex items-center gap-6 text-sm font-medium text-muted-foreground mr-4">
              <button onClick={() => scrollToSection("home")} className="hover:text-primary transition-colors">Home</button>
              <button onClick={() => scrollToSection("benchmark")} className="hover:text-primary transition-colors">Benchmark</button>
            </div>
          )}
          {isAuthenticated ? (
            <div className="flex items-center gap-4">
              <Link href="/upload">
                <Button variant="ghost" className="text-muted-foreground hover:text-foreground">New Scan</Button>
              </Link>

              <div className="h-4 w-px bg-border mx-2"></div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <User className="w-4 h-4" />
                <span>{user?.name}</span>
              </div>
              <Button variant="ghost" size="icon" onClick={() => logout()} title="Logout">
                <LogOut className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
                {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-4">
              {!isHome && (
                <Link href="/">
                  <Button variant="ghost">Home</Button>
                </Link>
              )}
              <Link href="/login">
                <Button variant="ghost">Sign In</Button>
              </Link>
              <Link href="/register">
                <Button>Get Access</Button>
              </Link>
              <Button variant="ghost" size="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
                {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </Button>

            </div>


          )}
        </div>


        {/* Mobile Toggle */}
        <button className="md:hidden p-2 text-muted-foreground" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
          {mobileMenuOpen ? <X /> : <Menu />}
        </button>
      </div>

      {/* Mobile Nav */}
      {mobileMenuOpen && (
        <div className="md:hidden absolute top-16 left-0 right-0 bg-background border-b border-border p-4 flex flex-col gap-4 shadow-lg animate-in slide-in-from-top-2">
          {isHome && (
            <div className="flex flex-col gap-4 pb-4 border-b border-border">
          <button onClick={() => scrollToSection("benchmark")} className="text-left text-muted-foreground hover:text-primary">Benchmark</button>
            </div>
          )}

          {isAuthenticated ? (
            <div className="flex flex-col gap-4 pt-2">
              <div className="flex items-center gap-2 text-sm text-primary mb-2">
                <User className="w-4 h-4" />
                <span>{user?.name}</span>
              </div>
              <Link href="/upload" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="outline" className="w-full justify-start">New Scan</Button>
              </Link>
              <Button variant="destructive" className="w-full justify-start mt-2" onClick={() => { logout(); setMobileMenuOpen(false); }}>
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-4 pt-2">
              <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="outline" className="w-full">Sign In</Button>
              </Link>
              <Link href="/register" onClick={() => setMobileMenuOpen(false)}>
                <Button className="w-full">Get Access</Button>
              </Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}