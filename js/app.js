const DATA_URL = "./data/titles.json";
const MAX_HISTORY = 8;

const state = {
  data: null,
  userName: "",
  badgePhoto: null,
  linkedinIndex: 0,
  current: {
    level: "",
    domain: "",
    role: "",
    department: "",
    tagline: "",
    perk: "",
    salary: "",
    company: "",
    motto: "",
    employeeId: "",
    clearance: "",
    responsibilities: [],
    imageStyle: "",
    imageProp: "",
    imageExpression: ""
  },
  locks: {
    level: false,
    domain: false,
    role: false
  },
  history: []
};

const els = {
  appTitle: document.getElementById("app-title"),
  appSubtitle: document.getElementById("app-subtitle"),
  heroOverlay: document.getElementById("hero-overlay"),
  heroOverlayCompany: document.getElementById("hero-overlay-company"),
  heroOverlayName: document.getElementById("hero-overlay-name"),
  heroOverlayTitle: document.getElementById("hero-overlay-title"),
  heroOverlayMeta: document.getElementById("hero-overlay-meta"),
  errorBanner: document.getElementById("error-banner"),
  userNameInput: document.getElementById("user-name-input"),
  deptBadge: document.getElementById("dept-badge"),
  slotLevel: document.getElementById("slot-level"),
  slotDomain: document.getElementById("slot-domain"),
  slotRole: document.getElementById("slot-role"),
  jobTagline: document.getElementById("job-tagline"),
  jobPerk: document.getElementById("job-perk"),
  jobSalary: document.getElementById("job-salary"),
  jobResponsibilities: document.getElementById("job-responsibilities"),
  shuffleRespBtn: document.getElementById("shuffle-resp-btn"),
  generateBtn: document.getElementById("generate-btn"),
  copyBtn: document.getElementById("copy-btn"),
  shareBtn: document.getElementById("share-btn"),
  badgeCanvas: document.getElementById("badge-canvas"),
  badgePhotoInput: document.getElementById("badge-photo-input"),
  uploadPhotoBtn: document.getElementById("upload-photo-btn"),
  removePhotoBtn: document.getElementById("remove-photo-btn"),
  downloadBadgeBtn: document.getElementById("download-badge-btn"),
  emailSignature: document.getElementById("email-signature"),
  copySigBtn: document.getElementById("copy-sig-btn"),
  linkedinPost: document.getElementById("linkedin-post"),
  shuffleLinkedinBtn: document.getElementById("shuffle-linkedin-btn"),
  copyLinkedinBtn: document.getElementById("copy-linkedin-btn"),
  imagePrompt: document.getElementById("image-prompt"),
  shuffleImagePromptBtn: document.getElementById("shuffle-image-prompt-btn"),
  copyImagePromptBtn: document.getElementById("copy-image-prompt-btn"),
  postersSection: document.getElementById("posters-section"),
  postersGrid: document.getElementById("posters-grid"),
  lightbox: document.getElementById("lightbox"),
  lightboxImg: document.getElementById("lightbox-img"),
  lightboxCaption: document.getElementById("lightbox-caption"),
  lightboxClose: document.getElementById("lightbox-close"),
  historySection: document.getElementById("history-section"),
  historyList: document.getElementById("history-list"),
  clearHistoryBtn: document.getElementById("clear-history-btn"),
  listLevels: document.getElementById("list-levels"),
  listDomains: document.getElementById("list-domains"),
  listRoles: document.getElementById("list-roles"),
  countLevels: document.getElementById("count-levels"),
  countDomains: document.getElementById("count-domains"),
  countRoles: document.getElementById("count-roles"),
  lockButtons: document.querySelectorAll(".lock-btn"),
  toast: document.getElementById("toast")
};

let toastTimer = null;

function pickRandom(list, exclude = null) {
  if (!Array.isArray(list) || list.length === 0) return "";
  if (list.length === 1) return list[0];
  let choice = list[Math.floor(Math.random() * list.length)];
  if (exclude !== null && choice === exclude) {
    const nextIndex = (list.indexOf(choice) + 1) % list.length;
    choice = list[nextIndex];
  }
  return choice;
}

