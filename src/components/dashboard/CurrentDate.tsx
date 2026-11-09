"use client";

import { useSyncExternalStore } from "react";

function subscribe() {
  return () => {};
}

function getClientDate() {
  return new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());
}

function getServerDate() {
  return "";
}

export default function CurrentDate() {
  const date = useSyncExternalStore(subscribe, getClientDate, getServerDate);

  return <p className="hidden text-sm text-slate-500 md:block">{date || "Today"}</p>;
}
