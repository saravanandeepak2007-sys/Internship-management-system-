import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/signin");
  };

  return (
    <nav className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between sticky top-0 z-10">
      <div className="flex items-center gap-2">
        <span className="text-xl font-bold text-indigo-700">InternHub</span>
        {user?.role === "admin" && (
          <span className="text-xs bg-violet-100 text-violet-700 px-2 py-0.5 rounded-full font-medium">
            Admin
          </span>
        )}
      </div>
      <div className="flex items-center gap-4">
        <span className="text-sm text-gray-600">
          {user?.name} · <span className="text-gray-400">{user?.domain}</span>
        </span>
        <button onClick={handleLogout} className="btn-secondary text-sm py-1.5">
          Logout
        </button>
      </div>
    </nav>
  );
}
