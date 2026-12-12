import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import flowLogo from "../assets/flow-logo.png";
import { goToStudioOrLogin, isUserLoggedIn } from "../utils/studioAccess";
import "./Navbar.css";

function getStoredUser() {
  try {
    const raw = localStorage.getItem("flow_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function hasCompletedIntro() {
  try {
    return localStorage.getItem("flow_intro_completed") === "true";
  } catch {
    return false;
  }
}

function hasCompletedProfileSummary() {
  try {
    return localStorage.getItem("flow_profile_completed") === "true";
  } catch {
    return false;
  }
}

function resolveAccountDestination() {
  if (hasCompletedProfileSummary() || hasCompletedIntro()) {
    return "/profile_summary";
  }
  return "/profile";
}

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [loggedIn, setLoggedIn] = useState(() => isUserLoggedIn());
  const [userData, setUserData] = useState(() => getStoredUser());
  const [accountTo, setAccountTo] = useState(() => resolveAccountDestination());

  useEffect(() => {
    const syncState = () => {
      setLoggedIn(isUserLoggedIn());
      setUserData(getStoredUser());
      setAccountTo(resolveAccountDestination());
    };

    window.addEventListener("storage", syncState);
    window.addEventListener("flow-auth-change", syncState);
    return () => {
      window.removeEventListener("storage", syncState);
      window.removeEventListener("flow-auth-change", syncState);
    };
  }, []);

  useEffect(() => {
    setAccountTo(resolveAccountDestination());
  }, [location.pathname]);

  const handleLogout = () => {
    const current = getStoredUser() || {};
    localStorage.setItem(
      "flow_user",
      JSON.stringify({ ...current, isLoggedIn: false })
    );
    window.dispatchEvent(new Event("flow-auth-change"));
    navigate("/login");
  };

  const handleAccountClick = (e) => {
    e.preventDefault();
    const target = resolveAccountDestination();
    setAccountTo(target);
    navigate(target);
  };

  const accountLabel =
    userData?.businessName?.trim() ||
    userData?.name?.trim() ||
    userData?.email?.trim() ||
    "Account";

  const isAccountActive =
    location.pathname === "/profile" || location.pathname === "/profile_summary";

  return (
    <header className="flow-navbar">
      <div className="flow-navbar-inner">
        <Link to="/" className="flow-brand" aria-label="FLOW Intro">
          <span className="flow-logo-crop" aria-hidden="true">
            <img src={flowLogo} alt="" className="flow-logo-img" />
          </span>
          <span className="flow-brand-wordmark">
            <span>FL</span>
            <span className="flow-brand-o">O</span>
            <span>W</span>
          </span>
        </Link>

        <nav className="flow-nav-links" aria-label="Main navigation">
          <NavLink
            to="/home"
            className={({ isActive }) =>
              `flow-nav-link ${isActive ? "is-active" : ""}`
            }
          >
            Home
          </NavLink>
          <NavLink
            to="/product"
            className={({ isActive }) =>
              `flow-nav-link ${isActive ? "is-active" : ""}`
            }
          >
            Studio
          </NavLink>
          <NavLink
            to="/prices"
            className={({ isActive }) =>
              `flow-nav-link ${isActive ? "is-active" : ""}`
            }
          >
            Pricing
          </NavLink>
          <button
            type="button"
            className="flow-nav-studio-btn"
            onClick={() => goToStudioOrLogin(navigate)}
          >
            Launch
          </button>
        </nav>

        <div className="flow-nav-right">
          {loggedIn ? (
            <div className="flow-account-group">
              <NavLink
                to={accountTo}
                onClick={handleAccountClick}
                className={`flow-account-btn ${
                  isAccountActive ? "is-active" : ""
                }`}
                title={accountLabel}
              >
                <span className="flow-account-dot" aria-hidden="true" />
                <span>Account</span>
              </NavLink>
              <button
                type="button"
                className="flow-logout-btn"
                onClick={handleLogout}
              >
                Log out
              </button>
            </div>
          ) : (
            <Link to="/login" className="flow-login-btn">
              Log in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;