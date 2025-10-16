import { Link, useLocation } from "wouter";
import { useState } from "react";
import { 
  Bell, 
  Menu,
  Users,
  LayoutDashboard,
  Settings,
  HandshakeIcon,
  LogOut,
  Briefcase,
  FileText
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { PeasyLogo } from "@/components/ui/PeasyLogo";

const Navbar = () => {
  const [location] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { logout } = useAuth();

  const isActive = (path: string) => location === path;
  
  const handleLogout = async () => {
    try {
      await logout();
      // After successful logout, the AuthContext should redirect to login page
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
    <header className="bg-white shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <div className="flex-shrink-0 flex items-center">
              <PeasyLogo size="md" />
            </div>
            <nav className="hidden md:ml-8 md:flex md:space-x-8">
              <Link 
                href="/admin"
                className={`inline-flex items-center px-1 pt-1 border-b-2 ${
                  isActive("/admin") 
                    ? "border-primary text-sm font-bold text-neutral-900" 
                    : "border-transparent text-sm font-medium text-neutral-600 hover:text-neutral-700 hover:border-neutral-300"
                }`}
              >
                Dashboard
              </Link>
              <Link 
                href="/admin/matches"
                className={`inline-flex items-center px-1 pt-1 border-b-2 ${
                  isActive("/admin/matches") 
                    ? "border-primary text-sm font-bold text-neutral-900" 
                    : "border-transparent text-sm font-medium text-neutral-600 hover:text-neutral-700 hover:border-neutral-300"
                }`}
              >
                Matches
              </Link>
              <Link 
                href="/admin/profiles"
                className={`inline-flex items-center px-1 pt-1 border-b-2 ${
                  isActive("/admin/profiles") 
                    ? "border-primary text-sm font-bold text-neutral-900" 
                    : "border-transparent text-sm font-medium text-neutral-600 hover:text-neutral-700 hover:border-neutral-300"
                }`}
              >
                Profiles
              </Link>
              <Link 
                href="/admin/jobs"
                className={`inline-flex items-center px-1 pt-1 border-b-2 ${
                  isActive("/admin/jobs") 
                    ? "border-primary text-sm font-bold text-neutral-900" 
                    : "border-transparent text-sm font-medium text-neutral-600 hover:text-neutral-700 hover:border-neutral-300"
                }`}
              >
                Jobs
              </Link>
              <Link 
                href="/admin/rfps"
                className={`inline-flex items-center px-1 pt-1 border-b-2 ${
                  isActive("/admin/rfps") 
                    ? "border-primary text-sm font-bold text-neutral-900" 
                    : "border-transparent text-sm font-medium text-neutral-600 hover:text-neutral-700 hover:border-neutral-300"
                }`}
              >
                RFPs
              </Link>
              <Link 
                href="/admin/settings"
                className={`inline-flex items-center px-1 pt-1 border-b-2 ${
                  isActive("/admin/settings") 
                    ? "border-primary text-sm font-bold text-neutral-900" 
                    : "border-transparent text-sm font-medium text-neutral-600 hover:text-neutral-700 hover:border-neutral-300"
                }`}
              >
                Settings
              </Link>
            </nav>
          </div>
          <div className="flex items-center">
            <button className="p-1 rounded-full text-neutral-400 hover:text-neutral-500">
              <span className="sr-only">View notifications</span>
              <Bell className="h-6 w-6" />
            </button>
            <button 
              onClick={handleLogout}
              className="ml-3 p-1 rounded-full text-neutral-400 hover:text-neutral-500 hidden md:block"
              title="Logout"
            >
              <LogOut className="h-6 w-6" />
            </button>
            <div className="ml-4 flex items-center">
              <div className="relative">
                <div className="flex text-sm border-2 border-transparent rounded-full focus:outline-none focus:border-neutral-300 bg-primary h-8 w-8 items-center justify-center text-white font-semibold">
                  M
                </div>
              </div>
              <div className="md:hidden ml-3">
                <button 
                  type="button" 
                  className="inline-flex items-center justify-center p-2 rounded-md text-neutral-400 hover:text-neutral-500"
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                >
                  <span className="sr-only">Open main menu</span>
                  <Menu className="h-6 w-6" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Mobile menu button */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-neutral-200 p-2">
          <div className="flex flex-col space-y-1">
            <Link 
              href="/admin"
              className={`${
                isActive("/admin") ? "text-primary font-bold" : "text-neutral-600 hover:text-neutral-700"
              } px-3 py-2 text-sm font-medium flex items-center`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <LayoutDashboard className="mr-2 h-5 w-5" />
              Dashboard
            </Link>
            <Link 
              href="/admin/matches"
              className={`${
                isActive("/admin/matches") ? "text-primary font-bold" : "text-neutral-600 hover:text-neutral-700"
              } px-3 py-2 text-sm font-medium flex items-center`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <HandshakeIcon className="mr-2 h-5 w-5" />
              Matches
            </Link>
            <Link 
              href="/admin/profiles"
              className={`${
                isActive("/admin/profiles") ? "text-primary font-bold" : "text-neutral-600 hover:text-neutral-700"
              } px-3 py-2 text-sm font-medium flex items-center`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <Users className="mr-2 h-5 w-5" />
              Profiles
            </Link>
            <Link 
              href="/admin/jobs"
              className={`${
                isActive("/admin/jobs") ? "text-primary font-bold" : "text-neutral-600 hover:text-neutral-700"
              } px-3 py-2 text-sm font-medium flex items-center`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <Briefcase className="mr-2 h-5 w-5" />
              Jobs
            </Link>
            <Link 
              href="/admin/rfps"
              className={`${
                isActive("/admin/rfps") ? "text-primary font-bold" : "text-neutral-600 hover:text-neutral-700"
              } px-3 py-2 text-sm font-medium flex items-center`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <FileText className="mr-2 h-5 w-5" />
              RFPs
            </Link>
            <Link 
              href="/admin/settings"
              className={`${
                isActive("/admin/settings") ? "text-primary font-bold" : "text-neutral-600 hover:text-neutral-700"
              } px-3 py-2 text-sm font-medium flex items-center`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <Settings className="mr-2 h-5 w-5" />
              Settings
            </Link>
            <div className="border-t border-gray-200 my-2"></div>
            <button
              className="px-3 py-2 text-sm font-medium text-neutral-500 hover:text-neutral-700 flex items-center"
              onClick={() => {
                setMobileMenuOpen(false);
                handleLogout();
              }}
            >
              <LogOut className="mr-2 h-5 w-5" />
              Logout
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
