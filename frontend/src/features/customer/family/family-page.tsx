import { useState } from "react";
import {
  Plus,
  MapPin,
  Phone,
  Pencil,
  Archive,
  UsersRound,
  ArrowRight,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAllPages } from "../../../hooks/use-all-pages";
import { useAction } from "../../../hooks/use-action";
import { Avatar, Card, EmptyState, ErrorAlert, Skeleton } from "../../../components/ui";
import type { FamilyMember } from "../customer-types";
import { FamilyForm } from "./family-form";
export function FamilyPage() {
  const family = useAllPages<FamilyMember>("/customer/family-members");
  const [editing, setEditing] = useState<FamilyMember | "new" | null>(null);
  const archive = useAction({ onSuccess: family.reload });
  return (
    <main className="page customer-page stack">
      <div className="customer-page-heading">
        <div>
          <h1>My family</h1>
          <p>Arrange help for the people who matter, wherever you are.</p>
        </div>
        <button className="btn primary" onClick={() => setEditing("new")}>
          <Plus size={19} /> Add family member
        </button>
      </div>
      <ErrorAlert
        message={family.error || archive.error}
        retry={family.error ? family.reload : undefined}
      />
      {archive.success && (
        <div role="status" className="soft">
          {archive.success}
        </div>
      )}
      {editing && (
        <FamilyForm
          key={editing === "new" ? "new" : editing.id}
          member={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            family.reload();
          }}
        />
      )}
      {family.loading ? (
        <Skeleton />
      ) : family.data.length ? (
        <div className="customer-family-grid">
          {family.data.map((member) => (
            <Card key={member.id} className="family-card">
              <div className="row spread">
                <Avatar name={member.name} size="lg" />
                <div className="row">
                  <button
                    title="Edit family profile"
                    aria-label={"Edit " + member.name}
                    className="btn ghost icon-only"
                    onClick={() => setEditing(member)}
                  >
                    <Pencil size={17} />
                  </button>
                  <button
                    className="btn ghost icon-only"
                    aria-label={"Archive " + member.name}
                    title="Archive family profile"
                    disabled={archive.busy}
                    onClick={() => {
                      if (
                        window.confirm(
                          "Archive this profile? Previous bookings will remain in your history.",
                        )
                      )
                        void archive.run(
                          "/customer/family-members/" + member.id,
                          "DELETE",
                          undefined,
                          "Family profile archived.",
                        );
                    }}
                  >
                    <Archive size={17} />
                  </button>
                </div>
              </div>
              <div>
                <h2>{member.name}</h2>
                <p className="muted">{member.relationship}</p>
              </div>
              <div className="family-contact">
                <MapPin size={17} />
                <span>
                  {member.address},{" "}
                  {member.city === "ISLAMABAD" ? "Islamabad" : "Rawalpindi"}
                </span>
              </div>
              <div className="family-contact">
                <Phone size={17} />
                <span>{member.phone || "No phone saved"}</span>
              </div>
              <div className="line row spread wrap">
                <Link
                  className="customer-text-link"
                  to={"/bookings?familyMemberId=" + member.id}
                >
                  Booking history
                </Link>
                <Link
                  className="btn primary"
                  to="/discover"
                  state={{ family: member }}
                >
                  Book for them <ArrowRight size={16} />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        !family.error &&
        !editing && (
          <EmptyState title="Your household starts here">
            <UsersRound size={38} />
            <p>
              Add a parent or other family member to make future bookings
              easier.
            </p>
            <button className="btn primary" onClick={() => setEditing("new")}>
              Add a family member
            </button>
          </EmptyState>
        )
      )}
    </main>
  );
}
