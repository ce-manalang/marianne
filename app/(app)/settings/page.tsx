import { Suspense } from "react";
import type { Metadata } from "next";

import { getSettings } from "@/lib/habits/queries";

import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Settings</h1>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
        <Settings />
      </Suspense>
    </>
  );
}

async function Settings() {
  const settings = await getSettings();
  // The saved zone may be an alias the list leaves out, such as "UTC".
  const timezones = [...new Set([...Intl.supportedValuesOf("timeZone"), settings.timezone])].sort();
  return <SettingsForm settings={settings} timezones={timezones} />;
}
