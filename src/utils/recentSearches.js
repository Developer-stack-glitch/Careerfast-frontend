/**
 * Utility for managing user's recent job searches dynamically in CareerFast
 */
import { getJobPosts } from "../ApiService/action";

const RECENT_SEARCHES_KEY = "careerfast_recent_searches";
const MAX_RECENT_SEARCHES = 6;
export const RECENT_SEARCHES_EVENT = "careerfast_recent_searches_updated";

/**
 * Get all saved recent searches from localStorage
 */
export const getRecentSearches = () => {
    if (typeof window === "undefined") return [];
    try {
        const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        console.error("Error reading recent searches from localStorage:", e);
        return [];
    }
};

/**
 * Build human-readable display label from search criteria
 */
export const buildSearchLabel = ({ skills = "", location = "", experience = "", duration = "", job_nature = "", searchType = "" }) => {
    const cleanSkills = (skills || "").trim();
    const cleanLoc = (location || "").trim();
    const cleanExp = experience !== null && experience !== undefined ? String(experience).trim() : "";
    const cleanDur = (duration || "").trim();
    const cleanNature = (job_nature || "").trim();
    const isInternship = cleanExp.toLowerCase() === "internship" || cleanNature.toLowerCase() === "internship";

    if (searchType === "course") {
        return cleanSkills ? `course: ${cleanSkills}` : "Short term courses";
    }

    if (cleanSkills && cleanLoc) {
        return `${cleanSkills}, ${cleanLoc}`;
    }

    if (cleanSkills) {
        if (isInternship) return cleanDur ? `internship, ${cleanSkills} (${cleanDur})` : `internship, ${cleanSkills}`;
        if (cleanExp) {
            const expLabel = cleanExp === "0" ? "Fresher" : `${cleanExp} ${cleanExp === "1" ? "Year" : "Years"}`;
            return `${cleanSkills} (${expLabel})`;
        }
        return cleanSkills;
    }

    if (cleanLoc) {
        if (isInternship) return cleanDur ? `internship (${cleanDur}), ${cleanLoc}` : `internship, ${cleanLoc}`;
        return `jobs, ${cleanLoc}`;
    }

    if (cleanDur && isInternship) {
        return `internship (${cleanDur})`;
    }

    if (cleanExp) {
        if (isInternship) return "internship";
        if (cleanExp === "0") return "jobs, Fresher";
        return `jobs (${cleanExp} Yrs Exp)`;
    }

    if (cleanNature) {
        return cleanNature.toLowerCase() === "internship" ? "internship" : "jobs";
    }

    return "Recent Search";
};

/**
 * Build job-filter URL from search criteria
 */
export const buildSearchUrl = ({ skills = "", skillsList = null, location = "", experience = "", duration = "", job_nature = "", searchType = "", urlOverride = "" }) => {
    if (urlOverride) return urlOverride;

    const cleanSkillsList = Array.isArray(skillsList)
        ? skillsList.map(s => String(s || "").trim()).filter(Boolean)
        : [];
    const cleanSkills = (skills || "").trim();
    const cleanLoc = (location || "").trim();
    const cleanExp = experience !== null && experience !== undefined ? String(experience).trim() : "";
    const cleanDur = (duration || "").trim();
    const cleanNature = (job_nature || "").trim();

    if (searchType === "course") {
        const courseParams = cleanSkillsList.length > 0
            ? cleanSkillsList.map(s => `q=${encodeURIComponent(s)}`)
            : (cleanSkills ? [`q=${encodeURIComponent(cleanSkills)}`] : []);
        return `/courses${courseParams.length > 0 ? `?${courseParams.join("&")}` : ""}`;
    }

    const queryParams = [];
    if (cleanSkillsList.length > 0) {
        cleanSkillsList.forEach(s => queryParams.push(`q=${encodeURIComponent(s)}`));
    } else if (cleanSkills) {
        queryParams.push(`q=${encodeURIComponent(cleanSkills)}`);
    }
    if (cleanLoc) {
        cleanLoc.split(",").map(l => l.trim()).filter(Boolean).forEach(l => {
            queryParams.push(`l=${encodeURIComponent(l)}`);
        });
    }
    if (cleanExp) {
        if (cleanExp.toLowerCase() === "internship") {
            queryParams.push(`job_nature=Internship`);
        } else {
            queryParams.push(`experience=${encodeURIComponent(cleanExp)}`);
        }
    } else if (cleanNature) {
        queryParams.push(`job_nature=${encodeURIComponent(cleanNature)}`);
    }
    if (cleanDur) {
        queryParams.push(`duration=${encodeURIComponent(cleanDur)}`);
    }

    return `/job-filter?${queryParams.join("&")}`;
};

/**
 * Fetch live matching jobs count for a search item
 */
