import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";

import type { Route } from "./+types/root";
import "./app.css";

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap",
  },
  // Icons
  // Use PNG favicon everywhere; add cache-busting query to avoid stale caches
  { rel: "icon", href: "/splatly_favicon.png?v=1", type: "image/png" },
  { rel: "shortcut icon", href: "/splatly_favicon.png?v=1", type: "image/png" },
  { rel: "apple-touch-icon", href: "/splatly_favicon.png?v=1" },
  { rel: "manifest", href: "/manifest.webmanifest" },
];

export const meta: Route.MetaFunction = () => [
  { title: "Splatly — SVG Editor" },
  { name: "description", content: "Create icons and visualizations with SVG" },
  { name: "application-name", content: "Splatly" },
  { name: "apple-mobile-web-app-title", content: "Splatly" },
  { name: "apple-mobile-web-app-capable", content: "yes" },
  { name: "mobile-web-app-capable", content: "yes" },
  { name: "format-detection", content: "telephone=no" },
  { name: "theme-color", content: "#0b1020", media: "(prefers-color-scheme: dark)" },
  { name: "theme-color", content: "#f5f7ff", media: "(prefers-color-scheme: light)" },
  // Open Graph
  { property: "og:type", content: "website" },
  { property: "og:title", content: "Splatly — SVG Editor" },
  { property: "og:description", content: "Create icons and visualizations with SVG" },
  { property: "og:image", content: "/splatly_logo.png" },
  // Twitter
  { name: "twitter:card", content: "summary_large_image" },
  { name: "twitter:title", content: "Splatly — SVG Editor" },
  { name: "twitter:description", content: "Create icons and visualizations with SVG" },
  { name: "twitter:image", content: "/splatly_logo.png" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body className="app-bg">
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Oops!";
  let details = "An unexpected error occurred.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : "Error";
    details =
      error.status === 404
        ? "The requested page could not be found."
        : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main className="pt-16 p-4 container mx-auto">
      <h1>{message}</h1>
      <p>{details}</p>
      {stack && (
        <pre className="w-full p-4 overflow-x-auto">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}
