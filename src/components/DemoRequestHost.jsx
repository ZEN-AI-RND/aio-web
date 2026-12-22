import React, { useEffect, useState } from "react";
import DemoRequestModal from "./DemoRequestModal";

/* Owns whether the Request a Demo form is open. It sits beside App in
   main.jsx, like ChatWidget, so opening the form changes no state in App:
   App defines its detail page inside itself, and any App state change would
   rebuild that page behind the form and restart its videos.

   Any button opens it with openDemoRequest(), optionally naming the solution
   to preselect. */

const OPEN_EVENT = "aio:request-demo";

export function openDemoRequest(solution = "") {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: { solution } }));
}

export default function DemoRequestHost() {
  // null while closed; otherwise the solution to preselect.
  const [openWith, setOpenWith] = useState(null);

  useEffect(() => {
    const onOpen = (event) => setOpenWith(event.detail?.solution ?? "");
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  if (openWith === null) return null;
  return <DemoRequestModal initialSolution={openWith} onClose={() => setOpenWith(null)} />;
}
