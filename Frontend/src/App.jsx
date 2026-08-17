import { useEffect, useRef, useState } from "react";
import { createBrowserRouter, Outlet, RouterProvider } from "react-router-dom";
import { AuthProvider } from './contexts/AuthContext'
import { ChatProvider } from "./contexts/ChatContext";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import Home from "./pages/Home";
import Profile from "./pages/Profile";
import Filter from "./pages/Filter";
import Prototype from "./pages/Prototype";
import TechPack from "./pages/TechPack"
import Messages from "./pages/Messages";
import Ratings from "./pages/Ratings";
import ManufacturerProfile from "./pages/ManufacturerProfile";
import About from "./pages/About";
import ManufacturerProfileCreator from "./pages/ManufacturerProfileCreator";
import RequestQuote from "./pages/RequestQuote";
import ChatWidget from "./components/ChatWidget";
import Notification from "./components/Notification";
import { DESIGN_TIPS } from "./constants/designTips";

const queryClient = new QueryClient();
const DESIGN_TIP_DELAY_MS = 3 * 60 * 1000;
const DESIGN_TIP_DURATION_MS = 10 * 1000;
const DESIGN_TIP_FADE_MS = 3600;
const DESIGN_TIP_SESSION_KEY = "pinpoint-design-tip-shown";

function AppShell() {
  const [designTip, setDesignTip] = useState("");
  const [isDesignTipVisible, setIsDesignTipVisible] = useState(false);
  const [canDismissDesignTip, setCanDismissDesignTip] = useState(false);
  const showTimerRef = useRef(null);
  const hideTimerRef = useRef(null);
  const removeTimerRef = useRef(null);
  const isDesignTipHoveredRef = useRef(false);

  function clearDesignTipTimers() {
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }

    if (removeTimerRef.current) {
      window.clearTimeout(removeTimerRef.current);
      removeTimerRef.current = null;
    }
  }

  function startDesignTipFadeOut() {
    clearDesignTipTimers();
    setIsDesignTipVisible(false);

    removeTimerRef.current = window.setTimeout(() => {
      setDesignTip("");
      setCanDismissDesignTip(false);
    }, DESIGN_TIP_FADE_MS);
  }

  function dismissDesignTipImmediately() {
    clearDesignTipTimers();
    isDesignTipHoveredRef.current = false;
    setIsDesignTipVisible(false);
    setDesignTip("");
    setCanDismissDesignTip(false);
  }

  function handleDesignTipMouseEnter() {
    isDesignTipHoveredRef.current = true;
    if (removeTimerRef.current) {
      window.clearTimeout(removeTimerRef.current);
      removeTimerRef.current = null;
    }
    setIsDesignTipVisible(true);
  }

  function handleDesignTipMouseLeave() {
    isDesignTipHoveredRef.current = false;
    if (canDismissDesignTip) {
      startDesignTipFadeOut();
    }
  }

  useEffect(() => {
    if (sessionStorage.getItem(DESIGN_TIP_SESSION_KEY) === "true") {
      return undefined;
    }

    showTimerRef.current = window.setTimeout(() => {
      const randomTip =
        DESIGN_TIPS[Math.floor(Math.random() * DESIGN_TIPS.length)];

      sessionStorage.setItem(DESIGN_TIP_SESSION_KEY, "true");
      setDesignTip(randomTip);
      setIsDesignTipVisible(true);
      setCanDismissDesignTip(false);

      hideTimerRef.current = window.setTimeout(() => {
        hideTimerRef.current = null;
        setCanDismissDesignTip(true);

        if (!isDesignTipHoveredRef.current) {
          startDesignTipFadeOut();
        }
      }, DESIGN_TIP_DURATION_MS);
    }, DESIGN_TIP_DELAY_MS);

    return () => {
      if (showTimerRef.current) {
        window.clearTimeout(showTimerRef.current);
      }

      clearDesignTipTimers();
    };
  }, []);

  return (
    <>
      <Outlet />
      <Notification
        message={designTip}
        type="info"
        position="topRight"
        visible={isDesignTipVisible}
        fadeDurationMs={DESIGN_TIP_FADE_MS}
        onClose={dismissDesignTipImmediately}
        onMouseEnter={handleDesignTipMouseEnter}
        onMouseLeave={handleDesignTipMouseLeave}
      />
      <ChatWidget />
    </>
  );
}

const router = createBrowserRouter([
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: <Home /> },
      { path: "profile", element: <Profile /> },
      { path: "filter", element: <Filter /> },
      { path: "prototype", element: <Prototype /> },
      { path: "messages", element: <Messages /> },
      { path: "techpack", element: <TechPack /> },
      { path: "ratings/:id", element: <Ratings /> },
      { path: "request-quote", element: <RequestQuote /> },
      { path: "manufacturer", element: <ManufacturerProfileCreator /> },
      { path: "manufacturers/:id", element: <ManufacturerProfile /> },
      { path: "about", element: <About /> },
    ],
  },
]);

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ChatProvider>
          <RouterProvider router={router} />
        </ChatProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