function pickUnique(list, count = 3) {
  if (!Array.isArray(list) || list.length === 0) return [];
  const pool = [...list];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
}

function getFullTitle(entry = state.current) {
  return `${entry.level} ${entry.domain} ${entry.role}`.replace(/\s+/g, " ").trim();
}

function getDisplayName() {
  return state.userName.trim() || "Alex";
}

function getInitials(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AL";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.remove("is-visible");
  }, 2000);
}

async function copyText(text, successMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg);
  } catch {
    showToast("Copy failed — select text manually.");
  }
}

function animateSlots(slotsToAnimate) {
  slotsToAnimate.forEach((el) => {
    el.classList.add("is-rolling");
    requestAnimationFrame(() => {
      setTimeout(() => el.classList.remove("is-rolling"), 110);
    });
  });
}

function buildEmailSignature() {
  const name = getDisplayName();
  const title = getFullTitle();
  const { company, department, employeeId, motto } = state.current;
  return `— ${name}, ${title}\n${department} @ ${company} (${employeeId})\n"${motto}"`;
}

function buildLinkedinPost() {
  const templates = state.data?.linkedinTemplates || [];
  if (templates.length === 0) return "";
  const template = templates[state.linkedinIndex % templates.length];
  const replacements = {
    "{name}": getDisplayName(),
    "{title}": getFullTitle(),
    "{company}": state.current.company,
    "{department}": state.current.department,
    "{perk}": state.current.perk,
    "{motto}": state.current.motto
  };
  let output = template;
  Object.entries(replacements).forEach(([token, val]) => {
    output = output.replaceAll(token, val);
  });
  return output;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapLines(ctx, text, maxWidth, maxLines = 2) {
  const words = text.split(" ");
  const lines = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current) {
    const remainingIndex = words.slice(lines.join(" ").split(" ").filter(Boolean).length).join(" ");
    lines.push(lines.length === maxLines - 1 ? remainingIndex : current);
  }
  return lines.slice(0, maxLines);
}

