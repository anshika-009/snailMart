import React, { useEffect, useMemo, useRef, useState } from "react";
import { PRODUCTS, Product } from "./data/products";
import { Language, t, toMorse, translateText } from "./data/translations";
import { AnnoyingEntryGate } from "./components/AnnoyingEntryGate";
import { ThreeBiscuitCaptcha } from "./components/ThreeBiscuitCaptcha";
import { ButtonVerificationModal } from "./components/ButtonVerificationModal";
import { ScrollPermissionModal } from "./components/ScrollPermissionModal";
import { LoginTortureModal } from "./components/LoginTortureModal";
import {
  CartItem,
  ThreeBasketAndChaos,
  playExplosionAudio,
} from "./components/ThreeBasketAndChaos";
import { FlickerLights } from "./components/FlickerLights";
import { CheckoutLoopModal } from "./components/CheckoutLoopModal";
import { ExitQuestionnaireModal } from "./components/ExitQuestionnaireModal";

type FilterMode =
  | "all"
  | "under100"
  | "above500"
  | "electronics"
  | "snacks"
  | "cosmetics";

interface ChaosBannerState {
  id: number;
  tone: "danger" | "explosion" | "mom" | "cosmetic" | "info";
  badge: string;
  title: string;
  detail: string;
}

interface ActiveDragState {
  product: Product;
  startX: number;
  startY: number;
  x: number;
  y: number;
  isReinforcedCosmetic: boolean;
}

interface FallingCosmeticState {
  product: Product;
  x: number;
  y: number;
  vy: number;
  rot: number;
  splatted: boolean;
}

const SUPPORT_INSULTS = [
  "No.",
  "Have you tried lowering your expectations to match a garden snail?",
  "Gary is currently taking a 45-minute nap on a damp lettuce leaf.",
  "Refund requests must be submitted by carrier pigeon.",
  "Tip: If your cosmetic bottle fell halfway, try growing stickier hands.",
];

type Splash = {
  id: number;
  image: string;
  color: string;
  blobs: { cx: number; cy: number; r: number; d: string; textured: boolean }[];
  drops: { x: number; y: number; rx: number; ry: number; rot: number }[];
};

