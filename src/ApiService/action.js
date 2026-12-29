'use client';
import axios from "axios";
import { Modal } from "antd";

const resolveApiBaseUrl = () => {
  const envUrl = process.env.NEXT_PUBLIC_API_URL || process.env.REACT_APP_API_URL;
  if (typeof window !== "undefined") {
    const isBrowserLocal =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    if (!isBrowserLocal) {
      if (!envUrl || /localhost|127\.0\.0\.1/i.test(envUrl)) {
        return "https://www.careerfast.in";
      }
    }
  }
  return envUrl || "https://www.careerfast.in";
};

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: 20000,
});

let isModalVisible = false;
let modalInstance = null;

api.interceptors.request.use(
  (config) => {
    const AccessToken = localStorage.getItem("AccessToken");

    if (AccessToken) {
      const expired = isTokenExpired(AccessToken);

      if (expired) {
        localStorage.removeItem("AccessToken");
        localStorage.removeItem("loginDetails");

        // Only show session expired modal on protected routes, never disrupt public visitors
        const currentPath = typeof window !== "undefined" ? window.location.pathname : "";
        const isPublicPath =
          !currentPath ||
          currentPath === "/" ||
          currentPath.startsWith("/courses") ||
          currentPath.startsWith("/pricing") ||
          currentPath.startsWith("/recruiter-pricing") ||
          currentPath.startsWith("/about") ||
          currentPath.startsWith("/login") ||
          currentPath.startsWith("/register") ||
          currentPath.startsWith("/help") ||
          currentPath.startsWith("/support");

        if (!isPublicPath) {
          ShowModal();
        }

        // ❌ Cancel request — do NOT continue
        return Promise.reject({
          response: {
            status: 401,
            data: { message: "TokenExpired" },
          },
        });
      }

      config.headers.Authorization = `Bearer ${AccessToken}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Only 401 Unauthorized indicates invalid or expired session.
    // 403 Forbidden indicates business/quota/permission limits and should NOT wipe authentication!
    if (error.response && error.response.status === 401) {
      ShowModal();
      localStorage.removeItem("AccessToken");
    }
    return Promise.reject(error);
  }
);

// In-flight request deduplication map and bounded micro-cache for high-speed navigation
const inFlightRequests = new Map();
const cacheMap = new Map();
const MAX_CLIENT_CACHE_ENTRIES = 150;

const canonicalCacheValue = (val) => {
  if (!val || typeof val !== 'object') return JSON.stringify(val);
  if (Array.isArray(val)) return `[${val.map(canonicalCacheValue).join(',')}]`;
  return `{${Object.keys(val).sort().map((k) => `${JSON.stringify(k)}:${canonicalCacheValue(val[k])}`).join(',')}}`;
};

const setBoundedCache = (key, value) => {
  if (cacheMap.has(key)) cacheMap.delete(key);
  while (cacheMap.size >= MAX_CLIENT_CACHE_ENTRIES) {
    const oldestKey = cacheMap.keys().next().value;
    if (oldestKey === undefined) break;
    cacheMap.delete(oldestKey);
  }
  cacheMap.set(key, value);
};

export const cachedGet = async (url, config = {}, ttlMs = 10000) => {
  const cacheKey = url + (config?.params ? canonicalCacheValue(config.params) : '');
  const now = Date.now();

  const cached = cacheMap.get(cacheKey);
  if (cached && (now - cached.timestamp < ttlMs)) {
    return cached.data;
  }

  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey);
  }

  const promise = api.get(url, config)
    .then((response) => {
      inFlightRequests.delete(cacheKey);
      setBoundedCache(cacheKey, { timestamp: Date.now(), data: response });
      return response;
    })
    .catch((error) => {
      inFlightRequests.delete(cacheKey);
      throw error;
    });

  inFlightRequests.set(cacheKey, promise);
  return promise;
};

export const cachedPost = async (url, payload = {}, ttlMs = 15000) => {
  const isPublic = !payload?.admin_user_id && !payload?.include_stats;
  if (!isPublic) {
    return api.post(url, payload);
  }

  const cacheKey = 'POST_' + url + '_' + canonicalCacheValue(payload);
  const now = Date.now();

  const cached = cacheMap.get(cacheKey);
  if (cached && (now - cached.timestamp < ttlMs)) {
    return cached.data;
  }

  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey);
  }

  const promise = api.post(url, payload)
    .then((response) => {
      inFlightRequests.delete(cacheKey);
      setBoundedCache(cacheKey, { timestamp: Date.now(), data: response });
      return response;
    })
    .catch((error) => {
      inFlightRequests.delete(cacheKey);
      throw error;
    });

  inFlightRequests.set(cacheKey, promise);
  return promise;
};

export const clearApiCache = (urlPrefix = '') => {
  if (!urlPrefix) {
    cacheMap.clear();
    return;
  }
  const postPrefix = `POST_${urlPrefix}`;
  for (const key of cacheMap.keys()) {
    if (key.startsWith(urlPrefix) || key.startsWith(postPrefix)) {
      cacheMap.delete(key);
    }
  }
};

// TokenExpired
export const isTokenExpired = (token) => {
  if (!token) return true; // No token means it's "expired"

  try {
    // split the token into parts
    const payloadBase64 = token.split(".")[1];

    // decode the base64 payload
    const decodedPayload = JSON.parse(atob(payloadBase64));

    // get the current time in seconds
    const currentTime = Date.now() / 1000;

    // check if the token has expired
    return decodedPayload.exp < currentTime;
  } catch (error) {
    console.error("Error decoding token:", error);
    return true;
  }
};

// modal
export const ShowModal = () => {
  console.log("ShowModal called.");

  if (document.getElementById('session-expired-modal')) {
    return;
  }

  const modalHtml = `
    <div id="session-expired-modal" style="position:fixed; inset:0; z-index:99999; display:flex; align-items:center; justify-content:center; background:rgba(15,23,42,0.6); backdrop-filter:blur(4px);">
      <div id="session-modal-card" style="background:#fff; border-radius:16px; width:100%; max-width:380px; padding:24px; text-align:center; position:relative; box-shadow:0 20px 40px rgba(0,0,0,0.2);">
        <button id="session-close-btn" type="button" style="position:absolute; top:12px; right:14px; background:none; border:none; font-size:22px; color:#94a3b8; cursor:pointer; line-height:1;">&times;</button>
        <div style="width:48px; height:48px; border-radius:50%; background:#fef3c7; color:#d97706; display:flex; align-items:center; justify-content:center; margin:0 auto 16px; font-size:22px;">
          ⚠
        </div>
        <h3 style="font-size:18px; font-weight:700; color:#0f172a; margin-bottom:8px;">Session Expired</h3>
        <p style="font-size:14px; color:#64748b; margin-bottom:20px;">Your session has expired. Please log in again to continue.</p>
        <button id="session-login-btn" style="width:100%; padding:12px 16px; background:#4f46e5; color:#fff; font-weight:600; border-radius:10px; border:none; cursor:pointer; font-size:15px;">
          Log In
        </button>
      </div>
    </div>
  `;

  const div = document.createElement('div');
  div.innerHTML = modalHtml;
  document.body.appendChild(div);

  const cleanup = () => {
    div.remove();
    isModalVisible = false;
  };

  document.getElementById('session-login-btn')?.addEventListener('click', () => {
    cleanup();
    handleSessionModal();
  });

  document.getElementById('session-close-btn')?.addEventListener('click', cleanup);

  div.querySelector('#session-expired-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'session-expired-modal') {
      cleanup();
    }
  });
};

const handleSessionModal = () => {
  const event = new Event("tokenExpireUpdated");
  window.dispatchEvent(event);
  if (modalInstance) {
    modalInstance.destroy(); // Manually close the modal
    modalInstance = null;
  }
  isModalVisible = false;
};

// getRoles

export const getRoles = async () => {
  try {
    const response = await api.get("/api/getRoles");
    return response;
  } catch (error) {
    throw error;
  }
};

export const login = async (payload) => {
  try {
    const response = await api.post("/api/login", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

export const sendLoginOTP = async (payload) => {
  try {
    const response = await api.post("/api/sendLoginOTP", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

export const verifyLoginOTP = async (payload) => {
  try {
    const response = await api.post("/api/verifyLoginOTP", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

export const sendApplyEmailOTP = async (payload) => {
  try {
    const response = await api.post("/api/sendApplyEmailOTP", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

export const verifyApplyEmailOTP = async (payload) => {
  try {
    const response = await api.post("/api/verifyApplyEmailOTP", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// getUsers

export const getUsers = async (payload) => {
  try {
    const response = await api.get("/api/getUsers", {
      params: payload,
    });
    return response;
  } catch (error) {
    throw error;
  }
};


export const googleLogin = async (data) => {
  try {
    const baseUrl = resolveApiBaseUrl();
    try {
      const response = await axios.post(`${baseUrl}/auth/google`, data);
      return response;
    } catch (err) {
      if (err.response?.status === 404) {
        return await axios.post(`${baseUrl}/api/auth/google`, data);
      }
      throw err;
    }
  } catch (error) {
    throw error;
  }
};

export const register = async (registerload) => {
  try {
    const response = await api.post("/api/createUser", registerload);
    return response;
  } catch (error) {
    throw error;
  }
};

export const getOrganizationType = async () => {
  try {
    const response = await cachedGet("/api/organization/type/get", {}, 60000);
    return response;
  } catch (error) {
    throw error;
  }
};

export const getIndustryTypes = async () => {
  try {
    const response = await cachedGet("/api/industry/type/get", {}, 60000);
    return response;
  } catch (error) {
    throw error;
  }
};

export const getJobNature = async () => {
  try {
    const response = await cachedGet("/api/job/getJobNature", {}, 60000);
    return response;
  } catch (error) {
    throw error;
  }
};

export const getDurationTypes = async () => {
  try {
    const response = await cachedGet("/api/job/durationTypes/get", {}, 60000);
    return response;
  } catch (error) {
    throw error;
  }
};

export const getDuration = async (payload) => {
  try {
    const response = await cachedGet("/api/getDuration", { params: payload }, 60000);
    return response;
  } catch (error) {
    throw error;
  }
};

export const getWorkPlaceType = async () => {
  try {
    const response = await cachedGet("/api/job/workplace-type/get", {}, 60000);
    return response;
  } catch (error) {
    throw error;
  }
};

export const getVenues = async () => {
  try {
    const response = await cachedGet("/api/venue/get", {}, 60000);
    return response;
  } catch (error) {
    throw error;
  }
};

export const addVenue = async (payload) => {
  try {
    const response = await api.post("/api/venue/create", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

export const getTeamMembers = async () => {
  try {
    const response = await api.get("/api/team-member/get");
    return response;
  } catch (error) {
    throw error;
  }
};

export const addTeamMember = async (payload) => {
  try {
    const response = await api.post("/api/team-member/create", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

export const deleteTeamMember = async (id) => {
  try {
    const response = await api.delete(`/api/team-member/delete/${id}`);
    return response;
  } catch (error) {
    throw error;
  }
};

export const getWorkPlaceLocation = async () => {
  try {
    const response = await api.get("/api/job/workLocation/get");
    return response;
  } catch (error) {
    throw error;
  }
};

const clientLocationCache = new Map();
const CLIENT_LOC_CACHE_TTL = 10 * 60 * 1000;

export const searchLocationsAPI = async (query = "", options = {}) => {
  const q = String(query || "").trim();
  const city = String(options?.city || "").trim();
  const state = String(options?.state || "").trim();
  const signal = options?.signal;

  const cacheKey = `${q.toLowerCase()}|${city.toLowerCase()}|${state.toLowerCase()}`;
  const cached = clientLocationCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CLIENT_LOC_CACHE_TTL) {
    return cached.data;
  }

  const saveCache = (data) => {
    if (Array.isArray(data) && data.length > 0) {
      clientLocationCache.set(cacheKey, { ts: Date.now(), data });
      if (clientLocationCache.size > 300) {
        const oldest = clientLocationCache.keys().next().value;
        clientLocationCache.delete(oldest);
      }
    }
    return data;
  };

  // Primary: fast cached backend endpoint (Photon osm_tag=place + Nominatim)
  try {
    const response = await api.get("/api/location/search", {
      params: {
        q,
        ...(city ? { city } : {}),
        ...(state ? { state } : {}),
      },
      timeout: 3500,
      ...(signal ? { signal } : {}),
    });
    if (response?.data?.success && Array.isArray(response?.data?.data) && response.data.data.length > 0) {
      return saveCache(response.data.data);
    }
  } catch (backendError) {
    if (backendError?.name === "CanceledError" || backendError?.code === "ERR_CANCELED") {
      throw backendError;
    }
    console.warn("Backend location search failed, trying fallback:", backendError.message);
  }

  // Fallback directly to Photon API (Indian geographic places only)
  try {
    const normCity = city.replace(/\b(rural|urban|district|suburban)\b/gi, "").replace(/\s+/g, " ").trim();
    const searchText = [q, normCity || state].filter(Boolean).join(" ").trim();
    if (!searchText || searchText.length < 2) return [];

    const photonRes = await fetch(
      `https://photon.komoot.io/api/?q=${encodeURIComponent(searchText)}&lang=en&lat=20.5937&lon=78.9629&bbox=68.1,6.5,97.4,35.7&osm_tag=place&limit=25`,
      signal ? { signal } : undefined
    );
    if (photonRes.ok) {
      const data = await photonRes.json();
      const stateLower = state.toLowerCase();
      const parsed = (data.features || []).map((f) => {
        const p = f.properties || {};
        if (!p.name) return null;
        const cc = (p.countrycode || '').trim().toUpperCase();
        const c = (p.country || '').trim().toLowerCase();
        if (cc !== 'IN' && c !== 'india') return null;
        if (p.osm_value === 'country') return null;
        if (stateLower && p.state && !p.state.toLowerCase().includes(stateLower)) return null;
        const name = p.name;
        const cityVal = p.city || p.county || p.district || '';
        const cityName = cityVal && cityVal.toLowerCase() !== name.toLowerCase() ? cityVal : (normCity || null);
        const st = p.state || '';
        const country = p.country || 'India';
        const postcode = p.postcode ? String(p.postcode).trim() : '';
        const fullParts = [name];
        if (cityName && !fullParts.some((x) => x.toLowerCase() === cityName.toLowerCase())) fullParts.push(cityName);
        if (st && !fullParts.some((x) => x.toLowerCase() === st.toLowerCase())) fullParts.push(st);
        if (country && !fullParts.some((x) => x.toLowerCase() === country.toLowerCase())) fullParts.push(country);
        const fullLabel = fullParts.join(', ');
        return {
          label: fullLabel,
          value: fullLabel,
          name,
          mainText: cityName ? `${name}, ${cityName}` : name,
          subText: [st, country].filter(Boolean).join(', ') || country || '',
          city: cityName || name,
          state: st,
          country,
          postcode,
        };
      }).filter(Boolean);
      return saveCache(parsed);
    }
  } catch (fallbackError) {
    if (fallbackError?.name === "AbortError") throw fallbackError;
    console.error("Direct photon fallback failed:", fallbackError);
  }
  return [];
};