function renderBadgeCanvas() {
  const canvas = els.badgeCanvas;
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;

  const displayName = state.userName.trim() || "Alex Rivera";
  const title = getFullTitle();
  const { company, department, employeeId, motto, clearance } = state.current;

  ctx.clearRect(0, 0, W, H);

  // Realistic CR80 PVC white card body
  const cardX = 10;
  const cardY = 10;
  const cardW = W - 20;
  const cardH = H - 20;
  const cardR = 26;

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, cardR);
  const pvcGrad = ctx.createLinearGradient(0, cardY, W, H);
  pvcGrad.addColorStop(0, "#ffffff");
  pvcGrad.addColorStop(0.6, "#f8fafc");
  pvcGrad.addColorStop(1, "#eef2f7");
  ctx.fillStyle = pvcGrad;
  ctx.fill();
  ctx.clip();

  // Subtle corporate security guilloche / diagonal watermark lines
  ctx.strokeStyle = "rgba(15, 39, 68, 0.035)";
  ctx.lineWidth = 1;
  for (let i = -H; i < W + H; i += 22) {
    ctx.beginPath();
    ctx.moveTo(i, cardY);
    ctx.lineTo(i - H, H);
    ctx.stroke();
  }

  // Deep Corporate Navy Header Band
  const headerH = 122;
  const headerGrad = ctx.createLinearGradient(cardX, cardY, W, headerH);
  headerGrad.addColorStop(0, "#0b1f3a");
  headerGrad.addColorStop(0.65, "#12325c");
  headerGrad.addColorStop(1, "#1b4980");
  ctx.fillStyle = headerGrad;
  ctx.fillRect(cardX, cardY, cardW, headerH);

  // Crisp metallic blue-teal accent rule under header
  const accentGrad = ctx.createLinearGradient(cardX, 0, W - cardX, 0);
  accentGrad.addColorStop(0, "#2563eb");
  accentGrad.addColorStop(0.5, "#0ea5e9");
  accentGrad.addColorStop(1, "#10b981");
  ctx.fillStyle = accentGrad;
  ctx.fillRect(cardX, cardY + headerH, cardW, 7);

  // Die-cut Lanyard Slot (centered in header)
  drawRoundedRect(ctx, W / 2 - 54, 24, 108, 16, 8);
  ctx.fillStyle = "#06101f";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Corporate Vector Logo Mark (top-left)
  const logoX = 46;
  const logoY = 58;
  drawRoundedRect(ctx, logoX, logoY, 44, 44, 10);
  ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Geometric overlapping diamonds inside logo
  ctx.fillStyle = "#38bdf8";
  ctx.beginPath();
  ctx.moveTo(logoX + 18, logoY + 10);
  ctx.lineTo(logoX + 30, logoY + 22);
  ctx.lineTo(logoX + 18, logoY + 34);
  ctx.lineTo(logoX + 6, logoY + 22);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(logoX + 27, logoY + 10);
  ctx.lineTo(logoX + 38, logoY + 22);
  ctx.lineTo(logoX + 27, logoY + 34);
  ctx.lineTo(logoX + 16, logoY + 22);
  ctx.closePath();
  ctx.fill();

  // Company Name & Subtitle
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 24px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(company.toUpperCase(), logoX + 58, 80, 440);

  ctx.fillStyle = "rgba(226, 232, 240, 0.78)";
  ctx.font = "600 12px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("CORPORATE EMPLOYEE IDENTIFICATION", logoX + 58, 100);

  // Clearance Badge Pill (top-right of header)
  ctx.font = "700 13px ui-monospace, SFMono-Regular, Menlo, monospace";
  const pillText = clearance || "STAFF ACCESS";
  const pillW = ctx.measureText(pillText).width + 26;
  const pillX = W - 44 - pillW;
  drawRoundedRect(ctx, pillX, 64, pillW, 30, 6);
  ctx.fillStyle = "rgba(16, 185, 129, 0.2)";
  ctx.fill();
  ctx.strokeStyle = "rgba(110, 231, 183, 0.65)";
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.fillStyle = "#a7f3d0";
  ctx.fillText(pillText, pillX + 13, 84);

  // Left Column: Portrait ID Photo Box
  const photoX = 46;
  const photoY = 166;
  const photoW = 186;
  const photoH = 224;

  drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 14);
  const photoBg = ctx.createLinearGradient(photoX, photoY, photoX, photoY + photoH);
  photoBg.addColorStop(0, "#dbeafe");
  photoBg.addColorStop(1, "#bfdbfe");
  ctx.fillStyle = photoBg;
  ctx.fill();

  // Corporate portrait photo (uploaded image or default silhouette + initials)
  ctx.save();
  drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 14);
  ctx.clip();

  if (state.badgePhoto) {
    const img = state.badgePhoto;
    const scale = Math.max(photoW / img.naturalWidth, photoH / img.naturalHeight);
    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;
    const drawX = photoX + (photoW - drawW) / 2;
    const drawY = photoY + (photoH - drawH) * 0.25;
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
  } else {
    // Subtle studio backdrop radial highlight
    const studioGlow = ctx.createRadialGradient(
      photoX + photoW / 2,
      photoY + 75,
      10,
      photoX + photoW / 2,
      photoY + 95,
      120
    );
    studioGlow.addColorStop(0, "rgba(255, 255, 255, 0.65)");
    studioGlow.addColorStop(1, "rgba(147, 197, 253, 0)");
    ctx.fillStyle = studioGlow;
    ctx.fillRect(photoX, photoY, photoW, photoH);

    // Shoulders / blazer silhouette
    ctx.fillStyle = "#1e3a5f";
    ctx.beginPath();
    ctx.ellipse(photoX + photoW / 2, photoY + photoH + 14, 78, 68, 0, Math.PI, 0);
    ctx.fill();

    // Collar / tie accent
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(photoX + photoW / 2 - 20, photoY + 158);
    ctx.lineTo(photoX + photoW / 2 + 20, photoY + 158);
    ctx.lineTo(photoX + photoW / 2, photoY + 202);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#2563eb";
    ctx.beginPath();
    ctx.moveTo(photoX + photoW / 2 - 6, photoY + 166);
    ctx.lineTo(photoX + photoW / 2 + 6, photoY + 166);
    ctx.lineTo(photoX + photoW / 2 + 9, photoY + 215);
    ctx.lineTo(photoX + photoW / 2 - 9, photoY + 215);
    ctx.closePath();
    ctx.fill();

    // Avatar head badge with crisp initials
    ctx.beginPath();
    ctx.arc(photoX + photoW / 2, photoY + 94, 46, 0, Math.PI * 2);
    ctx.fillStyle = "#0f2744";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 34px system-ui, -apple-system, Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(getInitials(displayName), photoX + photoW / 2, photoY + 96);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
  }
  ctx.restore();

  // Photo border
  drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 14);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Subtle Holographic Security Seal overlapping bottom-right of photo
  const sealX = photoX + photoW - 14;
  const sealY = photoY + photoH - 14;
  const holoGrad = ctx.createLinearGradient(sealX - 24, sealY - 24, sealX + 24, sealY + 24);
  holoGrad.addColorStop(0, "rgba(56, 189, 248, 0.7)");
  holoGrad.addColorStop(0.5, "rgba(167, 139, 250, 0.7)");
  holoGrad.addColorStop(1, "rgba(52, 211, 153, 0.7)");
  ctx.beginPath();
  ctx.arc(sealX, sealY, 22, 0, Math.PI * 2);
  ctx.fillStyle = holoGrad;
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 10px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("VERIFIED", sealX, sealY + 3);
  ctx.textAlign = "left";

  // Gold EMV / RFID Smart Chip below photo (authentic access card look)
  const chipX = 46;
  const chipY = 414;
  const chipW = 54;
  const chipH = 40;
  drawRoundedRect(ctx, chipX, chipY, chipW, chipH, 7);
  const chipGrad = ctx.createLinearGradient(chipX, chipY, chipX + chipW, chipY + chipH);
  chipGrad.addColorStop(0, "#f6d365");
  chipGrad.addColorStop(0.5, "#d4a017");
  chipGrad.addColorStop(1, "#f3c95b");
  ctx.fillStyle = chipGrad;
  ctx.fill();
  ctx.strokeStyle = "#a16207";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Chip contact lines
  ctx.strokeStyle = "rgba(120, 53, 15, 0.45)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(chipX + 18, chipY);
  ctx.lineTo(chipX + 18, chipY + chipH);
  ctx.moveTo(chipX + 36, chipY);
  ctx.lineTo(chipX + 36, chipY + chipH);
  ctx.moveTo(chipX, chipY + 14);
  ctx.lineTo(chipX + chipW, chipY + 14);
  ctx.moveTo(chipX, chipY + 26);
  ctx.lineTo(chipX + chipW, chipY + 26);
  ctx.stroke();

  // Contactless RFID wave arcs next to chip
  ctx.strokeStyle = "#64748b";
  ctx.lineWidth = 2;
  for (let r = 8; r <= 20; r += 6) {
    ctx.beginPath();
    ctx.arc(chipX + chipW + 14, chipY + chipH / 2, r, -0.55, 0.55);
    ctx.stroke();
  }

  ctx.fillStyle = "#64748b";
  ctx.font = "700 10px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("RFID ACCESS", chipX, chipY + chipH + 18);

  // Right Column: Employee Details
  const infoX = 266;
  const maxInfoW = W - infoX - 44;

  // Full Name
  ctx.fillStyle = "#0f172a";
  ctx.font = "800 38px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(displayName, infoX, 200, maxInfoW);

  // Generated Job Title (corporate royal blue, wrapped cleanly)
  ctx.fillStyle = "#1d4ed8";
  ctx.font = "700 24px system-ui, -apple-system, Segoe UI, sans-serif";
  const titleLines = wrapLines(ctx, title, maxInfoW, 2);
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, infoX, 238 + idx * 31, maxInfoW);
  });

  // Thin rule under title
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(infoX, 290);
  ctx.lineTo(W - 44, 290);
  ctx.stroke();

  // Structured 2x2 Corporate Metadata Grid
  const col2X = infoX + 315;

  // Row 1: Department & Employee ID
  ctx.fillStyle = "#64748b";
  ctx.font = "700 12px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("DEPARTMENT", infoX, 316);
  ctx.fillText("EMPLOYEE ID", col2X, 316);

  ctx.fillStyle = "#0f172a";
  ctx.font = "700 19px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText(department, infoX, 342, 295);

  ctx.fillStyle = "#0f2744";
  ctx.font = "700 20px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(employeeId, col2X, 342);

  // Row 2: Issued & Valid Thru
  ctx.fillStyle = "#64748b";
  ctx.font = "700 12px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("ISSUED", infoX, 376);
  ctx.fillText("VALID THRU", col2X, 376);

  ctx.fillStyle = "#334155";
  ctx.font = "600 17px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("NOV 2026", infoX, 400);
  ctx.fillText("NEXT REORG", col2X, 400);

  // Bottom Corporate Footer Strip
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(infoX, 418, W - infoX - 44, 1);

  // Official Motto (bottom-left of right column)
  ctx.fillStyle = "#64748b";
  ctx.font = "700 11px system-ui, -apple-system, Segoe UI, sans-serif";
  ctx.fillText("AUTHORIZED MOTTO", infoX, 442);

  ctx.fillStyle = "#1e293b";
  ctx.font = "italic 600 17px Georgia, serif";
  ctx.fillText(`"${motto}"`, infoX, 468, 355);

  // Realistic Code-128 Style Barcode (bottom-right)
  const barXStart = W - 218;
  const barY = 432;
  const barH = 48;
  const pattern = [2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 1, 3, 2, 1, 2, 2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2];
  let cursorX = barXStart;
  ctx.fillStyle = "#0f172a";
  pattern.forEach((w, i) => {
    if (i % 2 === 0) {
      ctx.fillRect(cursorX, barY, w * 2.1, barH);
    }
    cursorX += w * 2.1 + 1.8;
  });

  // Barcode human-readable code
  ctx.fillStyle = "#475569";
  ctx.font = "600 11px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  const barcodeLabel = `* ${employeeId.replace("#", "")}-CORP-2026 *`;
  ctx.fillText(barcodeLabel, barXStart + 86, barY + barH + 15);
  ctx.textAlign = "left";

  ctx.restore();

  // Subtle PVC card outer rim border
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, cardR);
  ctx.strokeStyle = "rgba(15, 23, 42, 0.22)";
  ctx.lineWidth = 2;
  ctx.stroke();
}

