"use strict";
var RealDevice = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/index.ts
  var index_exports = {};
  __export(index_exports, {
    DeviceInfoService: () => DeviceInfoService,
    default: () => index_default
  });

  // src/device.ts
  var DeviceInfoService = class {
    constructor() {
      this.webGLInfo = null;
      this.nfcCapabilities = {
        hasAPI: false,
        apiType: "",
        canScan: false,
        error: null
      };
      this.deviceSignals = null;
      this.detectionResult = null;
    }
    // 获取WebGL信息
    getWebGLInfo() {
      try {
        const canvas = document.createElement("canvas");
        const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
        if (!gl) return null;
        const gli = gl;
        const dbg = gli.getExtension("WEBGL_debug_renderer_info");
        const vendor = dbg ? gli.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : gli.getParameter(gli.VENDOR);
        const renderer = dbg ? gli.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gli.getParameter(gli.RENDERER);
        return {
          vendor: String(vendor || ""),
          renderer: String(renderer || "")
        };
      } catch (e) {
        return null;
      }
    }
    // 检查NFC能力
    async checkNFCCapabilities() {
      const result = {
        hasAPI: false,
        apiType: "",
        canScan: false,
        error: null
      };
      try {
        if ("NDEFReader" in window) {
          result.hasAPI = true;
          result.apiType = "NDEFReader";
          try {
            new window.NDEFReader();
            result.canScan = true;
          } catch (e) {
            result.error = e.message;
          }
        } else if (navigator.nfc || "nfc" in navigator) {
          result.hasAPI = true;
          result.apiType = "navigator.nfc";
        } else if ("NFC" in window) {
          result.hasAPI = true;
          result.apiType = "window.NFC";
        }
      } catch (e) {
        result.error = e.message;
      }
      return result;
    }
    // 主要检测方法
    async detect() {
      var _a, _b;
      this.webGLInfo = this.getWebGLInfo();
      this.nfcCapabilities = await this.checkNFCCapabilities();
      const scores = { android: 0, ios: 0, ipados: 0, macos: 0, windows: 0, linux: 0 };
      const signals = {};
      signals.touchPoints = navigator.maxTouchPoints || 0;
      signals.pointerCoarse = matchMedia("(pointer:coarse)").matches;
      signals.pointerFine = matchMedia("(pointer:fine)").matches;
      signals.hover = matchMedia("(hover:hover)").matches;
      const hasRealTouch = signals.touchPoints > 0 && "ontouchstart" in window;
      const isPrimaryTouch = signals.pointerCoarse && !signals.hover;
      const isTouchy = hasRealTouch || isPrimaryTouch;
      if (isTouchy) {
        scores.android += 2;
        scores.ios += 2;
        scores.ipados += 2;
      } else {
        scores.macos += 2;
        scores.windows += 2;
        scores.linux += 2;
      }
      signals.webkitTouchCallout = ((_a = CSS.supports) == null ? void 0 : _a.call(CSS, "-webkit-touch-callout", "none")) || false;
      signals.webkitOverflowScrolling = ((_b = CSS.supports) == null ? void 0 : _b.call(CSS, "-webkit-overflow-scrolling", "touch")) || false;
      if (signals.webkitTouchCallout || signals.webkitOverflowScrolling) {
        scores.ios += 5;
        scores.ipados += 5;
      }
      signals.applePay = "ApplePaySession" in window;
      if (signals.applePay) {
        scores.ios += 4;
        scores.ipados += 4;
        scores.macos += 4;
      }
      signals.safariPush = !!(window.safari && window.safari.pushNotification);
      if (signals.safariPush) {
        scores.macos += 4;
      }
      signals.iOSPermissionShape = typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function";
      if (signals.iOSPermissionShape) {
        scores.ios += 6;
        scores.ipados += 6;
      }
      signals.pwaStandalone = "standalone" in navigator ? navigator.standalone : null;
      if (signals.pwaStandalone !== null) {
        scores.ios += 2;
        scores.ipados += 2;
      }
      const nfcCaps = this.nfcCapabilities;
      signals.webNFC = nfcCaps.hasAPI;
      signals.nfcDetails = nfcCaps.apiType;
      if (signals.webNFC) {
        scores.android += 4;
      }
      signals.relatedApps = "getInstalledRelatedApps" in navigator;
      if (signals.relatedApps) {
        scores.android += 3;
      }
      signals.webSerial = "serial" in navigator;
      signals.webHID = "hid" in navigator;
      signals.webUSB = "usb" in navigator;
      if (signals.webSerial) {
        scores.windows += 4;
        scores.macos += 4;
        scores.linux += 4;
      }
      if (signals.webHID) {
        scores.windows += 2;
        scores.macos += 2;
        scores.linux += 2;
      }
      if (signals.webUSB) {
        scores.windows += 1;
        scores.macos += 1;
        scores.linux += 1;
      }
      const shortSideCSS = Math.min(screen.width, screen.height) / (devicePixelRatio || 1);
      if ((signals.webkitTouchCallout || signals.webkitOverflowScrolling || signals.iOSPermissionShape) && isTouchy) {
        if (shortSideCSS >= 600) {
          scores.ipados += 5;
        } else {
          scores.ios += 5;
        }
      }
      const glInfo = this.webGLInfo;
      if (glInfo) {
        const v = (glInfo.vendor || "").toLowerCase();
        const r = (glInfo.renderer || "").toLowerCase();
        if (v.includes("apple") || r.includes("apple")) {
          scores.macos += 6;
          scores.ios += 6;
          scores.ipados += 6;
        }
        if (r.includes("direct3d") || r.includes("d3d")) {
          scores.windows += 6;
        }
        if (v.includes("mesa") || r.includes("mesa") || r.includes("x.org") || r.includes("llvmpipe")) {
          scores.linux += 5;
        }
        if (v.includes("x11") || r.includes("x11") || v.includes("wayland") || r.includes("wayland")) {
          scores.linux += 4;
        }
        if (r.includes("adreno") || r.includes("mali") || r.includes("Maleoon") || r.includes("powervr")) {
          if (isTouchy) {
            scores.android += 4;
          }
        }
        if (r.includes("angle") && r.includes("metal")) {
          scores.macos += 4;
        }
      }
      const entries = Object.entries(scores).sort((a, b) => b[1] - a[1]);
      const top = entries[0];
      const second = entries[1];
      const topName = top[0];
      const topScore = top[1];
      const secondScore = second[1];
      const gap = topScore - secondScore;
      const topCandidates = entries.filter(([_, v]) => v === topScore).map(([k]) => k);
      const breakTieWithUA = (candidates) => {
        try {
          const uaRaw = navigator.userAgent || "";
          const ua = uaRaw.toLowerCase();
          const platform = (navigator.platform || "").toLowerCase();
          const pick = (name) => candidates.includes(name) ? name : null;
          if (/android/.test(ua)) {
            const hit = pick("android") || pick("harmonyos");
            if (hit) return { hit, reason: "UA\u542B android" };
          }
          if (/iphone|ipod/.test(ua)) {
            const hit = pick("ios") || pick("ipados");
            if (hit) return { hit, reason: "UA\u542B iPhone/iPod" };
          }
          if (/ipad/.test(ua)) {
            const hit = pick("ipados") || pick("ios");
            if (hit) return { hit, reason: "UA\u542B iPad" };
          }
          if (/mac os x|macintosh/.test(ua) || /mac/.test(platform)) {
            if (/mobile/.test(ua)) {
              const hit2 = pick("ipados") || pick("ios");
              if (hit2) return { hit: hit2, reason: "UA\u542B Macintosh \u4E14\u542B Mobile \u2192 iPadOS \u503E\u5411" };
            }
            const hit = pick("macos") || pick("ipados");
            if (hit) return { hit, reason: "UA\u542B Mac OS X/Macintosh" };
          }
          if (/windows nt/.test(ua)) {
            const hit = pick("windows");
            if (hit) return { hit, reason: "UA\u542B Windows NT" };
          }
          if (/cros|x11|linux/.test(ua)) {
            const hit = pick("linux");
            if (hit) return { hit, reason: "UA\u542B CrOS/X11/Linux" };
          }
          return { hit: null, reason: "\u672A\u547D\u4E2D\u660E\u786E\u89C4\u5219" };
        } catch (e) {
          return { hit: null, reason: "UA \u89E3\u6790\u5F02\u5E38: " + String(e) };
        }
      };
      let finalTopName = topName;
      if (topCandidates.length > 1) {
        const { hit } = breakTieWithUA(topCandidates);
        if (hit) {
          finalTopName = hit;
        }
      }
      let confidence = 0;
      if (topScore <= 0) {
        confidence = 0;
      } else if (topScore >= 15 && gap >= 8) {
        confidence = 98;
      } else if (topScore >= 12 && gap >= 6) {
        confidence = 95;
      } else if (topScore >= 10 && gap >= 5) {
        confidence = 92;
      } else if (topScore >= 8 && gap >= 4) {
        confidence = 88;
      } else if (topScore >= 6 && gap >= 3) {
        confidence = 82;
      } else if (topScore >= 5 && gap >= 2) {
        confidence = 75;
      } else if (gap >= 2) {
        confidence = 68;
      } else if (gap >= 1) {
        confidence = 58;
      } else {
        confidence = 45;
      }
      this.detectionResult = { scores, top: finalTopName, confidence };
      window.detectedOSType = finalTopName;
      return { scores, top: finalTopName, confidence };
    }
    // 获取当前检测结果
    getDetectionResult() {
      return this.detectionResult;
    }
    // 获取WebGL信息
    getWebGL() {
      return this.webGLInfo;
    }
    // 获取NFC能力
    getNFCCapabilities() {
      return this.nfcCapabilities;
    }
    // 获取设备信号
    getDeviceSignals() {
      return this.deviceSignals;
    }
    // 获取设备类型字符串
    getDeviceType() {
      const result = this.detectionResult;
      if (result) {
        const pretty = { android: "Android", ios: "iOS", ipados: "iPadOS", macos: "macOS", windows: "Windows", linux: "Linux" };
        return pretty[result.top] || result.top;
      }
      return "Unknown";
    }
    // 获取完整设备信息
    getDeviceInfo() {
      return {
        webGLInfo: this.getWebGLInfo(),
        nfcCapabilities: this.getNFCCapabilities(),
        detectionResult: this.getDetectionResult(),
        deviceType: this.getDeviceType(),
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        language: navigator.language,
        cookieEnabled: navigator.cookieEnabled,
        onLine: navigator.onLine,
        hardwareConcurrency: navigator.hardwareConcurrency,
        deviceMemory: navigator.deviceMemory,
        screen: {
          width: screen.width,
          height: screen.height,
          availWidth: screen.availWidth,
          availHeight: screen.availHeight,
          colorDepth: screen.colorDepth,
          pixelDepth: screen.pixelDepth
        },
        window: {
          width: window.innerWidth,
          height: window.innerHeight
        },
        devicePixelRatio: window.devicePixelRatio,
        isSecureContext: window.isSecureContext
      };
    }
  };

  // src/index.ts
  var index_default = DeviceInfoService;
  return __toCommonJS(index_exports);
})();
