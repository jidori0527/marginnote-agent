// ===== MN Agent Lab 官方混合架构独立插件（AddonWebPanel + main.js，免 Max，v0.15.0）=====
// 支持官方 AddonWebPanel（mn.api / mn.on('practice') / mn.call）与经典 UIWebView 双模兜底

var MN_AGENT_PANEL_HTML = ""; // [内嵌面板 HTML 约 3.46MB 已抽出，见 src/app.js];
var AG_NATIVE_VERSION = "0.15.0";
var AG_HOT_PREFIX = "MNAgentLab-hot";
var AG_EDITION = "release";
var AG_LICENSE_UD_KEY = "MNAgent_LicenseKey_v1";
var AG_LICENSE_FILE_NAME = "MNAgent-license.dat";

var AG = {
  mainPath: "",
  hotBundleActive: false,
  hotBundleVersion: null,
  hotBundleReady: false,
  hotWatchdog: null,
  addon: null,
  hybridPanel: null,
  hybridContainerView: null,
  hybridContainerVerified: false,
  hybridHiddenByUs: false,
  hybridBgMiniFallback: false,
  hybridStudyView: null,
  hybridVisible: false,
  badgeByTopic: {},
  pendingQuickLaunch: null,
  quickLaunchSeq: 0,
  hybridMode: false,
  hybridError: "",
  panel: null,
  dragBar: null,
  dragPill: null,
  resizeHandle: null,
  resizeHandleSW: null,
  panMove: null,
  orbPan: null,
  panResizeSE: null,
  panResizeSW: null,
  panResizeCorner: null,
  resizeActive: false,
  moveActive: false,
  resizeCorner: "",
  resizeStudyView: null,
  resizeCachedBounds: null,
  resizeLastFrame: null,
  nativeCornerResizeActive: false,
  nativeCornerResizeLastEmit: null,
  hybridResizeBoundView: null,
  hybridResizeViews: null,
  hybridResizePans: null,
  hybridResizeContainerPan: null,
  hybridResizeCornerHint: "",
  hybridResizeStartFrame: null,
  hybridResizeLastSizeSig: "",
  nativeDrag: false,
  nativeDragError: "",
  panStartFrame: null,
  resizeStartFrame: null,
  webView: null,
  poller: null,
  busy: false,
  busyAt: 0,
  topicId: "",
  frame: null,
  savedFrame: null,
  miniCardMode: false,
  miniSavedFrame: null,
  minimized: false,
  logoImage: null,
  floatOrbEnabled: true,
  persistentOrbEnabled: true,
  followOrbEnabled: true,
  floatOrbInitialized: false,
  floatObserversBound: false,
  floatOrbView: null,
  floatOrbStudyView: null,
  floatOrbPanStart: null,
  floatOrbMoved: false,
  floatOrbSide: "right",
  floatOrbYRatio: 0.62,
  floatOrbStatus: "idle",
  floatOrbBadgeView: null,
  floatOrbRipple1: null,
  floatOrbRipple2: null,
  followBtnView: null,
  followBtnStudyView: null,
  followCtx: null,
  selRetrySeq: 0,
  capsuleBackdrop: null,
  capsuleView: null,
  capsuleTextField: null,
  capsuleBaseFrame: null,
  capsuleStudyView: null,
  capsuleCtx: null,
  wheelBackdrop: null,
  wheelContainer: null,
  wheelPreviewPill: null,
  wheelPreviewLabel: null,
  wheelPreviewDescLabel: null,
  wheelGuideDots: null,
  wheelButtons: null,
  wheelItemsCache: null,
  wheelVisible: false,
  wheelMode: "",
  wheelActiveIdx: -1,
  wheelCtx: null,
  wheelStudyView: null,
  wheelAnchorPt: null,
  wheelTracking: false,
  followPressTimer: null,
  followTouchActive: false,
  followWheelFired: false,
  followLastPt: null,
  pollTick: 0,
  lastCtxSig: "",
  bridgeUi: null,
  bridgeUiAt: 0,
  bridgeUiBusy: false,
  bridgeExcerpts: {},
  bridgeExcerptsAt: {},
  bridgeExcerptsBusy: {},
  binaryUploads: {},
  pdfImportBusy: false,
  pdfImportCooldownUntil: 0,
  physicalPageCountCache: {},
  docRefSegmentsCache: {},
  tourWindowActive: false,
  tourWindowPrev: null,
  lastTheme: "",
  themeObserverRegistered: false,
  themeObserverTarget: null
};

var AG_COLOR_MAP = {
  "浅黄": 0,
  "浅薄荷": 1,
  "淡蓝": 2,
  "浅粉": 3,
  "亮黄": 4,
  "黄": 4,
  "鲜绿": 5,
  "绿": 5,
  "天蓝": 6,
  "蓝": 6,
  "红": 7,
  "橙": 8,
  "深绿": 9,
  "深蓝": 10,
  "深红": 11,
  "白": 12,
  "浅灰": 13,
  "灰": 13,
  "中灰": 14,
  "淡紫": 15,
  "紫": 15
};

function agIsNull(v) {
  if (v === null || v === undefined) return true;
  try {
    if (typeof NSNull !== "undefined" && v === NSNull.null()) return true;
  } catch (e) {}
  try {
    var s = String(v);
    if (s === "[object NSNull]" || s === "<null>" || s === "(null)") return true;
  } catch (e2) {}
  return false;
}

function agStr(v) {
  if (agIsNull(v)) return "";
  try {
    return String(v);
  } catch (e2) {
    return "";
  }
}

function agGetBadgeKey(topicId) {
  var tid = agStr(topicId).trim();
  if (tid) return tid;
  var cur = agStr(AG.topicId).trim();
  return cur || "__global__";
}

function agGetBadgeState(topicId) {
  return AG.badgeByTopic[agGetBadgeKey(topicId)] || "idle";
}

function agPlausiblePage(v) {
  if (v === null || v === undefined || v === "") return null;
  var n = Number(v);
  if (!isFinite(n)) return null;
  var i = Math.floor(n);
  if (i < 1 || i > 9999) return null;
  return i;
}

// --- 文档引用（逻辑拼接 PDF）页码与子文档映射辅助 ---

// 读取原始正整数页码（不设 9999 上限），用于精准匹配 MN5 文档引用虚拟页号（如 6464、65811）
function agRawPageInt(v) {
  if (v === null || v === undefined || v === "") return null;
  var n = Number(v);
  if (!isFinite(n)) return null;
  var i = Math.floor(n);
  if (i < 1 || i > 2147483647) return null;
  return i;
}

function agIsPageWithinCount(page, pageCount) {
  if (page === null || page === undefined) return false;
  var p = agPlausiblePage(page);
  if (p === null) return false;
  if (pageCount && isFinite(pageCount) && pageCount > 0) {
    return p >= 1 && p <= Math.floor(pageCount);
  }
  return true;
}

function agGetDocMeta(md5, verifyPhysical) {
  var id = agStr(md5).trim();
  var out = {
    md5: id,
    title: "",
    pageCount: null,
    physicalPageCount: null,
    pathFile: ""
  };
  if (!id) return out;
  var doc = null;
  try {
    doc = Database.sharedInstance().getDocumentById(id);
  } catch (eDb) {}
  if (doc && !agIsNull(doc)) {
    try { out.title = agStr(doc.docTitle); } catch (eT) {}
    try {
      var pc = Number(doc.pageCount);
      if (isFinite(pc) && pc > 0) out.pageCount = Math.floor(pc);
    } catch (ePc) {}
    try { out.pathFile = agStr(doc.fullPathFileName).trim(); } catch (eP1) {}
    if (!out.pathFile) {
      try { out.pathFile = agStr(doc.pathFile).trim(); } catch (eP2) {}
    }
  }
  if (AG.physicalPageCountCache && AG.physicalPageCountCache[id] > 0) {
    out.physicalPageCount = AG.physicalPageCountCache[id];
  } else if (verifyPhysical && out.pathFile && typeof PDFDocument !== "undefined" && typeof NSURL !== "undefined") {
    try {
      var u = NSURL.fileURLWithPath(out.pathFile);
      var pdfDoc = u ? PDFDocument.alloc().initWithURL(u) : null;
      if (pdfDoc && !agIsNull(pdfDoc)) {
        var rawPc = typeof pdfDoc.pageCount === "function" ? pdfDoc.pageCount() : pdfDoc.pageCount;
        var numPc = Number(rawPc);
        if (isFinite(numPc) && numPc > 0) {
          out.physicalPageCount = Math.floor(numPc);
          AG.physicalPageCountCache[id] = out.physicalPageCount;
        }
      }
    } catch (ePdfPc) {}
  }
  if (!out.physicalPageCount && out.pageCount) {
    out.physicalPageCount = out.pageCount;
  }
  return out;
}

function agCollectStudyDocMd5s(topicId, study, extraMd5s) {
  var list = [];
  var seen = {};
  var pushMd5 = function (raw) {
    var m = agStr(raw).trim();
    if (!m || seen[m] || list.length >= 40) return;
    seen[m] = true;
    list.push(m);
  };
  if (Array.isArray(extraMd5s)) {
    for (var i = 0; i < extraMd5s.length; i++) pushMd5(extraMd5s[i]);
  }
  try {
    var rc = study ? study.readerController : null;
    var dcs = rc && rc.documentControllers ? rc.documentControllers : null;
    if (dcs && dcs.length) {
      for (var di = 0; di < dcs.length; di++) {
        var dci = dcs[di];
        if (!dci) continue;
        try { pushMd5(dci.docMd5); } catch (e1) {}
        try { if (dci.document) pushMd5(dci.document.docMd5); } catch (e2) {}
      }
    }
  } catch (eRc) {}
  if (topicId) {
    try {
      var nb = Database.sharedInstance().getNotebookById(topicId);
      var docs = nb && nb.documents ? nb.documents : null;
      if (docs && docs.length) {
        for (var bi = 0; bi < docs.length; bi++) {
          var bk = docs[bi];
          if (!bk) continue;
          try { pushMd5(bk.docMd5); } catch (e3) {}
        }
      }
    } catch (eNb) {}
  }
  return list;
}

function agFindNoteAnchorByRawPage(topicId, rawPageNo, hostMd5, studyDocMd5s, focusNoteId, bookFocusId) {
  if (rawPageNo === null) return null;
  var db = Database.sharedInstance();
  var best = null;
  var checkNote = function (n) {
    if (!n) return;
    var sp = agRawPageInt(n.startPage);
    if (sp !== rawPageNo) return;
    var nMd5 = agStr(n.docMd5).trim();
    if (!nMd5) return;
    var cand = { docMd5: nMd5, noteId: agStr(n.noteId), startPage: sp };
    if (!best) {
      best = cand;
    } else if (hostMd5 && best.docMd5 === hostMd5 && nMd5 !== hostMd5) {
      best = cand;
    }
  };
  if (focusNoteId) {
    try { checkNote(db.getNoteById(focusNoteId)); } catch (eF1) {}
  }
  if (bookFocusId && bookFocusId !== focusNoteId) {
    try { checkNote(db.getNoteById(bookFocusId)); } catch (eF2) {}
  }
  if (best && hostMd5 && best.docMd5 !== hostMd5) return best;
  var scanNbAnchor = function (nbId) {
    if (!nbId) return;
    try {
      var nb = db.getNotebookById(nbId);
      if (!nb || !nb.notes) return;
      var raw = [];
      var seen = {};
      agCollectRawNotes(nb.notes || [], raw, seen, 0);
      for (var i = 0; i < raw.length; i++) {
        checkNote(raw[i]);
        if (best && hostMd5 && best.docMd5 !== hostMd5) return;
      }
    } catch (eSc) {}
  };
  if (topicId) scanNbAnchor(topicId);
  if (Array.isArray(studyDocMd5s)) {
    for (var di = 0; di < studyDocMd5s.length; di++) {
      if (best && hostMd5 && best.docMd5 !== hostMd5) break;
      if (studyDocMd5s[di] && studyDocMd5s[di] !== topicId) {
        scanNbAnchor(studyDocMd5s[di]);
      }
    }
  }
  return best;
}

function agParseColorIndex(v) {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "string") {
    var trimmed = v.trim();
    if (AG_COLOR_MAP.hasOwnProperty(trimmed)) return AG_COLOR_MAP[trimmed];
  }
  var n = Number(v);
  if (!isFinite(n)) return null;
  var i = Math.floor(n);
  if (i < 0 || i > 15) return null;
  return i;
}

function agSafeDateInfo(raw) {
  if (agIsNull(raw)) return { ts: null, iso: null };
  var sec = null;
  try {
    if (typeof raw === "number") {
      if (isFinite(raw) && raw > 0) sec = raw > 1e12 ? raw / 1000 : raw;
    } else if (typeof raw === "string") {
      var num = Number(raw);
      if (isFinite(num) && num > 0) {
        sec = num > 1e12 ? num / 1000 : num;
      } else {
        var parsed = Date.parse(raw);
        if (isFinite(parsed) && parsed > 0) sec = parsed / 1000;
      }
    } else if (raw instanceof Date) {
      var ms0 = raw.getTime();
      if (isFinite(ms0) && ms0 > 0) sec = ms0 / 1000;
    } else if (typeof raw === "object") {
      if (typeof raw.timeIntervalSince1970 === "function") {
        var t1 = Number(raw.timeIntervalSince1970());
        if (isFinite(t1) && t1 > 0) sec = t1;
      } else if (typeof raw.timeIntervalSince1970 === "number" && isFinite(raw.timeIntervalSince1970) && raw.timeIntervalSince1970 > 0) {
        sec = raw.timeIntervalSince1970;
      } else if (typeof raw.getTime === "function") {
        var ms1 = Number(raw.getTime());
        if (isFinite(ms1) && ms1 > 0) sec = ms1 / 1000;
      } else {
        var ms2 = Date.parse(String(raw));
        if (isFinite(ms2) && ms2 > 0) sec = ms2 / 1000;
      }
    }
  } catch (eDate) {
    sec = null;
  }
  if (sec === null || !isFinite(sec) || sec <= 0) return { ts: null, iso: null };
  var roundedSec = Math.floor(sec);
  var iso = null;
  try {
    var d = new Date(roundedSec * 1000);
    if (isFinite(d.getTime())) {
      var pad2 = function (v) { return v < 10 ? "0" + v : String(v); };
      var tzMin = -d.getTimezoneOffset();
      var sign = tzMin >= 0 ? "+" : "-";
      var absMin = Math.abs(tzMin);
      iso =
        d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) +
        "T" + pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + ":" + pad2(d.getSeconds()) +
        sign + pad2(Math.floor(absMin / 60)) + ":" + pad2(absMin % 60);
    }
  } catch (eIso) {}
  return { ts: roundedSec, iso: iso };
}

function agEval(js, cb) {
  if (!AG.webView) return;
  try {
    AG.webView.evaluateJavaScript(js, cb || function () {});
  } catch (e) {}
}

function agResolve(id, payload) {
  var js =
    "if(window.__mnNativeResolve){window.__mnNativeResolve(" +
    JSON.stringify(String(id)) +
    "," +
    JSON.stringify(payload) +
    ");}";
  agEval(js);
}

// ---------- 可选：复用本机已配对的 /bridge/v1 token（用于扫描版 OCR 读页与页码兜底）----------

var AgBase64 = {
  _k: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=",
  decode: function (input) {
    var out = "", i = 0, c1, c2, c3, e1, e2, e3, e4;
    while (i < input.length) {
      e1 = this._k.indexOf(input.charAt(i++));
      e2 = this._k.indexOf(input.charAt(i++));
      e3 = this._k.indexOf(input.charAt(i++));
      e4 = this._k.indexOf(input.charAt(i++));
      c1 = (e1 << 2) | (e2 >> 4);
      c2 = ((e2 & 15) << 4) | (e3 >> 2);
      c3 = ((e3 & 3) << 6) | e4;
      out += String.fromCharCode(c1);
      if (e3 != 64) out += String.fromCharCode(c2);
      if (e4 != 64) out += String.fromCharCode(c3);
    }
    return out;
  },
  decodeBytes: function (input) {
    if (!input) return new Uint8Array(0);
    var clean = String(input).replace(/[^A-Za-z0-9+/=]/g, "");
    var len = clean.length;
    var pad = 0;
    if (len >= 2 && clean.charAt(len - 1) === "=") pad++;
    if (len >= 2 && clean.charAt(len - 2) === "=") pad++;
    var outLen = Math.max(0, ((len * 3) >> 2) - pad);
    var bytes = new Uint8Array(outLen);
    var i = 0, p = 0;
    while (i < len && p < outLen) {
      var e1 = this._k.indexOf(clean.charAt(i++));
      var e2 = this._k.indexOf(clean.charAt(i++));
      var e3 = this._k.indexOf(clean.charAt(i++));
      var e4 = this._k.indexOf(clean.charAt(i++));
      if (e1 < 0 || e2 < 0) break;
      bytes[p++] = ((e1 << 2) | (e2 >> 4)) & 255;
      if (e3 >= 0 && e3 !== 64 && p < outLen) bytes[p++] = (((e2 & 15) << 4) | (e3 >> 2)) & 255;
      if (e4 >= 0 && e4 !== 64 && p < outLen) bytes[p++] = (((e3 & 3) << 6) | e4) & 255;
    }
    return bytes;
  }
};

function agUtf8Decode(bytes) {
  if (!bytes || !bytes.length) return "";
  var chunks = [];
  var i = 0;
  var len = bytes.length;
  var buf = "";
  while (i < len) {
    var b0 = bytes[i++];
    var cp;
    if (b0 < 0x80) {
      cp = b0;
    } else if ((b0 & 0xe0) === 0xc0 && i < len) {
      cp = ((b0 & 0x1f) << 6) | (bytes[i++] & 0x3f);
    } else if ((b0 & 0xf0) === 0xe0 && i + 1 < len) {
      cp = ((b0 & 0x0f) << 12) | ((bytes[i++] & 0x3f) << 6) | (bytes[i++] & 0x3f);
    } else if ((b0 & 0xf8) === 0xf0 && i + 2 < len) {
      cp = ((b0 & 0x07) << 18) | ((bytes[i++] & 0x3f) << 12) | ((bytes[i++] & 0x3f) << 6) | (bytes[i++] & 0x3f);
    } else {
      cp = 0xfffd;
    }
    if (cp <= 0xffff) {
      buf += String.fromCharCode(cp);
    } else {
      cp -= 0x10000;
      buf += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
    }
    if (buf.length >= 16384) {
      chunks.push(buf);
      buf = "";
    }
  }
  if (buf.length) chunks.push(buf);
  return chunks.join("");
}

function agHotPath(suffix) {
  return String(Application.sharedInstance().documentPath) + "/" + AG_HOT_PREFIX + "-" + suffix;
}

function agReadTextFile(path) {
  try {
    var d = NSData.dataWithContentsOfFile(path);
    if (!d) return null;
    var b64 = d.base64Encoding();
    if (!b64) return "";
    return agUtf8Decode(AgBase64.decodeBytes(b64));
  } catch (e) {
    return null;
  }
}

function agWriteTextFile(path, text) {
  try {
    var data = NSData.dataWithStringEncoding(String(text || ""), 4);
    if (!data) return false;
    return Boolean(data.writeToFileAtomically(path, true));
  } catch (e) {
    return false;
  }
}

function agReadHotMeta() {
  try {
    var raw = agReadTextFile(agHotPath("meta.json"));
    if (!raw || !raw.trim()) return null;
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function agReadHotBundle() {
  try {
    var meta = agReadHotMeta();
    if (!meta || !meta.active || !meta.version) return null;
    var html = agReadTextFile(agHotPath("active.html"));
    if (!html || html.length < 10000 || html.indexOf("<html") < 0) return null;
    return {
      version: String(meta.version),
      sha256: String(meta.sha256 || ""),
      html: html
    };
  } catch (e) {
    return null;
  }
}

function agCancelHotWatchdog() {
  try {
    if (AG.hotWatchdog && AG.hotWatchdog.invalidate) {
      AG.hotWatchdog.invalidate();
    }
  } catch (e) {}
  AG.hotWatchdog = null;
}

function agRollbackHotBundle(addon, reason) {
  agCancelHotWatchdog();
  try {
    var meta = agReadHotMeta() || {};
    var prevHtml = agReadTextFile(agHotPath("prev.html"));
    var canPromotePrev = Boolean(
      prevHtml &&
      prevHtml.length > 10000 &&
      prevHtml.indexOf("<html") >= 0 &&
      meta.prevVersion &&
      String(meta.prevVersion) !== String(meta.version || "")
    );
    if (canPromotePrev) {
      agWriteTextFile(agHotPath("active.html"), prevHtml);
      agWriteTextFile(agHotPath("prev.html"), "");
      agWriteTextFile(
        agHotPath("meta.json"),
        JSON.stringify({
          active: true,
          version: String(meta.prevVersion),
          sha256: String(meta.prevSha256 || ""),
          prevVersion: "",
          rolledBackFrom: String(meta.version || ""),
          updatedAt: Date.now()
        })
      );
      agLoadPanelHtml(addon, true);
    } else {
      agWriteTextFile(
        agHotPath("meta.json"),
        JSON.stringify({
          active: false,
          rolledBackFrom: String(meta.version || ""),
          updatedAt: Date.now()
        })
      );
      agWriteTextFile(agHotPath("active.html"), "");
      agLoadPanelHtml(addon, false);
    }
    try {
      var win = addon && addon.window ? addon.window : null;
      Application.sharedInstance().showHUD("热更新异常（" + (reason || "启动超时") + "），已自动回滚", win, 3);
    } catch (eHud) {}
  } catch (e) {
    try {
      agLoadPanelHtml(addon, false);
    } catch (e2) {}
  }
}

function agNormLicenseKey(raw) {
  return agStr(raw).trim().replace(/\s+/g, "");
}

function agIsValidLicenseKeyFormat(k) {
  var s = agStr(k).trim().replace(/\s+/g, "");
  if (s.length < 24) return false;
  return s.indexOf("MNAG1-") === 0 || s.indexOf("MNAG2-") === 0;
}

// 激活码文件专用持久目录：严格排除插件包目录 AG.mainPath，避免写入插件目录触发 MN5 AddonWebPanel 文件监听重载闪屏
function agResolveLicenseDirs() {
  var all = agResolveBackupDirs();
  var mainNorm = agStr(AG.mainPath).trim().replace(/\/+$/, "");
  var out = [];
  for (var i = 0; i < all.length; i++) {
    var d = all[i];
    if (!d || !d.path) continue;
    if (d.label === "mainPath") continue;
    if (mainNorm && d.path === mainNorm) continue;
    out.push(d);
  }
  return out;
}

function agWriteNativeLicenseFile(rawKey) {
  var key = agNormLicenseKey(rawKey);
  if (!agIsValidLicenseKeyFormat(key)) return false;
  var dirs = agResolveLicenseDirs();
  var wroteAny = false;
  for (var i = 0; i < dirs.length; i++) {
    try {
      var fp = dirs[i].path + "/" + AG_LICENSE_FILE_NAME;
      // 幂等保护：内容已一致时跳过重复落盘
      var existing = agNormLicenseKey(agReadTextFile(fp));
      if (existing === key) {
        wroteAny = true;
        continue;
      }
      if (agWriteTextFile(fp, key)) wroteAny = true;
    } catch (e) {}
  }
  return wroteAny;
}

function agReadNativeLicenseKey() {
  var udKey = "";
  try {
    if (typeof NSUserDefaults !== "undefined" && typeof NSUserDefaults.standardUserDefaults === "function") {
      var ud = NSUserDefaults.standardUserDefaults();
      if (ud && typeof ud.objectForKey === "function") {
        var raw = ud.objectForKey(AG_LICENSE_UD_KEY);
        var k = agNormLicenseKey(raw);
        if (agIsValidLicenseKeyFormat(k)) udKey = k;
      }
    }
  } catch (eUd) {}

  if (udKey) {
    // 若持久文档目录缺 license 文件，顺手补写一份（绝不写入插件目录 AG.mainPath）
    try {
      var dirs = agResolveLicenseDirs();
      var hasFile = false;
      for (var i = 0; i < dirs.length; i++) {
        try {
          var fp = dirs[i].path + "/" + AG_LICENSE_FILE_NAME;
          var d = NSData.dataWithContentsOfFile(fp);
          if (d) {
            var t = agReadTextFile(fp);
            if (agIsValidLicenseKeyFormat(t)) { hasFile = true; break; }
          }
        } catch (eChk) {}
      }
      if (!hasFile && dirs.length > 0) agWriteNativeLicenseFile(udKey);
    } catch (eBackfill) {}
    return udKey;
  }

  try {
    var dirs2 = agResolveBackupDirs();
    for (var j = 0; j < dirs2.length; j++) {
      try {
        var p2 = dirs2[j].path + "/" + AG_LICENSE_FILE_NAME;
        var txt = agReadTextFile(p2);
        var clean = agNormLicenseKey(txt);
        if (agIsValidLicenseKeyFormat(clean)) {
          try {
            if (typeof NSUserDefaults !== "undefined" && typeof NSUserDefaults.standardUserDefaults === "function") {
              var ud2 = NSUserDefaults.standardUserDefaults();
              if (ud2 && typeof ud2.setObjectForKey === "function") {
                ud2.setObjectForKey(clean, AG_LICENSE_UD_KEY);
                if (typeof ud2.synchronize === "function") ud2.synchronize();
              }
            }
          } catch (eBackUd) {}
          if (dirs2[j].label === "mainPath") {
            agWriteNativeLicenseFile(clean);
          }
          return clean;
        }
      } catch (eRd) {}
    }
  } catch (eDirs) {}
  return "";
}

function agSaveNativeLicenseKey(rawKey) {
  var clean = agNormLicenseKey(rawKey);
  if (!agIsValidLicenseKeyFormat(clean)) {
    return { ok: false, error: "invalid_license_key" };
  }
  var udOk = false;
  var fileOk = false;
  try {
    if (typeof NSUserDefaults !== "undefined" && typeof NSUserDefaults.standardUserDefaults === "function") {
      var ud = NSUserDefaults.standardUserDefaults();
      if (ud && typeof ud.setObjectForKey === "function") {
        var existingUd = typeof ud.objectForKey === "function" ? agNormLicenseKey(ud.objectForKey(AG_LICENSE_UD_KEY)) : "";
        if (existingUd !== clean) {
          ud.setObjectForKey(clean, AG_LICENSE_UD_KEY);
          if (typeof ud.synchronize === "function") ud.synchronize();
        }
        udOk = true;
      }
    }
  } catch (eSaveUd) {}
  try {
    fileOk = agWriteNativeLicenseFile(clean);
  } catch (eSaveFile) {}
  if (!udOk && !fileOk) {
    return { ok: false, error: "license_save_failed" };
  }
  return { ok: true, userDefaults: udOk, file: fileOk };
}

function agClearNativeLicenseKey() {
  if (AG_EDITION !== "test") {
    return { ok: false, error: "disabled_in_release" };
  }
  try {
    if (typeof NSUserDefaults !== "undefined" && typeof NSUserDefaults.standardUserDefaults === "function") {
      var ud = NSUserDefaults.standardUserDefaults();
      if (ud && typeof ud.removeObjectForKey === "function") {
        ud.removeObjectForKey(AG_LICENSE_UD_KEY);
        if (typeof ud.synchronize === "function") ud.synchronize();
      }
    }
  } catch (eClrUd) {}
  try {
    var dirs = agResolveLicenseDirs();
    for (var i = 0; i < dirs.length; i++) {
      var p = dirs[i].path + "/" + AG_LICENSE_FILE_NAME;
      try {
        var fm = (typeof NSFileManager !== "undefined" && typeof NSFileManager.defaultManager === "function")
          ? NSFileManager.defaultManager()
          : null;
        if (fm && typeof fm.removeItemAtPathError === "function") {
          fm.removeItemAtPathError(p, null);
        } else {
          agWriteTextFile(p, "");
        }
      } catch (eRm) {}
    }
  } catch (eClrFile) {}
  return { ok: true };
}

function agLoadNativeLicenseKey() {
  var key = agReadNativeLicenseKey();
  if (key) return { ok: true, key: key };
  return { ok: false, key: "", error: "no_license_key" };
}

function agSyncNativeLicense() {
  var key = agReadNativeLicenseKey();
  if (!key) return "";
  try {
    if (AG.hybridPanel && typeof AG.hybridPanel.post === "function") {
      AG.hybridPanel.post("mn_license_sync", { key: key });
    }
  } catch (ePostLic) {}
  try {
    if (AG.webView && agPanelVisible()) {
      agEval("if(window.__mnLicenseSync){window.__mnLicenseSync(" + JSON.stringify(key) + ");}");
    }
  } catch (eWvLic) {}
  return key;
}

function agGetNativeTheme() {
  try {
    if (typeof Application !== "undefined" && Application && typeof Application.sharedInstance === "function") {
      var app = Application.sharedInstance();
      var raw = app && app.currentTheme != null ? String(app.currentTheme) : "";
      var low = raw.toLowerCase();
      if (low.indexOf("dark") >= 0 || low.indexOf("black") >= 0 || low.indexOf("night") >= 0) return "dark";
      // MarginNote 5 的 "Default" 是显式浅色（白色）主题，不能回落到 iPadOS 系统暗色
      if (!low || low === "system" || low === "auto") {
        try {
          var study = agGetStudy(AG.addon);
          var tc = study && study.view ? study.view.traitCollection : null;
          if (tc && Number(tc.userInterfaceStyle) === 2) return "dark";
        } catch (eTc1) {}
        try {
          if (typeof UIScreen !== "undefined" && UIScreen && typeof UIScreen.mainScreen === "function") {
            var scr = UIScreen.mainScreen();
            var stc = scr ? scr.traitCollection : null;
            if (stc && Number(stc.userInterfaceStyle) === 2) return "dark";
          }
        } catch (eTc2) {}
      }
    }
  } catch (eTheme) {}
  return "light";
}

function agSyncPanelThemeColor(theme) {
  var v = theme === "dark" ? 0.11 : 0.97;
  try {
    if (AG.panel && typeof UIColor !== "undefined" && UIColor && typeof UIColor.colorWithWhiteAlpha === "function") {
      AG.panel.backgroundColor = UIColor.colorWithWhiteAlpha(v, 0.98);
    }
  } catch (eCol) {}
}

function agSyncNativeTheme(forceEmit) {
  var theme = agGetNativeTheme();
  agSyncPanelThemeColor(theme);
  var changed = theme !== AG.lastTheme;
  AG.lastTheme = theme;
  if (!changed && !forceEmit) return theme;
  try {
    if (AG.hybridPanel && typeof AG.hybridPanel.post === "function") {
      AG.hybridPanel.post("mn_theme_change", { theme: theme });
    }
  } catch (ePost) {}
  try {
    if (AG.webView && agPanelVisible()) {
      agEval("if(window.__mnThemeChange){window.__mnThemeChange(" + JSON.stringify(theme) + ");}");
    }
  } catch (eWv) {}
  return theme;
}

function agRegisterThemeObserver(addon) {
  var target = addon || AG.addon;
  if (!target) return;
  try {
    if (typeof NSNotificationCenter !== "undefined" && typeof NSNotificationCenter.defaultCenter === "function") {
      var nc = NSNotificationCenter.defaultCenter();
      if (!nc || typeof nc.addObserverSelectorName !== "function") return;
      if (AG.themeObserverRegistered && AG.themeObserverTarget === target) return;
      if (AG.themeObserverRegistered && AG.themeObserverTarget) {
        try {
          if (typeof nc.removeObserverNameObject === "function") {
            nc.removeObserverNameObject(AG.themeObserverTarget, "AppleInterfaceStyleChangedNotification", null);
          } else if (typeof nc.removeObserver === "function") {
            nc.removeObserver(AG.themeObserverTarget);
          }
        } catch (eOldObs) {}
        AG.themeObserverRegistered = false;
        AG.themeObserverTarget = null;
      }
      // 防热重载叠加：注册前先清掉同一 target 上的旧监听
      try {
        if (typeof nc.removeObserverNameObject === "function") {
          nc.removeObserverNameObject(target, "AppleInterfaceStyleChangedNotification", null);
        }
      } catch (eDupObs) {}
      nc.addObserverSelectorName(target, "onNativeThemeChangeNotification:", "AppleInterfaceStyleChangedNotification", null);
      AG.themeObserverRegistered = true;
      AG.themeObserverTarget = target;
    }
  } catch (eObs) {}
}

function agLoadPanelHtml(addon, useHot) {
  if (!AG.webView) return;
  agCancelHotWatchdog();
  var hot = useHot ? agReadHotBundle() : null;
  var isHot = Boolean(hot && hot.html);
  var rawHtml = isHot ? hot.html : MN_AGENT_PANEL_HTML;
  var baseURL = null;
  try {
    baseURL = NSURL.URLWithString("https://mn-agent.local/");
  } catch (e1) {
    baseURL = null;
  }
  var bootTheme = agGetNativeTheme();
  AG.lastTheme = bootTheme;
  var bootFlag =
    (AG.nativeDrag ? "window.__mnNativeBridge=true;window.__mnNativeDrag=true;" : "window.__mnNativeBridge=true;") +
    "window.__mnNativeVersion=" + JSON.stringify(AG_NATIVE_VERSION) + ";" +
    "window.__mnNativeLicenseKey=" + JSON.stringify(agReadNativeLicenseKey()) + ";" +
    "window.__mnNativeTheme=" + JSON.stringify(bootTheme) + ";" +
    (isHot ? "window.__mnHotVersion=" + JSON.stringify(hot.version) + ";" : "");
  var bootHtml = rawHtml.indexOf("<head>") >= 0
    ? rawHtml.replace("<head>", "<head><script>" + bootFlag + "</script>")
    : "<script>" + bootFlag + "</script>" + rawHtml;
  AG.hotBundleActive = isHot;
  AG.hotBundleVersion = isHot ? hot.version : null;
  AG.hotBundleReady = !isHot;
  AG.webView.loadHTMLStringBaseURL(bootHtml, baseURL);
  if (isHot) {
    AG.hotWatchdog = NSTimer.scheduledTimerWithTimeInterval(6.0, false, function () {
      AG.hotWatchdog = null;
      if (AG.hotBundleActive && !AG.hotBundleReady) {
        agRollbackHotBundle(addon, "启动超时");
      }
    });
  }
}

function agSaveHotBundle(addon, params) {
  var html = params && typeof params.html === "string" ? params.html : "";
  var version = params && params.version ? String(params.version) : "";
  var sha256 = params && params.sha256 ? String(params.sha256) : "";
  if (!html || html.length < 10000 || html.indexOf("<html") < 0 || html.indexOf("</html>") < 0) {
    return { ok: false, error: "热更新包内容不完整" };
  }
  if (!version) {
    return { ok: false, error: "缺少版本号" };
  }
  var curMeta = agReadHotMeta();
  var curHtml = agReadTextFile(agHotPath("active.html"));
  var prevVersion = "";
  var prevSha256 = "";
  if (curMeta && curMeta.active && curHtml && curHtml.length > 10000 && curHtml.indexOf("<html") >= 0) {
    if (agWriteTextFile(agHotPath("prev.html"), curHtml)) {
      prevVersion = String(curMeta.version || "");
      prevSha256 = String(curMeta.sha256 || "");
    }
  }
  if (!agWriteTextFile(agHotPath("active.html"), html)) {
    return { ok: false, error: "写入热更新文件失败" };
  }
  var metaOk = agWriteTextFile(
    agHotPath("meta.json"),
    JSON.stringify({
      active: true,
      version: version,
      sha256: sha256,
      prevVersion: prevVersion,
      prevSha256: prevSha256,
      updatedAt: Date.now()
    })
  );
  if (!metaOk) {
    return { ok: false, error: "写入热更新元数据失败" };
  }
  NSTimer.scheduledTimerWithTimeInterval(0.15, false, function () {
    try {
      agLoadPanelHtml(addon, true);
    } catch (eLoad) {}
  });
  return { ok: true, version: version };
}

function agClearHotBundle(addon) {
  agCancelHotWatchdog();
  agWriteTextFile(agHotPath("meta.json"), JSON.stringify({ active: false, updatedAt: Date.now() }));
  agWriteTextFile(agHotPath("active.html"), "");
  agWriteTextFile(agHotPath("prev.html"), "");
  NSTimer.scheduledTimerWithTimeInterval(0.15, false, function () {
    try {
      agLoadPanelHtml(addon, false);
    } catch (eLoad) {}
  });
  return { ok: true };
}

function agOpenExternalUrl(url) {
  try {
    var s = String(url || "").trim();
    if (!/^https?:\/\//i.test(s)) {
      return { ok: false, error: "无效链接" };
    }
    var nsUrl = NSURL.URLWithString(s);
    if (!nsUrl) return { ok: false, error: "无法解析链接" };
    Application.sharedInstance().openURL(nsUrl);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

function agBridgeToken() {
  try {
    var p = String(Application.sharedInstance().documentPath) + "/minis-bridge/token.txt";
    var d = NSData.dataWithContentsOfFile(p);
    if (!d) return null;
    var s = AgBase64.decode(d.base64Encoding()).trim();
    return s.length > 8 ? s : null;
  } catch (e) {
    return null;
  }
}

function agBridgeGet(path, cb) {
  var tk = agBridgeToken();
  if (!tk) {
    cb(false, null);
    return;
  }
  try {
    var r = NSMutableURLRequest.requestWithURL(NSURL.URLWithString("http://127.0.0.1:42340/bridge/v1" + path));
    r.setHTTPMethod("GET");
    r.setTimeoutInterval(8);
    r.setAllHTTPHeaderFields({ Accept: "application/json", Authorization: "Bearer " + tk });
    NSURLConnection.sendAsynchronousRequestQueueCompletionHandler(
      r,
      NSOperationQueue.mainQueue(),
      function (res, data, err) {
        var st = 0;
        try { st = res ? res.statusCode() : 0; } catch (e0) {}
        if (!data || st < 200 || st >= 400) {
          cb(false, null);
          return;
        }
        var obj = null;
        try { obj = NSJSONSerialization.JSONObjectWithDataOptions(data, 0); } catch (e1) {}
        cb(!!obj, obj);
      }
    );
  } catch (e) {
    cb(false, null);
  }
}

function agBridgeGetRawBase64(path, cb) {
  var tk = agBridgeToken();
  if (!tk) {
    cb(false, "");
    return;
  }
  try {
    var r = NSMutableURLRequest.requestWithURL(NSURL.URLWithString("http://127.0.0.1:42340/bridge/v1" + path));
    r.setHTTPMethod("GET");
    r.setTimeoutInterval(10);
    r.setAllHTTPHeaderFields({ Accept: "image/png, */*", Authorization: "Bearer " + tk });
    NSURLConnection.sendAsynchronousRequestQueueCompletionHandler(
      r,
      NSOperationQueue.mainQueue(),
      function (res, data, err) {
        var st = 0;
        try { st = res ? res.statusCode() : 0; } catch (e0) {}
        if (!data || st < 200 || st >= 400) {
          cb(false, "");
          return;
        }
        try {
          var b64 = String(data.base64Encoding() || "");
          if (!b64 || b64.length > 1600000) {
            cb(false, "");
            return;
          }
          var mime = b64.indexOf("iVBOR") === 0 ? "image/png" : "image/jpeg";
          cb(true, "data:" + mime + ";base64," + b64);
        } catch (e1) {
          cb(false, "");
        }
      }
    );
  } catch (e) {
    cb(false, "");
  }
}

function agRefreshBridgeUi(addon) {
  if (AG.bridgeUiBusy) return;
  if (!agBridgeToken()) return;
  var now = Date.now();
  if (now - (AG.bridgeUiAt || 0) < 1200) return;
  AG.bridgeUiBusy = true;
  AG.bridgeUiAt = now;
  agBridgeGet("/ui-state", function (ok, obj) {
    AG.bridgeUiBusy = false;
    if (!ok || !obj) return;
    var s = obj.state || obj;
    var rawPage = s && s.booklocation ? s.booklocation.currpage : null;
    var page = agPlausiblePage(rawPage);
    if (page === null && s && s.splitinfo && s.splitinfo.focus != null) {
      var fk = String(s.splitinfo.focus);
      if (s.splitinfo[fk]) page = agPlausiblePage(s.splitinfo[fk].currpage);
    }
    var cardId = agStr(s && s.cardid);
    var mapSel = s && s.mapsellst && s.mapsellst.length ? agStr(s.mapsellst[0]) : "";
    var bookFocus = agStr(s && s.bookfocus);
    AG.bridgeUi = {
      topicId: agStr(s && s.topicid),
      bookMd5: agStr(s && s.bookmd5),
      page: page,
      rawPage: agRawPageInt(rawPage),
      focusNoteId: cardId || mapSel || agStr(s && s.focusnoteid),
      bookFocusId: bookFocus,
      ts: Date.now()
    };
    agMaybePushContext(addon);
  });
}

function agRefreshBridgeExcerpts(addon, bookMd5) {
  if (!bookMd5 || !agBridgeToken()) return;
  if (AG.bridgeExcerptsBusy[bookMd5]) return;
  var now = Date.now();
  if (now - (AG.bridgeExcerptsAt[bookMd5] || 0) < 2500) return;
  AG.bridgeExcerptsBusy[bookMd5] = true;
  AG.bridgeExcerptsAt[bookMd5] = now;
  agBridgeGet("/documents/" + encodeURIComponent(bookMd5) + "/excerpts", function (ok, obj) {
    AG.bridgeExcerptsBusy[bookMd5] = false;
    if (!ok || !obj) return;
    var items = Array.isArray(obj) ? obj : (obj.excerpts || obj.items || obj.notes || []);
    var ids = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var id = agStr(it && (it.noteid || it.noteId || it.id));
      if (id) ids.push(id);
    }
    AG.bridgeExcerpts[bookMd5] = ids;
    agMaybePushContext(addon);
  });
}

// ---------- 原生读取：上下文 / 选区与视觉 / 卡片 / 检索 / 脑图骨架 / 页正文 ----------

function agGetStudy(addon) {
  try {
    var app = Application.sharedInstance();
    var win = (addon && addon.window) ? addon.window : app.focusWindow;
    return app.studyController(win);
  } catch (e) {
    return null;
  }
}

function agReadDocController(study) {
  var out = {
    md5: "",
    dcMd5: "",
    docMd5: "",
    page: null,
    pageCount: null,
    docPageCount: null,
    ctrlPageCount: null,
    title: "",
    selectionText: "",
    focusNoteId: "",
    focusNoteMd5: "",
    focusNotePage: null,
    hasReader: false,
    hasDocCtrl: false,
    rawPageNo: null,
    rawPageNoVal: null,
    rawPageIdx: null,
    idxPage: null
  };
  if (!study) return out;
  try {
    var rc = study.readerController;
    if (!rc) return out;
    out.hasReader = true;
    var dc = rc.currentDocumentController;
    if (!dc) return out;
    out.hasDocCtrl = true;
    try { out.dcMd5 = agStr(dc.docMd5).trim(); } catch (e1) {}
    try {
      if (dc.document) out.docMd5 = agStr(dc.document.docMd5).trim();
    } catch (e2) {}
    out.md5 = out.docMd5 || out.dcMd5;
    try {
      if (dc.document) out.title = agStr(dc.document.docTitle);
    } catch (e3) {}
    try {
      if (dc.document && dc.document.pageCount) {
        var pc = Number(dc.document.pageCount);
        if (isFinite(pc) && pc > 0) out.docPageCount = Math.floor(pc);
      }
    } catch (ePc) {}
    try {
      if (dc.pageCount !== undefined && dc.pageCount !== null) {
        var cpc = Number(dc.pageCount);
        if (isFinite(cpc) && cpc > 0) out.ctrlPageCount = Math.floor(cpc);
      }
    } catch (eCpc) {}
    out.pageCount = out.docPageCount || out.ctrlPageCount || null;
    try {
      if (dc.currPageNo !== undefined && dc.currPageNo !== null) {
        out.rawPageNo = dc.currPageNo;
        out.rawPageNoVal = agRawPageInt(dc.currPageNo);
      }
    } catch (e4) {}
    // 始终独立读取 currPageIndex（不再受 rawPageNo 存在而跳过），以便交叉校验文档引用虚拟页码
    try {
      if (dc.currPageIndex !== undefined && dc.currPageIndex !== null) {
        var rawIdxNum = Number(dc.currPageIndex);
        if (isFinite(rawIdxNum) && rawIdxNum >= 0) {
          out.rawPageIdx = Math.floor(rawIdxNum);
          out.idxPage = out.rawPageIdx + 1;
        }
      }
    } catch (e5) {}
    var plausibleNo = agPlausiblePage(out.rawPageNoVal);
    var plausibleIdx = agPlausiblePage(out.idxPage);
    if (plausibleNo !== null && (!out.docPageCount || plausibleNo <= out.docPageCount)) {
      out.page = plausibleNo;
    } else if (plausibleIdx !== null) {
      out.page = plausibleIdx;
    } else {
      out.page = plausibleNo;
    }
    try {
      out.selectionText = agStr(dc.selectionText).trim();
    } catch (e6) {}
    try {
      if (dc.focusNote && dc.focusNote.noteId) {
        out.focusNoteId = agStr(dc.focusNote.noteId);
        out.focusNoteMd5 = agStr(dc.focusNote.docMd5).trim();
        out.focusNotePage = agRawPageInt(dc.focusNote.startPage);
      }
    } catch (e7) {}
  } catch (e0) {}
  return out;
}

function agDiscoverLogicalPageCount(dc, baseCount) {
  var base = Math.max(0, Math.floor(Number(baseCount) || 0));
  if (!dc || typeof dc.pageNoFromIndex !== "function") return base;
  var cap = 1200;
  var probeAt = function (idx) {
    if (idx < 0 || idx >= cap) return null;
    try {
      return agRawPageInt(dc.pageNoFromIndex(idx));
    } catch (eProbe) {
      return null;
    }
  };
  // 先检查越界探针行为：MN5 某些版本越界时会钳制返回最后一页页号或哨兵常量，而非 null
  var endRaw = probeAt(cap - 1);
  var prevEndRaw = probeAt(cap - 2);
  if (endRaw !== null) {
    // 情况 B：越界被钳制为固定常量 endRaw（如最后一页虚拟页号或常量 1）
    if (endRaw === prevEndRaw) {
      var cLeft = base;
      var cRight = cap - 2;
      var firstClamp = cap - 1;
      while (cLeft <= cRight) {
        var cMid = Math.floor((cLeft + cRight) / 2);
        if (probeAt(cMid) === endRaw && probeAt(cMid + 1) === endRaw) {
          firstClamp = cMid;
          cRight = cMid - 1;
        } else {
          cLeft = cMid + 1;
        }
      }
      var beforeClamp = firstClamp > 0 ? probeAt(firstClamp - 1) : null;
      if (beforeClamp !== null && beforeClamp === endRaw) {
        // firstClamp 已经是上一页的重复钳制值
        return Math.max(base, firstClamp);
      }
      if ((beforeClamp !== null && endRaw === beforeClamp + 1) || (beforeClamp === null && endRaw > 9999)) {
        // firstClamp 本身是最后一页真实页（递增延续或虚拟大页号）
        return Math.max(base, firstClamp + 1);
      }
      // 其余情况（如越界返回常量哨兵 1）：firstClamp 即第一个越界位置
      return Math.max(base, firstClamp);
    }
    // 情况 C：越界仍返回非钳制数值（如线性 i+1），不可用于探测上界，绝不能膨胀到 1200
    return base;
  }
  // 情况 A：越界返回 null/0，容忍最多连续 3 页 MN5 内置空白页
  var hasPageNear = function (idx) {
    for (var off = 0; off <= 3; off++) {
      if (probeAt(idx + off) !== null) return true;
    }
    return false;
  };
  if (!hasPageNear(base)) return base;
  var lo = base;
  var hi = Math.min(cap - 1, Math.max(base + 4, base * 2));
  while (hi < cap - 1 && hasPageNear(hi)) {
    lo = hi;
    hi = Math.min(cap - 1, hi * 2);
  }
  var left = lo;
  var right = hi;
  var best = lo;
  while (left <= right) {
    var mid = Math.floor((left + right) / 2);
    if (hasPageNear(mid)) {
      best = mid;
      left = mid + 1;
    } else {
      right = mid - 1;
    }
  }
  var lastValid = best;
  var tailMax = Math.min(cap - 2, best + 3);
  for (var t = best; t <= tailMax; t++) {
    if (probeAt(t) !== null) lastValid = t;
  }
  var discovered = lastValid + 1;
  if (discovered >= cap) return base;
  return Math.max(base, discovered);
}

function agScanDocRefSegments(study, hostBookMd5, logicalPageCount) {
  var total = Number(logicalPageCount);
  var hostId = agStr(hostBookMd5).trim();
  if (!hostId || !isFinite(total) || total < 2 || total > 1200) return undefined;
  var count = Math.floor(total);
  var cacheKey = hostId + ":" + count;
  try {
    var rc = study ? study.readerController : null;
    var dc = rc ? rc.currentDocumentController : null;
    if (!dc || typeof dc.pageNoFromIndex !== "function") return undefined;
    // 小于等于 300 页直接实时扫描（亚毫秒级），彻底规避同总页数换页/替换导致的分段缓存陈旧
    if (count > 300 && AG.docRefSegmentsCache && Array.isArray(AG.docRefSegmentsCache[cacheKey])) {
      var cached = AG.docRefSegmentsCache[cacheKey];
      var cacheValid = cached.length > 0;
      var expectRawAt = function (idx) {
        var dPg = idx + 1;
        for (var ci = 0; ci < cached.length; ci++) {
          var seg = cached[ci];
          if (dPg >= seg.startDisplay && dPg <= seg.endDisplay) {
            return seg.startRaw + (dPg - seg.startDisplay);
          }
        }
        return null;
      };
      var checkIndices = [0, Math.floor(count / 2), count - 1];
      for (var si = 0; si < cached.length; si++) {
        checkIndices.push(cached[si].startDisplay - 1);
        checkIndices.push(cached[si].endDisplay - 1);
      }
      for (var ki = 0; ki < checkIndices.length && cacheValid; ki++) {
        var cIdx = checkIndices[ki];
        if (cIdx < 0 || cIdx >= count) continue;
        var liveRaw = null;
        try {
          liveRaw = agRawPageInt(dc.pageNoFromIndex(cIdx));
        } catch (eChk) {
          liveRaw = null;
        }
        if (liveRaw !== expectRawAt(cIdx)) {
          cacheValid = false;
        }
      }
      if (cacheValid) return cached;
    }
    var segments = [];
    var cur = null;
    for (var i = 0; i < count; i++) {
      var rawVal = null;
      try {
        rawVal = agRawPageInt(dc.pageNoFromIndex(i));
      } catch (eIdx) {
        rawVal = null;
      }
      var displayPg = i + 1;
      if (rawVal === null) {
        cur = null;
        continue;
      }
      if (cur && rawVal === cur.endRaw + 1 && displayPg === cur.endDisplay + 1) {
        cur.endDisplay = displayPg;
        cur.endRaw = rawVal;
        cur.count += 1;
      } else {
        cur = {
          startDisplay: displayPg,
          endDisplay: displayPg,
          startRaw: rawVal,
          endRaw: rawVal,
          count: 1
        };
        segments.push(cur);
      }
    }
    if (segments.length > 0) {
      var keys = Object.keys(AG.docRefSegmentsCache || {});
      if (keys.length >= 24) AG.docRefSegmentsCache = {};
      AG.docRefSegmentsCache[cacheKey] = segments;
      return segments;
    }
  } catch (eScan) {}
  return undefined;
}

function agFlattenNativeTextContents(raw, limit) {
  var maxLen = limit || 320;
  var parts = [];
  var len = 0;
  var visit = function (node, depth) {
    if (len >= maxLen || depth > 5 || node === null || node === undefined) return;
    if (typeof node === "string") {
      var s = node.trim();
      if (s) {
        parts.push(s);
        len += s.length;
      }
      return;
    }
    if (typeof node === "number") return;
    if (Array.isArray(node)) {
      for (var i = 0; i < node.length && len < maxLen; i++) visit(node[i], depth + 1);
      return;
    }
    if (typeof node === "object") {
      try {
        if (typeof node.count === "number" && typeof node.objectAtIndex === "function") {
          var cnt = Math.min(node.count, 400);
          for (var ni = 0; ni < cnt && len < maxLen; ni++) visit(node.objectAtIndex(ni), depth + 1);
          return;
        }
      } catch (eNs) {}
      var textKeys = ["text", "str", "content", "string", "word", "title", "textString"];
      for (var ki = 0; ki < textKeys.length && len < maxLen; ki++) {
        var val = null;
        try { val = node[textKeys[ki]]; } catch (eKey) { val = null; }
        if (typeof val === "string" && val.trim()) {
          var sv = val.trim();
          parts.push(sv);
          len += sv.length;
          return;
        }
      }
    }
  };
  visit(raw, 0);
  return parts.join(" ").slice(0, maxLen);
}

function agNormalizeFingerprint(text) {
  return agStr(text).replace(/[\s\u00a0\u200b]+/g, "").toLowerCase();
}

function agExtractNativePageFingerprint(book, rawPageNo) {
  if (!book || typeof book.textContentsForPageNo !== "function" || rawPageNo === null) return "";
  try {
    var raw = book.textContentsForPageNo(rawPageNo);
    if (!raw) return "";
    return agNormalizeFingerprint(agFlattenNativeTextContents(raw, 360));
  } catch (eTxt) {
    return "";
  }
}

function agResolveDocRefSegmentOwnership(study, hostBookMd5, hostPhysicalPageCount, segments, studyDocMd5s) {
  var diag = { probeAttempted: 0, probeTextHits: 0, resolvedCount: 0 };
  if (!Array.isArray(segments) || segments.length === 0) return diag;
  var hostId = agStr(hostBookMd5).trim();
  if (!hostId) return diag;
  var sigParts = [];
  for (var si = 0; si < segments.length; si++) {
    var s0 = segments[si];
    sigParts.push(s0.startDisplay + "-" + s0.endDisplay + "@" + s0.startRaw);
  }
  var cacheKey = hostId + "|" + sigParts.join(",");
  if (!AG.docRefFingerprintCache) AG.docRefFingerprintCache = {};
  var cachedEntry = AG.docRefFingerprintCache[cacheKey];
  if (cachedEntry && Array.isArray(cachedEntry.resolutions)) {
    for (var ci = 0; ci < segments.length; ci++) {
      var r = cachedEntry.resolutions[ci];
      if (r && r.resolvedMd5) {
        segments[ci].resolvedMd5 = r.resolvedMd5;
        segments[ci].resolvedTitle = r.resolvedTitle || null;
        segments[ci].resolvedSubStartPage = r.resolvedSubStartPage;
        segments[ci].resolvedSubEndPage = r.resolvedSubEndPage;
        segments[ci].resolvedSource = r.resolvedSource || "nativeTextFingerprint";
      }
    }
    return cachedEntry.diag || diag;
  }
  var rc = study ? study.readerController : null;
  var dc = rc ? rc.currentDocumentController : null;
  var hostBook = null;
  try { hostBook = dc && dc.document ? dc.document : null; } catch (eHb1) {}
  if (!hostBook || agStr(hostBook.docMd5).trim() !== hostId) {
    try { hostBook = Database.sharedInstance().getDocumentById(hostId); } catch (eHb2) {}
  }
  if (!hostBook || typeof hostBook.textContentsForPageNo !== "function") {
    return diag;
  }
  var candIds = Array.isArray(studyDocMd5s) ? studyDocMd5s : [];
  var candDocs = null;
  var loadCandDocs = function () {
    if (candDocs !== null) return candDocs;
    candDocs = [];
    for (var di = 0; di < candIds.length && candDocs.length < 24; di++) {
      var cid = agStr(candIds[di]).trim();
      if (!cid || cid === hostId) continue;
      var cMeta = agGetDocMeta(cid, true);
      var cPc = cMeta.physicalPageCount || cMeta.pageCount || 0;
      var cPdf = null;
      if (cMeta.pathFile && typeof PDFDocument !== "undefined" && typeof NSURL !== "undefined") {
        try {
          var fu = NSURL.fileURLWithPath(cMeta.pathFile);
          if (fu) cPdf = PDFDocument.alloc().initWithURL(fu);
        } catch (ePdf) { cPdf = null; }
      }
      var cBook = null;
      try { cBook = Database.sharedInstance().getDocumentById(cid); } catch (eCb) {}
      candDocs.push({
        md5: cid,
        title: cMeta.title || null,
        pageCount: cPc,
        pdfDoc: cPdf,
        book: cBook,
        pageFpCache: {}
      });
    }
    return candDocs;
  };
  var getCandPageFp = function (cd, pNo) {
    if (cd.pageFpCache[pNo] !== undefined) return cd.pageFpCache[pNo];
    var fp = "";
    if (cd.pdfDoc && !agIsNull(cd.pdfDoc)) {
      try {
        var pgObj = cd.pdfDoc.pageAtIndex(pNo - 1);
        if (pgObj && typeof pgObj.string === "function") {
          fp = agNormalizeFingerprint(pgObj.string());
        }
      } catch (ePg) { fp = ""; }
    }
    if (!fp && cd.book) {
      fp = agExtractNativePageFingerprint(cd.book, pNo);
    }
    cd.pageFpCache[pNo] = fp;
    return fp;
  };

  var resolutions = [];
  for (var idx = 0; idx < segments.length; idx++) {
    var seg = segments[idx];
    resolutions.push(null);
    if (hostPhysicalPageCount && seg.startRaw >= 1 && seg.endRaw <= hostPhysicalPageCount && seg.startDisplay === seg.startRaw) {
      continue;
    }
    var sampleOffsets = [0];
    if (seg.count >= 3) sampleOffsets.push(Math.floor((seg.count - 1) / 2));
    if (seg.count >= 2) sampleOffsets.push(seg.count - 1);
    var matchedRes = null;
    for (var oi = 0; oi < sampleOffsets.length && !matchedRes; oi++) {
      var off = sampleOffsets[oi];
      diag.probeAttempted += 1;
      var segFp = agExtractNativePageFingerprint(hostBook, seg.startRaw + off);
      if (segFp.length > 0) diag.probeTextHits += 1;
      if (segFp.length < 16) continue;
      var needle1 = segFp.slice(0, Math.min(48, segFp.length));
      var needle2 = segFp.length >= 64 ? segFp.slice(Math.floor(segFp.length / 2), Math.floor(segFp.length / 2) + 36) : "";
      var cands = loadCandDocs();
      var hits = [];
      for (var cdi = 0; cdi < cands.length && hits.length <= 2; cdi++) {
        var cd = cands[cdi];
        var maxScan = Math.min(cd.pageCount || 0, 120);
        for (var p = 1; p <= maxScan; p++) {
          var cFp = getCandPageFp(cd, p);
          if (cFp.length < 16) continue;
          var isMatch = cFp.indexOf(needle1) >= 0 || (cFp.length >= 24 && segFp.indexOf(cFp.slice(0, 48)) >= 0);
          if (isMatch && needle2 && cFp.length >= 64 && cFp.indexOf(needle2) < 0) {
            isMatch = false;
          }
          if (isMatch) {
            var subStart = p - off;
            var subEnd = subStart + seg.count - 1;
            if (subStart >= 1 && (!cd.pageCount || subEnd <= cd.pageCount)) {
              hits.push({
                resolvedMd5: cd.md5,
                resolvedTitle: cd.title,
                resolvedSubStartPage: subStart,
                resolvedSubEndPage: subEnd,
                resolvedSource: "nativeTextFingerprint"
              });
              if (hits.length > 1) break;
            }
          }
        }
      }
      if (hits.length === 1) {
        matchedRes = hits[0];
      }
    }
    if (matchedRes) {
      seg.resolvedMd5 = matchedRes.resolvedMd5;
      seg.resolvedTitle = matchedRes.resolvedTitle;
      seg.resolvedSubStartPage = matchedRes.resolvedSubStartPage;
      seg.resolvedSubEndPage = matchedRes.resolvedSubEndPage;
      seg.resolvedSource = matchedRes.resolvedSource;
      resolutions[idx] = matchedRes;
      diag.resolvedCount += 1;
    }
  }
  var fKeys = Object.keys(AG.docRefFingerprintCache);
  if (fKeys.length >= 24) AG.docRefFingerprintCache = {};
  AG.docRefFingerprintCache[cacheKey] = { diag: diag, resolutions: resolutions };
  return diag;
}

function agGetContext(addon, params) {
  var study = agGetStudy(addon);
  var nc = study ? study.notebookController : null;
  var topicId = "";
  var focusNoteId = "";
  var focusPage = null;
  var focusRawPage = null;
  var focusMd5 = "";
  var focusHasImage = false;
  var bookMd5 = "";
  var page = null;
  var pageSource = null;
  var docTitle = "";

  try {
    if (nc && nc.notebookId) topicId = agStr(nc.notebookId);
  } catch (e) {}

  var selectedNoteIds = [];
  var selectedSet = {};
  function agPushSelectedId(idStr) {
    var s = agStr(idStr).trim();
    if (!s || selectedSet[s] || selectedNoteIds.length >= 50) return;
    selectedSet[s] = true;
    selectedNoteIds.push(s);
  }
  try {
    var fn = nc ? nc.focusNote : null;
    if (fn) {
      focusNoteId = agStr(fn.noteId);
      if (focusNoteId) agPushSelectedId(focusNoteId);
      if (!topicId && fn.notebookId) topicId = agStr(fn.notebookId);
      focusRawPage = agRawPageInt(fn.startPage);
      focusPage = agPlausiblePage(focusRawPage);
      focusMd5 = agStr(fn.docMd5).trim();
      try {
        if (agInspectNoteMedia(fn, Database.sharedInstance()).hasCardImage) focusHasImage = true;
      } catch (ePic) {}
    }
  } catch (e2) {}
  // 采集脑图多选卡片（mindmapView.selViewLst / focusNotes）
  try {
    var mmv = nc ? nc.mindmapView : null;
    var selLst = mmv && mmv.selViewLst ? mmv.selViewLst : null;
    if (selLst && selLst.length) {
      for (var si = 0; si < selLst.length; si++) {
        var sv = selLst[si];
        if (!sv) continue;
        var sn = (sv.note && sv.note.note) ? sv.note.note : (sv.note || sv);
        var sid = sn && sn.noteId ? agStr(sn.noteId) : "";
        if (sid) {
          agPushSelectedId(sid);
          if (!topicId && sn.notebookId) topicId = agStr(sn.notebookId);
        }
      }
    }
  } catch (eSel) {}
  try {
    var fns = nc && nc.focusNotes ? nc.focusNotes : null;
    if (fns && fns.length) {
      for (var fi = 0; fi < fns.length; fi++) {
        var fni = fns[fi];
        if (fni && fni.noteId) agPushSelectedId(fni.noteId);
      }
    }
  } catch (eFns) {}

  if (!topicId) {
    try {
      var cn = Database.sharedInstance().currentNotebook;
      if (cn && cn.notebookId) topicId = agStr(cn.notebookId);
    } catch (e3) {}
  }
  if (!topicId && AG.topicId) topicId = AG.topicId;

  // 路径 1：原生 studyController.readerController.currentDocumentController
  var docCtrl = agReadDocController(study);
  var focusSource = focusNoteId ? "native.focusNote" : null;
  if (docCtrl.md5) bookMd5 = docCtrl.md5;
  if (docCtrl.title) docTitle = docCtrl.title;
  if (docCtrl.page !== null) {
    page = docCtrl.page;
    pageSource = "readerController";
  }
  if (!focusNoteId && docCtrl.focusNoteId) {
    focusNoteId = docCtrl.focusNoteId;
    focusSource = "docController.focusNote";
    if (!focusMd5 && docCtrl.focusNoteMd5) focusMd5 = docCtrl.focusNoteMd5;
    if (focusRawPage === null && docCtrl.focusNotePage !== null) {
      focusRawPage = docCtrl.focusNotePage;
      focusPage = agPlausiblePage(focusRawPage);
    }
  }

  // 路径 2：MN 内部全局函数 getCurrentDoc()（始终读取以便与 docController 交叉校验子文档）
  var gcdPage = null;
  var gcdRawPage = null;
  var gcdMd5 = "";
  var gcdTitle = "";
  var gcdPageCount = null;
  try {
    if (typeof getCurrentDoc === "function") {
      var doc = getCurrentDoc();
      if (doc) {
        gcdMd5 = agStr(doc.md5 || doc.docMd5).trim();
        gcdRawPage = agRawPageInt(doc.pageNo != null ? doc.pageNo : doc.page);
        gcdPage = agPlausiblePage(gcdRawPage);
        gcdTitle = agStr(doc.title).trim();
        var gpc = Number(doc.pageCount);
        if (isFinite(gpc) && gpc > 0) gcdPageCount = Math.floor(gpc);
        if (!bookMd5 && gcdMd5) bookMd5 = gcdMd5;
        if (page === null && gcdPage !== null) {
          page = gcdPage;
          pageSource = "getCurrentDoc";
        }
        if (!docTitle && gcdTitle) docTitle = gcdTitle;
      }
    }
  } catch (e4) {}

  // 路径 3：本机 /bridge/v1/ui-state 异步缓存（若已配对，含纯 PDF 态 bookfocus）
  var bu = AG.bridgeUi;
  var bookFocusId = "";
  if (bu && Date.now() - (bu.ts || 0) < 15000) {
    if (!topicId && bu.topicId) topicId = bu.topicId;
    if (!bookMd5 && bu.bookMd5) bookMd5 = bu.bookMd5;
    if (page === null && bu.page !== null) {
      page = bu.page;
      pageSource = "bridge.uiState";
    }
    bookFocusId = bu.bookFocusId || "";
    if (!focusNoteId && bu.focusNoteId) {
      focusNoteId = bu.focusNoteId;
      focusSource = "bridge.uiState";
    } else if (!focusNoteId && bookFocusId) {
      focusNoteId = bookFocusId;
      focusSource = "bookfocus";
    }
  }

  // 路径 4：焦点卡回退
  if (!bookMd5 && focusMd5) bookMd5 = focusMd5;
  if (page === null && focusPage !== null) {
    page = focusPage;
    pageSource = "focusNote";
  }

  // 路径 5：调用方显式传入参数（Hybrid 模式由 WebView mn.api 注入 /ui-state + /context）
  var uiBookMd5 = "";
  var uiRawPage = null;
  var ctxBookMd5 = "";
  var ctxPage = null;
  var ctxSurfacePage = null;
  var ctxPageCount = null;
  var ctxDocTitle = "";
  var ctxLinked = false;
  var ctxMappingAvailable = false;
  var ctxContainerBookMd5 = "";
  var docLayerId = "";
  if (params && typeof params === "object") {
    var pTopic = agStr(params.topicId).trim();
    var pMd5 = agStr(params.bookMd5).trim();
    var pFocus = agStr(params.focusNoteId).trim();
    var pPage = agPlausiblePage(params.page);
    uiBookMd5 = agStr(params.uiBookMd5).trim();
    uiRawPage = agRawPageInt(params.uiRawPage != null ? params.uiRawPage : params.rawPage);
    ctxBookMd5 = agStr(params.ctxBookMd5).trim();
    ctxPage = agRawPageInt(params.ctxPage);
    ctxSurfacePage = agRawPageInt(params.ctxSurfacePage);
    var cpcParam = Number(params.ctxPageCount);
    if (isFinite(cpcParam) && cpcParam > 0) ctxPageCount = Math.floor(cpcParam);
    ctxDocTitle = agStr(params.ctxDocTitle).trim();
    ctxLinked = Boolean(params.ctxLinked);
    ctxMappingAvailable = Boolean(params.ctxMappingAvailable);
    ctxContainerBookMd5 = agStr(params.ctxContainerBookMd5).trim();
    docLayerId = agStr(params.docLayerId).trim();
    if (!topicId && pTopic) topicId = pTopic;
    if (!bookMd5 && pMd5) bookMd5 = pMd5;
    if (!focusNoteId && pFocus) {
      focusNoteId = pFocus;
      focusSource = "hybridParam";
    }
    if (page === null && pPage !== null) {
      page = pPage;
      pageSource = "hybridParam";
    }
  }

  // --- 文档引用（逻辑拼接 PDF）检测与子文档/物理页码映射 ---
  var hostBookMd5 = ctxContainerBookMd5 || docCtrl.dcMd5 || uiBookMd5 || docCtrl.docMd5 || bookMd5 || gcdMd5 || "";
  var rawPageNo =
    docCtrl.rawPageNoVal !== null
      ? docCtrl.rawPageNoVal
      : uiRawPage !== null
      ? uiRawPage
      : gcdRawPage !== null
      ? gcdRawPage
      : (bu && bu.rawPage != null ? bu.rawPage : agRawPageInt(params && params.page));
  var idxPage = docCtrl.idxPage;

  // O(1) 首尾页边界探针：即使用户正停在宿主文档 P1/P3（rawPageNo === idxPage 且 docPageCount === ctrlPageCount），
  // 也能在冷启动瞬间识别出多 PDF 逻辑拼接（最后一页或首页出现虚拟页号 / 与索引偏离）
  var probeTotal = docCtrl.ctrlPageCount || docCtrl.docPageCount || 0;
  var firstRaw = null;
  var lastRaw = null;
  if (probeTotal >= 1) {
    try {
      var rcProbe = study ? study.readerController : null;
      var dcProbe = rcProbe ? rcProbe.currentDocumentController : null;
      if (dcProbe && typeof dcProbe.pageNoFromIndex === "function") {
        var discoveredTotal = agDiscoverLogicalPageCount(dcProbe, probeTotal);
        if (discoveredTotal > probeTotal) {
          probeTotal = discoveredTotal;
        }
        if (probeTotal >= 2) {
          firstRaw = agRawPageInt(dcProbe.pageNoFromIndex(0));
          lastRaw = agRawPageInt(dcProbe.pageNoFromIndex(probeTotal - 1));
        }
      }
    } catch (eBoundary) {}
  }
  var boundaryVirtualHigh = Boolean((firstRaw !== null && firstRaw > 9999) || (lastRaw !== null && lastRaw > 9999));
  var boundaryDiverged = Boolean(
    (firstRaw !== null && firstRaw !== 1) ||
      (lastRaw !== null && lastRaw !== probeTotal)
  );

  var suspectDocRef = Boolean(
    boundaryVirtualHigh ||
      boundaryDiverged ||
      (rawPageNo !== null && rawPageNo > 500) ||
      (rawPageNo !== null && docCtrl.docPageCount && rawPageNo > docCtrl.docPageCount) ||
      (idxPage !== null && docCtrl.docPageCount && idxPage > docCtrl.docPageCount) ||
      (rawPageNo !== null && idxPage !== null && rawPageNo !== idxPage) ||
      (docCtrl.docMd5 && docCtrl.dcMd5 && docCtrl.docMd5 !== docCtrl.dcMd5) ||
      (ctxBookMd5 && hostBookMd5 && ctxBookMd5 !== hostBookMd5) ||
      (gcdMd5 && hostBookMd5 && gcdMd5 !== hostBookMd5) ||
      (docCtrl.ctrlPageCount && docCtrl.docPageCount && docCtrl.ctrlPageCount !== docCtrl.docPageCount)
  );

  var hostMeta = hostBookMd5 ? agGetDocMeta(hostBookMd5, suspectDocRef) : { md5: "", title: "", pageCount: null, physicalPageCount: null, pathFile: "" };
  var hostPhysicalPageCount = hostMeta.physicalPageCount || docCtrl.docPageCount || gcdPageCount || null;
  var resolvedPageCount = hostPhysicalPageCount || docCtrl.pageCount || ctxPageCount || null;
  if (!docTitle && hostMeta.title) docTitle = hostMeta.title;

  var docRefReasons = [];
  if (boundaryVirtualHigh) {
    docRefReasons.push("boundaryPageNoVirtualHigh");
  }
  if (boundaryDiverged) {
    docRefReasons.push("boundaryPageNoDiverged");
  }
  if (probeTotal && hostPhysicalPageCount && probeTotal > hostPhysicalPageCount) {
    docRefReasons.push("probeTotalExceedsPhysical");
  }
  if (rawPageNo !== null && hostPhysicalPageCount && rawPageNo > hostPhysicalPageCount) {
    docRefReasons.push("rawPageExceedsPhysical");
  }
  if (rawPageNo !== null && rawPageNo > 9999) {
    docRefReasons.push("rawPageVirtualHigh");
  }
  if (idxPage !== null && hostPhysicalPageCount && idxPage > hostPhysicalPageCount) {
    docRefReasons.push("idxPageExceedsPhysical");
  }
  if (docCtrl.ctrlPageCount && hostPhysicalPageCount && docCtrl.ctrlPageCount > hostPhysicalPageCount) {
    docRefReasons.push("ctrlExceedsPhysical");
  }
  if (rawPageNo !== null && idxPage !== null && Math.abs(rawPageNo - idxPage) >= 500) {
    docRefReasons.push("pageNoIdxDiverged");
  }
  if (docCtrl.docMd5 && docCtrl.dcMd5 && docCtrl.docMd5 !== docCtrl.dcMd5) {
    docRefReasons.push("dcDocMd5Mismatch");
  }
  if (ctxBookMd5 && hostBookMd5 && ctxBookMd5 !== hostBookMd5) {
    docRefReasons.push("contextSubDoc");
  }
  if (ctxLinked && ctxMappingAvailable) {
    docRefReasons.push("bridgeLinkedPage");
  }
  if (gcdMd5 && hostBookMd5 && gcdMd5 !== hostBookMd5) {
    docRefReasons.push("getCurrentDocSubDoc");
  }

  var docRefMode = docRefReasons.length > 0;
  var docRefMapped = false;
  var docRefNote = null;
  // 若 ctxSurfacePage 超出宿主物理页数（如 MN5 虚拟页号 6464），绝不充当逻辑 displayPage
  var safeSurfaceDisplay =
    ctxSurfacePage !== null &&
    agPlausiblePage(ctxSurfacePage) !== null &&
    (!hostPhysicalPageCount || ctxSurfacePage <= hostPhysicalPageCount)
      ? agPlausiblePage(ctxSurfacePage)
      : null;
  var displayPage = agPlausiblePage(idxPage) || safeSurfaceDisplay || null;
  var logicalPageCount =
    probeTotal && (!displayPage || probeTotal >= displayPage)
      ? probeTotal
      : null;
  var studyDocMd5s = (topicId || study || bookMd5)
    ? agCollectStudyDocMd5s(topicId, study, [hostBookMd5, bookMd5, docCtrl.docMd5, ctxBookMd5, gcdMd5, focusMd5])
    : [];

  if (docRefMode) {
    var mappedMd5 = "";
    var mappedPage = null;
    var mappedPageCount = null;
    var mappedTitle = "";
    var mappedSource = "";

    var tryCandidateDocPage = function (candMd5, candPage, srcLabel, fallbackTitle) {
      if (mappedMd5 && mappedPage !== null) return;
      var m = agStr(candMd5).trim();
      var p = agPlausiblePage(candPage);
      if (!m || p === null) return;
      var meta = agGetDocMeta(m, true);
      var pCount = meta.physicalPageCount || meta.pageCount || null;
      if (pCount && p > pCount) return;
      if (m === hostBookMd5 && rawPageNo !== null && p === rawPageNo && hostPhysicalPageCount && p > hostPhysicalPageCount) return;
      mappedMd5 = m;
      mappedPage = p;
      mappedPageCount = pCount;
      mappedTitle = meta.title || fallbackTitle || "";
      mappedSource = srcLabel;
    };

    // 1) 优先尝试 /context 暴露的官方 linked 映射（真实目标文档 md5 + 物理页码）
    if (ctxLinked && ctxMappingAvailable && ctxBookMd5 && agPlausiblePage(ctxPage) !== null) {
      var linkedMeta = agGetDocMeta(ctxBookMd5, true);
      var linkedPc = linkedMeta.physicalPageCount || linkedMeta.pageCount || null;
      var linkedPg = agPlausiblePage(ctxPage);
      if (!linkedPc || linkedPg <= linkedPc) {
        mappedMd5 = ctxBookMd5;
        mappedPage = linkedPg;
        mappedPageCount = linkedPc;
        mappedTitle = linkedMeta.title || ctxDocTitle || "";
        mappedSource = "docRef.bridgeLinked";
      }
    }
    if (ctxBookMd5 && ctxBookMd5 !== hostBookMd5) {
      tryCandidateDocPage(ctxBookMd5, ctxPage, "docRef.context", ctxDocTitle);
      tryCandidateDocPage(ctxBookMd5, ctxSurfacePage, "docRef.contextSurface", ctxDocTitle);
    }
    // 2) 尝试 getCurrentDoc() 暴露的子文档 md5 + 相对页码
    if (gcdMd5 && gcdMd5 !== hostBookMd5) {
      tryCandidateDocPage(gcdMd5, gcdPage, "docRef.getCurrentDoc", gcdTitle);
    }
    // 3) 尝试 dc.document.docMd5（与 dc.docMd5 不同时）
    if (docCtrl.docMd5 && docCtrl.dcMd5 && docCtrl.docMd5 !== docCtrl.dcMd5) {
      tryCandidateDocPage(docCtrl.docMd5, docCtrl.rawPageNoVal, "docRef.dcDocument", docCtrl.title);
      tryCandidateDocPage(docCtrl.docMd5, idxPage, "docRef.dcDocumentIdx", docCtrl.title);
    }
    // 4) 若有 /context 的合法物理页码（即使 md5 同宿主，也优先于越界 rawPageNo）
    if (ctxBookMd5) {
      tryCandidateDocPage(ctxBookMd5, ctxPage, "docRef.contextPage", ctxDocTitle);
    }
    // 5) 通过 rawPageNo 反查学习集/子文档中锚定该页的笔记以确认子文档
    if (!mappedMd5 && rawPageNo !== null && (rawPageNo > 9999 || (hostPhysicalPageCount && rawPageNo > hostPhysicalPageCount))) {
      var anchor = agFindNoteAnchorByRawPage(topicId, rawPageNo, hostBookMd5, studyDocMd5s, focusNoteId, bookFocusId);
      if (anchor && anchor.docMd5 && anchor.docMd5 !== hostBookMd5) {
        var anchorMeta = agGetDocMeta(anchor.docMd5, true);
        if (focusMd5 === anchor.docMd5 && focusPage !== null && agIsPageWithinCount(focusPage, anchorMeta.physicalPageCount)) {
          tryCandidateDocPage(anchor.docMd5, focusPage, "docRef.noteAnchorFocus", anchorMeta.title);
        }
      }
    }
    // 6) 若当前仍在宿主 PDF 物理页范围内（仅 currPageNo 被虚拟化），用 currPageIndex+1 或 surfacePage 恢复
    if (!mappedMd5 && hostBookMd5 && hostPhysicalPageCount) {
      if (idxPage !== null && idxPage >= 1 && idxPage <= hostPhysicalPageCount) {
        tryCandidateDocPage(hostBookMd5, idxPage, "docRef.pageIndex", hostMeta.title);
      } else if (ctxSurfacePage !== null && ctxSurfacePage >= 1 && ctxSurfacePage <= hostPhysicalPageCount) {
        tryCandidateDocPage(hostBookMd5, ctxSurfacePage, "docRef.surfacePage", hostMeta.title);
      }
    }

    if (mappedMd5 && mappedPage !== null) {
      bookMd5 = mappedMd5;
      page = mappedPage;
      displayPage = agPlausiblePage(idxPage) || mappedPage;
      if (docCtrl.ctrlPageCount && (!displayPage || docCtrl.ctrlPageCount >= displayPage)) {
        logicalPageCount = Math.max(logicalPageCount || 0, docCtrl.ctrlPageCount);
      }
      resolvedPageCount = mappedPageCount || resolvedPageCount;
      if (mappedTitle) docTitle = mappedTitle;
      pageSource = mappedSource;
      docRefMapped = true;
    } else {
      // 未能从 MN5 原生接口直接解析到物理子文档：使用逻辑视图页码（绝不展示 P6464 等虚拟大页码）并启用阅读器画面兜底
      // 严禁把宿主 PDF 的物理页数（如 16 页）当成逻辑拼接视图总页数，避免误拦截真实逻辑页码（如 P304）
      docRefMapped = false;
      page = displayPage;
      resolvedPageCount = logicalPageCount;
      pageSource = "docRef.unmapped";
      docRefNote =
        "检测到文档引用（逻辑拼接 PDF），原始页号 " +
        (rawPageNo !== null ? String(rawPageNo) : "?") +
        (hostPhysicalPageCount ? " 超出宿主 PDF 物理页数(" + hostPhysicalPageCount + ")" : "") +
        "，原生接口未暴露子文档相对页码，已改用逻辑页码与阅读器画面兜底。";
    }
  }

  var extraExcerptIds = (params && Array.isArray(params.excerptNoteIds)) ? params.excerptNoteIds : null;

  if ((page === null || !focusNoteId) && agBridgeToken()) {
    agRefreshBridgeUi(addon);
  }
  if (bookMd5 && agBridgeToken()) {
    agRefreshBridgeExcerpts(addon, bookMd5);
  }
  if (docRefMode && hostBookMd5 && hostBookMd5 !== bookMd5 && agBridgeToken()) {
    agRefreshBridgeExcerpts(addon, hostBookMd5);
  }

  if (focusNoteId) agPushSelectedId(focusNoteId);
  if (!focusNoteId && selectedNoteIds.length > 0) {
    focusNoteId = selectedNoteIds[0];
    focusSource = "mindmap.selViewLst";
  }
  var selText = docCtrl.selectionText || "";
  var hasSelection = Boolean(selText || focusHasImage);
  var inkScanOpts = {
    rawPageNo: rawPageNo,
    displayPage: displayPage,
    hostBookMd5: hostBookMd5,
    docLayerId: docLayerId,
    bookFocusId: bookFocusId,
    docRefMode: docRefMode,
    docRefMapped: docRefMapped,
    studyDocMd5s: studyDocMd5s,
    physicalPageCount: hostPhysicalPageCount
  };
  var inkScan = agScanInkNotes(topicId, page, focusNoteId, bookMd5, extraExcerptIds, inkScanOpts);
  // 若未映射的文档引用页通过近期落笔反查到了具体子文档与合法相对页码，立即回填上下文
  if (docRefMode && !docRefMapped && inkScan.inferredSubDoc && inkScan.inferredSubDoc.docMd5 && inkScan.inferredSubDoc.page !== null) {
    var inf = inkScan.inferredSubDoc;
    var infMeta = agGetDocMeta(inf.docMd5, true);
    if (!infMeta.physicalPageCount || inf.page <= infMeta.physicalPageCount) {
      bookMd5 = inf.docMd5;
      page = inf.page;
      resolvedPageCount = infMeta.physicalPageCount || infMeta.pageCount || resolvedPageCount;
      if (infMeta.title) docTitle = infMeta.title;
      docRefMapped = true;
      pageSource = "docRef.recentInkSubDoc";
      docRefNote = "文档引用页已通过子文档手写记录定位至《" + (infMeta.title || inf.docMd5.slice(0, 8)) + "》第 " + inf.page + " 页。";
    }
  }
  var inkNotes = inkScan.notes;
  var inkNoteIds = [];
  for (var ii = 0; ii < inkNotes.length; ii++) inkNoteIds.push(inkNotes[ii].noteId);

  var focusNoteTitle = "";
  if (focusNoteId) {
    try {
      var fNote = Database.sharedInstance().getNoteById(focusNoteId);
      if (fNote) {
        focusNoteTitle = (agStr(fNote.noteTitle) || agStr(fNote.excerptText) || "").replace(/\s+/g, " ").slice(0, 48).trim();
      }
    } catch (eFt) {}
  }

  var studyDocs = undefined;
  if (Array.isArray(studyDocMd5s) && studyDocMd5s.length > 0) {
    studyDocs = [];
    for (var sdi = 0; sdi < studyDocMd5s.length && studyDocs.length < 24; sdi++) {
      var sdMd5 = agStr(studyDocMd5s[sdi]).trim();
      if (!sdMd5) continue;
      var sdMeta = agGetDocMeta(sdMd5, false);
      studyDocs.push({
        md5: sdMd5,
        title: sdMeta.title || null,
        pageCount: sdMeta.physicalPageCount || sdMeta.pageCount || null
      });
    }
  }

  var docRefSegments = docRefMode
    ? agScanDocRefSegments(study, hostBookMd5 || bookMd5, logicalPageCount)
    : undefined;
  var docRefFingerprintProbe = (docRefMode && Array.isArray(docRefSegments) && docRefSegments.length > 0)
    ? agResolveDocRefSegmentOwnership(study, hostBookMd5 || bookMd5, hostPhysicalPageCount, docRefSegments, studyDocMd5s)
    : undefined;

  return {
    connected: true,
    mode: "mnaddon",
    theme: agGetNativeTheme(),
    topicId: topicId || null,
    bookMd5: bookMd5 || null,
    hostBookMd5: hostBookMd5 && hostBookMd5 !== bookMd5 ? hostBookMd5 : (docRefMode ? hostBookMd5 || null : null),
    docTitle: docTitle || null,
    page: page,
    pageCount: resolvedPageCount || null,
    logicalPageCount: docRefMode ? logicalPageCount : (resolvedPageCount || null),
    rawPage: rawPageNo,
    displayPage: displayPage,
    docRefMode: docRefMode,
    docRefMapped: docRefMode ? docRefMapped : true,
    docRefNote: docRefNote,
    studyDocMd5s: Array.isArray(studyDocMd5s) && studyDocMd5s.length > 0 ? studyDocMd5s : undefined,
    studyDocs: studyDocs,
    docRefSegments: docRefSegments,
    docRefFingerprintProbe: docRefFingerprintProbe,
    focusNoteId: focusNoteId || null,
    focusNoteTitle: focusNoteTitle || null,
    focusSource: focusSource,
    selectedNoteIds: selectedNoteIds,
    bookFocusId: bookFocusId || null,
    hasSelection: hasSelection,
    selectionTextPreview: selText ? selText.slice(0, 120) : null,
    selectionHasImage: focusHasImage,
    hasInk: inkNoteIds.length > 0,
    inkCount: inkNoteIds.length,
    inkNoteIds: inkNoteIds,
    selection: hasSelection
      ? {
          startPage: page,
          x0: 0,
          y0: 0,
          x1: 0,
          y1: 0,
          textMode: Boolean(selText),
          text: selText.slice(0, 2000)
        }
      : null,
    debugState: {
      mode: AG.hybridMode ? "hybrid" : "mnaddon",
      version: AG_NATIVE_VERSION,
      hybridMode: AG.hybridMode,
      badgeState: agGetBadgeState(topicId),
      hybridVisible: AG.hybridVisible,
      hybridContainerCaptured: !!AG.hybridContainerView,
      hybridContainerMounted: agIsViewMounted(AG.hybridContainerView),
      hybridError: AG.hybridError || null,
      nativeDrag: AG.nativeDrag,
      nativeDragError: AG.nativeDragError || null,
      topicId: topicId || null,
      bookMd5: bookMd5 || null,
      hostBookMd5: hostBookMd5 || null,
      dcMd5: docCtrl.dcMd5 || null,
      docMd5: docCtrl.docMd5 || null,
      page: page,
      pageCount: resolvedPageCount || null,
      logicalPageCount: docRefMode ? logicalPageCount : (resolvedPageCount || null),
      docPageCount: docCtrl.docPageCount || null,
      ctrlPageCount: docCtrl.ctrlPageCount || null,
      physicalPageCount: hostPhysicalPageCount || null,
      displayPage: displayPage,
      pageSource: pageSource,
      docRefMode: docRefMode,
      docRefMapped: docRefMode ? docRefMapped : true,
      docRefReasons: docRefReasons,
      docRefSegmentCount: Array.isArray(docRefSegments) ? docRefSegments.length : 0,
      studyDocCount: studyDocMd5s.length,
      focusNoteId: focusNoteId || null,
      focusHasImage: focusHasImage,
      inkCount: inkNoteIds.length,
      inkSources: inkScan.sources,
      excerptIdsCount: extraExcerptIds ? extraExcerptIds.length : (bookMd5 && Array.isArray(AG.bridgeExcerpts[bookMd5]) ? AG.bridgeExcerpts[bookMd5].length : 0),
      selectionTextLen: selText.length,
      hasReader: docCtrl.hasReader,
      hasDocCtrl: docCtrl.hasDocCtrl,
      rawPageNo: docCtrl.rawPageNo,
      rawPageIdx: docCtrl.rawPageIdx,
      idxPage: idxPage,
      hasGetCurrentDoc: typeof getCurrentDoc === "function",
      hasSelOcrFn: typeof getSelectionOrFocusImageOCRContext === "function",
      hasRenderPdfFn: typeof renderPDFPageToDataURL === "function",
      gcdMd5: gcdMd5 || null,
      gcdPage: gcdPage,
      gcdPageCount: gcdPageCount,
      bridgeUiPage: bu ? bu.page : null,
      focusPage: focusPage,
      hasFetchPageContent: typeof fetchPageContent === "function",
      hasBridgeToken: !!agBridgeToken()
    }
  };
}

function agMaybePushContext(addon) {
  var inHybrid = !!(AG.hybridPanel && AG.hybridVisible);
  var inClassic = !!(AG.webView && !AG.webView.hidden);
  if (!inHybrid && !inClassic) return;
  try {
    var ctx = agGetContext(addon);
    var sig = [
      ctx.topicId || "",
      ctx.bookMd5 || "",
      ctx.page || "",
      ctx.focusNoteId || "",
      Array.isArray(ctx.selectedNoteIds) ? ctx.selectedNoteIds.join(",") : "",
      ctx.hasSelection ? "1" : "0",
      ctx.selectionTextPreview ? ctx.selectionTextPreview.slice(0, 24) : "",
      String(ctx.inkCount || 0),
      ctx.theme || ""
    ].join("|");
    if (sig !== AG.lastCtxSig) {
      AG.lastCtxSig = sig;
      if (inHybrid) {
        try { AG.hybridPanel.post("context", ctx); } catch (eH) {}
      }
      if (inClassic) {
        agEval(
          "if(window.__mnContextUpdate){window.__mnContextUpdate(" + JSON.stringify(ctx) + ");}"
        );
      }
    }
  } catch (e) {}
}

function agMediaHashToDataUrl(hash) {
  if (!hash) return "";
  try {
    var d = Database.sharedInstance().getMediaByHash(String(hash));
    if (!d) return "";
    var b64 = String(d.base64Encoding() || "");
    if (!b64 || b64.length > 1600000) return "";
    var mime = b64.indexOf("iVBOR") === 0 ? "image/png" : "image/jpeg";
    return "data:" + mime + ";base64," + b64;
  } catch (e) {
    return "";
  }
}

function agUiImageToDataUrl(uiImg, quality) {
  if (!uiImg || agIsNull(uiImg)) return "";
  var q = typeof quality === "number" ? quality : 0.78;
  var data = null;
  var mime = "image/jpeg";
  try {
    if (typeof UIImageJPEGRepresentation === "function") {
      data = UIImageJPEGRepresentation(uiImg, q);
    }
  } catch (e1) {}
  if ((!data || agIsNull(data)) && typeof uiImg.jpegDataWithCompressionQuality === "function") {
    try { data = uiImg.jpegDataWithCompressionQuality(q); } catch (e2) {}
  }
  if (!data || agIsNull(data)) {
    mime = "image/png";
    try {
      if (typeof UIImagePNGRepresentation === "function") {
        data = UIImagePNGRepresentation(uiImg);
      }
    } catch (e3) {}
    if ((!data || agIsNull(data)) && typeof uiImg.pngData === "function") {
      try { data = uiImg.pngData(); } catch (e4) {}
    }
  }
  if (!data || agIsNull(data)) return "";
  try {
    var b64 = String(data.base64Encoding() || "");
    if (!b64 || b64.length > 2400000) return "";
    return "data:" + mime + ";base64," + b64;
  } catch (e5) {
    return "";
  }
}

function agRenderPageImage(addon, params) {
  var ctxImg = agGetContext(addon, params);
  var rawPgReq = agRawPageInt(params && params.page != null ? params.page : ctxImg.page);
  var pgImg = agPlausiblePage(params && params.page != null ? params.page : ctxImg.page);
  var md5Img = agStr(params && params.bookMd5) || ctxImg.bookMd5;
  var maxW = Math.max(600, Math.min(Number((params && params.maxWidth) || 1120), 1400));
  var maxH = Math.round(maxW * 1.48);
  var tried = [];
  var study = agGetStudy(addon);
  var rc = study ? study.readerController : null;
  var dc = rc ? rc.currentDocumentController : null;
  var docCtrl = agReadDocController(study);
  var isCurrentPage = Boolean(
    (pgImg !== null && (
      (ctxImg.page !== null && pgImg === ctxImg.page) ||
      (ctxImg.displayPage !== null && pgImg === ctxImg.displayPage) ||
      (docCtrl.page !== null && pgImg === docCtrl.page) ||
      (docCtrl.idxPage !== null && pgImg === docCtrl.idxPage)
    )) ||
    (rawPgReq !== null && docCtrl.rawPageNoVal !== null && rawPgReq === docCtrl.rawPageNoVal) ||
    (pgImg === null && ctxImg.docRefMode && !ctxImg.docRefMapped)
  );
  var explicitMappedTarget = Boolean(
    (params && params.docRefMapped === true && md5Img && pgImg !== null) ||
    (params && agStr(params.bookMd5).trim() && ctxImg.hostBookMd5 && agStr(params.bookMd5).trim() !== ctxImg.hostBookMd5)
  );
  var skipPhysicalPdf = Boolean(!explicitMappedTarget && ctxImg.docRefMode && !ctxImg.docRefMapped && isCurrentPage);
  var doc = null;
  try {
    doc = (md5Img && (!dc || agIsNull(dc.document) || agStr(dc.document.docMd5) !== md5Img))
      ? Database.sharedInstance().getDocumentById(md5Img)
      : (dc && !agIsNull(dc.document) ? dc.document : null);
  } catch (eDoc) {}
  if ((!doc || agIsNull(doc)) && dc && !agIsNull(dc.document)) {
    try { doc = dc.document; } catch (eDoc2) {}
  }
  var pathFile = "";
  try {
    pathFile = agStr(doc && (doc.fullPathFileName || doc.pathFile)).trim();
  } catch (ePf) {}
  if (!pathFile && typeof getCurrentDoc === "function") {
    try {
      var gcd = getCurrentDoc();
      if (gcd) pathFile = agStr(gcd.path || gcd.pathFile).trim();
    } catch (eGcd) {}
  }

  // Priority 1: PDFKit 原生渲染真实 PDF 原页（含点状下划线、选项框与矢量图形）；未映射的文档引用页跳过宿主物理 PDF 防错页
  if (!skipPhysicalPdf && pathFile && pgImg !== null && typeof PDFDocument !== "undefined" && typeof NSURL !== "undefined") {
    tried.push("native.pdfKit");
    try {
      var fileUrl = NSURL.fileURLWithPath(pathFile);
      var pdfDoc = fileUrl ? PDFDocument.alloc().initWithURL(fileUrl) : null;
      var pdfPc = 0;
      if (pdfDoc && !agIsNull(pdfDoc)) {
        try {
          var rawPdfPc = typeof pdfDoc.pageCount === "function" ? pdfDoc.pageCount() : pdfDoc.pageCount;
          if (isFinite(Number(rawPdfPc)) && Number(rawPdfPc) > 0) pdfPc = Math.floor(Number(rawPdfPc));
        } catch (ePdfPc) {}
      }
      var pdfPage = (pdfDoc && !agIsNull(pdfDoc) && (!pdfPc || pgImg <= pdfPc)) ? pdfDoc.pageAtIndex(pgImg - 1) : null;
      if (pdfPage && !agIsNull(pdfPage)) {
        var box = null;
        try { box = pdfPage.boundsForBox(1); } catch (eB1) {}
        if (!box || !Number(box.width) || !Number(box.height)) {
          try { box = pdfPage.boundsForBox(0); } catch (eB0) {}
        }
        var pw = Number(box && box.width) || 595;
        var ph = Number(box && box.height) || 842;
        var sc = Math.min(maxW / pw, maxH / ph, 2.0);
        var tw = Math.max(300, Math.round(pw * sc));
        var th = Math.max(300, Math.round(ph * sc));
        var uiImg = null;
        try { uiImg = pdfPage.thumbnailOfSizeForBox({ width: tw, height: th }, 1); } catch (eT1) {}
        if (!uiImg || agIsNull(uiImg)) {
          try { uiImg = pdfPage.thumbnailOfSizeForBox({ width: tw, height: th }, 0); } catch (eT0) {}
        }
        var dataUrl = agUiImageToDataUrl(uiImg, 0.78);
        if (dataUrl) {
          return { ok: true, imageDataUrl: dataUrl, hasImage: true, page: pgImg, pageWidth: pw, pageHeight: ph, source: "native.pdfKit", tried: tried };
        }
      }
    } catch (ePdf) {}
  }

  // Priority 2: MN 原生全局 renderPDFPageToDataURL
  if (!skipPhysicalPdf && typeof renderPDFPageToDataURL === "function" && md5Img && pgImg !== null) {
    tried.push("renderPDFPage");
    try {
      var rRaw = renderPDFPageToDataURL(md5Img, pgImg);
      var rImg = typeof rRaw === "string" ? rRaw : agStr(rRaw && (rRaw.dataUrl || rRaw.dataURL || rRaw.imageDataUrl));
      if (rImg.indexOf("data:image/") === 0 && rImg.length <= 6000000) {
        return { ok: true, imageDataUrl: rImg, hasImage: true, page: pgImg, source: "renderPDFPage", tried: tried };
      }
    } catch (eR) {}
  }

  // Priority 3: 当前正在浏览页的阅读器原生截图（已含 PDF 原页 + 手写笔迹；在未映射的文档引用模式下可直接无损捕获真实子文档画面）
  if (
    isCurrentPage &&
    dc && !agIsNull(dc.view) &&
    typeof UIGraphicsBeginImageContextWithOptions === "function" &&
    typeof UIGraphicsGetImageFromCurrentImageContext === "function" &&
    typeof UIGraphicsEndImageContext === "function"
  ) {
    tried.push("native.readerSnapshot");
    try {
      var view = dc.view;
      var bounds = view.bounds;
      var bw = Number(bounds && bounds.width) || 0;
      var bh = Number(bounds && bounds.height) || 0;
      if (bw > 50 && bh > 50) {
        var snapScale = Math.min(1.5, Math.max(1.0, maxW / bw));
        var snapImg = null;
        UIGraphicsBeginImageContextWithOptions({ width: bw, height: bh }, true, snapScale);
        try {
          var drew = false;
          if (typeof view.drawViewHierarchyInRectAfterScreenUpdates === "function") {
            try {
              drew = Boolean(view.drawViewHierarchyInRectAfterScreenUpdates(bounds, false));
            } catch (eDraw) {}
          }
          if (!drew && view.layer && typeof view.layer.renderInContext === "function" && typeof UIGraphicsGetCurrentContext === "function") {
            try {
              view.layer.renderInContext(UIGraphicsGetCurrentContext());
            } catch (eLayer) {}
          }
          snapImg = UIGraphicsGetImageFromCurrentImageContext();
        } finally {
          UIGraphicsEndImageContext();
        }
        var snapUrl = agUiImageToDataUrl(snapImg, 0.78);
        if (snapUrl) {
          return { ok: true, imageDataUrl: snapUrl, hasImage: true, page: pgImg, source: "native.readerSnapshot", includesInk: true, tried: tried };
        }
      }
    } catch (eSnap) {}
  }

  // Priority 4: 仅非 pageOnly 模式才兜底取当前焦点摘录图
  if (!(params && params.pageOnly) && ctxImg.focusNoteId) {
    tried.push("focusNote.excerptPic");
    try {
      var fnImg = Database.sharedInstance().getNoteById(ctxImg.focusNoteId);
      if (fnImg && fnImg.excerptPic && fnImg.excerptPic.paint) {
        var mImg = agMediaHashToDataUrl(fnImg.excerptPic.paint);
        if (mImg) {
          return { ok: true, imageDataUrl: mImg, hasImage: true, page: pgImg, source: "focusNote.excerptPic", tried: tried };
        }
      }
    } catch (eF) {}
  }

  return { ok: false, imageDataUrl: null, hasImage: false, page: pgImg, source: "empty", tried: tried };
}

function agStagePdfMedia(addon, params) {
  var ctx = agGetContext(addon, params);
  var md5 = agStr(params && params.bookMd5) || ctx.bookMd5;
  if (!AG.hybridPanel || typeof AG.hybridPanel.putMedia !== "function") {
    return { ok: false, error: "no_hybrid_putMedia" };
  }
  var study = agGetStudy(addon);
  var rc = study ? study.readerController : null;
  var dc = rc ? rc.currentDocumentController : null;
  var doc = null;
  try {
    if (md5) {
      var dcDocMd5 = (dc && !agIsNull(dc.document)) ? agStr(dc.document.docMd5).trim() : "";
      if (dcDocMd5 && dcDocMd5 === md5) {
        doc = dc.document;
      } else {
        doc = Database.sharedInstance().getDocumentById(md5);
      }
    }
    if ((!doc || agIsNull(doc)) && dc && !agIsNull(dc.document)) {
      doc = dc.document;
    }
  } catch (eDoc) {}
  if ((!doc || agIsNull(doc)) && md5) {
    try { doc = Database.sharedInstance().getDocumentById(md5); } catch (eDoc2) {}
  }
  var fullPath = "";
  try { fullPath = agStr(doc && doc.fullPathFileName).trim(); } catch (e1) {}
  if (!fullPath) {
    try { fullPath = agStr(doc && doc.pathFile).trim(); } catch (e2) {}
  }
  if (!fullPath && typeof getCurrentDoc === "function") {
    try {
      var gcd = getCurrentDoc();
      if (gcd) fullPath = agStr(gcd.path || gcd.fullPathFileName || gcd.pathFile).trim();
    } catch (e3) {}
  }
  if (!fullPath) {
    return { ok: false, error: "no_pdf_path", bookMd5: md5 };
  }
  if (typeof NSData === "undefined" || typeof NSData.dataWithContentsOfFile !== "function") {
    return { ok: false, error: "no_NSData", fullPath: fullPath };
  }
  try {
    var nsData = NSData.dataWithContentsOfFile(fullPath);
    if (!nsData || agIsNull(nsData)) {
      return { ok: false, error: "read_pdf_empty", fullPath: fullPath };
    }
    var byteLen = 0;
    try {
      byteLen = Number(typeof nsData.length === "function" ? nsData.length() : nsData.length) || 0;
    } catch (eLen) {}
    if (byteLen <= 0) {
      return { ok: false, error: "read_pdf_zero_bytes", fullPath: fullPath };
    }
    if (byteLen > 120 * 1024 * 1024) {
      return { ok: false, error: "pdf_too_large", byteLength: byteLen };
    }
    var safeKey = "pdf_" + String(md5 || "cur").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32);
    AG.hybridPanel.putMedia(safeKey, nsData, "application/pdf");
    return {
      ok: true,
      mediaKey: safeKey,
      mediaUrl: "/media/" + safeKey,
      byteLength: byteLen,
      source: "hybrid.putMedia"
    };
  } catch (eRead) {
    return { ok: false, error: "stage_pdf_exception:" + agStr(eRead).slice(0, 120) };
  }
}

function agClearPdfMedia(params) {
  var key = agStr(params && params.mediaKey).trim();
  if (!key || !AG.hybridPanel || typeof AG.hybridPanel.putMedia !== "function") {
    return { ok: false };
  }
  try {
    AG.hybridPanel.putMedia(key, null, "");
    return { ok: true };
  } catch (eClr) {
    return { ok: false };
  }
}

function agReadSelection(addon, params) {
  var includeImage = params && params.includeImage !== false;
  var study = agGetStudy(addon);
  var docCtrl = agReadDocController(study);
  var text = docCtrl.selectionText || "";
  var ocrText = "";
  var imageDataUrl = "";
  var source = text ? "readerController.selectionText" : "";

  // 1. 尝试 MN 内置选区/焦点图 OCR 辅助函数（若存在）
  try {
    if (typeof getSelectionOrFocusImageOCRContext === "function") {
      var ocrRes = getSelectionOrFocusImageOCRContext();
      if (typeof ocrRes === "string") {
        ocrText = ocrRes.trim();
      } else if (ocrRes && typeof ocrRes === "object") {
        ocrText = agStr(ocrRes.text || ocrRes.ocrText || ocrRes.content).trim();
        var rawImg = agStr(ocrRes.imageDataUrl || ocrRes.dataURL || ocrRes.image);
        if (includeImage && rawImg.indexOf("data:image/") === 0 && rawImg.length <= 1600000) {
          imageDataUrl = rawImg;
        }
      }
      if (ocrText && !source) source = "native.selectionOCR";
    }
  } catch (e1) {}

  // 2. 读取焦点卡的摘录文本与框选图片（excerptPic）
  try {
    var nc = study ? study.notebookController : null;
    var fn = nc ? nc.focusNote : null;
    if (fn) {
      if (!text && !ocrText) {
        var ex = agStr(fn.excerptText).trim();
        if (ex) {
          text = ex;
          source = source || "focusNote.excerptText";
        }
      }
      if (includeImage && !imageDataUrl && fn.excerptPic && fn.excerptPic.paint) {
        imageDataUrl = agMediaHashToDataUrl(fn.excerptPic.paint);
        if (imageDataUrl) {
          source = source ? source + "+focusNote.excerptPic" : "focusNote.excerptPic";
        }
      }
    }
  } catch (e2) {}

  // 3. 若明确要求截图且尚未拿到选区图，尝试渲染当前 PDF 页（用于公式/图表多模态兜底）
  if (includeImage && !imageDataUrl && params && params.fallbackPageImage) {
    try {
      var p = agPlausiblePage(params.page != null ? params.page : docCtrl.page);
      if (typeof renderPDFPageToDataURL === "function" && docCtrl.md5 && p !== null) {
        var pageImg = agStr(renderPDFPageToDataURL(docCtrl.md5, p));
        if (pageImg.indexOf("data:image/") === 0 && pageImg.length <= 1600000) {
          imageDataUrl = pageImg;
          source = source ? source + "+renderPDFPage" : "renderPDFPage";
        }
      }
    } catch (e3) {}
  }

  return {
    ok: Boolean(text || ocrText || imageDataUrl),
    text: text.slice(0, 4000),
    ocrText: ocrText.slice(0, 4000),
    imageDataUrl: imageDataUrl || null,
    hasImage: Boolean(imageDataUrl),
    page: docCtrl.page,
    source: source || "empty",
    error: !text && !ocrText && !imageDataUrl ? "当前未检测到选区文字或框选图片" : undefined
  };
}

function agPbVarint(bytes, pos, end) {
  var r = 0;
  var mul = 1;
  var guard = 0;
  while (pos < end && guard < 10) {
    var c = bytes[pos++];
    r += (c & 0x7f) * mul;
    if ((c & 0x80) === 0) return [r, pos];
    mul *= 128;
    guard++;
  }
  return [r, pos];
}

function agPbFields(bytes, start, end) {
  var pos = start;
  var out = [];
  while (pos < end) {
    var kv = agPbVarint(bytes, pos, end);
    var key = kv[0];
    pos = kv[1];
    var fn = Math.floor(key / 8);
    var wt = key & 7;
    if (fn <= 0) break;
    if (wt === 0) {
      var vv = agPbVarint(bytes, pos, end);
      out.push({ fn: fn, wt: wt, v: vv[0] });
      pos = vv[1];
    } else if (wt === 1) {
      if (pos + 8 > end) break;
      out.push({ fn: fn, wt: wt, s: pos, e: pos + 8 });
      pos += 8;
    } else if (wt === 2) {
      var lv = agPbVarint(bytes, pos, end);
      var ln = lv[0];
      pos = lv[1];
      if (ln < 0 || pos + ln > end) break;
      out.push({ fn: fn, wt: wt, s: pos, e: pos + ln });
      pos += ln;
    } else if (wt === 5) {
      if (pos + 4 > end) break;
      out.push({ fn: fn, wt: wt, s: pos, e: pos + 4 });
      pos += 4;
    } else {
      break;
    }
  }
  return out;
}

function agParseWrdStrokeBoxes(bytes, start, end) {
  var boxes = [];
  if (!bytes || end - start <= 8) return boxes;
  var dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  var top = agPbFields(bytes, start + 8, end);
  for (var i = 0; i < top.length; i++) {
    if (top[i].fn !== 5 || top[i].wt !== 2) continue;
    var sf = agPbFields(bytes, top[i].s, top[i].e);
    for (var j = 0; j < sf.length; j++) {
      if (sf[j].fn !== 6 || sf[j].wt !== 2) continue;
      var f6 = agPbFields(bytes, sf[j].s, sf[j].e);
      var fl = [];
      for (var k = 0; k < f6.length; k++) {
        var item = f6[k];
        if (item.wt === 5) fl.push(dv.getFloat32(item.s, true));
        else if (item.wt === 1) fl.push(dv.getFloat64(item.s, true));
        else if (item.wt === 0) fl.push(Number(item.v));
      }
      if (fl.length >= 4 && isFinite(fl[0]) && isFinite(fl[1]) && isFinite(fl[2]) && isFinite(fl[3])) {
        if (fl[2] >= 0 && fl[3] >= 0 && fl[2] < 20000 && fl[3] < 20000) {
          boxes.push([fl[0], fl[1], fl[2], fl[3]]);
        }
      }
      break;
    }
  }
  return boxes;
}

function agReadUintBE(bytes, pos, size) {
  var v = 0;
  for (var i = 0; i < size; i++) v = v * 256 + bytes[pos + i];
  return v;
}

function agExtractDrawingBoxes(bytes) {
  if (!bytes || bytes.length < 12) return [];
  // 1) 裸 protobuf（'wrd' magic）
  if (bytes[0] === 0x77 && bytes[1] === 0x72 && bytes[2] === 0x64) {
    return agParseWrdStrokeBoxes(bytes, 0, bytes.length);
  }
  // 2) bplist00 包裹的 PKDrawing
  if (
    bytes.length > 40 &&
    bytes[0] === 0x62 && bytes[1] === 0x70 && bytes[2] === 0x6c && bytes[3] === 0x69 &&
    bytes[4] === 0x73 && bytes[5] === 0x74 && bytes[6] === 0x30 && bytes[7] === 0x30
  ) {
    try {
      var tr = bytes.length - 32;
      var offsetSize = bytes[tr + 6];
      var numObjects = agReadUintBE(bytes, tr + 8, 8);
      var offsetTableOffset = agReadUintBE(bytes, tr + 24, 8);
      if (offsetSize >= 1 && offsetSize <= 8 && numObjects > 0 && numObjects < 50000 && offsetTableOffset < tr) {
        for (var i = 0; i < numObjects; i++) {
          var off = agReadUintBE(bytes, offsetTableOffset + i * offsetSize, offsetSize);
          if (off >= offsetTableOffset) continue;
          var marker = bytes[off];
          if ((marker & 0xf0) !== 0x40) continue; // data object
          var len = marker & 0x0f;
          var dataStart = off + 1;
          if (len === 0x0f) {
            var intMarker = bytes[dataStart++];
            if ((intMarker & 0xf0) !== 0x10) continue;
            var intSize = 1 << (intMarker & 0x0f);
            if (intSize < 1 || intSize > 8 || dataStart + intSize > offsetTableOffset) continue;
            len = agReadUintBE(bytes, dataStart, intSize);
            dataStart += intSize;
          }
          var dataEnd = dataStart + len;
          if (len > 12 && dataEnd <= offsetTableOffset) {
            if (bytes[dataStart] === 0x77 && bytes[dataStart + 1] === 0x72 && bytes[dataStart + 2] === 0x64) {
              var boxes = agParseWrdStrokeBoxes(bytes, dataStart, dataEnd);
              if (boxes.length > 0) return boxes;
            }
          }
        }
      }
    } catch (eBp) {}
  }
  return [];
}

function agParseDrawingHashBoxes(hash) {
  if (!hash) return [];
  try {
    var m = Database.sharedInstance().getMediaByHash(String(hash));
    if (!m) return [];
    var b64 = String(m.base64Encoding() || "");
    if (!b64 || b64.length > 2000000) return [];
    return agExtractDrawingBoxes(AgBase64.decodeBytes(b64));
  } catch (e) {
    return [];
  }
}

function agReadPbFloats(bytes, dv, start, end) {
  var flds = agPbFields(bytes, start, end);
  var fl = [];
  for (var k = 0; k < flds.length; k++) {
    var item = flds[k];
    if (item.wt === 5) fl.push(dv.getFloat32(item.s, true));
    else if (item.wt === 1) fl.push(dv.getFloat64(item.s, true));
    else if (item.wt === 0) fl.push(Number(item.v));
  }
  return fl;
}

function agParseWrdStrokes(bytes, start, end, maxStrokes) {
  var strokes = [];
  var cap = maxStrokes || 260;
  if (!bytes || end - start <= 8) return strokes;
  var dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  var top = agPbFields(bytes, start + 8, end);
  for (var i = 0; i < top.length && strokes.length < cap; i++) {
    if (top[i].fn !== 5 || top[i].wt !== 2) continue;
    var sf = agPbFields(bytes, top[i].s, top[i].e);
    var box = null;
    var tr = null;
    var pathField = null;
    for (var j = 0; j < sf.length; j++) {
      if (sf[j].fn === 6 && sf[j].wt === 2 && !box) {
        var bfl = agReadPbFloats(bytes, dv, sf[j].s, sf[j].e);
        if (
          bfl.length >= 4 &&
          isFinite(bfl[0]) && isFinite(bfl[1]) && isFinite(bfl[2]) && isFinite(bfl[3]) &&
          bfl[0] >= -2000 && bfl[0] <= 12000 &&
          bfl[1] >= -2000 && bfl[1] <= 12000 &&
          bfl[2] >= 0 && bfl[3] >= 0 && bfl[2] < 5000 && bfl[3] < 5000
        ) {
          box = [
            Math.round(bfl[0] * 10) / 10,
            Math.round(bfl[1] * 10) / 10,
            Math.round(bfl[2] * 10) / 10,
            Math.round(bfl[3] * 10) / 10
          ];
        }
      } else if (sf[j].fn === 7 && sf[j].wt === 2 && !tr) {
        var tfl = agReadPbFloats(bytes, dv, sf[j].s, sf[j].e);
        if (tfl.length >= 6) tr = tfl;
      } else if (sf[j].fn === 5 && sf[j].wt === 2 && !pathField) {
        pathField = sf[j];
      }
    }
    var pts = [];
    if (pathField && pathField.e - pathField.s >= 20) {
      var totalPts = Math.floor((pathField.e - pathField.s) / 20);
      var step = totalPts > 24 ? Math.ceil(totalPts / 24) : 1;
      var validPts = 0;
      var invalidPts = 0;
      var pMinX = Infinity, pMinY = Infinity, pMaxX = -Infinity, pMaxY = -Infinity;
      var pushIfValid = function (rx, ry) {
        if (!isFinite(rx) || !isFinite(ry)) { invalidPts++; return; }
        var px = tr ? tr[0] * rx + tr[2] * ry + tr[4] : rx;
        var py = tr ? tr[1] * rx + tr[3] * ry + tr[5] : ry;
        if (!isFinite(px) || !isFinite(py) || px < -1000 || px > 10000 || py < -1000 || py > 10000) {
          invalidPts++;
          return;
        }
        if (box) {
          if (px < box[0] - 25 || px > box[0] + box[2] + 25 || py < box[1] - 25 || py > box[1] + box[3] + 25) {
            invalidPts++;
            return;
          }
        }
        validPts++;
        if (px < pMinX) pMinX = px;
        if (py < pMinY) pMinY = py;
        if (px > pMaxX) pMaxX = px;
        if (py > pMaxY) pMaxY = py;
        pts.push([Math.round(px * 10) / 10, Math.round(py * 10) / 10]);
      };
      for (var pi = 0; pi < totalPts; pi += step) {
        var off = pathField.s + pi * 20;
        pushIfValid(dv.getFloat32(off, true), dv.getFloat32(off + 4, true));
      }
      if (totalPts > 1 && (totalPts - 1) % step !== 0) {
        var lastOff = pathField.s + (totalPts - 1) * 20;
        pushIfValid(dv.getFloat32(lastOff, true), dv.getFloat32(lastOff + 4, true));
      }
      var tooManyInvalid = invalidPts > 0 && invalidPts * 5 > (validPts + invalidPts);
      var badSpan = !box && pts.length >= 2 && ((pMaxX - pMinX) > 3000 || (pMaxY - pMinY) > 3000);
      if (pts.length < 2 || tooManyInvalid || badSpan) {
        pts = [];
      }
    }
    if (pts.length > 0 || box) {
      strokes.push({ pts: pts, box: box });
    }
  }
  return strokes;
}

function agExtractDrawingStrokes(bytes, maxStrokes) {
  if (!bytes || bytes.length < 12) return [];
  if (bytes[0] === 0x77 && bytes[1] === 0x72 && bytes[2] === 0x64) {
    return agParseWrdStrokes(bytes, 0, bytes.length, maxStrokes);
  }
  if (
    bytes.length > 40 &&
    bytes[0] === 0x62 && bytes[1] === 0x70 && bytes[2] === 0x6c && bytes[3] === 0x69 &&
    bytes[4] === 0x73 && bytes[5] === 0x74 && bytes[6] === 0x30 && bytes[7] === 0x30
  ) {
    try {
      var tr = bytes.length - 32;
      var offsetSize = bytes[tr + 6];
      var numObjects = agReadUintBE(bytes, tr + 8, 8);
      var offsetTableOffset = agReadUintBE(bytes, tr + 24, 8);
      if (offsetSize >= 1 && offsetSize <= 8 && numObjects > 0 && numObjects < 50000 && offsetTableOffset < tr) {
        for (var i = 0; i < numObjects; i++) {
          var off = agReadUintBE(bytes, offsetTableOffset + i * offsetSize, offsetSize);
          if (off >= offsetTableOffset) continue;
          var marker = bytes[off];
          if ((marker & 0xf0) !== 0x40) continue;
          var len = marker & 0x0f;
          var dataStart = off + 1;
          if (len === 0x0f) {
            var intMarker = bytes[dataStart++];
            if ((intMarker & 0xf0) !== 0x10) continue;
            var intSize = 1 << (intMarker & 0x0f);
            if (intSize < 1 || intSize > 8 || dataStart + intSize > offsetTableOffset) continue;
            len = agReadUintBE(bytes, dataStart, intSize);
            dataStart += intSize;
          }
          var dataEnd = dataStart + len;
          if (len > 12 && dataEnd <= offsetTableOffset) {
            if (bytes[dataStart] === 0x77 && bytes[dataStart + 1] === 0x72 && bytes[dataStart + 2] === 0x64) {
              var st = agParseWrdStrokes(bytes, dataStart, dataEnd, maxStrokes);
              if (st.length > 0) return st;
            }
          }
        }
      }
    } catch (eBp) {}
  }
  return [];
}

function agParseDrawingHashStrokes(hash, maxStrokes) {
  if (!hash) return [];
  try {
    var m = Database.sharedInstance().getMediaByHash(String(hash));
    if (!m) return [];
    var b64 = String(m.base64Encoding() || "");
    if (!b64 || b64.length > 2000000) return [];
    return agExtractDrawingStrokes(AgBase64.decodeBytes(b64), maxStrokes);
  } catch (e) {
    return [];
  }
}

function agUnionBoxes(boxes) {
  if (!boxes || boxes.length === 0) return null;
  var x0 = boxes[0][0], y0 = boxes[0][1];
  var x1 = boxes[0][0] + boxes[0][2], y1 = boxes[0][1] + boxes[0][3];
  for (var i = 1; i < boxes.length; i++) {
    var b = boxes[i];
    if (b[0] < x0) x0 = b[0];
    if (b[1] < y0) y0 = b[1];
    if (b[0] + b[2] > x1) x1 = b[0] + b[2];
    if (b[1] + b[3] > y1) y1 = b[1] + b[3];
  }
  return { x: Math.round(x0), y: Math.round(y0), w: Math.round(x1 - x0), h: Math.round(y1 - y0) };
}

function agOverlapArea(a, b) {
  var ix = Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]));
  var iy = Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
  return ix * iy;
}

function agMatchBoxesToBlocks(boxes, blocks) {
  if (!boxes || !boxes.length || !blocks || !blocks.length) return [];
  var votes = {};
  for (var i = 0; i < boxes.length; i++) {
    var b = boxes[i];
    var area = Math.max(1.0, b[2] * b[3]);
    for (var j = 0; j < blocks.length; j++) {
      var blk = blocks[j];
      var r = blk && blk.rect;
      if (!r) continue;
      var bb = [Number(r.x || 0), Number(r.y || 0), Number(r.width || 0), Number(r.height || 0)];
      var oa = agOverlapArea(b, bb);
      if (oa <= 0) continue;
      var cov = oa / area;
      if (cov < 0.005) continue;
      var key = String(j);
      if (!votes[key]) votes[key] = { idx: j, strokes: 0, area: 0, maxCov: 0 };
      votes[key].strokes++;
      votes[key].area += oa;
      if (cov > votes[key].maxCov) votes[key].maxCov = cov;
    }
  }
  var ranked = [];
  for (var k in votes) {
    if (votes.hasOwnProperty(k)) ranked.push(votes[k]);
  }
  ranked.sort(function (a, b) {
    if (b.area !== a.area) return b.area - a.area;
    return b.strokes - a.strokes;
  });
  var out = [];
  for (var m = 0; m < Math.min(ranked.length, 4); m++) {
    var txt = agStr(blocks[ranked[m].idx] && (blocks[ranked[m].idx].text || blocks[ranked[m].idx].content)).replace(/\s+/g, " ").trim();
    if (txt) out.push(txt.slice(0, 260));
  }
  return out;
}

function agInspectNoteInk(n) {
  var sketchCount = 0;
  var rect = null;
  var drawingHashes = [];
  var hasTextComment = false;
  if (!n) return { sketchCount: 0, rect: null, drawingHashes: [], hasTextComment: false };
  try {
    var cs = n.comments || [];
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i];
      try {
        if (agStr(c && c.text).trim()) hasTextComment = true;
      } catch (eTxt) {}
      var dr = "";
      try { dr = String(c && c.drawing || ""); } catch (e1) {}
      var hasDr = Boolean(dr && dr !== "undefined" && dr !== "null");
      var hasPaint = false;
      if (!hasDr) {
        try {
          var cType = agStr(c && c.type);
          var cPaint = agStr(c && c.paint);
          if (cType === "PaintNote" && cPaint && cPaint !== "undefined" && cPaint !== "null") {
            hasPaint = true;
          }
        } catch (e1p) {}
      }
      if (!hasDr && !hasPaint) continue;
      sketchCount++;
      if (hasDr) drawingHashes.push(dr);
      if (!rect) {
        try {
          var rStr = String(c.rect || "");
          var rm = rStr.match(/\{\{\s*(-?[0-9.]+)\s*,\s*(-?[0-9.]+)\s*\}\s*,\s*\{\s*([0-9.]+)\s*,\s*([0-9.]+)\s*\}\s*\}/);
          if (rm) {
            rect = { x: Math.round(Number(rm[1])), y: Math.round(Number(rm[2])), w: Math.round(Number(rm[3])), h: Math.round(Number(rm[4])) };
          }
        } catch (e2) {}
      }
    }
  } catch (e) {}
  return { sketchCount: sketchCount, rect: rect, drawingHashes: drawingHashes, hasTextComment: hasTextComment };
}

function agNoteMatchesPage(n, page) {
  if (!n || page === null) return false;
  var sp = agRawPageInt(n.startPage);
  if (sp === null) return false;
  var ep = agRawPageInt(n.endPage);
  if (ep !== null && ep >= sp) return sp <= page && page <= ep;
  return sp === page;
}

function agNoteMatchesPageTarget(n, primaryPage, scanOpts, strictRawOnly) {
  if (!n) return false;
  var sp = agRawPageInt(n.startPage);
  if (sp === null) return false;
  var ep = agRawPageInt(n.endPage);
  var inRange = function (cand) {
    if (cand === null || cand === undefined) return false;
    if (ep !== null && ep >= sp) return sp <= cand && cand <= ep;
    return sp === cand;
  };
  var nMd5 = agStr(n.docMd5).trim();
  var opts = scanOpts || {};
  var rawPageNo = opts.rawPageNo != null ? agRawPageInt(opts.rawPageNo) : null;
  var displayPage = opts.displayPage != null ? agPlausiblePage(opts.displayPage) : null;
  var isDocRef = Boolean(opts.docRefMode);
  var isMapped = opts.docRefMapped !== false;
  var targetMd5 = agStr(opts.targetBookMd5).trim();
  var hostMd5 = agStr(opts.hostBookMd5).trim();

  // 规则 1：精准命中 MN5 文档引用虚拟页号 rawPageNo（不受 9999 上限限制，可跨宿主/子文档匹配）
  if (rawPageNo !== null && inRange(rawPageNo)) {
    if (!isDocRef || !targetMd5 || !nMd5 || nMd5 === targetMd5 || nMd5 === hostMd5 || rawPageNo > 9999 || (opts.physicalPageCount && rawPageNo > opts.physicalPageCount)) {
      return true;
    }
  }
  if (strictRawOnly) return false;

  // 规则 2：命中已解析物理页码（文档引用模式下约束 docMd5 防止宿主文档同页号串页）
  if (primaryPage !== null && inRange(primaryPage)) {
    if (!isDocRef) return true;
    if (!targetMd5 || !nMd5 || nMd5 === targetMd5) return true;
  }

  // 规则 3：未映射文档引用页兜底匹配逻辑视图页码（仅限宿主/目标文档）
  if (isDocRef && !isMapped && displayPage !== null && inRange(displayPage)) {
    if (!nMd5 || nMd5 === targetMd5 || nMd5 === hostMd5) return true;
  }

  return false;
}

function agScanInkNotes(topicId, page, focusNoteId, bookMd5, extraExcerptIds, scanOpts) {
  var db = Database.sharedInstance();
  var opts = (scanOpts && typeof scanOpts === "object") ? scanOpts : {};
  var matchOpts = {
    rawPageNo: opts.rawPageNo != null ? agRawPageInt(opts.rawPageNo) : null,
    displayPage: opts.displayPage != null ? agPlausiblePage(opts.displayPage) : null,
    targetBookMd5: agStr(bookMd5).trim(),
    hostBookMd5: agStr(opts.hostBookMd5).trim(),
    docRefMode: Boolean(opts.docRefMode),
    docRefMapped: opts.docRefMapped !== false,
    physicalPageCount: opts.physicalPageCount || null
  };
  var hasAnyPageKey = page !== null || matchOpts.rawPageNo !== null || matchOpts.displayPage !== null;
  var out = [];
  var seen = {};
  var sources = [];
  var inferredSubDoc = null;
  var mindmapIds = {};
  if (topicId) {
    try {
      var tNb = db.getNotebookById(topicId);
      if (tNb && tNb.notes) {
        var mmRaw = [];
        var mmSeen = {};
        agCollectRawNotes(tNb.notes || [], mmRaw, mmSeen, 0);
        for (var mi = 0; mi < mmRaw.length; mi++) {
          var mid = agStr(mmRaw[mi] && mmRaw[mi].noteId);
          if (mid) mindmapIds[mid] = true;
        }
      }
    } catch (eMm) {}
  }
  var pushIfInk = function (n, srcTag, extraFlag) {
    if (!n || out.length >= 20) return;
    var nid = agStr(n.noteId);
    if (!nid || seen[nid]) return;
    var info = agInspectNoteInk(n);
    if (info.sketchCount <= 0) return;
    var inMindmap = Boolean(mindmapIds[nid]);
    var hasTitle = Boolean(agStr(n.noteTitle).trim());
    var hasExcerpt = Boolean(agStr(n.excerptText).trim());
    var isPurePdfInk = !inMindmap && !hasTitle && !hasExcerpt && !info.hasTextComment;
    // 源头拦截幽灵卡：不在当前学习集脑图内、且带有标题/摘录/文字批注的孤儿卡或跨学习集卡，严禁混入手写扫描结果
    if (!inMindmap && !isPurePdfInk) return;
    seen[nid] = true;
    if (srcTag && sources.indexOf(srcTag) < 0) sources.push(srcTag);
    var rawSp = agRawPageInt(n.startPage);
    var itemObj = {
      noteId: nid,
      docMd5: agStr(n.docMd5).trim() || null,
      title: (agStr(n.noteTitle) || agStr(n.excerptText) || "(手写笔迹)").replace(/\s+/g, " ").slice(0, 60),
      excerpt: agStr(n.excerptText).replace(/\s+/g, " ").slice(0, 160),
      page: agPlausiblePage(rawSp),
      rawPage: rawSp,
      sketchCount: info.sketchCount,
      rect: info.rect,
      drawingHashes: info.drawingHashes,
      inMindmap: inMindmap,
      isHiddenContainer: isPurePdfInk
    };
    if (extraFlag && extraFlag.inferredFromRecentInk) {
      itemObj.inferredFromRecentInk = true;
    }
    out.push(itemObj);
  };

  if (focusNoteId) {
    try { pushIfInk(db.getNoteById(focusNoteId), "focusNote"); } catch (e0) {}
  }
  var bookFocusId = agStr(opts.bookFocusId).trim();
  if (bookFocusId && bookFocusId !== focusNoteId) {
    try { pushIfInk(db.getNoteById(bookFocusId), "bookFocus"); } catch (e0b) {}
  }

  var scannedNbs = {};
  var scanNb = function (nbId, srcTag, strictRawOnly) {
    var cleanNb = agStr(nbId).trim();
    if (!cleanNb || !hasAnyPageKey || scannedNbs[cleanNb]) return;
    scannedNbs[cleanNb] = true;
    try {
      var nb = db.getNotebookById(cleanNb);
      if (nb) {
        var rawNotes = [];
        var rawSeen = {};
        agCollectRawNotes(nb.notes || [], rawNotes, rawSeen, 0);
        for (var i = 0; i < rawNotes.length; i++) {
          var n = rawNotes[i];
          if (agNoteMatchesPageTarget(n, page, matchOpts, strictRawOnly)) {
            pushIfInk(n, srcTag);
          }
        }
      }
    } catch (eNb) {}
  };

  // 0) 原生 MN5 Sketch API 直查（getSketchNotesForDocumentMd5Page，覆盖目标真实页与宿主虚拟页）
  if (topicId && (typeof db.getSketchNotesForDocumentMd5Page === "function" || typeof db.getSketchNoteForDocumentMd5Page === "function")) {
    var sketchQueries = [];
    if (bookMd5 && page !== null) sketchQueries.push({ m: bookMd5, p: page, tag: "nativeSketch.target" });
    if (matchOpts.hostBookMd5 && matchOpts.rawPageNo !== null) sketchQueries.push({ m: matchOpts.hostBookMd5, p: matchOpts.rawPageNo, tag: "nativeSketch.hostRaw" });
    if (bookMd5 && matchOpts.rawPageNo !== null && matchOpts.rawPageNo !== page) sketchQueries.push({ m: bookMd5, p: matchOpts.rawPageNo, tag: "nativeSketch.targetRaw" });
    if (matchOpts.hostBookMd5 && matchOpts.displayPage !== null && matchOpts.displayPage !== matchOpts.rawPageNo) {
      sketchQueries.push({ m: matchOpts.hostBookMd5, p: matchOpts.displayPage, tag: "nativeSketch.hostDisplay" });
    }
    var seenSq = {};
    for (var sqi = 0; sqi < sketchQueries.length; sqi++) {
      var sq = sketchQueries[sqi];
      var sqKey = sq.m + "#" + sq.p;
      if (!sq.m || sq.p === null || seenSq[sqKey]) continue;
      seenSq[sqKey] = true;
      try {
        var sList = null;
        var nbKeys = [topicId];
        if (opts.docLayerId && opts.docLayerId !== topicId) nbKeys.push(opts.docLayerId);
        for (var nki = 0; nki < nbKeys.length; nki++) {
          var nk = nbKeys[nki];
          if (!nk) continue;
          var part = null;
          if (typeof db.getSketchNotesForDocumentMd5Page === "function") {
            part = db.getSketchNotesForDocumentMd5Page(nk, sq.m, sq.p);
          } else if (typeof db.getSketchNoteForDocumentMd5Page === "function") {
            var sOne = db.getSketchNoteForDocumentMd5Page(nk, sq.m, sq.p);
            part = (sOne && !agIsNull(sOne)) ? [sOne] : [];
          }
          if (part && part.length > 0) {
            if (!sList) sList = [];
            for (var pti = 0; pti < part.length; pti++) sList.push(part[pti]);
          }
        }
        if (sList && sList.length > 0) {
          for (var sli = 0; sli < sList.length; sli++) {
            pushIfInk(sList[sli], sq.tag);
          }
        }
      } catch (eSq) {}
    }
  }
  // 1) 扫描学习集脑图卡片
  if (topicId) scanNb(topicId, "topicNb", false);
  // 1b) 扫描当前文档图层笔记本（若与 topicId/bookMd5 不同）
  if (opts.docLayerId && opts.docLayerId !== topicId && opts.docLayerId !== bookMd5) {
    scanNb(opts.docLayerId, "docLayerNb", false);
  }
  // 2) 扫描当前 PDF 文档对应的隐藏文档笔记本（PDF 直接手写笔迹常存在此处）
  if (bookMd5 && bookMd5 !== topicId) scanNb(bookMd5, "docNb", false);
  // 3) 文档引用模式：若存在宿主文档（与解析出的子文档不同），额外扫描宿主隐藏笔记本以命中按虚拟页号存储的笔迹
  if (matchOpts.docRefMode && matchOpts.hostBookMd5 && matchOpts.hostBookMd5 !== bookMd5 && matchOpts.hostBookMd5 !== topicId) {
    scanNb(matchOpts.hostBookMd5, "hostDocNb", true);
  }
  // 4) 文档引用模式：扫描同学习集其他子文档隐藏笔记本（严格匹配 rawPageNo，避免跨文档同页号误召）
  if (matchOpts.docRefMode && matchOpts.rawPageNo !== null && Array.isArray(opts.studyDocMd5s)) {
    for (var sdi = 0; sdi < opts.studyDocMd5s.length; sdi++) {
      var sMd5 = agStr(opts.studyDocMd5s[sdi]).trim();
      if (!sMd5 || sMd5 === topicId || scannedNbs[sMd5]) continue;
      scanNb(sMd5, "subDocNb", true);
    }
  }
  // 5) 扫描来自 WebView /documents/{md5}/excerpts 或本地 Bridge 缓存的全部文档摘录/手写卡
  if (Array.isArray(extraExcerptIds) && extraExcerptIds.length > 0 && bookMd5) {
    AG.bridgeExcerpts[bookMd5] = extraExcerptIds;
    AG.bridgeExcerptsAt[bookMd5] = Date.now();
  }
  var exIdPool = [];
  var exSeen = {};
  var addExList = function (arr) {
    if (!Array.isArray(arr)) return;
    for (var k = 0; k < arr.length; k++) {
      var eid = agStr(arr[k]).trim();
      if (eid && !exSeen[eid]) {
        exSeen[eid] = true;
        exIdPool.push(eid);
      }
    }
  };
  if (Array.isArray(extraExcerptIds) && extraExcerptIds.length > 0) addExList(extraExcerptIds);
  else if (bookMd5 && Array.isArray(AG.bridgeExcerpts[bookMd5])) addExList(AG.bridgeExcerpts[bookMd5]);
  if (matchOpts.docRefMode && matchOpts.hostBookMd5 && matchOpts.hostBookMd5 !== bookMd5 && Array.isArray(AG.bridgeExcerpts[matchOpts.hostBookMd5])) {
    addExList(AG.bridgeExcerpts[matchOpts.hostBookMd5]);
  }
  var exTag = (Array.isArray(extraExcerptIds) && extraExcerptIds.length > 0) ? "excerptsApi" : "bridgeExcerpts";
  if (exIdPool.length > 0 && hasAnyPageKey) {
    for (var ei = 0; ei < exIdPool.length; ei++) {
      try {
        var en = db.getNoteById(exIdPool[ei]);
        if (en && agNoteMatchesPageTarget(en, page, matchOpts, false)) {
          pushIfInk(en, exTag);
        }
      } catch (eEx) {}
    }
  }

  // 6) 文档引用未映射页的近期落笔兜底：仅当确认处于未映射文档引用页且上述精确页码匹配为 0 时，
  //    在同学习集子文档隐藏笔记本中查找最近 180 秒内修改的纯 PDF 笔迹容器，反查子文档与相对页码
  if (matchOpts.docRefMode && !matchOpts.docRefMapped && out.length === 0 && Array.isArray(opts.studyDocMd5s)) {
    var nowSec = Math.floor(Date.now() / 1000);
    var recentWindowSec = 180;
    var bestRecentTs = 0;
    var bestRecentKey = "";
    var bestRecentDocMd5 = "";
    var bestRecentPage = null;
    var recentGroups = {};

    for (var ri = 0; ri < opts.studyDocMd5s.length; ri++) {
      var rMd5 = agStr(opts.studyDocMd5s[ri]).trim();
      if (!rMd5 || rMd5 === topicId) continue;
      try {
        var rNb = db.getNotebookById(rMd5);
        if (!rNb || !rNb.notes) continue;
        var rRaw = [];
        var rSeen = {};
        agCollectRawNotes(rNb.notes || [], rRaw, rSeen, 0);
        for (var rj = 0; rj < rRaw.length; rj++) {
          var rn = rRaw[rj];
          if (!rn) continue;
          var rnId = agStr(rn.noteId);
          if (!rnId || mindmapIds[rnId]) continue;
          var rnInfo = agInspectNoteInk(rn);
          if (rnInfo.sketchCount <= 0 || rnInfo.hasTextComment) continue;
          if (agStr(rn.noteTitle).trim() || agStr(rn.excerptText).trim()) continue;
          var rnMd5 = agStr(rn.docMd5).trim() || rMd5;
          var rnSp = agRawPageInt(rn.startPage);
          if (rnSp === null) continue;
          // 跳过宿主文档正常物理页范围内的旧笔迹，仅关注子文档或越界虚拟页号上的最新笔迹
          if (matchOpts.hostBookMd5 && rnMd5 === matchOpts.hostBookMd5 && matchOpts.physicalPageCount && rnSp <= matchOpts.physicalPageCount) {
            continue;
          }
          var modInfo = agSafeDateInfo(rn.modifiedDate);
          var crInfo = agSafeDateInfo(rn.createDate);
          var ts = modInfo.ts || crInfo.ts || 0;
          if (!ts || nowSec - ts > recentWindowSec || ts - nowSec > 120) continue;
          var gKey = rnMd5 + ":" + String(rnSp);
          if (!recentGroups[gKey]) recentGroups[gKey] = [];
          recentGroups[gKey].push(rn);
          if (ts > bestRecentTs) {
            bestRecentTs = ts;
            bestRecentKey = gKey;
            bestRecentDocMd5 = rnMd5;
            bestRecentPage = rnSp;
          }
        }
      } catch (eRec) {}
    }

    if (bestRecentKey && Array.isArray(recentGroups[bestRecentKey])) {
      var chosen = recentGroups[bestRecentKey];
      for (var ci = 0; ci < chosen.length; ci++) {
        pushIfInk(chosen[ci], "docRefRecentInk", { inferredFromRecentInk: true });
      }
      var validInfPage = agPlausiblePage(bestRecentPage);
      if (bestRecentDocMd5 && validInfPage !== null) {
        inferredSubDoc = { docMd5: bestRecentDocMd5, page: validInfPage };
      }
    }
  }

  return { notes: out, sources: sources, inferredSubDoc: inferredSubDoc };
}

function agScanExamPages(addon, params) {
  var ctx = agGetContext(addon, params);
  var topicId = agStr(params && params.topicId) || ctx.topicId || AG.topicId;
  var bookMd5 = agStr(params && params.bookMd5) || ctx.bookMd5;
  var extraExcerptIds = (params && Array.isArray(params.excerptNoteIds)) ? params.excerptNoteIds : null;
  var includeStrokes = Boolean(params && params.includeStrokes);
  var sp = agPlausiblePage(params && params.startPage != null ? params.startPage : ctx.page);
  var ep = agPlausiblePage(params && params.endPage != null ? params.endPage : sp);
  if (sp === null) {
    return { ok: false, error: "缺少有效起始页码", pages: [], totalInkNotes: 0 };
  }
  if (ep === null || ep < sp) ep = sp;
  if (ep - sp + 1 > 10) ep = sp + 9;

  var baseScanOpts = {
    rawPageNo: params && params.rawPageNo != null ? agRawPageInt(params.rawPageNo) : (ctx.rawPage != null ? ctx.rawPage : null),
    displayPage: ctx.displayPage != null ? ctx.displayPage : null,
    hostBookMd5: agStr(params && params.hostBookMd5) || ctx.hostBookMd5 || "",
    docLayerId: agStr(params && params.docLayerId) || "",
    bookFocusId: ctx.bookFocusId || "",
    docRefMode: Boolean((params && params.docRefMode) || ctx.docRefMode),
    docRefMapped: params && params.docRefMapped !== undefined ? Boolean(params.docRefMapped) : (ctx.docRefMapped !== false),
    studyDocMd5s: ctx.studyDocMd5s || null
  };

  var pages = [];
  var totalInkNotes = 0;
  for (var p = sp; p <= ep; p++) {
    var keepRaw = sp === ep || p === ctx.page;
    var pageScanOpts = keepRaw
      ? baseScanOpts
      : {
          rawPageNo: null,
          displayPage: null,
          hostBookMd5: baseScanOpts.hostBookMd5,
          docLayerId: baseScanOpts.docLayerId,
          docRefMode: baseScanOpts.docRefMode,
          docRefMapped: baseScanOpts.docRefMapped,
          studyDocMd5s: baseScanOpts.studyDocMd5s
        };
    var scan = agScanInkNotes(topicId, p, "", bookMd5, extraExcerptIds, pageScanOpts);
    var cleaned = [];
    var pageStrokes = [];
    for (var i = 0; i < scan.notes.length; i++) {
      var n = scan.notes[i];
      cleaned.push({
        noteId: n.noteId,
        docMd5: n.docMd5 || null,
        title: n.title,
        excerpt: n.excerpt,
        sketchCount: n.sketchCount,
        inMindmap: Boolean(n.inMindmap),
        isHiddenContainer: Boolean(n.isHiddenContainer)
      });
      // 仅收集纯 PDF 页面底层手写容器的笔画坐标，避免脑图卡片局部画布笔画污染整页 PDF 坐标
      if (includeStrokes && n.isHiddenContainer && Array.isArray(n.drawingHashes) && pageStrokes.length < 260) {
        for (var hi = 0; hi < n.drawingHashes.length && pageStrokes.length < 260; hi++) {
          var stList = agParseDrawingHashStrokes(n.drawingHashes[hi], 260 - pageStrokes.length);
          for (var si = 0; si < stList.length && pageStrokes.length < 260; si++) {
            pageStrokes.push(stList[si]);
          }
        }
      }
    }
    totalInkNotes += cleaned.length;
    var pgObj = {
      page: p,
      inkCount: cleaned.length,
      inkNotes: cleaned
    };
    if (includeStrokes) pgObj.strokes = pageStrokes;
    pages.push(pgObj);
  }
  return {
    ok: true,
    bookMd5: bookMd5 || null,
    topicId: topicId || null,
    startPage: sp,
    endPage: ep,
    docRefMode: baseScanOpts.docRefMode,
    docRefMapped: baseScanOpts.docRefMapped,
    totalInkNotes: totalInkNotes,
    pages: pages
  };
}

function agReadHandwritingAsync(addon, params, done) {
  var ctx = agGetContext(addon, params);
  var targetNoteId = agStr(params && params.noteId).trim();
  var targetPage = agPlausiblePage(params && params.page != null ? params.page : ctx.page);
  var includeImage = params && params.includeImage !== false;
  var scanOpts = {
    rawPageNo: params && params.rawPageNo != null ? agRawPageInt(params.rawPageNo) : (ctx.rawPage != null ? ctx.rawPage : null),
    displayPage: ctx.displayPage != null ? ctx.displayPage : null,
    hostBookMd5: agStr(params && params.hostBookMd5) || ctx.hostBookMd5 || "",
    docLayerId: agStr(params && params.docLayerId) || "",
    bookFocusId: ctx.bookFocusId || "",
    docRefMode: Boolean((params && params.docRefMode) || ctx.docRefMode),
    docRefMapped: params && params.docRefMapped !== undefined ? Boolean(params.docRefMapped) : (ctx.docRefMapped !== false),
    studyDocMd5s: ctx.studyDocMd5s || null
  };

  var continueWithInk = function (inkNotes) {
    if (inkNotes.length === 0) {
      // 文档引用未映射页兜底：直接截取阅读器当前页画面（含子文档原文与全部 Apple Pencil 手写笔迹）
      if (includeImage && scanOpts.docRefMode && !scanOpts.docRefMapped) {
        var snap = agRenderPageImage(addon, { page: targetPage, bookMd5: ctx.bookMd5, pageOnly: true });
        if (snap && snap.ok && snap.imageDataUrl) {
          done({
            ok: true,
            inkNotes: [],
            targetNoteId: null,
            imageDataUrl: snap.imageDataUrl,
            hasImage: true,
            page: targetPage,
            source: "docRef." + (snap.source || "readerSnapshot"),
            docRefFallback: true,
            docRefNote: ctx.docRefNote || "文档引用模式下已自动截取阅读器画面（含手写笔迹）"
          });
          return;
        }
      }
      done({
        ok: false,
        inkNotes: [],
        targetNoteId: null,
        imageDataUrl: null,
        hasImage: false,
        page: targetPage,
        source: "empty",
        docRefMode: scanOpts.docRefMode,
        docRefMapped: scanOpts.docRefMapped,
        docRefNote: ctx.docRefNote || undefined,
        error: scanOpts.docRefMode && !scanOpts.docRefMapped
          ? "文档引用页暂未定位到子文档笔迹节点，且阅读器画面截取不可用"
          : "当前页与焦点卡未检测到手写笔迹"
      });
      return;
    }

    // 原生解析 PKDrawing 笔画页面坐标框（无需 Bridge 也能得到精准 rect）
    var noteBoxesMap = {};
    var hasAnyBoxes = false;
    for (var ni = 0; ni < inkNotes.length; ni++) {
      var item = inkNotes[ni];
      var boxes = [];
      var hashes = item.drawingHashes || [];
      for (var hi = 0; hi < hashes.length; hi++) {
        var bList = agParseDrawingHashBoxes(hashes[hi]);
        for (var bi = 0; bi < bList.length; bi++) boxes.push(bList[bi]);
      }
      if (boxes.length > 0) {
        hasAnyBoxes = true;
        noteBoxesMap[item.noteId] = boxes;
        item.strokeCount = boxes.length;
        if (!item.rect) item.rect = agUnionBoxes(boxes);
      }
      delete item.drawingHashes;
    }

    var primary = inkNotes[0];
    var pgForQuery = primary.page != null ? primary.page : targetPage;

    var fetchImageAndFinish = function () {
      if (!includeImage) {
        done({
          ok: true,
          inkNotes: inkNotes,
          targetNoteId: primary.noteId,
          imageDataUrl: null,
          hasImage: false,
          page: pgForQuery,
          source: hasAnyBoxes ? "native.pkDrawing" : "native.sketchMeta"
        });
        return;
      }

      var finishWithFallback = function (img, src) {
        if (!img && scanOpts.docRefMode && !scanOpts.docRefMapped) {
          var snapFb = agRenderPageImage(addon, { page: targetPage, bookMd5: ctx.bookMd5, pageOnly: true });
          if (snapFb && snapFb.ok && snapFb.imageDataUrl) {
            img = snapFb.imageDataUrl;
            src = "docRef." + (snapFb.source || "readerSnapshot");
          }
        }
        if (!img && typeof renderPDFPageToDataURL === "function" && ctx.bookMd5 && pgForQuery !== null) {
          try {
            var pImg = agStr(renderPDFPageToDataURL(ctx.bookMd5, pgForQuery));
            if (pImg.indexOf("data:image/") === 0 && pImg.length <= 1600000) {
              img = pImg;
              src = "renderPDFPage";
            }
          } catch (eP) {}
        }
        done({
          ok: true,
          inkNotes: inkNotes,
          targetNoteId: primary.noteId,
          imageDataUrl: img || null,
          hasImage: Boolean(img),
          page: pgForQuery,
          source: src || (hasAnyBoxes ? "native.pkDrawing" : "native.sketchMeta")
        });
      };

      if (!agBridgeToken()) {
        finishWithFallback("", hasAnyBoxes ? "native.pkDrawing" : "native.sketchMeta");
        return;
      }

      agBridgeGetRawBase64("/notes/" + encodeURIComponent(primary.noteId) + "/content/sub-1-ink", function (ok1, img1) {
        if (ok1 && img1) {
          finishWithFallback(img1, "bridge.sub1Ink");
          return;
        }
        agBridgeGetRawBase64("/notes/" + encodeURIComponent(primary.noteId) + "/render?format=png&width=1200", function (ok2, img2) {
          if (ok2 && img2) {
            finishWithFallback(img2, "bridge.noteRender");
            return;
          }
          finishWithFallback("", hasAnyBoxes ? "native.pkDrawing" : "native.sketchMeta");
        });
      });
    };

    // 若拿到笔画页面坐标且本机 Bridge 可用，与当前页文字块做空间重叠匹配，直接定位圈画原文
    if (hasAnyBoxes && agBridgeToken() && ctx.bookMd5 && pgForQuery !== null && (!scanOpts.docRefMode || scanOpts.docRefMapped)) {
      var bPath =
        "/documents/" +
        encodeURIComponent(ctx.bookMd5) +
        "/pages?start=" +
        encodeURIComponent(pgForQuery) +
        "&end=" +
        encodeURIComponent(pgForQuery) +
        "&blocks=1";
      agBridgeGet(bPath, function (okB, objB) {
        if (okB && objB) {
          var pages = objB.pages || objB.items || [];
          var blocks = [];
          for (var pi = 0; pi < pages.length; pi++) {
            var pblks = pages[pi] && pages[pi].blocks;
            if (Array.isArray(pblks)) {
              for (var qi = 0; qi < pblks.length; qi++) blocks.push(pblks[qi]);
            }
          }
          if (blocks.length > 0) {
            for (var ii = 0; ii < inkNotes.length; ii++) {
              var bxs = noteBoxesMap[inkNotes[ii].noteId];
              if (bxs && bxs.length > 0) {
                var matched = agMatchBoxesToBlocks(bxs, blocks);
                if (matched.length > 0) inkNotes[ii].matchedTexts = matched;
              }
            }
          }
        }
        fetchImageAndFinish();
      });
      return;
    }

    fetchImageAndFinish();
  };

  if (targetNoteId) {
    var single = [];
    try {
      var n0 = Database.sharedInstance().getNoteById(targetNoteId);
      if (n0) {
        var info0 = agInspectNoteInk(n0);
        if (info0.sketchCount > 0) {
          single.push({
            noteId: agStr(n0.noteId) || targetNoteId,
            docMd5: agStr(n0.docMd5).trim() || null,
            title: (agStr(n0.noteTitle) || agStr(n0.excerptText) || "(手写笔迹)").replace(/\s+/g, " ").slice(0, 60),
            excerpt: agStr(n0.excerptText).replace(/\s+/g, " ").slice(0, 160),
            page: agPlausiblePage(n0.startPage),
            rawPage: agRawPageInt(n0.startPage),
            sketchCount: info0.sketchCount,
            rect: info0.rect,
            drawingHashes: info0.drawingHashes
          });
        }
      }
    } catch (e0) {}
    continueWithInk(single);
    return;
  }

  var extraExIds = (params && Array.isArray(params.excerptNoteIds)) ? params.excerptNoteIds : null;
  var initialInk = agScanInkNotes(ctx.topicId || AG.topicId, targetPage, ctx.focusNoteId, ctx.bookMd5, extraExIds, scanOpts).notes;
  if (initialInk.length === 0 && ctx.bookMd5 && agBridgeToken()) {
    agBridgeGet("/documents/" + encodeURIComponent(ctx.bookMd5) + "/excerpts", function (ok, obj) {
      if (ok && obj) {
        var items = Array.isArray(obj) ? obj : (obj.excerpts || obj.items || obj.notes || []);
        var ids = [];
        for (var i = 0; i < items.length; i++) {
          var it = items[i];
          var id = agStr(it && (it.noteid || it.noteId || it.id));
          if (id) ids.push(id);
        }
        AG.bridgeExcerpts[ctx.bookMd5] = ids;
        AG.bridgeExcerptsAt[ctx.bookMd5] = Date.now();
      }
      continueWithInk(agScanInkNotes(ctx.topicId || AG.topicId, targetPage, ctx.focusNoteId, ctx.bookMd5, null, scanOpts).notes);
    });
    return;
  }

  continueWithInk(initialInk);
}

function agInspectNoteMedia(n, db) {
  var out = {
    excerptPicHash: "",
    commentPicHashes: [],
    hasDrawing: false,
    hasCardImage: false
  };
  if (!n) return out;
  var seenHash = {};
  var pushCommentHash = function (raw) {
    var h = agStr(raw).trim();
    if (!h || h === "undefined" || h === "null" || seenHash[h]) return;
    seenHash[h] = true;
    out.commentPicHashes.push(h);
  };
  try {
    if (n.excerptPic && n.excerptPic.paint) {
      var ep = agStr(n.excerptPic.paint).trim();
      if (ep && ep !== "undefined" && ep !== "null") {
        out.excerptPicHash = ep;
        seenHash[ep] = true;
      }
    }
  } catch (ePic) {}
  try {
    var cs = n.comments || [];
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i];
      if (!c || typeof c !== "object") continue;
      try {
        var cPaint = agStr(c.paint).trim();
        if (cPaint && cPaint !== "undefined" && cPaint !== "null") {
          pushCommentHash(cPaint);
        }
      } catch (eCp) {}
      try {
        if (c.q_hpic && c.q_hpic.paint) {
          pushCommentHash(c.q_hpic.paint);
        }
      } catch (eQh) {}
      try {
        if (c.excerptPic && c.excerptPic.paint) {
          pushCommentHash(c.excerptPic.paint);
        }
      } catch (eCep) {}
      try {
        var cType = agStr(c.type);
        if (cType === "LinkNote") {
          var linkedId = agStr(c.noteid || c.noteId).trim();
          if (linkedId && db && typeof db.getNoteById === "function") {
            var ln = db.getNoteById(linkedId);
            if (ln && ln.excerptPic && ln.excerptPic.paint) {
              pushCommentHash(ln.excerptPic.paint);
            }
          }
        }
      } catch (eLn) {}
      try {
        var dr = agStr(c.drawing).trim();
        if (dr && dr !== "undefined" && dr !== "null") {
          out.hasDrawing = true;
        }
      } catch (eDr) {}
    }
  } catch (eCs) {}
  out.hasCardImage = Boolean(out.excerptPicHash || out.commentPicHashes.length > 0 || out.hasDrawing);
  return out;
}

function agReadNote(noteId, opts) {
  var db = Database.sharedInstance();
  var n = db.getNoteById(noteId);
  if (!n) return { ok: false, error: "未找到卡片 " + noteId };

  var media = agInspectNoteMedia(n, db);
  var hasExcerptPic = Boolean(media.hasCardImage);
  var cardImageDataUrls = [];
  var seenCardImgHash = {};
  if (hasExcerptPic && opts && opts.includeImage) {
    var allHashes = [];
    if (media.excerptPicHash) allHashes.push(media.excerptPicHash);
    for (var mi = 0; mi < media.commentPicHashes.length; mi++) {
      allHashes.push(media.commentPicHashes[mi]);
    }
    for (var ai = 0; ai < allHashes.length && cardImageDataUrls.length < 4; ai++) {
      var hKey = agStr(allHashes[ai]);
      if (!hKey || seenCardImgHash[hKey]) continue;
      seenCardImgHash[hKey] = true;
      var cand = agMediaHashToDataUrl(hKey);
      if (cand) cardImageDataUrls.push(cand);
    }
  }
  var excerptPicDataUrl = cardImageDataUrls.length > 0 ? cardImageDataUrls[0] : "";

  var title = agStr(n.noteTitle);
  var excerpt = agStr(n.excerptText);
  var comments = [];
  try {
    var cs = n.comments || [];
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i];
      var t = agStr(c && c.text);
      if (t) comments.push(t);
    }
  } catch (e) {}

  var hashtags = [];
  try {
    var hs = n.hashtags || [];
    for (var hi = 0; hi < hs.length; hi++) {
      var ht = agStr(hs[hi]).trim();
      if (ht) hashtags.push(ht);
    }
  } catch (e2) {}

  var colorIndex = null;
  try {
    if (n.colorIndex !== undefined && n.colorIndex !== null) colorIndex = Number(n.colorIndex);
  } catch (e3) {}

  var createInfo = { ts: null, iso: null };
  var modInfo = { ts: null, iso: null };
  try { createInfo = agSafeDateInfo(n.createDate); } catch (eCd) {}
  try { modInfo = agSafeDateInfo(n.modifiedDate); } catch (eMd) {}

  var result = {
    ok: true,
    noteId: agStr(n.noteId) || noteId,
    title: title,
    excerpt: excerpt,
    comments: comments,
    hashtags: hashtags,
    colorIndex: colorIndex,
    page: agPlausiblePage(n.startPage),
    hasExcerptPic: hasExcerptPic,
    createDate: createInfo.ts,
    createdAt: createInfo.iso,
    modifiedDate: modInfo.ts,
    modifiedAt: modInfo.iso
  };
  if (excerptPicDataUrl) result.excerptPicDataUrl = excerptPicDataUrl;
  if (cardImageDataUrls.length > 0) result.cardImageDataUrls = cardImageDataUrls;
  return result;
}

function agCollectNotes(list, out, parentId, depth) {
  if (!list || depth > 20) return;
  for (var i = 0; i < list.length; i++) {
    var n = list[i];
    if (!n) continue;
    var nid = agStr(n.noteId);
    if (!nid) continue;
    var title = agStr(n.noteTitle) || agStr(n.excerptText);
    if (!title) {
      try {
        var cs = n.comments || [];
        for (var j = 0; j < cs.length; j++) {
          var ct = agStr(cs[j] && cs[j].text);
          if (ct) { title = ct; break; }
        }
      } catch (e0) {}
    }
    out.push({
      noteId: nid,
      parentId: parentId,
      title: (title || "(无标题)").replace(/\s+/g, " ").slice(0, 80),
      page: agPlausiblePage(n.startPage),
      isReference: false
    });
    var ch = null;
    try { ch = n.childNotes; } catch (e1) { ch = null; }
    if (ch && ch.length) agCollectNotes(ch, out, nid, depth + 1);
  }
}

function agGetMindmapOutline(topicId, maxNodes) {
  var nb = Database.sharedInstance().getNotebookById(topicId);
  if (!nb) return { ok: false, error: "未找到学习集 " + topicId };
  var all = [];
  agCollectNotes(nb.notes || [], all, null, 0);
  var cap = Math.max(10, Math.min(Number(maxNodes || 80), 150));
  return {
    ok: true,
    topicId: topicId,
    totalNodes: all.length,
    returnedNodes: Math.min(all.length, cap),
    outline: all.slice(0, cap)
  };
}

function agCollectSnapshotNodes(list, out, parentId, depth, seen) {
  if (!list || depth > 20) return;
  for (var i = 0; i < list.length; i++) {
    var n = list[i];
    if (!n) continue;
    var nid = agStr(n.noteId);
    if (!nid || seen[nid]) continue;
    seen[nid] = true;

    var title = agStr(n.noteTitle).replace(/\s+/g, " ").trim().slice(0, 80);
    var excerpt = agStr(n.excerptText).replace(/\s+/g, " ").trim().slice(0, 380);
    var hasExcerptPic = false;
    try { hasExcerptPic = agInspectNoteMedia(n, Database.sharedInstance()).hasCardImage; } catch (ePic) {}

    var sketchCount = 0;
    try {
      var inkInfo = agInspectNoteInk(n);
      sketchCount = Number((inkInfo && inkInfo.sketchCount) || 0);
    } catch (eInk) {}

    var hashtags = [];
    var tagSeen = {};
    var commentParts = [];
    var commentCount = 0;
    try {
      var cs = n.comments || [];
      commentCount = cs.length || 0;
      for (var ci = 0; ci < cs.length; ci++) {
        var ct = agStr(cs[ci] && cs[ci].text);
        if (!ct) continue;
        if (hashtags.length < 6) {
          var matches = ct.match(/#[^\s#]+/g);
          if (matches) {
            for (var mi = 0; mi < matches.length && hashtags.length < 6; mi++) {
              var tg = matches[mi];
              if (!tagSeen[tg]) {
                tagSeen[tg] = true;
                hashtags.push(tg);
              }
            }
          }
        }
        if (commentParts.length < 2) {
          var cleaned = ct.replace(/#[^\s#]+/g, "").replace(/\s+/g, " ").trim();
          if (cleaned) commentParts.push(cleaned.slice(0, 140));
        }
      }
    } catch (eTag) {}
    var commentSnippet = commentParts.join(" / ").slice(0, 260);

    var colorIndex = null;
    try {
      if (n.colorIndex !== undefined && n.colorIndex !== null) colorIndex = Number(n.colorIndex);
    } catch (eCol) {}

    var ch = null;
    try { ch = n.childNotes; } catch (eCh) { ch = null; }
    var childCount = ch && ch.length ? ch.length : 0;
    var isImageOrInk = Boolean((hasExcerptPic || sketchCount > 0) && !excerpt && !commentSnippet);
    var createInfo = { ts: null, iso: null };
    var modInfo = { ts: null, iso: null };
    try { createInfo = agSafeDateInfo(n.createDate); } catch (eCd) {}
    try { modInfo = agSafeDateInfo(n.modifiedDate); } catch (eMd) {}

    out.push({
      noteId: nid,
      parentId: parentId,
      title: title,
      excerpt: excerpt,
      commentSnippet: commentSnippet,
      commentCount: commentCount,
      colorIndex: colorIndex,
      hashtags: hashtags,
      page: agPlausiblePage(n.startPage),
      childCount: childCount,
      hasExcerptPic: hasExcerptPic,
      sketchCount: sketchCount,
      isImageOrInk: isImageOrInk,
      createDate: createInfo.ts,
      createdAt: createInfo.iso,
      modifiedDate: modInfo.ts,
      modifiedAt: modInfo.iso
    });

    if (ch && ch.length) agCollectSnapshotNodes(ch, out, nid, depth + 1, seen);
  }
}

function agGetMindmapSnapshot(topicId, maxNodes, bookMd5) {
  var tid = agStr(topicId).trim() || AG.topicId;
  var nb = Database.sharedInstance().getNotebookById(tid);
  if (!nb) return { ok: false, error: "未找到学习集 " + tid };
  var all = [];
  var seen = {};
  agCollectSnapshotNodes(nb.notes || [], all, null, 0, seen);
  var cap = Math.max(20, Math.min(Number(maxNodes || 400), 400));
  var nodes = all.slice(0, cap);
  var imageOrInkCount = 0;
  var pageCounts = {};
  var distinctPages = [];
  for (var i = 0; i < nodes.length; i++) {
    if (nodes[i].isImageOrInk) imageOrInkCount++;
    var pg = nodes[i].page;
    if (pg && pg >= 1 && pg <= 9999) {
      if (!pageCounts[pg]) distinctPages.push(pg);
      pageCounts[pg] = (pageCounts[pg] || 0) + 1;
    }
  }
  var pageAnchors = [];
  var md5 = agStr(bookMd5).trim() || AG.bookMd5;
  if (distinctPages.length >= 1 && distinctPages.length <= 8 && md5 && typeof fetchPageContent === "function") {
    distinctPages.sort(function (a, b) { return a - b; });
    var totalAnchorChars = 0;
    for (var pi = 0; pi < distinctPages.length; pi++) {
      if (totalAnchorChars >= 1400) break;
      var pNum = distinctPages[pi];
      var rawText = "";
      try {
        var pRes = fetchPageContent(md5, pNum);
        if (typeof pRes === "string") {
          rawText = pRes;
        } else if (pRes && typeof pRes === "object") {
          rawText = agStr(pRes.text || pRes.content || "");
        }
      } catch (ePg) {}
      var compact = agStr(rawText).replace(/\s+/g, " ").trim();
      if (compact.length >= 8) {
        var remain = 1400 - totalAnchorChars;
        var piece = compact.slice(0, Math.min(180, remain));
        totalAnchorChars += piece.length;
        pageAnchors.push({
          page: pNum,
          cardCount: pageCounts[pNum] || 0,
          snippet: piece
        });
      }
    }
  }
  return {
    ok: true,
    topicId: tid,
    topicTitle: agStr(nb.title) || "(未命名学习集)",
    totalNodes: all.length,
    returnedNodes: nodes.length,
    truncated: all.length > cap,
    imageOrInkCount: imageOrInkCount,
    nodes: nodes,
    pageAnchors: pageAnchors
  };
}

function agBatchReadNotes(req) {
  var rawIds = Array.isArray(req && req.noteIds) ? req.noteIds : [];
  if (rawIds.length === 0) return { ok: false, count: 0, notes: [], error: "缺少待读取卡片 ID 列表" };
  var db = Database.sharedInstance();
  var topicId = agStr(req && req.topicId).trim() || AG.topicId;
  var seen = {};
  var out = [];
  for (var i = 0; i < rawIds.length && out.length < 25; i++) {
    var nid = agStr(rawIds[i]).trim();
    if (!nid || seen[nid]) continue;
    seen[nid] = true;
    var n = db.getNoteById(nid);
    if (!n) continue;
    if (topicId && agCheckSameTopic(n, topicId)) continue;
    var comments = [];
    var hashtags = [];
    var tagSeen = {};
    try {
      var cs = n.comments || [];
      for (var ci = 0; ci < cs.length; ci++) {
        var ct = agStr(cs[ci] && cs[ci].text).trim();
        if (!ct) continue;
        if (comments.length < 4) comments.push(ct.slice(0, 240));
        if (hashtags.length < 6) {
          var ms = ct.match(/#[^\s#]+/g);
          if (ms) {
            for (var mi = 0; mi < ms.length && hashtags.length < 6; mi++) {
              if (!tagSeen[ms[mi]]) {
                tagSeen[ms[mi]] = true;
                hashtags.push(ms[mi]);
              }
            }
          }
        }
      }
    } catch (eC) {}
    var colorIndex = null;
    try {
      if (n.colorIndex !== undefined && n.colorIndex !== null) colorIndex = Number(n.colorIndex);
    } catch (eCol) {}
    var createInfo = { ts: null, iso: null };
    var modInfo = { ts: null, iso: null };
    try { createInfo = agSafeDateInfo(n.createDate); } catch (eCd) {}
    try { modInfo = agSafeDateInfo(n.modifiedDate); } catch (eMd) {}
    var hasExcerptPic = false;
    try { hasExcerptPic = agInspectNoteMedia(n, db).hasCardImage; } catch (ePic) {}
    out.push({
      noteId: agStr(n.noteId) || nid,
      title: agStr(n.noteTitle).replace(/\s+/g, " ").trim().slice(0, 120),
      excerpt: agStr(n.excerptText).replace(/\s+/g, " ").trim().slice(0, 500),
      comments: comments,
      hashtags: hashtags,
      page: agPlausiblePage(n.startPage),
      hasExcerptPic: hasExcerptPic,
      colorIndex: colorIndex,
      createDate: createInfo.ts,
      createdAt: createInfo.iso,
      modifiedDate: modInfo.ts,
      modifiedAt: modInfo.iso
    });
  }
  return { ok: out.length > 0, count: out.length, notes: out };
}

function agListNotebooks() {
  var db = Database.sharedInstance();
  var out = [];
  try {
    var nbs = db.allNotebooks() || [];
    for (var i = 0; i < nbs.length; i++) {
      var nb = nbs[i];
      if (!nb) continue;
      var tid = agStr(nb.topicId || nb.notebookId);
      if (!tid) continue;
      var cnt = 0;
      try { cnt = (nb.notes || []).length; } catch (e0) {}
      var nbType = null;
      try { if (nb.type !== undefined && nb.type !== null) nbType = Number(nb.type); } catch (e1) {}
      out.push({
        topicId: tid,
        title: agStr(nb.title) || "(未命名学习集)",
        rootNoteCount: cnt,
        isCardDeck: nbType === 3
      });
    }
    out.sort(function (a, b) { return (b.rootNoteCount || 0) - (a.rootNoteCount || 0); });
  } catch (e) {
    return { ok: false, error: String(e), notebooks: [] };
  }
  var totalCount = out.length;
  var sliced = out.slice(0, 25);
  return {
    ok: true,
    count: sliced.length,
    totalCount: totalCount,
    truncated: totalCount > sliced.length,
    notebooks: sliced
  };
}

function agGetReviewCards(params) {
  var db = Database.sharedInstance();
  var targetTopic = agStr(params && (params.deckId || params.topicId)) || AG.topicId;
  var tagFilter = agStr(params && params.hashtag).trim().toLowerCase();
  if (tagFilter && tagFilter.charAt(0) !== "#") tagFilter = "#" + tagFilter;
  var colorFilter = agParseColorIndex(params && params.colorIndex);
  var pageFilter = agPlausiblePage(params && params.page);
  var limit = Math.max(1, Math.min(Number((params && params.limit) || 20), 60));

  if (!targetTopic) {
    return { ok: false, error: "当前未打开学习集且未指定卡组 ID", cards: [] };
  }
  var nb = db.getNotebookById(targetTopic);
  if (!nb) {
    return { ok: false, error: "未找到学习集或卡组: " + targetTopic, cards: [] };
  }

  var rawNotes = [];
  var seen = {};
  agCollectRawNotes(nb.notes || [], rawNotes, seen, 0);
  var cards = [];

  for (var i = 0; i < rawNotes.length; i++) {
    var n = rawNotes[i];
    if (!n) continue;
    var nid = agStr(n.noteId);
    if (!nid) continue;
    var pg = agPlausiblePage(n.startPage);
    if (pageFilter !== null && pg !== pageFilter) continue;

    var ci = null;
    try { if (n.colorIndex !== undefined && n.colorIndex !== null) ci = Number(n.colorIndex); } catch (e1) {}
    if (colorFilter !== null && ci !== colorFilter) continue;

    var tags = [];
    try {
      var hs = n.hashtags || [];
      for (var hi = 0; hi < hs.length; hi++) {
        var ht = agStr(hs[hi]).trim();
        if (ht) tags.push(ht);
      }
    } catch (e2) {}
    if (tagFilter) {
      var tagOk = false;
      for (var ti = 0; ti < tags.length; ti++) {
        if (tags[ti].toLowerCase().indexOf(tagFilter) >= 0) { tagOk = true; break; }
      }
      if (!tagOk) continue;
    }

    var title = agStr(n.noteTitle).trim();
    var excerpt = agStr(n.excerptText).trim();
    var comments = [];
    try {
      var cs = n.comments || [];
      for (var ci2 = 0; ci2 < cs.length; ci2++) {
        var ct = agStr(cs[ci2] && cs[ci2].text).trim();
        if (ct) comments.push(ct.slice(0, 600));
      }
    } catch (e3) {}

    if (!title && !excerpt && comments.length === 0) continue;
    cards.push({
      noteId: nid,
      topicId: targetTopic,
      topicTitle: agStr(nb.title),
      title: (title || excerpt || comments[0] || "(无标题)").replace(/\s+/g, " ").slice(0, 100),
      excerpt: excerpt.slice(0, 500),
      comments: comments.slice(0, 4),
      hashtags: tags.slice(0, 8),
      colorIndex: ci,
      page: pg
    });
    if (cards.length >= limit * 3) break;
  }

  return {
    ok: true,
    topicId: targetTopic,
    topicTitle: agStr(nb.title),
    scannedNotes: rawNotes.length,
    cards: cards
  };
}

function agCollectRawNotes(list, out, seen, depth) {
  if (!list || depth > 20) return;
  for (var i = 0; i < list.length; i++) {
    var n = list[i];
    if (!n) continue;
    var nid = agStr(n.noteId);
    if (!nid || seen[nid]) continue;
    seen[nid] = true;
    out.push(n);
    var ch = null;
    try { ch = n.childNotes; } catch (e1) { ch = null; }
    if (ch && ch.length) agCollectRawNotes(ch, out, seen, depth + 1);
  }
}

function agSearchNotes(params) {
  var db = Database.sharedInstance();
  var query = agStr(params && params.query).trim().toLowerCase();
  var scope = agStr(params && params.scope) === "all" ? "all" : "current";
  var topicId = agStr(params && params.topicId) || AG.topicId;
  var colorFilter = agParseColorIndex(params && params.colorIndex);
  var tagFilter = agStr(params && params.hashtag).trim().toLowerCase();
  if (tagFilter && tagFilter.charAt(0) !== "#") tagFilter = "#" + tagFilter;
  var limit = Math.max(1, Math.min(Number((params && params.limit) || 15), 40));

  var tokens = query ? query.split(/\s+/).filter(Boolean) : [];
  var notebooks = [];
  if (scope === "all") {
    try { notebooks = db.allNotebooks() || []; } catch (e0) { notebooks = []; }
  } else {
    if (!topicId) return { ok: false, error: "当前未打开学习集，无法检索" };
    var curNb = db.getNotebookById(topicId);
    if (curNb) notebooks = [curNb];
  }

  var hits = [];
  var scanned = 0;

  for (var bi = 0; bi < notebooks.length; bi++) {
    var nb = notebooks[bi];
    if (!nb) continue;
    var nbId = agStr(nb.topicId || nb.notebookId);
    var nbTitle = agStr(nb.title);
    var rawNotes = [];
    var seen = {};
    agCollectRawNotes(nb.notes || [], rawNotes, seen, 0);

    for (var ni = 0; ni < rawNotes.length; ni++) {
      var n = rawNotes[ni];
      scanned++;
      var ci = null;
      try { if (n.colorIndex !== undefined && n.colorIndex !== null) ci = Number(n.colorIndex); } catch (e1) {}
      if (colorFilter !== null && ci !== colorFilter) continue;

      var tags = [];
      try {
        var hs = n.hashtags || [];
        for (var hi = 0; hi < hs.length; hi++) {
          var ht = agStr(hs[hi]).trim();
          if (ht) tags.push(ht);
        }
      } catch (e2) {}

      if (tagFilter) {
        var tagOk = false;
        for (var ti = 0; ti < tags.length; ti++) {
          if (tags[ti].toLowerCase().indexOf(tagFilter) >= 0) { tagOk = true; break; }
        }
        if (!tagOk) continue;
      }

      var title = agStr(n.noteTitle);
      var excerpt = agStr(n.excerptText);
      var commentTexts = [];
      try {
        var cs = n.comments || [];
        for (var k = 0; k < cs.length; k++) {
          var ct = agStr(cs[k] && cs[k].text).trim();
          if (ct) commentTexts.push(ct);
        }
      } catch (e3) {}
      var commentJoined = commentTexts.join(" ");

      var score = 0;
      if (tokens.length === 0) {
        score = 1;
      } else {
        var titleL = title.toLowerCase();
        var excerptL = excerpt.toLowerCase();
        var commentL = commentJoined.toLowerCase();
        var tagsL = tags.join(" ").toLowerCase();
        var matchedTokens = 0;
        for (var tk = 0; tk < tokens.length; tk++) {
          var w = tokens[tk];
          var hitW = false;
          if (titleL.indexOf(w) >= 0) { score += 5; hitW = true; }
          if (tagsL.indexOf(w) >= 0) { score += 4; hitW = true; }
          if (excerptL.indexOf(w) >= 0) { score += 3; hitW = true; }
          if (commentL.indexOf(w) >= 0) { score += 2; hitW = true; }
          if (hitW) matchedTokens++;
        }
        if (matchedTokens === 0) continue;
        if (matchedTokens === tokens.length && tokens.length > 1) score += 6;
      }

      var snippet = (excerpt || commentJoined || title).replace(/\s+/g, " ").slice(0, 140);
      hits.push({
        score: score,
        noteId: agStr(n.noteId),
        topicId: nbId,
        topicTitle: nbTitle,
        title: (title || "(无标题)").slice(0, 80),
        snippet: snippet,
        page: agPlausiblePage(n.startPage),
        colorIndex: ci,
        hashtags: tags.slice(0, 5)
      });
    }
  }

  hits.sort(function (a, b) {
    return b.score - a.score;
  });

  return {
    ok: true,
    scope: scope,
    query: query,
    scannedNotes: scanned,
    totalMatches: hits.length,
    results: hits.slice(0, limit)
  };
}

function agReadPageAsync(bookMd5, page, topicId, done, extraOpts) {
  var hostBookMd5 = extraOpts && extraOpts.hostBookMd5 ? agStr(extraOpts.hostBookMd5).trim() : "";
  var rawPageOpt = extraOpts && extraOpts.rawPage != null ? agRawPageInt(extraOpts.rawPage) : null;
  var validPage = agPlausiblePage(page);
  var tryHostBridgeFallback = function (onFail) {
    if (!hostBookMd5 || rawPageOpt === null) {
      onFail();
      return;
    }
    var hPath =
      "/documents/" +
      encodeURIComponent(hostBookMd5) +
      "/pages?start=" +
      encodeURIComponent(rawPageOpt) +
      "&end=" +
      encodeURIComponent(rawPageOpt) +
      "&blocks=1";
    agBridgeGet(hPath, function (okH, objH) {
      if (okH && objH) {
        var pagesH = objH.pages || objH.items || [];
        var p0H = pagesH[0] || {};
        var blocksH = p0H.blocks || [];
        var partsH = [];
        for (var hi = 0; hi < blocksH.length; hi++) {
          var btH = agStr(blocksH[hi] && (blocksH[hi].text || blocksH[hi].content)).trim();
          if (btH) partsH.push(btH);
        }
        var joinedH = partsH.length ? partsH.join("\n") : agStr(p0H.text).trim();
        if (joinedH) {
          done({ ok: true, page: validPage || rawPageOpt, blockCount: blocksH.length, text: joinedH.slice(0, 6000), source: "bridge.docRefSurface" });
          return;
        }
      }
      onFail();
    });
  };
  if (validPage === null) {
    tryHostBridgeFallback(function () {
      done({ ok: false, error: "页码异常（" + page + "）" });
    });
    return;
  }

  if (bookMd5) {
    var metaRp = agGetDocMeta(bookMd5, validPage > 100);
    var maxPc = metaRp.physicalPageCount || metaRp.pageCount;
    if (maxPc && validPage > maxPc) {
      tryHostBridgeFallback(function () {
        done({
          ok: false,
          page: validPage,
          pageCount: maxPc,
          outOfRange: true,
          error: "页码 P" + validPage + " 超出当前物理 PDF 总页数（共 " + maxPc + " 页），可能处于文档引用（逻辑拼接 PDF）未映射页，建议改用阅读器画面看图识别。"
        });
      });
      return;
    }
  }

  var nativeText = "";
  try {
    if (typeof fetchPageContent === "function" && bookMd5) {
      var res = fetchPageContent(bookMd5, validPage);
      if (typeof res === "string") {
        nativeText = res.trim();
      } else if (res && typeof res === "object") {
        nativeText = agStr(res.text || res.content || "");
      }
    }
  } catch (e) {}

  if (nativeText.length >= 20) {
    done({ ok: true, page: validPage, blockCount: 1, text: nativeText.slice(0, 6000), source: "native.fetchPageContent" });
    return;
  }

  var path =
    "/documents/" +
    encodeURIComponent(bookMd5) +
    "/pages?start=" +
    encodeURIComponent(validPage) +
    "&end=" +
    encodeURIComponent(validPage) +
    "&blocks=1";

  agBridgeGet(path, function (ok, obj) {
    if (ok && obj) {
      var pages = obj.pages || obj.items || [];
      var p0 = pages[0] || {};
      var blocks = p0.blocks || [];
      var parts = [];
      for (var i = 0; i < blocks.length; i++) {
        var bt = agStr(blocks[i] && (blocks[i].text || blocks[i].content)).trim();
        if (bt) parts.push(bt);
      }
      var joined = parts.length ? parts.join("\n") : agStr(p0.text).trim();
      if (joined) {
        done({ ok: true, page: validPage, blockCount: blocks.length, text: joined.slice(0, 6000), source: "bridge.ocr" });
        return;
      }
    }

    var fallbackLines = [];
    try {
      var activeTopic = topicId || AG.topicId;
      if (activeTopic) {
        var nb = Database.sharedInstance().getNotebookById(activeTopic);
        var all = [];
        if (nb) agCollectNotes(nb.notes || [], all, null, 0);
        for (var k = 0; k < all.length; k++) {
          if (all[k].page === validPage) {
            fallbackLines.push("- " + all[k].title);
          }
        }
      }
    } catch (e2) {}

    var fallbackText = nativeText
      ? nativeText
      : fallbackLines.length
      ? "(未读到 PDF 文本层，以下为本页已有摘录卡)\n" + fallbackLines.join("\n")
      : "(本页无可读文本层；若为扫描版 PDF，请先选中卡片或开启本地 OCR 通道)";
    done({ ok: true, page: validPage, blockCount: fallbackLines.length, text: fallbackText.slice(0, 6000), source: "fallback" });
  });
}

// ---------- 免 Max 原生写入（Database + UndoManager + 安全延迟刷新 + 学习集隔离 + Rewind 快照）----------

// 安全延迟刷新：彻底隔离第三方插件（如 MNUtils mnutils.js:2450 targetView）在 refreshAfterDBChanged 通知里抛出的异常
function agSafeRefreshDB(topicId) {
  var tk = agStr(topicId).trim();
  if (!tk) return;
  var doRefresh = function () {
    try {
      var app = Application.sharedInstance();
      if (app && typeof app.refreshAfterDBChanged === "function") {
        app.refreshAfterDBChanged(tk);
      }
    } catch (eRef) {}
  };
  try {
    if (typeof NSTimer !== "undefined" && typeof NSTimer.scheduledTimerWithTimeInterval === "function") {
      NSTimer.scheduledTimerWithTimeInterval(0.05, false, function () {
        doRefresh();
      });
      return;
    }
  } catch (eTimer) {}
  doRefresh();
}

// 学习集隔离校验：若调用方提供了当前学习集 ID，则禁止跨学习集修改/删除卡片
function agCheckSameTopic(note, requiredTopicId) {
  var reqTopic = agStr(requiredTopicId).trim();
  if (!reqTopic || !note) return null;
  var noteTopic = agStr(note.notebookId).trim() || agStr(note.topicId).trim();
  if (noteTopic && noteTopic !== reqTopic) {
    return "学习集隔离拦截：目标卡片属于其他学习集，已拒绝跨学习集写入";
  }
  return null;
}

// 批注快照：仅纯文本批注可在撤销时无损重建；图片/手写/链接等非文本批注必须标记不可恢复
function agSnapshotComments(note) {
  var out = [];
  try {
    var cs = note && note.comments;
    if (!Array.isArray(cs)) return out;
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i];
      if (typeof c === "string") c = { type: "", text: c };
      var type = agStr(c && c.type);
      var text = typeof (c && c.text) === "string" ? c.text : "";
      var drawing = "";
      try { drawing = String((c && c.drawing) || ""); } catch (eD) {}
      var paint = "";
      try { paint = agStr(c && c.paint); } catch (eP) {}
      var hasDrawing = Boolean(drawing && drawing !== "undefined" && drawing !== "null");
      var hasPaint = Boolean(type === "PaintNote" && paint && paint !== "undefined" && paint !== "null");
      var restorable =
        !hasDrawing &&
        !hasPaint &&
        type !== "LinkNote" &&
        !(type === "HtmlNote" && !text.trim()) &&
        (!type || type === "TextNote") &&
        typeof (c && c.text) === "string";
      out.push({ index: i, type: type, text: text, restorable: restorable });
    }
  } catch (e) {}
  return out;
}

function agAppendCommentText(note, text) {
  if (!note || typeof text !== "string") return false;
  try {
    if (typeof note.appendMarkdownComment === "function") {
      note.appendMarkdownComment(text);
      return true;
    }
    if (typeof note.appendTextComment === "function") {
      note.appendTextComment(text);
      return true;
    }
  } catch (e) {
    try {
      if (typeof note.appendTextComment === "function") {
        note.appendTextComment(text);
        return true;
      }
    } catch (e2) {}
  }
  return false;
}

function agAppendComment(req) {
  var noteId = agStr(req.noteId).trim();
  var text = agStr(req.text);
  if (!noteId || !text.trim()) {
    return { ok: false, error: "缺少卡片 ID 或批注内容" };
  }
  var db = Database.sharedInstance();
  var n = db.getNoteById(noteId);
  if (!n) return { ok: false, error: "未找到卡片: " + noteId };

  var topicErr = agCheckSameTopic(n, req.topicId);
  if (topicErr) return { ok: false, error: topicErr };

  var topic = agStr(req.topicId) || agStr(n.notebookId) || agStr(n.topicId);
  var before = 0;
  try { before = Array.isArray(n.comments) ? n.comments.length : 0; } catch (e0) {}

  try {
    UndoManager.sharedInstance().undoGrouping("MN Agent 批注", topic, function () {
      if (typeof n.appendMarkdownComment === "function") {
        n.appendMarkdownComment(text);
      } else {
        n.appendTextComment(text);
      }
    });
  } catch (e) {
    return { ok: false, error: "原生写入异常: " + String(e) };
  }
  agSafeRefreshDB(topic);

  var after = before;
  try {
    var n2 = db.getNoteById(noteId);
    after = n2 && Array.isArray(n2.comments) ? n2.comments.length : before;
  } catch (e2) {}

  return {
    ok: true,
    targetId: noteId,
    before: before,
    after: after,
    method: "native.appendMarkdownComment",
    rewindOp: { kind: "trim_comments", noteId: noteId, topicId: topic, beforeCount: before }
  };
}

// 解析真实可用的当前学习集 ID：优先校验调用方传入的 topicId，其次回退到当前活跃 study controller / AG.topicId
function agResolveActiveTopicId(db, reqTopicId) {
  var candidates = [];
  var pushCand = function (raw) {
    var s = agStr(raw).trim();
    if (!s) return;
    for (var i = 0; i < candidates.length; i++) {
      if (candidates[i] === s) return;
    }
    candidates.push(s);
  };
  pushCand(reqTopicId);
  try {
    var study = agGetStudy(AG.addon);
    if (study && study.notebookController && study.notebookController.notebookId) {
      pushCand(study.notebookController.notebookId);
    }
  } catch (eSt) {}
  pushCand(AG.topicId);

  if (candidates.length === 0) return "";
  if (db && typeof db.getNotebookById === "function") {
    for (var ci = 0; ci < candidates.length; ci++) {
      try {
        if (db.getNotebookById(candidates[ci])) {
          return candidates[ci];
        }
      } catch (eNb) {}
    }
  }
  return candidates[0];
}

// 建卡后回读落库校验：确认新建卡片真实存在于 Database 且归属目标学习集（杜绝假成功）
function agVerifyCreatedNote(db, noteId, expectedTopicId) {
  var nid = agStr(noteId).trim();
  if (!nid || nid === "null" || nid === "undefined") {
    return { ok: false, error: "卡片 ID 为空" };
  }
  if (!db || typeof db.getNoteById !== "function") {
    return { ok: true, noteId: nid };
  }
  try {
    var fetched = db.getNoteById(nid);
    if (!fetched) {
      return { ok: false, error: "DB回读未找到新建卡片(" + nid.slice(0, 12) + ")" };
    }
    var fetchedId = agStr(fetched.noteId).trim();
    if (!fetchedId) {
      return { ok: false, error: "DB回读卡片缺少有效 noteId" };
    }
    var reqTopic = agStr(expectedTopicId).trim();
    var fetchedTopic = agStr(fetched.notebookId).trim() || agStr(fetched.topicId).trim();
    if (reqTopic && fetchedTopic && fetchedTopic !== reqTopic) {
      return { ok: false, error: "新建卡片归属学习集不匹配(" + fetchedTopic.slice(0, 8) + "!=" + reqTopic.slice(0, 8) + ")" };
    }
    return { ok: true, noteId: fetchedId, note: fetched };
  } catch (eVer) {
    return { ok: false, error: "DB回读校验异常(" + String(eVer) + ")" };
  }
}

// 安全建卡辅助：优先按文档页锚定，失败或回读未落库时自动降级到学习集纯卡片，并返回可诊断错误
function agCreateNoteSafe(db, title, topicId, bookMd5, page) {
  var attempts = [];
  var note = null;
  var method = "";
  var tryCall = function (label, fn) {
    if (note && agStr(note.noteId)) return;
    try {
      var res = fn();
      var cid = res ? agStr(res.noteId).trim() : "";
      if (res && cid) {
        var ver = agVerifyCreatedNote(db, cid, topicId);
        if (ver.ok) {
          note = res;
          method = label;
        } else {
          attempts.push(label + ":unverified(" + ver.error + ")");
        }
      } else {
        attempts.push(label + ":" + (res ? "emptyNoteId" : "null"));
      }
    } catch (err) {
      attempts.push(label + ":err(" + String(err) + ")");
    }
  };

  if (bookMd5 && page !== null) {
    if (typeof db.createNoteWithTitleTopicidBookmd5Page === "function") {
      tryCall("bookPage", function () {
        return db.createNoteWithTitleTopicidBookmd5Page(title, topicId, bookMd5, page);
      });
    } else {
      attempts.push("bookPage:missing");
    }
  }

  if (!note) {
    if (typeof db.createNoteWithTitleTopicid === "function") {
      tryCall("topicOnly", function () {
        return db.createNoteWithTitleTopicid(title, topicId);
      });
    } else {
      attempts.push("topicOnly:missing");
    }
  }

  if (note && agStr(note.noteId).trim()) {
    return { note: note, noteId: agStr(note.noteId).trim(), method: method, error: "" };
  }

  var nbExists = "unknown";
  try {
    if (typeof db.getNotebookById === "function") {
      nbExists = db.getNotebookById(topicId) ? "yes" : "no";
    }
  } catch (eNb) {
    nbExists = "err";
  }
  return {
    note: null,
    noteId: "",
    method: "",
    error: "原生建卡未落库（nb=" + nbExists + ", tries=" + (attempts.length ? attempts.join("|") : "none") + "）"
  };
}

function agCreateCard(req) {
  var db = Database.sharedInstance();
  var title = agStr(req.title).trim();
  var comment = agStr(req.comment);
  var topicId = agResolveActiveTopicId(db, req.topicId);
  var bookMd5 = agStr(req.bookMd5).trim();
  var page = agPlausiblePage(req.page);
  var parentNoteId = agStr(req.parentNoteId).trim();
  var childNoteIds = Array.isArray(req.childNoteIds) ? req.childNoteIds.slice(0, 30) : [];
  var colorIndex = agParseColorIndex(req.colorIndex);

  if (!title || !topicId) {
    return { ok: false, verified: false, error: "缺少卡片标题或有效学习集 ID" };
  }

  var note = null;
  var createErr = "";
  var createMethod = "native.createNote";
  var callbackRan = false;
  var attachedChildIds = [];
  var childSnapshots = [];

  var runCreate = function () {
    callbackRan = true;
    var createdRes = agCreateNoteSafe(db, title, topicId, bookMd5, page);
    note = createdRes.note;
    if (createdRes.method) createMethod = "native.createNote." + createdRes.method;
    if (!note) {
      createErr = createdRes.error || "原生建卡返回空节点";
      return;
    }
    if (colorIndex !== null) {
      try { note.colorIndex = colorIndex; } catch (eCol) {}
    }
    if (comment.trim()) {
      try {
        if (typeof note.appendMarkdownComment === "function") {
          note.appendMarkdownComment(comment);
        } else {
          note.appendTextComment(comment);
        }
      } catch (eCmt) {
        try { note.appendTextComment(comment); } catch (eCmt2) {}
      }
    }
    if (parentNoteId) {
      try {
        var parent = db.getNoteById(parentNoteId);
        if (parent && !agCheckSameTopic(parent, topicId) && typeof parent.addChild === "function") {
          parent.addChild(note);
        }
      } catch (ePar) {}
    }
    if (childNoteIds.length > 0 && typeof note.addChild === "function") {
      var selfId = agStr(note.noteId);
      for (var ci = 0; ci < childNoteIds.length; ci++) {
        var cid = agStr(childNoteIds[ci]).trim();
        if (!cid || cid === selfId) continue;
        var child = db.getNoteById(cid);
        if (!child || agCheckSameTopic(child, topicId)) continue;
        var oldPid = null;
        try {
          if (child.parentNote && child.parentNote.noteId) oldPid = agStr(child.parentNote.noteId);
        } catch (eOldP) {}
        childSnapshots.push({ noteId: cid, parentNoteId: oldPid });
        try {
          if (typeof child.removeFromParent === "function") child.removeFromParent();
        } catch (eRmC) {}
        try {
          note.addChild(child);
          attachedChildIds.push(cid);
        } catch (eAddC) {}
      }
    }
  };

  try {
    UndoManager.sharedInstance().undoGrouping("MN Agent 建卡", topicId, function () {
      try {
        runCreate();
      } catch (innerErr) {
        createErr = "原生建卡事务内异常: " + String(innerErr);
      }
    });
  } catch (e) {
    createErr = "原生建卡异常: " + String(e);
  }

  // 兜底：若 undoGrouping 未触发回调或事务内建卡失败，尝试事务外直调
  if (!note || !agStr(note.noteId).trim()) {
    var prevErr = createErr;
    try {
      runCreate();
      if (note && agStr(note.noteId).trim()) {
        createMethod += ".direct";
        createErr = "";
      } else if (!createErr && prevErr) {
        createErr = prevErr;
      }
    } catch (directErr) {
      createErr = prevErr || ("原生建卡直调异常: " + String(directErr));
    }
  }
  agSafeRefreshDB(topicId);

  var rawId = note ? agStr(note.noteId).trim() : "";
  var postVerify = rawId ? agVerifyCreatedNote(db, rawId, topicId) : { ok: false, error: "" };
  var newId = postVerify.ok ? postVerify.noteId : "";
  var finalErr = newId
    ? undefined
    : (postVerify.error
        ? "原生建卡未通过落库校验（" + postVerify.error + "）"
        : (createErr || (callbackRan ? "原生建卡未返回有效卡片 ID" : "UndoManager 事务未执行")));

  return {
    ok: !!newId,
    verified: !!newId,
    noteId: newId,
    attachedChildIds: attachedChildIds,
    method: createMethod,
    error: finalErr,
    rewindOp: newId
      ? {
          kind: "delete_created",
          noteIds: [newId],
          childSnapshots: childSnapshots.length ? childSnapshots : undefined,
          topicId: topicId
        }
      : null
  };
}

// 批量创建复习卡/问答卡：单事务 UndoGrouping + 自动附加 #复习卡 标签 + 落库回读验真
function agCreateReviewCards(req) {
  var db = Database.sharedInstance();
  var items = Array.isArray(req && req.cards) ? req.cards : [];
  var topicId = agResolveActiveTopicId(db, req && req.topicId);
  var defaultMd5 = agStr(req && req.bookMd5).trim();
  var defaultPage = agPlausiblePage(req && req.page);
  var defaultParent = agStr(req && req.parentNoteId).trim();
  if (items.length === 0 || !topicId) {
    return { ok: false, verified: false, error: "缺少复习卡列表或有效学习集 ID", total: 0, succeeded: 0, failed: items.length, created: [] };
  }

  var created = [];
  var createdIds = [];
  var succeeded = 0;
  var groupErr = "";
  var callbackRan = false;

  var runBatch = function () {
    callbackRan = true;
    created = [];
    createdIds = [];
    succeeded = 0;
    for (var i = 0; i < items.length; i++) {
      var it = items[i] || {};
      var title = agStr(it.title).trim();
      var answer = agStr(it.answer || it.comment).trim();
      if (!title) {
        created.push({ ok: false, title: "", error: "缺少题干标题" });
        continue;
      }
      var pg = agPlausiblePage(it.page != null ? it.page : defaultPage);
      var ci = agParseColorIndex(it.colorIndex != null ? it.colorIndex : 6);
      var pid = agStr(it.parentNoteId).trim() || defaultParent;
      var tags = Array.isArray(it.hashtags) ? it.hashtags.slice() : [];
      var hasRevTag = false;
      for (var ti = 0; ti < tags.length; ti++) {
        if (String(tags[ti]).indexOf("复习") >= 0) { hasRevTag = true; break; }
      }
      if (!hasRevTag) tags.unshift("#复习卡");

      try {
        var createdRes = agCreateNoteSafe(db, title, topicId, defaultMd5, pg);
        var note = createdRes.note;
        if (!note || !createdRes.noteId) {
          created.push({ ok: false, title: title, error: createdRes.error || "创建失败" });
          continue;
        }
        if (ci !== null) {
          try { note.colorIndex = ci; } catch (eCol) {}
        }
        if (answer) {
          try {
            if (typeof note.appendMarkdownComment === "function") {
              note.appendMarkdownComment(answer);
            } else {
              note.appendTextComment(answer);
            }
          } catch (eAns) {
            try { note.appendTextComment(answer); } catch (eAns2) {}
          }
        }
        for (var hi = 0; hi < tags.length; hi++) {
          var tg = agStr(tags[hi]).trim();
          if (!tg) continue;
          if (tg.charAt(0) !== "#") tg = "#" + tg;
          try {
            if (typeof note.addHashtag === "function") note.addHashtag(tg);
          } catch (eTag) {}
        }
        if (pid) {
          try {
            var parent = db.getNoteById(pid);
            if (parent && !agCheckSameTopic(parent, topicId) && typeof parent.addChild === "function") {
              parent.addChild(note);
            }
          } catch (ePar) {}
        }
        var nid = createdRes.noteId || agStr(note.noteId).trim();
        if (!nid) {
          created.push({ ok: false, title: title, error: "原生建卡未返回有效卡片 ID" });
          continue;
        }
        succeeded++;
        createdIds.push(nid);
        created.push({ ok: true, noteId: nid, title: title });
      } catch (itemErr) {
        created.push({ ok: false, title: title, error: String(itemErr) });
      }
    }
  };

  try {
    UndoManager.sharedInstance().undoGrouping("MN Agent 批量制复习卡", topicId, function () {
      try {
        runBatch();
      } catch (innerErr) {
        groupErr = "批量制卡事务内异常: " + String(innerErr);
      }
    });
  } catch (e) {
    groupErr = "批量制卡异常: " + String(e);
  }

  // 兜底：若事务内 0 成功，尝试事务外直调
  if (succeeded === 0) {
    var prevErr = groupErr;
    var prevCreated = created.slice();
    try {
      runBatch();
      if (succeeded > 0) {
        groupErr = "";
      } else if (!groupErr && prevErr) {
        groupErr = prevErr;
      }
    } catch (directErr) {
      if (created.length === 0 && prevCreated.length > 0) created = prevCreated;
      groupErr = prevErr || ("批量制卡直调异常: " + String(directErr));
    }
  }
  agSafeRefreshDB(topicId);

  // 事务提交后统一回读校验每一张新建卡片是否真实落库
  var verifiedCreated = [];
  var verifiedIds = [];
  for (var vi = 0; vi < created.length; vi++) {
    var rec = created[vi];
    if (!rec || !rec.ok) {
      verifiedCreated.push(rec);
      continue;
    }
    var ver = agVerifyCreatedNote(db, rec.noteId, topicId);
    if (ver.ok) {
      verifiedIds.push(ver.noteId);
      verifiedCreated.push({ ok: true, verified: true, noteId: ver.noteId, title: rec.title });
    } else {
      verifiedCreated.push({ ok: false, verified: false, title: rec.title, error: "落库回读失败: " + ver.error });
    }
  }
  created = verifiedCreated;
  createdIds = verifiedIds;
  succeeded = verifiedIds.length;

  var firstErr = "";
  if (succeeded === 0) {
    for (var ei = 0; ei < created.length; ei++) {
      if (created[ei] && !created[ei].ok && created[ei].error) {
        firstErr = String(created[ei].error);
        break;
      }
    }
    if (!firstErr) firstErr = groupErr || (callbackRan ? "批量制卡未能创建任何卡片" : "UndoManager 事务未执行");
  }

  return {
    ok: succeeded > 0,
    verified: true,
    total: items.length,
    succeeded: succeeded,
    failed: items.length - succeeded,
    created: created,
    error: succeeded > 0 ? undefined : firstErr,
    rewindOp: createdIds.length > 0 ? { kind: "delete_created", noteIds: createdIds, topicId: topicId } : null
  };
}

// 批量深度编辑卡片：单事务 UndoGrouping + 学习集隔离 + 严格越界保护 + Rewind 快照 + 安全延迟刷新
function agBatchEditNotes(req) {
  var rawOps = Array.isArray(req && req.ops) ? req.ops : [];
  if (rawOps.length === 0) return { ok: false, error: "缺少编辑操作列表" };
  // Guardrail matching agReorganizeMindmap (80-item cap) to prevent main-thread freeze / snapshot OOM on iPad
  var ops = rawOps.slice(0, 80);
  var truncatedCount = Math.max(0, rawOps.length - ops.length);

  var db = Database.sharedInstance();
  var defaultTopic = agStr(req.topicId).trim() || AG.topicId;
  var topicsToRefresh = {};
  var results = [];
  var snapshots = [];
  var succeeded = 0;

  try {
    UndoManager.sharedInstance().undoGrouping("MN Agent 批量编辑", defaultTopic, function () {
      for (var i = 0; i < ops.length; i++) {
        var op = ops[i] || {};
        var nid = agStr(op.noteId).trim();
        if (!nid) {
          results.push({ ok: false, noteId: "", error: "缺少 noteId" });
          continue;
        }
        var n = db.getNoteById(nid);
        if (!n) {
          results.push({ ok: false, noteId: nid, error: "未找到卡片" });
          continue;
        }
        var topicErr = agCheckSameTopic(n, defaultTopic);
        if (topicErr) {
          results.push({ ok: false, noteId: nid, error: topicErr });
          continue;
        }
        var tId = agStr(n.notebookId) || agStr(n.topicId) || defaultTopic;
        if (tId) topicsToRefresh[tId] = true;

        var beforeCount = 0;
        try { beforeCount = Array.isArray(n.comments) ? n.comments.length : 0; } catch (eC) {}
        var oldParentId = null;
        try {
          if (n.parentNote && n.parentNote.noteId) oldParentId = agStr(n.parentNote.noteId).trim() || null;
        } catch (eOp) {}
        var snap = {
          noteId: nid,
          topicId: tId,
          title: agStr(n.noteTitle),
          excerptText: typeof n.excerptText === "string" ? n.excerptText : null,
          originalComments: agSnapshotComments(n),
          colorIndex: typeof n.colorIndex === "number" ? n.colorIndex : null,
          parentNoteId: oldParentId,
          hadParentOp: Boolean(op.parentNoteId && agStr(op.parentNoteId).trim()),
          beforeCommentCount: beforeCount,
          hadDestructiveCommentOp: Boolean(op.replaceComment || (op.deleteCommentIndex !== undefined && op.deleteCommentIndex !== null)),
          replacedCommentIndex: (op.replaceComment && typeof op.replaceComment === "object")
            ? Math.floor(Number(op.replaceComment.index))
            : null,
          deletedCommentIndex: (op.deleteCommentIndex !== undefined && op.deleteCommentIndex !== null)
            ? Math.floor(Number(op.deleteCommentIndex))
            : null
        };

        var did = [];
        try {
          if (op.title !== undefined && op.title !== null) {
            n.noteTitle = String(op.title);
            did.push("title");
          }
          if (op.excerptText !== undefined && op.excerptText !== null) {
            try { n.excerptText = String(op.excerptText); did.push("excerptText"); } catch (eEx) {}
          }
          var ci = agParseColorIndex(op.colorIndex);
          if (ci !== null) {
            n.colorIndex = ci;
            did.push("color:" + ci);
          }
          if (Array.isArray(op.addHashtags)) {
            for (var hi = 0; hi < op.addHashtags.length; hi++) {
              var tag = agStr(op.addHashtags[hi]).trim();
              if (!tag) continue;
              if (tag.charAt(0) !== "#") tag = "#" + tag;
              if (typeof n.addHashtag === "function") {
                n.addHashtag(tag);
                did.push("tag:" + tag);
              }
            }
          }
          if (op.replaceComment && typeof op.replaceComment === "object") {
            var rIdx = Math.floor(Number(op.replaceComment.index));
            var rText = agStr(op.replaceComment.text);
            var curLenR = Array.isArray(n.comments) ? n.comments.length : 0;
            if (rText.trim()) {
              if (typeof n.appendMarkdownComment === "function") {
                n.appendMarkdownComment(rText);
              } else {
                n.appendTextComment(rText);
              }
              if (isFinite(rIdx) && rIdx >= 0 && rIdx < curLenR && typeof n.removeCommentByIndex === "function") {
                n.removeCommentByIndex(rIdx);
                did.push("replaceComment#" + rIdx);
              } else {
                did.push("appendComment(fallback)");
              }
            }
          } else if (op.deleteCommentIndex !== undefined && op.deleteCommentIndex !== null) {
            var dIdx = Math.floor(Number(op.deleteCommentIndex));
            var curLenD = Array.isArray(n.comments) ? n.comments.length : 0;
            if (isFinite(dIdx) && dIdx >= 0 && dIdx < curLenD && typeof n.removeCommentByIndex === "function") {
              n.removeCommentByIndex(dIdx);
              did.push("deleteComment#" + dIdx);
            }
          }
          if (op.appendComment && agStr(op.appendComment).trim()) {
            var cText = agStr(op.appendComment);
            if (typeof n.appendMarkdownComment === "function") {
              n.appendMarkdownComment(cText);
            } else {
              n.appendTextComment(cText);
            }
            did.push("appendComment");
          }
          if (op.parentNoteId && agStr(op.parentNoteId).trim()) {
            var pid = agStr(op.parentNoteId).trim();
            if (pid !== nid) {
              var parent = db.getNoteById(pid);
              if (parent && !agCheckSameTopic(parent, defaultTopic) && typeof parent.addChild === "function") {
                try {
                  if (typeof n.removeFromParent === "function") n.removeFromParent();
                } catch (eRm) {}
                parent.addChild(n);
                did.push("parent:" + pid.slice(0, 6));
              }
            }
          }
          if (Array.isArray(op.linkNoteIds)) {
            for (var li = 0; li < op.linkNoteIds.length; li++) {
              var lid = agStr(op.linkNoteIds[li]).trim();
              if (!lid || lid === nid) continue;
              var targetNote = db.getNoteById(lid);
              if (targetNote && !agCheckSameTopic(targetNote, defaultTopic) && typeof n.appendNoteLink === "function") {
                n.appendNoteLink(targetNote);
                did.push("link:" + lid.slice(0, 6));
              }
            }
          }
          if (did.length > 0) {
            succeeded++;
            snapshots.push(snap);
            results.push({ ok: true, noteId: nid, did: did });
          } else {
            results.push({ ok: false, noteId: nid, did: [], error: "未命中有效修改项或目标父卡/属性不可写" });
          }
        } catch (opErr) {
          results.push({ ok: false, noteId: nid, did: did, error: String(opErr) });
        }
      }
    });
  } catch (e) {
    return { ok: false, error: "批量写入异常: " + String(e), results: results };
  }
  for (var tk in topicsToRefresh) {
    if (topicsToRefresh.hasOwnProperty(tk)) {
      agSafeRefreshDB(tk);
    }
  }

  var firstBatchErr = "";
  if (succeeded === 0) {
    for (var riB = 0; riB < results.length; riB++) {
      if (results[riB] && !results[riB].ok && results[riB].error) {
        firstBatchErr = String(results[riB].error);
        break;
      }
    }
  }

  return {
    ok: succeeded > 0,
    total: ops.length,
    succeeded: succeeded,
    failed: ops.length - succeeded,
    results: results,
    error: succeeded > 0 ? undefined : (firstBatchErr || "批量编辑未生效"),
    rewindOp: snapshots.length > 0 ? { kind: "restore_notes", topicId: defaultTopic, snapshots: snapshots } : null
  };
}

// 声明式一步脑图重组：新建分组父卡 + 批量挂载/改属性合并单事务 UndoGrouping + 事务撤销 + 落库回读验真
function agReorganizeMindmap(req) {
  var db = Database.sharedInstance();
  var topicId = agResolveActiveTopicId(db, req && req.topicId);
  if (!topicId) return { ok: false, verified: false, error: "缺少有效学习集 ID", createdGroups: [], updatedCount: 0, totalUpdates: 0, results: [] };
  var bookMd5 = agStr(req && req.bookMd5).trim();
  var defaultPage = agPlausiblePage(req && req.page);
  var groups = Array.isArray(req && req.groups) ? req.groups.slice(0, 20) : [];
  var updates = Array.isArray(req && req.updates) ? req.updates.slice(0, 80) : [];
  if (groups.length === 0 && updates.length === 0) {
    return { ok: false, verified: false, error: "分组列表与卡片修改列表不能同时为空", createdGroups: [], updatedCount: 0, totalUpdates: 0, results: [] };
  }

  var tempIdMap = {};
  var createdNotes = {};
  var createdIds = [];
  var createdGroups = [];
  var snapshots = [];
  var results = [];
  var updatedCount = 0;
  var groupErr = "";
  var callbackRan = false;

  var runReorg = function () {
    callbackRan = true;
    tempIdMap = {};
    createdNotes = {};
    createdIds = [];
    createdGroups = [];
    snapshots = [];
    results = [];
    updatedCount = 0;

    // Pass 1: 新建所有分组父卡
    for (var gi = 0; gi < groups.length; gi++) {
      var g = groups[gi] || {};
      var gTitle = agStr(g.title).trim();
      var gTempId = agStr(g.tempId).trim() || ("G" + (gi + 1));
      if (!gTitle) {
        results.push({ ok: false, kind: "group", tempId: gTempId, error: "缺少分组标题" });
        continue;
      }
      var gPage = agPlausiblePage(g.page);
      if (gPage === null) gPage = defaultPage;
      var gRes = agCreateNoteSafe(db, gTitle, topicId, bookMd5, gPage);
      var gNote = gRes.note;
      if (!gNote || !gRes.noteId) {
        results.push({ ok: false, kind: "group", tempId: gTempId, error: gRes.error || "创建分组卡失败" });
        continue;
      }
      var gNoteId = gRes.noteId;
      var gColor = agParseColorIndex(g.colorIndex);
      if (gColor !== null) {
        try { gNote.colorIndex = gColor; } catch (eGCol) {}
      }
      var gComment = agStr(g.comment).trim();
      if (gComment) {
        try {
          if (typeof gNote.appendMarkdownComment === "function") {
            gNote.appendMarkdownComment(gComment);
          } else {
            gNote.appendTextComment(gComment);
          }
        } catch (eGCmt) {
          try { gNote.appendTextComment(gComment); } catch (eGCmt2) {}
        }
      }
      if (Array.isArray(g.hashtags)) {
        for (var hi = 0; hi < g.hashtags.length; hi++) {
          var tag = agStr(g.hashtags[hi]).trim();
          if (!tag) continue;
          if (tag.charAt(0) !== "#") tag = "#" + tag;
          try {
            if (typeof gNote.addHashtag === "function") gNote.addHashtag(tag);
          } catch (eGTag) {}
        }
      }
      tempIdMap[gTempId] = gNoteId;
      createdNotes[gNoteId] = gNote;
      createdIds.push(gNoteId);
      createdGroups.push({ tempId: gTempId, noteId: gNoteId, title: gTitle });
      results.push({ ok: true, kind: "group", tempId: gTempId, noteId: gNoteId, title: gTitle });
    }

    // Pass 2: 挂载分组父卡之间的父子关系（支持 G* 或已有 UUID）
    for (var gj = 0; gj < groups.length; gj++) {
      var g2 = groups[gj] || {};
      var g2TempId = agStr(g2.tempId).trim() || ("G" + (gj + 1));
      var g2Id = tempIdMap[g2TempId];
      var g2ParentRaw = agStr(g2.parentId).trim();
      if (!g2Id || !g2ParentRaw || g2ParentRaw === "ROOT") continue;
      var g2ParentId = tempIdMap[g2ParentRaw] || g2ParentRaw;
      if (g2ParentId === g2Id) continue;
      var g2Note = createdNotes[g2Id] || db.getNoteById(g2Id);
      var g2Parent = createdNotes[g2ParentId] || db.getNoteById(g2ParentId);
      if (g2Note && g2Parent && !agCheckSameTopic(g2Parent, topicId) && typeof g2Parent.addChild === "function") {
        try { g2Parent.addChild(g2Note); } catch (eGPar) {}
      }
    }

    // Pass 3: 批量更新已有卡片属性与父子挂载
    for (var ui = 0; ui < updates.length; ui++) {
      var u = updates[ui] || {};
      var nid = agStr(u.noteId).trim();
      if (!nid) {
        results.push({ ok: false, kind: "update", noteId: "", error: "缺少 noteId" });
        continue;
      }
      var n = db.getNoteById(nid);
      if (!n) {
        results.push({ ok: false, kind: "update", noteId: nid, error: "未找到卡片" });
        continue;
      }
      var topicErr = agCheckSameTopic(n, topicId);
      if (topicErr) {
        results.push({ ok: false, kind: "update", noteId: nid, error: topicErr });
        continue;
      }

      var beforeCount = 0;
      try { beforeCount = Array.isArray(n.comments) ? n.comments.length : 0; } catch (eC) {}
      var oldParentId = null;
      try {
        if (n.parentNote && n.parentNote.noteId) oldParentId = agStr(n.parentNote.noteId).trim() || null;
      } catch (eOp) {}
      var rawPid = u.parentId !== undefined && u.parentId !== null ? agStr(u.parentId).trim() : "";
      var snap = {
        noteId: nid,
        topicId: topicId,
        title: agStr(n.noteTitle),
        excerptText: typeof n.excerptText === "string" ? n.excerptText : null,
        originalComments: agSnapshotComments(n),
        colorIndex: typeof n.colorIndex === "number" ? n.colorIndex : null,
        parentNoteId: oldParentId,
        hadParentOp: Boolean(rawPid),
        beforeCommentCount: beforeCount,
        hadDestructiveCommentOp: false
      };

      var did = [];
      try {
        if (u.title !== undefined && u.title !== null && agStr(u.title).trim()) {
          n.noteTitle = String(u.title);
          did.push("title");
        }
        var uColor = agParseColorIndex(u.colorIndex);
        if (uColor !== null) {
          n.colorIndex = uColor;
          did.push("color:" + uColor);
        }
        if (Array.isArray(u.addHashtags)) {
          for (var uh = 0; uh < u.addHashtags.length; uh++) {
            var utag = agStr(u.addHashtags[uh]).trim();
            if (!utag) continue;
            if (utag.charAt(0) !== "#") utag = "#" + utag;
            if (typeof n.addHashtag === "function") {
              n.addHashtag(utag);
              did.push("tag:" + utag);
            }
          }
        }
        if (u.appendComment && agStr(u.appendComment).trim()) {
          var ac = agStr(u.appendComment);
          if (typeof n.appendMarkdownComment === "function") {
            n.appendMarkdownComment(ac);
          } else {
            n.appendTextComment(ac);
          }
          did.push("appendComment");
        }
        if (rawPid) {
          if (rawPid === "ROOT") {
            if (typeof n.removeFromParent === "function") {
              n.removeFromParent();
              did.push("parent:ROOT");
            }
          } else {
            var resolvedPid = tempIdMap[rawPid] || rawPid;
            if (resolvedPid && resolvedPid !== nid) {
              var pNote = createdNotes[resolvedPid] || db.getNoteById(resolvedPid);
              if (pNote && !agCheckSameTopic(pNote, topicId) && typeof pNote.addChild === "function") {
                if (typeof n.removeFromParent === "function") {
                  try { n.removeFromParent(); } catch (eRm) {}
                }
                pNote.addChild(n);
                did.push("parent:" + resolvedPid.slice(0, 6));
              }
            }
          }
        }
        if (did.length > 0) {
          updatedCount++;
          snapshots.push(snap);
          results.push({ ok: true, kind: "update", noteId: nid, did: did });
        } else {
          results.push({ ok: false, kind: "update", noteId: nid, did: [], error: "未命中有效改动或目标父卡不存在" });
        }
      } catch (uErr) {
        results.push({ ok: false, kind: "update", noteId: nid, did: did, error: String(uErr) });
      }
    }
  };

  try {
    UndoManager.sharedInstance().undoGrouping("MN Agent 脑图重组", topicId, function () {
      try {
        runReorg();
      } catch (innerErr) {
        groupErr = "脑图重组事务内异常: " + String(innerErr);
      }
    });
  } catch (e) {
    groupErr = "脑图重组异常: " + String(e);
  }

  // 兜底：若事务未触发或 0 项生效，尝试事务外直调一次
  if (createdGroups.length === 0 && updatedCount === 0) {
    var prevErrR = groupErr;
    var prevResultsR = results.slice();
    try {
      runReorg();
      if (createdGroups.length > 0 || updatedCount > 0) {
        groupErr = "";
      } else if (!groupErr && prevErrR) {
        groupErr = prevErrR;
      }
    } catch (directErrR) {
      if (results.length === 0 && prevResultsR.length > 0) results = prevResultsR;
      groupErr = prevErrR || ("脑图重组直调异常: " + String(directErrR));
    }
  }

  agSafeRefreshDB(topicId);

  // 事务提交后回读验证每个新建分组卡是否真实落库
  var verifiedGroups = [];
  var verifiedCreatedIds = [];
  var failedGroupVerify = {};
  for (var vgi = 0; vgi < createdGroups.length; vgi++) {
    var vg = createdGroups[vgi];
    var verG = agVerifyCreatedNote(db, vg.noteId, topicId);
    if (verG.ok) {
      verifiedGroups.push({ tempId: vg.tempId, noteId: verG.noteId, title: vg.title });
      verifiedCreatedIds.push(verG.noteId);
    } else {
      failedGroupVerify[vg.tempId] = "落库回读失败: " + verG.error;
    }
  }
  if (Object.keys(failedGroupVerify).length > 0) {
    for (var fr = 0; fr < results.length; fr++) {
      var rr = results[fr];
      if (rr && rr.kind === "group" && rr.ok && failedGroupVerify[rr.tempId]) {
        results[fr] = { ok: false, kind: "group", tempId: rr.tempId, title: rr.title, error: failedGroupVerify[rr.tempId] };
      }
    }
  }
  createdGroups = verifiedGroups;
  createdIds = verifiedCreatedIds;

  // 逆序回滚时 agRewindMutations 先执行数组末尾：先恢复子卡原父级/属性，再删除新建分组卡
  var rewindOps = [];
  if (createdIds.length > 0) {
    rewindOps.push({ kind: "delete_created", noteIds: createdIds, topicId: topicId });
  }
  if (snapshots.length > 0) {
    rewindOps.push({ kind: "restore_notes", topicId: topicId, snapshots: snapshots });
  }

  var okAny = createdGroups.length > 0 || updatedCount > 0;
  var firstErr = "";
  if (!okAny) {
    for (var ri = 0; ri < results.length; ri++) {
      if (results[ri] && !results[ri].ok && results[ri].error) {
        firstErr = String(results[ri].error);
        break;
      }
    }
    if (!firstErr) firstErr = groupErr || (callbackRan ? "脑图重组未能应用任何改动" : "UndoManager 事务未执行");
  }

  return {
    ok: okAny,
    verified: true,
    createdGroups: createdGroups,
    updatedCount: updatedCount,
    totalUpdates: updates.length,
    results: results,
    error: okAny ? undefined : firstErr,
    rewindOps: rewindOps
  };
}

// 高危操作：删除卡片（单次硬上限 10 张 + 学习集隔离 + 写入 UndoManager 撤销栈）
function agDeleteCards(req) {
  var rawIds = Array.isArray(req && req.noteIds) ? req.noteIds : [];
  if (rawIds.length === 0) return { ok: false, error: "缺少待删除卡片 ID 列表", total: 0, succeeded: 0 };
  var ids = rawIds.slice(0, 10);
  var db = Database.sharedInstance();
  var topicId = agStr(req && req.topicId).trim() || AG.topicId;
  var deletedIds = [];
  var results = [];

  try {
    UndoManager.sharedInstance().undoGrouping("MN Agent 删除卡片", topicId, function () {
      for (var i = 0; i < ids.length; i++) {
        var nid = agStr(ids[i]).trim();
        if (!nid) continue;
        var n = db.getNoteById(nid);
        if (!n) {
          results.push({ ok: false, noteId: nid, error: "未找到卡片" });
          continue;
        }
        var topicErr = agCheckSameTopic(n, topicId);
        if (topicErr) {
          results.push({ ok: false, noteId: nid, error: topicErr });
          continue;
        }
        try {
          if (typeof db.deleteBookNote === "function") {
            db.deleteBookNote(nid);
            deletedIds.push(nid);
            results.push({ ok: true, noteId: nid });
          } else {
            results.push({ ok: false, noteId: nid, error: "当前 MN 版本不支持 deleteBookNote" });
          }
        } catch (delErr) {
          results.push({ ok: false, noteId: nid, error: String(delErr) });
        }
      }
    });
  } catch (e) {
    return { ok: false, error: "删除卡片异常: " + String(e), total: ids.length, succeeded: deletedIds.length, results: results };
  }
  agSafeRefreshDB(topicId);

  return {
    ok: deletedIds.length > 0,
    total: ids.length,
    succeeded: deletedIds.length,
    failed: ids.length - deletedIds.length,
    deletedIds: deletedIds,
    results: results,
    rewindOp: deletedIds.length > 0 ? { kind: "undo_delete", topicId: topicId, deletedIds: deletedIds, count: deletedIds.length } : null
  };
}

// Rewind 回滚：撤回对话的同时逆向回退本轮对 MN5 卡片产生的变更
function agRewindMutations(req) {
  var ops = Array.isArray(req && req.ops) ? req.ops : [];
  if (ops.length === 0) return { ok: true, reverted: 0, notes: [] };
  var db = Database.sharedInstance();
  var defaultTopic = agStr(req && req.topicId).trim() || AG.topicId;
  var topicsToRefresh = {};
  var reverted = 0;
  var notes = [];

  try {
    for (var i = ops.length - 1; i >= 0; i--) {
      var op = ops[i];
      if (!op || !op.kind) continue;
      var tk = agStr(op.topicId).trim() || defaultTopic;
      if (tk) topicsToRefresh[tk] = true;

      if (op.kind === "delete_created" && Array.isArray(op.noteIds)) {
        UndoManager.sharedInstance().undoGrouping("MN Agent Rewind 撤销建卡", tk, function () {
          // 若建卡时把已有子卡挂到新卡下，先将子卡还原到原父节点（或根层级）再删新卡
          if (Array.isArray(op.childSnapshots)) {
            for (var cs = 0; cs < op.childSnapshots.length; cs++) {
              var csn = op.childSnapshots[cs];
              if (!csn || !csn.noteId) continue;
              var childNote = db.getNoteById(agStr(csn.noteId));
              if (!childNote || agCheckSameTopic(childNote, tk)) continue;
              try {
                if (typeof childNote.removeFromParent === "function") childNote.removeFromParent();
              } catch (eDet) {}
              if (csn.parentNoteId) {
                var origP = db.getNoteById(agStr(csn.parentNoteId));
                if (origP && !agCheckSameTopic(origP, tk) && typeof origP.addChild === "function") {
                  try { origP.addChild(childNote); } catch (eRep) {}
                }
              }
            }
          }
          for (var j = 0; j < op.noteIds.length; j++) {
            var cid = agStr(op.noteIds[j]).trim();
            if (!cid) continue;
            var cn = db.getNoteById(cid);
            if (cn && !agCheckSameTopic(cn, tk) && typeof db.deleteBookNote === "function") {
              try {
                db.deleteBookNote(cid);
                reverted++;
              } catch (eD) {}
            }
          }
        });
        notes.push("已撤销新建的 " + op.noteIds.length + " 张卡片");
      } else if (op.kind === "trim_comments" && op.noteId) {
        var beforeCount = Math.max(0, Math.floor(Number(op.beforeCount) || 0));
        UndoManager.sharedInstance().undoGrouping("MN Agent Rewind 撤销批注", tk, function () {
          var tn = db.getNoteById(agStr(op.noteId));
          if (tn && !agCheckSameTopic(tn, tk) && typeof tn.removeCommentByIndex === "function") {
            var curLen = Array.isArray(tn.comments) ? tn.comments.length : 0;
            for (var k = curLen - 1; k >= beforeCount; k--) {
              try {
                tn.removeCommentByIndex(k);
                reverted++;
              } catch (eR) {}
            }
          }
        });
        notes.push("已撤回追加的批注");
      } else if (op.kind === "restore_notes" && Array.isArray(op.snapshots)) {
        var hadDestructive = false;
        var hadUnrestorableNonText = false;
        UndoManager.sharedInstance().undoGrouping("MN Agent Rewind 恢复卡片", tk, function () {
          for (var s = op.snapshots.length - 1; s >= 0; s--) {
            var sn = op.snapshots[s];
            if (!sn || !sn.noteId) continue;
            if (sn.hadDestructiveCommentOp) hadDestructive = true;
            var rnId = agStr(sn.noteId).trim();
            var rn = db.getNoteById(rnId);
            if (!rn || agCheckSameTopic(rn, tk)) continue;
            try {
              if (sn.title !== undefined && sn.title !== null) rn.noteTitle = String(sn.title);
              if (typeof sn.colorIndex === "number") rn.colorIndex = sn.colorIndex;
              if (sn.excerptText !== undefined && sn.excerptText !== null &&
                  typeof rn.excerptText === "string" && rn.excerptText !== String(sn.excerptText)) {
                try { rn.excerptText = String(sn.excerptText); } catch (eEx) {}
              }
              var oldPid = agStr(sn.parentNoteId).trim();
              var curPid = "";
              try {
                if (rn.parentNote && rn.parentNote.noteId) curPid = agStr(rn.parentNote.noteId).trim();
              } catch (eCurP) {}
              var needParentRestore = Boolean(sn.hadParentOp) || (curPid !== oldPid);
              if (needParentRestore) {
                try { if (typeof rn.removeFromParent === "function") rn.removeFromParent(); } catch (eRp) {}
                if (oldPid && oldPid !== rnId) {
                  var oldParent = db.getNoteById(oldPid);
                  if (oldParent && !agCheckSameTopic(oldParent, tk) && typeof oldParent.addChild === "function") {
                    oldParent.addChild(rn);
                  }
                }
              }
              var curComments = Array.isArray(rn.comments) ? rn.comments : [];
              var cLen = curComments.length;
              var bLen = Math.max(0, Math.floor(Number(sn.beforeCommentCount) || 0));
              if (!sn.hadDestructiveCommentOp) {
                if (typeof rn.removeCommentByIndex === "function") {
                  for (var ci = cLen - 1; ci >= bLen; ci--) {
                    try { rn.removeCommentByIndex(ci); } catch (eRc) {}
                  }
                }
              } else if (Array.isArray(sn.originalComments) && typeof rn.removeCommentByIndex === "function") {
                var diffStart = sn.originalComments.length;
                var rIdxSnap = sn.replacedCommentIndex;
                var dIdxSnap = sn.deletedCommentIndex;
                var validRIdx = typeof rIdxSnap === "number" && isFinite(rIdxSnap) &&
                  rIdxSnap >= 0 && Math.floor(rIdxSnap) === rIdxSnap;
                var validDIdx = typeof dIdxSnap === "number" && isFinite(dIdxSnap) &&
                  dIdxSnap >= 0 && Math.floor(dIdxSnap) === dIdxSnap;
                if (validRIdx && rIdxSnap < diffStart) diffStart = rIdxSnap;
                if (validDIdx && dIdxSnap < diffStart) diffStart = dIdxSnap;
                for (var cmp = 0; cmp < sn.originalComments.length && cmp < cLen; cmp++) {
                  var origC = sn.originalComments[cmp] || {};
                  var nowC = curComments[cmp];
                  if (typeof nowC === "string") nowC = { type: "", text: nowC };
                  var nowText = nowC && typeof nowC.text === "string" ? nowC.text : "";
                  var nowType = agStr(nowC && nowC.type);
                  if (origC.text !== nowText || origC.type !== nowType) {
                    if (cmp < diffStart) diffStart = cmp;
                    break;
                  }
                }
                var allTailRestorable = true;
                for (var ti = diffStart; ti < sn.originalComments.length; ti++) {
                  var tailC = sn.originalComments[ti];
                  if (!tailC || tailC.restorable !== true) {
                    allTailRestorable = false;
                    break;
                  }
                }
                if (allTailRestorable) {
                  for (var ci2 = cLen - 1; ci2 >= diffStart; ci2--) {
                    try { rn.removeCommentByIndex(ci2); } catch (eRc2) {}
                  }
                  for (var ai = diffStart; ai < sn.originalComments.length; ai++) {
                    agAppendCommentText(rn, sn.originalComments[ai].text);
                  }
                } else {
                  hadUnrestorableNonText = true;
                  for (var ci3 = cLen - 1; ci3 >= bLen; ci3--) {
                    try { rn.removeCommentByIndex(ci3); } catch (eRc3) {}
                  }
                  var targetIdx = validRIdx ? rIdxSnap : (validDIdx ? dIdxSnap : -1);
                  if (targetIdx >= 0 && targetIdx < sn.originalComments.length &&
                      sn.originalComments[targetIdx] && sn.originalComments[targetIdx].restorable === true) {
                    agAppendCommentText(rn, sn.originalComments[targetIdx].text);
                  }
                }
              } else {
                hadUnrestorableNonText = true;
                if (typeof rn.removeCommentByIndex === "function") {
                  for (var ci4 = cLen - 1; ci4 >= bLen; ci4--) {
                    try { rn.removeCommentByIndex(ci4); } catch (eRc4) {}
                  }
                }
              }
              reverted++;
            } catch (eSn) {}
          }
        });
        notes.push(hadUnrestorableNonText
          ? "已恢复 " + op.snapshots.length + " 张卡片的标题/文本批注/颜色/层级（部分非文本或图片批注无法自动还原，可用 MN5 原生撤销恢复）"
          : "已恢复 " + op.snapshots.length + " 张卡片的标题/正文批注/颜色/层级");
      } else if (op.kind === "undo_delete") {
        try {
          var um = UndoManager.sharedInstance();
          if (um && typeof um.canUndo === "function" && um.canUndo()) {
            um.undo();
            reverted += Number(op.count || 1);
            notes.push("已调用 MN5 撤销栈恢复删除的卡片");
          } else {
            notes.push("MN5 撤销栈为空，无法自动恢复已删除卡片");
          }
        } catch (eU) {
          notes.push("撤销删除失败: " + String(eU));
        }
      }
    }
  } catch (e) {
    return { ok: false, error: "回滚异常: " + String(e), reverted: reverted, notes: notes };
  }
  for (var rt in topicsToRefresh) {
    if (topicsToRefresh.hasOwnProperty(rt)) agSafeRefreshDB(rt);
  }
  return { ok: true, reverted: reverted, notes: notes };
}

function agFocusNote(addon, req) {
  var nid = agStr(req.noteId).replace(/[^A-Fa-f0-9-]/g, "");
  if (!nid) return { ok: false, error: "无效卡片 ID" };
  var study = agGetStudy(addon);
  var okGo = false;
  try {
    if (study && typeof study.focusNoteInMindMapById === "function") {
      study.focusNoteInMindMapById(nid);
      okGo = true;
    }
  } catch (e1) {}
  try {
    if (study && typeof study.focusNoteInDocumentById === "function") {
      study.focusNoteInDocumentById(nid);
    }
  } catch (e2) {}
  if (!okGo) {
    try {
      Application.sharedInstance().openURL(NSURL.URLWithString("marginnote4app://note/" + nid));
      okGo = true;
    } catch (e3) {
      return { ok: false, error: "跳转失败: " + String(e3) };
    }
  }
  return { ok: true, targetId: nid, via: "native.focusNote" };
}

function agOpenStudyDocAndJump(study, reqTopicId, targetMd5, targetSubPage) {
  if (!study || !targetMd5) return { ok: false, error: "无法定位学习集文档" };
  var activeTopicId = agStr(reqTopicId).trim();
  if (!activeTopicId) {
    try {
      activeTopicId = agStr(study.currentTopicId).trim();
    } catch (eTid) {}
  }
  if (!activeTopicId || typeof study.openNotebookAndDocument !== "function") {
    return { ok: false, error: "当前环境不支持跨书切换" };
  }
  try {
    study.openNotebookAndDocument(activeTopicId, targetMd5);
  } catch (eOpen) {
    return { ok: false, error: "切换文档失败：" + agStr(eOpen) };
  }
  var jumpIdx = Math.max(0, targetSubPage - 1);
  var tryJump = function () {
    try {
      var rcNow = study.readerController;
      var dcNow = rcNow ? rcNow.currentDocumentController : null;
      if (dcNow && typeof dcNow.setPageAtIndex === "function") {
        var nowMd5 = agStr(dcNow.docMd5 || (dcNow.document && dcNow.document.docMd5)).trim();
        if (!nowMd5 || nowMd5 === targetMd5) {
          dcNow.setPageAtIndex(jumpIdx);
          return true;
        }
      }
    } catch (eJ) {}
    return false;
  };
  var jumpedNow = tryJump();
  if (!jumpedNow || targetSubPage > 1) {
    try {
      if (typeof NSTimer !== "undefined" && typeof NSTimer.scheduledTimerWithTimeInterval === "function") {
        NSTimer.scheduledTimerWithTimeInterval(0.35, false, function () {
          tryJump();
        });
      }
    } catch (eTimer) {}
  }
  return {
    ok: true,
    page: targetSubPage,
    requestedPage: targetSubPage,
    bookMd5: targetMd5,
    switchedDoc: true,
    via: "native.openNotebookAndDocument"
  };
}

function agLocatePage(addon, req) {
  var pg = agPlausiblePage(req && req.page);
  if (pg === null) return { ok: false, error: "无效页码" };
  var md5 = agStr(req && req.bookMd5).trim();
  var hostMd5Req = agStr(req && req.hostBookMd5).trim();
  var pageSpace = agStr(req && req.pageSpace).trim().toLowerCase();
  var openTargetDoc = Boolean(req && req.openTargetDoc);
  var reqTopicId = agStr(req && req.topicId).trim();
  var fallbackBookMd5 = agStr(req && req.fallbackBookMd5).trim();
  var fallbackSubPage = agPlausiblePage(req && req.fallbackSubPage);
  var reqDisplayPage = agPlausiblePage(req && req.displayPage);
  var reqSubPage = agPlausiblePage(req && req.subPage);
  var reqSubPageCount = agPlausiblePage(req && req.subPageCount);
  var study = agGetStudy(addon);
  var docCtrl = agReadDocController(study);
  var dcHostMd5 = docCtrl.dcMd5 || docCtrl.docMd5 || "";

  // 跨书直接切换并跳页（学习集内任意 PDF）
  if (openTargetDoc && md5) {
    if (md5 !== dcHostMd5) {
      return agOpenStudyDocAndJump(study, reqTopicId, md5, pg);
    }
    try {
      var rcSame = study ? study.readerController : null;
      var dcSame = rcSame ? rcSame.currentDocumentController : null;
      if (dcSame && typeof dcSame.setPageAtIndex === "function") {
        var maxSame = docCtrl.docPageCount || docCtrl.ctrlPageCount;
        if (maxSame && pg > maxSame) {
          return { ok: false, page: pg, pageCount: maxSame, error: "目标页码 P" + pg + " 超出文档总页数（共 " + maxSame + " 页）" };
        }
        dcSame.setPageAtIndex(pg - 1);
        return { ok: true, page: pg, requestedPage: pg, bookMd5: md5, via: "native.setPageAtIndex.sameDoc" };
      }
    } catch (eSame) {}
  }

  var curRaw = docCtrl.rawPageNoVal;
  var curIdxPg = docCtrl.idxPage;
  var isMergedDc = Boolean(
    (req && req.docRefMode) ||
    (hostMd5Req && md5 && hostMd5Req !== md5) ||
    (md5 && dcHostMd5 && md5 !== dcHostMd5) ||
    (curRaw !== null && curRaw > 9999) ||
    (curRaw !== null && docCtrl.docPageCount && curRaw > docCtrl.docPageCount) ||
    (curIdxPg !== null && docCtrl.docPageCount && curIdxPg > docCtrl.docPageCount) ||
    (docCtrl.ctrlPageCount && docCtrl.docPageCount && docCtrl.ctrlPageCount > docCtrl.docPageCount)
  );

  // 合并/拼接 PDF（文档引用）下，dc.setPageAtIndex 接受的是 0-based 合并逻辑视图索引（displayPage - 1）
  var anchorDisplay = reqDisplayPage !== null ? reqDisplayPage : curIdxPg;
  var mergedOffset =
    isMergedDc && anchorDisplay !== null && reqSubPage !== null && anchorDisplay >= reqSubPage
      ? anchorDisplay - reqSubPage
      : null;
  var targetLogicalPage = pg;
  var viaTag = isMergedDc ? "native.setPageAtIndex.logical" : "native.setPageAtIndex";
  if (pageSpace === "subdoc" && isMergedDc) {
    if (mergedOffset !== null) {
      targetLogicalPage = pg + mergedOffset;
      viaTag = "native.setPageAtIndex.docRefOffset";
    } else {
      targetLogicalPage = null;
    }
  }

  try {
    var rc = study ? study.readerController : null;
    var dc = rc ? rc.currentDocumentController : null;
    if (dc && typeof dc.setPageAtIndex === "function" && targetLogicalPage !== null) {
      if (docCtrl.ctrlPageCount && targetLogicalPage > docCtrl.ctrlPageCount) {
        // 当用户在宿主首页（MN5 暂时只报宿主物理页数），若请求显式带 docRefMode（来自已记住的合并组），先尝试直接 setPageAtIndex
        if (isMergedDc) {
          dc.setPageAtIndex(targetLogicalPage - 1);
          var probeAfter = null;
          try {
            if (dc.currPageIndex !== undefined && dc.currPageIndex !== null) {
              var probeIdx = Number(dc.currPageIndex);
              if (isFinite(probeIdx) && probeIdx >= 0) probeAfter = Math.floor(probeIdx) + 1;
            }
          } catch (eProbe) {}
          if (probeAfter === targetLogicalPage) {
            return {
              ok: true,
              page: targetLogicalPage,
              requestedPage: pg,
              actualDisplayPage: probeAfter,
              via: "native.setPageAtIndex.rememberedLogical"
            };
          }
        }
        if (fallbackBookMd5 && fallbackSubPage !== null) {
          return agOpenStudyDocAndJump(study, reqTopicId, fallbackBookMd5, fallbackSubPage);
        }
        return {
          ok: false,
          page: targetLogicalPage,
          pageCount: docCtrl.ctrlPageCount,
          error: "目标页码 P" + targetLogicalPage + " 超出文档总页数（共 " + docCtrl.ctrlPageCount + " 页）"
        };
      }
      if (!isMergedDc && docCtrl.docPageCount && targetLogicalPage > docCtrl.docPageCount) {
        if (fallbackBookMd5 && fallbackSubPage !== null) {
          return agOpenStudyDocAndJump(study, reqTopicId, fallbackBookMd5, fallbackSubPage);
        }
        return {
          ok: false,
          page: targetLogicalPage,
          pageCount: docCtrl.docPageCount,
          error: "目标页码 P" + targetLogicalPage + " 超出文档总页数（共 " + docCtrl.docPageCount + " 页）"
        };
      }
      dc.setPageAtIndex(targetLogicalPage - 1);
      var afterDisplay = null;
      try {
        if (dc.currPageIndex !== undefined && dc.currPageIndex !== null) {
          var afterIdxNum = Number(dc.currPageIndex);
          if (isFinite(afterIdxNum) && afterIdxNum >= 0) afterDisplay = Math.floor(afterIdxNum) + 1;
        }
      } catch (eAfter) {}
      return {
        ok: true,
        page: targetLogicalPage,
        requestedPage: pg,
        actualDisplayPage: afterDisplay,
        via: viaTag
      };
    }
  } catch (e1) {}
  try {
    var tk = agBridgeToken();
    if (tk && md5) {
      var bridgeMd5 = md5;
      var bridgePage = pg;
      if (isMergedDc && pageSpace !== "subdoc") {
        // 避免将合并逻辑页码（如 304）误传给仅 11 页的子文档或 16 页的宿主物理 PDF
        if (mergedOffset !== null && md5 !== dcHostMd5) {
          var subTarget = pg - mergedOffset;
          if (subTarget >= 1 && (!reqSubPageCount || subTarget <= reqSubPageCount)) {
            bridgePage = subTarget;
          } else {
            return { ok: false, page: pg, error: "当前阅读器未暴露合并文档逻辑翻页接口，请先切回文档视图后重试" };
          }
        } else if (docCtrl.docPageCount && pg > docCtrl.docPageCount) {
          return { ok: false, page: pg, error: "当前阅读器未暴露合并文档逻辑翻页接口，请先切回文档视图后重试" };
        }
      }
      var host = "127.0.0.1:" + "42340";
      var u = NSURL.URLWithString("http://" + host + "/bridge/v1/documents/" + encodeURIComponent(bridgeMd5) + "/locate");
      var r = NSMutableURLRequest.requestWithURL(u);
      r.setHTTPMethod("POST");
      r.setTimeoutInterval(8);
      r.setAllHTTPHeaderFields({ "Authorization": "Bearer " + tk, "Content-Type": "application/json" });
      r.setHTTPBody(NSData.dataWithStringEncoding(JSON.stringify({ page: bridgePage }), 4));
      NSURLConnection.sendAsynchronousRequestQueueCompletionHandler(r, NSOperationQueue.mainQueue(), function () {});
      return { ok: true, page: targetLogicalPage || pg, via: "bridge.locate" };
    }
  } catch (e2) {}
  return { ok: false, error: "当前阅读器未暴露翻页接口，请确认已打开文档" };
}

function agEmitHttpResponse(payload) {
  try {
    if (AG.hybridPanel && typeof AG.hybridPanel.post === "function") {
      AG.hybridPanel.post("http_response", payload);
      return;
    }
  } catch (e1) {}
  try {
    agEval("window.__mnHttpResponse && window.__mnHttpResponse(" + JSON.stringify(payload) + ")");
  } catch (e2) {}
}

function agHttpRequest(params) {
  var reqId = agStr(params && params.reqId);
  var urlStr = agStr(params && params.url);
  if (!reqId || !urlStr) return { ok: false, error: "缺少 reqId 或 url" };
  try {
    var u = NSURL.URLWithString(urlStr);
    if (!u) return { ok: false, error: "无效 URL: " + urlStr };
    var r = NSMutableURLRequest.requestWithURL(u);
    r.setHTTPMethod(agStr(params.method) || "GET");
    var timeoutSec = Math.max(5, Math.min(360, Math.round(Number(params.timeoutMs || 300000) / 1000)));
    r.setTimeoutInterval(timeoutSec);
    var hdrs = params.headers && typeof params.headers === "object" ? params.headers : {};
    var cleanHdrs = {};
    for (var k in hdrs) {
      if (Object.prototype.hasOwnProperty.call(hdrs, k) && hdrs[k] != null) {
        cleanHdrs[String(k)] = String(hdrs[k]);
      }
    }
    r.setAllHTTPHeaderFields(cleanHdrs);
    if (params.body !== undefined && params.body !== null) {
      var bodyStr = typeof params.body === "string" ? params.body : JSON.stringify(params.body);
      r.setHTTPBody(NSData.dataWithStringEncoding(bodyStr, 4));
    }
    NSURLConnection.sendAsynchronousRequestQueueCompletionHandler(r, NSOperationQueue.mainQueue(), function (resp, data, err) {
      if (!agIsNull(err)) {
        var errMsg = "";
        try {
          if (err.localizedDescription != null) errMsg = agStr(err.localizedDescription);
        } catch (eD) {}
        if (!errMsg) errMsg = agStr(err) || String(err);
        agEmitHttpResponse({ reqId: reqId, ok: false, status: 0, error: errMsg });
        return;
      }
      var st = 0;
      try {
        if (!agIsNull(resp)) st = Number(resp.statusCode());
      } catch (eS) {}
      var bodyBase64 = "";
      try {
        if (!agIsNull(data)) bodyBase64 = String(data.base64Encoding() || "");
      } catch (eB) {}
      agEmitHttpResponse({
        reqId: reqId,
        ok: st >= 200 && st < 300,
        status: st,
        bodyBase64: bodyBase64
      });
    });
    return { ok: true, pending: true, reqId: reqId };
  } catch (eReq) {
    return { ok: false, error: String(eReq) };
  }
}

// ---------- 浮窗位置与缩放管理 ----------

function agGetStudyBounds(addon) {
  var study = agGetStudy(addon);
  var b = study && study.view ? study.view.bounds : null;
  var bw = b ? Number(b.width) : 1024;
  var bh = b ? Number(b.height) : 768;
  if (!isFinite(bw) || bw < 320) bw = 1024;
  if (!isFinite(bh) || bh < 320) bh = 768;
  return { width: Math.round(bw), height: Math.round(bh) };
}

function agClampFrame(f, bounds, isMini, isMiniCard) {
  var bw = bounds ? Number(bounds.width) : 1024;
  var bh = bounds ? Number(bounds.height) : 768;
  if (!isFinite(bw) || bw < 320) bw = 1024;
  if (!isFinite(bh) || bh < 320) bh = 768;

  var minW = isMini ? 52 : (isMiniCard ? 300 : 280);
  var minH = isMini ? 52 : (isMiniCard ? 180 : 280);
  var maxW = isMiniCard
    ? Math.max(280, Math.min(820, Math.round(bw - 24)))
    : Math.max(minW, Math.round(bw - 16));
  var topSafeMin = bw >= 700 ? 96 : 48;
  var maxH = isMiniCard
    ? Math.max(180, Math.min(680, Math.round(bh - topSafeMin - 24)))
    : Math.max(minH, Math.round(bh - topSafeMin - 24));
  minW = Math.min(minW, maxW);
  minH = Math.min(minH, maxH);

  var defW = isMiniCard ? 468 : 380;
  var defH = isMiniCard ? 208 : Math.min(700, maxH);
  var w = Math.max(minW, Math.min(maxW, Math.round(Number(f.width != null ? f.width : defW))));
  var h = Math.max(minH, Math.min(maxH, Math.round(Number(f.height != null ? f.height : defH))));
  var x = Math.max(8, Math.min(bw - w - 8, Math.round(Number(f.x != null ? f.x : 16))));
  var y = Math.max(topSafeMin, Math.min(bh - h - 12, Math.round(Number(f.y != null ? f.y : topSafeMin))));
  return { x: x, y: y, width: w, height: h };
}

function agGetPanelBoundsInfo(addon) {
  var bounds = agGetStudyBounds(addon);
  var frame = null;
  try {
    var stBounds = agGetStudy(addon);
    if (agHasVerifiedHybridContainer(stBounds && stBounds.view)) {
      var hf = AG.hybridContainerView.frame;
      if (hf) {
        frame = {
          x: Math.round(Number(hf.x || 0)),
          y: Math.round(Number(hf.y || 0)),
          width: Math.round(Number(hf.width || 0)),
          height: Math.round(Number(hf.height || 0))
        };
      }
    } else if (AG.frame) {
      frame = {
        x: Math.round(Number(AG.frame.x || 0)),
        y: Math.round(Number(AG.frame.y || 0)),
        width: Math.round(Number(AG.frame.width || 0)),
        height: Math.round(Number(AG.frame.height || 0))
      };
    }
  } catch (eGb) {}
  return { ok: true, bounds: bounds, frame: frame, nativeCornerResize: Boolean(AG.nativeCornerResizeActive) };
}

function agClampPanelInBounds(addon, isMiniCard) {
  var bounds = agGetStudyBounds(addon);
  var bw = bounds.width;
  var bh = bounds.height;
  var maxAllowH = Math.max(760, Math.min(1120, Math.round(bh - 56)));
  try {
    if (AG.hybridPanel && typeof AG.hybridPanel.maxContentHeight !== "undefined") {
      if (Number(AG.hybridPanel.maxContentHeight || 0) < maxAllowH) {
        AG.hybridPanel.maxContentHeight = maxAllowH;
      }
    }
  } catch (eMhC) {}

  if (AG.hybridMode && agHasVerifiedHybridContainer(agGetStudy(addon) && agGetStudy(addon).view)) {
    try {
      var cur = AG.hybridContainerView.frame;
      if (cur && Number(cur.width || 0) > 0 && Number(cur.height || 0) > 0) {
        var curW = Math.round(Number(cur.width || 0));
        var curH = Math.round(Number(cur.height || 0));
        var maxScreenW = Math.max(280, Math.round(bw - 16));
        var maxScreenH = Math.max(180, Math.round(bh - 56));
        var nextW = Math.min(curW, maxScreenW);
        var nextH = Math.min(curH, maxScreenH);
        var nextX = Math.max(8, Math.min(bw - nextW - 8, Math.round(Number(cur.x || 0))));
        var nextY = Math.max(40, Math.min(bh - nextH - 12, Math.round(Number(cur.y || 0))));
        var clamped = { x: nextX, y: nextY, width: nextW, height: nextH };
        var needMove =
          Math.abs(clamped.x - Number(cur.x || 0)) > 1 ||
          Math.abs(clamped.y - Number(cur.y || 0)) > 1 ||
          Math.abs(clamped.width - curW) > 1 ||
          Math.abs(clamped.height - curH) > 1;
        if (needMove) {
          agResetResizeTransform(AG.hybridContainerView);
          AG.hybridContainerView.frame = clamped;
        }
        return { ok: true, bounds: bounds, frame: clamped, clamped: needMove };
      }
    } catch (eHc) {}
    return { ok: true, bounds: bounds, frame: null, clamped: false };
  }

  if (!AG.hybridMode && AG.frame && !AG.minimized) {
    var applied = agApplyFrame(addon, AG.frame, false, false, Boolean(isMiniCard));
    if (applied) {
      if (isMiniCard) AG.miniSavedFrame = applied;
      else AG.savedFrame = applied;
    }
    return { ok: true, bounds: bounds, frame: applied || AG.frame, clamped: true };
  }

  return { ok: true, bounds: bounds, frame: AG.frame || null, clamped: false };
}

var AG_DRAG_H = 14;
var AG_CORNER_HOTZONE_W = 44;
var AG_CORNER_HOTZONE_H = 44;

function agGetCornerBlockMetrics(width, height, isMiniCard) {
  var w = Math.max(0, Math.round(Number(width || 0)));
  var h = Math.max(0, Math.round(Number(height || 0)));
  if (isMiniCard) {
    return {
      w: Math.max(40, Math.min(48, Math.floor(w * 0.28))),
      h: Math.max(34, Math.min(40, Math.floor(h * 0.34)))
    };
  }
  // 主窗底栏左下角有 + 轮盘按钮（约距左 18px、距底 16px），将角落缩放热区收紧至真正角点，避免拦截按住滑选
  return {
    w: 16,
    h: 16
  };
}

function agIsPointInResizeHotzone(pt, width, height) {
  if (!pt) return "";
  var w = Number(width || 0);
  var h = Number(height || 0);
  if (!isFinite(w) || !isFinite(h) || w < 120 || h < 120) return "";
  var px = Number(pt.x);
  var py = Number(pt.y);
  if (!isFinite(px) || !isFinite(py)) return "";
  var isMiniCard = Boolean(AG.isMiniMode);
  var zoneW = isMiniCard ? Math.min(AG_CORNER_HOTZONE_W, Math.floor(w * 0.32)) : 16;
  var zoneH = isMiniCard ? Math.min(AG_CORNER_HOTZONE_H, Math.floor(h * 0.38)) : 16;
  if (py >= h - zoneH && py <= h + 8) {
    if (px >= -8 && px <= zoneW) return "sw";
    if (px >= w - zoneW && px <= w + 8) return "se";
  }
  return "";
}

function agGetCornerResizeLimits(bounds, isMiniCard) {
  var bw = bounds ? Number(bounds.width) : 1024;
  var bh = bounds ? Number(bounds.height) : 768;
  if (!isFinite(bw) || bw < 320) bw = 1024;
  if (!isFinite(bh) || bh < 320) bh = 768;
  var minW = isMiniCard ? 300 : 280;
  var minH = isMiniCard ? 180 : 240;
  var maxW = isMiniCard
    ? Math.max(280, Math.min(820, Math.round(bw - 24)))
    : Math.max(minW, Math.round(bw - 16));
  var maxH = isMiniCard
    ? Math.max(180, Math.min(680, Math.round(bh - 72)))
    : Math.max(minH, Math.round(bh - 56));
  minW = Math.min(minW, maxW);
  minH = Math.min(minH, maxH);
  return { bw: bw, bh: bh, minW: minW, minH: minH, maxW: maxW, maxH: maxH };
}

function agComputeCornerResizeFrame(startFrame, tx, ty, corner, bounds, isMiniCard) {
  var lim = agGetCornerResizeLimits(bounds, isMiniCard);
  var sx = Math.round(Number(startFrame.x || 0));
  var sy = Math.round(Number(startFrame.y || 0));
  var sw = Math.round(Number(startFrame.width || (isMiniCard ? 468 : 380)));
  var sh = Math.round(Number(startFrame.height || (isMiniCard ? 208 : 720)));
  var dx = Number(tx || 0);
  var dy = Number(ty || 0);
  var maxHByBottom = Math.max(lim.minH, Math.round(lim.bh - 12 - sy));
  var nextH = Math.max(lim.minH, Math.min(Math.min(lim.maxH, maxHByBottom), Math.round(sh + dy)));
  var nextW;
  var nextX;
  if (corner === "sw") {
    var rightEdge = Math.min(lim.bw - 8, sx + sw);
    var maxWByLeft = Math.max(lim.minW, Math.round(rightEdge - 8));
    nextW = Math.max(lim.minW, Math.min(Math.min(lim.maxW, maxWByLeft), Math.round(sw - dx)));
    nextX = Math.max(8, Math.min(lim.bw - nextW - 8, Math.round(rightEdge - nextW)));
  } else {
    var maxWByRight = Math.max(lim.minW, Math.round(lim.bw - 8 - sx));
    nextW = Math.max(lim.minW, Math.min(Math.min(lim.maxW, maxWByRight), Math.round(sw + dx)));
    nextX = Math.max(8, Math.min(lim.bw - nextW - 8, sx));
  }
  var nextY = Math.max(40, Math.min(lim.bh - nextH - 12, sy));
  return { x: nextX, y: nextY, width: nextW, height: nextH };
}

function agEmitNativePanelResize(payload) {
  if (!payload || typeof payload !== "object") return;
  try {
    if (AG.hybridMode && AG.hybridPanel && typeof AG.hybridPanel.post === "function") {
      AG.hybridPanel.post("native_panel_resize", payload);
      return;
    }
  } catch (eHr) {}
  try {
    if (AG.webView) {
      agEval("window.__mnNativePanelResize && window.__mnNativePanelResize(" + JSON.stringify(payload) + ");");
    }
  } catch (eCr) {}
}

function agSetNativeCornerResizeActive(active, forceEmit) {
  var next = Boolean(active);
  AG.nativeCornerResizeActive = next;
  if (!forceEmit && AG.nativeCornerResizeLastEmit === next) return;
  AG.nativeCornerResizeLastEmit = next;
  agEmitNativePanelResize({ phase: "status", nativeCornerResize: next });
}

function agIsViewMounted(v) {
  try {
    return Boolean(v && !agIsNull(v) && v.superview && !agIsNull(v.superview));
  } catch (e) {
    return false;
  }
}

function agSnapshotSubviews(view) {
  var out = [];
  if (!view || agIsNull(view)) return out;
  try {
    var subs = view.subviews;
    if (!subs || agIsNull(subs)) return out;
    var len = 0;
    if (typeof subs.length === "number") len = subs.length;
    else if (typeof subs.count === "function") len = Number(subs.count()) || 0;
    for (var i = 0; i < len; i++) {
      var item = typeof subs.objectAtIndex === "function" ? subs.objectAtIndex(i) : subs[i];
      if (item && !agIsNull(item)) out.push(item);
    }
  } catch (e) {}
  return out;
}

function agGetViewFrameRect(v) {
  var out = { x: 0, y: 0, width: 0, height: 0 };
  if (!v || agIsNull(v)) return out;
  try {
    var f = v.frame || v;
    if (!f) return out;
    out.x = Number(f.x || 0);
    out.y = Number(f.y || 0);
    out.width = Number(f.width || 0);
    out.height = Number(f.height || 0);
  } catch (e) {}
  if (!isFinite(out.x)) out.x = 0;
  if (!isFinite(out.y)) out.y = 0;
  if (!isFinite(out.width)) out.width = 0;
  if (!isFinite(out.height)) out.height = 0;
  return out;
}

function agGetHybridContainerRoot(v, studyView) {
  if (!v || agIsNull(v) || !studyView || agIsNull(studyView)) return null;
  if (agIsDescendantOf(v, studyView)) return studyView;
  try {
    var win = studyView.window;
    if (win && !agIsNull(win) && win !== studyView && agIsDescendantOf(v, win)) return win;
  } catch (eW) {}
  return null;
}

function agIsFullScreenLikeView(v, studyView, allowLargeVerified) {
  if (!v || agIsNull(v)) return true;
  if (studyView && v === studyView) return true;
  try {
    var sb = agGetViewFrameRect(studyView && studyView.bounds ? studyView.bounds : studyView);
    var fr = agGetViewFrameRect(v);
    var bw = sb.width;
    var bh = sb.height;
    if (allowLargeVerified) {
      if (bw > 0 && bh > 0 && fr.width >= bw - 2 && fr.height >= bh - 2) return true;
      return false;
    }
    if (bw > 0 && bh > 0 && fr.width >= bw * 0.95 && fr.height >= bh * 0.95) return true;
    if (bw > 0 && bh > 0 && fr.width >= bw - 16 && fr.height >= bh - 40) return true;
  } catch (e) {}
  return false;
}

function agIsDescendantOf(node, ancestor) {
  if (!node || agIsNull(node) || !ancestor || agIsNull(ancestor)) return false;
  var cur = node;
  for (var depth = 0; depth < 16 && cur && !agIsNull(cur); depth++) {
    var sup = cur.superview;
    if (!sup || agIsNull(sup)) return false;
    if (sup === ancestor) return true;
    cur = sup;
  }
  return false;
}

function agGetHybridDirectViews(hp) {
  var out = [];
  if (!hp) return out;
  var paths = ["view", "webView", "panelView", "containerView", "controller.view", "viewController.view"];
  for (var i = 0; i < paths.length; i++) {
    var parts = paths[i].split(".");
    var cur = hp;
    for (var j = 0; j < parts.length && cur; j++) {
      try { cur = cur[parts[j]]; } catch (e) { cur = null; }
    }
    if (cur && !agIsNull(cur)) {
      var dup = false;
      for (var k = 0; k < out.length; k++) {
        if (out[k] === cur) { dup = true; break; }
      }
      if (!dup) out.push(cur);
    }
  }
  return out;
}

function agIsWebViewLike(v, hp) {
  if (!v || agIsNull(v)) return false;
  try {
    if (hp && hp.webView && v === hp.webView) return true;
    var str = "";
    try { str = String(v.className || "") + " " + String(v); } catch (eS) { str = ""; }
    if (/WKWebView|UIWebView/.test(str)) return true;
    if (typeof v.evaluateJavaScript === "function" ||
        typeof v.stringByEvaluatingJavaScriptFromString === "function" ||
        typeof v.loadHTMLString === "function") return true;
  } catch (e) {}
  return false;
}

function agCountWebViewsInSubtree(root, hp, maxDepth) {
  if (!root || agIsNull(root)) return 0;
  var depthLimit = typeof maxDepth === "number" ? maxDepth : 6;
  var stack = [{ v: root, d: 0 }];
  var seen = [];
  var count = 0;
  while (stack.length > 0 && seen.length < 120) {
    var item = stack.pop();
    var v = item.v;
    if (!v || agIsNull(v)) continue;
    var dup = false;
    for (var i = 0; i < seen.length; i++) {
      if (seen[i] === v) { dup = true; break; }
    }
    if (dup) continue;
    seen.push(v);
    if (agIsWebViewLike(v, hp)) count++;
    if (item.d < depthLimit) {
      var subs = agSnapshotSubviews(v);
      for (var j = subs.length - 1; j >= 0; j--) {
        stack.push({ v: subs[j], d: item.d + 1 });
      }
    }
  }
  return count;
}

function agIsPlausibleFloatingPanelView(v, studyView, allowLargeVerified) {
  if (!agIsViewMounted(v)) return false;
  if (!studyView || agIsNull(studyView) || v === studyView) return false;
  var root = agGetHybridContainerRoot(v, studyView);
  if (!root || v === root) return false;
  if (agIsFullScreenLikeView(v, root, allowLargeVerified)) return false;
  var fr = agGetViewFrameRect(v);
  if (fr.width < 120 || fr.height < 100) return false;
  return true;
}

function agIsSafeExclusiveHybridContainer(v, studyView, hp, allowLargeVerified) {
  if (!agIsPlausibleFloatingPanelView(v, studyView, allowLargeVerified)) return false;
  var direct = agGetHybridDirectViews(hp);
  if (direct.length > 0) {
    var linked = false;
    for (var i = 0; i < direct.length; i++) {
      if (direct[i] === v || agIsDescendantOf(direct[i], v)) { linked = true; break; }
    }
    if (!linked) return false;
  }
  if (agCountWebViewsInSubtree(v, hp, 6) > 1) return false;
  if (AG.panel && (v === AG.panel || agIsDescendantOf(AG.panel, v))) return false;
  if (AG.webView && (v === AG.webView || agIsDescendantOf(AG.webView, v))) return false;
  return true;
}

function agFindExclusiveContainerFromView(startView, studyView, hp) {
  if (!startView || agIsNull(startView) || !studyView || agIsNull(studyView)) return null;
  var win = null;
  try { win = studyView.window; } catch (eWin) { win = null; }
  var best = null;
  var cur = startView;
  for (var depth = 0; depth < 12 && cur && !agIsNull(cur); depth++) {
    if (cur === studyView || (win && cur === win)) break;
    var root = agGetHybridContainerRoot(cur, studyView) || studyView;
    if (agIsFullScreenLikeView(cur, root, false)) break;
    if (agCountWebViewsInSubtree(cur, hp, 6) > 1) break;
    if (agIsSafeExclusiveHybridContainer(cur, studyView, hp, false)) best = cur;
    var sup = cur.superview;
    if (!sup || agIsNull(sup)) break;
    cur = sup;
  }
  return best;
}

function agSnapshotViewTree(studyView, maxDepth) {
  var out = [];
  if (!studyView || agIsNull(studyView)) return out;
  var limit = typeof maxDepth === "number" ? maxDepth : 5;
  var queue = [{ v: studyView, d: 0, maxD: limit }];
  try {
    var win = studyView.window;
    if (win && !agIsNull(win) && win !== studyView) {
      queue.push({ v: win, d: 0, maxD: Math.min(limit, 3) });
    }
  } catch (eWinSnap) {}
  while (queue.length > 0 && out.length < 360) {
    var item = queue.shift();
    var subs = agSnapshotSubviews(item.v);
    for (var i = 0; i < subs.length && out.length < 360; i++) {
      var child = subs[i];
      var dup = false;
      for (var dIdx = 0; dIdx < out.length; dIdx++) {
        if (out[dIdx] === child) { dup = true; break; }
      }
      if (dup) continue;
      out.push(child);
      if (item.d + 1 < item.maxD) queue.push({ v: child, d: item.d + 1, maxD: item.maxD });
    }
  }
  return out;
}

function agCaptureHybridContainer(hp, studyView, beforeSnapshot) {
  var fail = { view: null, verified: false };
  if (!studyView || agIsNull(studyView)) return fail;
  try {
    var direct = agGetHybridDirectViews(hp);
    for (var i = 0; i < direct.length; i++) {
      var best = agFindExclusiveContainerFromView(direct[i], studyView, hp);
      if (best) return { view: best, verified: true };
    }
  } catch (e1) {}
  if (beforeSnapshot && beforeSnapshot.length > 0) {
    try {
      var before = beforeSnapshot;
      var after = agSnapshotViewTree(studyView, 5);
      var added = [];
      for (var j = 0; j < after.length; j++) {
        var cand = after[j];
        var existed = false;
        for (var k = 0; k < before.length; k++) {
          if (before[k] === cand) { existed = true; break; }
        }
        if (!existed) added.push(cand);
      }
      var roots = [];
      for (var m = 0; m < added.length; m++) {
        var node = added[m];
        var parentInAdded = false;
        var sup = node.superview;
        while (sup && !agIsNull(sup)) {
          for (var n = 0; n < added.length; n++) {
            if (added[n] === sup) { parentInAdded = true; break; }
          }
          if (parentInAdded) break;
          var next = sup.superview;
          if (!next || agIsNull(next)) break;
          sup = next;
        }
        if (!parentInAdded) roots.push(node);
      }
      if (roots.length === 1 && agIsSafeExclusiveHybridContainer(roots[0], studyView, hp, false)) {
        return { view: roots[0], verified: true };
      }
    } catch (e2) {}
  }
  return fail;
}

function agReleaseHybridContainerSafe(unhideIfHiddenByUs) {
  agResetHybridResizeHandles();
  if (unhideIfHiddenByUs && AG.hybridHiddenByUs && AG.hybridContainerView) {
    try { AG.hybridContainerView.hidden = false; } catch (eUnhide) {}
  }
  AG.hybridContainerView = null;
  AG.hybridContainerVerified = false;
  AG.hybridHiddenByUs = false;
}

function agHasVerifiedHybridContainer(studyView) {
  var v = AG.hybridContainerView;
  if (v) {
    var study = studyView || AG.hybridStudyView;
    if (!AG.hybridMode || !AG.hybridPanel || !AG.hybridContainerVerified ||
        !agIsSafeExclusiveHybridContainer(v, study, AG.hybridPanel, true)) {
      agReleaseHybridContainerSafe(true);
      return false;
    }
  }
  return Boolean(AG.hybridMode && AG.hybridPanel && AG.hybridContainerVerified && AG.hybridContainerView);
}

function agBringViewToFront(studyView, v) {
  if (!v || agIsNull(v)) return;
  try {
    var parent = (v.superview && !agIsNull(v.superview)) ? v.superview : studyView;
    if (parent && !agIsNull(parent) && typeof parent.bringSubviewToFront === "function") {
      parent.bringSubviewToFront(v);
    }
  } catch (e) {}
}

function agPanelVisible() {
  if (AG.hybridMode) return Boolean(AG.hybridVisible);
  if (AG.panel) return !AG.panel.hidden;
  return !!(AG.webView && !AG.webView.hidden);
}

function agApplyFrame(addon, f, isMini, moveOnly, isMiniCard) {
  if (!AG.webView) return null;
  var study = agGetStudy(addon);
  var bounds = study && study.view ? study.view.bounds : null;
  var clamped = agClampFrame(f, bounds, isMini, Boolean(isMiniCard));
  AG.frame = clamped;
  if (AG.panel) {
    agResetResizeTransform(AG.panel);
    AG.panel.frame = clamped;
    if (moveOnly) return clamped;
    try { AG.panel.layer.cornerRadius = isMini ? 26 : 14; } catch (e0) {}
    AG.webView.frame = { x: 0, y: 0, width: clamped.width, height: clamped.height };
    if (isMini) {
      if (AG.dragBar) AG.dragBar.hidden = true;
      if (AG.resizeHandle) AG.resizeHandle.hidden = true;
      if (AG.resizeHandleSW) AG.resizeHandleSW.hidden = true;
      if (AG.panResizeCorner) { try { AG.panResizeCorner.enabled = false; } catch (ePrc0) {} }
      if (AG.panMove) { try { AG.panMove.enabled = false; } catch (ePm0) {} }
      if (AG.orbPan) { try { AG.orbPan.enabled = true; } catch (e1) {} }
    } else {
      if (AG.dragBar) {
        AG.dragBar.hidden = false;
        var leftSafe = 92;
        var rightSafe = 136;
        var barW = Math.max(60, clamped.width - leftSafe - rightSafe);
        AG.dragBar.frame = { x: leftSafe, y: 0, width: barW, height: AG_DRAG_H };
        if (AG.dragPill) {
          AG.dragPill.frame = { x: Math.round((barW - 34) / 2), y: 4, width: 34, height: 3 };
        }
        agBringViewToFront(AG.panel, AG.dragBar);
      }
      var cm = agGetCornerBlockMetrics(clamped.width, clamped.height, Boolean(isMiniCard));
      if (AG.resizeHandleSW) {
        AG.resizeHandleSW.hidden = false;
        AG.resizeHandleSW.frame = { x: 0, y: clamped.height - cm.h, width: cm.w, height: cm.h };
        agBringViewToFront(AG.panel, AG.resizeHandleSW);
      }
      if (AG.resizeHandle) {
        AG.resizeHandle.hidden = false;
        AG.resizeHandle.frame = { x: clamped.width - cm.w, y: clamped.height - cm.h, width: cm.w, height: cm.h };
        agBringViewToFront(AG.panel, AG.resizeHandle);
      }
      if (AG.panResizeCorner) { try { AG.panResizeCorner.enabled = true; } catch (ePrc1) {} }
      if (AG.panMove) { try { AG.panMove.enabled = true; } catch (ePm1) {} }
      if (AG.orbPan) { try { AG.orbPan.enabled = false; } catch (e2) {} }
    }
  } else {
    AG.webView.frame = clamped;
    if (!moveOnly) {
      try { AG.webView.layer.cornerRadius = isMini ? 26 : 14; } catch (e3) {}
    }
  }
  return clamped;
}

function agHandlePreset(addon, preset) {
  var study = agGetStudy(addon);
  var b = study && study.view ? study.view.bounds : { width: 1024, height: 768 };
  var bw = Number(b.width || 1024);
  var bh = Number(b.height || 768);

  if (preset === "mini") {
    if (!AG.minimized && !AG.miniCardMode && AG.frame && Number(AG.frame.width || 0) >= 220 && Number(AG.frame.height || 0) >= 260) {
      AG.savedFrame = {
        x: AG.frame.x,
        y: AG.frame.y,
        width: AG.frame.width,
        height: AG.frame.height
      };
    }
    AG.minimized = true;
    AG.miniCardMode = false;
    var curY = AG.frame ? AG.frame.y : 120;
    var miniF = agApplyFrame(addon, { x: bw - 66, y: curY, width: 52, height: 52 }, true);
    return { ok: true, frame: miniF, minimized: true };
  }

  if (preset === "restore") {
    AG.minimized = false;
    AG.miniCardMode = false;
    var hasValidSaved =
      AG.savedFrame &&
      Number(AG.savedFrame.width || 0) >= 220 &&
      Number(AG.savedFrame.height || 0) >= 260;
    var back = hasValidSaved
      ? AG.savedFrame
      : {
          x: Math.max(12, bw - 380 - 16),
          y: bw >= 700 ? 96 : 64,
          width: Math.min(380, bw - 32),
          height: Math.min(680, Math.max(360, bh - 180))
        };
    var restF = agApplyFrame(addon, back, false);
    AG.savedFrame = restF;
    return { ok: true, frame: restF, minimized: false };
  }

  AG.minimized = false;
  if (preset === "mini_card") {
    AG.miniCardMode = true;
    var miniTarget = AG.miniSavedFrame
      ? {
          x: AG.miniSavedFrame.x,
          y: AG.miniSavedFrame.y,
          width: AG.miniSavedFrame.width,
          height: AG.miniSavedFrame.height
        }
      : {
          x: Math.max(12, Math.round((bw - Math.min(468, bw - 28)) / 2)),
          y: 56,
          width: Math.min(468, bw - 28),
          height: Math.min(208, bh - 84)
        };
    var appliedMini = agApplyFrame(addon, miniTarget, false, false, true);
    AG.miniSavedFrame = appliedMini;
    return { ok: true, frame: appliedMini, minimized: false };
  }

  AG.miniCardMode = false;
  var target;
  if (preset === "narrow") {
    var nw = Math.min(350, bw - 32);
    var nh = Math.min(740, bh - 96);
    target = { x: bw - nw - 14, y: 60, width: nw, height: nh };
  } else if (preset === "wide") {
    var ww = Math.min(520, bw - 32);
    var wh = Math.min(820, bh - 84);
    target = { x: bw - ww - 14, y: 54, width: ww, height: wh };
  } else if (preset === "half") {
    var hw = Math.max(360, Math.round(bw * 0.5));
    var hh = bh - 76;
    target = { x: bw - hw - 10, y: 52, width: hw, height: hh };
  } else if (preset === "left") {
    var lw = Math.min(380, bw - 32);
    var lh = Math.min(760, bh - 96);
    target = { x: 14, y: 60, width: lw, height: lh };
  } else {
    target = AG.frame || { x: bw - 396, y: 64, width: 380, height: 720 };
  }
  var applied = agApplyFrame(addon, target, false);
  AG.savedFrame = applied;
  return { ok: true, frame: applied, minimized: false };
}

// ---------- 演示模式（Tour）窗口临时放大与退出恢复（不污染 savedFrame / miniSavedFrame）----------

function agCopyFrameRect(f) {
  if (!f) return null;
  var w = Math.round(Number(f.width || 0));
  var h = Math.round(Number(f.height || 0));
  if (!isFinite(w) || !isFinite(h) || w <= 0 || h <= 0) return null;
  var x = Math.round(Number(f.x || 0));
  var y = Math.round(Number(f.y || 0));
  return {
    x: isFinite(x) ? x : 16,
    y: isFinite(y) ? y : 64,
    width: w,
    height: h
  };
}

function agClampRectInStudyBounds(rect, bounds) {
  var bw = bounds && isFinite(Number(bounds.width)) && Number(bounds.width) >= 320 ? Math.round(Number(bounds.width)) : 1024;
  var bh = bounds && isFinite(Number(bounds.height)) && Number(bounds.height) >= 320 ? Math.round(Number(bounds.height)) : 768;
  var sideSafe = 8;
  var topSafe = 40;
  var bottomSafe = 12;
  var maxW = Math.max(240, bw - sideSafe * 2);
  var maxH = Math.max(160, bh - topSafe - bottomSafe);
  var w = Math.max(52, Math.min(maxW, Math.round(Number(rect.width || 380))));
  var h = Math.max(52, Math.min(maxH, Math.round(Number(rect.height || 720))));
  var x = Math.max(sideSafe, Math.min(bw - w - sideSafe, Math.round(Number(rect.x || 16))));
  var y = Math.max(topSafe, Math.min(bh - h - bottomSafe, Math.round(Number(rect.y || 64))));
  return { x: x, y: y, width: w, height: h };
}

function agComputeTourTargetFrame(bounds) {
  var bw = bounds && isFinite(Number(bounds.width)) && Number(bounds.width) >= 320 ? Math.round(Number(bounds.width)) : 1024;
  var bh = bounds && isFinite(Number(bounds.height)) && Number(bounds.height) >= 320 ? Math.round(Number(bounds.height)) : 768;
  var sideSafe = 16;
  var topSafe = 44;
  var bottomSafe = 16;
  var availW = Math.max(300, bw - sideSafe * 2);
  var availH = Math.max(260, bh - topSafe - bottomSafe);
  var wRatio = bw < 760 ? 0.92 : 0.88;
  var desiredW = Math.round(bw * wRatio);
  var desiredH = Math.round(bh * 0.84);
  var targetW = Math.min(availW, Math.min(1180, Math.max(Math.min(availW, 640), desiredW)));
  var targetH = Math.min(availH, Math.min(900, Math.max(Math.min(availH, 520), desiredH)));
  var targetX = Math.max(sideSafe, Math.min(bw - targetW - sideSafe, Math.round((bw - targetW) / 2)));
  var targetY = Math.max(topSafe, Math.min(bh - targetH - bottomSafe, Math.round((bh - targetH) / 2)));
  return { x: targetX, y: targetY, width: targetW, height: targetH };
}

function agEnterTourWindow(addon, params) {
  var opts = params && typeof params === "object" ? params : {};
  var repositionOnly = Boolean(opts.repositionOnly);
  var bounds = agGetStudyBounds(addon);
  if (repositionOnly && !AG.tourWindowActive) {
    return { ok: false, active: false, inactive: true, bounds: bounds };
  }
  var target = agComputeTourTargetFrame(bounds);

  if (AG.hybridMode) {
    if (!AG.tourWindowActive) {
      var prevHybridFrame = null;
      try {
        var stTourSnap = agGetStudy(addon);
        if (agHasVerifiedHybridContainer(stTourSnap && stTourSnap.view)) {
          prevHybridFrame = agCopyFrameRect(AG.hybridContainerView.frame);
        } else {
          agResetHybridResizeHandles();
        }
      } catch (eTourSnapH) {}
      var prevMaxH = null;
      try {
        if (AG.hybridPanel && typeof AG.hybridPanel.maxContentHeight !== "undefined") {
          var mhVal = Number(AG.hybridPanel.maxContentHeight);
          if (isFinite(mhVal) && mhVal > 0) prevMaxH = mhVal;
        }
      } catch (eTourMhSnap) {}
      AG.tourWindowPrev = {
        mode: "hybrid",
        frame: prevHybridFrame,
        maxContentHeight: prevMaxH,
        hybridDockedInbox: Boolean(AG.hybridDockedInbox)
      };
      AG.tourWindowActive = true;
    }

    try {
      if (AG.hybridPanel && typeof AG.hybridPanel.maxContentHeight !== "undefined") {
        var tourMaxH = Math.max(target.height, Math.min(1120, Math.round(bounds.height - 56)));
        AG.hybridPanel.maxContentHeight = tourMaxH;
      }
    } catch (eTourMhSet) {}

    AG.hybridDockedInbox = false;

    try {
      var stTour = agGetStudy(addon);
      if (agHasVerifiedHybridContainer(stTour && stTour.view)) {
        agResetResizeTransform(AG.hybridContainerView);
        AG.hybridContainerView.frame = target;
        if (stTour && stTour.view) {
          agBringViewToFront(stTour.view, AG.hybridContainerView);
        }
      } else {
        agResetHybridResizeHandles();
      }
    } catch (eTourApplyH) {}

    return {
      ok: true,
      mode: "hybrid",
      active: true,
      frame: target,
      bounds: bounds,
      prevFrame: AG.tourWindowPrev ? AG.tourWindowPrev.frame : null,
      prevDockedInbox: AG.tourWindowPrev ? Boolean(AG.tourWindowPrev.hybridDockedInbox) : false
    };
  }

  if (!AG.tourWindowActive) {
    var prevClassicFrame = agCopyFrameRect(AG.frame || (AG.webView ? AG.webView.frame : null));
    AG.tourWindowPrev = {
      mode: "classic",
      frame: prevClassicFrame,
      minimized: Boolean(AG.minimized),
      miniCardMode: Boolean(AG.miniCardMode)
    };
    AG.tourWindowActive = true;
  }

  AG.minimized = false;
  AG.miniCardMode = false;
  var appliedTour = agApplyFrame(addon, target, false, false, false);
  return {
    ok: true,
    mode: "classic",
    active: true,
    frame: appliedTour || target,
    bounds: bounds,
    prevFrame: AG.tourWindowPrev ? AG.tourWindowPrev.frame : null,
    prevMinimized: AG.tourWindowPrev ? Boolean(AG.tourWindowPrev.minimized) : false,
    prevMiniCardMode: AG.tourWindowPrev ? Boolean(AG.tourWindowPrev.miniCardMode) : false
  };
}

function agExitTourWindow(addon, params) {
  var opts = params && typeof params === "object" ? params : {};
  var bounds = agGetStudyBounds(addon);

  if (opts.repositionFrame && !AG.tourWindowActive) {
    var repRect = agCopyFrameRect(opts.repositionFrame);
    var stRep = agGetStudy(addon);
    if (AG.hybridMode && repRect && agHasVerifiedHybridContainer(stRep && stRep.view)) {
      var clampedRep = agClampRectInStudyBounds(repRect, bounds);
      try {
        agResetResizeTransform(AG.hybridContainerView);
        AG.hybridContainerView.frame = clampedRep;
      } catch (eTourRep) {}
      return { ok: true, mode: "hybrid", active: false, repositioned: true, frame: clampedRep, bounds: bounds };
    }
    return { ok: true, mode: AG.hybridMode ? "hybrid" : "classic", active: false, bounds: bounds };
  }

  if (!AG.tourWindowActive && !AG.tourWindowPrev) {
    return { ok: true, mode: AG.hybridMode ? "hybrid" : "classic", active: false, alreadyRestored: true, bounds: bounds };
  }

  var prev = AG.tourWindowPrev;
  AG.tourWindowActive = false;
  AG.tourWindowPrev = null;

  if (AG.hybridMode) {
    var wasDocked = Boolean(prev && prev.hybridDockedInbox);
    AG.hybridDockedInbox = wasDocked;
    try {
      if (AG.hybridPanel && typeof AG.hybridPanel.maxContentHeight !== "undefined") {
        if (prev && prev.maxContentHeight != null && isFinite(Number(prev.maxContentHeight))) {
          AG.hybridPanel.maxContentHeight = Number(prev.maxContentHeight);
        }
      }
    } catch (eTourMhBack) {}

    var restoredHybrid = null;
    if (prev && prev.frame) {
      restoredHybrid = agClampRectInStudyBounds(prev.frame, bounds);
      try {
        var stBack = agGetStudy(addon);
        if (agHasVerifiedHybridContainer(stBack && stBack.view)) {
          agResetResizeTransform(AG.hybridContainerView);
          AG.hybridContainerView.frame = restoredHybrid;
        } else {
          agResetHybridResizeHandles();
        }
      } catch (eTourBackH) {}
    }

    return {
      ok: true,
      mode: "hybrid",
      active: false,
      restored: true,
      frame: restoredHybrid,
      bounds: bounds,
      prevDockedInbox: wasDocked
    };
  }

  var backMin = Boolean(prev && prev.minimized);
  var backMiniCard = Boolean(prev && prev.miniCardMode);
  AG.minimized = backMin;
  AG.miniCardMode = backMiniCard;
  var fallbackClassic = {
    x: Math.max(12, bounds.width - 380 - 16),
    y: 64,
    width: Math.min(380, bounds.width - 32),
    height: Math.min(740, bounds.height - 96)
  };
  var backFrame = (prev && prev.frame)
    || (backMiniCard ? AG.miniSavedFrame : AG.savedFrame)
    || fallbackClassic;
  var appliedBack = agApplyFrame(addon, backFrame, backMin, false, backMiniCard);
  return {
    ok: true,
    mode: "classic",
    active: false,
    restored: true,
    frame: appliedBack || backFrame,
    bounds: bounds,
    minimized: backMin,
    miniCardMode: backMiniCard
  };
}

// ---------- 二进制文件分片写入与导入当前学习集（防 iPadOS 长 PDF 闪退）----------

function agSanitizeBinaryFilename(filename) {
  var cleanName = agStr(filename)
    .replace(/[\\/:*?"<>|\r\n]/g, "_")
    .replace(/^\.+/, "")
    .trim();
  if (!cleanName) cleanName = "MNAgent-export.pdf";
  if (!/\.[A-Za-z0-9]{1,8}$/.test(cleanName)) cleanName += ".pdf";
  return cleanName;
}

function agDecodeBase64Data(b64) {
  if (!b64) return null;
  var clean = String(b64).replace(/\s+/g, "");
  if (!clean) return null;
  var bData = null;
  // 禁止对 NSData 等 Foundation 抽象类簇直接 alloc：否则 _NSPlaceholderData 留在 JSC 包装表会在 GC 线程触发 NSRequestConcreteImplementation SIGABRT
  try {
    if (!bData && typeof NSData !== "undefined" && typeof NSData.dataWithBase64EncodedString === "function") {
      bData = NSData.dataWithBase64EncodedString(clean);
    }
  } catch (e1) {}
  try {
    if (
      !bData &&
      typeof NSURL !== "undefined" &&
      typeof NSURL.URLWithString === "function" &&
      typeof NSData !== "undefined" &&
      typeof NSData.dataWithContentsOfURL === "function"
    ) {
      var chunkLen = 262144; // 256KB（4 的整数倍），防止大文件单次 data URL 触发 Foundation OOM
      if (clean.length <= chunkLen) {
        bData = NSData.dataWithContentsOfURL(NSURL.URLWithString("data:application/octet-stream;base64," + clean));
      } else if (typeof NSMutableData !== "undefined" && typeof NSMutableData.data === "function") {
        var combined = NSMutableData.data();
        var okAll = Boolean(combined && typeof combined.appendData === "function");
        for (var off = 0; okAll && off < clean.length; off += chunkLen) {
          var part = clean.slice(off, off + chunkLen);
          var piece = NSData.dataWithContentsOfURL(NSURL.URLWithString("data:application/octet-stream;base64," + part));
          if (!piece) {
            okAll = false;
            break;
          }
          combined.appendData(piece);
        }
        if (okAll) bData = combined;
      } else if (clean.length <= 524288) {
        bData = NSData.dataWithContentsOfURL(NSURL.URLWithString("data:application/octet-stream;base64," + clean));
      }
    }
  } catch (e3) {}
  return bData;
}

function agGetFileManager() {
  try {
    if (typeof NSFileManager !== "undefined" && typeof NSFileManager.defaultManager === "function") {
      return NSFileManager.defaultManager();
    }
  } catch (eFm) {}
  return null;
}

function agRemoveFileSilent(filePath) {
  if (!filePath) return;
  try {
    var fm = agGetFileManager();
    if (!fm) return;
    if (typeof fm.removeItemAtPathError === "function") {
      fm.removeItemAtPathError(filePath, null);
    } else if (typeof fm.removeItemAtPath === "function") {
      fm.removeItemAtPath(filePath);
    }
  } catch (eRm) {}
}

function agUniqueDocumentTarget(dir, cleanName) {
  var candidateName = cleanName;
  var candidatePath = dir + "/" + candidateName;
  try {
    var fm = agGetFileManager();
    if (fm && typeof fm.fileExistsAtPath === "function" && fm.fileExistsAtPath(candidatePath)) {
      var dotIdx = cleanName.lastIndexOf(".");
      var stem = dotIdx > 0 ? cleanName.slice(0, dotIdx) : cleanName;
      var ext = dotIdx > 0 ? cleanName.slice(dotIdx) : ".pdf";
      var suffix = "_" + Date.now().toString(36).slice(-5);
      candidateName = stem.slice(0, 42) + suffix + ext;
      candidatePath = dir + "/" + candidateName;
    }
  } catch (eUq) {}
  return { filename: candidateName, path: candidatePath };
}

function agCleanupUploadSlot(slot) {
  if (!slot) return;
  try {
    if (slot.fileHandle && typeof slot.fileHandle.closeFile === "function") {
      slot.fileHandle.closeFile();
    }
  } catch (eClose) {}
  slot.fileHandle = null;
  if (slot.tempPath) {
    agRemoveFileSilent(slot.tempPath);
    slot.tempPath = null;
  }
  slot.mutableData = null;
  slot.chunks = null;
}

function agScheduleDeferredAction(delaySec, fn) {
  try {
    if (typeof NSTimer !== "undefined" && typeof NSTimer.scheduledTimerWithTimeInterval === "function") {
      NSTimer.scheduledTimerWithTimeInterval(delaySec, false, function () {
        try {
          fn();
        } catch (eDef) {}
      });
      return true;
    }
  } catch (eTimer) {}
  try {
    fn();
  } catch (eSync) {}
  return false;
}

function agSaveBinaryFile(filename, base64) {
  var b64 = agStr(base64).replace(/^data:[^;]+;base64,/, "").replace(/\s+/g, "");
  if (!b64) return { ok: false, error: "导出文件内容为空" };
  var cleanName = agSanitizeBinaryFilename(filename);
  try {
    var dir = String(Application.sharedInstance().documentPath);
    var target = agUniqueDocumentTarget(dir, cleanName);
    var bData = agDecodeBase64Data(b64);
    if (!bData) {
      return { ok: false, error: "当前系统不支持二进制 Base64 解码写入" };
    }
    var wrote = !!bData.writeToFileAtomically(target.path, true);
    bData = null;
    return {
      ok: wrote,
      filename: target.filename,
      path: target.path,
      error: wrote ? undefined : "写入本地 PDF 文件失败"
    };
  } catch (eSave) {
    return { ok: false, error: "保存 PDF 异常: " + String(eSave) };
  }
}

function agImportSavedPdfToStudySet(addon, filePath, filename, requestedTopicId) {
  var now = Date.now();
  if (AG.pdfImportBusy || now < (AG.pdfImportCooldownUntil || 0)) {
    return {
      ok: false,
      savedToFiles: true,
      filename: filename,
      path: filePath,
      error: "正在导入学习集，请稍候再试"
    };
  }
  AG.pdfImportBusy = true;
  try {
    var app = Application.sharedInstance();
    var docMd5 = "";
    if (app && typeof app.importDocument === "function") {
      try {
        docMd5 = agStr(app.importDocument(filePath)).trim();
      } catch (eImp1) {}
      if (!docMd5) {
        try {
          docMd5 = agStr(app.importDocument("file://" + filePath)).trim();
        } catch (eImp2) {}
      }
    }
    if (!docMd5) {
      AG.pdfImportBusy = false;
      return {
        ok: false,
        savedToFiles: true,
        filename: filename,
        path: filePath,
        error: "已写入 MarginNote 5 目录，但未能自动导入文档库，请在文档库中手动添加"
      };
    }
    var study = agGetStudy(addon);
    var topicId =
      agStr(requestedTopicId).trim() ||
      (study && study.notebookController ? agStr(study.notebookController.notebookId) : "") ||
      AG.topicId;
    if (topicId && study && typeof study.openNotebookAndDocument === "function") {
      // Decouple native UI/DB refresh from synchronous WKWebView message callback to prevent iPadOS re-entrancy crashes
      agScheduleDeferredAction(0.15, function () {
        try {
          var s2 = agGetStudy(addon);
          if (s2 && typeof s2.openNotebookAndDocument === "function") {
            s2.openNotebookAndDocument(topicId, docMd5);
          }
          agSafeRefreshDB(topicId);
          agShowHud(addon, "已导入当前学习集", 2.0);
        } finally {
          AG.pdfImportBusy = false;
          AG.pdfImportCooldownUntil = Date.now() + 1200;
        }
      });
      return {
        ok: true,
        docMd5: docMd5,
        topicId: topicId,
        filename: filename,
        path: filePath,
        openedInStudySet: true
      };
    }
    AG.pdfImportBusy = false;
    AG.pdfImportCooldownUntil = Date.now() + 800;
    agShowHud(addon, "已导入文档库", 2.0);
    return {
      ok: true,
      docMd5: docMd5,
      topicId: topicId || null,
      filename: filename,
      path: filePath,
      openedInStudySet: false
    };
  } catch (eImp) {
    AG.pdfImportBusy = false;
    return {
      ok: false,
      savedToFiles: true,
      filename: filename,
      path: filePath,
      error: "导入学习集异常: " + String(eImp)
    };
  }
}

function agOpenStudyDocument(addon, params) {
  var docMd5 = agStr(params && params.docMd5).trim();
  if (!docMd5) return { ok: false, error: "缺少 docMd5" };
  var study = agGetStudy(addon);
  var topicId =
    agStr(params && params.topicId).trim() ||
    (study && study.notebookController ? agStr(study.notebookController.notebookId) : "") ||
    AG.topicId;
  if (!topicId || !study || typeof study.openNotebookAndDocument !== "function") {
    return { ok: false, error: "当前未打开学习集" };
  }
  agScheduleDeferredAction(0.08, function () {
    var s2 = agGetStudy(addon);
    if (s2 && typeof s2.openNotebookAndDocument === "function") {
      s2.openNotebookAndDocument(topicId, docMd5);
    }
    agSafeRefreshDB(topicId);
  });
  return { ok: true, docMd5: docMd5, topicId: topicId };
}

function agImportPdfToStudySet(addon, params) {
  var saved = agSaveBinaryFile(agStr(params && params.filename), agStr(params && params.base64));
  if (!saved.ok) return saved;
  return agImportSavedPdfToStudySet(addon, saved.path, saved.filename, params && params.topicId);
}

function agBinaryUploadStart(params) {
  var uploadId = agStr(params && params.uploadId).trim();
  if (!uploadId) return { ok: false, error: "缺少 uploadId" };
  if (!AG.binaryUploads) AG.binaryUploads = {};
  var now = Date.now();
  for (var k in AG.binaryUploads) {
    if (AG.binaryUploads[k] && now - (AG.binaryUploads[k].createdAt || 0) > 600000) {
      agCleanupUploadSlot(AG.binaryUploads[k]);
      delete AG.binaryUploads[k];
    }
  }
  var cleanName = agSanitizeBinaryFilename(params && params.filename);
  var dir = String(Application.sharedInstance().documentPath);
  var safeId = uploadId.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40) || String(now);
  var tempPath = dir + "/.mnagent_tmp_" + safeId + ".pdf";
  var fileHandle = null;
  try {
    var fm = agGetFileManager();
    if (
      fm &&
      typeof fm.createFileAtPathContentsAttributes === "function" &&
      typeof NSFileHandle !== "undefined" &&
      typeof NSFileHandle.fileHandleForWritingAtPath === "function"
    ) {
      var emptyData = typeof NSData !== "undefined" && typeof NSData.data === "function" ? NSData.data() : null;
      if (fm.createFileAtPathContentsAttributes(tempPath, emptyData, null)) {
        fileHandle = NSFileHandle.fileHandleForWritingAtPath(tempPath);
      }
    }
  } catch (eFh) {
    fileHandle = null;
  }
  if (!fileHandle) {
    agRemoveFileSilent(tempPath);
    tempPath = null;
  }
  var mData = null;
  if (!fileHandle) {
    try {
      if (typeof NSMutableData !== "undefined" && typeof NSMutableData.data === "function") {
        mData = NSMutableData.data();
      }
    } catch (eMd) {}
  }
  AG.binaryUploads[uploadId] = {
    filename: cleanName,
    dir: dir,
    tempPath: tempPath,
    fileHandle: fileHandle,
    mutableData: mData,
    chunks: !fileHandle && !mData ? [] : null,
    chunkCount: 0,
    createdAt: now
  };
  return {
    ok: true,
    uploadId: uploadId,
    filename: cleanName,
    streamingToDisk: !!fileHandle,
    incremental: !!(fileHandle || mData)
  };
}

function agBinaryUploadChunk(params) {
  var uploadId = agStr(params && params.uploadId).trim();
  var slot = AG.binaryUploads && AG.binaryUploads[uploadId];
  if (!slot) return { ok: false, error: "上传会话不存在或已过期" };
  var chunk = agStr(params && params.chunk).replace(/\s+/g, "");
  if (!chunk) return { ok: true, chunkCount: slot.chunkCount };
  try {
    if (slot.fileHandle) {
      var fData = agDecodeBase64Data(chunk);
      if (!fData) {
        agCleanupUploadSlot(slot);
        delete AG.binaryUploads[uploadId];
        return { ok: false, error: "分片 Base64 解码失败" };
      }
      slot.fileHandle.writeData(fData);
      fData = null;
    } else if (slot.mutableData) {
      var cData = agDecodeBase64Data(chunk);
      if (!cData) {
        agCleanupUploadSlot(slot);
        delete AG.binaryUploads[uploadId];
        return { ok: false, error: "分片 Base64 解码失败" };
      }
      slot.mutableData.appendData(cData);
      cData = null;
    } else {
      slot.chunks.push(chunk);
    }
    slot.chunkCount += 1;
    return { ok: true, chunkCount: slot.chunkCount };
  } catch (eCh) {
    agCleanupUploadSlot(slot);
    delete AG.binaryUploads[uploadId];
    return { ok: false, error: "分片接收异常: " + String(eCh) };
  }
}

function agBinaryUploadAbort(params) {
  var uploadId = agStr(params && params.uploadId).trim();
  if (!uploadId) return { ok: true };
  var slot = AG.binaryUploads && AG.binaryUploads[uploadId];
  if (slot) {
    agCleanupUploadSlot(slot);
    delete AG.binaryUploads[uploadId];
  }
  return { ok: true, aborted: true };
}

function agFinalizeBinaryUploadToFile(slot) {
  var target = agUniqueDocumentTarget(slot.dir, slot.filename);
  if (slot.fileHandle && slot.tempPath) {
    try {
      if (typeof slot.fileHandle.synchronizeFile === "function") {
        slot.fileHandle.synchronizeFile();
      }
    } catch (eSync) {}
    try {
      slot.fileHandle.closeFile();
    } catch (eClose) {}
    slot.fileHandle = null;
    var tempPath = slot.tempPath;
    slot.tempPath = null;
    var fm = agGetFileManager();
    var moved = false;
    if (fm && typeof fm.moveItemAtPathToPathError === "function") {
      moved = !!fm.moveItemAtPathToPathError(tempPath, target.path, null);
    }
    if (!moved && fm && typeof fm.copyItemAtPathToPathError === "function") {
      moved = !!fm.copyItemAtPathToPathError(tempPath, target.path, null);
      agRemoveFileSilent(tempPath);
    }
    if (!moved) {
      agRemoveFileSilent(tempPath);
      return { ok: false, error: "移动临时 PDF 文件失败" };
    }
    return { ok: true, filename: target.filename, path: target.path };
  }
  var bData = slot.mutableData || agDecodeBase64Data((slot.chunks || []).join(""));
  slot.chunks = null;
  slot.mutableData = null;
  if (!bData) {
    return { ok: false, error: "PDF 数据解码失败" };
  }
  var wrote = !!bData.writeToFileAtomically(target.path, true);
  bData = null;
  if (!wrote) {
    return { ok: false, error: "写入本地 PDF 文件失败" };
  }
  return { ok: true, filename: target.filename, path: target.path };
}

function agBinaryUploadCommitSave(params) {
  var uploadId = agStr(params && params.uploadId).trim();
  var slot = AG.binaryUploads && AG.binaryUploads[uploadId];
  if (!slot) return { ok: false, error: "上传会话不存在或已过期" };
  delete AG.binaryUploads[uploadId];
  try {
    return agFinalizeBinaryUploadToFile(slot);
  } catch (eSav) {
    agCleanupUploadSlot(slot);
    return { ok: false, error: "保存 PDF 异常: " + String(eSav) };
  }
}

function agBinaryUploadCommitImport(addon, params) {
  var uploadId = agStr(params && params.uploadId).trim();
  var slot = AG.binaryUploads && AG.binaryUploads[uploadId];
  if (!slot) return { ok: false, error: "上传会话不存在或已过期" };
  delete AG.binaryUploads[uploadId];
  try {
    var finalized = agFinalizeBinaryUploadToFile(slot);
    if (!finalized.ok) return finalized;
    return agImportSavedPdfToStudySet(addon, finalized.path, finalized.filename, params && params.topicId);
  } catch (eCom) {
    agCleanupUploadSlot(slot);
    return { ok: false, error: "写入并导入 PDF 异常: " + String(eCom) };
  }
}

// ---------- 请求分发与轻量轮询（仅面板可见时工作）----------

// ---------- 本地备份文件安全读写（多编码兜底 + 目录兜底 + 写入后回读验真）----------

function agResolveBackupDirs() {
  var dirs = [];
  var pushDir = function (raw, label) {
    var s = agStr(raw).trim().replace(/\/+$/, "");
    if (!s || s === "/" || s === "undefined" || s === "null") return;
    for (var i = 0; i < dirs.length; i++) {
      if (dirs[i].path === s) return;
    }
    dirs.push({ path: s, label: label });
  };
  try {
    var app = Application.sharedInstance();
    if (app) {
      pushDir(app.documentPath, "documentPath");
      pushDir(app.dbPath, "dbPath");
    }
  } catch (eApp) {}
  try {
    if (AG.mainPath) pushDir(AG.mainPath, "mainPath");
  } catch (eMain) {}
  return dirs;
}

// 写入备份文件专用持久目录：严格排除插件包目录 AG.mainPath，避免触发 MN5 AddonWebPanel 文件监听白屏重载
function agResolvePersistentBackupDirs() {
  var all = agResolveBackupDirs();
  var mainNorm = agStr(AG.mainPath).trim().replace(/\/+$/, "");
  var out = [];
  for (var i = 0; i < all.length; i++) {
    var d = all[i];
    if (!d || !d.path) continue;
    if (d.label === "mainPath") continue;
    if (mainNorm && d.path === mainNorm) continue;
    out.push(d);
  }
  return out;
}

function agIsLocalEndpointUrl(baseURL) {
  var u = agStr(baseURL).trim().toLowerCase();
  return /^https?:\/\/(127\.0\.0\.1|localhost|\[::1\]|[^/]+\.ts\.net|[^/]+\.local|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3})(?::\d+)?(\/|$)/.test(u);
}

function agMeasureBackupRichness(text) {
  var out = {
    valid: false,
    hasSubstantive: false,
    configuredProviders: 0,
    groups: 0,
    customSkills: 0,
    customSouls: 0,
    memories: 0,
    sessions: 0,
    folders: 0,
    licenseKey: "",
    exportedAtMs: 0
  };
  try {
    var p = JSON.parse(String(text || ""));
    if (!p || typeof p !== "object") return out;
    var d = p.data && typeof p.data === "object" ? p.data : p;
    if (!d || typeof d !== "object") return out;
    out.valid = true;
    if (p.exportedAt) {
      var ts = Date.parse(String(p.exportedAt));
      if (isFinite(ts) && ts > 0) out.exportedAtMs = ts;
    }
    if (typeof d.licenseKey === "string") {
      var k = agNormLicenseKey(d.licenseKey);
      if (agIsValidLicenseKeyFormat(k)) out.licenseKey = k;
    }
    if (d.modelStore && typeof d.modelStore === "object") {
      var provs = Array.isArray(d.modelStore.providers) ? d.modelStore.providers : [];
      for (var pi = 0; pi < provs.length; pi++) {
        var pr = provs[pi];
        if (!pr || typeof pr !== "object") continue;
        var bUrl = agStr(pr.baseURL).trim();
        var aKey = agStr(pr.apiKey).trim();
        if (bUrl && (aKey.length > 0 || agIsLocalEndpointUrl(bUrl))) {
          out.configuredProviders += 1;
        }
      }
      if (Array.isArray(d.modelStore.groups)) out.groups = d.modelStore.groups.length;
    }
    if (Array.isArray(d.skills)) {
      for (var si = 0; si < d.skills.length; si++) {
        if (d.skills[si] && !d.skills[si].builtin) out.customSkills += 1;
      }
    }
    if (d.soulStore && Array.isArray(d.soulStore.souls)) {
      for (var soi = 0; soi < d.soulStore.souls.length; soi++) {
        if (d.soulStore.souls[soi] && !d.soulStore.souls[soi].builtin) out.customSouls += 1;
      }
    }
    if (d.memoryStore && typeof d.memoryStore === "object") {
      if (Array.isArray(d.memoryStore.globalMemories)) out.memories += d.memoryStore.globalMemories.length;
      if (d.memoryStore.studySetMemories && typeof d.memoryStore.studySetMemories === "object") {
        var mKeys = Object.keys(d.memoryStore.studySetMemories);
        for (var mi = 0; mi < mKeys.length; mi++) {
          var ml = d.memoryStore.studySetMemories[mKeys[mi]];
          if (Array.isArray(ml)) out.memories += ml.length;
        }
      }
    }
    if (Array.isArray(d.folders)) out.folders = d.folders.length;
    if (Array.isArray(d.sessions)) {
      for (var sei = 0; sei < d.sessions.length; sei++) {
        var sess = d.sessions[sei];
        if (sess && Array.isArray(sess.messages) && sess.messages.length > 0) out.sessions += 1;
      }
    }
    out.hasSubstantive = Boolean(
      out.configuredProviders > 0 ||
      out.groups > 0 ||
      out.customSkills > 0 ||
      out.customSouls > 0 ||
      out.memories > 0 ||
      out.folders > 0 ||
      out.sessions > 0
    );
  } catch (eMeas) {}
  return out;
}

function agExtractBackupLicenseKey(text) {
  try {
    var p = JSON.parse(String(text || ""));
    var d = p && p.data && typeof p.data === "object" ? p.data : null;
    var k = d && typeof d.licenseKey === "string" ? agNormLicenseKey(d.licenseKey) : "";
    return agIsValidLicenseKeyFormat(k) ? k : "";
  } catch (e) {
    return "";
  }
}

function agPatchBackupTextLicense(text, key) {
  try {
    var p = JSON.parse(String(text || ""));
    if (!p || typeof p !== "object" || !p.data || typeof p.data !== "object") return null;
    p.data.licenseKey = key;
    return JSON.stringify(p);
  } catch (e) {
    return null;
  }
}

function agSaveBackupFile(params) {
  var rawContent = params ? (params.text != null ? params.text : params.content) : "";
  var bText = "";
  if (rawContent && typeof rawContent === "object") {
    try {
      bText = JSON.stringify(rawContent);
    } catch (eObj) {
      bText = "";
    }
  } else {
    bText = agStr(rawContent);
  }
  var bBase64 = agStr(params && params.base64).replace(/\s+/g, "");
  if (!bText && !bBase64) {
    return { ok: false, verified: false, error: "备份内容为空", stage: "validate" };
  }
  var bName = agStr(params && params.filename).replace(/[^A-Za-z0-9._-]/g, "") || "MNAgent-backup.json";
  var allDirs = agResolveBackupDirs();
  var dirs = agResolvePersistentBackupDirs();
  if (dirs.length === 0) {
    return { ok: false, verified: false, filename: bName, error: "未获取到可写的 MarginNote 持久化本地目录（documentPath/dbPath 为空）", stage: "resolve_dir" };
  }

  var allowOverwriteRich = Boolean(params && params.allowOverwriteRich);
  var preservedRichBackup = false;

  // 备份防覆盖铁律：
  // 1) 商用/自用版自动备份若为空壳（仅含激活码、无任何供应商/会话/记忆/自定义项），严禁覆盖磁盘已有的富数据备份；
  //    若磁盘已有富备份但缺激活码，则保留磁盘富数据仅原地补入新激活码。
  // 2) 若新备份缺 licenseKey，自动用原生保险箱或磁盘已有备份的激活码补回。
  if (AG_EDITION !== "test") {
    var rawBackupText = bText;
    if (!rawBackupText && bBase64) {
      try {
        rawBackupText = agUtf8Decode(AgBase64.decodeBytes(bBase64));
      } catch (eDecB) {
        rawBackupText = "";
      }
    }
    if (rawBackupText) {
      var incomingRich = agMeasureBackupRichness(rawBackupText);
      var bestDiskText = "";
      var bestDiskRich = null;
      for (var gd = 0; gd < allDirs.length; gd++) {
        try {
          var candText = agReadTextFile(allDirs[gd].path + "/" + bName);
          if (!candText) continue;
          var candRich = agMeasureBackupRichness(candText);
          if (!candRich.valid) continue;
          if (
            !bestDiskRich ||
            (candRich.hasSubstantive && !bestDiskRich.hasSubstantive) ||
            (candRich.hasSubstantive === bestDiskRich.hasSubstantive && candRich.exportedAtMs > bestDiskRich.exportedAtMs)
          ) {
            bestDiskRich = candRich;
            bestDiskText = candText;
          }
        } catch (eDiskScan) {}
      }

      if (!allowOverwriteRich && incomingRich.valid && !incomingRich.hasSubstantive && bestDiskRich && bestDiskRich.hasSubstantive) {
        var incomingKey = incomingRich.licenseKey || agReadNativeLicenseKey();
        if (incomingKey && bestDiskRich.licenseKey !== incomingKey) {
          var patchedRichDisk = agPatchBackupTextLicense(bestDiskText, incomingKey);
          if (patchedRichDisk) {
            bText = patchedRichDisk;
            bBase64 = "";
            preservedRichBackup = true;
          } else {
            return {
              ok: false,
              verified: false,
              skippedClobber: true,
              filename: bName,
              error: "blocked_empty_overwrite_rich_backup",
              stage: "anti_clobber"
            };
          }
        } else {
          return {
            ok: false,
            verified: false,
            skippedClobber: true,
            filename: bName,
            error: "blocked_empty_overwrite_rich_backup",
            stage: "anti_clobber"
          };
        }
      } else {
        var hasBackupKey = agExtractBackupLicenseKey(rawBackupText);
        if (!hasBackupKey) {
          var guardKey = agReadNativeLicenseKey();
          if (!guardKey && bestDiskRich && bestDiskRich.licenseKey) {
            guardKey = bestDiskRich.licenseKey;
          }
          if (guardKey) {
            var patchedBackup = agPatchBackupTextLicense(rawBackupText, guardKey);
            if (patchedBackup) {
              bText = patchedBackup;
              bBase64 = "";
            }
          }
        }
      }
    }
  }

  var encodeMethod = "";
  var bData = null;
  var encodeErrs = [];
  if (bText) {
    try {
      if (typeof NSData !== "undefined" && typeof NSData.dataWithStringEncoding === "function") {
        bData = NSData.dataWithStringEncoding(bText, 4);
        if (bData) encodeMethod = "utf8";
        else encodeErrs.push("utf8:null");
      } else {
        encodeErrs.push("utf8:missing");
      }
    } catch (eEnc1) {
      encodeErrs.push("utf8:" + String(eEnc1));
    }
  }
  if (!bData && bBase64) {
    try {
      bData = agDecodeBase64Data(bBase64);
      if (bData) encodeMethod = "base64";
      else encodeErrs.push("base64:null");
    } catch (eEnc2) {
      encodeErrs.push("base64:" + String(eEnc2));
    }
  }
  if (!bData) {
    return {
      ok: false,
      verified: false,
      filename: bName,
      error: "备份数据编码失败（" + (encodeErrs.join("; ") || "unknown") + "）",
      stage: "encode"
    };
  }

  var writeErrs = [];
  for (var di = 0; di < dirs.length; di++) {
    var targetDir = dirs[di];
    var bPath = targetDir.path + "/" + bName;
    var wrote = false;
    var writeMode = "";
    try {
      wrote = !!bData.writeToFileAtomically(bPath, true);
      if (wrote) writeMode = "atomic";
    } catch (eW1) {
      writeErrs.push(targetDir.label + ".atomic:" + String(eW1));
    }
    if (!wrote) {
      try {
        wrote = !!bData.writeToFileAtomically(bPath, false);
        if (wrote) writeMode = "direct";
      } catch (eW2) {
        writeErrs.push(targetDir.label + ".direct:" + String(eW2));
      }
    }
    if (!wrote) {
      writeErrs.push(targetDir.label + ":writeReturnedFalse");
      continue;
    }
    var verifiedBytes = 0;
    try {
      var checkData = NSData.dataWithContentsOfFile(bPath);
      if (checkData) {
        var checkB64 = agStr(checkData.base64Encoding());
        verifiedBytes = checkB64 ? Math.floor((checkB64.length * 3) / 4) : 0;
      }
    } catch (eVer) {
      writeErrs.push(targetDir.label + ".verify:" + String(eVer));
    }
    if (verifiedBytes > 0) {
      return {
        ok: true,
        verified: true,
        preservedRichBackup: preservedRichBackup,
        filename: bName,
        path: bPath,
        dirLabel: targetDir.label,
        encodeMethod: encodeMethod,
        writeMode: writeMode,
        bytes: verifiedBytes
      };
    }
    writeErrs.push(targetDir.label + ":readbackEmpty");
  }

  return {
    ok: false,
    verified: false,
    filename: bName,
    error: "写入本地备份文件失败（" + (writeErrs.join("; ") || "unknown") + "）",
    stage: "write"
  };
}

function agLoadBackupFile(params) {
  var rName = agStr(params && params.filename).replace(/[^A-Za-z0-9._-]/g, "") || "MNAgent-backup.json";
  var dirs = agResolveBackupDirs();
  if (dirs.length === 0) {
    return { ok: false, filename: rName, error: "未获取到 MarginNote 本地目录（documentPath 为空）" };
  }
  var readErrs = [];
  var best = null;
  for (var di = 0; di < dirs.length; di++) {
    var targetDir = dirs[di];
    var rPath = targetDir.path + "/" + rName;
    try {
      var rData = NSData.dataWithContentsOfFile(rPath);
      if (!rData) continue;
      var b64 = agStr(rData.base64Encoding());
      if (b64) {
        var candObj = {
          ok: true,
          filename: rName,
          path: rPath,
          dirLabel: targetDir.label,
          base64: b64,
          bytes: Math.floor((b64.length * 3) / 4)
        };
        var candRich = null;
        try {
          var decodedText = agUtf8Decode(AgBase64.decodeBytes(b64));
          candRich = agMeasureBackupRichness(decodedText);
        } catch (eDecR) {
          candRich = null;
        }
        if (!best) {
          best = { res: candObj, rich: candRich };
        } else {
          var bestSub = Boolean(best.rich && best.rich.hasSubstantive);
          var candSub = Boolean(candRich && candRich.hasSubstantive);
          var bestTs = best.rich ? Number(best.rich.exportedAtMs || 0) : 0;
          var candTs = candRich ? Number(candRich.exportedAtMs || 0) : 0;
          if ((candSub && !bestSub) || (candSub === bestSub && candTs > bestTs)) {
            best = { res: candObj, rich: candRich };
          }
        }
        continue;
      }
      readErrs.push(targetDir.label + ":emptyBase64");
    } catch (eRd) {
      readErrs.push(targetDir.label + ":" + String(eRd));
    }
  }
  if (best) return best.res;
  return {
    ok: false,
    filename: rName,
    error: "未找到本地备份文件 " + rName + (readErrs.length ? "（" + readErrs.join("; ") + "）" : "")
  };
}

var AG_ARTIFACTS_STORE_FILENAME = "MNAgent-artifacts.json";

function agSaveArtifactsStore(params) {
  var rawContent = params ? (params.text != null ? params.text : params.content) : "";
  var text = "";
  if (rawContent && typeof rawContent === "object") {
    try {
      text = JSON.stringify(rawContent);
    } catch (eObj) {
      text = "";
    }
  } else {
    text = agStr(rawContent);
  }
  if (!text) {
    return { ok: false, filename: AG_ARTIFACTS_STORE_FILENAME, error: "产物库内容为空" };
  }
  // 严格仅写入持久目录（documentPath / dbPath），绝不写入 AG.mainPath 防止触发 AddonWebPanel 重载闪烁
  var dirs = agResolvePersistentBackupDirs();
  if (dirs.length === 0) {
    return { ok: false, filename: AG_ARTIFACTS_STORE_FILENAME, error: "未获取到可写的 MarginNote 持久化本地目录" };
  }
  var writeErrs = [];
  for (var di = 0; di < dirs.length; di++) {
    var targetDir = dirs[di];
    var fPath = targetDir.path + "/" + AG_ARTIFACTS_STORE_FILENAME;
    try {
      if (agWriteTextFile(fPath, text)) {
        return {
          ok: true,
          filename: AG_ARTIFACTS_STORE_FILENAME,
          path: fPath,
          dirLabel: targetDir.label,
          bytes: text.length
        };
      }
      writeErrs.push(targetDir.label + ":writeReturnedFalse");
    } catch (eW) {
      writeErrs.push(targetDir.label + ":" + String(eW));
    }
  }
  return {
    ok: false,
    filename: AG_ARTIFACTS_STORE_FILENAME,
    error: "写入本地产物库失败（" + (writeErrs.join("; ") || "unknown") + "）"
  };
}

function agLoadArtifactsStore() {
  var dirs = agResolvePersistentBackupDirs();
  if (dirs.length === 0) {
    return { ok: false, filename: AG_ARTIFACTS_STORE_FILENAME, error: "未获取到 MarginNote 持久化本地目录" };
  }
  var best = null;
  var bestUpdatedAt = -1;
  for (var di = 0; di < dirs.length; di++) {
    var targetDir = dirs[di];
    var fPath = targetDir.path + "/" + AG_ARTIFACTS_STORE_FILENAME;
    try {
      var raw = agReadTextFile(fPath);
      if (!raw || !raw.trim()) continue;
      var updatedAt = 0;
      try {
        var parsed = JSON.parse(raw);
        updatedAt = Number(parsed && parsed.updatedAt) || 0;
      } catch (eP) {
        updatedAt = 0;
      }
      if (!best || updatedAt >= bestUpdatedAt) {
        bestUpdatedAt = updatedAt;
        best = {
          ok: true,
          filename: AG_ARTIFACTS_STORE_FILENAME,
          path: fPath,
          dirLabel: targetDir.label,
          text: raw,
          bytes: raw.length
        };
      }
    } catch (eRd) {}
  }
  if (best) return best;
  return { ok: false, filename: AG_ARTIFACTS_STORE_FILENAME, error: "未找到本地产物库文件" };
}

function agHandleRequest(addon, msg) {
  var id = msg.id;
  var action = msg.action;
  var params = msg.params || {};

  try {
    if (action === "ping") {
      agResolve(id, { ok: true, mode: AG.hybridMode ? "hybrid" : "mnaddon", version: AG_NATIVE_VERSION, hybridMode: AG.hybridMode, nativeDrag: AG.nativeDrag });
      return;
    }
    if (action === "consume_quick_launch") {
      var qpl = AG.pendingQuickLaunch || null;
      AG.pendingQuickLaunch = null;
      agResolve(id, { ok: true, payload: qpl });
      return;
    }
    if (action === "show_hud") {
      agShowHud(addon, agStr(params.text), Number(params.duration || 1.8));
      agResolve(id, { ok: true });
      return;
    }
    if (action === "show_panel") {
      agShowPanel(addon, { mode: agStr(params.mode) || "workspace" });
      agResolve(id, { ok: true });
      return;
    }
    if (action === "set_badge_state") {
      agResolve(id, agSetBadgeState(addon, agStr(params.state), agStr(params.topicId)));
      return;
    }
    if (action === "set_mini_height") {
      var bClassic = agGetStudyBounds(addon);
      var maxMiniH = Math.max(180, Math.min(680, bClassic.height - 72));
      var mhh = Math.max(180, Math.min(maxMiniH, Math.round(Number(params.height || 208))));
      if (!AG.minimized && AG.frame) {
        AG.miniCardMode = true;
        var mfClassic = agApplyFrame(
          addon,
          { x: AG.frame.x, y: AG.frame.y, width: AG.frame.width, height: mhh },
          false,
          false,
          true
        );
        agResolve(id, { ok: true, height: mhh, frame: mfClassic });
      } else {
        agResolve(id, { ok: true, height: mhh });
      }
      return;
    }
    if (action === "get_panel_bounds") {
      agResolve(id, agGetPanelBoundsInfo(addon));
      return;
    }
    if (action === "enter_tour_window") {
      agResolve(id, agEnterTourWindow(addon, params));
      return;
    }
    if (action === "exit_tour_window") {
      agResolve(id, agExitTourWindow(addon, params));
      return;
    }
    if (action === "clamp_panel_in_bounds") {
      if (AG.tourWindowActive) {
        agResolve(id, agEnterTourWindow(addon, { repositionOnly: true }));
        return;
      }
      agResolve(id, agClampPanelInBounds(addon, Boolean(params.mini)));
      return;
    }
    if (action === "set_mini_resize_mode") {
      var wantMiniMode = Boolean(params.mini);
      AG.miniCardMode = wantMiniMode;
      if (!AG.minimized && AG.frame) {
        agApplyFrame(addon, AG.frame, false, false, wantMiniMode);
      }
      agResolve(id, { ok: true, mini: wantMiniMode, nativeCornerResize: Boolean(AG.nativeCornerResizeActive) });
      return;
    }
    if (action === "close") {
      agHidePanel(addon);
      agResolve(id, { ok: true });
      return;
    }
    if (action === "move_by") {
      var curM = AG.frame || (AG.webView ? AG.webView.frame : { x: 16, y: 64, width: 380, height: 720 });
      var moved = agApplyFrame(
        addon,
        {
          x: Number(curM.x || 0) + Number(params.dx || 0),
          y: Number(curM.y || 0) + Number(params.dy || 0),
          width: Number(curM.width || 380),
          height: Number(curM.height || 720)
        },
        AG.minimized,
        true,
        AG.miniCardMode
      );
      if (!AG.minimized) {
        if (AG.miniCardMode) AG.miniSavedFrame = moved;
        else AG.savedFrame = moved;
      }
      agResolve(id, { ok: true, frame: moved, minimized: AG.minimized });
      return;
    }
    if (action === "resize_by") {
      if (AG.minimized) {
        agResolve(id, { ok: true, frame: AG.frame, minimized: true });
        return;
      }
      var isMiniResize = Boolean(params.mini || AG.miniCardMode);
      if (params.mini != null) AG.miniCardMode = Boolean(params.mini);
      var curR = AG.frame || (AG.webView ? AG.webView.frame : { x: 16, y: 64, width: 400, height: 740 });
      var resized = agApplyFrame(
        addon,
        {
          x: Number(curR.x || 0) + Number(params.dx || 0),
          y: Number(curR.y || 0) + Number(params.dy || 0),
          width: Number(curR.width || 400) + Number(params.dw || 0),
          height: Number(curR.height || 740) + Number(params.dh || 0)
        },
        false,
        false,
        isMiniResize
      );
      if (isMiniResize) AG.miniSavedFrame = resized;
      else AG.savedFrame = resized;
      agResolve(id, { ok: true, frame: resized, minimized: false });
      return;
    }
    if (action === "set_frame") {
      AG.minimized = false;
      var isMiniFrame = Boolean(params.mini);
      AG.miniCardMode = isMiniFrame;
      var curF = AG.frame || (AG.webView ? AG.webView.frame : { x: 16, y: 64, width: 400, height: 740 });
      var sf = agApplyFrame(
        addon,
        {
          x: params.x != null ? Number(params.x) : Number(curF.x || 16),
          y: params.y != null ? Number(params.y) : Number(curF.y || 64),
          width: params.width != null ? Number(params.width) : Number(curF.width || 400),
          height: params.height != null ? Number(params.height) : Number(curF.height || 740)
        },
        false,
        false,
        isMiniFrame
      );
      if (isMiniFrame) AG.miniSavedFrame = sf;
      else AG.savedFrame = sf;
      agResolve(id, { ok: true, frame: sf, minimized: false });
      return;
    }
    if (action === "set_preset") {
      agResolve(id, agHandlePreset(addon, agStr(params.preset)));
      return;
    }
    if (action === "get_context") {
      var ctx = agGetContext(addon, params);
      AG.lastCtxSig = [ctx.topicId || "", ctx.bookMd5 || "", ctx.page || "", ctx.focusNoteId || ""].join("|");
      agResolve(id, ctx);
      return;
    }
    if (action === "read_clipboard") {
      agResolve(id, agReadNativeClipboard());
      return;
    }
    if (action === "read_selection") {
      agResolve(id, agReadSelection(addon, params));
      return;
    }
    if (action === "read_handwriting") {
      agReadHandwritingAsync(addon, params, function (res) {
        agResolve(id, res);
      });
      return;
    }
    if (action === "scan_exam_pages") {
      agResolve(id, agScanExamPages(addon, params));
      return;
    }
    if (action === "render_page_image") {
      var rRes = agRenderPageImage(addon, params);
      if (rRes.ok) {
        agResolve(id, rRes);
        return;
      }
      var ctxImg = agGetContext(addon, params);
      if (!(params && params.pageOnly) && ctxImg.focusNoteId && agBridgeToken()) {
        agBridgeGetRawBase64("/notes/" + encodeURIComponent(ctxImg.focusNoteId) + "/render?format=png&width=1200", function (okN, imgN) {
          if (okN && imgN) {
            agResolve(id, { ok: true, imageDataUrl: imgN, hasImage: true, page: rRes.page, source: "bridge.noteRender" });
          } else {
            agResolve(id, rRes);
          }
        });
        return;
      }
      agResolve(id, rRes);
      return;
    }
    if (action === "stage_pdf_media") {
      agResolve(id, agStagePdfMedia(addon, params));
      return;
    }
    if (action === "clear_pdf_media") {
      agResolve(id, agClearPdfMedia(params));
      return;
    }
    if (action === "get_note") {
      agResolve(id, agReadNote(agStr(params.noteId), { includeImage: Boolean(params && params.includeImage) }));
      return;
    }
    if (action === "batch_get_notes") {
      agResolve(id, agBatchReadNotes(params));
      return;
    }
    if (action === "get_mindmap_outline") {
      agResolve(id, agGetMindmapOutline(agStr(params.topicId), params.maxNodes));
      return;
    }
    if (action === "get_mindmap_snapshot") {
      agResolve(id, agGetMindmapSnapshot(agStr(params.topicId), params.maxNodes, agStr(params.bookMd5)));
      return;
    }
    if (action === "list_notebooks") {
      agResolve(id, agListNotebooks());
      return;
    }
    if (action === "search_notes") {
      agResolve(id, agSearchNotes(params));
      return;
    }
    if (action === "read_page") {
      agReadPageAsync(
        agStr(params.bookMd5),
        params.page,
        agStr(params.topicId),
        function (res) {
          agResolve(id, res);
        },
        { hostBookMd5: agStr(params.hostBookMd5), rawPage: params.rawPage }
      );
      return;
    }
    if (action === "focus_note") {
      agResolve(id, agFocusNote(addon, params));
      return;
    }
    if (action === "locate_page") {
      agResolve(id, agLocatePage(addon, params));
      return;
    }
    if (action === "http_request") {
      agResolve(id, agHttpRequest(params));
      return;
    }
    if (action === "append_comment") {
      agResolve(id, agAppendComment(params));
      return;
    }
    if (action === "create_card") {
      agResolve(id, agCreateCard(params));
      return;
    }
    if (action === "get_review_cards") {
      agResolve(id, agGetReviewCards(params));
      return;
    }
    if (action === "create_review_cards") {
      agResolve(id, agCreateReviewCards(params));
      return;
    }
    if (action === "batch_edit_notes") {
      agResolve(id, agBatchEditNotes(params));
      return;
    }
    if (action === "reorganize_mindmap") {
      agResolve(id, agReorganizeMindmap(params));
      return;
    }
    if (action === "delete_cards") {
      agResolve(id, agDeleteCards(params));
      return;
    }
    if (action === "rewind_mutations") {
      agResolve(id, agRewindMutations(params));
      return;
    }
    if (action === "save_binary_file") {
      agResolve(id, agSaveBinaryFile(agStr(params.filename), agStr(params.base64)));
      return;
    }
    if (action === "import_pdf_to_study_set") {
      agResolve(id, agImportPdfToStudySet(addon, params));
      return;
    }
    if (action === "binary_upload_start") {
      agResolve(id, agBinaryUploadStart(params));
      return;
    }
    if (action === "binary_upload_chunk") {
      agResolve(id, agBinaryUploadChunk(params));
      return;
    }
    if (action === "binary_upload_abort") {
      agResolve(id, agBinaryUploadAbort(params));
      return;
    }
    if (action === "binary_upload_commit_save") {
      agResolve(id, agBinaryUploadCommitSave(params));
      return;
    }
    if (action === "binary_upload_commit_import") {
      agResolve(id, agBinaryUploadCommitImport(addon, params));
      return;
    }
    if (action === "open_study_document") {
      agResolve(id, agOpenStudyDocument(addon, params));
      return;
    }
    if (action === "resize_preview") {
      agResolve(id, agUpdateWebResizePreview(addon, params));
      return;
    }
    if (action === "stress_test_native") {
      agResolve(id, agRunNativeStressOp(addon, params));
      return;
    }
    if (action === "save_license_key") {
      agResolve(id, agSaveNativeLicenseKey(params && params.key));
      return;
    }
    if (action === "load_license_key") {
      agResolve(id, agLoadNativeLicenseKey());
      return;
    }
    if (action === "clear_license_key") {
      agResolve(id, agClearNativeLicenseKey());
      return;
    }
    if (action === "save_backup_file") {
      agResolve(id, agSaveBackupFile(params));
      return;
    }
    if (action === "load_backup_file") {
      agResolve(id, agLoadBackupFile(params));
      return;
    }
    if (action === "save_artifacts_store") {
      agResolve(id, agSaveArtifactsStore(params));
      return;
    }
    if (action === "load_artifacts_store") {
      agResolve(id, agLoadArtifactsStore());
      return;
    }
    if (action === "hot_bundle_ready") {
      AG.hotBundleReady = true;
      agCancelHotWatchdog();
      agResolve(id, { ok: true });
      return;
    }
    if (action === "get_hot_update_info") {
      agResolve(id, {
        ok: true,
        nativeVersion: AG_NATIVE_VERSION,
        hotActive: Boolean(AG.hotBundleActive),
        hotVersion: AG.hotBundleVersion || null,
        canHotUpdate: true,
        mode: "classic",
        capabilities: ["smooth_corner_resize", "full_body_rewind"]
      });
      return;
    }
    if (action === "save_hot_bundle") {
      agResolve(id, agSaveHotBundle(addon, params || {}));
      return;
    }
    if (action === "clear_hot_bundle") {
      agResolve(id, agClearHotBundle(addon));
      return;
    }
    if (action === "sync_radial_wheel_config") {
      agResolve(id, agSyncRadialWheelConfig(addon, params && params.items));
      return;
    }
    if (action === "set_float_orb_enabled") {
      if (params && (typeof params.persistentOrbEnabled === "boolean" || typeof params.followOrbEnabled === "boolean")) {
        agResolve(id, agSetFloatOrbConfig(addon, params));
      } else {
        agResolve(id, agSetFloatOrbEnabled(addon, params && params.enabled));
      }
      return;
    }
    if (action === "set_float_orb_config") {
      agResolve(id, agSetFloatOrbConfig(addon, params || {}));
      return;
    }
    if (action === "set_float_orb_status") {
      agResolve(id, agSetFloatOrbStatus(addon, params && params.status));
      return;
    }
    if (action === "minimize_to_float_orb") {
      agResolve(id, agMinimizeToFloatOrb(addon));
      return;
    }
    if (action === "get_float_orb_config") {
      agResolve(id, agGetFloatOrbConfig());
      return;
    }
    if (action === "open_external_url") {
      agResolve(id, agOpenExternalUrl(params && params.url));
      return;
    }
    agResolve(id, { ok: false, error: "unknown_action: " + action });
  } catch (e) {
    agResolve(id, { ok: false, error: String(e) });
  }
}

// ---------- MN5 官方混合面板 onMessage 同步分发器（供 mn.call 调用）----------

function agHandleHybridMessage(addon, name, payload) {
  var action = agStr(name);
  var params = payload && typeof payload === "object" ? payload : {};
  try {
    if (action === "ping") {
      return { ok: true, mode: "hybrid", version: AG_NATIVE_VERSION, hybridMode: true, nativeDrag: true };
    }
    if (action === "consume_quick_launch") {
      var hqpl = AG.pendingQuickLaunch || null;
      AG.pendingQuickLaunch = null;
      return { ok: true, payload: hqpl };
    }
    if (action === "show_hud") {
      agShowHud(addon, agStr(params.text), Number(params.duration || 1.8));
      return { ok: true };
    }
    if (action === "show_panel") {
      agShowPanel(addon, { mode: agStr(params.mode) || "workspace" });
      return { ok: true };
    }
    if (action === "set_badge_state") {
      return agSetBadgeState(addon, agStr(params.state), agStr(params.topicId));
    }
    if (action === "set_mini_height") {
      var bMiniH = agGetStudyBounds(addon);
      var maxMiniH2 = Math.max(180, Math.min(680, bMiniH.height - 72));
      var mhh = Math.max(180, Math.min(maxMiniH2, Math.round(Number(params.height || 208))));
      AG.miniCardMode = true;
      try {
        if (AG.hybridPanel && typeof AG.hybridPanel.maxContentHeight !== "undefined") {
          var safeMaxH = Math.max(mhh, Math.min(1120, Math.round(bMiniH.height - 56)));
          AG.hybridPanel.maxContentHeight = safeMaxH;
        }
        if (AG.hybridDockedInbox && agHasVerifiedHybridContainer()) {
          var curF = AG.hybridContainerView.frame;
          var curW = curF && Number(curF.width || 0) >= 300 ? Number(curF.width) : Math.min(480, Math.max(300, bMiniH.width - 48));
          var cxH = Math.max(8, Math.min(bMiniH.width - curW - 8, Math.round((bMiniH.width - curW) / 2)));
          AG.hybridContainerView.frame = { x: cxH, y: 58, width: curW, height: mhh };
        }
      } catch (eMh2) {}
      agEnsureHybridResizeHandles(addon);
      return { ok: true, height: mhh, bounds: bMiniH };
    }
    if (action === "get_panel_bounds") {
      agEnsureHybridResizeHandles(addon);
      return agGetPanelBoundsInfo(addon);
    }
    if (action === "enter_tour_window") {
      return agEnterTourWindow(addon, params);
    }
    if (action === "exit_tour_window") {
      return agExitTourWindow(addon, params);
    }
    if (action === "move_by") {
      var stMv = agGetStudy(addon);
      if (agHasVerifiedHybridContainer(stMv && stMv.view)) {
        var curHf = AG.hybridContainerView.frame;
        if (curHf && Number(curHf.width || 0) > 0 && Number(curHf.height || 0) > 0) {
          var bMv = agGetStudyBounds(addon);
          var wMv = Math.round(Number(curHf.width || 380));
          var hMv = Math.round(Number(curHf.height || 680));
          var padMv = 8;
          var maxXMv = Math.max(padMv, Math.round(bMv.width - wMv - padMv));
          var maxYMv = Math.max(padMv, Math.round(bMv.height - hMv - padMv));
          var nextXMv = Math.round(Math.max(padMv, Math.min(maxXMv, Number(curHf.x || 0) + Number(params.dx || 0))));
          var nextYMv = Math.round(Math.max(padMv, Math.min(maxYMv, Number(curHf.y || 0) + Number(params.dy || 0))));
          var movedHf = { x: nextXMv, y: nextYMv, width: wMv, height: hMv };
          AG.hybridContainerView.frame = movedHf;
          if (AG.miniCardMode) AG.miniSavedFrame = movedHf;
          else AG.savedFrame = movedHf;
          return { ok: true, frame: movedHf, minimized: false };
        }
      }
      return { ok: false };
    }
    if (action === "clamp_panel_in_bounds") {
      if (AG.tourWindowActive) {
        return agEnterTourWindow(addon, { repositionOnly: true });
      }
      var clampedRes = agClampPanelInBounds(addon, Boolean(params.mini));
      agEnsureHybridResizeHandles(addon);
      return clampedRes;
    }
    if (action === "set_mini_resize_mode") {
      AG.miniCardMode = Boolean(params.mini);
      agEnsureHybridResizeHandles(addon);
      return { ok: true, mini: AG.miniCardMode, nativeCornerResize: Boolean(AG.nativeCornerResizeActive) };
    }
    if (action === "set_hybrid_dock") {
      var dockMode = agStr(params.mode);
      var stD = agGetStudy(addon);
      var bD = stD && stD.view ? stD.view.bounds : { width: 1024, height: 768 };
      var bwD = Number(bD.width || 1024);
      var bhD = Number(bD.height || 768);
      if (dockMode === "inbox") {
        try {
          if (agHasVerifiedHybridContainer(stD && stD.view)) {
            var oldF = AG.hybridContainerView.frame;
            if (!AG.hybridDockedInbox && oldF && Number(oldF.width || 0) >= 280 && Number(oldF.height || 0) >= 360) {
              AG.hybridPreMiniFrame = {
                x: Number(oldF.x || 0),
                y: Number(oldF.y || 0),
                width: Number(oldF.width || 400),
                height: Number(oldF.height || 740)
              };
            }
            var dW = Math.min(Math.max(360, Number(params.width || 480)), Math.max(340, bwD - 48));
            var dH = Math.max(176, Math.min(360, Number(params.height || 204)));
            var dX = Math.max(12, Math.round((bwD - dW) / 2));
            var dY = 58;
            AG.hybridDockedInbox = true;
            AG.miniCardMode = true;
            if (AG.hybridPanel && typeof AG.hybridPanel.maxContentHeight !== "undefined") {
              AG.hybridPanel.maxContentHeight = Math.max(dH, Math.min(1120, Math.round(bhD - 56)));
            }
            AG.hybridContainerView.frame = { x: dX, y: dY, width: dW, height: dH };
            agBringViewToFront(stD.view, AG.hybridContainerView);
            agEnsureHybridResizeHandles(addon);
            return { ok: true, frame: { x: dX, y: dY, width: dW, height: dH } };
          }
        } catch (eDk1) {}
        return { ok: false };
      }
      if (dockMode === "restore") {
        AG.hybridDockedInbox = false;
        AG.miniCardMode = false;
        try {
          if (agHasVerifiedHybridContainer(stD && stD.view)) {
            var backF = AG.hybridPreMiniFrame && Number(AG.hybridPreMiniFrame.width || 0) >= 280 && Number(AG.hybridPreMiniFrame.height || 0) >= 360
              ? AG.hybridPreMiniFrame
              : {
                  x: Math.max(12, bwD - 400 - 16),
                  y: 64,
                  width: Math.min(400, bwD - 32),
                  height: Math.min(740, bhD - 96)
                };
            if (AG.hybridPanel && typeof AG.hybridPanel.maxContentHeight !== "undefined") {
              AG.hybridPanel.maxContentHeight = Math.max(backF.height, Math.min(1120, Math.round(bhD - 56)));
            }
            AG.hybridContainerView.frame = backF;
            agEnsureHybridResizeHandles(addon);
            return { ok: true, frame: backF };
          }
        } catch (eDk2) {}
        return { ok: false };
      }
      return { ok: false };
    }
    if (action === "close") {
      agHidePanel(addon);
      return { ok: true };
    }
    if (action === "get_context") {
      var ctx = agGetContext(addon, params);
      ctx.mode = "hybrid";
      AG.lastCtxSig = [ctx.topicId || "", ctx.bookMd5 || "", ctx.page || "", ctx.focusNoteId || ""].join("|");
      return ctx;
    }
    if (action === "read_clipboard") {
      return agReadNativeClipboard();
    }
    if (action === "read_selection") {
      return agReadSelection(addon, params);
    }
    if (action === "scan_exam_pages") {
      return agScanExamPages(addon, params);
    }
    if (action === "read_handwriting") {
      var hCtx = agGetContext(addon, params);
      var targetNoteId = agStr(params.noteId).trim();
      var targetPage = agPlausiblePage(params.page != null ? params.page : hCtx.page);
      var hExtraExIds = Array.isArray(params.excerptNoteIds) ? params.excerptNoteIds : null;
      var hScanOpts = {
        rawPageNo: params.rawPageNo != null ? agRawPageInt(params.rawPageNo) : (hCtx.rawPage != null ? hCtx.rawPage : null),
        displayPage: hCtx.displayPage != null ? hCtx.displayPage : null,
        hostBookMd5: agStr(params.hostBookMd5) || hCtx.hostBookMd5 || "",
        bookFocusId: hCtx.bookFocusId || "",
        docRefMode: Boolean(params.docRefMode || hCtx.docRefMode),
        docRefMapped: params.docRefMapped !== undefined ? Boolean(params.docRefMapped) : (hCtx.docRefMapped !== false),
        studyDocMd5s: hCtx.studyDocMd5s || null
      };
      var inkNotes = [];
      if (targetNoteId) {
        try {
          var n0 = Database.sharedInstance().getNoteById(targetNoteId);
          if (n0) {
            var info0 = agInspectNoteInk(n0);
            if (info0.sketchCount > 0) {
              inkNotes.push({
                noteId: agStr(n0.noteId) || targetNoteId,
                docMd5: agStr(n0.docMd5).trim() || null,
                title: (agStr(n0.noteTitle) || agStr(n0.excerptText) || "(手写笔迹)").replace(/\s+/g, " ").slice(0, 60),
                excerpt: agStr(n0.excerptText).replace(/\s+/g, " ").slice(0, 160),
                page: agPlausiblePage(n0.startPage),
                rawPage: agRawPageInt(n0.startPage),
                sketchCount: info0.sketchCount,
                rect: info0.rect,
                drawingHashes: info0.drawingHashes
              });
            }
          }
        } catch (e0) {}
      } else {
        inkNotes = agScanInkNotes(hCtx.topicId || AG.topicId, targetPage, hCtx.focusNoteId, hCtx.bookMd5, hExtraExIds, hScanOpts).notes;
      }
      if (inkNotes.length === 0) {
        if (params.includeImage !== false && hScanOpts.docRefMode && !hScanOpts.docRefMapped) {
          var hSnap = agRenderPageImage(addon, { page: targetPage, bookMd5: hCtx.bookMd5, pageOnly: true });
          if (hSnap && hSnap.ok && hSnap.imageDataUrl) {
            return {
              ok: true,
              inkNotes: [],
              targetNoteId: null,
              imageDataUrl: hSnap.imageDataUrl,
              hasImage: true,
              page: targetPage,
              source: "docRef." + (hSnap.source || "readerSnapshot"),
              docRefMode: true,
              docRefMapped: false,
              docRefFallback: true,
              docRefNote: hCtx.docRefNote || "文档引用模式下已自动截取阅读器画面（含手写笔迹）"
            };
          }
        }
        return {
          ok: false,
          inkNotes: [],
          targetNoteId: null,
          imageDataUrl: null,
          hasImage: false,
          page: targetPage,
          source: "empty",
          docRefMode: hScanOpts.docRefMode,
          docRefMapped: hScanOpts.docRefMapped,
          docRefNote: hCtx.docRefNote || undefined,
          error: hScanOpts.docRefMode && !hScanOpts.docRefMapped
            ? "文档引用页暂未定位到子文档笔迹节点，且阅读器画面截取不可用"
            : "当前页与焦点卡未检测到手写笔迹"
        };
      }
      for (var ni = 0; ni < inkNotes.length; ni++) {
        var it = inkNotes[ni];
        var boxes = [];
        var hs = it.drawingHashes || [];
        for (var hi = 0; hi < hs.length; hi++) {
          var bl = agParseDrawingHashBoxes(hs[hi]);
          for (var bi = 0; bi < bl.length; bi++) boxes.push(bl[bi]);
        }
        if (boxes.length > 0) {
          it.strokeCount = boxes.length;
          if (!it.rect) it.rect = agUnionBoxes(boxes);
        }
        delete it.drawingHashes;
      }
      return {
        ok: true,
        inkNotes: inkNotes,
        targetNoteId: inkNotes[0].noteId,
        imageDataUrl: null,
        hasImage: false,
        page: inkNotes[0].page != null ? inkNotes[0].page : targetPage,
        docRefMode: hScanOpts.docRefMode,
        docRefMapped: hScanOpts.docRefMapped,
        docRefNote: hCtx.docRefNote || undefined,
        source: "hybrid.pkDrawing"
      };
    }
    if (action === "render_page_image") {
      return agRenderPageImage(addon, params);
    }
    if (action === "stage_pdf_media") {
      return agStagePdfMedia(addon, params);
    }
    if (action === "clear_pdf_media") {
      return agClearPdfMedia(params);
    }
    if (action === "read_page") {
      var validPage = agPlausiblePage(params.page);
      if (validPage === null) return { ok: false, error: "页码异常" };
      var md5P = agStr(params.bookMd5);
      if (md5P) {
        var metaHp = agGetDocMeta(md5P, validPage > 100);
        var maxHp = metaHp.physicalPageCount || metaHp.pageCount;
        if (maxHp && validPage > maxHp) {
          return {
            ok: false,
            page: validPage,
            pageCount: maxHp,
            outOfRange: true,
            blockCount: 0,
            text: "",
            source: "out_of_range",
            error: "页码 P" + validPage + " 超出当前物理 PDF 总页数（共 " + maxHp + " 页），可能处于文档引用（逻辑拼接 PDF）未映射页。"
          };
        }
      }
      var nativeText = "";
      try {
        if (typeof fetchPageContent === "function" && md5P) {
          var rP = fetchPageContent(md5P, validPage);
          if (typeof rP === "string") nativeText = rP.trim();
          else if (rP && typeof rP === "object") nativeText = agStr(rP.text || rP.content || "");
        }
      } catch (eP) {}
      return {
        ok: nativeText.length >= 10,
        page: validPage,
        blockCount: nativeText ? 1 : 0,
        text: nativeText.slice(0, 6000),
        source: nativeText ? "native.fetchPageContent" : "empty"
      };
    }
    if (action === "get_note") return agReadNote(agStr(params.noteId), { includeImage: Boolean(params && params.includeImage) });
    if (action === "batch_get_notes") return agBatchReadNotes(params);
    if (action === "get_mindmap_outline") return agGetMindmapOutline(agStr(params.topicId), params.maxNodes);
    if (action === "get_mindmap_snapshot") return agGetMindmapSnapshot(agStr(params.topicId), params.maxNodes, agStr(params.bookMd5));
    if (action === "list_notebooks") return agListNotebooks();
    if (action === "search_notes") return agSearchNotes(params);
    if (action === "focus_note") return agFocusNote(addon, params);
    if (action === "locate_page") return agLocatePage(addon, params);
    if (action === "http_request") return agHttpRequest(params);
    if (action === "append_comment") return agAppendComment(params);
    if (action === "create_card") return agCreateCard(params);
    if (action === "get_review_cards") return agGetReviewCards(params);
    if (action === "create_review_cards") return agCreateReviewCards(params);
    if (action === "batch_edit_notes") return agBatchEditNotes(params);
    if (action === "reorganize_mindmap") return agReorganizeMindmap(params);
    if (action === "delete_cards") return agDeleteCards(params);
    if (action === "rewind_mutations") return agRewindMutations(params);
    if (action === "save_binary_file") return agSaveBinaryFile(agStr(params.filename), agStr(params.base64));
    if (action === "import_pdf_to_study_set") return agImportPdfToStudySet(addon, params);
    if (action === "binary_upload_start") return agBinaryUploadStart(params);
    if (action === "binary_upload_chunk") return agBinaryUploadChunk(params);
    if (action === "binary_upload_abort") return agBinaryUploadAbort(params);
    if (action === "binary_upload_commit_save") return agBinaryUploadCommitSave(params);
    if (action === "binary_upload_commit_import") return agBinaryUploadCommitImport(addon, params);
    if (action === "open_study_document") return agOpenStudyDocument(addon, params);
    if (action === "resize_preview") return agUpdateWebResizePreview(addon, params);
    if (action === "save_hybrid_size") return agSaveHybridSize(params && params.width, params && params.height);
    if (action === "stress_test_native") return agRunNativeStressOp(addon, params);
    if (action === "save_license_key") return agSaveNativeLicenseKey(params && params.key);
    if (action === "load_license_key") return agLoadNativeLicenseKey();
    if (action === "clear_license_key") return agClearNativeLicenseKey();
    if (action === "save_backup_file") {
      return agSaveBackupFile(params);
    }
    if (action === "load_backup_file") {
      return agLoadBackupFile(params);
    }
    if (action === "save_artifacts_store") {
      return agSaveArtifactsStore(params);
    }
    if (action === "load_artifacts_store") {
      return agLoadArtifactsStore();
    }
    if (action === "hot_bundle_ready") {
      return { ok: true };
    }
    if (action === "get_hot_update_info") {
      return {
        ok: true,
        nativeVersion: AG_NATIVE_VERSION,
        hotActive: false,
        hotVersion: null,
        canHotUpdate: true,
        mode: "hybrid",
        capabilities: ["smooth_corner_resize", "full_body_rewind"]
      };
    }
    if (action === "hot_bundle_ready") {
      return { ok: true };
    }
    if (action === "save_hot_bundle" || action === "clear_hot_bundle") {
      return { ok: true, managedInWebView: true };
    }
    if (action === "sync_radial_wheel_config") {
      return agSyncRadialWheelConfig(addon, payload && payload.items);
    }
    if (action === "set_float_orb_enabled") {
      if (payload && (typeof payload.persistentOrbEnabled === "boolean" || typeof payload.followOrbEnabled === "boolean")) {
        return agSetFloatOrbConfig(addon, payload);
      }
      return agSetFloatOrbEnabled(addon, payload && payload.enabled);
    }
    if (action === "set_float_orb_config") {
      return agSetFloatOrbConfig(addon, payload || {});
    }
    if (action === "set_float_orb_status") {
      return agSetFloatOrbStatus(addon, payload && payload.status);
    }
    if (action === "minimize_to_float_orb") {
      return agMinimizeToFloatOrb(addon);
    }
    if (action === "get_float_orb_config") {
      return agGetFloatOrbConfig();
    }
    if (action === "open_external_url") {
      return agOpenExternalUrl(payload && payload.url);
    }
    return { ok: false, error: "unknown_action: " + action };
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

function agStartPoller(addon) {
  if (AG.poller) return;
  AG.busy = false;
  AG.pollTick = 0;
  AG.poller = NSTimer.scheduledTimerWithTimeInterval(0.08, true, function () {
    try {
      if (!agPanelVisible()) return;
      AG.pollTick++;
      if (AG.pollTick % 10 === 0) {
        agSyncNativeTheme(false);
        agMaybePushContext(addon);
        if (AG.hybridMode && !AG.resizeActive) {
          agSyncHybridResizeLayoutIfNeeded(addon);
        }
      }
      if (AG.hybridMode || !AG.webView) return;
      if (AG.busy) {
        if (Date.now() - (AG.busyAt || 0) > 2500) {
          AG.busy = false;
        } else {
          return;
        }
      }
      AG.busy = true;
      AG.busyAt = Date.now();
      AG.webView.evaluateJavaScript(
        "window.__mnNativePop ? window.__mnNativePop() : ''",
        function (res) {
          AG.busy = false;
          AG.busyAt = 0;
          try {
            var raw = res == null ? "" : String(res);
            if (!raw) return;
            var msg = JSON.parse(raw);
            if (msg && msg.id && msg.action) {
              agHandleRequest(addon, msg);
            }
          } catch (e2) {}
        }
      );
    } catch (e) {
      AG.busy = false;
    }
  });
}

function agReadNativeClipboard() {
  try {
    if (typeof UIPasteboard === "undefined" || !UIPasteboard || typeof UIPasteboard.generalPasteboard !== "function") {
      return { ok: false, error: "当前环境不支持原生剪贴板" };
    }
    var pb = UIPasteboard.generalPasteboard();
    if (!pb) return { ok: true, kind: "empty" };
    var img = null;
    try { img = pb.image; } catch (e0) {}
    if (!img) {
      try {
        var imgs = pb.images;
        if (imgs && imgs.length > 0) img = imgs[0];
      } catch (e1) {}
    }
    if (img) {
      var data = null;
      var mime = "image/jpeg";
      try {
        if (typeof UIImageJPEGRepresentation === "function") {
          data = UIImageJPEGRepresentation(img, 0.86);
        }
      } catch (e2) {}
      if (!data) {
        try {
          if (typeof UIImagePNGRepresentation === "function") {
            data = UIImagePNGRepresentation(img);
            mime = "image/png";
          }
        } catch (e3) {}
      }
      if (data && typeof data.base64EncodedStringWithOptions === "function") {
        var b64 = String(data.base64EncodedStringWithOptions(0) || "");
        if (b64) {
          return { ok: true, kind: "image", mime: mime, imageDataUrl: "data:" + mime + ";base64," + b64 };
        }
      }
    }
    var str = "";
    try { str = String(pb.string || "").trim(); } catch (e4) {}
    if (str) {
      return { ok: true, kind: "text", text: str };
    }
    return { ok: true, kind: "empty" };
  } catch (err) {
    return { ok: false, error: String(err || "读取剪贴板失败") };
  }
}

// ---------- 浮窗侧栏管理（原生 UIView 容器 + UIPanGestureRecognizer 零抖动拖动/缩放）----------

function agMakeView() {
  if (typeof UIView === "undefined") return null;
  try { return UIView.new(); } catch (e1) {}
  try { return UIView.alloc().init(); } catch (e2) {}
  return null;
}

function agMakePan(target, action, opts) {
  if (typeof UIPanGestureRecognizer === "undefined") return null;
  var pan = null;
  try { pan = new UIPanGestureRecognizer(target, action); } catch (e1) {}
  if (!pan) {
    try { pan = UIPanGestureRecognizer.alloc().initWithTargetAction(target, action); } catch (e2) {}
  }
  if (!pan) return null;
  if (opts && typeof opts === "object") {
    if (opts.delegate) {
      try { pan.delegate = opts.delegate; } catch (eDel) {}
    }
    if (typeof opts.cancelsTouchesInView === "boolean") {
      try { pan.cancelsTouchesInView = opts.cancelsTouchesInView; } catch (eCan) {}
    }
    if (typeof opts.delaysTouchesBegan === "boolean") {
      try { pan.delaysTouchesBegan = opts.delaysTouchesBegan; } catch (eDtb) {}
    }
    if (typeof opts.maximumNumberOfTouches === "number") {
      try { pan.maximumNumberOfTouches = opts.maximumNumberOfTouches; } catch (eMaxT) {}
    }
  }
  return pan;
}

function agMakeCornerResizeView() {
  var v = agMakeView();
  if (!v) return null;
  try { v.backgroundColor = UIColor.colorWithWhiteAlpha(0.5, 0.01); } catch (eBg) {
    try { v.backgroundColor = UIColor.clearColor(); } catch (eBg2) {}
  }
  try { v.userInteractionEnabled = true; } catch (eUi) {}
  try { v.exclusiveTouch = true; } catch (eEx) {}
  try { v.hidden = false; } catch (eHid) {}
  return v;
}

function agRequirePanToFail(movePan, resizePans) {
  if (!movePan || !resizePans || !resizePans.length) return;
  if (typeof movePan.requireGestureRecognizerToFail !== "function") return;
  for (var i = 0; i < resizePans.length; i++) {
    var rp = resizePans[i];
    if (!rp || rp === movePan) continue;
    try { movePan.requireGestureRecognizerToFail(rp); } catch (eReq) {}
  }
}

function agIsClassicResizeGesture(gesture) {
  if (!gesture) return false;
  return (
    gesture === AG.panResizeSE ||
    gesture === AG.panResizeSW ||
    gesture === AG.panResizeCorner
  );
}

function agIsHybridResizeGesture(gesture) {
  if (!gesture || !AG.hybridResizePans || !AG.hybridResizePans.length) return false;
  for (var i = 0; i < AG.hybridResizePans.length; i++) {
    if (AG.hybridResizePans[i] === gesture) return true;
  }
  return false;
}

function agResetHybridResizeHandles() {
  var vs = AG.hybridResizeViews;
  if (vs) {
    var keys = ["sw", "se", "grip"];
    for (var i = 0; i < keys.length; i++) {
      var v = vs[keys[i]];
      if (v && typeof v.removeFromSuperview === "function") {
        try { v.removeFromSuperview(); } catch (eRm) {}
      }
    }
  }
  if (AG.hybridResizeBoundView && AG.hybridResizeContainerPan && typeof AG.hybridResizeBoundView.removeGestureRecognizer === "function") {
    try { AG.hybridResizeBoundView.removeGestureRecognizer(AG.hybridResizeContainerPan); } catch (eRmPan) {}
  }
  AG.hybridResizeBoundView = null;
  AG.hybridResizeViews = null;
  AG.hybridResizePans = null;
  AG.hybridResizeContainerPan = null;
  AG.hybridResizeCornerHint = "";
  AG.hybridResizeStartFrame = null;
  AG.hybridDragStartFrame = null;
  AG.hybridResizeLastSizeSig = "";
  AG.resizeActive = false;
  AG.moveActive = false;
  AG.resizeCorner = "";
  AG.resizeStudyView = null;
  AG.resizeCachedBounds = null;
  AG.resizeLastFrame = null;
  if (AG.hybridMode) {
    agSetNativeCornerResizeActive(false);
  }
}

function agCollectNonWebViewPanGestures(rootView, skipViews, skipGestures, maxDepth) {
  var found = [];
  if (!rootView || agIsNull(rootView)) return found;
  var queue = [{ view: rootView, depth: 0 }];
  var visited = [];
  var depthLimit = typeof maxDepth === "number" ? maxDepth : 2;
  while (queue.length > 0 && visited.length < 32) {
    var item = queue.shift();
    var v = item.view;
    if (!v || agIsNull(v)) continue;
    var already = false;
    for (var vi = 0; vi < visited.length; vi++) {
      if (visited[vi] === v) {
        already = true;
        break;
      }
    }
    if (already) continue;
    visited.push(v);
    var isSkipped = false;
    if (skipViews) {
      for (var si = 0; si < skipViews.length; si++) {
        if (skipViews[si] === v) {
          isSkipped = true;
          break;
        }
      }
    }
    if (isSkipped) continue;
    if (item.depth > 0) {
      var isScrollOrWeb = false;
      try {
        if (typeof v.evaluateJavaScript === "function" || typeof v.loadHTMLStringBaseURL === "function") {
          isScrollOrWeb = true;
        } else if (typeof v.contentOffset !== "undefined" && typeof v.contentSize !== "undefined") {
          isScrollOrWeb = true;
        }
      } catch (eChk) {}
      if (isScrollOrWeb) continue;
    }
    try {
      var grs = v.gestureRecognizers;
      if (grs && !agIsNull(grs)) {
        var gl = 0;
        if (typeof grs.length === "number") gl = grs.length;
        else if (typeof grs.count === "function") gl = Number(grs.count()) || 0;
        for (var gi = 0; gi < gl; gi++) {
          var g = typeof grs.objectAtIndex === "function" ? grs.objectAtIndex(gi) : grs[gi];
          if (!g || agIsNull(g) || typeof g.translationInView !== "function") continue;
          var skipG = false;
          if (skipGestures) {
            for (var sgi = 0; sgi < skipGestures.length; sgi++) {
              if (skipGestures[sgi] === g) { skipG = true; break; }
            }
          }
          if (!skipG) found.push(g);
        }
      }
    } catch (eGrs) {}
    if (item.depth < depthLimit) {
      var subs = agSnapshotSubviews(v);
      for (var k = 0; k < subs.length; k++) {
        queue.push({ view: subs[k], depth: item.depth + 1 });
      }
    }
  }
  return found;
}

function agLayoutHybridResizeHandles(addon) {
  if (!AG.hybridMode || !agHasVerifiedHybridContainer(AG.hybridStudyView) || !AG.hybridResizeViews) {
    agResetHybridResizeHandles();
    return;
  }
  try {
    var b = AG.hybridContainerView.bounds || AG.hybridContainerView.frame;
    if (!b) return;
    var w = Math.round(Number(b.width || 0));
    var h = Math.round(Number(b.height || 0));
    var vs = AG.hybridResizeViews;
    var hideAll = w < 120 || h < 120;
    if (hideAll) {
      if (vs.sw) vs.sw.hidden = true;
      if (vs.se) vs.se.hidden = true;
      if (vs.grip) vs.grip.hidden = true;
      AG.hybridResizeLastSizeSig = "hidden";
      return;
    }
    var cm = agGetCornerBlockMetrics(w, h, Boolean(AG.miniCardMode));
    if (vs.grip) {
      vs.grip.hidden = false;
      vs.grip.frame = { x: 0, y: 0, width: w, height: 18 };
      agBringViewToFront(AG.hybridContainerView, vs.grip);
    }
    if (vs.sw) {
      vs.sw.hidden = false;
      vs.sw.frame = { x: 0, y: h - cm.h, width: cm.w, height: cm.h };
      agBringViewToFront(AG.hybridContainerView, vs.sw);
    }
    if (vs.se) {
      vs.se.hidden = false;
      vs.se.frame = { x: w - cm.w, y: h - cm.h, width: cm.w, height: cm.h };
      agBringViewToFront(AG.hybridContainerView, vs.se);
    }
    AG.hybridResizeLastSizeSig = w + "x" + h + ":" + (AG.miniCardMode ? "m" : "r");
  } catch (eLayH) {}
}

function agEnsureHybridResizeHandles(addon) {
  if (!AG.hybridMode || !agHasVerifiedHybridContainer(AG.hybridStudyView)) {
    agResetHybridResizeHandles();
    return;
  }
  try {
    var targetAddon = addon || AG.addon;
    var container = AG.hybridContainerView;
    if (AG.hybridResizeBoundView !== container || !AG.hybridResizeViews) {
      if (AG.hybridResizeBoundView && AG.hybridResizeBoundView !== container) {
        agResetHybridResizeHandles();
      }
      var sw = agMakeCornerResizeView();
      var se = agMakeCornerResizeView();
      var grip = agMakeCornerResizeView();
      var panOpts = {
        cancelsTouchesInView: true,
        delaysTouchesBegan: false,
        maximumNumberOfTouches: 1
      };
      var panSW = agMakePan(targetAddon, "onPanHybridResizeSW:", panOpts);
      var panSE = agMakePan(targetAddon, "onPanHybridResizeSE:", panOpts);
      var panDrag = grip ? agMakePan(targetAddon, "onPanHybridDrag:", panOpts) : null;
      if (sw && se && panSW && panSE) {
        try { sw.autoresizingMask = 12; } catch (eAm1) {}
        try { se.autoresizingMask = 9; } catch (eAm2) {}
        sw.addGestureRecognizer(panSW);
        se.addGestureRecognizer(panSE);
        container.addSubview(sw);
        container.addSubview(se);
        var pansList = [panSW, panSE];
        if (grip && panDrag) {
          try { grip.autoresizingMask = 2; } catch (eAm3) {}
          grip.addGestureRecognizer(panDrag);
          container.addSubview(grip);
          pansList.push(panDrag);
        } else {
          grip = null;
        }
        AG.hybridResizeBoundView = container;
        AG.hybridResizeViews = { sw: sw, se: se, grip: grip };
        AG.hybridResizePans = pansList;
        AG.hybridResizeContainerPan = null;
        AG.hybridResizeLastSizeSig = "";
      }
    }
    if (AG.hybridResizeViews && AG.hybridResizePans) {
      agLayoutHybridResizeHandles(targetAddon);
      var skipViews = [AG.hybridResizeViews.sw, AG.hybridResizeViews.se];
      if (AG.hybridResizeViews.grip) skipViews.push(AG.hybridResizeViews.grip);
      var movePans = agCollectNonWebViewPanGestures(container, skipViews, AG.hybridResizePans, 2);
      for (var i = 0; i < movePans.length; i++) {
        agRequirePanToFail(movePans[i], AG.hybridResizePans);
      }
      agSetNativeCornerResizeActive(true);
    } else {
      agSetNativeCornerResizeActive(false);
    }
  } catch (eEnh) {
    agSetNativeCornerResizeActive(false);
  }
}

function agSyncHybridResizeLayoutIfNeeded(addon) {
  if (!AG.hybridMode) {
    agResetHybridResizeHandles();
    return;
  }
  if (!agHasVerifiedHybridContainer(AG.hybridStudyView)) {
    if (AG.hybridPanel && AG.hybridVisible && AG.hybridStudyView) {
      var retryCap = agCaptureHybridContainer(AG.hybridPanel, AG.hybridStudyView, null);
      if (retryCap.verified) {
        AG.hybridContainerView = retryCap.view;
        AG.hybridContainerVerified = true;
        agEnsureHybridResizeHandles(addon);
        return;
      }
    }
    agResetHybridResizeHandles();
    return;
  }
  try {
    if (AG.hybridResizeBoundView !== AG.hybridContainerView || !AG.hybridResizeViews) {
      agEnsureHybridResizeHandles(addon);
      return;
    }
    var b = AG.hybridContainerView.bounds || AG.hybridContainerView.frame;
    if (!b) return;
    var sig = Math.round(Number(b.width || 0)) + "x" + Math.round(Number(b.height || 0)) + ":" + (AG.miniCardMode ? "m" : "r");
    if (sig !== AG.hybridResizeLastSizeSig) {
      agLayoutHybridResizeHandles(addon);
    }
  } catch (eSyncH) {}
}

function agRunNativeStressOp(addon, params) {
  if (AG_EDITION !== "test") {
    return { ok: false, error: "test_edition_only" };
  }
  var op = agStr(params && params.op).trim();
  var t0 = Date.now();
  try {
    if (op === "base64_decode") {
      var b64 = agStr(params && params.base64);
      if (!b64) return { ok: false, error: "empty_base64" };
      var bData = agDecodeBase64Data(b64);
      if (!bData) return { ok: false, error: "decode_returned_null", elapsedMs: Date.now() - t0 };
      var decodedBytes = 0;
      try {
        decodedBytes = typeof bData.length === "function" ? Number(bData.length() || 0) : Number(bData.length || 0);
      } catch (eLen) {}
      var writeOk = true;
      if (params && params.writeTemp) {
        writeOk = false;
        try {
          var dir = agGetBackupDir() || (typeof NSTemporaryDirectory === "function" ? NSTemporaryDirectory() : "");
          if (dir) {
            var tmpPath = String(dir).replace(/\/+$/, "") + "/MNAgentTest-stress-" + String(Date.now()) + ".tmp";
            writeOk = !!bData.writeToFileAtomically(tmpPath, true);
            agRemoveFileSilent(tmpPath);
          }
        } catch (eWr) {
          writeOk = false;
        }
      }
      bData = null;
      return { ok: true, op: op, decodedBytes: decodedBytes, writeOk: writeOk, elapsedMs: Date.now() - t0 };
    }
    if (op === "preview_burst") {
      var study = agGetStudy(addon);
      if (!study || !study.view) return { ok: false, error: "no_study_view" };
      var sb = agGetStudyBounds(addon);
      var steps = Math.max(10, Math.min(240, Math.round(Number(params && params.steps ? params.steps : 120))));
      var targetView = (AG.hybridMode && AG.hybridContainerView && agHasVerifiedHybridContainer(study.view)) ? AG.hybridContainerView : AG.panel;
      if (!targetView) return { ok: false, error: "no_active_panel" };
      agResetResizeTransform(targetView);
      var curF = targetView.frame || AG.frame || { x: 40, y: 60, width: 400, height: 640 };
      var baseFrame = {
        x: Math.round(Number(curF.x || 40)),
        y: Math.round(Number(curF.y || 60)),
        width: Math.max(240, Math.round(Number(curF.width || 400))),
        height: Math.max(180, Math.round(Number(curF.height || 640)))
      };
      for (var i = 0; i < steps; i++) {
        var dw = Math.round(Math.sin(i / 8) * 60);
        var dh = Math.round(Math.cos(i / 10) * 70);
        var w = Math.max(260, Math.min(Math.round(sb.width - 32), baseFrame.width + dw));
        var h = Math.max(180, Math.min(Math.round(sb.height - 48), baseFrame.height + dh));
        var x = Math.max(12, Math.min(Math.round(sb.width - w - 12), baseFrame.x));
        agApplyResizeTransform(targetView, baseFrame, { x: x, y: baseFrame.y, width: w, height: h });
      }
      agResetResizeTransform(targetView);
      return { ok: true, op: op, steps: steps, elapsedMs: Date.now() - t0 };
    }
    if (op === "panel_resize_cycle") {
      var studyR = agGetStudy(addon);
      var sbR = agGetStudyBounds(addon);
      var reqW = Math.max(300, Math.min(Math.round(sbR.width - 24), Math.round(Number(params && params.width ? params.width : 420))));
      var reqH = Math.max(200, Math.min(Math.round(sbR.height - 40), Math.round(Number(params && params.height ? params.height : 640))));
      if (AG.hybridMode && AG.hybridContainerView && agHasVerifiedHybridContainer(studyR && studyR.view)) {
        agResetResizeTransform(AG.hybridContainerView);
        var cur = AG.hybridContainerView.frame || { x: 40, y: 40, width: reqW, height: reqH };
        var nx = Math.max(8, Math.min(Math.round(sbR.width - reqW - 8), Math.round(Number(cur.x || 8))));
        var ny = Math.max(8, Math.min(Math.round(sbR.height - reqH - 8), Math.round(Number(cur.y || 8))));
        AG.hybridContainerView.frame = { x: nx, y: ny, width: reqW, height: reqH };
        agLayoutHybridResizeHandles(addon);
        return { ok: true, op: op, mode: "hybrid", width: reqW, height: reqH, elapsedMs: Date.now() - t0 };
      }
      if (AG.panel && AG.webView) {
        var curC = AG.frame || { x: 40, y: 40, width: reqW, height: reqH };
        var synced = agApplyFrame(addon, { x: curC.x, y: curC.y, width: reqW, height: reqH }, false, false, false);
        return { ok: true, op: op, mode: "classic", width: synced ? synced.width : reqW, height: synced ? synced.height : reqH, elapsedMs: Date.now() - t0 };
      }
      return { ok: false, error: "no_active_panel", elapsedMs: Date.now() - t0 };
    }
    return { ok: false, error: "unknown_stress_op:" + op };
  } catch (eSt) {
    try { agResetResizeTransform(); } catch (eH) {}
    return { ok: false, error: String(eSt), elapsedMs: Date.now() - t0 };
  }
}

// MN5 JSB 忽略 UIView.transform（CGAffineTransform），但原生支持 CALayer.transform（CATransform3D 16 位结构体）
function agIdentityLayerTransform() {
  return {
    m11: 1, m12: 0, m13: 0, m14: 0,
    m21: 0, m22: 1, m23: 0, m24: 0,
    m31: 0, m32: 0, m33: 1, m34: 0,
    m41: 0, m42: 0, m43: 0, m44: 1
  };
}

function agMakeLayerScaleTranslateTransform(sx, sy, tx, ty) {
  var safeSx = Math.max(0.25, Math.min(4.0, isFinite(sx) ? sx : 1));
  var safeSy = Math.max(0.25, Math.min(4.0, isFinite(sy) ? sy : 1));
  var safeTx = isFinite(tx) ? tx : 0;
  var safeTy = isFinite(ty) ? ty : 0;
  return {
    m11: safeSx, m12: 0, m13: 0, m14: 0,
    m21: 0, m22: safeSy, m23: 0, m24: 0,
    m31: 0, m32: 0, m33: 1, m34: 0,
    m41: safeTx, m42: safeTy, m43: 0, m44: 1
  };
}

function agSetLayerTransformImmediate(view, mat3d) {
  if (!view || !view.layer) return false;
  var usedTx = false;
  try {
    if (typeof CATransaction !== "undefined" && typeof CATransaction.begin === "function") {
      CATransaction.begin();
      usedTx = true;
      if (typeof CATransaction.setDisableActions === "function") {
        CATransaction.setDisableActions(true);
      }
    }
  } catch (eTx) {}
  try {
    view.layer.transform = mat3d;
    return true;
  } catch (eLt) {
    return false;
  } finally {
    if (usedTx) {
      try { CATransaction.commit(); } catch (eCm) {}
    }
  }
}

function agApplyResizeTransform(view, startFrame, targetFrame) {
  if (!view || !startFrame || !targetFrame) return false;
  var w0 = Number(startFrame.width || 0);
  var h0 = Number(startFrame.height || 0);
  var w1 = Number(targetFrame.width || 0);
  var h1 = Number(targetFrame.height || 0);
  if (!isFinite(w0) || !isFinite(h0) || w0 < 40 || h0 < 40 || w1 < 40 || h1 < 40) return false;
  var sx = w1 / w0;
  var sy = h1 / h0;
  var tx = (Number(targetFrame.x || 0) + w1 * 0.5) - (Number(startFrame.x || 0) + w0 * 0.5);
  var ty = (Number(targetFrame.y || 0) + h1 * 0.5) - (Number(startFrame.y || 0) + h0 * 0.5);
  if (agSetLayerTransformImmediate(view, agMakeLayerScaleTranslateTransform(sx, sy, tx, ty))) {
    AG.resizeTransformView = view;
    return true;
  }
  return false;
}

function agResetResizeTransform(view) {
  var target = view || AG.resizeTransformView;
  if (target && target.layer) {
    try {
      if (typeof target.layer.removeAllAnimations === "function") {
        target.layer.removeAllAnimations();
      }
    } catch (eRa) {}
    agSetLayerTransformImmediate(target, agIdentityLayerTransform());
  }
  if (!view || target === AG.resizeTransformView) {
    AG.resizeTransformView = null;
  }
  AG.webResizePreviewBase = null;
  AG.webResizePreviewStudyView = null;
  AG.webResizePreviewBounds = null;
  AG.webResizeTransformView = null;
}

function agUpdateWebResizePreview(addon, params) {
  try {
    if (!params || !params.visible) {
      agResetResizeTransform();
      return { ok: true, applied: false, visible: false };
    }
    var targetView = AG.webResizeTransformView;
    var base = AG.webResizePreviewBase;
    var bounds = AG.webResizePreviewBounds;
    if (!targetView || !base || !bounds) {
      var study = agGetStudy(addon);
      if (!study || !study.view) return { ok: false, applied: false, error: "no_study_view" };
      var sv = study.view;
      bounds = agGetStudyBounds(addon);
      if (AG.hybridMode && AG.hybridPanel && !agHasVerifiedHybridContainer(sv)) {
        var onDemandCap = agCaptureHybridContainer(AG.hybridPanel, sv, null);
        if (onDemandCap.verified) {
          AG.hybridContainerView = onDemandCap.view;
          AG.hybridContainerVerified = true;
        }
      }
      if (AG.hybridMode && AG.hybridContainerView && agHasVerifiedHybridContainer(sv)) {
        targetView = AG.hybridContainerView;
      } else if (AG.panel) {
        targetView = AG.panel;
      }
      if (!targetView) return { ok: false, applied: false, error: "no_panel_view" };
      agResetResizeTransform(targetView);
      var cur = targetView.frame || AG.frame;
      if (!cur || Number(cur.width || 0) < 100 || Number(cur.height || 0) < 100) {
        return { ok: false, applied: false, error: "no_panel_frame" };
      }
      base = {
        x: Math.round(Number(cur.x || 0)),
        y: Math.round(Number(cur.y || 0)),
        width: Math.round(Number(cur.width || 400)),
        height: Math.round(Number(cur.height || 680))
      };
      AG.webResizePreviewStudyView = sv;
      AG.webResizeTransformView = targetView;
      AG.webResizePreviewBase = base;
      AG.webResizePreviewBounds = bounds;
    }
    var w = Math.max(240, Math.min(Math.round(bounds.width - 16), Math.round(Number(params.width || base.width))));
    var h = Math.max(160, Math.min(Math.round(bounds.height - 24), Math.round(Number(params.height || base.height))));
    var x = params.anchorRight ? base.x + (base.width - w) : base.x;
    var y = base.y;
    var applied = agApplyResizeTransform(targetView, base, { x: x, y: y, width: w, height: h });
    if (!applied) {
      agResetResizeTransform(targetView);
      return { ok: false, applied: false, visible: false, error: "transform_failed" };
    }
    return { ok: true, applied: true, visible: true, mode: "layer_transform" };
  } catch (eWrp) {
    agResetResizeTransform();
    return { ok: false, applied: false, error: String(eWrp) };
  }
}

function agClearResizeDragState() {
  agResetResizeTransform();
  AG.resizeActive = false;
  AG.resizeCorner = "";
  AG.hybridResizeCornerHint = "";
  AG.resizeStartFrame = null;
  AG.hybridResizeStartFrame = null;
  AG.resizeStudyView = null;
  AG.resizeCachedBounds = null;
  AG.resizeLastFrame = null;
  AG.resizeLastLiveAt = 0;
}

function agHandleClassicCornerResize(addon, gesture, corner) {
  try {
    var st = Number(gesture && gesture.state ? gesture.state : 0);
    if (AG.minimized || AG.moveActive) {
      if (st >= 3) agClearResizeDragState();
      return;
    }
    var isMiniCard = Boolean(AG.miniCardMode);
    if (st === 1 || !AG.resizeStartFrame) {
      var study = agGetStudy(addon);
      if (!study || !study.view || !AG.frame || !AG.panel) {
        if (st >= 3) agClearResizeDragState();
        return;
      }
      agResetResizeTransform(AG.panel);
      var resolvedCorner = corner || AG.resizeCorner || "se";
      AG.resizeActive = true;
      AG.resizeCorner = resolvedCorner;
      AG.panStartFrame = null;
      AG.resizeStudyView = study.view;
      AG.resizeCachedBounds = agGetStudyBounds(addon);
      AG.resizeStartFrame = {
        x: Math.round(Number(AG.frame.x || 0)),
        y: Math.round(Number(AG.frame.y || 0)),
        width: Math.round(Number(AG.frame.width || (isMiniCard ? 468 : 380))),
        height: Math.round(Number(AG.frame.height || (isMiniCard ? 208 : 720)))
      };
      AG.resizeLastFrame = AG.resizeStartFrame;
      AG.resizeLastLiveAt = 0;
      agEmitNativePanelResize({
        phase: "start",
        corner: resolvedCorner,
        width: AG.resizeStartFrame.width,
        height: AG.resizeStartFrame.height,
        mini: isMiniCard
      });
    }
    var activeCorner = corner || AG.resizeCorner || "se";
    var sv = AG.resizeStudyView;
    var startFrameSnapshot = AG.resizeStartFrame;
    if (!sv || !startFrameSnapshot || !AG.panel) {
      if (st >= 3) agClearResizeDragState();
      return;
    }
    var coordView = (AG.panel.superview && !agIsNull(AG.panel.superview)) ? AG.panel.superview : sv;
    var t = gesture.translationInView(coordView);
    if (!t) {
      if (st >= 3) {
        agClearResizeDragState();
        agApplyFrame(addon, startFrameSnapshot, false, false, isMiniCard);
        agEmitNativePanelResize({ phase: "cancel", corner: activeCorner, mini: isMiniCard });
      }
      return;
    }
    var targetFrame = agComputeCornerResizeFrame(
      startFrameSnapshot,
      Number(t.x || 0),
      Number(t.y || 0),
      activeCorner,
      AG.resizeCachedBounds,
      isMiniCard
    );
    var prev = AG.resizeLastFrame;
    if (!prev || prev.x !== targetFrame.x || prev.y !== targetFrame.y || prev.width !== targetFrame.width || prev.height !== targetFrame.height) {
      AG.resizeLastFrame = targetFrame;
      if (st < 3) {
        var nowC = Date.now();
        if (!AG.resizeLastLiveAt || nowC - AG.resizeLastLiveAt >= 28) {
          AG.resizeLastLiveAt = nowC;
          agApplyFrame(addon, targetFrame, false, false, isMiniCard);
        }
      }
    }
    if (st >= 3) {
      var finalFrame = AG.resizeLastFrame || targetFrame;
      agClearResizeDragState();
      if (st === 3) {
        var synced = agApplyFrame(addon, finalFrame, false, false, isMiniCard) || finalFrame;
        if (isMiniCard) AG.miniSavedFrame = synced;
        else AG.savedFrame = synced;
        agEmitNativePanelResize({
          phase: "end",
          corner: activeCorner,
          width: synced.width,
          height: synced.height,
          frame: synced,
          mini: isMiniCard
        });
      } else {
        agApplyFrame(addon, startFrameSnapshot, false, false, isMiniCard);
        agEmitNativePanelResize({ phase: "cancel", corner: activeCorner, mini: isMiniCard });
      }
    }
  } catch (eRes) {
    agClearResizeDragState();
  }
}

function agHandleHybridCornerResize(addon, gesture, corner) {
  try {
    var st = Number(gesture && gesture.state ? gesture.state : 0);
    var isMiniCard = Boolean(AG.miniCardMode);
    if (st === 1 || !AG.hybridResizeStartFrame) {
      var studyPre = agGetStudy(addon);
      if (!AG.hybridMode || !agHasVerifiedHybridContainer(studyPre && studyPre.view)) {
        agResetHybridResizeHandles();
        return;
      }
      if (!studyPre || !studyPre.view) {
        if (st >= 3) agClearResizeDragState();
        return;
      }
      agResetResizeTransform(AG.hybridContainerView);
      var curF = AG.hybridContainerView.frame;
      if (!curF || Number(curF.width || 0) < 120 || Number(curF.height || 0) < 100) return;
      var resolvedCorner = corner || AG.hybridResizeCornerHint || AG.resizeCorner || "se";
      var boundsStart = agGetStudyBounds(addon);
      try {
        if (AG.hybridPanel && typeof AG.hybridPanel.maxContentHeight !== "undefined") {
          var needMaxH = Math.max(Math.round(Number(curF.height || 0)), Math.min(1120, Math.round(boundsStart.height - 56)));
          if (Number(AG.hybridPanel.maxContentHeight || 0) < needMaxH) {
            AG.hybridPanel.maxContentHeight = needMaxH;
          }
        }
      } catch (eMhR) {}
      AG.resizeActive = true;
      AG.resizeCorner = resolvedCorner;
      AG.resizeStudyView = studyPre.view;
      AG.resizeCachedBounds = boundsStart;
      AG.hybridResizeStartFrame = {
        x: Math.round(Number(curF.x || 0)),
        y: Math.round(Number(curF.y || 0)),
        width: Math.round(Number(curF.width || 468)),
        height: Math.round(Number(curF.height || 208))
      };
      AG.resizeLastFrame = AG.hybridResizeStartFrame;
      AG.resizeLastLiveAt = 0;
      agEmitNativePanelResize({
        phase: "start",
        corner: resolvedCorner,
        width: AG.hybridResizeStartFrame.width,
        height: AG.hybridResizeStartFrame.height,
        mini: isMiniCard
      });
    }
    var activeCorner = corner || AG.resizeCorner || "se";
    var sv = AG.resizeStudyView;
    var container = AG.hybridContainerView;
    var startHybridFrame = AG.hybridResizeStartFrame;
    if (!sv || !container || !startHybridFrame) {
      if (st >= 3) agClearResizeDragState();
      return;
    }
    var coordView = (container.superview && !agIsNull(container.superview)) ? container.superview : sv;
    var t = gesture.translationInView(coordView);
    if (!t) {
      if (st >= 3) {
        agClearResizeDragState();
        container.frame = startHybridFrame;
        agLayoutHybridResizeHandles(addon);
        agEmitNativePanelResize({ phase: "cancel", corner: activeCorner, mini: isMiniCard });
      }
      return;
    }
    var nextFrame = agComputeCornerResizeFrame(
      startHybridFrame,
      Number(t.x || 0),
      Number(t.y || 0),
      activeCorner,
      AG.resizeCachedBounds,
      isMiniCard
    );
    var prev = AG.resizeLastFrame;
    if (!prev || prev.x !== nextFrame.x || prev.y !== nextFrame.y || prev.width !== nextFrame.width || prev.height !== nextFrame.height) {
      // MN5 JSB 静默忽略 CATransform3D 结构体，改用 35Hz 节流实时写入 container.frame，保证真机跟手缩放且避免 120Hz 过载
      AG.resizeLastFrame = nextFrame;
      if (st < 3) {
        var nowH = Date.now();
        if (!AG.resizeLastLiveAt || nowH - AG.resizeLastLiveAt >= 28) {
          AG.resizeLastLiveAt = nowH;
          container.frame = nextFrame;
        }
      }
    }
    if (st >= 3) {
      var finalFrame = AG.resizeLastFrame || nextFrame;
      agClearResizeDragState();
      if (st === 3) {
        container.frame = finalFrame;
        agLayoutHybridResizeHandles(addon);
        if (isMiniCard) AG.miniSavedFrame = finalFrame;
        else {
          AG.savedFrame = finalFrame;
          agSaveHybridSize(finalFrame.width, finalFrame.height);
        }
        agEmitNativePanelResize({
          phase: "end",
          corner: activeCorner,
          width: finalFrame.width,
          height: finalFrame.height,
          frame: finalFrame,
          mini: isMiniCard
        });
      } else {
        container.frame = startHybridFrame;
        agLayoutHybridResizeHandles(addon);
        agEmitNativePanelResize({ phase: "cancel", corner: activeCorner, mini: isMiniCard });
      }
    }
  } catch (eHybRes) {
    agClearResizeDragState();
  }
}

function agHandleHybridTopDrag(addon, gesture) {
  try {
    var st = Number(gesture && gesture.state ? gesture.state : 0);
    if (AG.resizeActive) {
      if (st >= 3) {
        AG.moveActive = false;
        AG.hybridDragStartFrame = null;
        AG.moveStudyView = null;
        AG.moveCachedBounds = null;
      }
      return;
    }
    if (st === 1 || !AG.hybridDragStartFrame) {
      var studyPre = agGetStudy(addon);
      if (!AG.hybridMode || !agHasVerifiedHybridContainer(studyPre && studyPre.view) || !studyPre || !studyPre.view) {
        if (st >= 3) {
          AG.moveActive = false;
          AG.hybridDragStartFrame = null;
        }
        return;
      }
      agResetResizeTransform(AG.hybridContainerView);
      var curF = AG.hybridContainerView.frame;
      if (!curF || Number(curF.width || 0) < 120 || Number(curF.height || 0) < 100) return;
      AG.moveActive = true;
      AG.moveStudyView = studyPre.view;
      AG.moveCachedBounds = agGetStudyBounds(addon);
      AG.hybridDragStartFrame = {
        x: Math.round(Number(curF.x || 0)),
        y: Math.round(Number(curF.y || 0)),
        width: Math.round(Number(curF.width || 420)),
        height: Math.round(Number(curF.height || 680))
      };
    }
    var container = AG.hybridContainerView;
    var sf = AG.hybridDragStartFrame;
    var sv = AG.moveStudyView;
    if (!container || !sf || !sv) {
      if (st >= 3) {
        AG.moveActive = false;
        AG.hybridDragStartFrame = null;
        AG.moveStudyView = null;
        AG.moveCachedBounds = null;
      }
      return;
    }
    var coordView = (container.superview && !agIsNull(container.superview)) ? container.superview : sv;
    var t = gesture.translationInView(coordView);
    if (t) {
      var b = AG.moveCachedBounds || agGetStudyBounds(addon);
      var pad = 8;
      var maxX = Math.max(pad, Math.round(Number(b.width || 1024) - sf.width - pad));
      var maxY = Math.max(pad, Math.round(Number(b.height || 768) - sf.height - pad));
      var nx = Math.round(Math.max(pad, Math.min(maxX, sf.x + Number(t.x || 0))));
      var ny = Math.round(Math.max(pad, Math.min(maxY, sf.y + Number(t.y || 0))));
      var moved = { x: nx, y: ny, width: sf.width, height: sf.height };
      container.frame = moved;
      if (st === 3) {
        if (AG.miniCardMode) AG.miniSavedFrame = moved;
        else AG.savedFrame = moved;
      }
    }
    if (st >= 3) {
      AG.moveActive = false;
      AG.hybridDragStartFrame = null;
      AG.moveStudyView = null;
      AG.moveCachedBounds = null;
    }
  } catch (eHybDrg) {
    AG.moveActive = false;
    AG.hybridDragStartFrame = null;
    AG.moveStudyView = null;
    AG.moveCachedBounds = null;
  }
}

function agEmitPanelVisible(visible) {
  var vis = !!visible;
  try {
    if (AG.hybridPanel && typeof AG.hybridPanel.post === "function") {
      AG.hybridPanel.post("panel_visible", { visible: vis });
    }
  } catch (e1) {}
  try {
    if (AG.webView) {
      agEval("if(window.__mnPanelVisible){window.__mnPanelVisible(" + (vis ? "true" : "false") + ");}");
    }
  } catch (e2) {}
  try {
    agSyncFloatOrbForPanelVisibility(AG.addon, vis);
  } catch (eOrbVis) {}
}

function agSetBadgeState(addon, state, topicId) {
  var next = state === "running" ? "running" : (state === "attention" ? "attention" : "idle");
  var key = agGetBadgeKey(topicId);
  var prev = AG.badgeByTopic[key] || "idle";
  if (prev !== next) {
    AG.badgeByTopic[key] = next;
    if (key === agGetBadgeKey("")) {
      var doRefreshCmd = function () {
        try {
          var study = agGetStudy(addon || AG.addon);
          if (study && typeof study.refreshAddonCommands === "function") {
            study.refreshAddonCommands();
          }
        } catch (eRef) {}
      };
      doRefreshCmd();
      try {
        if (typeof NSTimer !== "undefined" && typeof NSTimer.scheduledTimerWithTimeInterval === "function") {
          NSTimer.scheduledTimerWithTimeInterval(0.1, false, function () {
            doRefreshCmd();
          });
        }
      } catch (eTmr) {}
    }
  }
  return { ok: true, state: next, topicId: key };
}

function agShowHud(addon, text, duration) {
  try {
    var app = Application.sharedInstance();
    var win = addon && addon.window ? addon.window : null;
    if (!win && app && app.focusWindow) win = app.focusWindow;
    if (app && typeof app.showHUD === "function" && win && text) {
      app.showHUD(String(text), win, Number(duration || 1.8));
    }
  } catch (eHud) {}
}

function agEnsureQuickLaunchSeq(payload) {
  if (!payload || typeof payload !== "object") return payload;
  if (!payload.seq) {
    AG.quickLaunchSeq = (AG.quickLaunchSeq || 0) + 1;
    payload.seq = String(Date.now()) + "_" + String(AG.quickLaunchSeq);
  }
  return payload;
}

function agEmitQuickLaunch(addon, payload) {
  if (!payload) return;
  agEnsureQuickLaunchSeq(payload);
  AG.pendingQuickLaunch = payload;
  if (AG.hybridPanel && AG.hybridMode && AG.hybridVisible) {
    try {
      if (typeof AG.hybridPanel.post === "function") {
        AG.hybridPanel.post("quick_launch", payload);
      }
    } catch (eHpQl) {}
  }
  if (AG.webView && agPanelVisible()) {
    try {
      agEval("window.__mnQuickLaunch && window.__mnQuickLaunch(" + JSON.stringify(payload) + ")");
    } catch (eWvQl) {}
  }
}

function agFlushQuickLaunch(addon) {
  if (!AG.pendingQuickLaunch) return;
  var payload = agEnsureQuickLaunchSeq(AG.pendingQuickLaunch);
  AG.pendingQuickLaunch = payload;
  try {
    if (typeof NSTimer !== "undefined" && typeof NSTimer.scheduledTimerWithTimeInterval === "function") {
      NSTimer.scheduledTimerWithTimeInterval(0.18, false, function () {
        if (AG.pendingQuickLaunch && AG.pendingQuickLaunch.seq === payload.seq) {
          agEmitQuickLaunch(addon, AG.pendingQuickLaunch);
        }
      });
      NSTimer.scheduledTimerWithTimeInterval(0.65, false, function () {
        if (AG.pendingQuickLaunch && AG.pendingQuickLaunch.seq === payload.seq) {
          agEmitQuickLaunch(addon, AG.pendingQuickLaunch);
        }
      });
      return;
    }
  } catch (eT) {}
  agEmitQuickLaunch(addon, payload);
}

function agShowPanel(addon, opts) {
  var study = agGetStudy(addon);
  if (!study) return;
  try { agDismissCapsule(); } catch (eDc) {}
  try { agDismissRadialWheel(); } catch (eDw) {}
  agSyncPanelThemeColor(agGetNativeTheme());
  var wantMini = Boolean(opts && opts.mode === "mini");

  // 直接将容器预设为顶部居中迷你小窗尺寸（在显示前落位，避免先闪出大主窗再缩回小窗）
  var applyHybridMiniInboxFrame = function (containerView) {
    try {
      if (!containerView || !study || !study.view || !study.view.bounds) return;
      var sbM = study.view.bounds;
      var bwM = Number(sbM.width || 1024);
      var bhM = Number(sbM.height || 768);
      var oldF = containerView.frame;
      if (!AG.hybridDockedInbox && oldF && Number(oldF.width || 0) >= 280 && Number(oldF.height || 0) >= 360) {
        AG.hybridPreMiniFrame = {
          x: Number(oldF.x || 0),
          y: Number(oldF.y || 0),
          width: Number(oldF.width || 400),
          height: Number(oldF.height || 740)
        };
      }
      var dW = Math.min(480, Math.max(340, bwM - 48));
      var dH = 220;
      var dX = Math.max(12, Math.round((bwM - dW) / 2));
      var dY = 58;
      AG.hybridDockedInbox = true;
      AG.miniCardMode = true;
      if (AG.hybridPanel && typeof AG.hybridPanel.maxContentHeight !== "undefined") {
        AG.hybridPanel.maxContentHeight = Math.max(dH, Math.min(1120, Math.round(bhM - 56)));
      }
      containerView.frame = { x: dX, y: dY, width: dW, height: dH };
    } catch (eMiniF) {}
  };

  var finishHybridShow = function () {
    if (wantMini) AG.miniCardMode = true;
    else if (opts && opts.mode === "workspace") AG.miniCardMode = false;
    AG.lastCtxSig = "";
    agStartPoller(addon);
    agEmitPanelVisible(true);
    if (wantMini && !AG.pendingQuickLaunch) agEmitQuickLaunch(addon, { mode: "mini", kind: "open_chat", source: "shortcut" });
    if (AG.pendingQuickLaunch) agEmitQuickLaunch(addon, AG.pendingQuickLaunch);
    agFlushQuickLaunch(addon);
    agSyncNativeTheme(true);
    agSyncNativeLicense();
    agScheduleDeferredAction(0.35, function () {
      try {
        if (AG.hybridPanel && AG.hybridMode && AG.hybridVisible) agSyncNativeLicense();
      } catch (eDefLic) {}
    });
  };

  // 优先启用 MN5 官方混合面板 AddonWebPanel（进程内免 Max，支持 mn.api / mn.on('practice') / mn.call）
  if (typeof AddonWebPanel !== "undefined" && typeof AddonWebPanel.panel === "function") {
    try {
      // 快速路径 0：面板本就处于可见状态，直接置顶并派发事件，绝不重复调 showFloatingInMode 触发收缩弹跳
      if (AG.hybridPanel && AG.hybridMode && AG.hybridVisible && !AG.hybridHiddenByUs && !AG.hybridBgMiniFallback && AG.hybridStudyView === study.view) {
        if (wantMini && !AG.hybridDockedInbox && agHasVerifiedHybridContainer(study.view)) {
          applyHybridMiniInboxFrame(AG.hybridContainerView);
          agEnsureHybridResizeHandles(addon);
        }
        if (AG.hybridContainerView) {
          try { agBringViewToFront(study.view, AG.hybridContainerView); } catch (eBf0) {}
        }
        if (AG.pendingQuickLaunch) agEmitQuickLaunch(addon, AG.pendingQuickLaunch);
        agFlushQuickLaunch(addon);
        return;
      }

      // 快速恢复路径 A：后台生成期间降级到极小窗，重新打开时恢复 workspace 模式（Mini 尺寸由原生预设 + 前端精确同步）
      if (AG.hybridPanel && AG.hybridMode && AG.hybridStudyView === study.view && AG.hybridBgMiniFallback) {
        var beforeFallback = agSnapshotViewTree(study.view, 5);
        try {
          if (typeof AG.hybridPanel.showFloatingInMode === "function") {
            AG.hybridPanel.showFloatingInMode(study, "workspace");
          } else if (typeof AG.hybridPanel.showFloatingIn === "function") {
            AG.hybridPanel.showFloatingIn(study);
          }
        } catch (eWsFb) {}
        AG.hybridBgMiniFallback = false;
        AG.hybridVisible = true;
        var capFallback = agCaptureHybridContainer(AG.hybridPanel, study.view, beforeFallback);
        AG.hybridContainerView = capFallback.view;
        AG.hybridContainerVerified = capFallback.verified;
        AG.hybridHiddenByUs = false;
        if (capFallback.verified) {
          if (wantMini) applyHybridMiniInboxFrame(AG.hybridContainerView);
          agBringViewToFront(study.view, AG.hybridContainerView);
          agEnsureHybridResizeHandles(addon);
        } else {
          agResetHybridResizeHandles();
        }
        finishHybridShow();
        return;
      }

      // 快速恢复路径 B：精准隐藏恢复，若目标为迷你小窗则先在隐藏态完成缩窗与前端模式切换，再直接显形（零主窗闪烁）
      if (AG.hybridPanel && AG.hybridMode && AG.hybridStudyView === study.view && agHasVerifiedHybridContainer(study.view)) {
        if (wantMini) {
          var targetView = AG.hybridContainerView;
          applyHybridMiniInboxFrame(targetView);
          AG.hybridHiddenByUs = false;
          AG.hybridVisible = true;
          finishHybridShow();
          agScheduleDeferredAction(0.05, function () {
            try {
              if (!AG.hybridVisible || AG.hybridHiddenByUs || AG.hybridContainerView !== targetView) return;
              targetView.hidden = false;
              agBringViewToFront(study.view, targetView);
              agEnsureHybridResizeHandles(addon);
              agAddPopKeyframeAnim(targetView, 0.94, 1.015, 0.15);
            } catch (eUnhideMini) {}
          });
          return;
        }
        try { AG.hybridContainerView.hidden = false; } catch (eUnhideB) {}
        AG.hybridHiddenByUs = false;
        agBringViewToFront(study.view, AG.hybridContainerView);
        AG.hybridVisible = true;
        agEnsureHybridResizeHandles(addon);
        finishHybridShow();
        return;
      }

      // 全新创建路径（首次打开、用户点了原生关闭按钮、或切换了 study.view）
      agReleaseHybridContainerSafe(true);
      AG.hybridBgMiniFallback = false;
      AG.hybridPanel = null;
      AG.hybridStudyView = null;

      var beforeSnapshot = agSnapshotViewTree(study.view, 5);
      var hp = AddonWebPanel.panel();
      var savedHybridSize = !wantMini ? agLoadSavedHybridSize() : null;
      var maxH = 840;
      try {
        var sbH = study && study.view && study.view.bounds ? Number(study.view.bounds.height || 0) : 0;
        if (sbH > 400) maxH = Math.max(420, Math.min(920, Math.round(sbH - 180)));
        if (savedHybridSize && savedHybridSize.height > maxH) {
          maxH = Math.min(1120, Math.max(maxH, Math.round(savedHybridSize.height)));
        }
      } catch (eSb) {}
      try { hp.maxContentHeight = maxH; } catch (eMh) {}
      hp.onMessage = function (name, payload) {
        return agHandleHybridMessage(AG.addon || addon, name, payload);
      };
      try {
        hp.onClose = function () {
          AG.tourWindowActive = false;
          AG.tourWindowPrev = null;
          agReleaseHybridContainerSafe(true);
          AG.hybridBgMiniFallback = false;
          AG.hybridPanel = null;
          AG.hybridStudyView = null;
          AG.hybridVisible = false;
          agEmitPanelVisible(false);
          try {
            if (agIsPersistentOrbEnabled()) agShowFloatOrb(AG.addon || addon);
          } catch (eOrbClose) {}
          try {
            var s = agGetStudy(AG.addon || addon);
            if (s && typeof s.refreshAddonCommands === "function") s.refreshAddonCommands();
          } catch (eRef) {}
        };
      } catch (eOnClose) {}
      var loaded = false;
      try { loaded = !!hp.loadPanel(); } catch (eLp) { loaded = false; }
      if (!loaded && MN_AGENT_PANEL_HTML && typeof hp.loadHTML === "function") {
        try {
          hp.loadHTML(MN_AGENT_PANEL_HTML);
          loaded = true;
        } catch (eLh) {
          loaded = false;
        }
      }
      if (loaded) {
        AG.hybridPanel = hp;
        AG.hybridMode = true;
        AG.hybridError = "";
      } else {
        AG.hybridError = "loadPanel returned false";
      }
      if (AG.hybridPanel && AG.hybridMode) {
        if (typeof AG.hybridPanel.showFloatingInMode === "function") {
          AG.hybridPanel.showFloatingInMode(study, "workspace");
        } else {
          AG.hybridPanel.showFloatingIn(study);
        }
        AG.hybridStudyView = study.view;
        var cap = agCaptureHybridContainer(hp, study.view, beforeSnapshot);
        AG.hybridContainerView = cap.view;
        AG.hybridContainerVerified = cap.verified;
        AG.hybridHiddenByUs = false;
        if (wantMini) AG.miniCardMode = true;
        else if (opts && opts.mode === "workspace") AG.miniCardMode = false;
        var ensureClearTopToolbar = function (containerView) {
          try {
            if (!containerView || !study || !study.view || !study.view.bounds) return;
            var sb = study.view.bounds;
            var bwC = Number(sb.width || 0);
            var bhC = Number(sb.height || 0);
            if (bwC < 700 || bhC < 520) return;
            var cf = containerView.frame;
            if (!cf) return;
            var topSafe = 96;
            var bottomSafe = 84;
            var curX = Number(cf.x || 0);
            var curY = Number(cf.y || 0);
            var curW = Number(cf.width || 380);
            var curH = Number(cf.height || 640);
            var maxSafeW = Math.max(320, Math.round(bwC - 24));
            var maxSafeH = Math.max(320, Math.round(bhC - topSafe - bottomSafe));
            var pref = savedHybridSize || (AG.savedFrame && AG.savedFrame.width >= 240 && AG.savedFrame.height >= 200 ? AG.savedFrame : null);
            var targetW = pref ? Math.max(280, Math.min(maxSafeW, Math.round(Number(pref.width || curW)))) : curW;
            var targetH = pref ? Math.max(240, Math.min(maxSafeH, Math.round(Number(pref.height || curH)))) : Math.min(curH > 0 ? curH : maxSafeH, maxSafeH);
            var nextY = curY < topSafe ? topSafe : curY;
            if (nextY + targetH > bhC - 16) {
              nextY = Math.max(topSafe, Math.round(bhC - targetH - 24));
            }
            var nextX = curX;
            if (pref) {
              var centerX = curX + curW * 0.5;
              nextX = Math.round(centerX - targetW * 0.5);
            }
            nextX = Math.max(12, Math.min(Math.round(bwC - targetW - 12), Math.round(nextX)));
            var needUpdate = Math.abs(nextX - curX) > 1 || Math.abs(nextY - curY) > 1 || Math.abs(targetW - curW) > 1 || Math.abs(targetH - curH) > 1;
            if (needUpdate) {
              var usedTxInit = false;
              try {
                if (typeof CATransaction !== "undefined" && typeof CATransaction.begin === "function") {
                  CATransaction.begin();
                  usedTxInit = true;
                  if (typeof CATransaction.setDisableActions === "function") CATransaction.setDisableActions(true);
                }
              } catch (eTxI) {}
              try {
                if (containerView.layer && typeof containerView.layer.removeAllAnimations === "function") {
                  containerView.layer.removeAllAnimations();
                }
                containerView.frame = { x: nextX, y: nextY, width: targetW, height: targetH };
              } finally {
                if (usedTxInit) {
                  try { CATransaction.commit(); } catch (eCmI) {}
                }
              }
            }
          } catch (eClearTop) {}
        };
        if (cap.verified) {
          if (wantMini) applyHybridMiniInboxFrame(AG.hybridContainerView);
          else ensureClearTopToolbar(AG.hybridContainerView);
          agEnsureHybridResizeHandles(addon);
        } else {
          agResetHybridResizeHandles();
        }
        if (typeof NSTimer !== "undefined" && typeof NSTimer.scheduledTimerWithTimeInterval === "function") {
          var retryDelays = [0.08, 0.25, 0.6];
          for (var rdi = 0; rdi < retryDelays.length; rdi++) {
            try {
              NSTimer.scheduledTimerWithTimeInterval(retryDelays[rdi], false, function () {
                if (AG.hybridPanel === hp && AG.hybridVisible && AG.hybridStudyView === study.view && !AG.hybridContainerVerified) {
                  var capTimer = agCaptureHybridContainer(hp, study.view, beforeSnapshot);
                  AG.hybridContainerView = capTimer.view;
                  AG.hybridContainerVerified = capTimer.verified;
                  if (capTimer.verified) {
                    if (wantMini) applyHybridMiniInboxFrame(AG.hybridContainerView);
                    else ensureClearTopToolbar(AG.hybridContainerView);
                    agEnsureHybridResizeHandles(addon);
                  } else {
                    agResetHybridResizeHandles();
                  }
                }
              });
            } catch (eCapTmr) {}
          }
        }
        AG.hybridVisible = true;
        finishHybridShow();
        return;
      }
    } catch (eHyb) {
      AG.hybridError = String(eHyb);
      AG.hybridMode = false;
      agReleaseHybridContainerSafe(true);
      AG.hybridBgMiniFallback = false;
      AG.hybridPanel = null;
      AG.hybridStudyView = null;
    }
  }

  if (!AG.webView) {
    var wv = UIWebView.new();
    wv.scalesPageToFit = true;
    AG.webView = wv;

    var mountedNative = false;
    AG.nativeDragError = "";
    try {
      var panel = agMakeView();
      var dragBar = agMakeView();
      var pill = agMakeView();
      var resizeHandle = agMakeCornerResizeView();
      var resizeHandleSW = agMakeCornerResizeView();
      var movePanOpts = {
        cancelsTouchesInView: false,
        delaysTouchesBegan: false,
        maximumNumberOfTouches: 1
      };
      var resizePanOpts = {
        cancelsTouchesInView: true,
        delaysTouchesBegan: false,
        maximumNumberOfTouches: 1
      };
      var panMove = agMakePan(addon, "onPanPanel:", movePanOpts);
      var orbPan = agMakePan(addon, "onPanPanel:", movePanOpts);
      var panResizeSE = agMakePan(addon, "onPanResize:", resizePanOpts);
      var panResizeSW = agMakePan(addon, "onPanResizeSW:", resizePanOpts);
      if (
        panel && dragBar &&
        resizeHandle && resizeHandleSW &&
        panMove && orbPan &&
        panResizeSE && panResizeSW
      ) {
        panel.layer.cornerRadius = 14;
        panel.layer.masksToBounds = true;
        panel.layer.borderWidth = 0.5;
        try {
          var panelThemeV = agGetNativeTheme() === "dark" ? 0.11 : 0.97;
          panel.backgroundColor = UIColor.colorWithWhiteAlpha(panelThemeV, 0.98);
          panel.layer.borderColor = UIColor.colorWithWhiteAlpha(0.75, 0.7).CGColor;
        } catch (eCol) {}
        try { panel.userInteractionEnabled = true; } catch (ePui) {}
        try { wv.autoresizingMask = 18; } catch (eWvAm) {}
        try { dragBar.autoresizingMask = 34; } catch (eDbAm) {}
        try { resizeHandleSW.autoresizingMask = 12; } catch (eSwAm) {}
        try { resizeHandle.autoresizingMask = 9; } catch (eSeAm) {}

        try { dragBar.backgroundColor = UIColor.colorWithWhiteAlpha(0.5, 0.01); } catch (eDb) {
          try { dragBar.backgroundColor = UIColor.clearColor(); } catch (eDb2) {}
        }
        try { dragBar.userInteractionEnabled = true; } catch (eDui) {}
        if (pill) {
          try {
            pill.layer.cornerRadius = 1.5;
            pill.backgroundColor = UIColor.colorWithWhiteAlpha(0.65, 0.65);
            dragBar.addSubview(pill);
          } catch (ePl) {}
        }
        dragBar.addGestureRecognizer(panMove);

        orbPan.enabled = false;
        panel.addGestureRecognizer(orbPan);

        resizeHandle.addGestureRecognizer(panResizeSE);
        resizeHandleSW.addGestureRecognizer(panResizeSW);

        var classicResizePans = [panResizeSE, panResizeSW];
        agRequirePanToFail(panMove, classicResizePans);
        agRequirePanToFail(orbPan, classicResizePans);

        panel.addSubview(wv);
        panel.addSubview(dragBar);
        panel.addSubview(resizeHandleSW);
        panel.addSubview(resizeHandle);
        study.view.addSubview(panel);

        AG.panel = panel;
        AG.dragBar = dragBar;
        AG.dragPill = pill;
        AG.resizeHandle = resizeHandle;
        AG.resizeHandleSW = resizeHandleSW;
        AG.panMove = panMove;
        AG.orbPan = orbPan;
        AG.panResizeSE = panResizeSE;
        AG.panResizeSW = panResizeSW;
        AG.panResizeCorner = null;
        AG.nativeDrag = true;
        AG.nativeCornerResizeActive = true;
        mountedNative = true;
      } else {
        AG.nativeDragError = "missing UIView or UIPanGestureRecognizer";
      }
    } catch (eNative) {
      mountedNative = false;
      AG.panel = null;
      AG.dragBar = null;
      AG.dragPill = null;
      AG.resizeHandle = null;
      AG.resizeHandleSW = null;
      AG.panMove = null;
      AG.orbPan = null;
      AG.panResizeSE = null;
      AG.panResizeSW = null;
      AG.panResizeCorner = null;
      AG.nativeDrag = false;
      AG.nativeCornerResizeActive = false;
      AG.nativeDragError = String(eNative);
    }

    if (!mountedNative) {
      try {
        wv.layer.cornerRadius = 14;
        wv.layer.masksToBounds = true;
        wv.layer.borderWidth = 0.5;
      } catch (e0) {}
      study.view.addSubview(wv);
    }

    agLoadPanelHtml(addon, true);
  }

  var b = study.view.bounds;
  if (!AG.frame) {
    var topSafeInit = b.width >= 700 ? 96 : 64;
    var w = Math.min(390, Math.max(320, b.width - 32));
    var h = Math.min(680, Math.max(360, b.height - topSafeInit - 84));
    agApplyFrame(addon, { x: Math.max(12, b.width - w - 16), y: topSafeInit, width: w, height: h }, false);
    AG.savedFrame = AG.frame;
  } else {
    agApplyFrame(addon, AG.frame, AG.minimized);
  }
  if (wantMini) {
    agHandlePreset(addon, "mini_card");
  }
  if (AG.panel) AG.panel.hidden = false;
  AG.webView.hidden = false;
  AG.lastCtxSig = "";
  agStartPoller(addon);
  agEmitPanelVisible(true);
  if (wantMini && !AG.pendingQuickLaunch) {
    AG.pendingQuickLaunch = { mode: "mini", source: "shortcut" };
  }
  agFlushQuickLaunch(addon);
  agSyncNativeTheme(true);
}

function agHidePanel(addon) {
  if (AG.tourWindowActive) {
    try { agExitTourWindow(addon, {}); } catch (eTourHide) {}
  }
  if (AG.hybridPanel && AG.hybridMode) {
    var studyHide = agGetStudy(addon || AG.addon);
    if (agHasVerifiedHybridContainer(studyHide && studyHide.view)) {
      try {
        AG.hybridContainerView.hidden = true;
        AG.hybridHiddenByUs = true;
        AG.hybridBgMiniFallback = false;
      } catch (eHid) {}
    } else {
      agReleaseHybridContainerSafe(true);
      if (agGetBadgeState(AG.topicId) === "running" && studyHide && typeof AG.hybridPanel.showFloatingInMode === "function") {
        try { AG.hybridPanel.showFloatingInMode(studyHide, "mini"); } catch (eBgMini) {}
        AG.hybridBgMiniFallback = true;
      } else {
        try {
          if (typeof AG.hybridPanel.hideFloating === "function") {
            AG.hybridPanel.hideFloating();
          }
        } catch (eHide) {}
        AG.hybridPanel = null;
        AG.hybridStudyView = null;
        AG.hybridBgMiniFallback = false;
      }
    }
    AG.hybridVisible = false;
  }
  if (AG.panel) AG.panel.hidden = true;
  if (AG.webView) AG.webView.hidden = true;
  agEmitPanelVisible(false);
  try {
    var study = agGetStudy(addon || AG.addon);
    if (study && typeof study.refreshAddonCommands === "function") {
      study.refreshAddonCommands();
    }
  } catch (e) {}
  try {
    if (agIsPersistentOrbEnabled()) {
      agShowFloatOrb(addon || AG.addon);
    }
  } catch (eOrbHide) {}
}

// ---------- 原生贴边悬浮球 + 选卡/选区跟随 + 方案 A 单行胶囊 + 圆弧快捷轮盘 ----------

var AG_PREF_FLOAT_ENABLED = "mnagent_float_orb_enabled_v1";
var AG_PREF_PERSISTENT_ORB_ENABLED = "mnagent_persistent_orb_enabled_v1";
var AG_PREF_FOLLOW_ORB_ENABLED = "mnagent_follow_orb_enabled_v1";
var AG_PREF_WHEEL_ITEMS = "mnagent_radial_wheel_items_v1";
var AG_PREF_ORB_POS = "mnagent_float_orb_pos_v1";

var AG_DEFAULT_WHEEL_ITEMS = [
  {
    id: "builtin-explain",
    name: "通俗解释",
    trigger: "解释",
    emoji: "💡",
    shortLabel: "解释",
    badgeText: "💡",
    isEmoji: true,
    description: "一句话核心直觉 + 分点拆解关键概念",
    prompt: "请用通俗易懂的语言解释当前选中的内容，先给出一句话核心直觉，再分点拆解关键概念。"
  },
  {
    id: "builtin-translate",
    name: "精准翻译",
    trigger: "翻译",
    emoji: "🌐",
    shortLabel: "翻译",
    badgeText: "🌐",
    isEmoji: true,
    description: "保留专业术语对照并补充核心词义",
    prompt: "请准确翻译当前选中的内容，保留专业术语对照，并补充核心词义说明。"
  },
  {
    id: "builtin-formula",
    name: "公式推导",
    trigger: "公式推导",
    emoji: "∑",
    shortLabel: "推导",
    badgeText: "∑",
    isEmoji: true,
    description: "逐行拆解公式符号、前提假设与变形步骤",
    prompt: "请逐行拆解并推导当前选中的公式或定理，说明每个符号的含义、前置假设与关键变形步骤。"
  },
  {
    id: "builtin-cards",
    name: "整理制卡",
    trigger: "整理制卡",
    emoji: "🗂️",
    shortLabel: "制卡",
    badgeText: "🗂️",
    isEmoji: true,
    description: "提炼核心知识点生成结构化复习卡片草稿",
    prompt: "请提炼当前选中内容的核心知识点，整理为结构化复习卡片草稿供我确认写入脑图。"
  },
  {
    id: "builtin-diagnose",
    name: "易错诊断",
    trigger: "易错诊断",
    emoji: "⚠️",
    shortLabel: "纠错",
    badgeText: "⚠️",
    isEmoji: true,
    description: "找出高频易错点、常见误区与避坑提示",
    prompt: "请指出当前选中内容中的高频易错点、常见误区或潜在漏洞，并给出简洁的避坑提示。"
  }
];

function agGetUserDefaults() {
  try {
    if (typeof NSUserDefaults !== "undefined" && typeof NSUserDefaults.standardUserDefaults === "function") {
      return NSUserDefaults.standardUserDefaults();
    }
  } catch (e) {}
  return null;
}

var AG_PREF_HYBRID_SIZE = "MNAgentHybridWorkspaceSize_v1";

function agLoadSavedHybridSize() {
  try {
    var ud = agGetUserDefaults();
    if (!ud) return null;
    var raw = ud.objectForKey(AG_PREF_HYBRID_SIZE);
    if (!raw) return null;
    var parsed = JSON.parse(agStr(raw));
    var w = Number(parsed && parsed.width);
    var h = Number(parsed && parsed.height);
    if (isFinite(w) && isFinite(h) && w >= 240 && h >= 200) {
      return { width: Math.round(w), height: Math.round(h) };
    }
  } catch (eLhs) {}
  return null;
}

function agSaveHybridSize(width, height) {
  try {
    var w = Math.round(Number(width || 0));
    var h = Math.round(Number(height || 0));
    if (!isFinite(w) || !isFinite(h) || w < 240 || h < 200) return { ok: false };
    var ud = agGetUserDefaults();
    if (!ud) return { ok: false };
    ud.setObjectForKey(JSON.stringify({ width: w, height: h }), AG_PREF_HYBRID_SIZE);
    try { if (typeof ud.synchronize === "function") ud.synchronize(); } catch (eSy) {}
    return { ok: true, width: w, height: h };
  } catch (eShs) {
    return { ok: false };
  }
}

function agParseBoolPref(val, fallback) {
  if (val === undefined || val === null) return fallback;
  var s = agStr(val).toLowerCase();
  if (s === "0" || s === "false") return false;
  if (s === "1" || s === "true") return true;
  return fallback;
}

function agLoadFloatOrbPrefs() {
  if (AG.floatOrbInitialized) return;
  AG.floatOrbInitialized = true;
  var ud = agGetUserDefaults();
  if (!ud) return;
  try {
    var legacyValRaw = ud.objectForKey(AG_PREF_FLOAT_ENABLED);
    var hasLegacy = legacyValRaw !== undefined && legacyValRaw !== null;
    var legacyEnabled = hasLegacy ? agParseBoolPref(legacyValRaw, true) : true;

    var persValRaw = ud.objectForKey(AG_PREF_PERSISTENT_ORB_ENABLED);
    var followValRaw = ud.objectForKey(AG_PREF_FOLLOW_ORB_ENABLED);
    var hasPers = persValRaw !== undefined && persValRaw !== null;
    var hasFollow = followValRaw !== undefined && followValRaw !== null;

    AG.persistentOrbEnabled = hasPers ? agParseBoolPref(persValRaw, true) : legacyEnabled;
    AG.followOrbEnabled = hasFollow ? agParseBoolPref(followValRaw, true) : legacyEnabled;
    AG.floatOrbEnabled = AG.persistentOrbEnabled || AG.followOrbEnabled;

    if (hasLegacy && (!hasPers || !hasFollow)) {
      try {
        if (!hasPers) ud.setObjectForKey(AG.persistentOrbEnabled ? "1" : "0", AG_PREF_PERSISTENT_ORB_ENABLED);
        if (!hasFollow) ud.setObjectForKey(AG.followOrbEnabled ? "1" : "0", AG_PREF_FOLLOW_ORB_ENABLED);
        if (typeof ud.synchronize === "function") ud.synchronize();
      } catch (eMig) {}
    }
  } catch (eEn) {}
  try {
    var rawItems = ud.objectForKey(AG_PREF_WHEEL_ITEMS);
    if (rawItems) {
      var parsed = JSON.parse(agStr(rawItems));
      if (Array.isArray(parsed) && parsed.length > 0) {
        AG.wheelItemsCache = parsed.slice(0, 5);
      }
    }
  } catch (eWi) {}
  try {
    var rawPos = ud.objectForKey(AG_PREF_ORB_POS);
    if (rawPos) {
      var pos = JSON.parse(agStr(rawPos));
      if (pos && (pos.side === "left" || pos.side === "right")) {
        AG.floatOrbSide = pos.side;
      }
      if (pos && typeof pos.yRatio === "number" && isFinite(pos.yRatio)) {
        AG.floatOrbYRatio = Math.max(0.14, Math.min(0.84, pos.yRatio));
      }
    }
  } catch (ePos) {}
}

function agIsPersistentOrbEnabled() {
  agLoadFloatOrbPrefs();
  return AG.persistentOrbEnabled !== false;
}

function agIsFollowOrbEnabled() {
  agLoadFloatOrbPrefs();
  return AG.followOrbEnabled !== false;
}

function agIsFloatOrbEnabled() {
  return agIsPersistentOrbEnabled() || agIsFollowOrbEnabled();
}

function agGetFloatOrbConfig() {
  var persistent = agIsPersistentOrbEnabled();
  var follow = agIsFollowOrbEnabled();
  return {
    ok: true,
    enabled: persistent || follow,
    persistentOrbEnabled: persistent,
    followOrbEnabled: follow,
    items: agGetRadialWheelItems()
  };
}

var AG_WHEEL_OPEN_CHAT_ITEM = {
  id: "__open_chat__",
  name: "直接打开小窗提问",
  trigger: "对话",
  emoji: "💬",
  shortLabel: "对话",
  badgeText: "💬",
  isEmoji: true,
  isOpenChat: true,
  prompt: ""
};

function agGetRadialWheelItems(omitOpenChat) {
  agLoadFloatOrbPrefs();
  var base = (Array.isArray(AG.wheelItemsCache) && AG.wheelItemsCache.length > 0)
    ? AG.wheelItemsCache.slice(0, 7)
    : AG_DEFAULT_WHEEL_ITEMS.slice(0, 7);
  var out = [];
  for (var i = 0; i < base.length; i++) {
    if (base[i] && base[i].id !== "__open_chat__") out.push(base[i]);
  }
  if (!omitOpenChat && !agPanelVisible()) out.push(AG_WHEEL_OPEN_CHAT_ITEM);
  return out;
}

function agIsStudyDarkTheme(study) {
  try {
    if (study && study.view && study.view.traitCollection && Number(study.view.traitCollection.userInterfaceStyle) === 2) {
      return true;
    }
  } catch (e1) {}
  try {
    if (typeof UIScreen !== "undefined" && UIScreen.mainScreen && UIScreen.mainScreen().traitCollection) {
      if (Number(UIScreen.mainScreen().traitCollection.userInterfaceStyle) === 2) return true;
    }
  } catch (e2) {}
  return false;
}

function agSyncRadialWheelConfig(addon, items) {
  agLoadFloatOrbPrefs();
  var list = [];
  if (Array.isArray(items)) {
    for (var i = 0; i < items.length && list.length < 7; i++) {
      var it = items[i];
      if (!it || !it.name || !it.prompt) continue;
      var badgeText = agStr(it.badgeText || it.emoji || it.shortLabel || it.name).trim();
      var shortLabel = agStr(it.shortLabel || it.name).trim().slice(0, 2);
      list.push({
        id: agStr(it.id || ("wheel-" + i)),
        name: agStr(it.name).slice(0, 28),
        trigger: agStr(it.trigger || it.name).slice(0, 20),
        emoji: agStr(it.emoji || ""),
        shortLabel: shortLabel || "AI",
        badgeText: badgeText || shortLabel || "AI",
        isEmoji: Boolean(it.isEmoji),
        description: agStr(it.description || it.desc || it.subtitle || "").trim().slice(0, 80),
        prompt: agStr(it.prompt).slice(0, 4000)
      });
    }
  }
  AG.wheelItemsCache = list.length > 0 ? list : AG_DEFAULT_WHEEL_ITEMS;
  try {
    var ud = agGetUserDefaults();
    if (ud) {
      ud.setObjectForKey(JSON.stringify(AG.wheelItemsCache), AG_PREF_WHEEL_ITEMS);
      if (typeof ud.synchronize === "function") ud.synchronize();
    }
  } catch (eSave) {}
  return { ok: true, count: AG.wheelItemsCache.length };
}

function agSetFloatOrbConfig(addon, cfg) {
  agLoadFloatOrbPrefs();
  var nextPersistent = agIsPersistentOrbEnabled();
  var nextFollow = agIsFollowOrbEnabled();
  if (typeof cfg === "boolean") {
    nextPersistent = cfg;
    nextFollow = cfg;
  } else if (cfg && typeof cfg === "object") {
    var hasPersistent = typeof cfg.persistentOrbEnabled === "boolean";
    var hasFollow = typeof cfg.followOrbEnabled === "boolean";
    var hasLegacy = typeof cfg.enabled === "boolean";
    if (hasPersistent) nextPersistent = cfg.persistentOrbEnabled;
    else if (hasLegacy) nextPersistent = cfg.enabled;
    if (hasFollow) nextFollow = cfg.followOrbEnabled;
    else if (hasLegacy) nextFollow = cfg.enabled;
  }
  AG.persistentOrbEnabled = nextPersistent;
  AG.followOrbEnabled = nextFollow;
  AG.floatOrbEnabled = nextPersistent || nextFollow;
  try {
    var ud = agGetUserDefaults();
    if (ud) {
      ud.setObjectForKey(nextPersistent ? "1" : "0", AG_PREF_PERSISTENT_ORB_ENABLED);
      ud.setObjectForKey(nextFollow ? "1" : "0", AG_PREF_FOLLOW_ORB_ENABLED);
      ud.setObjectForKey(AG.floatOrbEnabled ? "1" : "0", AG_PREF_FLOAT_ENABLED);
      if (typeof ud.synchronize === "function") ud.synchronize();
    }
  } catch (eSaveEn) {}
  if (!nextPersistent) {
    if (AG.wheelVisible && AG.wheelHidFloatOrb) agDismissRadialWheel();
    agHideFloatOrb();
  } else {
    try { agShowFloatOrb(addon || AG.addon); } catch (eOrbOn) {}
  }
  if (!nextFollow) {
    if (AG.wheelVisible && AG.wheelHidFollowBtn) agDismissRadialWheel();
    agHideFollowButton();
  }
  if (!nextPersistent && !nextFollow) {
    agDismissCapsule();
    agDismissRadialWheel();
  }
  return {
    ok: true,
    enabled: AG.floatOrbEnabled,
    persistentOrbEnabled: nextPersistent,
    followOrbEnabled: nextFollow
  };
}

function agSetFloatOrbEnabled(addon, enabled) {
  return agSetFloatOrbConfig(addon, { enabled: Boolean(enabled) });
}

function agSaveFloatOrbPos() {
  try {
    var ud = agGetUserDefaults();
    if (ud) {
      ud.setObjectForKey(
        JSON.stringify({ side: AG.floatOrbSide, yRatio: AG.floatOrbYRatio }),
        AG_PREF_ORB_POS
      );
      if (typeof ud.synchronize === "function") ud.synchronize();
    }
  } catch (e) {}
}

function agGetSafeTopOffset(study) {
  // 严格避开 MN5 顶部沉浸式胶囊工具栏，绝不从 y = 0 铺遮罩
  var topSafe = 92;
  try {
    if (study && study.view && study.view.safeAreaInsets) {
      var insetTop = Number(study.view.safeAreaInsets.top || 0);
      if (insetTop > 0) topSafe = Math.max(topSafe, Math.round(insetTop + 56));
    }
  } catch (e) {}
  return topSafe;
}

function agGetBrandLogoImage() {
  if (AG.logoImage) return AG.logoImage;
  try {
    if (AG.mainPath && typeof UIImage !== "undefined" && typeof UIImage.imageWithContentsOfFile === "function") {
      var img = UIImage.imageWithContentsOfFile(AG.mainPath + "/icon.png");
      if (img) {
        AG.logoImage = img;
        return img;
      }
    }
  } catch (e) {}
  return null;
}

function agFloatLog(msg) {
  try {
    var line = "[MNAgentFloat] " + msg;
    if (typeof JSB !== "undefined" && JSB && typeof JSB.log === "function") {
      JSB.log(line);
    } else if (typeof console !== "undefined" && console && typeof console.log === "function") {
      console.log(line);
    }
  } catch (eLog) {}
}

function agCreateCircularLogoView(size, borderWidth, filledAccent) {
  var btn = null;
  try {
    if (typeof UIButton !== "undefined" && typeof UIButton.buttonWithType === "function") {
      btn = UIButton.buttonWithType(0);
    }
  } catch (eBtn) {}
  if (!btn) return null;

  var bw = typeof borderWidth === "number" ? borderWidth : 1.5;
  var radius = size / 2;
  var accentBlue = UIColor.colorWithRedGreenBlueAlpha(0.0, 0.48, 1.0, 1.0);
  try {
    btn.frame = { x: 0, y: 0, width: size, height: size };
    btn.backgroundColor = filledAccent ? accentBlue : UIColor.whiteColor();
    btn.layer.cornerRadius = radius;
    btn.clipsToBounds = true;
    btn.layer.masksToBounds = true;
    btn.layer.borderWidth = bw;
    btn.layer.borderColor = filledAccent
      ? UIColor.colorWithWhiteAlpha(1.0, 0.85).CGColor
      : UIColor.colorWithWhiteAlpha(0.11, 0.82).CGColor;
    btn.userInteractionEnabled = true;
  } catch (eStyle) {}

  // 纯净圆形星芒图标（去除方框底图，与圆形悬浮球/轮盘视觉统一）
  try {
    btn.setTitleForState("✦", 0);
    btn.setTitleColorForState(filledAccent ? UIColor.whiteColor() : accentBlue, 0);
    btn.titleLabel.font = UIFont.boldSystemFontOfSize(Math.round(size * 0.56));
    btn.titleLabel.textAlignment = 1;
  } catch (eGlyph) {}
  return btn;
}

function agAddPopKeyframeAnim(view, fromScale, overshootScale, duration) {
  try {
    if (!view || !view.layer || typeof CAKeyframeAnimation === "undefined") return;
    var anim = CAKeyframeAnimation.animationWithKeyPath("transform.scale");
    if (!anim) return;
    anim.values = [fromScale || 0.65, overshootScale || 1.06, 1.0];
    anim.keyTimes = [0.0, 0.68, 1.0];
    anim.duration = duration || 0.22;
    anim.removedOnCompletion = true;
    view.layer.addAnimationForKey(anim, "agPopScale");

    var op = CAKeyframeAnimation.animationWithKeyPath("opacity");
    if (op) {
      op.values = [0.0, 1.0];
      op.keyTimes = [0.0, 1.0];
      op.duration = (duration || 0.22) * 0.7;
      op.removedOnCompletion = true;
      view.layer.addAnimationForKey(op, "agPopOpacity");
    }
  } catch (eAnim) {}
}

function agAddPositionXKeyframeAnim(view, fromX, toX, duration) {
  try {
    if (!view || !view.layer || typeof CAKeyframeAnimation === "undefined") return;
    var anim = CAKeyframeAnimation.animationWithKeyPath("position.x");
    if (!anim) return;
    var midX = toX + (toX > fromX ? 3 : -3);
    anim.values = [fromX, midX, toX];
    anim.keyTimes = [0.0, 0.78, 1.0];
    anim.duration = duration || 0.24;
    anim.removedOnCompletion = true;
    view.layer.addAnimationForKey(anim, "agSnapX");
  } catch (eSnap) {}
}

function agParseWinRect(rawRect) {
  if (!rawRect) return null;
  try {
    if (typeof rawRect === "object" && rawRect.width !== undefined && rawRect.height !== undefined) {
      var w = Number(rawRect.width || 0);
      var h = Number(rawRect.height || 0);
      if (w > 0 || h > 0) {
        return { x: Number(rawRect.x || 0), y: Number(rawRect.y || 0), width: w, height: h };
      }
    }
    var s = agStr(rawRect);
    var m = s.match(/\{\{\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\}\s*,\s*\{\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\}\}/);
    if (m) {
      return {
        x: Number(m[1]),
        y: Number(m[2]),
        width: Number(m[3]),
        height: Number(m[4])
      };
    }
  } catch (e) {}
  return null;
}

function agConvertWinRectToStudyView(study, winRect) {
  if (!study || !study.view || !winRect) return null;
  try {
    if (typeof study.view.convertRectFromView === "function") {
      var r = study.view.convertRectFromView(winRect, null);
      if (r && (Number(r.width || 0) > 0 || Number(r.height || 0) > 0)) {
        return { x: Number(r.x || 0), y: Number(r.y || 0), width: Number(r.width || 0), height: Number(r.height || 0) };
      }
    }
  } catch (e) {}
  return winRect;
}

// 卡片 4 级锚点定位：
// 1. mindmapView.selViewLst 匹配 noteId
// 2. PopupMenu.currentMenu().targetWinRect
// 3. notification.userInfo.winRect
// 4. notification.sender
function agResolveCardAnchorRect(study, notification, noteId) {
  if (!study || !study.view) return null;
  // Level 1: mindmapView.selViewLst 匹配 noteId
  try {
    var mm = null;
    if (study.readerController && study.readerController.mindMapView) {
      mm = study.readerController.mindMapView;
    } else if (study.mindMapView) {
      mm = study.mindMapView;
    }
    var selLst = mm && mm.selViewLst ? mm.selViewLst : null;
    if (selLst && selLst.length > 0) {
      var pickedView = null;
      for (var i = 0; i < selLst.length; i++) {
        var sv = selLst[i];
        if (!sv) continue;
        var svNoteId = "";
        try {
          if (sv.note && sv.note.note && sv.note.note.noteId) svNoteId = agStr(sv.note.note.noteId);
          else if (sv.note && sv.note.noteId) svNoteId = agStr(sv.note.noteId);
        } catch (eSn) {}
        if (noteId && svNoteId === noteId) {
          pickedView = sv;
          break;
        }
        if (!pickedView) pickedView = sv;
      }
      if (pickedView && pickedView.frame) {
        var sup = pickedView.superview || mm;
        if (sup && typeof study.view.convertRectFromView === "function") {
          var cr = study.view.convertRectFromView(pickedView.frame, sup);
          if (cr && Number(cr.width || 0) > 8 && Number(cr.height || 0) > 8) {
            return { x: Number(cr.x || 0), y: Number(cr.y || 0), width: Number(cr.width || 0), height: Number(cr.height || 0) };
          }
        }
      }
    }
  } catch (eL1) {}

  // Level 2: PopupMenu.currentMenu().targetWinRect
  try {
    if (typeof PopupMenu !== "undefined" && typeof PopupMenu.currentMenu === "function") {
      var curMenu = PopupMenu.currentMenu();
      var tr = curMenu ? agParseWinRect(curMenu.targetWinRect || curMenu.winRect) : null;
      if (tr) return agConvertWinRectToStudyView(study, tr);
    }
  } catch (eL2) {}

  // Level 3: notification.userInfo.winRect
  try {
    var ui = notification && notification.userInfo ? notification.userInfo : null;
    var ur = ui ? agParseWinRect(ui.winRect) : null;
    if (ur) return agConvertWinRectToStudyView(study, ur);
  } catch (eL3) {}

  // Level 4: notification.sender
  try {
    var snd = notification && notification.sender ? notification.sender : null;
    if (snd) {
      var sndView = snd.view || snd;
      if (sndView && sndView.frame && sndView.superview && typeof study.view.convertRectFromView === "function") {
        var sr = study.view.convertRectFromView(sndView.frame, sndView.superview);
        if (sr && Number(sr.width || 0) > 4) {
          return { x: Number(sr.x || 0), y: Number(sr.y || 0), width: Number(sr.width || 0), height: Number(sr.height || 0) };
        }
      }
    }
  } catch (eL4) {}

  return null;
}

function agResolveSelectionAnchorRect(study, notification) {
  if (!study || !study.view) return null;
  try {
    if (typeof PopupMenu !== "undefined" && typeof PopupMenu.currentMenu === "function") {
      var curMenu = PopupMenu.currentMenu();
      var tr = curMenu ? agParseWinRect(curMenu.targetWinRect || curMenu.winRect) : null;
      if (tr) return agConvertWinRectToStudyView(study, tr);
    }
  } catch (e1) {}
  try {
    var ui = notification && notification.userInfo ? notification.userInfo : null;
    var ur = ui ? agParseWinRect(ui.winRect) : null;
    if (ur) return agConvertWinRectToStudyView(study, ur);
  } catch (e2) {}
  try {
    var snd = notification && notification.sender ? notification.sender : null;
    var sndView = snd && (snd.view || snd);
    if (sndView && sndView.frame && sndView.superview && typeof study.view.convertRectFromView === "function") {
      var sr = study.view.convertRectFromView(sndView.frame, sndView.superview);
      if (sr && Number(sr.width || 0) > 4) {
        return { x: Number(sr.x || 0), y: Number(sr.y || 0), width: Number(sr.width || 0), height: Number(sr.height || 0) };
      }
    }
  } catch (e3) {}
  return null;
}

function agCaptureSelectionPayload(addon, notification) {
  var docCtrl = null;
  try {
    var ui = notification && notification.userInfo ? notification.userInfo : null;
    if (ui && ui.docController) docCtrl = ui.docController;
  } catch (e0) {}
  if (!docCtrl) {
    try {
      var study = agGetStudy(addon);
      if (study && study.readerController && study.readerController.currentDocumentController) {
        docCtrl = study.readerController.currentDocumentController;
      }
    } catch (e1) {}
  }

  var selText = "";
  try {
    if (docCtrl && docCtrl.selectionText) selText = agStr(docCtrl.selectionText).trim();
  } catch (e2) {}
  if (!selText) {
    try {
      var fallbackSel = agReadSelection(addon);
      if (fallbackSel && fallbackSel.text) selText = agStr(fallbackSel.text).trim();
    } catch (e3) {}
  }

  var imgDataUrl = "";
  try {
    if (docCtrl && typeof docCtrl.imageFromSelection === "function") {
      var uiImg = docCtrl.imageFromSelection();
      if (uiImg) {
        var converted = agUiImageToDataUrl(uiImg, 0.82);
        if (converted) imgDataUrl = converted;
      }
    }
  } catch (e4) {}

  return {
    text: selText,
    imageDataUrl: imgDataUrl,
    hasImage: Boolean(imgDataUrl)
  };
}

function agStopFollowWatchdog() {
  try {
    if (AG.followWatchdog && typeof AG.followWatchdog.invalidate === "function") {
      AG.followWatchdog.invalidate();
    }
  } catch (eWd) {}
  AG.followWatchdog = null;
  AG.followMissCount = 0;
}

function agStartFollowWatchdog(addon) {
  agStopFollowWatchdog();
  if (typeof NSTimer === "undefined" || typeof NSTimer.scheduledTimerWithTimeInterval !== "function") {
    return;
  }
  try {
    AG.followWatchdog = NSTimer.scheduledTimerWithTimeInterval(0.25, true, function () {
      try {
        if (!AG.followBtnView) {
          agStopFollowWatchdog();
          return;
        }
        if (AG.wheelVisible) {
          AG.followMissCount = 0;
          return;
        }
        var study = agGetStudy(addon || AG.addon);
        if (!study || !study.view || AG.followBtnStudyView !== study.view) {
          agHideFollowButton();
          return;
        }
        // 卡片跟随按钮在纯文档模式（脑图已收起）下不可能处于活跃态，立即清理
        if (AG.followCtx && AG.followCtx.kind === "note" && Number(study.studyMode) === 0) {
          agHideFollowButton();
          return;
        }
        var liveMenu = agReadNativeMenuFrame(study, null);
        if (liveMenu) {
          AG.followMissCount = 0;
          return;
        }
        // 给 MN5 弹窗动画预留 320ms 缓冲，之后若连续 2 帧（~0.5s）无原生菜单则视为 MN5 漏发关闭通知，自动清理残留按钮
        var elapsed = Date.now() - Number(AG.followShownAt || 0);
        if (elapsed < 320) return;
        AG.followMissCount = (AG.followMissCount || 0) + 1;
        if (AG.followMissCount >= 2) {
          agHideFollowButton();
        }
      } catch (eTick) {}
    });
  } catch (eStartWd) {}
}

function agCancelFollowPressTimer() {
  try {
    if (AG.followPressTimer && typeof AG.followPressTimer.invalidate === "function") {
      AG.followPressTimer.invalidate();
    }
  } catch (eInv) {}
  AG.followPressTimer = null;
}

function agHideFollowButton() {
  agStopFollowWatchdog();
  agCancelFollowPressTimer();
  AG.followTouchActive = false;
  try {
    if (AG.followBtnView) {
      AG.followBtnView.removeFromSuperview();
    }
  } catch (e) {}
  AG.followBtnView = null;
  AG.followBtnStudyView = null;
}

function agIsOwnFloatView(v) {
  if (!v) return false;
  return (
    v === AG.followBtnView ||
    v === AG.floatOrbView ||
    v === AG.panel ||
    v === AG.wheelContainer ||
    v === AG.wheelBackdrop
  );
}

function agReadNativeMenuFrame(study, anchorRect) {
  if (!study || !study.view) return null;
  // 1. 优先读取 MN5 原生 PopupMenu.currentMenu().frame（与 MNCommentMover / MNPinner 同一套权威坐标）
  try {
    if (typeof PopupMenu !== "undefined" && PopupMenu && typeof PopupMenu.currentMenu === "function") {
      var menu = PopupMenu.currentMenu();
      if (menu && menu.visible !== false && menu.visible !== 0) {
        var raw = agParseWinRect(menu.frame);
        if (raw && raw.width >= 40 && raw.height >= 20) {
          var conv = agConvertWinRectToStudyView(study, raw);
          if (conv && conv.width >= 40 && conv.height >= 20) {
            return conv;
          }
        }
      }
    }
  } catch (eMenu) {}

  // 2. 兜底扫描 study.view.subviews 中符合 MN5 黑色弹出工具条形态的视图（高 32~54pt、宽 >=110pt 且含 3+ 按钮）
  try {
    var subs = study.view.subviews;
    if (!subs || !subs.length) return null;
    var candidates = [];
    for (var i = 0; i < subs.length; i++) {
      var v = subs[i];
      if (!v || v.hidden || Number(v.alpha === undefined ? 1 : v.alpha) < 0.05) continue;
      if (agIsOwnFloatView(v)) continue;
      var f = v.frame;
      if (!f) continue;
      var w = Number(f.width || 0);
      var h = Number(f.height || 0);
      var isBar = (h >= 32 && h <= 54 && w >= 110) || (w >= 32 && w <= 54 && h >= 110);
      if (!isBar) continue;
      var childCount = 0;
      try {
        var cs = v.subviews;
        if (cs && cs.length >= 3) {
          for (var j = 0; j < cs.length; j++) {
            var cf = cs[j] && cs[j].frame;
            if (!cf) continue;
            var cw = Number(cf.width || 0);
            var ch = Number(cf.height || 0);
            if ((cw >= 14 && cw <= 90 && ch >= 24 && ch <= 54) || (ch >= 14 && ch <= 90 && cw >= 24 && cw <= 54)) {
              childCount++;
            }
          }
        }
      } catch (eCs) {}
      if (childCount >= 3) {
        candidates.push({ x: Number(f.x || 0), y: Number(f.y || 0), width: w, height: h });
      }
    }
    if (candidates.length === 1) return candidates[0];
    if (candidates.length > 1) {
      if (anchorRect) {
        var acx = anchorRect.x + anchorRect.width / 2;
        var acy = anchorRect.y + anchorRect.height / 2;
        candidates.sort(function (a, b) {
          var da = Math.pow(a.x + a.width / 2 - acx, 2) + Math.pow(a.y + a.height / 2 - acy, 2);
          var db = Math.pow(b.x + b.width / 2 - acx, 2) + Math.pow(b.y + b.height / 2 - acy, 2);
          return da - db;
        });
      }
      return candidates[0];
    }
  } catch (eScan) {}
  return null;
}

function agCollectFollowObstacles(study, menu) {
  var list = [];
  if (menu) list.push(menu);
  try {
    var subs = study.view.subviews;
    if (!subs || !subs.length) return list;
    for (var i = 0; i < subs.length; i++) {
      var v = subs[i];
      if (!v || v.hidden || Number(v.alpha === undefined ? 1 : v.alpha) < 0.05) continue;
      if (agIsOwnFloatView(v)) continue;
      var f = v.frame;
      if (!f) continue;
      var w = Number(f.width || 0);
      var h = Number(f.height || 0);
      var isPluginBtn = w >= 26 && w <= 74 && h >= 26 && h <= 74;
      var isBar = (h >= 32 && h <= 56 && w >= 110) || (w >= 32 && w <= 56 && h >= 110);
      if (isPluginBtn || isBar) {
        list.push({ x: Number(f.x || 0), y: Number(f.y || 0), width: w, height: h });
      }
    }
  } catch (eObs) {}
  return list;
}

function agComputeFollowButtonFrame(study, kind, anchorRect, size) {
  var sb = study.view.bounds;
  var bw = Number(sb.width || 0);
  var bh = Number(sb.height || 0);
  var topSafe = agGetSafeTopOffset(study);
  var pad = 10;
  var bottomSafe = 78;

  var menu = agReadNativeMenuFrame(study, anchorRect);
  var obstacles = agCollectFollowObstacles(study, menu);

  function hits(f) {
    for (var i = 0; i < obstacles.length; i++) {
      var r = obstacles[i];
      if (
        f.x < r.x + r.width + 4 &&
        f.x + f.width + 4 > r.x &&
        f.y < r.y + r.height + 4 &&
        f.y + f.height + 4 > r.y
      ) {
        return true;
      }
    }
    return false;
  }

  function inside(f) {
    return (
      f.x >= pad &&
      f.y >= topSafe + 6 &&
      f.x + f.width <= bw - pad &&
      f.y + f.height <= bh - bottomSafe
    );
  }

  var step = size + 8; // 46pt 步进，与其他插件圆钮整齐顺排
  var tries = [];

  if (kind === "note" && anchorRect && anchorRect.width >= 24 && anchorRect.height >= 20) {
    // 脑图选卡：回归贴在选中卡片右下角外侧（伸手即点不跑远），同时自动避让同侧其他插件的评论条/按钮
    var rx = Math.round(anchorRect.x + anchorRect.width + 8);
    var lx = Math.round(anchorRect.x - size - 8);
    var botY = Math.round(anchorRect.y + anchorRect.height - size - 2);
    var midUpY = Math.round(anchorRect.y + anchorRect.height - size - step - 2);
    var topY = Math.round(anchorRect.y + 2);
    // 右侧由下往上顺移避让 -> 左侧由下往上顺移避让 -> 卡片下方/上方右角
    tries.push(
      { x: rx, y: botY, width: size, height: size },
      { x: rx, y: midUpY, width: size, height: size },
      { x: rx, y: topY, width: size, height: size },
      { x: rx + step, y: botY, width: size, height: size },
      { x: lx, y: botY, width: size, height: size },
      { x: lx, y: midUpY, width: size, height: size },
      { x: lx, y: topY, width: size, height: size },
      { x: Math.round(anchorRect.x + anchorRect.width - size), y: Math.round(anchorRect.y + anchorRect.height + 8), width: size, height: size },
      { x: Math.round(anchorRect.x + anchorRect.width - size), y: Math.round(anchorRect.y - size - 8), width: size, height: size }
    );
  }

  if (menu) {
    // PDF 选区首选（以及脑图兜底）：紧贴 MN5 黑色菜单条正上方（留 6pt 间距），向右自动避让其他插件圆钮
    var aboveY = Math.round(menu.y - 6 - size);
    var maxRowX = Math.min(bw - pad - size, Math.max(menu.x + menu.width, menu.x + step * 6));
    for (var ax = Math.round(menu.x); ax <= maxRowX; ax += step) {
      tries.push({ x: ax, y: aboveY, width: size, height: size });
    }
    var belowY = Math.round(menu.y + menu.height + 6);
    for (var bx = Math.round(menu.x); bx <= maxRowX; bx += step) {
      tries.push({ x: bx, y: belowY, width: size, height: size });
    }
    var midY = Math.round(menu.y + (menu.height - size) / 2);
    tries.push(
      { x: Math.round(menu.x + menu.width + 8), y: midY, width: size, height: size },
      { x: Math.round(menu.x - size - 8), y: midY, width: size, height: size }
    );
  } else if (anchorRect && kind !== "note") {
    var rAboveY = Math.round(anchorRect.y - 6 - size);
    var rBelowY = Math.round(anchorRect.y + anchorRect.height + 6);
    tries.push(
      { x: Math.round(anchorRect.x), y: rAboveY, width: size, height: size },
      { x: Math.round(anchorRect.x + anchorRect.width - size), y: rAboveY, width: size, height: size },
      { x: Math.round(anchorRect.x), y: rBelowY, width: size, height: size },
      { x: Math.round(anchorRect.x + anchorRect.width - size), y: rBelowY, width: size, height: size }
    );
  }

  for (var t = 0; t < tries.length; t++) {
    if (inside(tries[t]) && !hits(tries[t])) {
      return tries[t];
    }
  }

  var fx = (kind === "note" && anchorRect)
    ? Math.round(anchorRect.x + anchorRect.width + 8)
    : menu ? Math.round(menu.x) : anchorRect ? Math.round(anchorRect.x) : Math.round(bw - size - 24);
  var fy = (kind === "note" && anchorRect)
    ? Math.round(anchorRect.y + anchorRect.height - size - 2)
    : menu ? Math.round(menu.y - 6 - size) : anchorRect ? Math.round(anchorRect.y - 6 - size) : Math.round(bh * 0.45);
  if (fy < topSafe + 6 && menu && kind !== "note") fy = Math.round(menu.y + menu.height + 6);
  fx = Math.max(pad, Math.min(bw - size - pad, fx));
  fy = Math.max(topSafe + 6, Math.min(bh - size - bottomSafe, fy));
  return { x: fx, y: fy, width: size, height: size };
}

function agShowFollowButton(addon, kind, rect, ctxData) {
  if (!agIsFollowOrbEnabled()) return;
  var study = agGetStudy(addon);
  if (!study || !study.view || !study.view.bounds) return;
  if (AG.wheelVisible) return;

  var showSeq = (AG.followHideSeq = (AG.followHideSeq || 0) + 1);
  agHideFollowButton();
  var sb = study.view.bounds;
  var bw = Number(sb.width || 0);
  var bh = Number(sb.height || 0);
  if (bw < 240 || bh < 240) return;

  var size = 38;
  var frame = agComputeFollowButtonFrame(study, kind, rect, size);

  var btn = agCreateCircularLogoView(size, 1.8);
  if (!btn) return;
  btn.frame = frame;
  try {
    var dark = agIsStudyDarkTheme(study);
    btn.backgroundColor = dark
      ? UIColor.colorWithRedGreenBlueAlpha(0.15, 0.15, 0.17, 1.0)
      : UIColor.whiteColor();
    btn.layer.borderColor = dark
      ? UIColor.colorWithWhiteAlpha(0.95, 0.82).CGColor
      : UIColor.colorWithWhiteAlpha(0.11, 0.85).CGColor;
    btn.userInteractionEnabled = true;
  } catch (eUi) {}

  // 改用 MN5 已验证的原生 UIButton TouchDown + NSTimer(0.28s) + UIPanGestureRecognizer，
  // 不依赖可能缺失的 UILongPressGestureRecognizer，并在触发时刻动态判断 agPanelVisible()。
  try {
    btn.addTargetActionForControlEvents(addon, "onFollowTouchDown:", 1 << 0);
    btn.addTargetActionForControlEvents(addon, "onFollowTouchUpInside:", 1 << 6);
    btn.addTargetActionForControlEvents(addon, "onFollowTouchUpOutside:", 1 << 7);
    btn.addTargetActionForControlEvents(addon, "onFollowTouchCancel:", 1 << 8);
  } catch (eBtnEvt) {
    agFloatLog("bind follow control events failed: " + eBtnEvt);
  }
  try {
    var pan = agMakePan(addon, "onPanFollowButton:", {
      cancelsTouchesInView: false,
      delaysTouchesBegan: false,
      maximumNumberOfTouches: 1
    });
    if (pan) btn.addGestureRecognizer(pan);
  } catch (ePan) {
    agFloatLog("bind follow pan failed: " + ePan);
  }

  try {
    study.view.addSubview(btn);
    agBringViewToFront(study.view, btn);
  } catch (eAdd) {
    return;
  }

  AG.followBtnView = btn;
  AG.followBtnStudyView = study.view;
  AG.followCtx = ctxData || { kind: kind };
  AG.followShownAt = Date.now();
  AG.followMissCount = 0;
  agAddPopKeyframeAnim(btn, 0.38, 1.08, 0.22);
  agStartFollowWatchdog(addon);

  // 0.09s 后复检一次：待 MN5 黑条最终落位及其他插件（如 MNCommentMover）按钮挂上后，自动对齐同排空位并置顶
  agScheduleDeferredAction(0.09, function () {
    try {
      if (showSeq !== AG.followHideSeq || AG.wheelVisible || !AG.followBtnView || AG.followBtnView !== btn) return;
      var st2 = agGetStudy(addon);
      if (!st2 || !st2.view || !st2.view.bounds) return;
      var nextFrame = agComputeFollowButtonFrame(st2, kind, rect, size);
      if (
        Math.abs(nextFrame.x - btn.frame.x) > 1 ||
        Math.abs(nextFrame.y - btn.frame.y) > 1
      ) {
        btn.frame = nextFrame;
      }
      agBringViewToFront(st2.view, btn);
    } catch (eRelayout) {}
  });
}

// 原生单行输入框已应 Owner 要求移除（避免 iPad 弹出输入法遮挡整个阅读界面）
function agDismissCapsule() {
  AG.capsuleView = null;
  AG.capsuleBackdrop = null;
  AG.capsuleTextField = null;
  AG.capsuleCtx = null;
}

// ---------- 1:1 复刻原型：原生圆弧快捷指令轮盘 ----------

function agDismissRadialWheel() {
  agCancelFollowPressTimer();
  AG.followTouchActive = false;
  AG.followLastPt = null;
  try { if (AG.wheelContainer) AG.wheelContainer.removeFromSuperview(); } catch (e1) {}
  try { if (AG.wheelBackdrop) AG.wheelBackdrop.removeFromSuperview(); } catch (e2) {}
  try {
    if (AG.wheelHidFloatOrb && AG.floatOrbView && agIsPersistentOrbEnabled()) AG.floatOrbView.hidden = false;
  } catch (e3) {}
  try {
    if (AG.wheelHidFollowBtn && AG.followBtnView && agIsFollowOrbEnabled()) {
      AG.followBtnView.hidden = false;
      AG.followBtnView.layer.opacity = 1;
    }
  } catch (e4) {}
  AG.wheelHidFloatOrb = false;
  AG.wheelHidFollowBtn = false;
  AG.wheelContainer = null;
  AG.wheelBackdrop = null;
  AG.wheelPreviewPill = null;
  AG.wheelPreviewLabel = null;
  AG.wheelPreviewDescLabel = null;
  AG.wheelGuideDots = null;
  AG.wheelButtons = null;
  AG.wheelVisible = false;
  AG.wheelMode = "";
  AG.wheelActiveIdx = -1;
  AG.wheelCtx = null;
  AG.wheelStudyView = null;
  AG.wheelAnchorPt = null;
  AG.wheelTracking = false;
}

var AG_WHEEL_CENTER_RADIUS = 28;
var AG_WHEEL_HIT_SLOP = 4;

function agWheelDistanceSquared(pt, x, y) {
  var dx = pt.x - x;
  var dy = pt.y - y;
  return dx * dx + dy * dy;
}

function agWheelItemDescription(item) {
  if (!item) return "";
  var raw = agStr(item.description || item.desc || item.subtitle || "").trim();
  if (!raw && item.prompt) {
    raw = agStr(item.prompt)
      .replace(/\s+/g, " ")
      .replace(/^请(用|先|帮我|根据|针对|基于|对)?/, "")
      .trim();
  }
  if (!raw) return "松手立即执行该快捷指令";
  return raw.length > 26 ? raw.slice(0, 25) + "…" : raw;
}

function agWheelSectorHitIndex(pt, center) {
  var list = AG.wheelButtons || [];
  if (!list.length || !pt || !center) return -1;
  if (agWheelDistanceSquared(pt, center.x, center.y) <= AG_WHEEL_CENTER_RADIUS * AG_WHEEL_CENTER_RADIUS) {
    return -1;
  }
  var ptrAng = Math.atan2(pt.y - center.y, pt.x - center.x);
  var best = -1;
  var minDiff = Infinity;
  for (var i = 0; i < list.length; i++) {
    var entry = list[i];
    var btnAng = Math.atan2(entry.cy - center.y, entry.cx - center.x);
    var diff = Math.abs(ptrAng - btnAng);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff < minDiff) {
      minDiff = diff;
      best = i;
    }
  }
  return best;
}

function agWheelHitIndex(pt) {
  return agWheelSectorHitIndex(pt, AG.wheelAnchorPt);
}

function agSetWheelBtnScale(view, scale) {
  if (!view) return;
  try {
    if (typeof CGAffineTransformMakeScale === "function") {
      view.transform = CGAffineTransformMakeScale(scale, scale);
    }
  } catch (eSc) {}
}

function agUpdateWheelTether(pt, activeIdx) {
  var dots = AG.wheelGuideDots;
  var center = AG.wheelAnchorPt;
  var buttons = AG.wheelButtons || [];
  if (!dots || !dots.length || !center) return;
  var target = activeIdx >= 0 ? buttons[activeIdx] : null;
  if (!pt || !target) {
    for (var h = 0; h < dots.length; h++) {
      try { dots[h].view.hidden = true; } catch (eH) {}
    }
    return;
  }
  try {
    var dx = pt.x - center.x;
    var dy = pt.y - center.y;
    if (dx * dx + dy * dy <= AG_WHEEL_CENTER_RADIUS * AG_WHEEL_CENTER_RADIUS) {
      for (var h2 = 0; h2 < dots.length; h2++) {
        try { dots[h2].view.hidden = true; } catch (eH2) {}
      }
      return;
    }
    // 4 点渐进点阵引导线（纯 frame 坐标线性插值，规避 MN5 JSB 旋转失效，360° 全方向笔直指向目标技能）
    var tx = target.cx;
    var ty = target.cy;
    for (var k = 0; k < dots.length; k++) {
      var t = 0.28 + k * 0.14;
      var s = dots[k].size;
      var px = center.x + (tx - center.x) * t;
      var py = center.y + (ty - center.y) * t;
      dots[k].view.frame = {
        x: Math.round(px - s / 2),
        y: Math.round(py - s / 2),
        width: s,
        height: s
      };
      dots[k].view.hidden = false;
    }
  } catch (eTeth) {}
}

function agHighlightWheelItem(idx) {
  if (idx === AG.wheelActiveIdx) return;
  var list = AG.wheelButtons || [];
  var next = list[idx];
  AG.wheelActiveIdx = idx;
  var hasActive = Boolean(next);
  for (var i = 0; i < list.length; i++) {
    var entry = list[i];
    if (!entry || !entry.view) continue;
    if (i === idx) {
      entry.view.layer.borderWidth = 2.8;
      entry.view.layer.borderColor = UIColor.whiteColor().CGColor;
      entry.view.backgroundColor = UIColor.colorWithRedGreenBlueAlpha(0.0, 0.48, 1.0, 0.96);
      try { entry.view.layer.opacity = 1; } catch (eO1) {}
      agSetWheelBtnScale(entry.view, 1.22);
    } else {
      entry.view.layer.borderWidth = 1.6;
      entry.view.layer.borderColor = entry.borderColor;
      entry.view.backgroundColor = entry.background;
      try { entry.view.layer.opacity = hasActive ? 0.55 : 1; } catch (eO2) {}
      agSetWheelBtnScale(entry.view, hasActive ? 0.92 : 1.0);
    }
  }
  if (AG.wheelPreviewLabel) {
    if (next) {
      var prefix = next.item.emoji ? (next.item.emoji + " ") : "";
      AG.wheelPreviewLabel.text = "松手直发 · " + prefix + next.item.name;
    } else {
      AG.wheelPreviewLabel.text = "向任意方向拨动松手直发";
    }
  }
  if (AG.wheelPreviewDescLabel) {
    AG.wheelPreviewDescLabel.text = next
      ? agWheelItemDescription(next.item)
      : "回到中心松手即可取消";
  }
}

function agFinishFollowWheel(addon, entry) {
  var ctx = AG.wheelCtx;
  agDismissRadialWheel();
  agHideFollowButton();
  if (entry) {
    agFireRadialWheelItem(addon, entry.item, ctx);
  }
}

function agOpenFollowWheelTracking(addon) {
  if (AG.wheelVisible || !AG.followBtnView) return false;
  AG.wheelVisible = true;
  var f = AG.followBtnView.frame;
  var anchor = { x: f.x + f.width / 2, y: f.y + f.height / 2 };
  var ctx = AG.followCtx || {};
  var mode = ctx.kind === "note" ? "follow_note" : "follow_sel";
  if (!agShowRadialWheel(addon, anchor, mode, ctx, true)) {
    agDismissRadialWheel();
    return false;
  }
  AG.followWheelFired = true;
  AG.followLastPt = AG.wheelAnchorPt;
  agFloatLog("follow wheel opened (dial)");
  return true;
}

function agCompleteFollowWheelAtPoint(addon, pt) {
  if (!AG.wheelTracking) return;
  var center = AG.wheelAnchorPt;
  var targetPt = pt || center;
  if (!targetPt || !center) {
    agFinishFollowWheel(addon, null);
    return;
  }
  var idx = agWheelSectorHitIndex(targetPt, center);
  // 统一扇区拨盘心智：回中心死区松手直接取消（零残留），任意方向松手立即直发对应技能
  agFinishFollowWheel(addon, idx >= 0 ? AG.wheelButtons[idx] : null);
}

function agTrackFollowWheel(addon, gesture) {
  var state = Number(gesture.state);
  try {
    if (state === 1) {
      agOpenFollowWheelTracking(addon);
      return;
    }
    if (!AG.wheelTracking) return;
    if (state !== 2 && state !== 3) {
      agFinishFollowWheel(addon, null);
      return;
    }
    var pt = gesture.locationInView(AG.wheelContainer);
    AG.followLastPt = pt;
    if (state === 2) {
      var idx = agWheelSectorHitIndex(pt, AG.wheelAnchorPt);
      agHighlightWheelItem(idx);
      agUpdateWheelTether(pt, idx);
    } else {
      agCompleteFollowWheelAtPoint(addon, pt);
    }
  } catch (err) {
    agDismissRadialWheel();
    agFloatLog("follow wheel gesture failed: " + err);
  }
}

function agHandleFollowTap(addon) {
  if (AG.wheelVisible || !AG.followBtnView) return;
  AG.addon = addon;
  var ctxData = AG.followCtx || {};
  agHideFollowButton();
  // 统一短按默认动作：开窗时直接吸入当前上下文；关窗时直接打开小窗并带入上下文（不留常驻菜单）
  if (agPanelVisible()) {
    agEmitQuickLaunch(addon, {
      kind: "absorb",
      absorbOnly: true,
      noteId: ctxData.noteId || undefined,
      selectedNoteIds: ctxData.selectedNoteIds || undefined,
      text: ctxData.text || undefined,
      imageDataUrl: ctxData.imageDataUrl || undefined,
      source: "follow_smart_absorb"
    });
    return;
  }
  agFireRadialWheelItem(addon, AG_WHEEL_OPEN_CHAT_ITEM, ctxData);
}

function agArmFollowPressTimer(addon) {
  agCancelFollowPressTimer();
  AG.followTouchActive = true;
  AG.followWheelFired = false;
  AG.followLastPt = null;
  if (typeof NSTimer === "undefined" || typeof NSTimer.scheduledTimerWithTimeInterval !== "function") {
    agFloatLog("follow timer unavailable");
    return;
  }
  agFloatLog("follow timer armed (panelVisible=" + agPanelVisible() + ")");
  AG.followPressTimer = NSTimer.scheduledTimerWithTimeInterval(0.18, false, function () {
    AG.followPressTimer = null;
    try {
      if (!AG.followTouchActive || AG.wheelVisible || !AG.followBtnView) {
        agFloatLog("follow timer skipped (active=" + AG.followTouchActive + ")");
        return;
      }
      agOpenFollowWheelTracking(addon);
    } catch (err) {
      agDismissRadialWheel();
      agFloatLog("follow timer fired failed: " + err);
    }
  });
}

// 边缘不挪动手指下的蓝球。先保留完整圆周上可见的位置，再沿屏内圆弧补位。
function agFollowWheelSlots(cx, cy, angles, radius, width, height, minTop) {
  var topBound = typeof minTop === "number" ? minTop : 76;
  var slots = [];
  function place(angle, r) {
    var x = Math.round(cx + Math.cos(angle) * r);
    var y = Math.round(cy + Math.sin(angle) * r);
    if (x < 34 || x > width - 34 || y < topBound || y > height - 34) return;
    for (var j = 0; j < slots.length; j++) {
      if (agWheelDistanceSquared(slots[j], x, y) < 68 * 68) return;
    }
    slots.push({ x: x, y: y });
  }
  for (var i = 0; i < angles.length; i++) place(angles[i], radius);
  for (var ring = 0; ring < 3 && slots.length < angles.length; ring++) {
    for (var deg = -90; deg < 270 && slots.length < angles.length; deg += 5) {
      place(deg * Math.PI / 180, radius + ring * 70);
    }
  }
  // 极窄分屏下若圆弧仍缺位，留出顶部预览和中心蓝球后再按行排满。
  if (slots.length < angles.length) {
    var compact = [];
    for (var y = topBound - 2; y <= height - 30 && compact.length < angles.length; y += 66) {
      for (var x = 32; x <= width - 32 && compact.length < angles.length; x += 66) {
        var pt = { x: x, y: y };
        if (agWheelDistanceSquared(pt, cx, cy) >= 58 * 58) compact.push(pt);
      }
    }
    if (compact.length > slots.length) return compact;
  }
  return slots;
}

function agComputeArcAngles(count) {
  var angles = [];
  if (count <= 0) return angles;
  // 完整 360° 环形轮盘：从正上方 (-90°) 起顺时针等分一圈（最多 7+1 = 8 槽）
  var stepDeg = 360 / count;
  for (var i = 0; i < count; i++) {
    angles.push((-90 + stepDeg * i) * Math.PI / 180);
  }
  return angles;
}

function agShowRadialWheel(addon, anchorPt, mode, ctxData, tracking) {
  var study = agGetStudy(addon);
  if (!study || !study.view || !study.view.bounds) return;

  if (!tracking) agDismissRadialWheel();

  var items = agGetRadialWheelItems(Boolean(tracking));
  if (!items || items.length === 0) return;

  var sb = study.view.bounds;
  var bw = Number(sb.width || 0);
  var bh = Number(sb.height || 0);
  var topSafe = agGetSafeTopOffset(study);
  var dark = agIsStudyDarkTheme(study);

  // 展开轮盘时隐藏触发原按钮，避免边缘原球与轮盘中心按钮同时出现造成“多跳出一个按钮”
  try {
    if ((mode === "orb_left" || mode === "orb_right") && AG.floatOrbView) {
      AG.floatOrbView.hidden = true;
      AG.wheelHidFloatOrb = true;
    }
    if ((mode === "follow_note" || mode === "follow_sel") && AG.followBtnView) {
      AG.wheelHidFollowBtn = true;
      // 长按期间不能隐藏或移除手势宿主，否则 UIKit 可能中断后续移动和松手。
      if (tracking) AG.followBtnView.layer.opacity = 0;
      else AG.followBtnView.hidden = true;
    }
  } catch (eHideSrc) {}

  // 容器与灰色蒙层铺满整个 study.view，避免顶部留出亮白断层；按钮排布仍避开 topSafe
  var container = agMakeView();
  if (!container) return;
  container.frame = { x: 0, y: 0, width: bw, height: bh };
  try {
    container.backgroundColor = UIColor.clearColor();
    container.userInteractionEnabled = true;
  } catch (eCont) {}

  // 底层全屏点击关闭按钮（UIButton 同级机制，100% 避免手势识别器抢占外圈按钮点击）
  var scrimBtn = null;
  try {
    scrimBtn = UIButton.buttonWithType(0);
    scrimBtn.frame = { x: 0, y: 0, width: bw, height: bh };
    scrimBtn.backgroundColor = dark
      ? UIColor.colorWithWhiteAlpha(0.0, 0.34)
      : UIColor.colorWithWhiteAlpha(0.0, 0.12);
    scrimBtn.userInteractionEnabled = true;
    scrimBtn.addTargetActionForControlEvents(addon, "onDismissRadialWheelBackdrop:", 1 << 6);
    container.addSubview(scrimBtn);
  } catch (eScrim) {}

  var wheelRadius = items.length >= 7 ? 98 : items.length >= 5 ? 92 : 84;
  var ringMarginX = wheelRadius + 38;
  var ringMarginTop = wheelRadius + 56;
  var ringMarginBot = wheelRadius + 46;
  var localAnchorX = Math.max(ringMarginX, Math.min(bw - ringMarginX, Number(anchorPt.x || bw / 2)));
  var localAnchorY = Math.max(topSafe + ringMarginTop, Math.min(bh - ringMarginBot, Number(anchorPt.y || bh / 2)));

  if (tracking) {
    localAnchorX = anchorPt.x;
    localAnchorY = anchorPt.y;
  }

  // 拨盘 4 点渐进点阵引导线（纯 frame 坐标，无需旋转，仅在拨出死区指向技能时显示）
  var guideDots = null;
  if (tracking) {
    guideDots = [];
    var dotSizes = [5, 6.5, 8, 9.5];
    for (var di = 0; di < dotSizes.length; di++) {
      try {
        var dv = agMakeView();
        if (dv) {
          var ds = dotSizes[di];
          dv.frame = { x: Math.round(localAnchorX - ds / 2), y: Math.round(localAnchorY - ds / 2), width: ds, height: ds };
          dv.backgroundColor = UIColor.colorWithRedGreenBlueAlpha(0.0, 0.48, 1.0, 0.45 + di * 0.18);
          dv.layer.cornerRadius = ds / 2;
          dv.userInteractionEnabled = false;
          dv.hidden = true;
          container.addSubview(dv);
          guideDots.push({ view: dv, size: ds });
        }
      } catch (eDotMk) {}
    }
  }

  // 中心高亮锚点按钮（纯净蓝底白星芒圆钮，轻点即可收起轮盘）
  var centerSize = 46;
  try {
    var centerBtn = agCreateCircularLogoView(centerSize, 2.0, true);
    if (centerBtn) {
      centerBtn.frame = {
        x: Math.round(localAnchorX - centerSize / 2),
        y: Math.round(localAnchorY - centerSize / 2),
        width: centerSize,
        height: centerSize
      };
      centerBtn.addTargetActionForControlEvents(addon, "onDismissRadialWheelBackdrop:", 1 << 6);
      container.addSubview(centerBtn);
      agAddPopKeyframeAnim(centerBtn, 0.88, 1.04, 0.14);
    }
  } catch (eCenter) {}

  var radius = wheelRadius;
  var btnSize = 56;
  var angles = agComputeArcAngles(items.length);
  var slots = tracking ? agFollowWheelSlots(localAnchorX, localAnchorY, angles, radius, bw, bh, topSafe + 76) : null;
  var btnList = [];
  var minBtnY = bh;

  var btnBgColor = dark
    ? UIColor.colorWithRedGreenBlueAlpha(0.153, 0.153, 0.173, 0.98)
    : UIColor.colorWithWhiteAlpha(1.0, 0.99);
  var btnBorderCG = dark
    ? UIColor.colorWithWhiteAlpha(0.95, 0.78).CGColor
    : UIColor.colorWithWhiteAlpha(0.11, 0.78).CGColor;
  var btnTextColor = dark
    ? UIColor.colorWithWhiteAlpha(0.95, 1.0)
    : UIColor.colorWithWhiteAlpha(0.11, 1.0);
  var accentBlue = UIColor.colorWithRedGreenBlueAlpha(0.0, 0.48, 1.0, 1.0);

  for (var i = 0; i < items.length; i++) {
    var item = items[i];
    var bx, by;
    if (slots) {
      if (!slots[i]) break;
      bx = slots[i].x - btnSize / 2;
      by = slots[i].y - btnSize / 2;
    } else {
      var ang = angles[i];
      bx = Math.round(localAnchorX + Math.cos(ang) * radius - btnSize / 2);
      by = Math.round(localAnchorY + Math.sin(ang) * radius - btnSize / 2);
      bx = Math.max(14, Math.min(bw - btnSize - 14, bx));
      by = Math.max(topSafe + 46, Math.min(bh - btnSize - 20, by));
    }
    if (by < minBtnY) minBtnY = by;

    try {
      var btn = UIButton.buttonWithType(0);
      btn.frame = { x: bx, y: by, width: btnSize, height: btnSize };
      btn.tag = 9100 + btnList.length;
      btn.backgroundColor = btnBgColor;
      btn.layer.cornerRadius = btnSize / 2;
      btn.layer.borderWidth = 1.6;
      btn.layer.borderColor = btnBorderCG;
      btn.layer.shadowColor = accentBlue.CGColor;
      btn.layer.shadowOpacity = dark ? 0.36 : 0.24;
      btn.layer.shadowRadius = 7;
      btn.layer.shadowOffset = { width: 2, height: 3 };
      btn.userInteractionEnabled = true;

      var shortName = agStr(item.shortLabel || item.name || "AI").trim().slice(0, 2) || "AI";
      var iconStr = agStr(item.emoji || "").trim();
      if (!iconStr && item.isEmoji) {
        iconStr = agStr(item.badgeText || "").trim();
      }
      var hasIcon = Boolean(iconStr);

      if (hasIcon) {
        // 1:1 复刻原型：独立上下两个 UILabel（上方 20pt 图标，下方 11pt 粗体 2 字短名）
        var iconLbl = UILabel.new();
        iconLbl.frame = { x: 2, y: 6, width: btnSize - 4, height: 24 };
        iconLbl.text = iconStr;
        iconLbl.font = UIFont.systemFontOfSize(20);
        iconLbl.textAlignment = 1;
        iconLbl.textColor = btnTextColor;
        iconLbl.userInteractionEnabled = false;
        btn.addSubview(iconLbl);

        var textLbl = UILabel.new();
        textLbl.frame = { x: 2, y: 31, width: btnSize - 4, height: 16 };
        textLbl.text = shortName;
        textLbl.font = UIFont.boldSystemFontOfSize(11);
        textLbl.textAlignment = 1;
        textLbl.textColor = btnTextColor;
        textLbl.userInteractionEnabled = false;
        btn.addSubview(textLbl);
      } else {
        var onlyLbl = UILabel.new();
        onlyLbl.frame = { x: 4, y: 0, width: btnSize - 8, height: btnSize };
        onlyLbl.text = shortName;
        onlyLbl.font = UIFont.boldSystemFontOfSize(14);
        onlyLbl.textAlignment = 1;
        onlyLbl.textColor = btnTextColor;
        onlyLbl.userInteractionEnabled = false;
        btn.addSubview(onlyLbl);
      }

      btn.addTargetActionForControlEvents(addon, "onTapRadialWheelItem:", 1 << 6);
      container.addSubview(btn);
      agAddPopKeyframeAnim(btn, 0.32, 1.08, 0.18 + i * 0.025);
      btnList.push({
        view: btn,
        borderColor: btnBorderCG,
        background: btnBgColor,
        item: item,
        cx: bx + btnSize / 2,
        cy: by + btnSize / 2,
        frame: { x: bx, y: by, width: btnSize, height: btnSize }
      });
    } catch (eBtn) {
      agFloatLog("create wheel btn failed: " + eBtn);
    }
  }

  // 顶部双行提示胶囊：上行显示完整技能名，下行显示技能功能描述，避免 2 字缩写不直观
  var pillW = Math.min(264, Math.max(204, bw - 32));
  var pillH = tracking ? 48 : 30;
  var pillX = Math.max(16, Math.min(bw - pillW - 16, Math.round(localAnchorX - pillW / 2)));
  var pillY = Math.max(topSafe + 8, Math.round(minBtnY - pillH - 14));
  if (tracking && Math.abs(pillY + pillH / 2 - localAnchorY) < 48) {
    var right = localAnchorX < bw / 2;
    pillW = Math.min(pillW, Math.max(168, (right ? bw - localAnchorX : localAnchorX) - 40));
    pillX = right ? localAnchorX + 30 : localAnchorX - 30 - pillW;
  }
  var pill = agMakeView();
  var pillLabel = null;
  var pillDescLabel = null;
  if (pill) {
    pill.frame = { x: pillX, y: pillY, width: pillW, height: pillH };
    try {
      pill.backgroundColor = dark
        ? UIColor.colorWithWhiteAlpha(0.95, 0.96)
        : UIColor.colorWithWhiteAlpha(0.11, 0.94);
      pill.layer.cornerRadius = tracking ? 16 : 15;
      pill.layer.shadowColor = UIColor.blackColor().CGColor;
      pill.layer.shadowOpacity = 0.24;
      pill.layer.shadowRadius = 10;
      pill.layer.shadowOffset = { width: 0, height: 4 };
      pill.userInteractionEnabled = false;

      pillLabel = UILabel.new();
      pillLabel.frame = tracking
        ? { x: 12, y: 6, width: pillW - 24, height: 18 }
        : { x: 10, y: 0, width: pillW - 20, height: pillH };
      pillLabel.text = tracking ? "向任意方向拨动松手直发" : "点击按钮直发 · 点空白取消";
      pillLabel.font = UIFont.boldSystemFontOfSize(12.5);
      pillLabel.textColor = dark ? UIColor.colorWithWhiteAlpha(0.11, 1.0) : UIColor.whiteColor();
      pillLabel.textAlignment = 1;
      pill.addSubview(pillLabel);

      if (tracking) {
        pillDescLabel = UILabel.new();
        pillDescLabel.frame = { x: 12, y: 25, width: pillW - 24, height: 16 };
        pillDescLabel.text = "回到中心松手即可取消";
        pillDescLabel.font = UIFont.systemFontOfSize(10.5);
        pillDescLabel.textColor = dark
          ? UIColor.colorWithWhiteAlpha(0.28, 0.92)
          : UIColor.colorWithWhiteAlpha(0.86, 0.92);
        pillDescLabel.textAlignment = 1;
        pill.addSubview(pillDescLabel);
      }

      container.addSubview(pill);
      agAddPopKeyframeAnim(pill, 0.86, 1.02, 0.16);
    } catch (ePill) {}
  }

  try {
    study.view.addSubview(container);
    agBringViewToFront(study.view, container);
  } catch (eAddW) {
    return;
  }

  AG.wheelBackdrop = scrimBtn;
  AG.wheelContainer = container;
  AG.wheelPreviewPill = pill;
  AG.wheelPreviewLabel = pillLabel;
  AG.wheelPreviewDescLabel = pillDescLabel;
  AG.wheelGuideDots = guideDots;
  AG.wheelButtons = btnList;
  AG.wheelVisible = true;
  AG.wheelMode = mode;
  AG.wheelActiveIdx = -1;
  AG.wheelCtx = ctxData || {};
  AG.wheelStudyView = study.view;
  AG.wheelAnchorPt = { x: localAnchorX, y: localAnchorY };
  AG.wheelTracking = Boolean(tracking);
  return btnList.length > 0;
}

function agFireRadialWheelItem(addon, item, ctxData) {
  if (!item) return;
  var ctx = ctxData || {};
  // 若从悬浮球触发且未带上下文，则实时抓取一次当前选卡/选区
  if (!ctx.noteId && !ctx.text && !ctx.imageDataUrl) {
    try {
      var liveCtx = agGetContext(addon, {});
      if (liveCtx && liveCtx.focusNoteId) {
        ctx.noteId = liveCtx.focusNoteId;
        ctx.selectedNoteIds = liveCtx.selectedNoteIds;
      } else {
        var sel = agCaptureSelectionPayload(addon, null);
        if (sel.text) ctx.text = sel.text;
        if (sel.imageDataUrl) ctx.imageDataUrl = sel.imageDataUrl;
      }
    } catch (eLive) {}
  }

  var visible = agPanelVisible();
  var mode = visible ? "keep" : "mini";
  var payload;
  if (item.isOpenChat || item.id === "__open_chat__") {
    payload = {
      mode: mode,
      kind: "open_chat",
      noteId: ctx.noteId || undefined,
      selectedNoteIds: ctx.selectedNoteIds || undefined,
      text: ctx.text || undefined,
      imageDataUrl: ctx.imageDataUrl || undefined,
      source: "radial_wheel_chat"
    };
  } else {
    payload = {
      mode: mode,
      kind: "wheel",
      skillId: item.id || undefined,
      prompt: item.prompt,
      displayText: item.name,
      noteId: ctx.noteId || undefined,
      selectedNoteIds: ctx.selectedNoteIds || undefined,
      text: ctx.text || undefined,
      imageDataUrl: ctx.imageDataUrl || undefined,
      autoSend: true,
      source: "radial_wheel"
    };
  }
  if (visible) {
    agEmitQuickLaunch(addon, payload);
  } else {
    AG.pendingQuickLaunch = payload;
    agShowPanel(addon, { mode: "mini" });
  }
}

// ---------- 可拖动贴边状态悬浮球（48px：轻点开/关聊天 + AI 后台状态动效 + 拖动贴边） ----------

function agHideFloatOrb() {
  try {
    if (AG.floatOrbView) AG.floatOrbView.removeFromSuperview();
  } catch (e) {}
  AG.floatOrbView = null;
  AG.floatOrbStudyView = null;
  AG.floatOrbPanStart = null;
  AG.floatOrbBadgeView = null;
  AG.floatOrbRipple1 = null;
  AG.floatOrbRipple2 = null;
}

function agFireSingleOrbRipple(ring, borderCG) {
  try {
    if (!ring || !ring.layer || typeof CAKeyframeAnimation === "undefined") return;
    ring.layer.borderColor = borderCG;
    ring.hidden = false;
    ring.layer.opacity = 0;
    var sc = CAKeyframeAnimation.animationWithKeyPath("transform.scale");
    if (sc) {
      sc.values = [1.0, 1.85];
      sc.keyTimes = [0.0, 1.0];
      sc.duration = 0.85;
      sc.removedOnCompletion = true;
      ring.layer.addAnimationForKey(sc, "agOrbRippleScale");
    }
    var op = CAKeyframeAnimation.animationWithKeyPath("opacity");
    if (op) {
      op.values = [0.85, 0.0];
      op.keyTimes = [0.0, 1.0];
      op.duration = 0.85;
      op.removedOnCompletion = true;
      ring.layer.addAnimationForKey(op, "agOrbRippleOpacity");
    }
  } catch (eRip) {}
}

function agPlayFloatOrbDoneFx(orb, status) {
  try {
    if (!orb || !orb.layer || typeof CAKeyframeAnimation === "undefined") return;
    var bounce = CAKeyframeAnimation.animationWithKeyPath("transform.scale");
    if (bounce) {
      if (status === "done") {
        bounce.values = [1.0, 1.22, 0.93, 1.0];
        bounce.keyTimes = [0.0, 0.42, 0.76, 1.0];
        bounce.duration = 0.48;
      } else {
        bounce.values = [1.0, 1.12, 0.96, 1.0];
        bounce.keyTimes = [0.0, 0.45, 0.78, 1.0];
        bounce.duration = 0.38;
      }
      bounce.removedOnCompletion = true;
      orb.layer.addAnimationForKey(bounce, "agOrbDoneBounce");
    }
    if (status === "done") {
      var greenCG = UIColor.colorWithRedGreenBlueAlpha(0.204, 0.78, 0.349, 0.92).CGColor;
      var r1 = AG.floatOrbRipple1;
      var r2 = AG.floatOrbRipple2;
      if (r1) agFireSingleOrbRipple(r1, greenCG);
      if (r2) {
        agScheduleDeferredAction(0.22, function () {
          if (AG.floatOrbRipple2 === r2 && AG.floatOrbView) {
            agFireSingleOrbRipple(r2, greenCG);
          }
        });
      }
    }
  } catch (eFx) {}
}

function agRefreshFloatOrbVisual(addon) {
  var orb = AG.floatOrbView;
  if (!orb) return;
  var study = agGetStudy(addon || AG.addon);
  var dark = agIsStudyDarkTheme(study);
  var panelOpen = agPanelVisible();
  var st = AG.floatOrbStatus || "idle";
  var accentBlue = UIColor.colorWithRedGreenBlueAlpha(0.0, 0.48, 1.0, 1.0);
  var greenCol = UIColor.colorWithRedGreenBlueAlpha(0.204, 0.78, 0.349, 1.0);
  var orangeCol = UIColor.colorWithRedGreenBlueAlpha(1.0, 0.584, 0.0, 1.0);
  var redCol = UIColor.colorWithRedGreenBlueAlpha(1.0, 0.231, 0.188, 1.0);

  try {
    if (panelOpen) {
      orb.backgroundColor = accentBlue;
      orb.setTitleColorForState(UIColor.whiteColor(), 0);
      orb.layer.borderColor = UIColor.colorWithWhiteAlpha(1.0, 0.85).CGColor;
      orb.layer.borderWidth = 2.0;
    } else {
      orb.backgroundColor = dark
        ? UIColor.colorWithRedGreenBlueAlpha(0.15, 0.15, 0.17, 1.0)
        : UIColor.whiteColor();
      orb.setTitleColorForState(accentBlue, 0);
      if (st === "thinking") {
        orb.layer.borderColor = accentBlue.CGColor;
        orb.layer.borderWidth = 2.4;
      } else if (st === "done") {
        orb.layer.borderColor = greenCol.CGColor;
        orb.layer.borderWidth = 2.2;
      } else if (st === "approval") {
        orb.layer.borderColor = orangeCol.CGColor;
        orb.layer.borderWidth = 2.2;
      } else if (st === "error") {
        orb.layer.borderColor = redCol.CGColor;
        orb.layer.borderWidth = 2.2;
      } else {
        orb.layer.borderColor = dark
          ? UIColor.colorWithWhiteAlpha(0.95, 0.82).CGColor
          : UIColor.colorWithWhiteAlpha(0.11, 0.85).CGColor;
        orb.layer.borderWidth = 2.0;
      }
    }
  } catch (eCol) {}

  // 轻呼吸动效（AI 思考中）
  try {
    if (orb.layer) {
      if (st === "thinking") {
        if (typeof CAKeyframeAnimation !== "undefined") {
          var breathe = CAKeyframeAnimation.animationWithKeyPath("transform.scale");
          if (breathe) {
            breathe.values = [1.0, 1.09, 1.0];
            breathe.keyTimes = [0.0, 0.5, 1.0];
            breathe.duration = 1.1;
            breathe.repeatCount = 1e9;
            breathe.removedOnCompletion = false;
            orb.layer.addAnimationForKey(breathe, "agOrbBreathe");
          }
        }
      } else if (typeof orb.layer.removeAnimationForKey === "function") {
        orb.layer.removeAnimationForKey("agOrbBreathe");
      }
    }
  } catch (eBr) {}

  // 右上角状态角标点（仅在聊天窗口关闭时显示）
  var badge = AG.floatOrbBadgeView;
  if (badge) {
    try {
      var showBadge = !panelOpen && (st === "done" || st === "approval" || st === "error");
      if (showBadge) {
        badge.backgroundColor = st === "done" ? greenCol : (st === "approval" ? orangeCol : redCol);
        badge.layer.borderColor = (dark
          ? UIColor.colorWithRedGreenBlueAlpha(0.15, 0.15, 0.17, 1.0)
          : UIColor.whiteColor()).CGColor;
        badge.hidden = false;
      } else {
        badge.hidden = true;
      }
    } catch (eBg) {}
  }
}

function agSetFloatOrbStatus(addon, status) {
  var raw = agStr(status).toLowerCase();
  var next = (raw === "thinking" || raw === "done" || raw === "approval" || raw === "error") ? raw : "idle";
  var panelOpen = agPanelVisible();
  if (panelOpen && (next === "done" || next === "approval" || next === "error")) {
    next = "idle";
  }
  var prev = AG.floatOrbStatus || "idle";
  AG.floatOrbStatus = next;
  if (agIsPersistentOrbEnabled() && !AG.floatOrbView) {
    try { agShowFloatOrb(addon || AG.addon); } catch (eShowS) {}
  }
  agRefreshFloatOrbVisual(addon || AG.addon);
  if (!panelOpen && AG.floatOrbView && next !== prev && (next === "done" || next === "approval" || next === "error")) {
    agPlayFloatOrbDoneFx(AG.floatOrbView, next);
  }
  return { ok: true, status: AG.floatOrbStatus };
}

function agSyncFloatOrbForPanelVisibility(addon, visible) {
  var actAddon = addon || AG.addon;
  if (visible && (AG.floatOrbStatus === "done" || AG.floatOrbStatus === "approval" || AG.floatOrbStatus === "error")) {
    AG.floatOrbStatus = "idle";
  }
  if (!agIsPersistentOrbEnabled()) return;
  var study = agGetStudy(actAddon);
  if (!study || !study.view) return;
  if (!AG.floatOrbView || AG.floatOrbStudyView !== study.view || !AG.floatOrbView.superview) {
    try { agShowFloatOrb(actAddon); } catch (eShV) {}
  } else {
    try { agBringViewToFront(study.view, AG.floatOrbView); } catch (eBrV) {}
    agRefreshFloatOrbVisual(actAddon);
  }
}

function agShowFloatOrb(addon) {
  if (!agIsPersistentOrbEnabled()) return;
  var study = agGetStudy(addon);
  if (!study || !study.view || !study.view.bounds) return;

  if (AG.floatOrbView && AG.floatOrbStudyView === study.view) {
    try {
      if (AG.floatOrbView.superview) {
        agBringViewToFront(study.view, AG.floatOrbView);
        agRefreshFloatOrbVisual(addon);
        return;
      }
    } catch (eExist) {}
  }

  agHideFloatOrb();
  var sb = study.view.bounds;
  var bw = Number(sb.width || 0);
  var bh = Number(sb.height || 0);
  if (bw < 240 || bh < 240) return;

  var topSafe = agGetSafeTopOffset(study);
  var size = 48;
  var rightInset = 22; // 右侧留出安全距离，避开 MN5 右侧文档标签栏
  var x = AG.floatOrbSide === "left" ? 12 : Math.round(bw - size - rightInset);
  var y = Math.round(bh * (AG.floatOrbYRatio || 0.42) - size / 2);
  y = Math.max(topSafe + 12, Math.min(bh - size - 88, y));

  var orb = agCreateCircularLogoView(size, 2.0);
  if (!orb) return;
  orb.frame = { x: x, y: y, width: size, height: size };
  try {
    // 允许外扩水波纹与右上角绿点角标越出圆形边界显示
    orb.clipsToBounds = false;
    orb.layer.masksToBounds = false;
    orb.userInteractionEnabled = true;
  } catch (eUi) {}

  // 双层水波扩散环（初始隐藏）
  var r1 = null;
  var r2 = null;
  var badge = null;
  try {
    var makeRing = function () {
      var rv = agMakeView();
      if (!rv) return null;
      rv.frame = { x: 0, y: 0, width: size, height: size };
      rv.backgroundColor = UIColor.clearColor();
      rv.layer.cornerRadius = size / 2;
      rv.layer.borderWidth = 2.2;
      rv.layer.opacity = 0;
      rv.userInteractionEnabled = false;
      rv.hidden = true;
      orb.addSubview(rv);
      return rv;
    };
    r1 = makeRing();
    r2 = makeRing();
    badge = agMakeView();
    if (badge) {
      badge.frame = { x: size - 11, y: -3, width: 14, height: 14 };
      badge.layer.cornerRadius = 7;
      badge.layer.borderWidth = 2.0;
      badge.userInteractionEnabled = false;
      badge.hidden = true;
      orb.addSubview(badge);
    }
  } catch (eSub) {}

  try {
    AG.floatOrbMoved = false;
    var pan = agMakePan(addon, "onPanFloatOrb:", {
      cancelsTouchesInView: true,
      delaysTouchesBegan: false,
      maximumNumberOfTouches: 1
    });
    if (pan) orb.addGestureRecognizer(pan);
    var tap = null;
    try {
      if (typeof UITapGestureRecognizer !== "undefined") {
        tap = UITapGestureRecognizer.alloc().initWithTargetAction(addon, "onTapFloatOrb:");
      }
    } catch (eTapInit) {}
    if (tap) {
      try {
        if (pan && typeof tap.requireGestureRecognizerToFail === "function") {
          tap.requireGestureRecognizerToFail(pan);
        }
      } catch (eReq) {}
      orb.addGestureRecognizer(tap);
    } else {
      orb.addTargetActionForControlEvents(addon, "onTapFloatOrb:", 1 << 6);
    }
  } catch (eGest) {
    agFloatLog("bind float orb events failed: " + eGest);
  }

  try {
    study.view.addSubview(orb);
    agBringViewToFront(study.view, orb);
  } catch (eAdd) {
    return;
  }

  AG.floatOrbView = orb;
  AG.floatOrbStudyView = study.view;
  AG.floatOrbRipple1 = r1;
  AG.floatOrbRipple2 = r2;
  AG.floatOrbBadgeView = badge;
  agRefreshFloatOrbVisual(addon);
  agAddPopKeyframeAnim(orb, 0.55, 1.08, 0.22);
}

function agMinimizeToFloatOrb(addon) {
  agHidePanel(addon);
  if (agIsPersistentOrbEnabled() && !AG.floatOrbView) {
    agShowFloatOrb(addon);
  }
  return { ok: true };
}

function agRegisterFloatObservers(addon) {
  if (AG.floatObserversBound) return;
  var nc = null;
  try {
    nc = NSNotificationCenter.defaultCenter();
  } catch (eNc) {
    agFloatLog("NSNotificationCenter unavailable: " + eNc);
  }
  if (!nc) {
    agFloatLog("NSNotificationCenter.defaultCenter() returned null");
    return;
  }
  var useMNUtil = false;
  try {
    useMNUtil = typeof MNUtil !== "undefined" && MNUtil && typeof MNUtil.addObserver === "function";
  } catch (eMn) {
    useMNUtil = false;
  }
  var pairs = [
    ["onPopupMenuOnNote:", "PopupMenuOnNote"],
    ["onClosePopupMenuOnNote:", "ClosePopupMenuOnNote"],
    ["onPopupMenuOnSelection:", "PopupMenuOnSelection"],
    ["onClosePopupMenuOnSelection:", "ClosePopupMenuOnSelection"]
  ];
  var okCount = 0;
  for (var i = 0; i < pairs.length; i++) {
    var selector = pairs[i][0];
    var name = pairs[i][1];
    try {
      if (useMNUtil) {
        MNUtil.addObserver(addon, selector, name);
      } else {
        nc.addObserverSelectorName(addon, selector, name, null);
      }
      okCount++;
    } catch (eReg) {
      agFloatLog("register observer failed [" + name + "]: " + eReg);
    }
  }
  AG.floatObserversBound = okCount > 0;
}

function agUnregisterFloatObservers(addon) {
  if (!AG.floatObserversBound) return;
  try {
    var nc = NSNotificationCenter.defaultCenter();
    if (nc) {
      nc.removeObserverName(addon, "PopupMenuOnNote");
      nc.removeObserverName(addon, "ClosePopupMenuOnNote");
      nc.removeObserverName(addon, "PopupMenuOnSelection");
      nc.removeObserverName(addon, "ClosePopupMenuOnSelection");
    }
  } catch (e) {}
  AG.floatObserversBound = false;
}

function agTeardownFloatUI(addon) {
  agHideFollowButton();
  agDismissCapsule();
  agDismissRadialWheel();
  agHideFloatOrb();
}

// ---------- 插件入口 ----------

JSB.newAddon = function (mainPath) {
  AG.mainPath = mainPath;
  var Addon = JSB.defineClass("MNAgentLabAddon : JSExtension", {
    sceneWillConnect: function () {
      AG.addon = self;
      agLoadFloatOrbPrefs();
      agRegisterFloatObservers(self);
      agRegisterThemeObserver(self);
      agSyncNativeTheme(false);
    },

    sceneWillDisconnect: function () {
      agTeardownFloatUI(self);
      agUnregisterFloatObservers(self);
    },

    notebookWillOpen: function (topicid) {
      AG.addon = self;
      AG.topicId = agStr(topicid);
      AG.lastCtxSig = "";
      agLoadFloatOrbPrefs();
      agRegisterFloatObservers(self);
      agMaybePushContext(self);
      if (agIsPersistentOrbEnabled()) {
        agScheduleDeferredAction(0.15, function () {
          if (agIsPersistentOrbEnabled()) agShowFloatOrb(self);
        });
      }
      try {
        var study = agGetStudy(self);
        if (study && typeof study.refreshAddonCommands === "function") {
          study.refreshAddonCommands();
        }
      } catch (eRefTopic) {}
    },

    notebookWillClose: function (topicid) {
      agTeardownFloatUI(self);
    },

    documentDidOpen: function (docmd5) {
      AG.addon = self;
      AG.lastCtxSig = "";
      agHideFollowButton();
      agMaybePushContext(self);
    },

    onNativeThemeChangeNotification: function (note) {
      agSyncNativeTheme(true);
    },

    onPopupMenuOnNote: function (notification) {
      AG.addon = self;
      AG.selRetrySeq = (AG.selRetrySeq || 0) + 1;
      if (!agIsFollowOrbEnabled()) return;
      try {
        var study = agGetStudy(self);
        if (!study || !study.view) return;
        var ui = notification && notification.userInfo ? notification.userInfo : null;
        var note = ui && ui.note ? ui.note : null;
        var noteId = note && note.noteId ? agStr(note.noteId) : "";
        if (!noteId) {
          var ctx = agGetContext(self, {});
          noteId = ctx && ctx.focusNoteId ? agStr(ctx.focusNoteId) : "";
        }
        var rect = agResolveCardAnchorRect(study, notification, noteId);
        agShowFollowButton(self, "note", rect, {
          kind: "note",
          noteId: noteId,
          selectedNoteIds: noteId ? [noteId] : undefined
        });
      } catch (eNotePop) {}
    },

    onClosePopupMenuOnNote: function (notification) {
      AG.selRetrySeq = (AG.selRetrySeq || 0) + 1;
      var hideSeq = (AG.followHideSeq = (AG.followHideSeq || 0) + 1);
      agScheduleDeferredAction(0.18, function () {
        if (hideSeq === AG.followHideSeq && !AG.wheelVisible) {
          agHideFollowButton();
        }
      });
    },

    onPopupMenuOnSelection: function (notification) {
      AG.addon = self;
      if (!agIsFollowOrbEnabled()) return;
      try {
        var study = agGetStudy(self);
        if (!study || !study.view) return;
        var sel = agCaptureSelectionPayload(self, notification);
        if (!sel.text && !sel.imageDataUrl) {
          var retrySeq = (AG.selRetrySeq = (AG.selRetrySeq || 0) + 1);
          try {
            if (typeof NSTimer !== "undefined" && typeof NSTimer.scheduledTimerWithTimeInterval === "function") {
              NSTimer.scheduledTimerWithTimeInterval(0.08, false, function () {
                try {
                  if (retrySeq !== AG.selRetrySeq) return;
                  if (!agIsFollowOrbEnabled()) return;
                  var study2 = agGetStudy(self);
                  if (!study2 || !study2.view) return;
                  var sel2 = agCaptureSelectionPayload(self, notification);
                  if (!sel2.text && !sel2.imageDataUrl) return;
                  var rect2 = agResolveSelectionAnchorRect(study2, notification);
                  agShowFollowButton(self, "selection", rect2, {
                    kind: "selection",
                    text: sel2.text,
                    imageDataUrl: sel2.imageDataUrl
                  });
                } catch (eRetry) {
                  agFloatLog("selection retry failed: " + eRetry);
                }
              });
              return;
            }
          } catch (eTimer) {
            agFloatLog("selection retry timer failed: " + eTimer);
          }
          return;
        }
        var rect = agResolveSelectionAnchorRect(study, notification);
        agShowFollowButton(self, "selection", rect, {
          kind: "selection",
          text: sel.text,
          imageDataUrl: sel.imageDataUrl
        });
      } catch (eSelPop) {
        agFloatLog("onPopupMenuOnSelection failed: " + eSelPop);
      }
    },

    onClosePopupMenuOnSelection: function (notification) {
      AG.selRetrySeq = (AG.selRetrySeq || 0) + 1;
      var hideSeq = (AG.followHideSeq = (AG.followHideSeq || 0) + 1);
      agScheduleDeferredAction(0.18, function () {
        if (hideSeq === AG.followHideSeq && !AG.wheelVisible) {
          agHideFollowButton();
        }
      });
    },

    onFollowTouchDown: function (sender) {
      AG.addon = self;
      agArmFollowPressTimer(self);
    },

    onFollowTouchUpInside: function (sender) {
      AG.addon = self;
      agCancelFollowPressTimer();
      AG.followTouchActive = false;
      if (AG.followWheelFired) {
        if (AG.wheelTracking) {
          agCompleteFollowWheelAtPoint(self, AG.followLastPt || AG.wheelAnchorPt);
        }
        return;
      }
      agHandleFollowTap(self);
    },

    onFollowTouchUpOutside: function (sender) {
      AG.addon = self;
      agCancelFollowPressTimer();
      AG.followTouchActive = false;
      if (AG.followWheelFired && AG.wheelTracking) {
        agCompleteFollowWheelAtPoint(self, AG.followLastPt || AG.wheelAnchorPt);
      }
    },

    onFollowTouchCancel: function (sender) {
      AG.addon = self;
      agCancelFollowPressTimer();
      AG.followTouchActive = false;
      if (AG.wheelTracking) agFinishFollowWheel(self, null);
    },

    onPanFollowButton: function (gesture) {
      AG.addon = self;
      try {
        if (AG.wheelContainer && gesture && typeof gesture.locationInView === "function") {
          AG.followLastPt = gesture.locationInView(AG.wheelContainer);
        }
        if (!AG.wheelTracking) return;
        var st = Number(gesture.state);
        if (st === 1 || st === 2) {
          if (AG.followLastPt) {
            var idx = agWheelSectorHitIndex(AG.followLastPt, AG.wheelAnchorPt);
            agHighlightWheelItem(idx);
            agUpdateWheelTether(AG.followLastPt, idx);
          }
        } else if (st === 3) {
          agCompleteFollowWheelAtPoint(self, AG.followLastPt || AG.wheelAnchorPt);
        } else if (st === 4 || st === 5) {
          agFinishFollowWheel(self, null);
        }
      } catch (err) {
        agDismissRadialWheel();
        agFloatLog("follow pan gesture failed: " + err);
      }
    },

    onLongPressFollowButton: function (gesture) {
      AG.addon = self;
      agTrackFollowWheel(self, gesture);
    },

    onTapFollowButton: function (sender) {
      agHandleFollowTap(self);
    },

    onDismissRadialWheelBackdrop: function (sender) {
      AG.addon = self;
      agDismissRadialWheel();
      try {
        var st = agGetStudy(self);
        if (AG.followBtnView && (!st || !agReadNativeMenuFrame(st, null))) {
          agHideFollowButton();
        }
      } catch (eChk) {}
    },

    onTapRadialWheelItem: function (sender) {
      AG.addon = self;
      try {
        var idx = sender && typeof sender.tag === "number" ? (sender.tag - 9100) : -1;
        var entry = (idx >= 0 && AG.wheelButtons && AG.wheelButtons[idx]) ? AG.wheelButtons[idx] : null;
        if (!AG.wheelTracking) agFinishFollowWheel(self, entry);
      } catch (eTapW) {
        agDismissRadialWheel();
      }
    },

    onTapFloatOrb: function (gesture) {
      AG.addon = self;
      if (AG.floatOrbMoved) {
        AG.floatOrbMoved = false;
        return;
      }
      if (AG.wheelVisible) {
        agDismissRadialWheel();
        return;
      }
      if (agPanelVisible()) {
        agHidePanel(self);
      } else {
        agShowPanel(self, {});
      }
    },

    onPanFloatOrb: function (gesture) {
      AG.addon = self;
      try {
        var st = Number(gesture && gesture.state ? gesture.state : 0);
        var study = agGetStudy(self);
        if (!study || !study.view || !study.view.bounds || !AG.floatOrbView) {
          if (st >= 3) AG.floatOrbPanStart = null;
          return;
        }
        var sb = study.view.bounds;
        var bw = Number(sb.width || 0);
        var bh = Number(sb.height || 0);
        var topSafe = agGetSafeTopOffset(study);
        var size = 48;
        var rightInset = 22;
        if (st === 1) {
          var cf = AG.floatOrbView.frame;
          AG.floatOrbMoved = false;
          AG.floatOrbPanStart = { x: Number(cf.x || 0), y: Number(cf.y || 0) };
          agDismissRadialWheel();
        }
        if (!AG.floatOrbPanStart) return;
        var t = gesture.translationInView(study.view);
        if (t && (Math.abs(Number(t.x || 0)) > 6 || Math.abs(Number(t.y || 0)) > 6)) {
          AG.floatOrbMoved = true;
        }
        var nx = Math.max(8, Math.min(bw - size - 8, AG.floatOrbPanStart.x + Number(t.x || 0)));
        var ny = Math.max(topSafe + 10, Math.min(bh - size - 84, AG.floatOrbPanStart.y + Number(t.y || 0)));
        if (st === 2) {
          AG.floatOrbView.frame = { x: nx, y: ny, width: size, height: size };
        } else if (st >= 3) {
          var centerX = nx + size / 2;
          var snapLeft = centerX < bw / 2;
          var snapX = snapLeft ? 12 : Math.round(bw - size - rightInset);
          var fromCenterX = nx + size / 2;
          var toCenterX = snapX + size / 2;
          AG.floatOrbView.frame = { x: snapX, y: ny, width: size, height: size };
          agAddPositionXKeyframeAnim(AG.floatOrbView, fromCenterX, toCenterX, 0.24);
          AG.floatOrbSide = snapLeft ? "left" : "right";
          AG.floatOrbYRatio = Math.max(0.14, Math.min(0.84, (ny + size / 2) / Math.max(1, bh)));
          agSaveFloatOrbPos();
          AG.floatOrbPanStart = null;
          if (!AG.floatOrbMoved) {
            var anchor = { x: snapX + size / 2, y: ny + size / 2 };
            agShowRadialWheel(self, anchor, snapLeft ? "orb_left" : "orb_right", {});
          }
          AG.floatOrbMoved = false;
        }
      } catch (ePanOrb) {
        AG.floatOrbPanStart = null;
      }
    },

    onPanPanel: function (gesture) {
      try {
        var st = Number(gesture && gesture.state ? gesture.state : 0);
        if (AG.resizeActive || (gesture === AG.orbPan && !AG.minimized)) {
          if (st >= 3) {
            AG.moveActive = false;
            AG.panStartFrame = null;
            AG.moveStudyView = null;
            AG.moveCachedBounds = null;
          }
          return;
        }
        if (st === 1) {
          var study = agGetStudy(self);
          if (!study || !study.view || !AG.frame || !AG.panel) {
            AG.moveActive = false;
            AG.panStartFrame = null;
            AG.moveStudyView = null;
            AG.moveCachedBounds = null;
            return;
          }
          if (!AG.minimized && typeof gesture.locationInView === "function") {
            var startPt = gesture.locationInView(AG.panel);
            var pf = AG.panel.bounds || AG.frame;
            if (startPt && pf && agIsPointInResizeHotzone(startPt, Number(pf.width || 0), Number(pf.height || 0))) {
              AG.moveActive = false;
              AG.panStartFrame = null;
              AG.moveStudyView = null;
              AG.moveCachedBounds = null;
              return;
            }
          }
          AG.moveActive = true;
          AG.moveStudyView = study.view;
          AG.moveCachedBounds = agGetStudyBounds(self);
          AG.panStartFrame = {
            x: Number(AG.frame.x || 0),
            y: Number(AG.frame.y || 0),
            width: Number(AG.frame.width || 380),
            height: Number(AG.frame.height || 720)
          };
        } else if (!AG.panStartFrame || !AG.moveStudyView || !AG.panel) {
          if (st >= 3) {
            AG.moveActive = false;
            AG.panStartFrame = null;
            AG.moveStudyView = null;
            AG.moveCachedBounds = null;
          }
          return;
        }
        var svMove = AG.moveStudyView;
        var t = gesture.translationInView(svMove);
        if (!t) {
          if (st >= 3) {
            AG.moveActive = false;
            AG.panStartFrame = null;
            AG.moveStudyView = null;
            AG.moveCachedBounds = null;
          }
          return;
        }
        if (AG.minimized && st === 2) {
          var dist = Math.sqrt(Number(t.x || 0) * Number(t.x || 0) + Number(t.y || 0) * Number(t.y || 0));
          if (dist < 6) return;
        }
        var bMove = AG.moveCachedBounds || { width: 1024, height: 768 };
        var wMove = AG.panStartFrame.width;
        var hMove = AG.panStartFrame.height;
        var padMove = AG.minimized ? 6 : 8;
        var maxX = Math.max(padMove, bMove.width - wMove - padMove);
        var maxY = Math.max(padMove, bMove.height - hMove - padMove);
        var nextX = Math.round(Math.max(padMove, Math.min(maxX, AG.panStartFrame.x + Number(t.x || 0))));
        var nextY = Math.round(Math.max(padMove, Math.min(maxY, AG.panStartFrame.y + Number(t.y || 0))));
        var moved = { x: nextX, y: nextY, width: wMove, height: hMove };
        if (!AG.frame || AG.frame.x !== nextX || AG.frame.y !== nextY) {
          AG.panel.frame = moved;
          AG.frame = moved;
        }
        if (st >= 3) {
          AG.moveActive = false;
          if (st === 3 && !AG.minimized && moved) {
            if (AG.miniCardMode) AG.miniSavedFrame = moved;
            else AG.savedFrame = moved;
          }
          AG.panStartFrame = null;
          AG.moveStudyView = null;
          AG.moveCachedBounds = null;
        }
      } catch (ePan) {
        AG.moveActive = false;
        AG.panStartFrame = null;
        AG.moveStudyView = null;
        AG.moveCachedBounds = null;
      }
    },

    onPanResize: function (gesture) {
      agHandleClassicCornerResize(self, gesture, "se");
    },

    onPanResizeSW: function (gesture) {
      agHandleClassicCornerResize(self, gesture, "sw");
    },

    onPanResizeCorner: function (gesture) {
      agHandleClassicCornerResize(self, gesture, AG.resizeCorner || "se");
    },

    onPanHybridResizeSE: function (gesture) {
      agHandleHybridCornerResize(self, gesture, "se");
    },

    onPanHybridResizeSW: function (gesture) {
      agHandleHybridCornerResize(self, gesture, "sw");
    },

    onPanHybridResizeCorner: function (gesture) {
      agHandleHybridCornerResize(self, gesture, AG.hybridResizeCornerHint || AG.resizeCorner || "se");
    },

    onPanHybridDrag: function (gesture) {
      agHandleHybridTopDrag(self, gesture);
    },

    queryAddonCommandStatus: function () {
      var st = agGetBadgeState(AG.topicId);
      var img = st === "running"
        ? "icon-running.png"
        : (st === "attention" ? "icon-badge.png" : "icon.png");
      return {
        image: img,
        object: self,
        selector: "togglePanel:",
        checked: agPanelVisible()
      };
    },

    additionalShortcutKeys: function () {
      return [
        { key: "a", modifierFlags: (1 << 20) | (1 << 17), action: "toggleMiniQuick:", title: "MN Agent 迷你问答" }
      ];
    },

    processShortcutKeyWithKeyFlags: function (key, flags) {
      if (agStr(key).toLowerCase() === "a") {
        self.toggleMiniQuick(null);
        return true;
      }
      return false;
    },

    toggleMiniQuick: function (sender) {
      AG.addon = self;
      var ctx = agGetContext(self, {});
      AG.pendingQuickLaunch = {
        mode: "workspace",
        command: "ask",
        noteId: ctx.focusNoteId || undefined,
        selectedNoteIds: ctx.selectedNoteIds || undefined,
        source: "shortcut"
      };
      agShowHud(self, "已打开：AI 提问", 1.5);
      agShowPanel(self, { mode: "workspace" });
    },

    ask: function (sender) {
      AG.addon = self;
      var ctx = agGetContext(self, {});
      AG.pendingQuickLaunch = {
        mode: "workspace",
        command: "ask",
        noteId: ctx.focusNoteId || undefined,
        selectedNoteIds: ctx.selectedNoteIds || undefined,
        source: "card_menu"
      };
      agShowHud(self, "已打开：AI 提问", 1.5);
      agShowPanel(self, { mode: "workspace" });
    },

    summarize: function (sender) {
      AG.addon = self;
      var ctx = agGetContext(self, {});
      AG.pendingQuickLaunch = {
        mode: "workspace",
        command: "summarize",
        noteId: ctx.focusNoteId || undefined,
        selectedNoteIds: ctx.selectedNoteIds || undefined,
        source: "card_menu"
      };
      agShowHud(self, "已发送：AI 提炼", 1.8);
      agShowPanel(self, { mode: "workspace" });
    },

    annotate: function (sender) {
      AG.addon = self;
      var ctx = agGetContext(self, {});
      AG.pendingQuickLaunch = {
        mode: "workspace",
        command: "annotate",
        noteId: ctx.focusNoteId || undefined,
        selectedNoteIds: ctx.selectedNoteIds || undefined,
        source: "card_menu"
      };
      agShowHud(self, "已发送：AI 批注", 1.8);
      agShowPanel(self, { mode: "workspace" });
    },

    related: function (sender) {
      AG.addon = self;
      var ctx = agGetContext(self, {});
      AG.pendingQuickLaunch = {
        mode: "workspace",
        command: "related",
        noteId: ctx.focusNoteId || undefined,
        selectedNoteIds: ctx.selectedNoteIds || undefined,
        source: "card_menu"
      };
      agShowHud(self, "已发送：找关联卡", 1.8);
      agShowPanel(self, { mode: "workspace" });
    },

    togglePanel: function (sender) {
      AG.addon = self;
      if (agPanelVisible()) {
        agHidePanel(self);
      } else {
        agShowPanel(self);
      }
      try {
        var study = agGetStudy(self);
        if (study && typeof study.refreshAddonCommands === "function") {
          study.refreshAddonCommands();
        }
      } catch (e) {}
    }
  });
  return Addon;
};
