import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { Link, useLocation, useNavigate } from "react-router-dom";
import "./Upload.css";
import { getStoredProfile, inferDomain, studioDefaults } from "./discoveryQuiz";

// Length options; 30-60 s is only in the top plan.
const LENGTH_OPTIONS = [
  { id: "10-20", label: "10-20 s", seconds: 15 },
  { id: "20-30", label: "20-30 s", seconds: 25 },
  { id: "30-60", label: "30-60 s", seconds: 45, topPlanOnly: true },
];

const CODE_LINES = [
  "import { flowEngine, adPipeline } from '@flow/core';",
  "const studio = await flowEngine.mountWorkspace({ tier: activeTier });",
  "CREATIVE_DIRECTOR: Multi-concept engine armed [OK]",
  "UNIQUENESS_ENGINE: Brand history index ready [OK]",
  "SIMILARITY_CHECK: Guardrails active [READY]",
  "0x9A1C44: prototype_sandbox_online",
];

const PIPELINE_BY_MODE = {
  A: [
    {
      id: "user_input",
      title: "User Input",
      detail: "Source video + Product, Brand, Target audience & Objective",
    },
    {
      id: "creative_director",
      title: "AI Creative Director",
      detail: "Generates multiple re-edit & hook concepts from source footage",
    },
    {
      id: "uniqueness_engine",
      title: "Uniqueness Engine",
      detail: "Compares re-edit concepts against brand video history",
    },
    {
      id: "video_generation",
      title: "AI Video Generation",
      detail: "Cuts scenes, applies AI edits, music & transitions on footage",
    },
    {
      id: "similarity_check",
      title: "Similarity Check",
      detail: "Accepts cut or flags creative modifications for re-pacing",
    },
  ],
  B: [
    {
      id: "user_input",
      title: "User Input",
      detail: "Product, Brand, Target audience, Objective & spoken video",
    },
    {
      id: "creative_director",
      title: "AI Creative Director",
      detail: "Generates multiple script & visual delivery concepts",
    },
    {
      id: "uniqueness_engine",
      title: "Uniqueness Engine",
      detail: "Compares script & angle against past brand videos",
    },
    {
      id: "video_generation",
      title: "AI Video Generation",
      detail: "Builds spoken-script scenes, B-roll edits, music & transitions",
    },
    {
      id: "similarity_check",
      title: "Similarity Check",
      detail: "Accepts delivery or requests hook/visual modifications",
    },
  ],
  C: [
    {
      id: "user_input",
      title: "User Input",
      detail: "Product, Brand, Target audience & Objective (zero upload)",
    },
    {
      id: "creative_director",
      title: "AI Creative Director",
      detail: "Generates multiple standalone ad concepts from brief",
    },
    {
      id: "uniqueness_engine",
      title: "Uniqueness Engine",
      detail: "Checks concept novelty against brand video history",
    },
    {
      id: "video_generation",
      title: "AI Video Generation",
      detail: "Synthesizes full scenes, cuts, music & transitions from scratch",
    },
    {
      id: "similarity_check",
      title: "Similarity Check",
      detail: "Accepts concept or applies creative modifications automatically",
    },
  ],
};

const MODES_CONFIG = [
  {
    id: "A",
    code: "Mode A",
    accent: "emerald",
    title: "VIDEO-TO-VIDEO",
    short: "Re-edit existing video into fresh concepts.",
    accept: "video/*,audio/*",
  },
  {
    id: "B",
    code: "Mode B",
    accent: "cyan",
    title: "PROMPT-TO-VIDEO",
    short: "Script concepts, read on camera, AI edit & polish.",
    accept: "video/*,audio/*",
  },
  {
    id: "C",
    code: "Mode C",
    accent: "violet",
    title: "100% AI PROMPT-TO-VIDEO",
    short: "Full concept-to-video generation with no upload.",
    accept: "",
  },
];

// Same values as the brief in generator/references/script.schema.json.
const OBJECTIVE_OPTIONS = [
  "Get clients",
  "Get leads",
  "Build trust",
  "Launch an offer",
  "Grow followers",
];

const MUSIC_TRACKS = [
  {
    id: "pulse_drive",
    title: "Pulse Drive (Electronic / Ad Cut)",
    bpm: "124 BPM",
    vibe: "High-energy momentum & crisp transitions",
  },
  {
    id: "clean_minimal",
    title: "Clean Glass Synth",
    bpm: "108 BPM",
    vibe: "Modern product clarity & smooth pacing",
  },
  {
    id: "bold_percussion",
    title: "Sub & Snappy Percussion",
    bpm: "130 BPM",
    vibe: "Strong hook impact & retention",
  },
];

const AUDIENCE_OPTIONS = [
  "Small Businesses",
  "Startups",
  "Growing Brands",
  "E-commerce Brands",
  "Personal Brands",
  "Marketing Agencies",
  "Content Creators",
  "Influencers",
  "Fashion & Beauty Brands",
  "Luxury Brands",
  "Restaurants & Hospitality",
  "Real Estate Agencies",
  "Fitness & Wellness Brands",
  "Tech Startups",
  "SaaS Companies",
  "Entrepreneurs",
  "Marketing Managers",
  "Brand Owners",
  "Business Founders",
  "Custom",
];

const DOMAIN_OPTIONS = [
  "Fashion & Apparel",
  "Beauty & Cosmetics",
  "Food & Beverage",
  "Hospitality & Tourism",
  "Real Estate",
  "Technology & Software",
  "Health & Wellness",
  "Fitness & Sports",
  "Automotive",
  "Education & E-learning",
  "Finance & Fintech",
  "Retail & E-commerce",
  "Entertainment & Media",
  "Travel & Lifestyle",
  "Luxury & Premium Goods",
  "Home & Interior Design",
  "Architecture & Construction",
  "Events & Experiences",
  "Personal Care",
  "Professional Services",
  "Custom",
];

