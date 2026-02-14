"use client";

import dynamic from "next/dynamic";

const SwaggerContent = dynamic(() => import("./SwaggerContent"), { ssr: false });

export default function DocsPage() {
  return <SwaggerContent />;
}
