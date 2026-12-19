import { PortalHeading } from "../../components/portal-ui";
import { Offerings } from "./offerings";
import { WorkingHours } from "./working-hours";
export function ProviderServicesPage() {
  return (
    <main className="portal-page stack">
      <PortalHeading
        title="Services & availability"
        description="Manage pricing and your weekly schedule."
      />
      <Offerings />
      <WorkingHours />
    </main>
  );
}
