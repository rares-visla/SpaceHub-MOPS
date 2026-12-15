import { Link, Route, Routes, useNavigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./AuthContext.jsx";
import Home from "./pages/Home.jsx";
import Search from "./pages/Search.jsx";
import ImageDetail from "./pages/ImageDetail.jsx";
import ApodDetail from "./pages/ApodDetail.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Favorites from "./pages/Favorites.jsx";
import Profile from "./pages/Profile.jsx";

function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link to="/" className="logo">
          Space<span>Hub</span>
        </Link>
        <nav className="site-nav" aria-label="Navigare principală">
          {user ? (
            <>
              <Link to="/favorites" className="nav-link">
                My Favorites
              </Link>
              <Link to="/profile" className="nav-link">
                Profil
              </Link>
              <button type="button" className="btn btn-nav" onClick={handleLogout}>
                Log Out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-link">
                Log In
              </Link>
              <Link to="/register" className="btn btn-primary btn-nav">
                Sign Up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Header />
      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="/image/:nasaId" element={<ImageDetail />} />
          <Route path="/apod/:date" element={<ApodDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/favorites" element={<Favorites />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<p className="message">Pagina nu există.</p>} />
        </Routes>
      </main>
      <footer className="site-footer">Imagini și date oferite de NASA.</footer>
    </AuthProvider>
  );
}
