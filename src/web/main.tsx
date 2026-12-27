import "@fontsource-variable/archivo";
import { StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

// Secret tokens sit after the # because browsers never send that part to a server.
const token = location.hash.slice(1);

const page: Promise<ReactNode> =
  location.pathname === "/checkin"
    ? import("./CheckIn").then(({ CheckIn }) => <CheckIn token={token} />)
    : import("./App").then(({ App }) => <App />);

page.then((content) => createRoot(document.getElementById("root")!).render(<StrictMode>{content}</StrictMode>));

// Pasting another link into the same tab only changes the part after the #.
addEventListener("hashchange", () => location.reload());
