import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import Navbar from "./components/Navbar";
import Intro from "./pages/Intro";
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import "./App.css";
import Login from "./pages/Login";
import Product from "./pages/Product";
import Prices from "./pages/Prices";
import Upload from "./pages/Upload";
import UserProfile from "./pages/UserProfile";
import ProfileSummary from "./pages/ProfileSummary";

function getFlowOnboardingFlags() {
  let hasPlan = localStorage.getItem("flow_plan_selected") === "true";
  try {
    const rawUser = localStorage.getItem("flow_user");
    const parsed = rawUser ? JSON.parse(rawUser) : null;
    const tier = String(
      parsed?.tier || parsed?.subscription || parsed?.plan || ""
    ).toLowerCase();
    if (
      tier.includes("pro") ||
      (tier.includes("basic") && !tier.includes("demo"))
    ) {
      hasPlan = true;
    }
  } catch {
    // ignore parse errors
  }
  const profileCompleted =
    localStorage.getItem("flow_profile_completed") === "true";
  return { hasPlan, profileCompleted };
}

function ProfileRouteGuard({ children }) {
  const { hasPlan, profileCompleted } = getFlowOnboardingFlags();
  if (profileCompleted) {
    return <Navigate to="/profile_summary" replace />;
  }
  if (!hasPlan) {
    return <Navigate to="/prices" replace />;
  }
  return children;
}

function SummaryRouteGuard({ children }) {
  const { hasPlan, profileCompleted } = getFlowOnboardingFlags();
  if (!hasPlan) {
    return <Navigate to="/prices" replace />;
  }
  if (!profileCompleted) {
    return <Navigate to="/profile" replace />;
  }
  return children;
}

function UploadRouteGuard({ children }) {
  const { hasPlan, profileCompleted } = getFlowOnboardingFlags();
  if (!hasPlan) {
    return <Navigate to="/prices" replace />;
  }
  if (!profileCompleted) {
    return <Navigate to="/profile" replace />;
  }
  return children;
}

function AppContent() {
  const location = useLocation();
  const showNavbar = location.pathname !== "/";

  return (
    <>
      {showNavbar && <Navbar />}
      <Routes>
        <Route path="/" element={<Intro />} />
        <Route path="/home" element={<Home />} />
        <Route path="/product" element={<Product />} />
        <Route path="/prices" element={<Prices />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/login" element={<Login />} />
        <Route
          path="/profile"
          element={
            <ProfileRouteGuard>
              <UserProfile />
            </ProfileRouteGuard>
          }
        />
        <Route
          path="/profile_summary"
          element={
            <SummaryRouteGuard>
              <ProfileSummary />
            </SummaryRouteGuard>
          }
        />
        <Route
          path="/upload"
          element={
            <UploadRouteGuard>
              <Upload />
            </UploadRouteGuard>
          }
        />
      </Routes>
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;