export const reverseGeocodeAPI = async (lat, lon) => {
  // Primary: backend endpoint (sets proper User-Agent + caches + Photon fallback)
  try {
    const response = await api.get("/api/location/reverse", {
      params: { lat, lon },
      timeout: 5000,
    });
    if (response?.data?.success && response?.data?.data) {
      return response.data.data;
    }
  } catch (backendErr) {
    console.warn("Backend reverse geocode failed, trying direct fallback:", backendErr.message);
  }

  // Fallback 1: Photon reverse (CORS-friendly)
  try {
    const photonRes = await fetch(
      `https://photon.komoot.io/reverse?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&lang=en`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (photonRes.ok) {
      const data = await photonRes.json();
      const p = data?.features?.[0]?.properties || {};
      const city = p.city || p.county || p.district || "";
      const area = p.district && p.district !== city ? p.district : (p.name && p.name !== city ? p.name : "");
      const state = p.state || "";
      const pincode = p.postcode || "";
      if (city || state) return { city, state, area, pincode };
    }
  } catch {}

  // Fallback 2: Nominatim reverse
  const resp = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&accept-language=en`,
    { signal: AbortSignal.timeout(4500) }
  );
  if (resp.ok) {
    const data = await resp.json();
    const addr = data?.address || {};
    const city = addr.city || addr.town || addr.village || addr.state_district || addr.county || "";
    const area = addr.suburb || addr.neighbourhood || addr.quarter || addr.road || "";
    const state = addr.state || "";
    const pincode = addr.postcode || "";
    if (city || state) return { city, state, area, pincode };
  }

  return null;
};

export const getBenifitsData = async () => {
  try {
    const response = await api.get("/api/getBenefits");
    return response;
  } catch (error) {
    throw error;
  }
};

export const getGenderData = async () => {
  try {
    const response = await api.get("/api/getGender");
    return response;
  } catch (error) {
    throw error;
  }
};

export const getEligibilityData = async () => {
  try {
    const response = await api.get("/api/getEligibility");
    return response;
  } catch (error) {
    throw error;
  }
};

export const getYears = async () => {
  try {
    const response = await api.get("/api/getYears");
    return response;
  } catch (error) {
    throw error;
  }
};

export const getSalaryData = async () => {
  try {
    const response = await api.get("/api/getSalaryType");
    return response;
  } catch (error) {
    throw error;
  }
};

export const getSkillsData = async () => {
  try {
    const response = await api.get("/api/getSkills");
    return response;
  } catch (error) {
    throw error;
  }
};

export const getJobCategoryData = async (payload) => {
  try {
    const response = await cachedGet("/api/getJobCategories", { params: payload }, 120000);
    return response;
  } catch (error) {
    throw error;
  }
};

// job post (post api)

export const createJobPost = async (jobPostPayload) => {
  try {
    const response = await api.post("/api/jobPosting", jobPostPayload);
    return response;
  } catch (error) {
    throw error;
  }
};

// closing registration api

export const closeRegistration = async (token) => {
  try {
    const response = await api.put(
      "/api/registrationClose",
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return response;
  } catch (error) {
    throw error;
  }
};

// forgot pass

// Step 1: Send OTP
export const sendOtp = async (payload) => {
  try {
    const response = await api.post("/api/sendOTP", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// Send Email Verification OTP (Wizard / Profile)
export const verifyEmail = async (payload) => {
  try {
    const response = await api.post("/api/VerifyEmail", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// Step 2: Verify OTP
export const verifyOtp = async (payload) => {
  try {
    const response = await api.post("/api/verifyOTP", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// Step 3: Reset Password
export const forgotPassword = async (payload) => {
  try {
    const response = await api.put("/api/forgotPassword", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// insert profile

export const insertProfileData = async (payload) => {
  try {
    const response = await api.post("/api/insertProfile", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

export const getHrProfileData = async (userId) => {
  try {
    const response = await api.get(`/api/getHrProfile/${userId}`);
    return response;
  } catch (error) {
    throw error;
  }
};

export const insertHrProfileData = async (payload) => {
  try {
    const response = await api.post("/api/insertHrProfile", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// getJobPostByUserId

export const getJobPostByUserId = async (payload) => {
  try {
    const response = await api.get("/api/getJobPostByUserId", {
      params: payload,
    });
    return response;
  } catch (error) {
    throw error;
  }
};

// deleteJobPost

export const deleteJobPost = async (payload) => {
  try {
    const token = localStorage.getItem("AccessToken") || localStorage.getItem("token");
    const response = await api.delete("/api/deleteJobPost", {
      params: payload,
      data: payload,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    return response;
  } catch (error) {
    throw error;
  }
};

export const expireJobPost = async (payload) => {
  try {
    const token = localStorage.getItem("AccessToken") || localStorage.getItem("token");
    const response = await api.put("/api/registrationClose", payload, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    return response;
  } catch (error) {
    console.error("❌ Error expiring job:", error);
    throw error;
  }
};

export const makeJobActive = async (payload) => {
  try {
    const token = localStorage.getItem("AccessToken") || localStorage.getItem("token");
    const response = await api.put("/api/makeJobActive", payload, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    return response;
  } catch (error) {
    console.error("❌ Error making job active:", error);
    throw error;
  }
};

export const recordCandidateWhatsAppAPI = async (payload = { count: 1 }) => {
  try {
    const response = await api.post("/api/recruiter/candidates/record-whatsapp", payload);
    return response.data;
  } catch (error) {
    throw error;
  }
};

// getUserType

export const getUserTypeData = async () => {
  try {
    const response = await api.get("/api/getUserType");
    return response;
  } catch (error) {
    throw error;
  }
};

// updateResume

export const updateResume = async (payload) => {
  try {
    const response = await api.put("/api/updateResume", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// updateAbout

export const updateAbout = async (payload) => {
  try {
    const response = await api.put("/api/updateAbout", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// updateSkills

export const updateSkills = async (payload) => {
  try {
    const response = await api.put("/api/updateSkills", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// updateVisibility

export const updateVisibility = async (payload) => {
  try {
    const response = await api.put("/api/updateVisibility", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// insertProjects

export const insertProjects = async (payload) => {
  try {
    const response = await api.post("/api/insertProjects", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// updateProject

export const updateProject = async (payload) => {
  try {
    const response = await api.put("/api/updateProject", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// deleteProject

export const deleteProject = async (payload) => {
  try {
    const response = await api.delete("/api/deleteProject", {
      params: payload,
    });
    return response;
  } catch (error) {
    throw error;
  }
};

// updateSocialLinks

export const updateSocialLinks = async (payload) => {
  try {
    const response = await api.put("/api/updateSocialLinks", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// updateBasicDetails

export const updateBasicDetails = async (payload) => {
  try {
    const response = await api.put("/api/updateBasicDetails", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// updateEducation

export const updateEducation = async (payload) => {
  try {
    const response = await api.put("/api/updateEducation", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// insertEducation

export const insertEducation = async (payload) => {
  try {
    const response = await api.post("/api/insertEducation", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// deleteEducation

export const deleteEducation = async (payload) => {
  try {
    const response = await api.delete("/api/deleteEducation", {
      params: payload,
    });
    return response;
  } catch (error) {
    throw error;
  }
};

// insertExperience

export const insertExperience = async (payload) => {
  try {
    const response = await api.post("/api/insertExperience", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// updateExperience

export const updateExperience = async (payload) => {
  try {
    const response = await api.put("/api/updateExperience", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// deleteExperience

export const deleteExperience = async (payload) => {
  try {
    const response = await api.delete("/api/deleteExperience", {
      params: payload,
    });
    return response;
  } catch (error) {
    throw error;
  }
};

// getUserProfile

export const getUserProfile = async (payload) => {
  try {
    const response = await cachedGet("/api/getUserProfile", {
      params: payload,
    }, 60000);
    return response;
  } catch (error) {
    throw error;
  }
};

// getQualification

export const getQualification = async () => {
  try {
    const response = await api.get("/api/getQualification");
    return response;
  } catch (error) {
    throw error;
  }
};

// getCourses

export const getCourses = async () => {
  try {
    const response = await api.get("/api/getCourses");
    return response;
  } catch (error) {
    throw error;
  }
};

// getSpecialization

export const getSpecialization = async () => {
  try {
    const response = await api.get("/api/getSpecialization");
    return response;
  } catch (error) {
    throw error;
  }
};

// getColleges

export const getColleges = async () => {
  try {
    const response = await api.get("/api/getColleges");
    return response;
  } catch (error) {
    throw error;
  }
};

// getCourseType

export const getCourseType = async () => {
  try {
    const response = await api.get("/api/getCourseType");
    return response;
  } catch (error) {
    throw error;
  }
};

// getJobPosts

export const getJobPosts = async (payload) => {
  try {
    const response = (payload && (payload.id || payload.preview))
      ? await api.post("/api/getJobPosts", payload)
      : await cachedPost("/api/getJobPosts", payload, 20000);
    return response;
  } catch (error) {
    throw error;
  }
};

export const getSalaryRanges = async () => {
  try {
    const response = await cachedGet("/api/getSalaryRanges", {}, 300000);
    return response;
  } catch (error) {
    throw error;
  }
};

export const getLocationCounts = async () => {
  try {
    const response = await cachedGet("/api/getLocationCounts", {}, 300000);
    return response;
  } catch (error) {
    throw error;
  }
};

// applyForJob

export const applyForJob = async (payload) => {
  try {
    const response = await api.post("/api/applyForJob", payload);
    clearApiCache("/api/checkIsJobApplied");
    return response;
  } catch (error) {
    throw error;
  }
};

// getJobAppliedCandidates

export const getJobAppliedCandidates = async (payload) => {
  try {
    const response = await api.get("/api/getJobAppliedCandidates", {
      params: payload,
    });
    return response;
  } catch (error) {
    throw error;
  }
};

// getAllAppliedCandidates

export const getAllAppliedCandidates = async (payload) => {
  try {
    const response = await api.get("/api/getAllAppliedCandidates", {
      params: payload,
    });
    return response;
  } catch (error) {
    throw error;
  }
};

// checkIsJobApplied

export const checkIsJobApplied = async (payload) => {
  try {
    const response = await cachedGet("/api/checkIsJobApplied", {
      params: payload,
    }, 30000);
    return response;
  } catch (error) {
    throw error;
  }
};

// isProfileUpdated

export const isProfileUpdated = async (payload) => {
  try {
    const response = await cachedGet("/api/isProfileUpdated", {
      params: payload,
    }, 60000);
    return response;
  } catch (error) {
    throw error;
  }
};

// saveJobPost

export const saveJobPost = async (payload) => {
  try {
    const response = await api.post("/api/saveJobPost", payload);
    clearApiCache("/api/getSavedJobs");
    clearApiCache("/api/checkIsJobSaved");
    return response;
  } catch (error) {
    throw error;
  }
};

export const createJobAlert = async (payload) => {
  try {
    const response = await api.post("/api/createJobAlert", payload);
    return response.data;
  } catch (error) {
    throw error;
  }
};

// getBillingPlans

export const getBillingPlans = async (token) => {
  try {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const response = await api.get("/api/getBillingPlans", { headers });
    return response;
  } catch (error) {
    throw error;
  }
};

export const getPublicPricingPlans = async () => {
  try {
    const response = await api.get("/api/pricing/plans");
    return response;
  } catch (error) {
    throw error;
  }
};

// updateBillingPlan

export const updateBillingPlan = async (payload, token) => {
  try {
    const response = await api.put("/api/updateBillingPlan", payload, {
      headers: { Authorization: `Bearer ${token}` }
    });
    return response;
  } catch (error) {
    throw error;
  }
};

// getSavedJobs

export const getSavedJobs = async (payload) => {
  try {
    const response = await cachedGet("/api/getSavedJobs", {
      params: payload,
    }, 30000);
    return response;
  } catch (error) {
    throw error;
  }
};

// removeSavedJobs

export const removeSavedJobs = async (payload) => {
  try {
    const response = await api.delete("/api/removeSavedJobs", {
      params: payload,
    });
    clearApiCache("/api/getSavedJobs");
    clearApiCache("/api/checkIsJobSaved");
    return response;
  } catch (error) {
    throw error;
  }
};

// checkIsJobSaved

export const checkIsJobSaved = async (payload) => {
  try {
    const response = await cachedGet("/api/checkIsJobSaved", {
      params: payload,
    }, 30000);
    return response;
  } catch (error) {
    throw error;
  }
};

// updateProfileImage

export const updateProfileImage = async (payload) => {
  try {
    const response = await api.put("/api/updateProfileImage", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// updateBanner

export const updateBanner = async (payload) => {
  try {
    const response = await api.put("/api/updateBanner", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// getUserAppliedJobs

export const getUserAppliedJobs = async (payload) => {
  try {
    const response = await cachedGet("/api/userAppliedJobs", {
      params: payload,
    }, 15000);
    return response;
  } catch (error) {
    throw error;
  }
};

// searchByKeyword

export const searchByKeyword = async (payload) => {
  try {
    const response = await api.get("/api/searchByKeyword", {
      params: payload,
    });
    return response;
  } catch (error) {
    throw error;
  }
};

// updateJobBasicDetails

export const updateJobBasicDetails = async (payload) => {
  try {
    const response = await api.put("/api/updateJobBasicDetails", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// updateJobNature

export const updateJobNature = async (payload) => {
  try {
    const response = await api.put("/api/updateJobNature", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// updateEligibility

export const updateEligibility = async (payload) => {
  try {
    const response = await api.put("/api/updateEligibility", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// updateJobDescription

export const updateJobDescription = async (payload) => {
  try {
    const response = await api.put("/api/updateJobDescription", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// updateUserAppliedJobStatus

export const updateUserAppliedJobStatus = async (payload) => {
  try {
    const response = await api.put("/api/updateUserAppliedJobStatus", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// getUserJobPostStatus

export const getUserJobPostStatus = async (payload) => {
  try {
    const response = await api.get("/api/getUserJobPostStatus", {
      params: payload,
    });
    return response;
  } catch (error) {
    throw error;
  }
};

// changePassword

export const changePassword = async (payload) => {
  try {
    const response = await api.put("/api/changePassword", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// getAppliedCandidatesCount

export const getAppliedCandidatesCount = async (payload) => {
  try {
    const response = await api.get("/api/getAppliedCandidatesCount", {
      params: payload,
    });
    return response;
  } catch (error) {
    throw error;
  }
};

// StatsOfPost

export const StatsOfPost = async (payload) => {
  try {
    const response = await api.get("/api/StatsOfPost", {
      params: payload,
    });
    return response;
  } catch (error) {
    throw error;
  }
};

// getAllCandidateByRecruiter

export const getAllCandidateByRecruiter = async (payload) => {
  try {
    const response = await api.get("/api/getAllCandidateByRecruiter", {
      params: payload,
    });
    return response;
  } catch (error) {
    throw error;
  }
};

// dailyStreak

export const dailyStreak = async (payload) => {
  try {
    const response = await api.post("/api/dailyStreak", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// getDailyStreak

export const getDailyStreak = async (payload) => {
  try {
    const response = await api.get("/api/getDailyStreak", {
      params: payload,
    });
    return response;
  } catch (error) {
    throw error;
  }
};

// sendNotification (post notification)
export const sendNotification = async () => {
  try {
    const res = await api.post(
      "/api/broadcast-notification",
      {
        title: "New Job Post Created 🚀",
        body: "Check out the job post details and apply now!",
        link: "https://www.careerfast.in/",
        icon: "/favicon.png",
      }
    );
    return res.data;
  } catch (err) {
    console.error("❌ Error sending broadcast notification:", err);
    throw err;
  }
};


// subscribeTopic (FCM)
export const subscribeTopic = async (token) => {
  try {
    const res = await api.post(
      "/api/subscribe-topic",
      { token }
    );
    return res.data;
  } catch (err) {
    console.error("❌ Error subscribing to topic:", err);
    throw err;
  }
};

// recruiter notification + application save
export const userApplyJob = async (payload) => {
  try {
    const response = await api.post(
      "/api/applyJob",
      payload
    );
    return response;
  } catch (error) {
    console.error("❌ Error in applyJob:", error);
    throw error;
  }
};

// saveToken (store FCM token in backend)
export const saveToken = async (userId, token) => {
  try {
    const response = await api.post("/api/token/save-token", { userId, token });
    return response.data;
  } catch (error) {
    console.error("❌ Error saving token:", error);
    throw error;
  }
};


// ===================== EVENTS =====================

// Create Event
// ✅ Create Event (Base64 JSON)
export const createEvent = async (data) => {
  try {
    const res = await api.post(
      "/api/events",
      data
    );
    return res;
  } catch (error) {
    console.error("Error creating event:", error);
    throw error;
  }
};


// Get All Events
export const getAllEvents = async () => {
  try {
    const response = await api.get("/api/events");
    return response;
  } catch (error) {
    console.error("Error fetching events:", error);
    throw error;
  }
};

// Delete Event by ID
export const deleteEvent = async (id) => {
  try {
    const response = await api.delete(`/api/events/${id}`);
    return response;
  } catch (error) {
    console.error("Error deleting event:", error);
    throw error;
  }
};


// ===================== EVENT REGISTRATION =====================

// ✅ Register a user for an event
export const registerForEvent = async (payload) => {
  try {
    const response = await api.post("/api/event-registration/register", payload);
    return response;
  } catch (error) {
    console.error("❌ Error registering for event:", error);
    throw error;
  }
};

// ✅ Get all registered events for a specific user
export const getUserRegisteredEvents = async (userId) => {
  try {
    const response = await api.get(`/api/event-registration/user/${userId}`);
    return response;
  } catch (error) {
    console.error("❌ Error fetching user registered events:", error);
    throw error;
  }
};

// ✅ Check if a user is already registered for a specific event
export const checkIsRegistered = async (userId, eventId) => {
  try {
    const response = await api.get(`/api/event-registration/check`, {
      params: { userId, eventId },
    });
    return response;
  } catch (error) {
    console.error("❌ Error checking registration:", error);
    throw error;
  }
};


// ===================== WORKSHOPS =====================

// ✅ Create Workshop
export const createWorkshop = async (data) => {
  try {
    const res = await api.post(
      "/api/workshops",
      data
    );
    return res;
  } catch (error) {
    console.error("❌ Error creating workshop:", error);
    throw error;
  }
};

// ✅ Get All Workshops
export const getAllWorkshops = async () => {
  try {
    const response = await api.get("/api/workshops");
    return response;
  } catch (error) {
    console.error("❌ Error fetching workshops:", error);
    throw error;
  }
};

// ✅ Delete Workshop by ID
export const deleteWorkshop = async (id) => {
  try {
    const response = await api.delete(`/api/workshops/${id}`);
    return response;
  } catch (error) {
    console.error("❌ Error deleting workshop:", error);
    throw error;
  }
};


// ===================== WORKSHOP REGISTRATION =====================

// ✅ Register a user for a workshop
export const registerForWorkshop = async (payload) => {
  try {
    const response = await api.post("/api/workshop-registration/register", payload);
    return response;
  } catch (error) {
    console.error("❌ Error registering for workshop:", error);
    throw error;
  }
};

// ✅ Get all registered workshops for a specific user
export const getUserRegisteredWorkshops = async (userId) => {
  try {
    const response = await api.get(`/api/workshop-registration/user/${userId}`);
    return response;
  } catch (error) {
    console.error("❌ Error fetching user registered workshops:", error);
    throw error;
  }
};

// ✅ Check if a user is already registered for a specific workshop
export const checkIsRegisteredWorkshop = async (userId, workshopId) => {
  try {
    const response = await api.get(`/api/workshop-registration/check`, {
      params: { userId, workshopId },
    });
    return response;
  } catch (error) {
    console.error("❌ Error checking workshop registration:", error);
    throw error;
  }
};


// ===================== COURSES =====================

// ✅ Create Course (Base64)
export const createCourse = async (data) => {
  try {
    const res = await api.post("/api/courses", data, {
      headers: {
        "Content-Type": "application/json",
      },
    });
    return res.data;
  } catch (error) {
    console.error("❌ Error creating course:", error);
    throw error;
  }
};

// ✅ Get all Courses
export const getAllCourses = async (params) => {
  try {
    const response = await cachedGet("/api/courses", { params }, 60000);
    return response.data;
  } catch (error) {
    console.error("❌ Error fetching courses:", error);
    throw error;
  }
};

// ✅ Submit Website / Course Counselling Lead (bypass auth interceptor so expired tokens never block public leads)
export const submitWebsiteLead = async (payload) => {
  try {
    const response = await axios.post(`${resolveApiBaseUrl()}/api/websiteLead`, payload, {
      headers: { "Content-Type": "application/json" },
    });
    return response.data;
  } catch (error) {
    console.error("❌ Error submitting website lead:", error);
    throw error;
  }
};


// ===================== BLOGS =====================

// Add Blog
export const addBlog = async (data) => {
  try {
    const response = await api.post("/api/blogs/add", data);
    return response;
  } catch (error) {
    console.error("❌ Error adding blog:", error);
    throw error;
  }
};

// Update Blog
export const updateBlog = async (id, data) => {
  try {
    const response = await api.put(`/api/blogs/update/${id}`, data);
    return response;
  } catch (error) {
    console.error("❌ Error updating blog:", error);
    throw error;
  }
};

// Get All Blogs
export const getBlogs = async () => {
  try {
    const response = await cachedGet("/api/blogs/all-blogs", {}, 120000);
    return response;
  } catch (error) {
    console.error("❌ Error fetching blogs:", error);
    throw error;
  }
};

// Get Single Blog
export const getBlogById = async (id) => {
  try {
    const response = await api.get(`/api/blogs/${id}`);
    return response;
  } catch (error) {
    console.error("❌ Error fetching blog:", error);
    throw error;
  }
};

// Delete Blog
export const deleteBlog = async (id, userId) => {
  try {
    const response = await api.delete(`/api/blogs/delete/${id}`, { data: { userId } });
    return response;
  } catch (error) {
    console.error("❌ Error deleting blog:", error);
    throw error;
  }
};

// Competition Registration
export const sendCompetitionRegistration = async (payload) => {
  try {
    const response = await api.post("/api/competitionRegistration", payload);
    return response;
  } catch (error) {
    console.error("❌ Error sending competition registration:", error);
    throw error;
  }
};

// Mentor Query
export const sendMentorQuery = async (payload) => {
  try {
    const response = await api.post("/api/mentorQuery", payload);
    return response;
  } catch (error) {
    console.error("❌ Error sending mentor query:", error);
    throw error;
  }
};

export const getHomePageStats = async () => {
  try {
    const response = await cachedGet("/api/getHomePageStats", {}, 120000);
    return response;
  } catch (error) {
    console.error("❌ Error fetching home page stats:", error);
    throw error;
  }
};

export const getTrendingSearches = async () => {
  try {
    const response = await cachedGet("/api/getTrendingSearches", {}, 120000);
    return response;
  } catch (error) {
    console.error("❌ Error fetching trending searches:", error);
    throw error;
  }
};

export const getUniqueCompanies = async () => {
  try {
    const response = await cachedGet("/api/getUniqueCompanies", {}, 300000);
    return response;
  } catch (error) {
    console.error("❌ Error fetching unique companies:", error);
    throw error;
  }
};

export const getTopCompanies = async (params = {}) => {
  try {
    const response = await cachedGet("/api/getTopCompanies", { params }, 120000);
    return response;
  } catch (error) {
    console.error("❌ Error fetching top companies:", error);
    throw error;
  }
};

export const getSearchSuggestions = async (params = {}) => {
  try {
    const response = await cachedGet("/api/getSearchSuggestions", { params }, 60000);
    return response;
  } catch (error) {
    console.error("❌ Error fetching suggestions:", error);
    throw error;
  }
};

export const getSuperAdminDashboardStats = async (timeFilter, extraParams = {}) => {
  try {
    const response = await cachedGet("/api/superadmin/dashboard-stats", {
      params: { timeFilter, ...extraParams }
    }, 10000);
    return response;
  } catch (error) {
    throw error;
  }
};
export const updateJobStatus = async (payload) => {
  try {
    const response = await api.post("/api/updateJobStatus", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// HR Saved Candidates API
export const saveCandidateHR = async (payload) => {
  try {
    const response = await api.post("/api/job/saveCandidateHR", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

export const getSavedCandidatesHR = async () => {
  try {
    const response = await api.get("/api/job/getSavedCandidatesHR");
    return response;
  } catch (error) {
    throw error;
  }
};

export const removeSavedCandidateHR = async (candidate_id) => {
  try {
    const response = await api.delete("/api/job/removeSavedCandidateHR", {
      params: { candidate_id }
    });
    return response;
  } catch (error) {
    throw error;
  }
};


export const updateJobPosting = async (payload) => {
  try {
    const token = localStorage.getItem("AccessToken");
    if (!token) throw new Error("No AccessToken found");
    const response = await api.put("/api/updateJobPosting", payload, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response;
  } catch (error) {
    throw error;
  }
};

export const getPendingJobs = async (limit = 20, page = 1, extraParams = {}) => {
  try {
    const token = localStorage.getItem("AccessToken");
    if (!token) throw new Error("No AccessToken found");
    const response = await api.get("/api/getPendingJobs", {
      params: { limit, page, ...extraParams },
      headers: { Authorization: `Bearer ${token}` },
    });
    return response;
  } catch (error) {
    throw error;
  }
};

export const approveJobPost = async (id) => {
  try {
    const token = localStorage.getItem("AccessToken");
    if (!token) throw new Error("No AccessToken found");
    const response = await api.put(`/api/approveJob/${id}`, {}, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response;
  } catch (error) {
    throw error;
  }
};

export const approveAllPendingJobs = async () => {
  try {
    const token = localStorage.getItem("AccessToken");
    if (!token) throw new Error("No AccessToken found");
    const response = await api.put(`/api/approveAllJobs`, {}, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response;
  } catch (error) {
    throw error;
  }
};

export const rejectJobPost = async (id, reason) => {
  try {
    const token = localStorage.getItem("AccessToken");
    if (!token) throw new Error("No AccessToken found");
    const response = await api.put(`/api/rejectJob/${id}`, { reason }, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response;
  } catch (error) {
    throw error;
  }
};

export const getSettings = async () => {
  try {
    const response = await cachedGet("/api/settings/get", {}, 60000);
    return response;
  } catch (error) {
    throw error;
  }
};

export const updateSettings = async (payload) => {
  try {
    const token = localStorage.getItem("AccessToken");
    if (!token) throw new Error("No AccessToken found");
    const response = await api.put("/api/settings/update", payload, {
      headers: { Authorization: `Bearer ${token}` },
    });
    clearApiCache("/api/settings/get");
    return response;
  } catch (error) {
    throw error;
  }
};

export const getIntegrations = async () => {
  try {
    const token = localStorage.getItem("AccessToken");
    if (!token) throw new Error("No AccessToken found");
    const response = await api.get("/api/integrations/get", {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response;
  } catch (error) {
    throw error;
  }
};

export const updateIntegrations = async (payload) => {
  try {
    const token = localStorage.getItem("AccessToken");
    if (!token) throw new Error("No AccessToken found");
    const response = await api.put("/api/integrations/update", payload, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response;
  } catch (error) {
    throw error;
  }
};

export const updateUserStatus = async (id, payload) => {
  try {
    const token = localStorage.getItem("AccessToken");
    if (!token) throw new Error("No AccessToken found");
    const response = await api.put(`/api/user/status/${id}`, payload, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response;
  } catch (error) {
    throw error;
  }
};

export const deleteUser = async (id) => {
  try {
    const token = localStorage.getItem("AccessToken");
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const response = await api.delete(`/api/deleteUser/${id}`, { headers });
    return response;
  } catch (error) {
    throw error;
  }
};

export const updateCandidateProfileStatus = async (payload) => {
  try {
    const token = localStorage.getItem("AccessToken");
    if (!token) throw new Error("No AccessToken found");
    const response = await api.put("/api/candidate/profile-status", payload, {
      headers: { Authorization: `Bearer ${token}` },
    });
    clearApiCache("/api/getUserProfile");
    clearApiCache("/api/isProfileUpdated");
    return response;
  } catch (error) {
    throw error;
  }
};

export const deleteCandidateProfile = async () => {
  try {
    const token = localStorage.getItem("AccessToken");
    if (!token) throw new Error("No AccessToken found");
    const response = await api.delete("/api/candidate/profile", {
      headers: { Authorization: `Bearer ${token}` },
    });
    clearApiCache("/api/getUserProfile");
    clearApiCache("/api/isProfileUpdated");
    return response;
  } catch (error) {
    throw error;
  }
};

export const searchCandidatesAPI = async (payload) => {
  try {
    const response = await api.get("/api/candidates/search", { params: payload });
    return response;
  } catch (error) {
    throw error;
  }
};

export const getCandidateFilterOptionsAPI = async () => {
  try {
    const response = await api.get("/api/candidates/filter-options");
    return response;
  } catch (error) {
    throw error;
  }
};

export const lookupCompaniesAPI = async (query = "") => {
  try {
    const response = await api.get("/api/candidates/companies-lookup", { params: { query } });
    return response;
  } catch (error) {
    throw error;
  }
};


export const getCandidateFoldersAPI = async (params = {}) => {
  try {
    const query = new URLSearchParams(params).toString();
    const url = query ? `/api/candidates/folders?${query}` : "/api/candidates/folders";
    const response = await api.get(url);
    return response;
  } catch (error) {
    throw error;
  }
};

export const createCandidateFolderAPI = async (payload) => {
  try {
    const body = typeof payload === "string" ? { name: payload } : payload;
    const response = await api.post("/api/candidates/folders", body);
    return response;
  } catch (error) {
    throw error;
  }
};

export const updateCandidateFolderAPI = async (folderId, payload) => {
  try {
    const response = await api.put(`/api/candidates/folders/${folderId}`, payload);
    return response;
  } catch (error) {
    throw error;
  }
};

export const deleteCandidateFolderAPI = async (folderId) => {
  try {
    const response = await api.delete(`/api/candidates/folders/${folderId}`);
    return response;
  } catch (error) {
    throw error;
  }
};

export const getFolderCandidatesAPI = async (folderId, params = {}) => {
  try {
    const query = new URLSearchParams(params).toString();
    const url = query ? `/api/candidates/folders/${folderId}/candidates?${query}` : `/api/candidates/folders/${folderId}/candidates`;
    const response = await api.get(url);
    return response;
  } catch (error) {
    throw error;
  }
};

export const updateFolderCandidateStageAPI = async (folderId, candidateId, stage) => {
  try {
    const response = await api.put(`/api/candidates/folders/${folderId}/candidates/stage`, { candidateId, stage });
    return response;
  } catch (error) {
    throw error;
  }
};

export const removeCandidateFromFolderAPI = async (folderId, candidateId) => {
  try {
    const response = await api.delete(`/api/candidates/folders/${folderId}/candidates/${candidateId}`);
    return response;
  } catch (error) {
    throw error;
  }
};

export const addCandidatesToFolderAPI = async (folderIdentifier, candidateIds, stage = "prospect") => {
  try {
    const response = await api.post("/api/candidates/folders/add-candidates", { folderIdentifier, candidateIds, stage });
    return response;
  } catch (error) {
    throw error;
  }
};

// ==========================================
// 👑 Super Admin Plan Management APIs
// ==========================================
export const getAdminPlans = async () => {
  try {
    const response = await cachedGet("/api/admin/plans", {}, 20000);
    return response;
  } catch (error) {
    throw error;
  }
};

export const getAdminPlanById = async (id) => {
  try {
    const response = await cachedGet(`/api/admin/plans/${id}`, {}, 20000);
    return response;
  } catch (error) {
    throw error;
  }
};

export const createAdminPlan = async (payload) => {
  try {
    const response = await api.post("/api/admin/plans", payload);
    clearApiCache("/api/admin/plans");
    return response;
  } catch (error) {
    throw error;
  }
};

export const updateAdminPlan = async (id, payload) => {
  try {
    const response = await api.put(`/api/admin/plans/${id}`, payload);
    clearApiCache("/api/admin/plans");
    return response;
  } catch (error) {
    throw error;
  }
};

export const duplicateAdminPlan = async (id) => {
  try {
    const response = await api.post(`/api/admin/plans/${id}/duplicate`);
    clearApiCache("/api/admin/plans");
    return response;
  } catch (error) {
    throw error;
  }
};

export const toggleAdminPlanStatus = async (id, status) => {
  try {
    const response = await api.put(`/api/admin/plans/${id}/status`, { status });
    clearApiCache("/api/admin/plans");
    return response;
  } catch (error) {
    throw error;
  }
};

export const deleteAdminPlan = async (id) => {
  try {
    const response = await api.delete(`/api/admin/plans/${id}`);
    return response;
  } catch (error) {
    throw error;
  }
};

export const getAdminPlanSubscribers = async (id) => {
  try {
    const response = await api.get(`/api/admin/plans/${id}/subscribers`);
    return response;
  } catch (error) {
    throw error;
  }
};

// ==========================================
// 🏢 Super Admin Recruiter Management APIs
// ==========================================
export const getAdminRecruiters = async (params = {}) => {
  try {
    const response = await api.get("/api/admin/recruiters", { params });
    return response;
  } catch (error) {
    throw error;
  }
};

export const getAdminRecruiterDetails = async (id) => {
  try {
    const response = await api.get(`/api/admin/recruiters/${id}`);
    return response;
  } catch (error) {
    throw error;
  }
};

export const createAdminRecruiter = async (payload) => {
  try {
    const response = await api.post("/api/admin/recruiters", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

export const changeAdminRecruiterPlan = async (id, payload) => {
  try {
    const response = await api.post(`/api/admin/recruiters/${id}/change-plan`, payload);
    return response;
  } catch (error) {
    throw error;
  }
};

export const extendAdminRecruiterSubscription = async (id, payload) => {
  try {
    const response = await api.post(`/api/admin/recruiters/${id}/extend-subscription`, payload);
    return response;
  } catch (error) {
    throw error;
  }
};

export const updateAdminRecruiterCustomPlan = async (id, payload) => {
  return await api.post(`/api/admin/recruiters/${id}/custom-plan`, payload);
};

export const updateAdminRecruiterStatus = async (id, payload) => {
  try {
    const response = await api.put(`/api/admin/recruiters/${id}/status`, payload);
    return response;
  } catch (error) {
    throw error;
  }
};

export const resetAdminRecruiterPassword = async (id, payload) => {
  try {
    const response = await api.post(`/api/admin/recruiters/${id}/reset-password`, payload);
    return response;
  } catch (error) {
    throw error;
  }
};

export const toggleAdminRecruiterAutoApprove = async (id, payload) => {
  try {
    const response = await api.put(`/api/admin/recruiters/${id}/auto-approve`, payload);
    return response;
  } catch (error) {
    throw error;
  }
};

export const loginAsRecruiter = async (id) => {
  try {
    const response = await api.post(`/api/admin/recruiters/${id}/login-as`);
    return response;
  } catch (error) {
    throw error;
  }
};

export const deleteAdminRecruiter = async (id) => {
  try {
    const response = await api.delete(`/api/admin/recruiters/${id}`);
    return response;
  } catch (error) {
    throw error;
  }
};

export const getAdminMasterRecruiters = async (id) => {
  try {
    const response = await api.get(`/api/admin/recruiters/${id}/master-recruiters`);
    return response;
  } catch (error) {
    throw error;
  }
};

export const addAdminMasterRecruiter = async (id, payload) => {
  try {
    const response = await api.post(`/api/admin/recruiters/${id}/master-recruiters`, payload);
    return response;
  } catch (error) {
    throw error;
  }
};

export const updateAdminMasterRecruiterSeats = async (masterId, seats) => {
  try {
    const response = await api.put(`/api/admin/recruiters/master-recruiters/${masterId}/seats`, {
      allocated_seats: seats
    });
    return response;
  } catch (error) {
    throw error;
  }
};

export const getAdminSubscriptions = async (params = {}) => {
  try {
    const response = await api.get("/api/admin/subscriptions", { params });
    return response;
  } catch (error) {
    throw error;
  }
};

// ==========================================
// 🛡️ Super Admin User & Role Management API Service
// ==========================================
export const getAdminUsers = async (params = {}) => {
  try {
    const response = await api.get("/api/admin/users", { params });
    return response;
  } catch (error) {
    throw error;
  }
};

export const getAdminUserById = async (id) => {
  try {
    const response = await api.get(`/api/admin/users/${id}`);
    return response;
  } catch (error) {
    throw error;
  }
};

export const createAdminUser = async (payload) => {
  try {
    const response = await api.post("/api/admin/users", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

export const updateAdminUser = async (id, payload) => {
  try {
    const response = await api.put(`/api/admin/users/${id}`, payload);
    return response;
  } catch (error) {
    throw error;
  }
};

export const toggleAdminUserStatus = async (id, is_active) => {
  try {
    const response = await api.put(`/api/admin/users/${id}/status`, { is_active });
    return response;
  } catch (error) {
    throw error;
  }
};

export const resetAdminUserPassword = async (id, new_password) => {
  try {
    const response = await api.post(`/api/admin/users/${id}/reset-password`, { new_password });
    return response;
  } catch (error) {
    throw error;
  }
};

export const deleteAdminUser = async (id) => {
  try {
    const response = await api.delete(`/api/admin/users/${id}`);
    return response;
  } catch (error) {
    throw error;
  }
};

// ==========================================
// 🛡️ Dynamic Admin Roles & Permissions Service
// ==========================================
export const getAdminRoles = async () => {
  try {
    const response = await api.get("/api/admin/roles");
    return response;
  } catch (error) {
    throw error;
  }
};

export const getAdminRoleById = async (id) => {
  try {
    const response = await api.get(`/api/admin/roles/${id}`);
    return response;
  } catch (error) {
    throw error;
  }
};

export const createAdminRole = async (payload) => {
  try {
    const response = await api.post("/api/admin/roles", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

export const updateAdminRole = async (id, payload) => {
  try {
    const response = await api.put(`/api/admin/roles/${id}`, payload);
    return response;
  } catch (error) {
    throw error;
  }
};

export const deleteAdminRole = async (id) => {
  try {
    const response = await api.delete(`/api/admin/roles/${id}`);
    return response;
  } catch (error) {
    throw error;
  }
};



// ==========================================
// 👥 Recruiter Team & Sub-Recruiter API Service
// ==========================================
export const getRecruiterTeam = async (params = {}) => {
  try {
    const response = await api.get("/api/recruiter/team", { params });
    return response;
  } catch (error) {
    throw error;
  }
};

export const createSubRecruiter = async (payload) => {
  try {
    const response = await api.post("/api/recruiter/team", payload);
    return response;
  } catch (error) {
    throw error;
  }
};

export const updateSubRecruiterPermissions = async (id, payload) => {
  try {
    const response = await api.put(`/api/recruiter/team/${id}/permissions`, payload);
    return response;
  } catch (error) {
    throw error;
  }
};

export const toggleSubRecruiterStatus = async (id, status) => {
  try {
    const response = await api.patch(`/api/recruiter/team/${id}/status`, { status });
    return response;
  } catch (error) {
    throw error;
  }
};

export const deleteSubRecruiter = async (id) => {
  try {
    const response = await api.delete(`/api/recruiter/team/${id}`);
    return response;
  } catch (error) {
    throw error;
  }
};

export const getAdminRecruiterTeam = async (recruiterId) => {
  try {
    const response = await api.get(`/api/admin/recruiters/${recruiterId}/team`);
    return response;
  } catch (error) {
    throw error;
  }
};

export const createAdminSubRecruiter = async (recruiterId, payload) => {
  try {
    const response = await api.post(`/api/admin/recruiters/${recruiterId}/team`, payload);
    return response;
  } catch (error) {
    throw error;
  }
};

// ==========================================
// 🎫 Support Tickets APIs
// ==========================================
export const createSupportTicket = async (ticketData) => {
  try {
    const response = await api.post('/api/support/tickets', ticketData);
    return response;
  } catch (error) {
    throw error;
  }
};

export const getSupportTickets = async (params = {}) => {
  try {
    const response = await api.get('/api/support/tickets', { params });
    return response;
  } catch (error) {
    throw error;
  }
};

export const getSupportTicketStats = async () => {
  try {
    const response = await api.get('/api/support/tickets/stats');
    return response;
  } catch (error) {
    throw error;
  }
};

export const getSupportTicketById = async (id) => {
  try {
    const response = await api.get(`/api/support/tickets/${id}`);
    return response;
  } catch (error) {
    throw error;
  }
};

export const updateSupportTicketStatus = async (id, status) => {
  try {
    const response = await api.put(`/api/support/tickets/${id}/status`, { status });
    return response;
  } catch (error) {
    throw error;
  }
};

export const addSupportTicketMessage = async (id, messageData) => {
  try {
    const response = await api.post(`/api/support/tickets/${id}/messages`, messageData);
    return response;
  } catch (error) {
    throw error;
  }
};

export const deleteSupportTicket = async (id) => {
  try {
    const response = await api.delete(`/api/support/tickets/${id}`);
    return response;
  } catch (error) {
    throw error;
  }
};


// Worldwide Job Roles & Locations & Skills & Companies Third-Party APIs
export {
  fetchWorldwideJobRoles,
  fetchWorldwideLocations,
  fetchWorldwideSkills,
  fetchWorldwideCompanies,
  getInitialJobRoles,
  getInitialLocations,
  getInitialSkills,
  getInitialCompanies,
  POPULAR_WORLDWIDE_JOB_ROLES,
  POPULAR_WORLDWIDE_LOCATIONS,
  POPULAR_WORLDWIDE_SKILLS,
  POPULAR_WORLDWIDE_COMPANIES,
  SKILL_CATEGORIES,
} from "../Common/worldwideDataService";


// ==========================================
// ⚡ Naukri-style Nvites (Job Invitations) APIs
// ==========================================
export const getCandidateNvitesAPI = async (params = {}) => {
  try {
    const response = await cachedGet("/api/nvites/candidate", { params }, 30000);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const markNviteViewedAPI = async (id) => {
  try {
    const response = await api.post(`/api/nvites/${id}/view`);
    clearApiCache("/api/nvites/candidate");
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const acceptNviteAPI = async (id) => {
  try {
    const response = await api.post(`/api/nvites/${id}/accept`);
    clearApiCache("/api/nvites/candidate");
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const declineNviteAPI = async (id, payload = {}) => {
  try {
    const response = await api.post(`/api/nvites/${id}/decline`, payload);
    clearApiCache("/api/nvites/candidate");
    return response.data;
  } catch (error) {
    throw error;
  }
};

// ==========================================
// 🚀 Bulk Candidate Upload APIs
// ==========================================
export const previewBulkCandidates = async (formData) => {
  try {
    const response = await api.post("/api/admin/bulk-upload-candidates/preview", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const uploadBulkCandidates = async (payload, isFormData = true) => {
  try {
    const config = isFormData
      ? { headers: { "Content-Type": "multipart/form-data" } }
      : {};
    const response = await api.post("/api/admin/bulk-upload-candidates", payload, config);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const downloadCandidateTemplateUrl = (type = "standard") => {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL || process.env.REACT_APP_API_URL || "https://www.careerfast.in";
  return `${baseUrl}/api/admin/bulk-upload-candidates/sample-template?type=${type}`;
};

export const getBulkEmailStatus = async (jobId) => {
  try {
    const response = await api.get(`/api/admin/bulk-upload-candidates/email-status/${jobId}`);
    return response.data;
  } catch (error) {
    throw error;
  }
};
