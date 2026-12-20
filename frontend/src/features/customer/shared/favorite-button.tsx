import { Heart } from "lucide-react";
import { useFavorites } from "./favorites-context";
export function FavoriteButton({
  id,
  text = false,
}: {
  id: string;
  text?: boolean;
}) {
  const favorites = useFavorites();
  const saved = favorites.data.some((p) => p.providerId === id);
  const label = saved ? "Remove from favourites" : "Save to favourites";
  return (
    <button
      type="button"
      className={"btn ghost favorite-button " + (saved ? "is-saved" : "")}
      aria-label={label}
      aria-pressed={saved}
      title={label}
      disabled={favorites.loading || !!favorites.busy || !!favorites.error}
      onClick={() => void favorites.toggle(id)}
    >
      <Heart size={18} fill={saved ? "currentColor" : "none"} />{" "}
      {text && (saved ? "Saved" : "Save provider")}
    </button>
  );
}