function buildImagePrompt() {
  const name = getDisplayName();
  const title = getFullTitle();
  const {
    company,
    department,
    employeeId,
    motto,
    perk,
    responsibilities,
    imageStyle,
    imageProp,
    imageExpression
  } = state.current;
  const topTask = responsibilities?.[0] || "attending endless alignment meetings";

  return (
    `Generate an image of ${name}, a ${title} in the ${department} department at ${company}. ` +
    `Style: ${imageStyle}. ` +
    `Scene & Props: ${imageProp}, wearing a visible corporate lanyard badge labeled "${company}" and "${employeeId}". ` +
    `Expression: ${imageExpression}. ` +
    `Subtle humorous office details inspired by their role: "${topTask}", perk "${perk}", and a small desk sign reading "${motto}". ` +
    `High resolution, realistic lighting, crisp focus, modern 2026 workplace aesthetic.`
  );
}

function renderHeroOverlay(animate = false) {
  if (!els.heroOverlay) return;
  const displayName = state.userName.trim() || "Alex Rivera";
  els.heroOverlayCompany.textContent = state.current.company;
  els.heroOverlayName.textContent = displayName;
  els.heroOverlayTitle.textContent = getFullTitle();
  els.heroOverlayMeta.textContent = `${state.current.department} • "${state.current.motto}"`;

  if (animate) {
    els.heroOverlay.classList.add("is-updating");
    requestAnimationFrame(() => {
      setTimeout(() => els.heroOverlay.classList.remove("is-updating"), 130);
    });
  }
}

