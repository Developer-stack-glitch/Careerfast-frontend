'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { storeLoginStatus } from '../Redux/Slice';
import { isTokenExpired, ShowModal, isProfileUpdated } from '../ApiService/action';

const isProfileGateExempt = (pathname = '') => {
  return (
    pathname.startsWith('/profiledetails') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/superadmin') ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/register')
  );
};

export default function ClientRouteHandler({ children }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const dispatch = useDispatch();
  const isLoggedIn = useSelector(state => state.loginstatus);
  const [roleId, setRoleId] = useState(null);
  const [isBlockedByProfileGate, setIsBlockedByProfileGate] = useState(false);
  const syncedUserIdRef = useRef(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("loginDetails");
      if (stored) {
        const loginDetails = JSON.parse(stored);
        setRoleId(loginDetails.role_id);
      }
    } catch (error) {
      console.error("Invalid JSON in localStorage", error);
    }

    const checkToken = () => {
      const AccessToken = localStorage.getItem("AccessToken");
      if (AccessToken && isTokenExpired(AccessToken)) {
        ShowModal();
        localStorage.removeItem("AccessToken");
      }
    };

    checkToken();
    const intervalId = setInterval(checkToken, 60000);

    return () => clearInterval(intervalId);
  }, []);

  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [isCheckingMaintenance, setIsCheckingMaintenance] = useState(true);

  useEffect(() => {
    const fetchMaintenanceSettings = async () => {
      try {
        const { getSettings } = await import('../ApiService/action');
        const res = await getSettings();
        if (res?.data?.success) {
          const mode = res.data.data.find(s => s.settingKey === 'maintenance_mode');
          if (mode && (mode.settingValue === 'true' || mode.settingValue === true)) {
            setMaintenanceMode(true);
          }
        }
      } catch (error) {
        console.warn("Failed to check maintenance mode:", error?.message || error);
      } finally {
        setIsCheckingMaintenance(false);
      }
    };
    fetchMaintenanceSettings();
  }, []);

  useEffect(() => {
    // ... existing token effect ...
    const handleTokenExpire = () => {
      router.push("/login");
    };

    window.addEventListener("tokenExpireUpdated", handleTokenExpire);
    return () => {
      window.removeEventListener("tokenExpireUpdated", handleTokenExpire);
    };
  }, [router]);

  useEffect(() => {
    const AccessToken = localStorage.getItem("AccessToken");
    const pathSegments = pathname.split("/").filter(Boolean);
    const pathName = pathSegments[0] || "";
    if (pathname.startsWith('/admin') || pathname.startsWith('/superadmin')) {
      return;
    }

    if (AccessToken) {
      if (!isLoggedIn) dispatch(storeLoginStatus(true));
      
      let isRecruiter = false;
      let isVerified = false;
      try {
        const stored = localStorage.getItem("loginDetails");
        if (stored) {
          const loginDetails = JSON.parse(stored);
          isRecruiter = loginDetails?.role?.name === "RECRUITER" || loginDetails?.role_name === "RECRUITER" || loginDetails?.role_id === 3;
          isVerified = !!loginDetails?.is_email_verified;
        }
      } catch (e) {}

      if (AccessToken && isTokenExpired(AccessToken)) {
        localStorage.removeItem("AccessToken");
        localStorage.removeItem("loginDetails");
        dispatch(storeLoginStatus(false));
        return;
      }

      if (isRecruiter) {
        // Redirect logged-in recruiters to the dedicated HR portal domain
        const isLocalhost = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
        const defaultHrUrl = isLocalhost ? 'http://localhost:3001' : 'https://recruit.careerfast.in';
        const hrPortalUrl = process.env.NEXT_PUBLIC_HR_PORTAL_URL || defaultHrUrl;
        window.location.href = `${hrPortalUrl}/overview`;
        return;
      }

      if (pathName === "recruiter") {
        router.replace("/profiledetails");
        return;
      }

      if (!pathName || pathName === "/") return;

      const allowedPrefixes = [
        "job-details", "internship-details", "scholarship-details",
        "admin-dashboard", "edit-opportunity", "blog", "course",
        "mentor", "competitions", "admin-profile", "admin", "superadmin"
      ];

      if (allowedPrefixes.some(prefix => pathName.includes(prefix))) return;

      const allowedRoutes = [
        "jobs", "internship", "scholarship", "internship-filter", "job-filter"
      ];

      if (allowedRoutes.includes(pathName)) return;

      // Keep current path if it's already there to avoid infinite loops
      // router.replace(pathname); 
    } else {
      if (isLoggedIn) dispatch(storeLoginStatus(false));
      if (pathName === "register") {
        // router.replace("/register");
      } else if (pathName === "login") {
        // router.replace("/login");
      } else if ([
        "internship", "internship-filter", "job-filter", "scholarship", 
        "course", "event-filter", "workshop-filter", "blogs", "mentors", 
        "mentor", "competitions"
      ].includes(pathName)) {
        return;
      } else if (pathname.startsWith("/blog/")) {
        return;
      } else if (pathname.includes("/job-details/")) {
        return;
      }
    }
  }, [pathname, dispatch, isLoggedIn, searchParams, router]);

  // Enforce mandatory Create Profile page (/profiledetails) for logged-in candidates whose profile is not completed
  useLayoutEffect(() => {
    if (typeof window === 'undefined') return;

    const checkLocalGate = () => {
      try {
        const token = localStorage.getItem("AccessToken");
        const stored = localStorage.getItem("loginDetails");
        if (!token || !stored || isTokenExpired(token)) {
          setIsBlockedByProfileGate(false);
          return;
        }
        const loginDetails = JSON.parse(stored);
        const rId = Number(loginDetails?.role_id);
        const isRecruiter =
          loginDetails?.role?.name === "RECRUITER" ||
          loginDetails?.role_name === "RECRUITER" ||
          rId === 3;
        const isAdmin = rId === 1;

        if (isRecruiter || isAdmin) {
          setIsBlockedByProfileGate(false);
          return;
        }

        const exempt = isProfileGateExempt(pathname);
        if (loginDetails?.is_profile_completed === 0 || loginDetails?.is_profile_completed === false) {
          if (!exempt) {
            setIsBlockedByProfileGate(true);
            router.replace("/profiledetails");
            return;
          }
        }
        setIsBlockedByProfileGate(false);
      } catch {
        setIsBlockedByProfileGate(false);
      }
    };

    checkLocalGate();

    const handleAuthSync = () => {
      syncedUserIdRef.current = null;
      checkLocalGate();
    };
    window.addEventListener("authChange", handleAuthSync);
    window.addEventListener("storage", handleAuthSync);
    return () => {
      window.removeEventListener("authChange", handleAuthSync);
      window.removeEventListener("storage", handleAuthSync);
    };
  }, [pathname, router]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const token = localStorage.getItem("AccessToken");
    const stored = localStorage.getItem("loginDetails");
    if (!token || !stored || isTokenExpired(token)) return;

    let loginDetails;
    try {
      loginDetails = JSON.parse(stored);
    } catch {
      return;
    }

    const rId = Number(loginDetails?.role_id);
    const isRecruiter =
      loginDetails?.role?.name === "RECRUITER" ||
      loginDetails?.role_name === "RECRUITER" ||
      rId === 3;
    if (isRecruiter || rId === 1 || !loginDetails?.id) return;

    if (syncedUserIdRef.current === loginDetails.id) return;
    syncedUserIdRef.current = loginDetails.id;

    isProfileUpdated({ email: loginDetails.email, user_id: loginDetails.id })
      .then((res) => {
        const completed = res?.data?.data === true;
        try {
          const latest = JSON.parse(localStorage.getItem("loginDetails") || "{}");
          if (latest?.id === loginDetails.id) {
            latest.is_profile_completed = completed ? 1 : 0;
            localStorage.setItem("loginDetails", JSON.stringify(latest));
            document.cookie = `loginDetails=${encodeURIComponent(JSON.stringify(latest))}; path=/; max-age=2592000; SameSite=Lax`;
          }
        } catch {}

        if (!completed && !isProfileGateExempt(pathname)) {
          setIsBlockedByProfileGate(true);
          router.replace("/profiledetails");
        } else if (completed) {
          setIsBlockedByProfileGate(false);
        }
      })
      .catch(() => {});
  }, [pathname, router]);

  const isExemptPath = pathname.startsWith('/admin') || pathname.startsWith('/login') || pathname.startsWith('/superadmin');
  if (maintenanceMode && !isExemptPath) {
    const Maintenance = require('../Components/Maintenance').default;
    return <Maintenance />;
  }

  if (isBlockedByProfileGate && !isProfileGateExempt(pathname)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F4F5FA] p-6 text-center">
        <div className="w-10 h-10 border-4 border-[#6B21A8]/20 border-t-[#6B21A8] rounded-full animate-spin mb-3" />
        <p className="text-sm font-semibold text-gray-700 m-0">
          Redirecting to Create Profile...
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
