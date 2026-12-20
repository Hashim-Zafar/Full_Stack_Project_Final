import { useState } from "react";
import { PageHeader, Tabs } from "../../../components/ui";
import { useProvider } from "../provider-context";
import { ProfileTab } from "./profile-tab";
import { LocationTab } from "./location-tab";
import { HoursTab } from "./hours-tab";
import { BusinessTypeTab } from "./business-type-tab";
import { VerificationTab } from "./verification-tab";

type Tab = "profile" | "location" | "hours" | "type" | "verification";

export function BusinessPage() {
  const { isTeam } = useProvider();
  const [tab, setTab] = useState<Tab>("profile");
  return (
    <div className="stack-lg">
      <PageHeader title="Business settings" description="Profile, base location, opening hours and verification." />
      <Tabs
        label="Settings section"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "profile", label: "Profile" },
          { value: "location", label: "Location" },
          { value: "hours", label: "Hours" },
          { value: "type", label: isTeam ? "Team business" : "Upgrade to team" },
          { value: "verification", label: "Verification" },
        ]}
      />
      <div style={{ maxWidth: 820 }}>
        {tab === "profile" && <ProfileTab />}
        {tab === "location" && <LocationTab />}
        {tab === "hours" && <HoursTab />}
        {tab === "type" && <BusinessTypeTab />}
        {tab === "verification" && <VerificationTab />}
      </div>
    </div>
  );
}