function renderPersonalizedOutputs(animateHero = false) {
  els.emailSignature.textContent = buildEmailSignature();
  els.linkedinPost.textContent = buildLinkedinPost();
  els.imagePrompt.textContent = buildImagePrompt();
  renderHeroOverlay(animateHero);
  renderBadgeCanvas();
}

function renderResponsibilities() {
  els.jobResponsibilities.innerHTML = "";
  const fragment = document.createDocumentFragment();
  (state.current.responsibilities || []).forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    fragment.appendChild(li);
  });
  els.jobResponsibilities.appendChild(fragment);
}

function renderCurrent() {
  const { level, domain, role, department, tagline, perk, salary } = state.current;
  els.slotLevel.textContent = level;
  els.slotDomain.textContent = domain;
  els.slotRole.textContent = role;
  els.deptBadge.textContent = department;
  els.jobTagline.textContent = `"${tagline}"`;
  els.jobPerk.textContent = perk;
  els.jobSalary.textContent = salary;
  renderResponsibilities();

  const fullTitle = getFullTitle();
  const tweetText = `My new job title is "${fullTitle}" — ${tagline}`;
  els.shareBtn.href = `https://x.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;

  highlightActiveChips();
  renderPersonalizedOutputs(true);
}

function highlightActiveChips() {
  document.querySelectorAll(".chip").forEach((chip) => {
    const slot = chip.dataset.slot;
    const isActive = state.current[slot] === chip.dataset.value;
    chip.classList.toggle("is-active", isActive);
  });
}

function recordHistory() {
  const snapshot = { ...state.current };
  const title = getFullTitle(snapshot);
  state.history = [
    snapshot,
    ...state.history.filter((item) => getFullTitle(item) !== title)
  ].slice(0, MAX_HISTORY);
  renderHistory();
}

function renderHistory() {
  if (state.history.length <= 1) {
    els.historySection.hidden = true;
    return;
  }

  els.historySection.hidden = false;
  els.historyList.innerHTML = "";

  state.history.slice(1).forEach((entry) => {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "history-item";
    btn.textContent = getFullTitle(entry);
    btn.addEventListener("click", () => {
      state.current = { ...entry };
      renderCurrent();
      showToast("Restored title");
    });
    li.appendChild(btn);
    els.historyList.appendChild(li);
  });
}

function generateTitle() {
  if (!state.data) return;

  const animated = [];
  if (!state.locks.level) {
    state.current.level = pickRandom(state.data.levels, state.current.level);
    animated.push(els.slotLevel);
  }
  if (!state.locks.domain) {
    state.current.domain = pickRandom(state.data.domains, state.current.domain);
    animated.push(els.slotDomain);
  }
  if (!state.locks.role) {
    state.current.role = pickRandom(state.data.roles, state.current.role);
    animated.push(els.slotRole);
  }

  state.current.department = pickRandom(state.data.departments, state.current.department);
  state.current.tagline = pickRandom(state.data.taglines, state.current.tagline);
  state.current.perk = pickRandom(state.data.perks, state.current.perk);
  state.current.salary = pickRandom(state.data.salaries, state.current.salary);
  state.current.company = pickRandom(state.data.companies, state.current.company);
  state.current.motto = pickRandom(state.data.mottos, state.current.motto);
  state.current.employeeId = pickRandom(state.data.employeeIds, state.current.employeeId);
  state.current.clearance = pickRandom(state.data.clearanceLevels, state.current.clearance);
  state.current.responsibilities = pickUnique(state.data.responsibilities, 3);
  state.current.imageStyle = pickRandom(state.data.imagePromptStyles, state.current.imageStyle);
  state.current.imageProp = pickRandom(state.data.imagePromptProps, state.current.imageProp);
  state.current.imageExpression = pickRandom(state.data.imagePromptExpressions, state.current.imageExpression);

  animateSlots(animated);
  renderCurrent();
  recordHistory();
}

function downloadBadgePng() {
  const safeName = (state.userName.trim() || "employee")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const link = document.createElement("a");
  link.download = `company-badge-${safeName || "id"}.png`;
  link.href = els.badgeCanvas.toDataURL("image/png");
  link.click();
  showToast("Badge PNG downloaded!");
}

function openLightbox(src, caption) {
  els.lightboxImg.src = src;
  els.lightboxImg.alt = caption;
  els.lightboxCaption.textContent = caption;
  els.lightbox.hidden = false;
}

function closeLightbox() {
  els.lightbox.hidden = true;
  els.lightboxImg.src = "";
}

function renderSamplePosters(posters) {
  if (!Array.isArray(posters) || posters.length === 0) {
    els.postersSection.hidden = true;
    return;
  }

  els.postersSection.hidden = false;
  els.postersGrid.innerHTML = "";
  els.postersGrid.classList.toggle("is-single", posters.length === 1);

  const fragment = document.createDocumentFragment();
  posters.forEach((poster) => {
    const article = document.createElement("article");
    article.className = "poster-card";

    const media = document.createElement("div");
    media.className = "poster-media";
    const img = document.createElement("img");
    img.src = encodeURI(poster.src);
    img.alt = `${poster.name} — ${poster.title} at ${poster.company}`;
    img.loading = "lazy";

    const zoomTag = document.createElement("span");
    zoomTag.className = "poster-zoom-tag";
    zoomTag.textContent = "Click to zoom";

    const fullCaption = `${poster.name} — ${poster.title} (${poster.company})`;
    media.addEventListener("click", () => openLightbox(encodeURI(poster.src), fullCaption));
    media.append(img, zoomTag);

    const body = document.createElement("div");
    body.className = "poster-body";

    const kicker = document.createElement("span");
    kicker.className = "poster-kicker";
    kicker.textContent = "AI Prompt Result";

    const nameEl = document.createElement("h3");
    nameEl.className = "poster-name";
    nameEl.textContent = poster.name;

    const titleEl = document.createElement("p");
    titleEl.className = "poster-title";
    titleEl.textContent = poster.title;

    const metaEl = document.createElement("p");
    metaEl.className = "poster-meta";
    metaEl.textContent = `${poster.department} • ${poster.company}`;

    const mottoEl = document.createElement("p");
    mottoEl.className = "poster-motto";
    mottoEl.textContent = `"${poster.motto}"`;

    const captionEl = document.createElement("p");
    captionEl.className = "poster-caption";
    captionEl.textContent = poster.caption || "";

    body.append(kicker, nameEl, titleEl, metaEl, mottoEl, captionEl);
    article.append(media, body);
    fragment.appendChild(article);
  });

  els.postersGrid.appendChild(fragment);
}

function renderWordBank(container, countEl, items, slotName) {
  container.innerHTML = "";
  countEl.textContent = items.length;

  const fragment = document.createDocumentFragment();
  items.forEach((value) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.dataset.slot = slotName;
    btn.dataset.value = value;
    btn.textContent = value;
    btn.addEventListener("click", () => {
      state.current[slotName] = value;
      renderCurrent();
      recordHistory();
    });
    fragment.appendChild(btn);
  });
  container.appendChild(fragment);
}

function setupEvents() {
  els.generateBtn.addEventListener("click", generateTitle);

  els.shuffleRespBtn.addEventListener("click", () => {
    if (!state.data) return;
    state.current.responsibilities = pickUnique(state.data.responsibilities, 3);
    renderResponsibilities();
  });

  els.userNameInput.addEventListener("input", (event) => {
    state.userName = event.target.value;
    if (state.data) {
      renderPersonalizedOutputs();
    }
  });

  els.copyBtn.addEventListener("click", () => {
    copyText(`${getFullTitle()} — ${state.current.tagline}`, "Copied title!");
  });

  els.downloadBadgeBtn.addEventListener("click", downloadBadgePng);

  els.uploadPhotoBtn.addEventListener("click", () => {
    els.badgePhotoInput.click();
  });

  els.badgePhotoInput.addEventListener("change", (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast("Please select an image file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        state.badgePhoto = img;
        els.removePhotoBtn.hidden = false;
        els.uploadPhotoBtn.textContent = "Change Photo";
        renderBadgeCanvas();
        showToast("Badge photo updated!");
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  els.removePhotoBtn.addEventListener("click", () => {
    state.badgePhoto = null;
    els.badgePhotoInput.value = "";
    els.removePhotoBtn.hidden = true;
    els.uploadPhotoBtn.textContent = "Upload Photo";
    renderBadgeCanvas();
    showToast("Photo removed");
  });

  els.copySigBtn.addEventListener("click", () => {
    copyText(buildEmailSignature(), "Copied email signature!");
  });

  els.shuffleLinkedinBtn.addEventListener("click", () => {
    const total = state.data?.linkedinTemplates?.length || 1;
    state.linkedinIndex = (state.linkedinIndex + 1) % total;
    els.linkedinPost.textContent = buildLinkedinPost();
  });

  els.copyLinkedinBtn.addEventListener("click", () => {
    copyText(buildLinkedinPost(), "Copied LinkedIn post!");
  });

  els.shuffleImagePromptBtn.addEventListener("click", () => {
    if (!state.data) return;
    state.current.imageStyle = pickRandom(state.data.imagePromptStyles, state.current.imageStyle);
    state.current.imageProp = pickRandom(state.data.imagePromptProps, state.current.imageProp);
    state.current.imageExpression = pickRandom(state.data.imagePromptExpressions, state.current.imageExpression);
    els.imagePrompt.textContent = buildImagePrompt();
  });

  els.copyImagePromptBtn.addEventListener("click", () => {
    copyText(buildImagePrompt(), "Copied AI image prompt!");
  });

  els.lightboxClose.addEventListener("click", closeLightbox);
  els.lightbox.addEventListener("click", (event) => {
    if (event.target === els.lightbox) closeLightbox();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !els.lightbox.hidden) {
      closeLightbox();
    }
  });

  els.clearHistoryBtn.addEventListener("click", () => {
    state.history = state.history.slice(0, 1);
    renderHistory();
  });

  els.lockButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const slot = btn.dataset.lock;
      state.locks[slot] = !state.locks[slot];
      const locked = state.locks[slot];
      btn.setAttribute("aria-pressed", String(locked));
      const label = slot.charAt(0).toUpperCase() + slot.slice(1);
      btn.innerHTML = `<span class="lock-icon" aria-hidden="true">${locked ? "🔒" : "🔓"}</span> ${locked ? "Locked" : "Lock"} ${label}`;
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.code !== "Space") return;
    const tag = document.activeElement?.tagName;
    if (tag === "BUTTON" || tag === "A" || tag === "INPUT" || tag === "TEXTAREA") return;
    event.preventDefault();
    generateTitle();
  });
}

async function init() {
  setupEvents();
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} while loading ${DATA_URL}`);
    }
    const data = await response.json();
    state.data = data;

    if (data.app?.name) {
      document.title = data.app.name;
      els.appTitle.textContent = data.app.name;
    }
    if (data.app?.subtitle) {
      els.appSubtitle.textContent = data.app.subtitle;
    }

    renderWordBank(els.listLevels, els.countLevels, data.levels, "level");
    renderWordBank(els.listDomains, els.countDomains, data.domains, "domain");
    renderWordBank(els.listRoles, els.countRoles, data.roles, "role");
    renderSamplePosters(data.samplePosters);

    generateTitle();
  } catch (err) {
    els.errorBanner.hidden = false;
    els.errorBanner.innerHTML =
      `Could not load <code>data/titles.json</code> (${err.message}). ` +
      `If you opened <code>index.html</code> directly from disk, serve this folder with a local server (for example: <code>npx serve .</code> or <code>python -m http.server</code>).`;
  }
}

init();
