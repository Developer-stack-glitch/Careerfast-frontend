import { CHENNAI_AREAS, BANGALORE_AREAS } from "./TrainingModeSelect";

const CHENNAI_LOCATIONS = Object.fromEntries(CHENNAI_AREAS.map((a) => [a.value, a.fullLabel]));
const BANGALORE_LOCATIONS = Object.fromEntries(BANGALORE_AREAS.map((a) => [a.value, a.fullLabel]));

/** Creates a blank course counselling / advisor lead form state. */
export function createEmptyCounsellingForm(courseTitle = "") {
    return {
        name: "",
        email: "",
        phone: "",
        trainingMode: "Training Mode",
        course: courseTitle,
        comments: "",
    };
}

/** Builds the website lead submission payload expected by submitWebsiteLead. */
export function buildWebsiteLeadPayload({
    name,
    phone,
    email,
    course,
    comments,
    trainingMode,
    fallbackCourse = "",
}) {
    const mode = String(trainingMode || "").trim();
    let training = "";
    let location = "";
    let corporate_training = "No";

    if (mode === "online") {
        training = "Online Training";
    } else if (mode === "corporate") {
        training = "Corporate Training";
        corporate_training = "Yes";
    } else if (CHENNAI_LOCATIONS[mode]) {
        training = "Classroom Training";
        location = CHENNAI_LOCATIONS[mode];
    } else if (BANGALORE_LOCATIONS[mode]) {
        training = "Classroom Training";
        location = BANGALORE_LOCATIONS[mode];
    }

    return {
        name: String(name || "").trim(),
        phone: String(phone || "").trim(),
        email: String(email || "").trim(),
        course: String(course || fallbackCourse || "").trim(),
        comments: String(comments || "").trim(),
        location,
        training,
        domain_origin: "careerfast.in",
        corporate_training,
    };
}
