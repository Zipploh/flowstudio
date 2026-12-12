import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import "./ProfileSummary.css";
import { buildProfile } from "./discoveryQuiz";

const IDEA_COLORS = [
  ["#4ade80", "#22c55e"],
  ["#86efac", "#16a34a"],
  ["#4ade80", "#15803d"],
];

function getStoredProfile() {
  try {
    const raw = localStorage.getItem("flow_profile");
    if (raw) return JSON.parse(raw);
    const answers = localStorage.getItem("flow_discovery_answers");
    return answers ? buildProfile(JSON.parse(answers)) : null;
  } catch {
    return null;
  }
}

const CODE_LINES = [
  "import { flowEngine, creativeDirector } from '@flow/core';",
  "const dna = await creativeDirector.synthesize({ source: 'flow_user_brief' });",
  "NARRATIVE_SYNTH: Distilling audience psychology & brand voice [OK]",
  "CONCEPT_GEN: Interactive concepts & live pacing ready [READY]",
  "status: 200 OK | profile_summary: active",
];

const PACING_MODES = [
  { id: "fast", label: "Fast Cut (15s)" },
  { id: "story", label: "Story Arc (25s)" },
  { id: "impact", label: "High Impact (20s)" },
];

function getStoredUser() {
  try {
    const raw = localStorage.getItem("flow_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getStoredBrief() {
  try {
    const raw = localStorage.getItem("flow_user_brief");
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function resolveUserName(user) {
  return (
    user?.fullName?.trim() ||
    user?.name?.trim() ||
    user?.username?.trim() ||
    (user?.email ? user.email.split("@")[0] : "") ||
    "Creator"
  );
}

function createIdeaArtworkDataUrl(
  accentA,
  accentB,
  badgeText,
  titleText,
  seed = 0
) {
  const safeBadge = String(badgeText || "FLOW").slice(0, 16);
  const safeTitle = String(titleText || "Concept").slice(0, 28);
  const ringOffset = (seed % 3) * 14;
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#0b1d13" />
          <stop offset="55%" stop-color="#050b08" />
          <stop offset="100%" stop-color="#020403" />
        </linearGradient>
        <radialGradient id="glow" cx="50%" cy="42%" r="54%">
          <stop offset="0%" stop-color="${accentA}" stop-opacity="0.45" />
          <stop offset="65%" stop-color="${accentB}" stop-opacity="0.15" />
          <stop offset="100%" stop-color="#000000" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="600" height="600" fill="url(#bg)" />
      <circle cx="300" cy="260" r="235" fill="url(#glow)" />
      <rect x="44" y="44" width="512" height="512" rx="36" fill="none" stroke="${accentA}" stroke-opacity="0.28" stroke-width="2" />
      <rect x="78" y="84" width="210" height="36" rx="18" fill="${accentA}" fill-opacity="0.16" stroke="${accentA}" stroke-opacity="0.45" />
      <text x="183" y="108" fill="#bbf7d0" font-family="system-ui, sans-serif" font-size="14" font-weight="700" letter-spacing="2" text-anchor="middle">${safeBadge.toUpperCase()}</text>
      <circle cx="300" cy="285" r="${104 - ringOffset}" fill="none" stroke="${accentA}" stroke-opacity="0.26" stroke-width="1.5" stroke-dasharray="8 8" />
      <circle cx="300" cy="285" r="84" fill="${accentA}" fill-opacity="0.14" stroke="${accentA}" stroke-opacity="0.6" stroke-width="2" />
      <polygon points="280,248 280,322 340,285" fill="#4ade80" />
      <text x="300" y="438" fill="#ffffff" font-family="system-ui, sans-serif" font-size="24" font-weight="800" text-anchor="middle">${safeTitle}</text>
      <text x="300" y="470" fill="#86efac" font-family="monospace" font-size="14" letter-spacing="2" text-anchor="middle">FLOW STUDIO VISUAL</text>
    </svg>
  `;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

function GuardrailBox({ label, text, variant }) {
  const [expanded, setExpanded] = useState(false);
  const clean = String(text || "").trim();
  if (!clean) return null;

  const isLong = clean.length > 180;
  const shownText =
    !isLong || expanded ? clean : `${clean.slice(0, 180).trim()}…`;

  return (
    <div className={`ps-guardrail-box ${variant}`}>
      <div className="ps-guardrail-head">
        <span>{label}</span>
        {isLong && (
          <button
            type="button"
            className="ps-guardrail-toggle"
            onClick={() => setExpanded((prev) => !prev)}
          >
            {expanded ? "Show less" : "Read more"}
          </button>
        )}
      </div>
      <p>{shownText}</p>
    </div>
  );
}

function buildBrandSynthesis(answers, userName, remixSeed = 0) {
  const brand = answers.q1_businessName?.trim() || `${userName}'s Brand`;
  const industry = answers.q2_industry?.trim() || "digital commerce";
  const offer =
    answers.q3_productOrService?.trim() || "your flagship product or service";
  const edge =
    answers.q4_differentiator?.trim() ||
    "a distinct, high-value approach that stands apart in the market";
  const audience =
    answers.q5_targetAudience?.trim() || "high-intent modern buyers";
  const age = answers.q6_ageGroup?.trim()
    ? ` (${answers.q6_ageGroup.trim()})`
    : "";
  const motivation =
    answers.q7_interestsNeedsMotivations?.trim() ||
    "quality, clarity, and immediate results";
  const goal =
    answers.q8_mainGoal?.trim().toLowerCase() || "driving measurable growth";
  const cta =
    answers.q9_desiredAction?.trim() || "take immediate action after watching";
  const personality =
    answers.q10_brandPersonality?.trim() || "modern and confident";
  const style =
    answers.q11_visualStyle?.trim() || "cinematic and high-retention";
  const emotion =
    answers.q12_emotions?.trim().toLowerCase() || "curiosity and trust";
  const platform = answers.q13_platform?.trim() || "short-form social feeds";
  const videoType =
    answers.q14_videoType?.trim() || "high-converting storytelling";
  const assets = answers.q15_assets?.trim();
  const avoid = answers.q16_avoid?.trim();

  const summaryParagraph = `${brand} operates in ${industry} with a ${personality.toLowerCase()} identity, aiming to promote ${offer}. Backed by ${edge}, your campaigns are calibrated for ${audience}${age} who value ${motivation}. Every frame is designed in a ${style.toLowerCase()} visual language tailored for ${platform}, evoking ${emotion} to achieve your core objective of ${goal} and motivate viewers to ${cta}.`;

  const pillars = [
    {
      label: "Core Positioning",
      value: `${brand} • ${industry}`,
      detail: edge,
    },
    {
      label: "Target Persona",
      value: `${audience}${age}`,
      detail: `Driven by ${motivation}`,
    },
    {
      label: "Creative Direction",
      value: `${personality} • ${style}`,
      detail: `Evoking ${emotion} via ${videoType}`,
    },
    {
      label: "Distribution & CTA",
      value: platform,
      detail: `Goal: ${goal} → ${cta}`,
    },
  ];

  const hookVariants = [
    [
      `The "${brand}" Hook`,
      `Why ${brand} Stands Apart`,
      `${offer} Under the Spotlight`,
    ],
    [
      `Built for ${audience}`,
      `POV: ${audience}${age}`,
      `Inside ${brand} for ${audience}`,
    ],
    [
      `${brand} • ${goal}`,
      `Turning ${emotion} Into Action`,
      `${platform} Growth Blueprint`,
    ],
  ];

  const ideas = [
    {
      id: "idea-1",
      category: "hook",
      tag: "Concept 01 • Hook",
      title: hookVariants[0][remixSeed % hookVariants[0].length],
      styleBadge: style,
      imageUrl: createIdeaArtworkDataUrl(
        "#4ade80",
        "#22c55e",
        style,
        brand,
        remixSeed
      ),
      description: `Opens with a bold visual contrast highlighting ${edge}, then reveals ${offer} in a ${style.toLowerCase()} style built to spark ${emotion}.`,
    },
    {
      id: "idea-2",
      category: "story",
      tag: "Concept 02 • Story",
      title: hookVariants[1][remixSeed % hookVariants[1].length],
      styleBadge: videoType,
      imageUrl: createIdeaArtworkDataUrl(
        "#86efac",
        "#16a34a",
        videoType,
        audience,
        remixSeed + 1
      ),
      description: `A ${videoType.toLowerCase()} concept tailored for ${audience}${age}, connecting ${motivation} with ${offer} and ${cta}.`,
    },
    {
      id: "idea-3",
      category: "conversion",
      tag: "Concept 03 • Conversion",
      title: hookVariants[2][remixSeed % hookVariants[2].length],
      styleBadge: personality,
      imageUrl: createIdeaArtworkDataUrl(
        "#4ade80",
        "#15803d",
        personality,
        offer,
        remixSeed + 2
      ),
      description: `Focused ${personality.toLowerCase()} campaign for ${platform} centered on ${offer}, designed around ${emotion} and clear conversion.`,
    },
  ];

  return {
    brand,
    summaryParagraph,
    pillars,
    ideas,
    assets,
    avoid,
  };
}

function ProfileSummary() {
  const navigate = useNavigate();
  const canvasRef = useRef(null);

  const [user, setUser] = useState(() => getStoredUser());
  const [answers, setAnswers] = useState(() => getStoredBrief());
  const [brandProfileId, setBrandProfileId] = useState(null);
  const [dbSyncError, setDbSyncError] = useState("");
  const [selectedIdeaId, setSelectedIdeaId] = useState("idea-1");
  const [activeFilter, setActiveFilter] = useState("all");
  const [pacing, setPacing] = useState("fast");
  const [remixSeed, setRemixSeed] = useState(0);
  const [spotlight, setSpotlight] = useState({ x: 50, y: 12 });
  const [cardTilts, setCardTilts] = useState({});
  const [ideasState, setIdeasState] = useState(() =>
    getStoredProfile()?.business?.one_liner
      ? { status: "loading", ideas: [], generator: "", error: "" }
      : {
          status: "error",
          ideas: [],
          generator: "",
          error:
            "Finish the discovery quiz first, so we can build ideas from your answers.",
        }
  );
  const shownTitlesRef = useRef([]);

  // 3 ideas for today from the /idei rules (server: /api/ideas).
  useEffect(() => {
    const profile = getStoredProfile();
    if (!profile?.business?.one_liner) return;
    let active = true;
    fetch("/api/ideas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        profile,
        seed: remixSeed,
        exclude: shownTitlesRef.current,
      }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
        return { data, generator: res.headers.get("X-Flow-Generator") || "" };
      })
      .then(({ data, generator }) => {
        if (!active) return;
        const ideas = data.ideas || [];
        shownTitlesRef.current = [
          ...shownTitlesRef.current,
          ...ideas.map((i) => i.title),
        ].slice(-12);
        localStorage.setItem("flow_ideas_today", JSON.stringify(data));
        setIdeasState({ status: "ready", ideas, generator, error: "" });
        if (ideas[0]) setSelectedIdeaId(ideas[0].id);
      })
      .catch((err) => {
        if (!active) return;
        setIdeasState({
          status: "error",
          ideas: [],
          generator: "",
          error: err.message || "Could not generate ideas.",
        });
      });
    return () => {
      active = false;
    };
  }, [remixSeed]);

  useEffect(() => {
    localStorage.setItem("flow_profile_completed", "true");
  }, []);

  const hydrateFromSupabase = async (isActive = () => true) => {
    if (!supabase) return;

    const {
      data: { user: authUser },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !authUser || !isActive()) return;

    setUser((prev) => {
      const nextUser = {
        ...(prev || {}),
        id: authUser.id,
        email: authUser.email || prev?.email || "",
        isLoggedIn: true,
      };
      localStorage.setItem("flow_user", JSON.stringify(nextUser));
      return nextUser;
    });

    const { data, error } = await supabase
      .from("brand_profiles")
      .select(
        `
        id,
        business_name,
        industry,
        product_or_service,
        differentiator,
        target_audience,
        age_group,
        interests_needs_motivations,
        main_goal,
        desired_action,
        brand_personality,
        visual_style,
        emotions,
        platform,
        video_type,
        assets,
        avoid,
        answers_json
      `
      )
      .eq("user_id", authUser.id)
      .maybeSingle();

    if (!isActive()) return;

    if (error) {
      setDbSyncError(`Could not load brand profile from database: ${error.message}`);
      return;
    }

    if (!data) return;

    localStorage.setItem("flow_profile_completed", "true");
    setDbSyncError("");
    setBrandProfileId(data.id);

    const hasJsonAnswers =
      data.answers_json &&
      typeof data.answers_json === "object" &&
      Object.keys(data.answers_json).length > 0;

    const mergedBrief = hasJsonAnswers
      ? { ...getStoredBrief(), ...data.answers_json }
      : {
          ...getStoredBrief(),
          q1_businessName: data.business_name || "",
          q2_industry: data.industry || "",
          q3_productOrService: data.product_or_service || "",
          q4_differentiator: data.differentiator || "",
          q5_targetAudience: data.target_audience || "",
          q6_ageGroup: data.age_group || "",
          q7_interestsNeedsMotivations:
            data.interests_needs_motivations || "",
          q8_mainGoal: data.main_goal || "",
          q9_desiredAction: data.desired_action || "",
          q10_brandPersonality: data.brand_personality || "",
          q11_visualStyle: data.visual_style || "",
          q12_emotions: data.emotions || "",
          q13_platform: data.platform || "",
          q14_videoType: data.video_type || "",
          q15_assets: data.assets || "",
          q16_avoid: data.avoid || "",
        };

    setAnswers(mergedBrief);
    localStorage.setItem("flow_user_brief", JSON.stringify(mergedBrief));
  };

  useEffect(() => {
    let active = true;
    hydrateFromSupabase(() => active);

    const syncStorage = () => {
      setUser(getStoredUser());
      setAnswers(getStoredBrief());
      hydrateFromSupabase(() => active);
    };

    const { data: authListener } = supabase
      ? supabase.auth.onAuthStateChange(() => {
          hydrateFromSupabase(() => active);
        })
      : { data: null };

    window.addEventListener("storage", syncStorage);
    window.addEventListener("flow-auth-change", syncStorage);
    return () => {
      active = false;
      authListener?.subscription?.unsubscribe();
      window.removeEventListener("storage", syncStorage);
      window.removeEventListener("flow-auth-change", syncStorage);
    };
  }, []);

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

    const fontSize = 11;
    const columns = Math.ceil(canvas.width / 36);

    const streamStates = Array.from({ length: columns }, () => {
      const line = CODE_LINES[Math.floor(Math.random() * CODE_LINES.length)];
      return {
        x: Math.random() * canvas.width,
        y: Math.random() * -canvas.height,
        speed: 0.45 + Math.random() * 0.7,
        line,
        charIdx: 0,
        opacity: 0.04 + Math.random() * 0.06,
      };
    });

    let animationId;
    const draw = () => {
      ctx.fillStyle = "rgba(2, 4, 3, 0.25)";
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
          s.speed = 0.45 + Math.random() * 0.7;
          s.opacity = 0.04 + Math.random() * 0.06;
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

  const userName = resolveUserName(user);
  const synthesis = useMemo(
    () => buildBrandSynthesis(answers, userName, remixSeed),
    [answers, userName, remixSeed]
  );

  const ideaCards = useMemo(
    () =>
      ideasState.ideas.map((idea, k) => {
        const [c1, c2] = IDEA_COLORS[k % IDEA_COLORS.length];
        return {
          id: idea.id,
          category: idea.source,
          tag: `Idea 0${k + 1} • ${
            idea.source === "outlier" ? "Working on YouTube" : "From your answers"
          }`,
          title: idea.title,
          styleBadge: idea.hook_formula,
          imageUrl: createIdeaArtworkDataUrl(
            c1,
            c2,
            idea.hook_formula,
            idea.hook_on_screen,
            remixSeed + k
          ),
          description: idea.hook_spoken,
          idea,
        };
      }),
    [ideasState.ideas, remixSeed]
  );

  const visibleIdeas = useMemo(() => {
    if (activeFilter === "all") return ideaCards;
    return ideaCards.filter((item) => item.category === activeFilter);
  }, [ideaCards, activeFilter]);

  const activeConcept = useMemo(
    () => ideaCards.find((item) => item.id === selectedIdeaId) || ideaCards[0],
    [ideaCards, selectedIdeaId]
  );

  const activePacingLabel =
    PACING_MODES.find((m) => m.id === pacing)?.label || "Fast Cut (15s)";

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setSpotlight({ x, y });
  };

  const handleCardMouseMove = (e, ideaId) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setCardTilts((prev) => ({
      ...prev,
      [ideaId]: {
        rx: (-py * 8).toFixed(2),
        ry: (px * 8).toFixed(2),
      },
    }));
  };

  const handleCardMouseLeave = (ideaId) => {
    setCardTilts((prev) => ({
      ...prev,
      [ideaId]: { rx: 0, ry: 0 },
    }));
  };

  const handleSelectIdea = (idea) => {
    const enrichedConcept = {
      ...idea,
      pacing: activePacingLabel,
      brandProfileId,
    };
    setSelectedIdeaId(idea.id);
    localStorage.setItem(
      "flow_selected_concept",
      JSON.stringify(enrichedConcept)
    );
    navigate("/upload", { state: { selectedConcept: enrichedConcept } });
  };

  const handleOpenStudio = () => {
    if (activeConcept) {
      handleSelectIdea(activeConcept);
    } else {
      navigate("/upload");
    }
  };

  return (
    <main
      className="ps-page"
      onMouseMove={handleMouseMove}
      style={{
        "--spot-x": `${spotlight.x}%`,
        "--spot-y": `${spotlight.y}%`,
      }}
    >
      <canvas ref={canvasRef} className="ps-canvas" />
      <div className="ps-vignette" aria-hidden="true" />

      <div className="ps-container">
        <header className="ps-conclusion-card">
          <div className="ps-conclusion-top">
            <div className="ps-identity">
              <div className="ps-avatar" aria-hidden="true">
                {synthesis.brand.charAt(0).toUpperCase()}
              </div>
              <div className="ps-identity-text">
                <h1 className="ps-title">{synthesis.brand}</h1>
                <p className="ps-owner-line">
                  Prepared for <strong>{userName}</strong>
                  {user?.email ? ` • ${user.email}` : ""}
                </p>
              </div>
            </div>
          </div>

          {dbSyncError && (
            <div className="ps-guardrail-box is-negative" role="alert">
              <div className="ps-guardrail-head">
                <span>Database Sync Warning</span>
              </div>
              <p>{dbSyncError}</p>
            </div>
          )}

          <div className="ps-executive-box">
            <span className="ps-section-kicker">Profile Conclusion</span>
            <p className="ps-conclusion-text">{synthesis.summaryParagraph}</p>

            {(synthesis.assets || synthesis.avoid) && (
              <div className="ps-guardrails-grid">
                <GuardrailBox
                  label="Assets Ready"
                  text={synthesis.assets}
                  variant="is-positive"
                />
                <GuardrailBox
                  label="Avoid"
                  text={synthesis.avoid}
                  variant="is-negative"
                />
              </div>
            )}
          </div>

          <div className="ps-pillars-grid">
            {synthesis.pillars.map((pillar) => (
              <div className="ps-pillar-card" key={pillar.label}>
                <span className="ps-pillar-label">{pillar.label}</span>
                <strong>{pillar.value}</strong>
                <p>{pillar.detail}</p>
              </div>
            ))}
          </div>
        </header>

        <section className="ps-ideas-section" aria-label="Recommended project ideas">
          <div className="ps-ideas-toolbar">
            <div>
              <span className="ps-section-kicker">
                Ideas for today • from your answers and what works this week
              </span>
              <h2>Here are 3 ideas for today's video</h2>
            </div>

            <div className="ps-toolbar-controls">
              <div
                className="ps-filter-group"
                role="group"
                aria-label="Filter concepts"
              >
                {[
                  { id: "all", label: `All (${ideaCards.length})` },
                  { id: "quiz", label: "From your answers" },
                  { id: "outlier", label: "Working on YouTube" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className={`ps-filter-btn ${
                      activeFilter === tab.id ? "is-active" : ""
                    }`}
                    onClick={() => setActiveFilter(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="ps-btn-secondary ps-remix-btn"
                disabled={ideasState.status === "loading"}
                onClick={() => {
                  setIdeasState((prev) => ({ ...prev, status: "loading", error: "" }));
                  setRemixSeed((prev) => prev + 1);
                }}
              >
                {ideasState.status === "loading" ? "Thinking..." : "↻ New ideas"}
              </button>
            </div>
          </div>

          {activeConcept && (
            <div className="ps-live-bar">
              <div className="ps-live-bar-info">
                <span className="ps-pulse-dot" aria-hidden="true" />
                <span>
                  Active Concept: <strong>{activeConcept.title}</strong> •{" "}
                  <span className="ps-accent-text">{activePacingLabel}</span>
                </span>
              </div>

              <div className="ps-pacing-pills">
                {PACING_MODES.map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    className={`ps-pacing-pill ${
                      pacing === mode.id ? "is-active" : ""
                    }`}
                    onClick={() => setPacing(mode.id)}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {ideasState.status === "loading" && (
            <p className="ps-ideas-status" role="status">
              Building 3 ideas from your answers...
            </p>
          )}
          {ideasState.status === "error" && (
            <div className="ps-guardrail-box is-negative" role="alert">
              <p>{ideasState.error}</p>
            </div>
          )}

          <div className="ps-ideas-grid">
            {visibleIdeas.map((idea, index) => {
              const isSelected = selectedIdeaId === idea.id;
              const tilt = cardTilts[idea.id] || { rx: 0, ry: 0 };

              return (
                <article
                  key={`${idea.id}-${remixSeed}`}
                  className={`ps-idea-card ${isSelected ? "is-selected" : ""}`}
                  style={{
                    "--stagger": `${index * 80}ms`,
                    transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) ${
                      isSelected ? "translateY(-4px)" : ""
                    }`,
                  }}
                  onMouseMove={(e) => handleCardMouseMove(e, idea.id)}
                  onMouseLeave={() => handleCardMouseLeave(idea.id)}
                  onClick={() => setSelectedIdeaId(idea.id)}
                >
                  <div className="ps-square-image-wrap">
                    <img
                      src={idea.imageUrl}
                      alt={idea.title}
                      className="ps-square-image"
                    />
                  </div>

                  <div className="ps-idea-body">
                    <div className="ps-idea-meta-row">
                      <span className="ps-idea-tag">{idea.tag}</span>
                      <span className="ps-idea-style">
                        {idea.styleBadge} • {activePacingLabel}
                      </span>
                    </div>

                    <h3>{idea.title}</h3>
                    <p className="ps-idea-desc">
                      <span className="ps-idea-label">Say:</span> {idea.description}
                    </p>
                    <p className="ps-idea-onscreen">
                      <span className="ps-idea-label">On screen:</span>{" "}
                      {idea.idea.hook_on_screen}
                    </p>
                    <ul className="ps-idea-points">
                      {idea.idea.key_points.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                    <p className="ps-idea-origin">
                      <span className="ps-idea-score">{idea.idea.score}/10</span>{" "}
                      {idea.idea.origin}
                    </p>
                    {idea.idea.evidence && (
                      <a
                        className="ps-idea-evidence"
                        href={idea.idea.evidence.url}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                      >
                        ▶ {idea.idea.evidence.multiple}x usual views •{" "}
                        {idea.idea.evidence.channel}
                      </a>
                    )}

                    <button
                      type="button"
                      className="ps-btn-primary ps-idea-cta"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectIdea(idea);
                      }}
                    >
                      Use this idea →
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <footer className="ps-footer">
          <button
            type="button"
            className="ps-btn-secondary"
            onClick={() => navigate("/prices")}
          >
            Explore Plans →
          </button>

          <button
            type="button"
            className="ps-btn-primary"
            onClick={handleOpenStudio}
          >
            Open Studio →
          </button>
        </footer>
      </div>
    </main>
  );
}

export default ProfileSummary;