// Organic splash outline: a wobbly blob with spiky lobes, centred on (0,0).
function splashPath(r: number): string {
  const n = 16;
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
    const spike =
      i % 2 === 0 ? 1.1 + Math.random() * 0.9 : 0.55 + Math.random() * 0.35;
    pts.push([Math.cos(a) * r * spike, Math.sin(a) * r * spike]);
  }
  const mid = (a: [number, number], b: [number, number]): [number, number] => [
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
  ];
  let d = `M ${mid(pts[n - 1], pts[0])[0].toFixed(1)} ${mid(pts[n - 1], pts[0])[1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const m = mid(pts[i], pts[(i + 1) % n]);
    d += ` Q ${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)}`;
  }
  return d + " Z";
}

// A product thrown at the screen: a big textured splash, two smaller liquid splashes
// elsewhere, and droplets / streaks flung across the whole viewport.
function makeSplash(id: number, image: string): Splash {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo);
  const blobs: Splash["blobs"] = [];
  const sizes = [rand(70, 110), rand(35, 55), rand(30, 50)];
  sizes.forEach((r, i) => {
    blobs.push({
      cx: rand(0.08, 0.92) * W,
      cy: rand(0.14, 0.88) * H,
      r,
      d: splashPath(r),
      textured: i === 0,
    });
  });
  const drops: Splash["drops"] = [];
  for (let i = 0; i < 26; i++) {
    const b = blobs[i % blobs.length];
    const ang = Math.random() * Math.PI * 2;
    const dist = rand(b.r * 1.4, b.r * 1.4 + Math.min(W, H) * 0.45);
    const streak = Math.random() < 0.35;
    const size = rand(3, 14);
    drops.push({
      x: b.cx + Math.cos(ang) * dist,
      y: b.cy + Math.sin(ang) * dist,
      rx: streak ? size * rand(2, 4) : size,
      ry: size,
      rot: (ang * 180) / Math.PI,
    });
  }
  return { id, image, color: "#e11d74", blobs, drops };
}

// Average colour of the product photo, so the liquid matches what was thrown.
function averageImageColor(src: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = c.height = 8;
        const ctx = c.getContext("2d");
        if (!ctx) return resolve("#e11d74");
        ctx.drawImage(img, 0, 0, 8, 8);
        const d = ctx.getImageData(0, 0, 8, 8).data;
        let r = 0,
          g = 0,
          b = 0;
        for (let i = 0; i < d.length; i += 4) {
          r += d[i];
          g += d[i + 1];
          b += d[i + 2];
        }
        const k = d.length / 4;
        resolve(
          `rgb(${Math.round(r / k)}, ${Math.round(g / k)}, ${Math.round(b / k)})`,
        );
      } catch {
        resolve("#e11d74");
      }
    };
    img.onerror = () => resolve("#e11d74");
    img.src = src;
  });
}

export function App() {
  const [lang, setLang] = useState<Language>("en");

  // Gate progression
  const [entryGateDone, setEntryGateDone] = useState(false);
  const [biscuitDone, setBiscuitDone] = useState(false);
  const [trackerSummary, setTrackerSummary] = useState<string>("");

  // Store state
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [chaosBanner, setChaosBanner] = useState<ChaosBannerState | null>(null);
  const [surgeOffset, setSurgeOffset] = useState(0);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [explosionCount, setExplosionCount] = useState(0);
  const [cosmeticSplatters, setCosmeticSplatters] = useState<Splash[]>([]);
  const [regretNagOpen, setRegretNagOpen] = useState(false);
  const lastSpeedCheckRef = useRef<{
    x: number;
    y: number;
    t: number;
    lastTicketAt: number;
  }>({
    x: 0,
    y: 0,
    t: 0,
    lastTicketAt: 0,
  });

  // Cart & Chaos state
  const [cart, setCart] = useState<CartItem[]>([]);
  const [maxCapacity, setMaxCapacity] = useState(4);
  const [overflowAlert, setOverflowAlert] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [snailTipPercent, setSnailTipPercent] = useState(25);
  const [explosionKey, setExplosionKey] = useState(0);
  const [isExplodingUI, setIsExplodingUI] = useState(false);
  const [charredProductIds, setCharredProductIds] = useState<string[]>([]);
  const [reinforcedCosmeticIds, setReinforcedCosmeticIds] = useState<string[]>(
    [],
  );

  // Custom Pointer Drag + Halfway Falling Cosmetic State
  const [activeDrag, setActiveDrag] = useState<ActiveDragState | null>(null);
  const [fallingCosmetic, setFallingCosmetic] =
    useState<FallingCosmeticState | null>(null);
  const basketRef = useRef<HTMLElement>(null);

  // Torture Modals
  const [pendingClickAction, setPendingClickAction] = useState<{
    label: string;
    run: () => void;
  } | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);
  const [checkoutState, setCheckoutState] = useState<{
    open: boolean;
    total: number;
  }>({
    open: false,
    total: 0,
  });
  const [exitOpen, setExitOpen] = useState(false);

  // Scroll Permission state (stricter!)
  const [scrollAllowance, setScrollAllowance] = useState(90);
  const [scrollBlocked, setScrollBlocked] = useState(false);
  const lockedScrollRef = useRef(0);
  const scrollSettledRef = useRef(false);
  const scrollAnchorRef = useRef(0);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sarcastic Support Bubble
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportMsgIdx, setSupportMsgIdx] = useState(0);

  // Blackmail state
  const [blackmailTarget, setBlackmailTarget] = useState<
    { mode: "single"; item: CartItem } | { mode: "all" } | null
  >(null);

  const showChaosBanner = (
    tone: ChaosBannerState["tone"],
    badge: string,
    title: string,
    detail: string,
  ) => {
    const id = Date.now();
    setChaosBanner({ id, tone, badge, title, detail });
    setTimeout(() => {
      setChaosBanner((prev) => (prev?.id === id ? null : prev));
    }, 6500);
  };

  // Dynamic Surge Pricing Ticker every 11s + Grid Shuffle every 22s + Blink Regret Nag every 38s
  useEffect(() => {
    if (!entryGateDone || !biscuitDone) return;
    const surgeTimer = setInterval(() => {
      setSurgeOffset((s) => s + Math.floor(2 + Math.random() * 6));
    }, 6000);
    const shuffleTimer = setInterval(() => {
      setShuffleSeed((s) => s + 1);
      showChaosBanner(
        "info",
        "🔀 GRID OPTIMIZED FOR CONFUSION",
        "All products just changed positions!",
        "We moved everything around right as you were reaching for it.",
      );
    }, 9000);
    const nagTimer = setInterval(() => {
      setRegretNagOpen(true);
    }, 20000);
    return () => {
      clearInterval(surgeTimer);
      clearInterval(shuffleTimer);
      clearInterval(nagTimer);
    };
  }, [entryGateDone, biscuitDone]);

  // Scroll permission listener
  useEffect(() => {
    if (!entryGateDone || !biscuitDone) return;

    const handleScroll = () => {
      if (scrollBlocked) {
        if (!scrollSettledRef.current) {
          // Still mid-scroll (wheel fling, scrollbar drag, End key): follow the user,
          // and freeze only where they actually come to rest.
          lockedScrollRef.current = window.scrollY;
          if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
          settleTimerRef.current = setTimeout(() => {
            lockedScrollRef.current = window.scrollY;
            scrollSettledRef.current = true;
          }, 250);
        } else if (window.scrollY !== lockedScrollRef.current) {
          window.scrollTo({
            top: lockedScrollRef.current,
            behavior: "instant" as ScrollBehavior,
          });
        }
        return;
      }
      if (window.scrollY < scrollAnchorRef.current) {
        // Scrolled back up: the permit moves up with you, so scrolling down again needs a new one.
        scrollAnchorRef.current = window.scrollY;
        setScrollAllowance(window.scrollY + 60);
        return;
      }
      if (window.scrollY > scrollAllowance) {
        scrollSettledRef.current = false;
        lockedScrollRef.current = window.scrollY;
        setScrollBlocked(true);
        settleTimerRef.current = setTimeout(() => {
          lockedScrollRef.current = window.scrollY;
          scrollSettledRef.current = true;
        }, 250);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [entryGateDone, biscuitDone, scrollAllowance, scrollBlocked]);

  // Mouse Speeding Ticket inside storefront
  useEffect(() => {
    if (!entryGateDone || !biscuitDone) return;
    const onMove = (e: MouseEvent) => {
      const now = performance.now();
      const prev = lastSpeedCheckRef.current;
      if (prev.t > 0) {
        const dist = Math.hypot(e.clientX - prev.x, e.clientY - prev.y);
        const dt = Math.max(16, now - prev.t);
        if (dist / dt > 2.2 && now - prev.lastTicketAt > 5000) {
          prev.lastTicketAt = now;
          setSurgeOffset((s) => s + 9);
          showChaosBanner(
            "danger",
            "🚔 MOUSE SPEEDING TICKET (+₹9)",
            "You moved your cursor faster than a snail!",
            "SnailMart enforces a strict 0.5 px/ms speed limit. +₹9 fine added to Surge.",
          );
        }
      }
      prev.x = e.clientX;
      prev.y = e.clientY;
      prev.t = now;
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, [entryGateDone, biscuitDone]);

  // Animate falling cosmetic bottle when it slips halfway through dragging!
  useEffect(() => {
    if (!fallingCosmetic) return;
    let rafId: number;
    const step = () => {
      setFallingCosmetic((prev) => {
        if (!prev) return null;
        const nextVy = prev.vy + 1.35;
        const nextY = prev.y + nextVy;
        const nextRot = prev.rot + 14;
        const floorY = window.innerHeight - 130;
        if (nextY >= floorY) {
          return { ...prev, y: floorY, vy: 0, rot: nextRot, splatted: true };
        }
        return { ...prev, y: nextY, vy: nextVy, rot: nextRot };
      });
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);

    const cleanup = setTimeout(() => {
      setFallingCosmetic(null);
    }, 2200);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(cleanup);
    };
  }, [fallingCosmetic !== null]);

  // Global Pointer Drag Listeners
  useEffect(() => {
    if (!activeDrag) return;

    const isInsideBasket = (clientX: number, clientY: number) => {
      const rect = basketRef.current?.getBoundingClientRect();
      if (!rect) return false;
      return (
        clientX >= rect.left - 20 &&
        clientX <= rect.right + 20 &&
        clientY >= rect.top - 20 &&
        clientY <= rect.bottom + 20
      );
    };

    const handlePointerMove = (e: PointerEvent) => {
      const basketRect = basketRef.current?.getBoundingClientRect();

      // COSMETIC SLIP & FALL HALFWAY THROUGH DRAGGING!
      if (
        activeDrag.product.category === "cosmetics" &&
        !activeDrag.isReinforcedCosmetic &&
        basketRect
      ) {
        const totalDistX = Math.max(
          220,
          Math.abs(basketRect.left - activeDrag.startX),
        );
        const draggedDist = Math.hypot(
          e.clientX - activeDrag.startX,
          e.clientY - activeDrag.startY,
        );
        const progress = draggedDist / totalDistX;

        if (progress >= 0.45) {
          const slippedProduct = activeDrag.product;
          setActiveDrag(null);
          setIsDragOver(false);
          setFallingCosmetic({
            product: slippedProduct,
            x: e.clientX,
            y: e.clientY,
            vy: 2,
            rot: 15,
            splatted: false,
          });
          // The product is thrown onto the glass. Splashes are permanent and never wiped away.
          const splashId = Date.now() + Math.random();
          setCosmeticSplatters((prev) => [
            ...prev.slice(-5),
            makeSplash(splashId, slippedProduct.image),
          ]);
          averageImageColor(slippedProduct.image).then((color) =>
            setCosmeticSplatters((prev) =>
              prev.map((sp) => (sp.id === splashId ? { ...sp, color } : sp)),
            ),
          );
          setReinforcedCosmeticIds((prev) =>
            prev.includes(slippedProduct.id)
              ? prev
              : [...prev, slippedProduct.id],
          );
          const inflatedPrice = Math.round(slippedProduct.price * 1.6);
          showChaosBanner(
            "cosmetic",
            "🧴 SLIPPED HALFWAY & SHATTERED EMPTY!",
            `${slippedProduct.name} fell halfway through your drag!`,
            `And spoiler alert: IT WAS COMPLETELY EMPTY INSIDE! Card upgraded to Drop-Proof Filled Edition at ₹${inflatedPrice} (+60% price) — drag it again!`,
          );
          return;
        }
      }

      setActiveDrag((prev) =>
        prev ? { ...prev, x: e.clientX, y: e.clientY } : null,
      );
      setIsDragOver(isInsideBasket(e.clientX, e.clientY));
    };

    const handlePointerUp = (e: PointerEvent) => {
      const droppedInBasket = isInsideBasket(e.clientX, e.clientY);
      const dragged = activeDrag;
      setActiveDrag(null);
      setIsDragOver(false);
      if (droppedInBasket) {
        handleDropProduct(dragged.product, dragged.isReinforcedCosmetic);
      } else {
        showChaosBanner(
          "info",
          "🚫 MISSED THE 3D BASKET!",
          "You dropped it on the floor!",
          "Drag the card all the way inside the 3D Snail Basket on the right.",
        );
      }
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  });

  // Reverse Filters Logic
  const filteredProducts = useMemo(() => {
    let list = PRODUCTS;

    if (filterMode === "under100") {
      list = PRODUCTS.filter((p) => p.price >= 500);
    } else if (filterMode === "above500") {
      list = PRODUCTS.filter((p) => p.price <= 100);
    } else if (filterMode === "electronics") {
      list = PRODUCTS.filter((p) => p.category === "electronics");
    } else if (filterMode === "snacks") {
      list = PRODUCTS.filter(
        (p) => p.category === "snacks" || p.category === "healthy",
      );
    } else if (filterMode === "cosmetics") {
      list = PRODUCTS.filter((p) => p.category === "cosmetics");
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase().replace(/\?/g, "");
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q),
      );
    }

    if (shuffleSeed > 0) {
      list = [...list].sort(
        (a, b) =>
          ((a.id.charCodeAt(0) * 13 + shuffleSeed * 7) % 19) -
          ((b.id.charCodeAt(0) * 13 + shuffleSeed * 7) % 19),
      );
    }

    return list;
  }, [filterMode, searchQuery, shuffleSeed]);

  const handleFilterClick = (mode: FilterMode) => {
    setFilterMode(mode);
    if (mode === "under100") {
      showChaosBanner(
        "danger",
        "🔄 REVERSE FILTER ACTIVATED",
        'You clicked "Under ₹100" — showing ₹500+ luxury items instead!',
        "Affordable items are hidden because you seemed too financially confident.",
      );
    } else if (mode === "above500") {
      showChaosBanner(
        "info",
        "🔄 REVERSE FILTER ACTIVATED",
        'You clicked "₹500 & Above" — showing cheap items ≤ ₹100!',
        "SnailMart decided to humble your shopping spree.",
      );
    } else if (mode === "snacks") {
      showChaosBanner(
        "mom",
        "🥦 MOM IS WATCHING",
        "Junk Food Filter includes mandatory Punishment Greens!",
        "Trying to dodge healthy food is futile.",
      );
    }
  };

  const requireButtonVerify = (label: string, run: () => void) => {
    setPendingClickAction({ label, run });
  };

  const handleDropProduct = (
    product: Product,
    isReinforcedCosmetic: boolean,
  ) => {
    if (cart.length >= maxCapacity) {
      setOverflowAlert(true);
      showChaosBanner(
        "danger",
        "💥 3D BASKET OVERFLOW!",
        "Your 3D Basket is completely full!",
        `${product.name} bounced out into thin air! Remove an item (good luck) or pay the ₹99 expansion fee.`,
      );
      return;
    }
    setOverflowAlert(false);

    const livePrice = product.price + surgeOffset;

    // Electronics: NO OVERLAY — simply blows up right inside the 3D Basket + page tremor!
    if (product.category === "electronics") {
      const newItem: CartItem = {
        uid: `${product.id}-${Date.now()}`,
        product,
        paidPrice: livePrice + 75,
        note: "+₹75 Bomb Disposal Fee",
      };
      setCart((prev) => [...prev, newItem]);
      setExplosionKey((k) => k + 1);
      setIsExplodingUI(true);
      setExplosionCount((c) => c + 1);
      setCharredProductIds((prev) =>
        prev.includes(product.id) ? prev : [...prev, product.id],
      );
      playExplosionAudio();
      setTimeout(() => setIsExplodingUI(false), 2600);

      showChaosBanner(
        "explosion",
        "💧⚡💥 IN-BASKET DETONATION!",
        `KABOOM! ${product.name} short-circuited & BLEW UP inside your 3D Basket!`,
        `Water leaked onto it during the drop. +₹75 Bomb-Disposal & Shrapnel Fee added (Total: ₹${
          livePrice + 75
        }).`,
      );
      return;
    }

    // Cosmetics: After slipping halfway once, reinforced version enters at +60% higher price!
    if (product.category === "cosmetics" && isReinforcedCosmetic) {
      const inflatedPrice = Math.round(livePrice * 1.6);
      setCart((prev) => [
        ...prev,
        {
          uid: `${product.id}-${Date.now()}`,
          product,
          paidPrice: inflatedPrice,
          note: "+60% Drop-Proof & Actually-Full Tax",
        },
      ]);
      showChaosBanner(
        "cosmetic",
        "🪞 OVERPRICED COSMETIC SECURED",
        `Bought Drop-Proof Filled ${product.name} for ₹${inflatedPrice}!`,
        "Paid 60% extra just to avoid receiving an empty jar.",
      );
      return;
    }

    // Junk food: automatically force-adds a healthy item!
    if (product.category === "snacks") {
      const snackItem: CartItem = {
        uid: `${product.id}-${Date.now()}`,
        product,
        paidPrice: livePrice,
      };
      const healthyChoices = PRODUCTS.filter((p) => p.category === "healthy");
      const forcedHealthy =
        healthyChoices[Math.floor(Math.random() * healthyChoices.length)] ??
        PRODUCTS[15];
      const healthyItem: CartItem = {
        uid: `${forcedHealthy.id}-${Date.now() + 1}`,
        product: forcedHealthy,
        paidPrice: forcedHealthy.price + surgeOffset,
        note: "Forced by Mom",
      };
      setCart((prev) => [...prev, snackItem, healthyItem]);
      showChaosBanner(
        "mom",
        "🚨 MOM’S DIET POLICE INTERVENTION",
        `Added "${forcedHealthy.name}" automatically alongside ${product.name}!`,
        `You don't get to eat junk without paying ₹${forcedHealthy.price + surgeOffset} for punishment greens.`,
      );
      return;
    }

    // Groceries / healthy normal drop
    setCart((prev) => [
      ...prev,
      {
        uid: `${product.id}-${Date.now()}`,
        product,
        paidPrice: livePrice,
      },
    ]);
    showChaosBanner(
      "info",
      "🐌 ITEM DROPPED IN 3D BASKET",
      `${product.name} added for ₹${livePrice}.`,
      `Estimated snail arrival: ${product.eta}.`,
    );
  };

  const displayLabel = (en: string, hi: string) => translateText(en, hi, lang);

  const bannerTheme = {
    explosion:
      "bg-gradient-to-r from-orange-600 via-red-600 to-amber-500 text-white border-yellow-300",
    cosmetic:
      "bg-gradient-to-r from-fuchsia-600 to-pink-600 text-white border-yellow-300",
    mom: "bg-gradient-to-r from-emerald-600 to-lime-500 text-slate-950 border-slate-900",
    danger: "bg-rose-600 text-yellow-300 border-slate-900",
    info: "bg-slate-900 text-yellow-300 border-yellow-400",
  };

  // Every explosion makes the page MORE crooked than the last: rotation accelerates,
  // and the page also skews, shrinks and drifts off its axis. Nothing here can be undone.
  const n = explosionCount;
  const tiltDeg = n > 0 ? 2.5 * n + 0.7 * n * n : 0;
  const skewDeg = Math.min(28, n * 1.6 + (n > 3 ? (n - 3) * 1.4 : 0));
  const pageScale = Math.max(0.55, 1 - n * 0.035);
  const driftX = n * 9;
  const driftY = n * 5;
  const pageTransform =
    n > 0
      ? `translate(${driftX}px, ${driftY}px) rotate(${tiltDeg}deg) skewX(${skewDeg}deg) scale(${pageScale})`
      : undefined;

  return (
    <>
      {/* Sticky Pink Cosmetic Splatters left behind by dropped cosmetics */}
      {cosmeticSplatters.map((sp) => (
        <svg
          key={sp.id}
          className="fixed inset-0 w-full h-full pointer-events-none select-none z-[45]"
          aria-hidden
        >
          <defs>
            <pattern
              id={`splash-tex-${Math.floor(sp.id)}`}
              patternUnits="objectBoundingBox"
              patternContentUnits="objectBoundingBox"
              width="1"
              height="1"
            >
              <image
                href={sp.image}
                width="1"
                height="1"
                preserveAspectRatio="xMidYMid slice"
              />
            </pattern>
          </defs>
          {sp.blobs.map((b, k) => (
            <g
              key={k}
              transform={`translate(${b.cx} ${b.cy}) rotate(${(k * 67) % 360})`}
            >
              <path
                d={b.d}
                fill={
                  b.textured
                    ? `url(#splash-tex-${Math.floor(sp.id)})`
                    : sp.color
                }
                fillOpacity={b.textured ? 0.95 : 0.85}
                stroke={sp.color}
                strokeWidth="5"
                strokeLinejoin="round"
              />
              <ellipse
                cx={-b.r * 0.25}
                cy={-b.r * 0.3}
                rx={b.r * 0.22}
                ry={b.r * 0.1}
                fill="white"
                opacity="0.35"
              />
            </g>
          ))}
          {sp.drops.map((d, k) => (
            <ellipse
              key={k}
              cx={d.x}
              cy={d.y}
              rx={d.rx}
              ry={d.ry}
              fill={sp.color}
              fillOpacity="0.85"
              transform={`rotate(${d.rot} ${d.x} ${d.y})`}
            />
          ))}
        </svg>
      ))}

      {/* Gate 1: Hostile Snail Queue + Dark-Pattern Surveillance Waiver */}
      {!entryGateDone && (
        <AnnoyingEntryGate
          lang={lang}
          onComplete={(summary) => {
            setTrackerSummary(summary);
            setEntryGateDone(true);
          }}
        />
      )}

      {/* Gate 2: Moving-Cup 3D Biscuit Dipping CAPTCHA */}
      {entryGateDone && !biscuitDone && (
        <ThreeBiscuitCaptcha
          lang={lang}
          onVerified={() => {
            setBiscuitDone(true);
            showChaosBanner(
              "info",
              "🤖 ROBOT VERIFIED",
              "Welcome to SnailMart!",
              "Do NOT move your mouse too fast or you will get a speeding ticket.",
            );
          }}
        />
      )}

      {/* Button Verification Gate */}
      {pendingClickAction && (
        <ButtonVerificationModal
          lang={lang}
          actionLabel={pendingClickAction.label}
          onSuccess={() => {
            const fn = pendingClickAction.run;
            setPendingClickAction(null);
            fn();
          }}
          onCancel={() => setPendingClickAction(null)}
        />
      )}

      {/* Scroll Permission Modal (only grants +280px!) */}
      {scrollBlocked && (
        <ScrollPermissionModal
          lang={lang}
          onApprove={() => {
            scrollAnchorRef.current = lockedScrollRef.current;
            setScrollAllowance(lockedScrollRef.current + 60);
            setScrollBlocked(false);
          }}
        />
      )}

      {/* Periodic "Blink & Regret Check" Modal */}
      {regretNagOpen && (
        <div className="fixed inset-0 z-[105] bg-black/75 flex items-center justify-center p-4">
          <div className="max-w-sm w-full bg-yellow-300 border-4 border-rose-600 rounded-3xl p-5 chaos-shadow text-center">
            <h3 className="text-xl font-black cursed-font text-slate-950 mb-2">
              Are You Still Regretting Using SnailMart?
            </h3>
            <button
              type="button"
              onClick={() => setRegretNagOpen(false)}
              className="w-full py-2.5 bg-rose-600 hover:bg-rose-500 text-white border-2 border-slate-900 rounded-xl font-black text-sm"
            >
              Yes, I Regret Everything — Let Me Back In
            </button>
          </div>
        </div>
      )}

      {/* Torture Login Modal */}
      {loginOpen && (
        <LoginTortureModal
          lang={lang}
          currentUser={userName}
          onLoginSuccess={(name) => {
            setUserName(name);
            setLoginOpen(false);
            showChaosBanner(
              "info",
              "🔐 ACCOUNT COMPROMISED (IN A GOOD WAY)",
              `Welcome, ${name}!`,
              "Your triple-format password survived the 3D Dustbin.",
            );
          }}
          onClose={() => setLoginOpen(false)}
        />
      )}

      {/* Checkout Loop Modal */}
      {checkoutState.open && (
        <CheckoutLoopModal
          lang={lang}
          cart={cart}
          totalAmount={checkoutState.total}
          userName={userName}
          onSuccessOrder={() => {
            setCart([]);
            setOverflowAlert(false);
            setCheckoutState({ open: false, total: 0 });
          }}
          onAbort={() => setCheckoutState({ open: false, total: 0 })}
        />
      )}

      {/* Exit Website Questionnaire */}
      {exitOpen && (
        <ExitQuestionnaireModal lang={lang} onStay={() => setExitOpen(false)} />
      )}

      {/* FLOATING POINTER-DRAGGED PRODUCT CARD */}
      {activeDrag && (
        <div
          style={{
            left: activeDrag.x,
            top: activeDrag.y,
            transform: "translate(-50%, -50%) rotate(4deg) scale(1.06)",
          }}
          className="fixed z-[110] pointer-events-none w-48 bg-white border-4 border-slate-900 rounded-2xl overflow-hidden shadow-2xl"
        >
          <img
            src={activeDrag.product.image}
            alt={activeDrag.product.name}
            className="w-full h-24 object-cover border-b-2 border-slate-900"
          />
          <div className="p-2 bg-yellow-300">
            <p className="text-xs font-black truncate">
              {activeDrag.product.name}
            </p>
            <p className="text-[10px] font-mono font-bold text-slate-800">
              {activeDrag.product.category === "cosmetics" &&
              !activeDrag.isReinforcedCosmetic
                ? "⚠️ Grip feels slippery..."
                : "Drop into 3D Basket →"}
            </p>
          </div>
        </div>
      )}

      {/* COSMETIC HALFWAY FALLING & SHATTERING ANIMATION */}
      {fallingCosmetic && (
        <div
          style={{
            left: fallingCosmetic.x,
            top: fallingCosmetic.y,
            transform: `translate(-50%, -50%) rotate(${fallingCosmetic.rot}deg)`,
          }}
          className="fixed z-[115] pointer-events-none flex flex-col items-center"
        >
          <div
            className={`w-44 bg-pink-100 border-4 border-rose-600 rounded-2xl overflow-hidden shadow-2xl transition-transform ${
              fallingCosmetic.splatted ? "scale-x-125 scale-y-75" : ""
            }`}
          >
            <img
              src={fallingCosmetic.product.image}
              alt={fallingCosmetic.product.name}
              className="w-full h-24 object-cover opacity-80"
            />
            <div className="p-2 bg-rose-600 text-white text-center">
              <p className="text-xs font-black uppercase">
                {fallingCosmetic.splatted
                  ? "💥 CRASHED! COMPLETELY EMPTY!"
                  : "😱 SLIPPING OUT OF GRIP!"}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* HIGH-IMPACT HIGHLIGHTED CHAOS BANNER (replaces tiny toast!) */}
      {chaosBanner && (
        <div className="fixed top-20 inset-x-4 z-[92] max-w-3xl mx-auto">
          <div
            className={`border-4 rounded-2xl p-4 shadow-[8px_8px_0px_#0f172a] flex items-start justify-between gap-4 animate-bounce ${
              bannerTheme[chaosBanner.tone]
            }`}
          >
            <div>
              <span className="inline-block bg-slate-950 text-yellow-300 text-xs font-mono font-black px-2.5 py-0.5 rounded-md mb-1">
                {chaosBanner.badge}
              </span>
              <h3 className="text-lg md:text-xl font-black leading-tight">
                {chaosBanner.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setChaosBanner(null)}
              className="px-3 py-1 bg-slate-950 text-white border-2 border-white rounded-xl text-xs font-black shrink-0"
            >
              OKAY 😭
            </button>
          </div>
        </div>
      )}

      <div
        style={{
          transform: pageTransform,
          transformOrigin: `${50 - n * 4}% ${30 + n * 6}%`,
          filter:
            n > 2 ? `blur(${Math.min(1.6, (n - 2) * 0.25)}px)` : undefined,
        }}
        className={`min-h-screen bg-gradient-to-br from-lime-200 via-yellow-200 to-pink-200 text-slate-900 pb-24 transition-transform duration-[1400ms] ease-[cubic-bezier(.2,1.8,.3,.6)] ${
          isExplodingUI ? "animate-shake" : ""
        }`}
      >
        {/* Main Sticky Header */}
        <header className="sticky top-0 z-30 bg-yellow-400 border-b-4 border-dashed border-rose-600 px-4 py-3 shadow-md">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            {/* Brand */}
            <div className="flex items-center gap-3">
              <img
                src="/images/snailmart-logo.jpg"
                alt="SnailMart Mascot"
                className="w-12 h-12 rounded-2xl object-cover border-2 border-slate-900 shadow"
              />
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-black tracking-tight text-slate-950 cursed-font">
                    {t("brand", lang)}
                  </h1>
                  <span className="bg-rose-600 text-white text-[10px] font-mono font-black px-2 py-0.5 rounded-full border border-slate-900 animate-pulse">
                    10-HR DELIVERY
                  </span>
                </div>
                <p className="text-xs font-bold text-slate-800 ugly-serif">
                  {t("tagline", lang)}
                </p>
              </div>
            </div>

            {/* Uncooperative Search Bar */}
            <div className="flex-1 min-w-[240px] max-w-md flex gap-1.5">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  // Every 5th character typed injects an annoying '?' or flips case
                  if (val.length > searchQuery.length && val.length % 5 === 0) {
                    setSearchQuery(val + "?");
                  } else {
                    setSearchQuery(val);
                  }
                }}
                placeholder={t("searchPlaceholder", lang)}
                className="w-full px-3.5 py-2 rounded-xl border-2 border-slate-900 bg-lime-100 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-rose-600"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    // Sabotage clear button: reverses & duplicates instead of clearing!
                    setSearchQuery((q) => q.split("").reverse().join("") + "!");
                    showChaosBanner(
                      "danger",
                      "🧹 HELPFUL CLEAR",
                      "Reversed your search text instead of clearing it!",
                      "Delete characters manually with Backspace like a pioneer.",
                    );
                  }}
                  className="px-2.5 py-1 bg-rose-600 text-white border-2 border-slate-900 rounded-xl text-xs font-black shrink-0"
                  title="Definitely clears search"
                >
                  Clear?
                </button>
              )}
            </div>

            {/* Controls: Language Switch + Login + Exit */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex bg-white border-2 border-slate-900 rounded-xl overflow-hidden text-xs font-black">
                {(["en", "hi", "morse"] as Language[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLang(l)}
                    className={`px-2.5 py-1.5 transition ${
                      lang === l
                        ? "bg-slate-900 text-yellow-300"
                        : "hover:bg-amber-100"
                    }`}
                  >
                    {l === "en" ? "EN" : l === "hi" ? "हिन्दी" : "MORSE"}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  requireButtonVerify(t("loginBtn", lang), () =>
                    setLoginOpen(true),
                  )
                }
                className="px-3 py-1.5 bg-white hover:bg-amber-100 border-2 border-slate-900 rounded-xl text-xs font-black"
              >
                {userName ? `👤 ${userName}` : t("loginBtn", lang)}
              </button>

              <button
                type="button"
                onClick={() => setExitOpen(true)}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white border-2 border-slate-900 rounded-xl text-xs font-black"
              >
                {t("exitSite", lang)}
              </button>
            </div>
          </div>
        </header>

        {/* HUGE IMPOSSIBLE-TO-MISS FLASHING CHAOS TICKER + MARQUEE */}

        <div className="bg-slate-950 text-yellow-300 border-b-4 border-lime-400 py-2.5 px-4">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="bg-rose-600 text-white px-2.5 py-1 rounded-lg text-xs font-black uppercase animate-pulse">
                📢 SURGE: +₹{surgeOffset}
              </span>
              <span className="text-sm font-black tracking-wide cursed-font">
                {lang === "morse"
                  ? toMorse("DRAG ITEMS INTO 3D BASKET")
                  : t("dragInstruction", lang)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {explosionCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    // "Straightening" is a lie: it tilts the page further and costs money.
                    setExplosionCount((c) => c + 1);
                    setSurgeOffset((s) => s + 12);
                    showChaosBanner(
                      "danger",
                      "🔧 STRAIGHTENING FAILED",
                      "The screen is now even more crooked.",
                      "Our straightening technician is a snail. A tired snail. +₹12 Surge.",
                    );
                  }}
                  className="bg-orange-500 text-slate-950 px-1.5 py-0.5 rounded text-[9px] font-black border border-white"
                >
                  🔧 Straighten ({tiltDeg.toFixed(1)}° off)
                </button>
              )}
              {trackerSummary && (
                <span className="bg-amber-300 text-slate-950 px-2.5 py-1 rounded-lg text-xs font-mono font-black">
                  👁️ {trackerSummary}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Catalog (8 cols) */}
          <section className="lg:col-span-8 space-y-5">
            {/* Tacky Fake Cashback Trap Strip */}
            <button
              type="button"
              onClick={() =>
                showChaosBanner(
                  "danger",
                  "🤡 TOO SLOW!",
                  "Your ₹0.50 Snail Cashback expired 0.004 seconds ago!",
                  "Please continue paying full surge price plus gravity tax.",
                )
              }
              className="w-full py-2.5 px-4 bg-fuchsia-600 hover:bg-fuchsia-500 text-yellow-300 border-4 rainbow-border rounded-2xl font-black text-sm cursed-font shadow-lg animate-pulse"
            >
              🎉 CONGRATULATIONS! YOU ARE OUR 1,000,000TH VICTIM — CLICK TO
              CLAIM ₹0.50 CASHBACK! 🎉
            </button>

            {/* Reverse Filters Bar */}
            <div className="bg-white border-4 border-slate-900 rounded-2xl p-4 chaos-shadow">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <span className="text-sm font-black uppercase tracking-wider text-slate-900 cursed-font">
                  🔀 Questionable Filters (Strictly Backwards)
                </span>
                <button
                  type="button"
                  onClick={() => setShuffleSeed((s) => s + 1)}
                  className="px-2.5 py-1 bg-lime-300 border-2 border-slate-900 rounded-lg text-[11px] font-black"
                >
                  🔀 Shuffle Grid
                </button>
                {filterMode === "under100" && (
                  <span className="bg-rose-600 text-white px-3 py-1 rounded-lg text-xs font-mono font-black animate-pulse">
                    ⚠️ SHOWING ₹500+ ITEMS INSTEAD!
                  </span>
                )}
                {filterMode === "above500" && (
                  <span className="bg-emerald-600 text-white px-3 py-1 rounded-lg text-xs font-mono font-black animate-pulse">
                    ⚠️ SHOWING ≤ ₹100 ITEMS INSTEAD!
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: "all", label: t("allItems", lang) },
                    { id: "under100", label: t("under100", lang) },
                    { id: "above500", label: t("above500", lang) },
                    { id: "electronics", label: t("electronics", lang) },
                    { id: "snacks", label: t("snacks", lang) },
                    { id: "cosmetics", label: t("cosmetics", lang) },
                  ] as { id: FilterMode; label: string }[]
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => handleFilterClick(f.id)}
                    className={`px-3 py-1.5 rounded-xl border-2 border-slate-900 text-xs font-black transition ${
                      filterMode === f.id
                        ? "bg-slate-900 text-yellow-300"
                        : "bg-amber-50 hover:bg-yellow-200 text-slate-900"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Product Grid (Custom Pointer Drag + Subtle Chaotic Tilts) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {filteredProducts.map((product, idx) => {
                const isCharred = charredProductIds.includes(product.id);
                const isReinforced = reinforcedCosmeticIds.includes(product.id);
                const livePrice = product.price + surgeOffset;
                const displayedPrice = isReinforced
                  ? Math.round(livePrice * 1.6)
                  : livePrice;
                const tiltClass =
                  idx % 3 === 0
                    ? "rotate-[0.6deg]"
                    : idx % 3 === 1
                      ? "-rotate-[0.6deg]"
                      : "";

                return (
                  <div
                    key={product.id}
                    onPointerDown={(e) => {
                      // Do not start drag if clicking the dummy button
                      if ((e.target as HTMLElement).closest("button")) return;
                      e.preventDefault();
                      setActiveDrag({
                        product,
                        startX: e.clientX,
                        startY: e.clientY,
                        x: e.clientX,
                        y: e.clientY,
                        isReinforcedCosmetic: isReinforced,
                      });
                    }}
                    className={`group border-4 border-slate-900 rounded-2xl overflow-hidden chaos-shadow flex flex-col cursor-grab active:cursor-grabbing transition select-none touch-none ${tiltClass} ${
                      isCharred
                        ? "bg-slate-800 text-amber-100 ring-4 ring-orange-500"
                        : "bg-white text-slate-900"
                    } ${product.category === "snacks" ? "hover:translate-x-1.5" : ""}`}
                  >
                    <div className="relative h-44 bg-slate-100 border-b-2 border-slate-900 overflow-hidden">
                      <img
                        src={product.image}
                        alt={product.name}
                        draggable={false}
                        className={`w-full h-full object-cover transition duration-300 ${
                          isCharred
                            ? "grayscale contrast-150 brightness-75"
                            : "group-hover:scale-105"
                        }`}
                      />
                      {isCharred ? (
                        <span className="absolute top-2 left-2 bg-orange-600 text-white text-[10px] font-mono font-black px-2 py-0.5 rounded-md border border-yellow-300 animate-pulse">
                          💥 EXPLODED IN BASKET
                        </span>
                      ) : isReinforced ? (
                        <span className="absolute top-2 left-2 bg-pink-600 text-white text-[10px] font-mono font-black px-2 py-0.5 rounded-md border border-slate-900">
                          🛡️ DROP-PROOF (+60%)
                        </span>
                      ) : (
                        product.badge && (
                          <span className="absolute top-2 left-2 bg-rose-600 text-white text-[10px] font-mono font-black px-2 py-0.5 rounded-md border border-slate-900">
                            {product.badge}
                          </span>
                        )
                      )}
                      <span className="absolute bottom-2 right-2 bg-yellow-300 text-slate-900 text-[10px] font-mono font-black px-2 py-0.5 rounded-md border border-slate-900">
                        🐌 {product.eta}
                      </span>
                    </div>

                    <div className="p-3.5 flex-1 flex flex-col">
                      <span
                        className={`text-[10px] font-mono uppercase font-bold ${
                          isCharred ? "text-orange-300" : "text-slate-500"
                        }`}
                      >
                        {product.weight} • {product.category}
                      </span>
                      <h3 className="text-sm font-black mt-0.5 leading-snug">
                        {isReinforced
                          ? `Drop-Proof Filled ${displayLabel(product.name, product.nameHi)}`
                          : displayLabel(product.name, product.nameHi)}
                      </h3>
                      <p
                        className={`text-xs mt-1 flex-1 ${
                          isCharred ? "text-slate-300" : "text-slate-600"
                        }`}
                      >
                        {isReinforced
                          ? "Reinforced against clumsy dragging AND actually contains product inside!"
                          : displayLabel(
                              product.description,
                              product.descriptionHi,
                            )}
                      </p>

                      <div className="mt-3 pt-2.5 border-t border-slate-200 flex items-center justify-between gap-2">
                        <div>
                          <span
                            className={`text-base font-black font-mono ${
                              isCharred ? "text-yellow-300" : "text-emerald-700"
                            }`}
                          >
                            ₹{displayedPrice}
                          </span>
                          <span className="text-xs text-slate-400 line-through ml-1 font-mono">
                            ₹{product.originalPrice}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            showChaosBanner(
                              "danger",
                              "🚫 CLICKING IS FORBIDDEN!",
                              "You cannot click a button to add items!",
                              "Click-and-hold anywhere on this product card and DRAG it into the 3D Basket on the right!",
                            )
                          }
                          className="px-2.5 py-1.5 bg-slate-200 hover:bg-rose-200 border-2 border-slate-900 rounded-lg text-[11px] font-black text-slate-800"
                        >
                          Drag Card ↗
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Extra scrollable footer zone */}
            <div className="bg-amber-100 border-4 border-slate-900 rounded-2xl p-6 text-center space-y-2">
              <p className="text-[11px] font-mono text-slate-500 pt-4">
                Scroll License Remaining:{" "}
                {Math.max(0, scrollAllowance - Math.floor(window.scrollY))}px
              </p>
            </div>
          </section>

          {/* Right Sticky 3D Basket (4 cols) */}
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <ThreeBasketAndChaos
              lang={lang}
              basketRef={basketRef}
              cart={cart}
              maxCapacity={maxCapacity}
              overflowAlert={overflowAlert}
              isDragOver={isDragOver}
              explosionKey={explosionKey}
              isExplodingUI={isExplodingUI}
              snailTipPercent={snailTipPercent}
              onChangeSnailTip={setSnailTipPercent}
              onExpandBasket={() => {
                setMaxCapacity((m) => m + 2);
                setOverflowAlert(false);
                showChaosBanner(
                  "info",
                  "💸 MENTAL TAX PAID",
                  "Basket expanded by +2 slots for ₹99!",
                  "Keep stuffing your basket with bad decisions.",
                );
              }}
              onRequestRemoveItem={(item) =>
                setBlackmailTarget({ mode: "single", item })
              }
              onRequestEmptyCart={() => setBlackmailTarget({ mode: "all" })}
              onStartCheckout={(finalTotal) =>
                requireButtonVerify(t("buyNow", lang), () =>
                  setCheckoutState({ open: true, total: finalTotal }),
                )
              }
              blackmailTarget={blackmailTarget}
              confirmBlackmailRemove={() => {
                if (!blackmailTarget) return;
                if (blackmailTarget.mode === "all") {
                  setCart([]);
                  setOverflowAlert(false);
                  showChaosBanner(
                    "danger",
                    "💔 CART MURDERED",
                    "You emptied your entire basket!",
                    "Gary the Snail is weeping softly in the lettuce aisle.",
                  );
                } else {
                  setCart((prev) =>
                    prev.filter((c) => c.uid !== blackmailTarget.item.uid),
                  );
                  setOverflowAlert(false);
                  showChaosBanner(
                    "danger",
                    "😢 ITEM ABANDONED",
                    `Removed ${blackmailTarget.item.product.name}.`,
                    "Hope your conscience sleeps well tonight.",
                  );
                }
                setBlackmailTarget(null);
              }}
              cancelBlackmail={() => setBlackmailTarget(null)}
            />
          </div>
        </main>
      </div>

      {/* Lights go out every 5s; hunt for the moving switch */}
      {biscuitDone && <FlickerLights />}

      {/* SARCASTIC FLOATING SNAIL SUPPORT CHAT */}
      <div className="fixed bottom-4 right-4 z-[85]">
        {supportOpen ? (
          <div className="w-72 bg-white border-4 border-slate-900 rounded-2xl p-3.5 chaos-shadow">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-black uppercase bg-yellow-300 px-2 py-0.5 rounded border border-slate-900">
                🐌 SnailSupport™ Bot
              </span>
              <button
                type="button"
                onClick={() => setSupportOpen(false)}
                className="text-xs font-black text-slate-500 hover:text-slate-900"
              >
                ✕
              </button>
            </div>
            <p className="text-xs font-bold bg-slate-100 border border-slate-300 rounded-xl p-2.5 mb-2.5">
              "{SUPPORT_INSULTS[supportMsgIdx]}"
            </p>
            <button
              type="button"
              onClick={() =>
                setSupportMsgIdx((i) => (i + 1) % SUPPORT_INSULTS.length)
              }
              className="w-full py-1.5 bg-slate-900 text-yellow-300 rounded-lg text-xs font-black"
            >
              Ask Another Stupid Question →
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setSupportOpen(true)}
            className="px-4 py-2.5 bg-yellow-400 hover:bg-yellow-300 border-4 border-slate-900 rounded-full text-xs font-black chaos-shadow animate-bounce"
          >
            💬 Need Help? (Don't Ask)
          </button>
        )}
      </div>
    </>
  );
}

export default App;
