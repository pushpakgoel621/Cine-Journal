"use client";

import { useState } from "react";
import Icon from "@/components/Icon";
import { useToast } from "@/components/Toast";

/** Copy / share buttons for a public profile path such as `/u/jane`. */
export default function ShareProfile({ path, name }: { path: string; name: string }) {
  const { addToast } = useToast();
  const [copied, setCopied] = useState(false);

  const fullUrl = () => `${window.location.origin}${path}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl());
      setCopied(true);
      addToast("Profile link copied", "success");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy your profile link:", fullUrl());
    }
  };

  const share = async () => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: `${name} on CineJournal`, url: fullUrl() });
      } catch {
        /* dismissed */
      }
    } else {
      await copy();
    }
  };

  return (
    <div className="profile-share">
      <button type="button" className="btn btn-secondary btn-sm" onClick={copy}>
        <Icon name={copied ? "check" : "link"} size={16} />
        {copied ? "Copied" : "Copy link"}
      </button>
      <button type="button" className="btn btn-primary btn-sm" onClick={share}>
        <Icon name="share" size={16} />
        Share
      </button>
    </div>
  );
}
