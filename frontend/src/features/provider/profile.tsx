import { useState } from "react";
import { useResource } from "../../api/use-resource";
import { useMutation } from "../../api/use-mutation";
import { Card, StatusBadge } from "../../components/ui";
import {
  Feedback,
  PortalHeading,
  ResourceState,
} from "../../components/portal-ui";
import { DocumentList } from "../../components/document-list";
import type { ProviderProfile } from "../../types/portal";
import type { City } from "../../types/api";
import { LocationPicker } from "../../components/location-picker";
function ProfileForm({
  profile: p,
  refresh,
}: {
  profile: ProviderProfile;
  refresh: () => void;
}) {
  const m = useMutation(refresh);
  const [loc, setLoc] = useState({
    city: p.city || ("ISLAMABAD" as City),
    latitude: p.latitude ?? 33.69,
    longitude: p.longitude ?? 73.04,
    address: "Service base",
  });
  return (
    <Card>
      <h2>Professional information</h2>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void m.run("/providers/me", "PATCH", {
            description: f.get("description"),
            experienceYears: Number(f.get("experienceYears")),
            city: loc.city,
            latitude: loc.latitude,
            longitude: loc.longitude,
            serviceRadiusKm: Number(f.get("radius")),
          });
        }}
      >
        <label>
          Description
          <textarea
            name="description"
            defaultValue={p.description}
            maxLength={2000}
            rows={5}
          />
        </label>
        <div className="grid2">
          <label>
            Experience (years)
            <input
              name="experienceYears"
              type="number"
              min={0}
              max={70}
              defaultValue={p.experienceYears}
              required
            />
          </label>
          <label>
            Service radius (km)
            <input
              name="radius"
              type="number"
              min=".5"
              max="100"
              step=".5"
              defaultValue={p.serviceRadiusKm}
              required
            />
          </label>
        </div>
        <LocationPicker
          value={loc}
          onChange={(v) =>
            setLoc({
              city: v.city,
              latitude: v.latitude,
              longitude: v.longitude,
              address: v.address,
            })
          }
        />
        <Feedback {...m} />
        <button className="btn lime" disabled={m.busy}>
          Save profile
        </button>
      </form>
    </Card>
  );
}
function DocumentUpload({ refresh }: { refresh: () => void }) {
  const m = useMutation(refresh);
  return (
    <Card>
      <h2>Submit demonstration document</h2>
      <p className="muted">
        Use fictional documents only; do not upload real identity documents. A
        new submission puts verification back into pending review and turns
        availability off.
      </p>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          if (
            await m.run(
              "/providers/me/documents",
              "POST",
              new FormData(form),
              "Document submitted for review.",
            )
          )
            form.reset();
        }}
      >
        <label>
          Document type
          <select name="documentType">
            <option value="DEMO_ID">Demo identity</option>
            <option value="DEMO_CERTIFICATE">Demo certificate</option>
            <option value="DEMO_EXPERIENCE">Demo experience</option>
          </select>
        </label>
        <label>
          Demo file
          <input
            name="file"
            type="file"
            required
            accept=".pdf,.png,.jpg,.jpeg"
          />
        </label>
        <Feedback {...m} />
        <button className="btn lime" disabled={m.busy}>
          Upload demo document
        </button>
      </form>
    </Card>
  );
}
export function ProviderProfilePage() {
  const profile = useResource<ProviderProfile>("/providers/me"),
    [revision, setRevision] = useState(0);
  const p = profile.data;
  return (
    <main className="portal-page stack">
      <PortalHeading
        title="Profile & verification"
        description="Configure your professional profile and service area."
      />
      <ResourceState {...profile} retry={profile.reload} />
      {p && (
        <>
          <Card>
            <div className="row spread">
              <h2>Verification</h2>
              <StatusBadge status={p.verificationStatus} />
            </div>
            {p.verificationNote && <p>{p.verificationNote}</p>}
          </Card>
          <div className="grid2 align-start">
            <ProfileForm profile={p} refresh={profile.reload} />
            <div className="stack">
              <DocumentUpload
                refresh={() => {
                  profile.reload();
                  setRevision((n) => n + 1);
                }}
              />
              <DocumentList key={revision} path="/providers/me/documents" />
            </div>
          </div>
        </>
      )}
    </main>
  );
}