export const fetchLiveCountForSearch = async (item) => {
    if (!item || item.searchType === "course") return null;
    try {
        const payload = { limit: 1 };
        if (Array.isArray(item.skillsList) && item.skillsList.length > 0) {
            payload.searchTerms = item.skillsList;
            payload.searchTerm = item.skillsList.join(", ");
        } else if (item.skills && item.skills.trim()) {
            payload.searchTerm = item.skills.trim();
        }
        if (item.location && item.location.trim()) {
            const locArray = item.location.split(",").map(l => l.trim()).filter(Boolean);
            if (locArray.length > 0) payload.work_location = locArray;
        }
        if (item.experience !== null && item.experience !== undefined && item.experience !== "") {
            const expStr = String(item.experience).toLowerCase();
            if (expStr === "internship") {
                payload.job_nature = "Internship";
            } else {
                payload.experience = String(item.experience);
            }
        }
        if (item.duration) {
            payload.duration_period = item.duration;
        }
        if (item.job_nature) {
            payload.job_nature = item.job_nature;
        }

        const res = await getJobPosts(payload);
        const total = res?.data?.data?.meta?.total ?? res?.data?.meta?.total ?? res?.data?.total;
        if (typeof total === "number") {
            return total;
        }
        return null;
    } catch (e) {
        console.warn("Could not fetch live count for search:", item.label, e);
        return null;
    }
};

/**
 * Save a new search criteria to recent searches dynamically
 */
export const saveRecentSearch = ({ skills = "", skillsList = null, location = "", experience = "", duration = "", job_nature = "", searchType = "", urlOverride = "", count = null }) => {
    if (typeof window === "undefined") return [];

    const cleanSkillsList = Array.isArray(skillsList)
        ? skillsList.map(s => String(s || "").trim()).filter(Boolean)
        : [];
    const cleanSkills = (skills || "").trim() || cleanSkillsList.join(", ");
    const cleanLoc = (location || "").trim();
    const cleanExp = experience !== null && experience !== undefined ? String(experience).trim() : "";
    const cleanDur = (duration || "").trim();
    const cleanNature = (job_nature || "").trim();

    if (!cleanSkills && !cleanLoc && !cleanExp && !cleanDur && !cleanNature) return [];

    const label = buildSearchLabel({ skills: cleanSkills, location: cleanLoc, experience: cleanExp, duration: cleanDur, job_nature: cleanNature, searchType });
    const url = buildSearchUrl({ skills: cleanSkills, skillsList: cleanSkillsList, location: cleanLoc, experience: cleanExp, duration: cleanDur, job_nature: cleanNature, searchType, urlOverride });

    try {
        const existing = getRecentSearches();

        // Deduplicate against existing by label (case-insensitive) or url
        const normLabel = label.toLowerCase();
        const filtered = existing.filter(item => {
            const itemLabel = (item.label || "").toLowerCase();
            return itemLabel !== normLabel && item.url !== url;
        });

        const newEntry = {
            id: `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            label,
            skills: cleanSkills,
            ...(cleanSkillsList.length > 0 ? { skillsList: cleanSkillsList } : {}),
            location: cleanLoc,
            experience: cleanExp,
            duration: cleanDur,
            job_nature: cleanNature,
            ...(searchType ? { searchType } : {}),
            url,
            count: typeof count === "number" ? count : null,
            isNew: true,
            isUserRecent: true,
            timestamp: Date.now()
        };

        const updated = [newEntry, ...filtered].slice(0, MAX_RECENT_SEARCHES);
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));

        window.dispatchEvent(new CustomEvent(RECENT_SEARCHES_EVENT, { detail: updated }));

        // Asynchronously update count if not provided
        if (newEntry.count === null && searchType !== "course") {
            fetchLiveCountForSearch(newEntry).then(liveCount => {
                if (typeof liveCount === "number") {
                    updateRecentSearchCount(newEntry.id, liveCount);
                }
            }).catch(() => {});
        }

        return updated;
    } catch (e) {
        console.error("Error saving recent search:", e);
        return [];
    }
};

/**
 * Update the count of an existing recent search entry
 */
export const updateRecentSearchCount = (id, count) => {
    if (typeof window === "undefined" || !id || typeof count !== "number") return;
    try {
        const existing = getRecentSearches();
        let changed = false;
        const updated = existing.map(item => {
            if (item.id === id && item.count !== count) {
                changed = true;
                return { ...item, count };
            }
            return item;
        });
        if (changed) {
            localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
            window.dispatchEvent(new CustomEvent(RECENT_SEARCHES_EVENT, { detail: updated }));
        }
    } catch (e) {
        console.error("Error updating recent search count:", e);
    }
};

/**
 * Remove an individual search from recent searches
 */
export const removeRecentSearch = (idOrLabel) => {
    if (typeof window === "undefined" || !idOrLabel) return [];
    try {
        const existing = getRecentSearches();
        const updated = existing.filter(item => item.id !== idOrLabel && item.label !== idOrLabel);
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
        window.dispatchEvent(new CustomEvent(RECENT_SEARCHES_EVENT, { detail: updated }));
        return updated;
    } catch (e) {
        console.error("Error removing recent search:", e);
        return [];
    }
};

/**
 * Clear all recent searches
 */
export const clearRecentSearches = () => {
    if (typeof window === "undefined") return;
    try {
        localStorage.removeItem(RECENT_SEARCHES_KEY);
        window.dispatchEvent(new CustomEvent(RECENT_SEARCHES_EVENT, { detail: [] }));
    } catch (e) {
        console.error("Error clearing recent searches:", e);
    }
};