function getStoredUser() {
  try {
    const raw = localStorage.getItem("flow_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getStoredConcept() {
  try {
    const raw = localStorage.getItem("flow_selected_concept");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function normalizeSubscription(rawUser) {
  const isLoggedIn = Boolean(rawUser?.isLoggedIn);
  const rawTier = String(
    rawUser?.tier || rawUser?.subscription || rawUser?.plan || ""
  ).trim();

  const lower = rawTier.toLowerCase();
  const isPro =
    lower === "pro" ||
    lower.includes("pro ") ||
    lower.endsWith(" pro") ||
    lower === "pro_plan";

  const isBasic =
    (lower === "basic" ||
      lower === "basic_plan" ||
      lower === "basic tier" ||
      lower === "basic subscription") &&
    !lower.includes("demo");

  const hasValidSubscription = isPro || isBasic;
  const normalizedTierLabel = isPro
    ? "Pro"
    : isBasic
    ? "Basic"
    : rawTier || "None";

  return {
    isLoggedIn,
    isPro,
    isBasic,
    hasValidSubscription,
    tierLabel: normalizedTierLabel,
  };
}

function formatSelectionList(selectedList, customText, fallbackLabel) {
  const mapped = selectedList
    .map((item) => (item === "Custom" ? customText.trim() : item))
    .filter(Boolean);
  return mapped.length > 0 ? mapped.join(", ") : fallbackLabel;
}

function buildCreativeConcepts({
  modeId,
  brand,
  product,
  audienceText,
  domainText,
  objective,
  promptText,
  tone,
  customRevisionInput,
}) {
  const baseAngle = promptText.trim() || `${objective} for ${audienceText}`;
  const angle = customRevisionInput.trim()
    ? `${baseAngle} • Custom tweak: ${customRevisionInput.trim()}`
    : baseAngle;

  if (modeId === "A") {
    return [
      {
        name: "Concept 1 • Pattern-Interrupt Re-Cut",
        summary: `Re-sequences ${product} moments from source clip for ${objective} (${tone}).`,
      },
      {
        name: "Concept 2 • Proof-First Remix",
        summary: `Leads with strongest ${domainText} visual proof for ${audienceText}; ${angle}.`,
      },
      {
        name: "Concept 3 • Fast-Transition Loop",
        summary: `Tightens cuts and adds dynamic transitions around ${brand} (${objective}).`,
      },
    ];
  }

  if (modeId === "B") {
    return [
      {
        name: "Concept 1 • Direct-to-Camera Authority",
        summary: `Spoken ${tone.toLowerCase()} opener introducing ${product} to ${audienceText} for ${objective}.`,
      },
      {
        name: "Concept 2 • Problem-to-Proof Walk",
        summary: `Pairs spoken lines with visual demonstrations in ${domainText}; ${angle}.`,
      },
      {
        name: "Concept 3 • Objection Buster",
        summary: `Addresses top hesitation for ${audienceText} before ${brand} call-to-action.`,
      },
    ];
  }

  return [
    {
      name: "Concept 1 • AI Visual Storyboard",
      summary: `Generates full scene-by-scene ${domainText} narrative for ${product} (${objective}).`,
    },
    {
      name: "Concept 2 • High-Contrast Hook & Demo",
      summary: `AI-synthesized hook + product showcase tailored to ${audienceText}; ${angle}.`,
    },
    {
      name: "Concept 3 • Dynamic Rhythm Cut",
      summary: `Beat-synced AI scenes, music & transitions built for ${tone} ${objective}.`,
    },
  ];
}

function buildGeneratedScriptText({
  modeId,
  brandName,
  productName,
  audienceText,
  domainText,
  objective,
  promptText,
  tone,
  effectiveDuration,
}) {
  const brand = brandName.trim() || "FLOW";
  const product = productName.trim() || `${domainText} Offer`;
  const angle = promptText.trim() || `${objective} (${tone})`;
  const sec = Math.max(5, Number(effectiveDuration) || 30);
  const mid = Math.max(8, Math.floor(sec * 0.7));

  if (modeId === "A") {
    return [
      `Re-Cut Hook: "${brand} reframes ${product} for ${audienceText} — ${angle}."`,
      `Remix & Music (${mid}s): "AI cuts, transitions & ${tone.toLowerCase()} soundtrack."`,
      `Objective (${objective}, ${sec}s): "Take action with ${brand}."`,
    ].join("\n");
  }

  return [
    `Hook: "${brand} presents ${product} for ${audienceText} — ${angle}."`,
    `Core (${domainText}, ${mid}s): "Show ${product} impact in ${tone.toLowerCase()} pacing."`,
    `CTA (${objective}, ${sec}s): "Get ${product} via ${brand}."`,
  ].join("\n");
}

function Upload() {
  const navigate = useNavigate();
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const location = useLocation();

  const [rawUser, setRawUser] = useState(() => getStoredUser());
  const access = useMemo(() => normalizeSubscription(rawUser), [rawUser]);

  const [authUserId, setAuthUserId] = useState(rawUser?.id || null);
  const [brandProfileId, setBrandProfileId] = useState(null);
  const [activeRunId, setActiveRunId] = useState(null);
  const [dbErrorMsg, setDbErrorMsg] = useState("");

  const [selectedMode, setSelectedMode] = useState("A");
  // Prefilled from the discovery quiz answers; all editable.
  const [brandName, setBrandName] = useState(
    () => studioDefaults(getStoredProfile()).brand
  );
  const [productName, setProductName] = useState(
    () => studioDefaults(getStoredProfile()).product
  );
  const [objective, setObjective] = useState(
    () => studioDefaults(getStoredProfile()).objective
  );
  const [profile] = useState(() => getStoredProfile());

  const [isAudienceOpen, setIsAudienceOpen] = useState(false);
  // Preselected from the discovery quiz (Q5 ideal client); editable.
  const [selectedAudiences, setSelectedAudiences] = useState(() =>
    getStoredProfile()?.client?.ideal?.trim() ? ["Custom"] : ["Business Founders"]
  );
  const [customAudience, setCustomAudience] = useState(
    () => getStoredProfile()?.client?.ideal?.trim() || ""
  );

  const [isDomainOpen, setIsDomainOpen] = useState(false);
  // Preselected from the discovery quiz; the founder can still change it.
  const [selectedDomains, setSelectedDomains] = useState(() => [
    inferDomain(getStoredProfile()),
  ]);
  const [customDomain, setCustomDomain] = useState("");

  const [promptText, setPromptText] = useState("");
  const [isAngleOpen, setIsAngleOpen] = useState(false);
  const [aspectRatio, setAspectRatio] = useState("9:16");
  // Tone comes from the discovery quiz (Q14), not asked again here.
  const tone = profile?.voice?.tone || "Calm & expert";

  const [lengthOption, setLengthOption] = useState("20-30");
  const [scriptData, setScriptData] = useState(null);
  const [scriptError, setScriptError] = useState("");

  const [generatedScript, setGeneratedScript] = useState("");
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);

  const [uploadedFile, setUploadedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  // "editor" | "pipeline" | "custom_input" | "music" | "download"
  const [activeView, setActiveView] = useState("editor");
  const [customRevisionInput, setCustomRevisionInput] = useState("");
  const [selectedTrackId, setSelectedTrackId] = useState(MUSIC_TRACKS[0].id);
  const [musicVolume, setMusicVolume] = useState(65);
  const [downloadDone, setDownloadDone] = useState(false);

  const [isRunning, setIsRunning] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState(-1);
  const [logs, setLogs] = useState(["[READY] Sandbox online."]);
  const [prototypeOutput, setPrototypeOutput] = useState(null);
  const [spotlight, setSpotlight] = useState({ x: 50, y: 14 });

  // The idea picked on /profile_summary (from /api/ideas).
  const selectedIdea = useMemo(() => {
    const concept = location.state?.selectedConcept || getStoredConcept();
    return concept?.idea || null;
  }, [location.state]);

  const effectiveDuration =
    LENGTH_OPTIONS.find((o) => o.id === lengthOption)?.seconds || 25;

  const audienceText = useMemo(
    () =>
      formatSelectionList(
        selectedAudiences,
        customAudience,
        "Business Founders"
      ),
    [selectedAudiences, customAudience]
  );

  const domainText = useMemo(
    () =>
      formatSelectionList(
        selectedDomains,
        customDomain,
        "Professional Services"
      ),
    [selectedDomains, customDomain]
  );

  const selectedTrack = useMemo(
    () => MUSIC_TRACKS.find((t) => t.id === selectedTrackId) || MUSIC_TRACKS[0],
    [selectedTrackId]
  );

  useEffect(() => {
    const syncAuth = () => {
      const latest = getStoredUser();
      setRawUser(latest);
      if (latest?.id) setAuthUserId(latest.id);
    };

    const { data: authListener } = supabase
      ? supabase.auth.onAuthStateChange((_event, session) => {
          if (session?.user?.id) {
            setAuthUserId(session.user.id);
          }
          syncAuth();
        })
      : { data: null };

    window.addEventListener("storage", syncAuth);
    window.addEventListener("flow-auth-change", syncAuth);
    return () => {
      authListener?.subscription?.unsubscribe();
      window.removeEventListener("storage", syncAuth);
      window.removeEventListener("flow-auth-change", syncAuth);
    };
  }, []);

  useEffect(() => {
    const conceptFromPrev = location.state?.selectedConcept || getStoredConcept();
    if (conceptFromPrev) {
      if (conceptFromPrev.brandProfileId) {
        setBrandProfileId((prev) => prev || conceptFromPrev.brandProfileId);
      }
      if (conceptFromPrev.pacing?.includes("15s")) {
        setLengthOption("10-20");
      }
      // An idea from /idei is a founder-on-camera video: spoken script mode.
      if (conceptFromPrev.idea) setSelectedMode("B");
    }
  }, [location.state]);

  useEffect(() => {
    let active = true;

    async function loadUserAndBrandProfile() {
      if (!supabase) return;

      const {
        data: { user: supaUser },
        error: authErr,
      } = await supabase.auth.getUser();

      if (!active) return;

      if (authErr) {
        setDbErrorMsg(`Session check warning: ${authErr.message}`);
      }

      const resolvedUid = supaUser?.id || rawUser?.id || null;
      if (resolvedUid) {
        setAuthUserId(resolvedUid);

        const { data: profileRow, error } = await supabase
          .from("brand_profiles")
          .select("id, business_name, product_or_service")
          .eq("user_id", resolvedUid)
          .maybeSingle();

        if (!active) return;

        if (error) {
          setDbErrorMsg(`Brand profile sync warning: ${error.message}`);
          return;
        }

        if (profileRow) {
          setBrandProfileId(profileRow.id);
          if (profileRow.business_name) {
            setBrandName((prev) =>
              prev.trim() ? prev : profileRow.business_name
            );
          }
          if (profileRow.product_or_service) {
            setProductName((prev) =>
              prev.trim() ? prev : profileRow.product_or_service
            );
          }
        }
      }
    }

    loadUserAndBrandProfile();
    return () => {
      active = false;
    };
  }, [rawUser?.id]);

  useEffect(() => {
    if (!uploadedFile) {
      setPreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(uploadedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [uploadedFile]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const fontSize = 12;
    const columns = Math.ceil(canvas.width / 28);

    const streamStates = Array.from({ length: columns }, () => {
      const line = CODE_LINES[Math.floor(Math.random() * CODE_LINES.length)];
      return {
        x: Math.random() * canvas.width,
        y: Math.random() * -canvas.height,
        speed: 0.5 + Math.random() * 0.85,
        line,
        charIdx: 0,
        opacity: 0.08 + Math.random() * 0.14,
      };
    });

    let animationId;
    const draw = () => {
      ctx.fillStyle = "rgba(2, 4, 3, 0.24)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = `${fontSize}px monospace`;

      streamStates.forEach((s) => {
        ctx.fillStyle = `rgba(74, 222, 128, ${s.opacity})`;
        ctx.fillText(s.line.substring(0, s.charIdx + 1), s.x, s.y);
        s.y += s.speed;
        if (Math.random() > 0.78) {
          s.charIdx = (s.charIdx + 1) % s.line.length;
        }
        if (s.y > canvas.height) {
          s.y = Math.random() * -140 - 40;
          s.x = Math.random() * canvas.width;
          s.line = CODE_LINES[Math.floor(Math.random() * CODE_LINES.length)];
          s.charIdx = 0;
          s.speed = 0.5 + Math.random() * 0.85;
          s.opacity = 0.08 + Math.random() * 0.14;
        }
      });

      animationId = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      window.removeEventListener("resize", resizeCanvas);
      cancelAnimationFrame(animationId);
    };
  }, []);

  const currentModeObj = useMemo(
    () => MODES_CONFIG.find((m) => m.id === selectedMode) || MODES_CONFIG[0],
    [selectedMode]
  );

  const activePipelineSteps = useMemo(
    () => PIPELINE_BY_MODE[selectedMode] || PIPELINE_BY_MODE.A,
    [selectedMode]
  );

  const toggleMultiOption = (option, setter) => {
    setter((prev) => {
      if (prev.includes(option)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== option);
      }
      return [...prev, option];
    });
  };

  const handleModeSwitch = (modeId) => {
    setSelectedMode(modeId);
    setPrototypeOutput(null);
    setActiveStepIndex(-1);
    setActiveRunId(null);
    setDbErrorMsg("");
    setUploadedFile(null);
    setDownloadDone(false);
    if (modeId !== "B") setGeneratedScript("");
    setLogs([`[MODE ${modeId}] Ready.`]);
  };

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setSpotlight({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  const handleFileSelect = (file) => {
    if (!file) return;
    setUploadedFile(file);
    setLogs((prev) => [...prev, `[FILE] ${file.name}`]);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFileSelect(file);
  };

  // /script skill via /api/script.
  const handleGenerateModeBScript = async () => {
    if (isGeneratingScript || isRunning) return;
    setScriptError("");
    if (!selectedIdea || !profile) {
      setScriptError("Pick one of today's ideas first, then come back here.");
      return;
    }
    setIsGeneratingScript(true);
    setPrototypeOutput(null);
    setLogs((prev) => [...prev, "[SCRIPT] Writing your script from the idea..."]);

    try {
      const res = await fetch("/api/script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile,
          idea: selectedIdea,
          brief: {
            objective,
            length_range: lengthOption,
            angle: promptText.trim() || null,
            domain: domainText,
          },
          topPlan: access.isPro,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      setScriptData(data);
      setGeneratedScript(data.teleprompter);
      localStorage.setItem("flow_script", JSON.stringify(data));
      setLogs((prev) => [
        ...prev,
        `[SCRIPT] Ready: ${data.estimated_seconds}s, hook score ${data.checks.hook_score}.`,
        "[USER INPUT] Record or upload video reading script.",
      ]);
    } catch (err) {
      setScriptError(err.message || "Could not write the script.");
      setLogs((prev) => [...prev, `[SCRIPT] Failed: ${err.message}`]);
    } finally {
      setIsGeneratingScript(false);
    }
  };

  const resolveActiveUserId = async () => {
    if (!supabase) return authUserId || null;
    const {
      data: { user: supaUser },
    } = await supabase.auth.getUser();
    const uid = supaUser?.id || authUserId || null;
    if (uid && uid !== authUserId) {
      setAuthUserId(uid);
    }
    return uid;
  };

  const persistAdRunStart = async ({
    brand,
    product,
    activeScript,
    revisionText,
  }) => {
    if (!supabase) return null;
    const uid = await resolveActiveUserId();
    if (!uid) {
      setDbErrorMsg(
        "Active Supabase session not found — run will not be persisted."
      );
      return null;
    }

    const { data, error } = await supabase
      .from("ad_runs")
      .insert({
        user_id: uid,
        brand_profile_id: brandProfileId,
        mode: selectedMode,
        status: "running",
        brand_name: brand,
        product_name: product,
        objective,
        target_audience: audienceText,
        domain: domainText,
        aspect_ratio: aspectRatio,
        tone,
        duration_sec: effectiveDuration,
        prompt_text: promptText.trim(),
        custom_revision: revisionText.trim(),
        generated_script: activeScript || "",
        file_name: uploadedFile?.name || null,
        file_type: uploadedFile?.type || null,
        file_size: uploadedFile?.size || null,
        music_track: selectedTrack.id,
        music_volume: musicVolume,
      })
      .select("id")
      .single();

    if (error) {
      setDbErrorMsg(`Database insert error: ${error.message}`);
      return null;
    }

    setDbErrorMsg("");
    setActiveRunId(data.id);
    return data.id;
  };

  const persistAdRunComplete = async (runId, outputPayload) => {
    if (!supabase || !runId) return;
    const uid = await resolveActiveUserId();
    if (!uid) return;

    const { error } = await supabase
      .from("ad_runs")
      .update({
        status: "completed",
        uniqueness_pct: outputPayload.stats.uniquenessPct,
        similarity_pct: outputPayload.stats.similarityPct,
        output_json: outputPayload,
        completed_at: new Date().toISOString(),
      })
      .eq("id", runId)
      .eq("user_id", uid);

    if (error) {
      setDbErrorMsg(`Database update warning: ${error.message}`);
    }
  };

  const persistMusicSelection = async (trackId, vol, markExported = false) => {
    if (!supabase || !activeRunId) return;
    const uid = await resolveActiveUserId();
    if (!uid) return;

    const patch = {
      music_track: trackId,
      music_volume: vol,
    };
    if (markExported) {
      patch.exported_at = new Date().toISOString();
      patch.status = "exported";
    }

    const { error } = await supabase
      .from("ad_runs")
      .update(patch)
      .eq("id", activeRunId)
      .eq("user_id", uid);

    if (error) {
      setDbErrorMsg(`Database update warning: ${error.message}`);
    }
  };

  const executePipelineRun = async (revisionOverride = "") => {
    setActiveView("pipeline");
    setIsRunning(true);
    setPrototypeOutput(null);
    setDownloadDone(false);
    setDbErrorMsg("");
    setActiveStepIndex(0);

    const brand = brandName.trim() || "FLOW";
    const product = productName.trim() || `${domainText} Offer`;
    const activeScript =
      selectedMode === "C"
        ? buildGeneratedScriptText({
            modeId: "C",
            brandName,
            productName,
            audienceText,
            domainText,
            objective,
            promptText,
            tone,
            effectiveDuration,
          })
        : selectedMode === "B"
        ? generatedScript
        : "";

    const runId = await persistAdRunStart({
      brand,
      product,
      activeScript,
      revisionText: revisionOverride,
    });

    setLogs([`[USER INPUT] ${brand} • ${product} • ${objective}`]);

    for (let i = 0; i < activePipelineSteps.length; i += 1) {
      setActiveStepIndex(i);
      setLogs((prev) => [...prev, `• ${activePipelineSteps[i].title}`]);
      await new Promise((resolve) => setTimeout(resolve, 580));
    }

    const concepts = buildCreativeConcepts({
      modeId: selectedMode,
      brand,
      product,
      audienceText,
      domainText,
      objective,
      promptText,
      tone,
      customRevisionInput: revisionOverride,
    });

    const uniquenessPct = access.isPro ? 94 : 87;
    const similarityPct = access.isPro ? 11 : 18;

    const similarityVerdict =
      selectedMode === "A"
        ? "Accepted • Re-cut hooks & pacing verified"
        : selectedMode === "B"
        ? "Accepted • Delivery & brand history aligned"
        : "Accepted • Novel AI angle verified";

    const nextOutput = {
      id: runId || `flow_${Date.now().toString(36)}`,
      modeLabel: `${currentModeObj.code} • ${currentModeObj.title}`,
      exportSpec: `${aspectRatio} • ${effectiveDuration}s • ${
        access.isPro ? "4K" : "1080p"
      }`,
      hook:
        revisionOverride.trim() ||
        promptText.trim() ||
        `${brand} — ${product} (${objective}) for ${audienceText}`,
      concepts,
      stats: {
        uniquenessPct,
        similarityPct,
        historyCompared:
          selectedMode === "A"
            ? "18 past re-cuts"
            : selectedMode === "B"
            ? "14 past scripts"
            : "24 past AI ads",
        similarityVerdict,
      },
      script: activeScript,
    };

    setPrototypeOutput(nextOutput);
    await persistAdRunComplete(runId, nextOutput);

    setLogs((prev) => [...prev, "[SIMILARITY CHECK] Passed. Ready for review."]);
    setIsRunning(false);
  };

  const handleRunPrototype = async (e) => {
    e.preventDefault();
    if (!access.isLoggedIn || !access.hasValidSubscription || isRunning) return;
    if (selectedAudiences.length === 0 || selectedDomains.length === 0) return;
    if (selectedMode === "A" && !uploadedFile) return;
    if (selectedMode === "B" && (!generatedScript.trim() || !uploadedFile))
      return;

    await executePipelineRun(customRevisionInput);
  };

  const handleApplyCustomInput = async (e) => {
    e.preventDefault();
    if (isRunning) return;
    await executePipelineRun(customRevisionInput);
  };

  const handleTriggerDownload = async () => {
    const brand = (brandName.trim() || "FLOW")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_");
    const summaryPayload = [
      `FLOW STUDIO EXPORT — ${prototypeOutput?.id || "draft"}`,
      `Mode: ${currentModeObj.code} (${currentModeObj.title})`,
      `Brand: ${brandName.trim() || "FLOW"} | Product: ${
        productName.trim() || domainText
      }`,
      `Objective: ${objective} | Audience: ${audienceText}`,
      `Uniqueness: ${prototypeOutput?.stats.uniquenessPct ?? 87}% unique / ${
        prototypeOutput?.stats.similarityPct ?? 18
      }% similar`,
      `Music: ${selectedTrack.title} (${selectedTrack.bpm}, vol ${musicVolume}%)`,
      `Spec: ${aspectRatio} • ${effectiveDuration}s • ${
        access.isPro ? "4K" : "1080p"
      }`,
    ].join("\n");

    const blob = new Blob([summaryPayload], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${brand}_mode_${selectedMode.toLowerCase()}_brief.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setDownloadDone(true);

    await persistMusicSelection(selectedTrack.id, musicVolume, true);
  };

  if (!access.isLoggedIn || !access.hasValidSubscription) {
    const missingLogin = !access.isLoggedIn;

    return (
      <main
        className="upload-page"
        onMouseMove={handleMouseMove}
        style={{
          "--spot-x": `${spotlight.x}%`,
          "--spot-y": `${spotlight.y}%`,
        }}
      >
        <div className="upload-aurora" aria-hidden="true" />
        <canvas ref={canvasRef} className="upload-terminal-canvas" />
        <div className="upload-vignette" aria-hidden="true" />

        <div className="upload-gate-wrap">
          <div className="upload-gate-card">
            <div className="upload-gate-pill">
              <span className="upload-dot is-locked" />
              <span>STUDIO ACCESS</span>
            </div>

            <h1 className="upload-gate-title">
              {missingLogin ? (
                <>
                  Login Required for <span>FLOW</span>
                </>
              ) : (
                <>
                  Basic or Pro <span>Required</span>
                </>
              )}
            </h1>

            <div className="upload-gate-status">
              <div>
                <span className="gate-meta-label">Account</span>
                <strong>{access.isLoggedIn ? "Logged In" : "Guest"}</strong>
              </div>
              <div>
                <span className="gate-meta-label">Plan</span>
                <span className="gate-tier-badge">{access.tierLabel}</span>
              </div>
            </div>

            <div className="upload-gate-actions">
              {missingLogin ? (
                <button
                  type="button"
                  className="upload-btn-primary"
                  onClick={() =>
                    navigate("/login", { state: { redirectTo: "/upload" } })
                  }
                >
                  Login →
                </button>
              ) : (
                <Link to="/prices" className="upload-btn-primary">
                  View Plans →
                </Link>
              )}

              <Link to="/" className="upload-btn-secondary">
                Home
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const canSubmit =
    !isRunning &&
    selectedAudiences.length > 0 &&
    selectedDomains.length > 0 &&
    (selectedMode === "C" ||
      (selectedMode === "A" && Boolean(uploadedFile)) ||
      (selectedMode === "B" &&
        Boolean(generatedScript.trim()) &&
        Boolean(uploadedFile)));

  const currentStepObj =
    activeStepIndex >= 0 && activeStepIndex < activePipelineSteps.length
      ? activePipelineSteps[activeStepIndex]
      : null;

  const progressPercent = isRunning
    ? Math.round(((activeStepIndex + 1) / activePipelineSteps.length) * 100)
    : prototypeOutput
    ? 100
    : 0;

  return (
    <main
      className="upload-page"
      data-mode={selectedMode}
      onMouseMove={handleMouseMove}
      style={{
        "--spot-x": `${spotlight.x}%`,
        "--spot-y": `${spotlight.y}%`,
      }}
    >
      <div className="upload-aurora" aria-hidden="true" />
      <canvas ref={canvasRef} className="upload-terminal-canvas" />
      <div className="upload-vignette" aria-hidden="true" />

      <div className="upload-container">
        <header className="upload-header">
          <div className="upload-header-top">
            <div className="upload-live-pill">
              <span className="upload-dot" />
              <span>FLOW STUDIO</span>
            </div>
            <div className="upload-tier-chip">
              <span>PLAN:</span>
              <strong>{access.tierLabel.toUpperCase()}</strong>
            </div>
          </div>

          <h1 className="upload-title">
            AI Ad <span>Lab</span>
          </h1>
        </header>

        {activeView === "pipeline" && (
          <section className="creation-center-stage" aria-live="polite">
            <div className="creation-stage-card modern-pipeline-card">
              <div className="creation-stage-top">
                <span className="upload-panel-tag">
                  {currentModeObj.code} • {currentModeObj.title}
                </span>
                <span className="creation-stage-status">
                  {isRunning
                    ? `STEP ${activeStepIndex + 1}/${activePipelineSteps.length}`
                    : "READY"}
                </span>
              </div>

              <h2 className="creation-stage-title">
                {isRunning && currentStepObj
                  ? currentStepObj.title
                  : "Creative Pipeline & Statistics"}
              </h2>
              <p className="creation-stage-subtitle">
                {isRunning && currentStepObj
                  ? currentStepObj.detail
                  : `${brandName.trim() || "FLOW"} • ${
                      productName.trim() || domainText
                    } • ${objective}`}
              </p>

              <div className="creation-progress-wrap">
                <div
                  className="creation-progress-bar"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <div className="modern-stepper-grid">
                {activePipelineSteps.map((step, idx) => {
                  const isDone = !isRunning && prototypeOutput !== null;
                  const isCurrent = isRunning && activeStepIndex === idx;
                  const isCompletedStep =
                    isDone || (isRunning && activeStepIndex > idx);

                  return (
                    <div
                      key={step.id}
                      className={`modern-step-pill ${
                        isCurrent
                          ? "is-current"
                          : isCompletedStep
                          ? "is-done"
                          : ""
                      }`}
                    >
                      <span className="modern-step-num">0{idx + 1}</span>
                      <span className="modern-step-name">{step.title}</span>
                    </div>
                  );
                })}
              </div>

              {dbErrorMsg && <div className="mode-c-notice">{dbErrorMsg}</div>}

              <div className="upload-console">
                {logs.map((line, i) => (
                  <div className="upload-console-line" key={`${i}-${line}`}>
                    {line}
                  </div>
                ))}
              </div>

              {prototypeOutput && (
                <div className="upload-result-box creation-result-block">
                  <div className="upload-result-meta">
                    <span>{prototypeOutput.modeLabel}</span>
                    <span>{prototypeOutput.exportSpec}</span>
                  </div>

                  <p className="upload-result-hook">{prototypeOutput.hook}</p>

                  <div className="stats-grid-two">
                    <div className="stat-box">
                      <div className="stat-box-head">
                        <span>Uniqueness Score</span>
                        <strong>{prototypeOutput.stats.uniquenessPct}%</strong>
                      </div>
                      <div className="stat-bar">
                        <div
                          className="stat-bar-fill is-green"
                          style={{
                            width: `${prototypeOutput.stats.uniquenessPct}%`,
                          }}
                        />
                      </div>
                      <small>
                        Compared against {prototypeOutput.stats.historyCompared}
                      </small>
                    </div>

                    <div className="stat-box">
                      <div className="stat-box-head">
                        <span>Similarity Index</span>
                        <strong>{prototypeOutput.stats.similarityPct}%</strong>
                      </div>
                      <div className="stat-bar">
                        <div
                          className="stat-bar-fill is-teal"
                          style={{
                            width: `${prototypeOutput.stats.similarityPct}%`,
                          }}
                        />
                      </div>
                      <small>{prototypeOutput.stats.similarityVerdict}</small>
                    </div>
                  </div>

                  <div className="upload-concepts-list">
                    {prototypeOutput.concepts.map((c) => (
                      <div className="upload-concept-card" key={c.name}>
                        <strong>{c.name}</strong>
                        <p>{c.summary}</p>
                      </div>
                    ))}
                  </div>

                  {prototypeOutput.script && (
                    <pre className="upload-script-preview">
                      {prototypeOutput.script}
                    </pre>
                  )}
                </div>
              )}

              <div className="creation-stage-actions split-actions">
                <button
                  type="button"
                  className="upload-btn-secondary"
                  onClick={() => setActiveView("editor")}
                  disabled={isRunning}
                >
                  ← Input
                </button>
                <button
                  type="button"
                  className="upload-btn-secondary"
                  onClick={() => setActiveView("custom_input")}
                  disabled={isRunning || !prototypeOutput}
                >
                  Not Satisfied? Custom Input →
                </button>
                <button
                  type="button"
                  className="upload-btn-primary"
                  onClick={() => setActiveView("music")}
                  disabled={isRunning || !prototypeOutput}
                >
                  Music Step →
                </button>
              </div>
            </div>
          </section>
        )}

        {activeView === "custom_input" && (
          <section className="creation-center-stage">
            <form
              className="creation-stage-card"
              onSubmit={handleApplyCustomInput}
            >
              <div className="creation-stage-top">
                <span className="upload-panel-tag">
                  STEP 2 • CUSTOM REVISION
                </span>
                <span className="creation-stage-status">
                  {currentModeObj.code}
                </span>
              </div>

              <h2 className="creation-stage-title">Add Your Own Input</h2>
              <p className="creation-stage-subtitle">
                If you are not satisfied with the generated concepts or pacing,
                add your exact adjustment for {currentModeObj.title}.
              </p>

              <label className="upload-field upload-field-spaced">
                <span>Your Custom Direction / Adjustment</span>
                <textarea
                  rows={4}
                  placeholder="Ex: Make the first 3 seconds punchier, focus on price/value, or keep transitions slower..."
                  value={customRevisionInput}
                  onChange={(e) => setCustomRevisionInput(e.target.value)}
                />
              </label>

              <div className="creation-stage-actions split-actions">
                <button
                  type="button"
                  className="upload-btn-secondary"
                  onClick={() => setActiveView("pipeline")}
                >
                  ← Back to Pipeline
                </button>
                <button type="submit" className="upload-btn-secondary">
                  Re-Run with My Input ↻
                </button>
                <button
                  type="button"
                  className="upload-btn-primary"
                  onClick={() => setActiveView("music")}
                >
                  Continue to Music →
                </button>
              </div>
            </form>
          </section>
        )}

        {activeView === "music" && (
          <section className="creation-center-stage">
            <div className="creation-stage-card">
              <div className="creation-stage-top">
                <span className="upload-panel-tag">
                  STEP 3 • MUSIC &amp; AUDIO
                </span>
                <span className="creation-stage-status">{tone}</span>
              </div>

              <h2 className="creation-stage-title">Soundtrack &amp; Audio Mix</h2>
              <p className="creation-stage-subtitle">
                Choose the background track and mix level tailored for{" "}
                {currentModeObj.code} ({objective}).
              </p>

              <div className="music-tracks-list">
                {MUSIC_TRACKS.map((track) => {
                  const active = track.id === selectedTrackId;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      className={`music-track-card ${
                        active ? "is-active" : ""
                      }`}
                      onClick={() => {
                        setSelectedTrackId(track.id);
                        persistMusicSelection(track.id, musicVolume, false);
                      }}
                    >
                      <div className="music-track-top">
                        <strong>{track.title}</strong>
                        <span>{track.bpm}</span>
                      </div>
                      <p>{track.vibe}</p>
                    </button>
                  );
                })}
              </div>

              <label className="upload-field upload-field-spaced">
                <span>Music Volume Level ({musicVolume}%)</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={musicVolume}
                  onChange={(e) => {
                    const nextVol = Number(e.target.value);
                    setMusicVolume(nextVol);
                    persistMusicSelection(selectedTrackId, nextVol, false);
                  }}
                />
              </label>

              <div className="creation-stage-actions split-actions">
                <button
                  type="button"
                  className="upload-btn-secondary"
                  onClick={() => setActiveView("custom_input")}
                >
                  ← Custom Input
                </button>
                <button
                  type="button"
                  className="upload-btn-primary"
                  onClick={() => {
                    setDownloadDone(false);
                    persistMusicSelection(selectedTrackId, musicVolume, false);
                    setActiveView("download");
                  }}
                >
                  Continue to Download →
                </button>
              </div>
            </div>
          </section>
        )}

        {activeView === "download" && (
          <section className="creation-center-stage">
            <div className="creation-stage-card">
              <div className="creation-stage-top">
                <span className="upload-panel-tag">STEP 4 • DOWNLOAD</span>
                <span className="creation-stage-status">
                  {access.isPro ? "4K READY" : "1080P READY"}
                </span>
              </div>

              <h2 className="creation-stage-title">Export &amp; Download</h2>
              <p className="creation-stage-subtitle">
                Final package summary for {brandName.trim() || "FLOW"} •{" "}
                {currentModeObj.code} • {selectedTrack.title}.
              </p>

              <div className="download-summary-box">
                <div className="upload-result-score">
                  <span>Mode</span>
                  <strong>
                    {currentModeObj.code} — {currentModeObj.title}
                  </strong>
                </div>
                <div className="upload-result-score">
                  <span>Uniqueness / Similarity</span>
                  <strong>
                    {prototypeOutput?.stats.uniquenessPct ?? 87}% unique /{" "}
                    {prototypeOutput?.stats.similarityPct ?? 18}% similar
                  </strong>
                </div>
                <div className="upload-result-score">
                  <span>Music Track</span>
                  <strong>
                    {selectedTrack.title} ({musicVolume}%)
                  </strong>
                </div>
                <div className="upload-result-score">
                  <span>Format &amp; Length</span>
                  <strong>
                    {aspectRatio} • {effectiveDuration}s
                  </strong>
                </div>
              </div>

              {downloadDone && (
                <div className="mode-c-notice">Export package downloaded.</div>
              )}

              <div className="creation-stage-actions split-actions">
                <button
                  type="button"
                  className="upload-btn-secondary"
                  onClick={() => setActiveView("music")}
                >
                  ← Music
                </button>
                <button
                  type="button"
                  className="upload-btn-primary"
                  onClick={handleTriggerDownload}
                >
                  Download Output ↓
                </button>
                <button
                  type="button"
                  className="upload-btn-secondary"
                  onClick={() => setActiveView("editor")}
                >
                  New Run
                </button>
              </div>
            </div>
          </section>
        )}

        {activeView === "editor" && (
          <>
            <section className="upload-modes-grid" aria-label="Modes">
              {MODES_CONFIG.map((m) => {
                const active = selectedMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    data-accent={m.accent}
                    className={`upload-mode-card ${active ? "is-active" : ""}`}
                    onClick={() => handleModeSwitch(m.id)}
                  >
                    <div className="upload-mode-head">
                      <span className="upload-mode-code">{m.code}</span>
                      <span className="upload-mode-state">
                        {active ? "ACTIVE" : "SELECT"}
                      </span>
                    </div>
                    <h2>{m.title}</h2>
                    <p>{m.short}</p>
                  </button>
                );
              })}
            </section>

            <form
              className="upload-panel upload-centered-form"
              onSubmit={handleRunPrototype}
            >
              <div className="upload-panel-head">
                <h2>User Input</h2>
                <span className="upload-panel-tag">{currentModeObj.code}</span>
              </div>

              {selectedMode === "A" && (
                <>
                  <div
                    className={`upload-dropzone ${
                      isDragging ? "is-dragging" : ""
                    } ${uploadedFile ? "has-file" : ""}`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept={currentModeObj.accept}
                      className="upload-file-input"
                      onChange={(e) => handleFileSelect(e.target.files?.[0])}
                    />
                    {uploadedFile ? (
                      <div className="upload-file-meta">
                        <span className="upload-file-badge">SOURCE READY</span>
                        <strong>{uploadedFile.name}</strong>
                      </div>
                    ) : (
                      <div className="upload-dropzone-empty">
                        <span className="upload-drop-icon">⬆</span>
                        <strong>Upload source video to re-edit</strong>
                        <small>Required for Mode A</small>
                      </div>
                    )}
                  </div>

                  {previewUrl && uploadedFile?.type.startsWith("video/") && (
                    <div className="upload-media-preview">
                      <video src={previewUrl} controls muted playsInline />
                    </div>
                  )}
                </>
              )}

              <div className="upload-fields-two upload-field-spaced">
                <label className="upload-field">
                  <span>Brand</span>
                  <input
                    type="text"
                    placeholder="FLOW"
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                  />
                </label>

                <label className="upload-field">
                  <span>Product</span>
                  <input
                    type="text"
                    placeholder="Product or offer name"
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                  />
                </label>
              </div>

              <div className="upload-field upload-field-spaced">
                <span>Objective</span>
                <select
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                >
                  {OBJECTIVE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="upload-field upload-field-spaced">
                <span>Target Audience</span>
                <div className="collapsible-picker-box">
                  <button
                    type="button"
                    className="collapsible-picker-trigger"
                    onClick={() => setIsAudienceOpen((prev) => !prev)}
                    aria-expanded={isAudienceOpen}
                  >
                    <span className="collapsible-picker-summary">
                      {audienceText}
                    </span>
                    {isAudienceOpen && (
                      <span className="collapsible-picker-action">Hide</span>
                    )}
                  </button>

                  {isAudienceOpen && (
                    <div className="collapsible-picker-body">
                      <div
                        className="tag-selector-grid"
                        role="group"
                        aria-label="Audience"
                      >
                        {AUDIENCE_OPTIONS.map((item) => {
                          const isSelected = selectedAudiences.includes(item);
                          return (
                            <button
                              key={item}
                              type="button"
                              className={`selection-tag-chip ${
                                isSelected ? "is-selected" : ""
                              }`}
                              onClick={() =>
                                toggleMultiOption(item, setSelectedAudiences)
                              }
                            >
                              {item}
                            </button>
                          );
                        })}
                      </div>

                      {selectedAudiences.includes("Custom") && (
                        <input
                          type="text"
                          className="custom-tag-input"
                          placeholder="Custom audience..."
                          value={customAudience}
                          onChange={(e) => setCustomAudience(e.target.value)}
                        />
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="upload-field upload-field-spaced">
                <span>Domain</span>
                <div className="collapsible-picker-box">
                  <button
                    type="button"
                    className="collapsible-picker-trigger"
                    onClick={() => setIsDomainOpen((prev) => !prev)}
                    aria-expanded={isDomainOpen}
                  >
                    <span className="collapsible-picker-summary">
                      {domainText}
                    </span>
                    {isDomainOpen && (
                      <span className="collapsible-picker-action">Hide</span>
                    )}
                  </button>

                  {isDomainOpen && (
                    <div className="collapsible-picker-body">
                      <div
                        className="tag-selector-grid"
                        role="group"
                        aria-label="Domain"
                      >
                        {DOMAIN_OPTIONS.map((item) => {
                          const isSelected = selectedDomains.includes(item);
                          return (
                            <button
                              key={item}
                              type="button"
                              className={`selection-tag-chip ${
                                isSelected ? "is-selected" : ""
                              }`}
                              onClick={() =>
                                toggleMultiOption(item, setSelectedDomains)
                              }
                            >
                              {item}
                            </button>
                          );
                        })}
                      </div>

                      {selectedDomains.includes("Custom") && (
                        <input
                          type="text"
                          className="custom-tag-input"
                          placeholder="Custom content domain..."
                          value={customDomain}
                          onChange={(e) => setCustomDomain(e.target.value)}
                        />
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="upload-fields-two upload-field-spaced">
                <label className="upload-field">
                  <span>Format</span>
                  <select
                    value={aspectRatio}
                    onChange={(e) => setAspectRatio(e.target.value)}
                  >
                    <option value="9:16">9:16</option>
                    <option value="16:9">16:9</option>
                    <option value="1:1">1:1</option>
                  </select>
                </label>

                <div className="upload-field">
                  <span>Length</span>
                  <select
                    value={lengthOption}
                    onChange={(e) => setLengthOption(e.target.value)}
                  >
                    {LENGTH_OPTIONS.map((opt) => {
                      const locked = opt.topPlanOnly && !access.isPro;
                      return (
                        <option key={opt.id} value={opt.id} disabled={locked}>
                          {locked ? `🔒 ${opt.label} (Team plan)` : opt.label}
                        </option>
                      );
                    })}
                  </select>
                  {!access.isPro && (
                    <Link to="/prices" className="upload-field-hint">
                      🔒 30-60 s videos come with the Team plan
                    </Link>
                  )}
                </div>
              </div>

              {selectedIdea && (
                <div className="upload-idea-card">
                  <span className="upload-idea-kicker">Your idea for today</span>
                  <strong>{selectedIdea.title}</strong>
                  <p>{selectedIdea.hook_spoken}</p>
                  <span className="upload-idea-meta">
                    Tone: {tone} (from your answers)
                  </span>
                </div>
              )}

              {!isAngleOpen && !promptText.trim() ? (
                <button
                  type="button"
                  className="upload-add-angle"
                  onClick={() => setIsAngleOpen(true)}
                >
                  + Add your own direction (optional)
                </button>
              ) : (
              <label className="upload-field">
                <span>Your direction (optional)</span>
                <textarea
                  rows={3}
                  placeholder={
                    selectedMode === "A"
                      ? "How should the existing video be re-cut, paced, or remixed?"
                      : selectedMode === "B"
                      ? "Key talking points or angle to speak on camera..."
                      : "Describe the ad angle or product story to generate..."
                  }
                  value={promptText}
                  onChange={(e) => setPromptText(e.target.value)}
                />
              </label>
              )}

              {selectedMode === "B" && (
                <div className="mode-b-flow-box">
                  <div className="mode-b-step-bar">
                    <span className="mode-b-step-pill">
                      1. Creative Director Script
                    </span>
                    <button
                      type="button"
                      className="upload-btn-secondary"
                      onClick={handleGenerateModeBScript}
                      disabled={isGeneratingScript || isRunning}
                    >
                      {isGeneratingScript
                        ? "Writing..."
                        : generatedScript
                        ? "Rewrite ↻"
                        : "Write my script →"}
                    </button>
                  </div>

                  {scriptError && (
                    <p className="upload-script-error" role="alert">
                      {scriptError}{" "}
                      {!selectedIdea && <Link to="/profile_summary">See today's ideas →</Link>}
                    </p>
                  )}

                  {scriptData && (
                    <div className="upload-script-meta">
                      <p>
                        <strong>{scriptData.estimated_seconds}s</strong> •{" "}
                        {scriptData.brief?.objective} • hook score{" "}
                        <strong>{scriptData.checks.hook_score}</strong>
                      </p>
                      <ol className="upload-script-hooks">
                        {scriptData.hooks.map((h, k) => (
                          <li
                            key={h.spoken}
                            className={k === scriptData.chosen_hook ? "is-chosen" : ""}
                          >
                            <span>{h.score}</span> {h.spoken}
                            <em> — on screen: {h.on_screen}</em>
                          </li>
                        ))}
                      </ol>
                      <ul className="upload-script-beats">
                        {scriptData.beats.map((b, k) => (
                          <li key={k}>
                            <span className="upload-beat-time">
                              {b.start}-{b.end}s
                            </span>
                            <span className="upload-beat-section">{b.section}</span>
                            {b.on_screen && (
                              <span className="upload-beat-card">{b.on_screen}</span>
                            )}
                          </li>
                        ))}
                      </ul>
                      {scriptData.checks.beat_flags.length > 0 && (
                        <details className="upload-script-flags">
                          <summary>
                            {scriptData.checks.beat_flags.length} notes to check
                          </summary>
                          <ul>
                            {scriptData.checks.beat_flags.map((f) => (
                              <li key={f}>{f}</li>
                            ))}
                          </ul>
                        </details>
                      )}
                    </div>
                  )}

                  {generatedScript && (
                    <>
                      <textarea
                        className="upload-script-editor"
                        rows={4}
                        value={generatedScript}
                        onChange={(e) => setGeneratedScript(e.target.value)}
                      />

                      <div className="mode-b-step-bar is-second">
                        <span className="mode-b-step-pill">
                          2. Video Reading Script
                        </span>
                      </div>

                      <div
                        className={`upload-dropzone ${
                          isDragging ? "is-dragging" : ""
                        } ${uploadedFile ? "has-file" : ""}`}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDragging(true);
                        }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept={currentModeObj.accept}
                          className="upload-file-input"
                          onChange={(e) => handleFileSelect(e.target.files?.[0])}
                        />
                        {uploadedFile ? (
                          <div className="upload-file-meta">
                            <span className="upload-file-badge">RECORDED</span>
                            <strong>{uploadedFile.name}</strong>
                          </div>
                        ) : (
                          <div className="upload-dropzone-empty">
                            <span className="upload-drop-icon">🎥</span>
                            <strong>Upload video reading script</strong>
                          </div>
                        )}
                      </div>

                      {previewUrl && uploadedFile?.type.startsWith("video/") && (
                        <div className="upload-media-preview">
                          <video src={previewUrl} controls muted playsInline />
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {selectedMode === "C" && (
                <div className="mode-c-notice">
                  No upload required — generates concepts, checks uniqueness &amp;
                  builds scenes, edits, music &amp; transitions end-to-end.
                </div>
              )}

              {dbErrorMsg && (
                <div className="mode-c-notice" role="alert">
                  {dbErrorMsg}
                </div>
              )}

              <div className="upload-submit-row">
                <button
                  type="submit"
                  className="upload-btn-primary full-width"
                  disabled={!canSubmit}
                >
                  {isRunning
                    ? "Running Pipeline..."
                    : `Run ${currentModeObj.code} →`}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </main>
  );
}

export default Upload;